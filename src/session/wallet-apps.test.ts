import { expect, test } from "bun:test";
import { otherWalletApps, walletApp } from "./wallet-apps.js";

test("these apps, at these addresses, and no others can be given a wallet", () => {
  expect(walletApp("MEDIALANE_IO")).toEqual({
    id: "MEDIALANE_IO",
    name: "Medialane",
    origins: ["https://medialane.io", "https://www.medialane.io"],
    url: "https://medialane.io/link",
  });
  expect(otherWalletApps("MEDIALANE_IO")).toEqual([
    { id: "PASSPORT", name: "NFT Passport", origins: ["https://passport.medialane.io"], url: "https://passport.medialane.io/link" },
  ]);
  expect(otherWalletApps("PASSPORT")).toEqual([walletApp("MEDIALANE_IO")]);
});

test("a copy on this computer stands in for the real app", () => {
  for (const origin of ["http://localhost:3005", "http://passport.localhost:3005"]) {
    expect(walletApp("PASSPORT", { PASSPORT: `${origin}/` })).toMatchObject({ origins: [origin], url: `${origin}/link` });
  }
  expect(walletApp("PASSPORT", { MEDIALANE_IO: "http://localhost:3000" })).toEqual(walletApp("PASSPORT"));
});

test("an address on the internet never replaces the real one", () => {
  for (const address of ["https://evil.example", "http://localhost.evil.example", "http://evil.example", "https://passport.evil.example", "javascript:alert(1)", "localhost:3005", "", undefined]) {
    expect(walletApp("PASSPORT", { PASSPORT: address })).toEqual(walletApp("PASSPORT"));
  }
});
