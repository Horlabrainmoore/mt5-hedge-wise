import { describe, expect, it } from "vitest";
import { classifyQuery, isNanoAddress, rawToXno, shortHash, timeAgo, xnoToRaw } from "./format";

const GENESIS = "nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3";

describe("classifyQuery", () => {
  it("recognises block hashes and account addresses", () => {
    expect(classifyQuery(" 4c552121a90dc0ac598604d936ab62bfbe17fd1f9c1fcf98d2ce149f654184de ")).toBe("block");
    expect(classifyQuery("0000000000000000000000000000000000000000000000000000000000000000")).toBe("block");
    expect(classifyQuery(GENESIS)).toBe("account");
    expect(classifyQuery("xrb_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3")).toBe("account");
  });

  it("rejects anything else", () => {
    expect(classifyQuery("")).toBeNull();
    expect(classifyQuery("hello")).toBeNull();
    expect(classifyQuery("0xabc")).toBeNull();
    expect(classifyQuery("nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr4")).toBeNull();
    expect(isNanoAddress(GENESIS)).toBe(true);
    expect(isNanoAddress("nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr4")).toBe(false);
  });
});

describe("formatting", () => {
  it("converts raw to XNO exactly", () => {
    expect(rawToXno("1000000000000000000000000000000")).toBe("1");
    expect(rawToXno("325586539664609129644855132177")).toBe("0.325586539664609129644855132177");
    expect(rawToXno("1")).toBe("0.000000000000000000000000000001");
    expect(rawToXno("2100000000000000000000000000000000")).toBe("2,100");
    expect(rawToXno("-5000000000000000000000000000000")).toBe("-5");
    expect(rawToXno("junk")).toBe("0");
  });

  it("parses decimal XNO amounts into raw", () => {
    expect(xnoToRaw("1")).toBe(10n ** 30n);
    expect(xnoToRaw("0.5")).toBe(5n * 10n ** 29n);
    expect(xnoToRaw("0.000000000000000000000000000001")).toBe(1n);
    expect(xnoToRaw("1.2.3")).toBeNull();
    expect(xnoToRaw("0.0000000000000000000000000000001")).toBeNull();
  });

  it("shortens hashes and formats ages", () => {
    expect(shortHash("abcdefghijklmnopqrstuvwxyz", 4, 4)).toBe("abcd…wxyz");
    expect(shortHash("short")).toBe("short");
    expect(timeAgo(1000, 1_030_000)).toBe("30s ago");
    expect(timeAgo(1000, 1000_000 + 7_200_000)).toBe("2h ago");
  });
});
