/** Raw in one nano (XNO). 1 XNO = 10^30 raw. */
const RAW_PER_XNO = 10n ** 30n;
const ADDRESS_ALPHABET = "13456789abcdefghijkmnopqrstuwxyz";
const ADDRESS_PREFIXES = ["nano_", "xrb_"];

export type QueryKind = "block" | "account";

// BLAKE2b (RFC 7693) with a 64-bit word, used only for the 5-byte address checksum.
const B2_IV = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
];
const B2_SIGMA = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
];
const MASK64 = (1n << 64n) - 1n;

function rotr(value: bigint, bits: bigint): bigint {
  return ((value >> bits) | (value << (64n - bits))) & MASK64;
}

function compress(h: bigint[], block: Uint8Array, t: bigint, last: boolean): void {
  const v = [...h, ...B2_IV];
  const m: bigint[] = [];
  for (let i = 0; i < 16; i++) {
    let word = 0n;
    for (let j = 7; j >= 0; j--) word = (word << 8n) | BigInt(block[i * 8 + j]);
    m.push(word);
  }
  v[12] ^= t & MASK64;
  v[13] ^= (t >> 64n) & MASK64;
  if (last) v[14] ^= MASK64;

  const g = (a: number, b: number, c: number, d: number, x: bigint, y: bigint) => {
    v[a] = (v[a] + v[b] + x) & MASK64;
    v[d] = rotr(v[d] ^ v[a], 32n);
    v[c] = (v[c] + v[d]) & MASK64;
    v[b] = rotr(v[b] ^ v[c], 24n);
    v[a] = (v[a] + v[b] + y) & MASK64;
    v[d] = rotr(v[d] ^ v[a], 16n);
    v[c] = (v[c] + v[d]) & MASK64;
    v[b] = rotr(v[b] ^ v[c], 63n);
  };

  for (let r = 0; r < 12; r++) {
    const s = B2_SIGMA[r];
    g(0, 4, 8, 12, m[s[0]], m[s[1]]);
    g(1, 5, 9, 13, m[s[2]], m[s[3]]);
    g(2, 6, 10, 14, m[s[4]], m[s[5]]);
    g(3, 7, 11, 15, m[s[6]], m[s[7]]);
    g(0, 5, 10, 15, m[s[8]], m[s[9]]);
    g(1, 6, 11, 12, m[s[10]], m[s[11]]);
    g(2, 7, 8, 13, m[s[12]], m[s[13]]);
    g(3, 4, 9, 14, m[s[14]], m[s[15]]);
  }
  for (let i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
}

/** BLAKE2b digest of `data` with `outLength` bytes (unkeyed). */
export function blake2b(data: Uint8Array, outLength: number): Uint8Array {
  const h = B2_IV.slice();
  h[0] ^= 0x01010000n ^ BigInt(outLength);
  let t = 0n;
  const blocks = Math.max(1, Math.ceil(data.length / 128));
  for (let i = 0; i < blocks; i++) {
    const part = data.subarray(i * 128, Math.min((i + 1) * 128, data.length));
    const chunk = new Uint8Array(128);
    chunk.set(part);
    t += BigInt(part.length);
    compress(h, chunk, t, i === blocks - 1);
  }
  const out = new Uint8Array(outLength);
  for (let i = 0; i < outLength; i++) {
    out[i] = Number((h[Math.floor(i / 8)] >> BigInt(8 * (i % 8))) & 0xffn);
  }
  return out;
}

function bigIntToBytes(value: bigint, length: number): Uint8Array {
  const out = new Uint8Array(length);
  for (let i = length - 1; i >= 0; i--) {
    out[i] = Number(value & 0xffn);
    value >>= 8n;
  }
  return out;
}

function decodeBase32(text: string): bigint | null {
  let value = 0n;
  for (const char of text) {
    const digit = ADDRESS_ALPHABET.indexOf(char);
    if (digit < 0) return null;
    value = (value << 5n) | BigInt(digit);
  }
  return value;
}

function encodeChecksum(bytes: Uint8Array): string {
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  let out = "";
  for (let i = 0; i < 8; i++) {
    out = ADDRESS_ALPHABET[Number(value & 31n)] + out;
    value >>= 5n;
  }
  return out;
}

/**
 * Returns the canonical `nano_` form of an account address, or null. The legacy `xrb_` prefix is
 * the same account. The last 8 characters are the reversed 5-byte BLAKE2b digest of the public key.
 */
export function normalizeAddress(raw: string): string | null {
  const value = raw.trim();
  const prefix = ADDRESS_PREFIXES.find((p) => value.startsWith(p));
  if (!prefix) return null;
  const body = value.slice(prefix.length);
  if (body.length !== 60 || !/^[13][13456789abcdefghijkmnopqrstuwxyz]{59}$/.test(body)) return null;

  const key = decodeBase32(body.slice(0, 52));
  if (key === null) return null;
  const digest = blake2b(bigIntToBytes(key, 32), 5).slice().reverse();
  if (encodeChecksum(digest) !== body.slice(52)) return null;
  return `nano_${body}`;
}

export function isNanoAddress(value: string): boolean {
  return normalizeAddress(value) !== null;
}

/** Guesses what a search query names: a 64-hex block hash or a Nano account address. */
export function classifyQuery(raw: string): QueryKind | null {
  const query = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(query)) return "block";
  if (normalizeAddress(query)) return "account";
  return null;
}

/** Exact raw → XNO conversion; raw amounts are decimal strings with up to 39 digits. */
export function rawToXno(raw: string | number | bigint): string {
  let value: bigint;
  try {
    value = BigInt(typeof raw === "number" ? Math.round(raw) : raw);
  } catch {
    return "0";
  }
  const negative = value < 0n;
  if (negative) value = -value;
  const whole = (value / RAW_PER_XNO).toLocaleString("en-US");
  const fraction = (value % RAW_PER_XNO).toString().padStart(30, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

/** Parses a decimal XNO amount into raw, or null when it has more than 30 decimals or is malformed. */
export function xnoToRaw(value: string): bigint | null {
  const text = value.trim();
  if (!/^\d+(\.\d{1,30})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * RAW_PER_XNO + BigInt(fraction.padEnd(30, "0"));
}

export function rawToNumber(raw: string | number): number {
  return Number(raw) / 1e30;
}

export function formatUsd(value: number, maximumFractionDigits = 2): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits });
}

export function shortHash(hash: string, head = 8, tail = 8): string {
  return hash.length <= head + tail + 1 ? hash : `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function timeAgo(unixSeconds: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor(now / 1000 - unixSeconds));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
