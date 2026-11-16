import { describe, expect, it } from "vitest";
import { btcToSats, indexBlockOutputs, normalizeAddress } from "../../../api/bitcoin";

describe("api/bitcoin helpers", () => {
  it("converts BTC floats to whole satoshis", () => {
    expect(btcToSats(0.1 + 0.2)).toBe(30_000_000);
    expect(btcToSats(3.13888629)).toBe(313_888_629);
  });

  it("indexes block outputs by receiving address", () => {
    const outputs = indexBlockOutputs({
      tx: [
        { txid: "a", vout: [{ value: 0.5, n: 0, scriptPubKey: { address: "addr1" } }, { value: 0, n: 1, scriptPubKey: {} }] },
        { txid: "b", vout: [{ value: 0.00001, n: 3, scriptPubKey: { address: "addr1" } }, { value: 1, n: 4, scriptPubKey: { address: "addr2" } }] },
      ],
    });
    expect(outputs.get("addr1")).toEqual([{ txid: "a", n: 0, sats: 50_000_000 }, { txid: "b", n: 3, sats: 1000 }]);
    expect(outputs.get("addr2")).toHaveLength(1);
    expect(outputs.get("missing")).toBeUndefined();
  });

  it("validates mainnet addresses", () => {
    expect(normalizeAddress("BC1QAR0SRRR7XFKVY5L643LYDNW9RE59GTZZWF5MDQ")).toBe("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq");
    expect(normalizeAddress("Bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")).toBeNull();
    expect(normalizeAddress("../../etc")).toBeNull();
  });
});
