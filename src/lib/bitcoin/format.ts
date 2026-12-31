/** Satoshis in one bitcoin. */
const SATS_PER_BTC = 100_000_000n;

export type QueryKind = "block" | "tx" | "address";

/** Returns the canonical form of a mainnet address, or null. Bech32 may be all upper-case (QR codes). */
export function normalizeAddress(raw: string): string | null {
  const value = raw.trim();
  const bech32 = value === value.toUpperCase() ? value.toLowerCase() : value;
  if (/^bc1[ac-hj-np-z02-9]{11,71}$/.test(bech32)) return bech32;
  return /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(value) ? value : null;
}

export function isBitcoinAddress(value: string): boolean {
  return normalizeAddress(value) !== null;
}

/** Guesses what a search query names. A 64-hex id is ambiguous; callers retry the other kind on 404. */
export function classifyQuery(raw: string): QueryKind | null {
  const query = raw.trim();
  if (/^\d{1,8}$/.test(query)) return "block";
  if (/^[0-9a-fA-F]{64}$/.test(query)) return query.startsWith("00000000") ? "block" : "tx";
  if (isBitcoinAddress(query)) return "address";
  return null;
}

/** Exact satoshi → BTC conversion; accepts the explorer's satoshi strings. */
export function satsToBtc(sats: string | number | bigint): string {
  let value: bigint;
  try {
    value = BigInt(typeof sats === "number" ? Math.round(sats) : sats);
  } catch {
    return "0.00000000";
  }
  const negative = value < 0n;
  if (negative) value = -value;
  const whole = (value / SATS_PER_BTC).toLocaleString("en-US");
  const fraction = (value % SATS_PER_BTC).toString().padStart(8, "0");
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

export function satsToNumber(sats: string | number): number {
  return Number(sats) / 100_000_000;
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
