import { test, expect } from "bun:test";
import { ec, hash, num, typedData, type Call, type ProviderInterface } from "starknet";
import { siwsTypedData } from "../starknet/siws/typed-data.js";
import { getCoordinates } from "../chains.js";
import { ownerConstructorCalldata } from "../starknet/media-wallet/account.js";
import { buildSetFirstGuardianCall } from "../starknet/media-wallet/guardian.js";
import { buildAddOwnerCall } from "../starknet/media-wallet/owners.js";
import { completeDeployment, deploySponsored, isAccountRefusal, SponsoredDeployError, type DeploymentDeps } from "./deployment.js";
import type { ExecutedTransaction, SealedOwner } from "./types.js";

const SEALED: SealedOwner = {
  credentialId: "cred1",
  ownerPubKey: "0x677874f055a89ae0c0bc8cfba7ca10828ec9b3a6757ce9d926d6446ebe91668",
  address: "0x6958ce9523a63b831c5d3a691059affe47dfaab5124a9d7bf10f80a080b8cf",
  iv: "iv1",
  ciphertext: "ct1",
};
const PRIVATE_KEY = "0x012b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b";

function setup(
  overrides: Partial<DeploymentDeps> = {},
  behaviour: { sponsored?: () => Promise<ExecutedTransaction>; selfFunded?: () => Promise<ExecutedTransaction> } = {},
) {
  const log: string[] = [];
  let unlocks = 0;
  let creates = 0;
  const saved: SealedOwner[] = [];
  let announced = 0;
  let pending: SealedOwner | null = null;

  const deps: DeploymentDeps = {
    store: {
      load: () => SEALED,
      save: (sealed) => {
        log.push("saved");
        saved.push(sealed);
      },
      loadReplacement: () => pending,
      saveReplacement: (sealed) => {
        log.push("replacement-saved");
        pending = sealed;
      },
      clearReplacement: () => {
        log.push("replacement-cleared");
        pending = null;
      },
      notifyChange: () => void (announced += 1),
    },
    passkey: {
      createOwnerKey: async () => {
        creates += 1;
        return { sealed: SEALED, privateKeyHex: PRIVATE_KEY };
      },
      unlockOwnerKey: async () => {
        unlocks += 1;
        return PRIVATE_KEY;
      },
    },
    provider: () => ({}) as ProviderInterface,
    isDeployedImpl: async () => false,
    waitUntilDeployedImpl: async () => {
      log.push("waited");
    },
    deploySponsoredImpl: async () => {
      log.push("sponsored");
      return (behaviour.sponsored ? behaviour.sponsored() : Promise.resolve({ transactionHash: "0xsponsored" }));
    },
    deploySelfFundedImpl: async () => {
      log.push("self-funded");
      return (behaviour.selfFunded ? behaviour.selfFunded() : Promise.resolve({ transactionHash: "0xselffunded" }));
    },
    ...overrides,
  };

  return {
    deps,
    log,
    setReplacement: (sealed: SealedOwner | null) => void (pending = sealed),
    counts: () => ({ unlocks, creates, saved: saved.length, announced }),
  };
}

test("an existing wallet unlocks once and setup ends when it is deployed", async () => {
  const { deps, log, counts } = setup({ deployProxyUrl: "/api/wallet/deploy-sponsored" });
  const steps: string[] = [];
  const result = await completeDeployment(deps, (step) => steps.push(step));

  expect(result).toEqual({ sealed: SEALED });
  expect(steps).toEqual(["deploying"]);
  expect(log).toEqual(["sponsored", "waited"]);
  expect(counts()).toEqual({ unlocks: 1, creates: 0, saved: 0, announced: 1 });
});

test("a first wallet is created and saved before it is deployed", async () => {
  const { deps, counts } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    store: { load: () => null, save: () => {}, loadReplacement: () => null, saveReplacement: () => {}, clearReplacement: () => {}, notifyChange: () => {} },
  });
  const steps: string[] = [];
  await completeDeployment(deps, (step) => steps.push(step));

  expect(steps).toEqual(["creating-passkey", "deploying"]);
  expect(counts().creates).toBe(1);
  expect(counts().unlocks).toBe(0);
});

test("replacing a wallet ignores the one already stored", async () => {
  const { deps, counts } = setup({ deployProxyUrl: "/api/wallet/deploy-sponsored" });
  await completeDeployment(deps, () => {}, { replace: true });
  expect(counts().creates).toBe(1);
  expect(counts().unlocks).toBe(0);
});

const NEW_WALLET: SealedOwner = { ...SEALED, credentialId: "cred2", address: "0xaaa", ownerPubKey: "0xbbb" };
const OLD_DEPLOYED = async (_provider: unknown, address: string) => address === SEALED.address;

test("a replacement is held apart and becomes the device's wallet once the sponsor accepts it", async () => {
  const { deps, log } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    passkey: {
      createOwnerKey: async () => ({ sealed: NEW_WALLET, privateKeyHex: PRIVATE_KEY }),
      unlockOwnerKey: async () => PRIVATE_KEY,
    },
    isDeployedImpl: OLD_DEPLOYED,
  });
  const result = await completeDeployment(deps, () => {}, { replace: true });
  expect(result).toEqual({ sealed: NEW_WALLET });
  expect(log).toEqual(["replacement-saved", "sponsored", "saved", "replacement-cleared", "waited"]);
});

test("a replacement that fails leaves the stored wallet and keeps the new key apart", async () => {
  const { deps, log, counts } = setup(
    {
      deployProxyUrl: "/api/wallet/deploy-sponsored",
      passkey: {
        createOwnerKey: async () => ({ sealed: NEW_WALLET, privateKeyHex: PRIVATE_KEY }),
        unlockOwnerKey: async () => PRIVATE_KEY,
      },
      isDeployedImpl: OLD_DEPLOYED,
    },
    { sponsored: async () => { throw new Error("sponsor down"); } },
  );
  await expect(completeDeployment(deps, () => {}, { replace: true })).rejects.toThrow("sponsor down");
  expect(log).toEqual(["replacement-saved", "sponsored"]);
  expect(counts().saved).toBe(0);
});

test("a replacement is never paid for by the user, because only the sponsored deploy tells the account", async () => {
  const { deps, log } = setup(
    {
      deployProxyUrl: "/api/wallet/deploy-sponsored",
      passkey: {
        createOwnerKey: async () => ({ sealed: NEW_WALLET, privateKeyHex: PRIVATE_KEY }),
        unlockOwnerKey: async () => PRIVATE_KEY,
      },
      isDeployedImpl: OLD_DEPLOYED,
    },
    { sponsored: async () => { throw new Error("sponsor down"); } },
  );
  await expect(completeDeployment(deps, () => {}, { replace: true })).rejects.toThrow("sponsor down");
  expect(log).not.toContain("self-funded");
});

test("setup resumes an unfinished replacement instead of creating another wallet", async () => {
  const { deps, log, counts, setReplacement } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    isDeployedImpl: OLD_DEPLOYED,
  });
  setReplacement(NEW_WALLET);
  const result = await completeDeployment(deps, () => {});
  expect(result).toEqual({ sealed: NEW_WALLET });
  expect(counts().creates).toBe(0);
  expect(counts().unlocks).toBe(1);
  expect(log).toEqual(["sponsored", "saved", "replacement-cleared", "waited"]);
});

test("a replacement already on chain is adopted without deploying again", async () => {
  const { deps, log, counts, setReplacement } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    isDeployedImpl: async () => true,
  });
  setReplacement(NEW_WALLET);
  const result = await completeDeployment(deps, () => {});
  expect(result).toEqual({ sealed: NEW_WALLET });
  expect(log).toEqual(["saved", "replacement-cleared"]);
  expect(counts().creates).toBe(0);
  expect(counts().unlocks).toBe(0);
});

test("a replacement becomes the device's wallet as soon as the sponsor accepts it", async () => {
  const { deps, log } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    passkey: {
      createOwnerKey: async () => ({ sealed: NEW_WALLET, privateKeyHex: PRIVATE_KEY }),
      unlockOwnerKey: async () => PRIVATE_KEY,
    },
    isDeployedImpl: OLD_DEPLOYED,
    waitUntilDeployedImpl: async () => {
      throw new Error("Your wallet was submitted but has not appeared on Starknet yet. Please try again in a moment.");
    },
  });
  await expect(completeDeployment(deps, () => {}, { replace: true })).rejects.toThrow(/has not appeared on Starknet/);
  expect(log).toEqual(["replacement-saved", "sponsored", "saved", "replacement-cleared"]);
});

test("setup stops when the chain can't say whether a replacement is deployed", async () => {
  const { deps, log, counts, setReplacement } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    isDeployedImpl: async () => {
      throw new Error("rpc down");
    },
  });
  setReplacement(NEW_WALLET);
  await expect(completeDeployment(deps, () => {})).rejects.toThrow("rpc down");
  expect(counts().creates).toBe(0);
  expect(log).toEqual([]);
});

test("an adopted wallet that never landed is deployed again as this device's wallet", async () => {
  const replaceFlags: boolean[] = [];
  const { deps, counts } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    deploySponsoredImpl: async (input) => {
      replaceFlags.push(input.replace === true);
      return { transactionHash: "0xsponsored" };
    },
  });
  await completeDeployment(deps, () => {});
  expect(replaceFlags).toEqual([false]);
  expect(counts().unlocks).toBe(1);
  expect(counts().creates).toBe(0);
});

test("the sponsor is told whether this is a replacement", async () => {
  const asked: Array<boolean | undefined> = [];
  const { deps } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    isDeployedImpl: OLD_DEPLOYED,
    deploySponsoredImpl: async (input) => {
      asked.push(input.replace);
      return { transactionHash: "0x1" };
    },
  });
  await completeDeployment(deps, () => {});
  await completeDeployment(deps, () => {}, { replace: true });
  expect(asked).toEqual([false, true]);
});

test("an account that refuses the wallet is not retried with the user's own funds", async () => {
  for (const status of [401, 409]) {
    const { deps, log } = setup(
      { deployProxyUrl: "/api/wallet/deploy-sponsored" },
      { sponsored: async () => { throw new SponsoredDeployError("Your account is already set up.", status, "already_set_up"); } },
    );
    await expect(completeDeployment(deps, () => {})).rejects.toThrow("Your account is already set up.");
    expect(log).toEqual(["sponsored"]);
  }
});

const GUARDIAN_CALL = buildSetFirstGuardianCall(SEALED.address, "0x123");
const VALID_DEPLOYMENT = {
  address: SEALED.address,
  class_hash: getCoordinates("STARKNET").mediaWalletClassHash,
  salt: "0x0",
  calldata: ownerConstructorCalldata(SEALED.ownerPubKey),
};
const signedCall = (c: Call) => ({ To: c.contractAddress, Selector: num.toHex(hash.getSelectorFromName(c.entrypoint)), Calldata: c.calldata });

function buildAnswer(overrides: { deployment?: unknown; calls?: Call[]; signedCalls?: Call[] } = {}) {
  const calls = overrides.calls ?? [GUARDIAN_CALL];
  return Response.json({
    typedData: {
      types: {
        StarknetDomain: [
          { name: "name", type: "shortstring" },
          { name: "version", type: "shortstring" },
          { name: "chainId", type: "shortstring" },
          { name: "revision", type: "shortstring" },
        ],
        Message: [{ name: "value", type: "felt" }],
      },
      primaryType: "Message",
      domain: { name: "test", version: "1", chainId: "SN_MAIN", revision: "1" },
      message: { value: "1", Calls: (overrides.signedCalls ?? calls).map(signedCall) },
    },
    deployment: overrides.deployment ?? VALID_DEPLOYMENT,
    calls,
  });
}

const deployWith = (fetchImpl: typeof fetch) =>
  deploySponsored({
    proxyUrl: "/p",
    backendUrl: "/api",
    provider: {} as ProviderInterface,
    ownerAddress: SEALED.address,
    ownerPubKey: SEALED.ownerPubKey,
    privateKeyHex: PRIVATE_KEY,
    replace: true,
    fetchImpl,
  });

test("the sponsored deploy sends the replace request and reports a refusal with its status and code", async () => {
  const bodies: unknown[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    if (String(url).endsWith("/build")) return buildAnswer();
    if (String(url).endsWith("/nonce")) return Response.json({ nonce: "abc123" });
    bodies.push(JSON.parse(String(init?.body)));
    return Response.json({ error: "Your account is already set up.", code: "already_set_up" }, { status: 409 });
  }) as unknown as typeof fetch;
  const failure = await deployWith(fetchImpl).catch((e) => e);
  expect(failure).toBeInstanceOf(SponsoredDeployError);
  expect(failure).toMatchObject({ status: 409, code: "already_set_up", message: "Your account is already set up." });
  expect(bodies[0]).toMatchObject({ replace: true });
});

test("a deploy built for another wallet is not signed", async () => {
  const cases = [
    buildAnswer({ deployment: { ...VALID_DEPLOYMENT, address: "0x9" } }),
    buildAnswer({ calls: [buildAddOwnerCall(SEALED.address, "0x777")] }),
    buildAnswer({ signedCalls: [buildSetFirstGuardianCall(SEALED.address, "0x999")] }),
  ];
  for (const answer of cases) {
    let executed = false;
    const fetchImpl = (async (url: string) => {
      if (String(url).endsWith("/build")) return answer;
      executed = true;
      return Response.json({ transactionHash: "0x1" });
    }) as unknown as typeof fetch;
    const failure = await deployWith(fetchImpl).catch((e) => e);
    expect(failure).toBeInstanceOf(SponsoredDeployError);
    expect(failure).toMatchObject({ code: "calls_mismatch" });
    expect(executed).toBe(false);
  }
});

test("an app with no deploy proxy pays for its own deployment", async () => {
  const { deps, log } = setup();
  await completeDeployment(deps, () => {});
  expect(log).toEqual(["self-funded", "waited"]);
});

test("a sponsor that cannot deploy falls back to the user paying, once", async () => {
  const { deps, log } = setup(
    { deployProxyUrl: "/api/wallet/deploy-sponsored" },
    { sponsored: async () => { throw new Error("sponsor down"); } },
  );
  const result = await completeDeployment(deps, () => {});
  expect(log).toEqual(["sponsored", "self-funded", "waited"]);
  expect(result).toEqual({ sealed: SEALED });
});

test("when both deploys fail, neither failure is hidden", async () => {
  const { deps } = setup(
    { deployProxyUrl: "/api/wallet/deploy-sponsored" },
    {
      sponsored: async () => { throw new Error("sponsor down"); },
      selfFunded: async () => { throw new Error("no funds"); },
    },
  );
  await expect(completeDeployment(deps, () => {})).rejects.toThrow(/sponsor down.*no funds/);
});

test("setup waits until the wallet is really on chain", async () => {
  const seen: string[] = [];
  const { deps } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    waitUntilDeployedImpl: async (_provider, address) => {
      seen.push(address);
    },
  });
  await completeDeployment(deps, () => {});
  expect(seen).toEqual([SEALED.address]);
});

test("a wallet that never appears fails with a message worth showing", async () => {
  const { deps } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    waitUntilDeployedImpl: async () => {
      throw new Error("Your wallet was submitted but has not appeared on Starknet yet. Please try again in a moment.");
    },
  });
  await expect(completeDeployment(deps, () => {})).rejects.toThrow(/has not appeared on Starknet/);
});

test("a stored wallet already on chain is not reused: a new wallet is created and deployed", async () => {
  const { deps, log, counts } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    isDeployedImpl: async () => true,
  });
  const steps: string[] = [];
  await completeDeployment(deps, (step) => steps.push(step));
  expect(steps).toEqual(["creating-passkey", "deploying"]);
  expect(log).toEqual(["saved", "sponsored", "waited"]);
  expect(counts()).toEqual({ unlocks: 0, creates: 1, saved: 1, announced: 1 });
});

test("a failed on-chain check keeps the stored wallet", async () => {
  const { deps, log } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    isDeployedImpl: async () => {
      throw new Error("rpc down");
    },
  });
  await completeDeployment(deps, () => {});
  expect(log).toEqual(["sponsored", "waited"]);
});

test("only a sign-in or already-set-up answer from the account counts as a refusal", () => {
  expect(isAccountRefusal(new SponsoredDeployError("x", 401))).toBe(true);
  expect(isAccountRefusal(new SponsoredDeployError("x", 409))).toBe(true);
  expect(isAccountRefusal(new SponsoredDeployError("x", 503))).toBe(false);
  expect(isAccountRefusal(new Error("x"))).toBe(false);
});

const signsWith = (signature: string[], hashed: string) => {
  const sig = new ec.starkCurve.Signature(BigInt(signature[0]!), BigInt(signature[1]!));
  const x = BigInt(SEALED.ownerPubKey).toString(16).padStart(64, "0");
  return ["02", "03"].some((prefix) => ec.starkCurve.verify(sig, hashed, prefix + x));
};

function recordingBackend(nonceAnswer: () => Response) {
  const requests: Array<{ url: string; body: Record<string, unknown> }> = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    if (String(url).endsWith("/v1/auth/siws/nonce")) return nonceAnswer();
    if (String(url).endsWith("/build")) return buildAnswer();
    return Response.json({ transactionHash: "0x1" });
  }) as unknown as typeof fetch;
  return { requests, fetchImpl };
}

test("the sponsored deploy sends a signature by the new wallet over a fresh nonce", async () => {
  const { requests, fetchImpl } = recordingBackend(() => Response.json({ nonce: "abc123", typedData: { other: true } }));
  await deployWith(fetchImpl);

  expect(requests.find((r) => r.url === "/api/v1/auth/siws/nonce")?.body).toEqual({ walletAddress: SEALED.address });
  const proof = requests.find((r) => r.url === "/p/execute")!.body.proof as { nonce: string; signature: string[] };
  expect(proof.nonce).toBe("abc123");
  expect(signsWith(proof.signature, typedData.getMessageHash(siwsTypedData(SEALED.address, "abc123"), SEALED.address))).toBe(true);
});

test("without a nonce nothing is sent to deploy, and the user is not asked to pay", async () => {
  for (const answer of [() => Response.json({ error: "no" }, { status: 503 }), () => Response.json({})]) {
    const { requests, fetchImpl } = recordingBackend(answer);
    const failure = await deployWith(fetchImpl).catch((e) => e);
    expect(failure).toBeInstanceOf(SponsoredDeployError);
    expect(isAccountRefusal(failure)).toBe(true);
    expect(requests.some((r) => r.url === "/p/execute")).toBe(false);
  }
});

test("a nonce request that cannot be made is not paid for by the user", async () => {
  const fetchImpl = (async (url: string) => {
    if (String(url).endsWith("/build")) return buildAnswer();
    throw new Error("offline");
  }) as unknown as typeof fetch;
  const failure = await deployWith(fetchImpl).catch((e) => e);
  expect(isAccountRefusal(failure)).toBe(true);
});

test("setup passes the API address to the sponsored deploy", async () => {
  const seen: Array<string | undefined> = [];
  const { deps } = setup({
    deployProxyUrl: "/api/wallet/deploy-sponsored",
    backendUrl: "/api/proxy",
    deploySponsoredImpl: async (input) => {
      seen.push(input.backendUrl);
      return { transactionHash: "0x1" };
    },
  });
  await completeDeployment(deps, () => {});
  expect(seen).toEqual(["/api/proxy"]);
});
