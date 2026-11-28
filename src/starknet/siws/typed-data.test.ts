import { expect, test } from "bun:test";
import { typedData } from "starknet";
import { siwsTypedData } from "./typed-data.js";

const WALLET = "0x06958ce9523a63b831c5d3a691059affe47dfaab5124a9d7bf10f80a080b8cf0";

test("the sign-in message hashes to the value the API verifies", () => {
  const hash = typedData.getMessageHash(siwsTypedData(WALLET, "0123456789abcdef0123456789abcd"), WALLET);
  expect(hash).toBe("0x5526d6e797bba3fab0318e0f62da594d787393b411cade16ba23d01eb459f1");
});
