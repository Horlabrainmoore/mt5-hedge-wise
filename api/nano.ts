/**
 * Server-side Nano data endpoint backed by a Nano node's JSON-RPC and CoinGecko. No API key is
 * needed; set NANO_RPC_URL to use your own node instead of the public default.
 *   GET /api/nano?action=overview
 *   GET /api/nano?action=history&range=1d|7d|30d|1y
 *   GET /api/nano?action=account&address=<addr>
 *   GET /api/nano?action=block&hash=<hash>
 * Kept in one self-contained file so it deploys as a single function with no local imports.
 */

// Structural subset of the Vercel request/response, so this file type-checks without @vercel/node.
type ApiRequest = { method?: string; query: Record<string, string | string[] | undefined> };
type ApiResponse = {
  setHeader(name: string, value: string): unknown;
  status(code: number): { json(body: unknown): unknown };
};

const DEFAULT_RPC_URL = "https://rpc.nano.to";
const COINGECKO_COIN = "https://api.coingecko.com/api/v3/coins/nano";
const COINGECKO_HISTORY = "https://api.coingecko.com/api/v3/coins/nano/market_chart";
const RANGES: Record<string, { days: number; interval?: "daily" }> = {
  "1d": { days: 1 },
  "7d": { days: 7 },
  "30d": { days: 30 },
  "1y": { days: 365, interval: "daily" },
};

export type ReceivableEntry = { hash: string; amountRaw: string; source: string | null };

// Promises are cached so concurrent requests share one upstream call.
const responseCache = new Map<string, { expires: number; body: Promise<unknown> }>();

// BLAKE2b (RFC 7693) and the Nano base32 codec, only for validating the 8-character checksum.
const ADDRESS_ALPHABET = "13456789abcdefghijkmnopqrstuwxyz";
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

function blake2b(data: Uint8Array, outLength: number): Uint8Array {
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

/** Returns the canonical `nano_` form of an account address, or null. `xrb_` is the same account. */
export function normalizeAddress(raw: string): string | null {
  const value = raw.trim();
  const prefix = value.startsWith("nano_") ? "nano_" : value.startsWith("xrb_") ? "xrb_" : null;
  if (!prefix) return null;
  const body = value.slice(prefix.length);
  if (body.length !== 60 || !/^[13][13456789abcdefghijkmnopqrstuwxyz]{59}$/.test(body)) return null;

  let key = 0n;
  for (const char of body.slice(0, 52)) key = (key << 5n) | BigInt(ADDRESS_ALPHABET.indexOf(char));
  const digest = blake2b(bigIntToBytes(key, 32), 5).slice().reverse();
  if (encodeChecksum(digest) !== body.slice(52)) return null;
  return `nano_${body}`;
}

/** Turns the `receivable` action's hash → {amount, source} map into a list. */
export function receivableEntries(payload: unknown): ReceivableEntry[] {
  const blocks = (payload as { blocks?: unknown } | null)?.blocks;
  if (!blocks || typeof blocks !== "object" || Array.isArray(blocks)) return [];
  return Object.entries(blocks as Record<string, { amount?: unknown; source?: unknown }>)
    .filter(([, value]) => typeof value?.amount === "string")
    .map(([hash, value]) => ({
      hash,
      amountRaw: value.amount as string,
      source: typeof value.source === "string" ? value.source : null,
    }));
}

/** The node reports `confirmed` as a string on some versions and a boolean on others. */
export function isConfirmed(value: unknown): boolean {
  return value === true || value === "true";
}

export function rpcUrl(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.NANO_RPC_URL?.trim();
  if (!configured) return DEFAULT_RPC_URL;
  if (!/^https?:\/\/\S+$/.test(configured)) throw new Error("NANO_RPC_URL must be an http(s) URL.");
  return configured;
}

async function rpc<T>(url: string, action: string, params: Record<string, unknown> = {}): Promise<T> {
  const upstream = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!upstream.ok) throw new Error(`Nano RPC ${action} failed`);
  const payload = (await upstream.json()) as T & { error?: string };
  if (payload.error) throw new Error(payload.error);
  return payload;
}

async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = responseCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.body as Promise<T>;
  for (const [k, v] of responseCache) if (v.expires <= Date.now()) responseCache.delete(k);
  const body = load();
  responseCache.set(key, { expires: Date.now() + ttlMs, body });
  body.catch(() => responseCache.delete(key));
  return body;
}

async function loadOverview(url: string) {
  const [coinRes, node] = await Promise.all([
    fetch(COINGECKO_COIN, { headers: { Accept: "application/json" } }),
    rpc<{ node_vendor?: string; network?: string; protocol_version?: string }>(url, "version").catch(() => null),
  ]);
  if (!coinRes.ok) throw new Error("Price request failed");
  const coin = (await coinRes.json()) as {
    market_data?: {
      current_price?: { usd?: number };
      price_change_percentage_24h?: number | null;
      market_cap?: { usd?: number };
      total_volume?: { usd?: number };
      last_updated?: string;
    };
  };
  const market = coin.market_data;
  const usd = market?.current_price?.usd;
  if (typeof usd !== "number") throw new Error("Price request failed");

  return {
    price: {
      usd,
      change24h: typeof market?.price_change_percentage_24h === "number" ? market.price_change_percentage_24h : null,
      updatedAt: market?.last_updated ?? new Date().toISOString(),
    },
    market: {
      capUsd: typeof market?.market_cap?.usd === "number" ? market.market_cap.usd : null,
      volumeUsd: typeof market?.total_volume?.usd === "number" ? market.total_volume.usd : null,
    },
    node: node
      ? { ok: true, vendor: node.node_vendor ?? null, network: node.network ?? null, protocolVersion: node.protocol_version ?? null }
      : { ok: false, vendor: null, network: null, protocolVersion: null },
  };
}

async function loadHistory(range: string) {
  const { days, interval } = RANGES[range];
  const params = new URLSearchParams({ vs_currency: "usd", days: String(days) });
  if (interval) params.set("interval", interval);
  const upstream = await fetch(`${COINGECKO_HISTORY}?${params}`, { headers: { Accept: "application/json" } });
  if (!upstream.ok) throw new Error("Price history request failed");
  const payload = (await upstream.json()) as { prices?: [number, number][] };
  return {
    range,
    points: (payload.prices ?? []).map(([ms, usd]) => ({ time: new Date(ms).toISOString(), usd })),
  };
}

type AccountInfo = {
  frontier?: string;
  balance?: string;
  receivable?: string;
  pending?: string;
  representative?: string;
  block_count?: string;
  confirmation_height?: string;
  modified_timestamp?: string;
};

type HistoryEntry = {
  type?: string;
  account?: string;
  amount?: string;
  local_timestamp?: string;
  height?: string;
  hash?: string;
  confirmed?: string | boolean;
};

async function loadAccount(url: string, address: string) {
  const info = await rpc<AccountInfo>(url, "account_info", {
    account: address,
    representative: "true",
    receivable: "true",
  }).catch((error) => {
    // An address can hold receivable sends before its first block is published.
    if (error instanceof Error && /account not found/i.test(error.message)) return {} as AccountInfo;
    throw error;
  });
  const [receivable, history] = await Promise.all([
    rpc<{ blocks?: unknown }>(url, "receivable", { account: address, count: "20", source: "true" }),
    rpc<{ history?: HistoryEntry[] }>(url, "account_history", { account: address, count: "10" }),
  ]);

  return {
    kind: "account" as const,
    id: address,
    data: {
      address,
      balanceRaw: info.balance ?? "0",
      receivableRaw: info.receivable ?? info.pending ?? "0",
      frontier: info.frontier ?? null,
      representative: info.representative ?? null,
      blockCount: Number(info.block_count ?? 0),
      confirmationHeight: Number(info.confirmation_height ?? 0),
      modifiedAt: Number(info.modified_timestamp ?? 0),
      receivable: receivableEntries(receivable),
      blocks: (history.history ?? []).map((entry) => ({
        hash: entry.hash ?? "",
        type: entry.type ?? "unknown",
        account: entry.account ?? null,
        amountRaw: entry.amount ?? "0",
        height: Number(entry.height ?? 0),
        timestamp: Number(entry.local_timestamp ?? 0),
        confirmed: isConfirmed(entry.confirmed),
      })),
    },
  };
}

type BlockInfo = {
  block_account?: string;
  amount?: string;
  balance?: string;
  height?: string;
  local_timestamp?: string;
  confirmed?: string | boolean;
  successor?: string;
  subtype?: string;
  contents?: {
    account?: string;
    previous?: string;
    representative?: string;
    balance?: string;
    link_as_account?: string;
  };
};

async function loadBlock(url: string, hash: string) {
  const info = await rpc<BlockInfo>(url, "block_info", { hash, json_block: "true" });
  return {
    kind: "block" as const,
    id: hash,
    data: {
      hash,
      account: info.block_account ?? info.contents?.account ?? null,
      subtype: info.subtype ?? "unknown",
      amountRaw: info.amount ?? "0",
      balanceRaw: info.balance ?? info.contents?.balance ?? "0",
      height: Number(info.height ?? 0),
      timestamp: Number(info.local_timestamp ?? 0),
      confirmed: isConfirmed(info.confirmed),
      previous: info.contents?.previous ?? null,
      representative: info.contents?.representative ?? null,
      linkAsAccount: info.contents?.link_as_account ?? null,
      successor: info.successor ?? null,
    },
  };
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  let url: string;
  try {
    url = rpcUrl();
  } catch {
    response.status(503).json({ error: "The Nano node URL is not configured correctly on the server." });
    return;
  }

  const action = first(request.query.action);
  try {
    if (action === "overview") {
      const body = await cached("overview", 15_000, () => loadOverview(url));
      response.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=30");
      response.status(200).json(body);
      return;
    }

    if (action === "history") {
      const range = first(request.query.range) || "7d";
      if (!(range in RANGES)) {
        response.status(400).json({ error: "range must be one of 1d, 7d, 30d, 1y" });
        return;
      }
      const body = await cached(`history:${range}`, 60_000, () => loadHistory(range));
      response.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
      response.status(200).json(body);
      return;
    }

    if (action === "account") {
      const address = normalizeAddress(first(request.query.address));
      if (!address) {
        response.status(400).json({ error: "address must be a Nano account address" });
        return;
      }
      const body = await cached(`account:${address}`, 10_000, () => loadAccount(url, address));
      response.setHeader("Cache-Control", "no-store");
      response.status(200).json(body);
      return;
    }

    if (action === "block") {
      const hash = first(request.query.hash).trim().toUpperCase();
      if (!/^[0-9A-F]{64}$/.test(hash)) {
        response.status(400).json({ error: "hash must be a 64-character block hash" });
        return;
      }
      const body = await cached(`block:${hash}`, 30_000, () => loadBlock(url, hash));
      response.setHeader("Cache-Control", "no-store");
      response.status(200).json(body);
      return;
    }

    response.status(400).json({ error: "action must be one of overview, history, account, block" });
  } catch (error) {
    if (error instanceof Error && /account not found/i.test(error.message)) {
      response.status(404).json({ error: "This account has no blocks on the Nano network yet." });
      return;
    }
    if (error instanceof Error && /block not found/i.test(error.message)) {
      response.status(404).json({ error: "No such block on the Nano network." });
      return;
    }
    if (error instanceof RangeError) {
      response.status(400).json({ error: error.message });
      return;
    }
    response.status(502).json({ error: "Unable to load Nano data from the node. Try again shortly." });
  }
}
