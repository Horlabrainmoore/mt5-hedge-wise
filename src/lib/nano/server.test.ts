import { describe, expect, it } from "vitest";
import { isConfirmed, normalizeAddress, receivableEntries, rpcUrl } from "../../../api/nano";

const GENESIS = "nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3";

describe("api/nano helpers", () => {
  it("validates Nano addresses and checks the BLAKE2b checksum", () => {
    expect(normalizeAddress(GENESIS)).toBe(GENESIS);
    expect(normalizeAddress(`xrb_${GENESIS.slice(5)}`)).toBe(GENESIS);
    expect(normalizeAddress(`${GENESIS.slice(0, -1)}4`)).toBeNull();
    expect(normalizeAddress("nano_1hmqzugsmsn8ojek8kmd7mz1p8m3k8m6m8x9z1k8m3m8x9z1k8m3m8x9z1k")).toBeNull();
    expect(normalizeAddress("../../etc")).toBeNull();
  });

  it("normalises the receivable map into entries", () => {
    const entries = receivableEntries({
      blocks: {
        B: { amount: "2", source: "nano_src2" },
        A: { amount: "1000000000000000000000000000000" },
        C: { source: "nano_src3" },
      },
    });
    expect(entries).toEqual([
      { hash: "B", amountRaw: "2", source: "nano_src2" },
      { hash: "A", amountRaw: "1000000000000000000000000000000", source: null },
    ]);
    expect(receivableEntries({ error: "Account not found" })).toEqual([]);
    expect(receivableEntries(null)).toEqual([]);
  });

  it("reads confirmed as a string or boolean", () => {
    expect(isConfirmed("true")).toBe(true);
    expect(isConfirmed(true)).toBe(true);
    expect(isConfirmed("false")).toBe(false);
    expect(isConfirmed(false)).toBe(false);
  });

  it("uses a configurable node URL", () => {
    expect(rpcUrl({})).toBe("https://rpc.nano.to");
    expect(rpcUrl({ NANO_RPC_URL: "https://node.example" })).toBe("https://node.example");
    expect(() => rpcUrl({ NANO_RPC_URL: "node.example" })).toThrow();
  });
});
