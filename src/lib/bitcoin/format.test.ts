import { describe, expect, it } from "vitest";
import { classifyQuery, isBitcoinAddress, satsToBtc, shortHash, timeAgo } from "./format";

describe("classifyQuery", () => {
  it("recognises heights, hashes, txids and addresses", () => {
    expect(classifyQuery(" 976177 ")).toBe("block");
    expect(classifyQuery("00000000000000000001" + "a".repeat(44))).toBe("block");
    expect(classifyQuery("4c552121a90dc0ac598604d936ab62bfbe17fd1f9c1fcf98d2ce149f654184de")).toBe("tx");
    expect(classifyQuery("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa")).toBe("address");
    expect(classifyQuery("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")).toBe("address");
    expect(classifyQuery("BC1QAR0SRRR7XFKVY5L643LYDNW9RE59GTZZWF5MDQ")).toBe("address");
  });

  it("rejects anything else", () => {
    expect(classifyQuery("")).toBeNull();
    expect(classifyQuery("hello")).toBeNull();
    expect(classifyQuery("0xabc")).toBeNull();
    expect(isBitcoinAddress("tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx")).toBe(false);
  });
});

describe("formatting", () => {
  it("converts satoshis to BTC exactly", () => {
    expect(satsToBtc("313888629")).toBe("3.13888629");
    expect(satsToBtc(1)).toBe("0.00000001");
    expect(satsToBtc("-5000000000")).toBe("-50.00000000");
    expect(satsToBtc("2100000000000000")).toBe("21,000,000.00000000");
    expect(satsToBtc("junk")).toBe("0.00000000");
  });

  it("shortens hashes and formats ages", () => {
    expect(shortHash("abcdefghijklmnopqrstuvwxyz", 4, 4)).toBe("abcd…wxyz");
    expect(shortHash("short")).toBe("short");
    expect(timeAgo(1000, 1_030_000)).toBe("30s ago");
    expect(timeAgo(1000, 1000_000 + 7_200_000)).toBe("2h ago");
  });
});
