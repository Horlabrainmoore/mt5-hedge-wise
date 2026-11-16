import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * Server-side Bitcoin data endpoint backed by Alchemy. The API key never reaches the browser.
 *   GET /api/bitcoin?action=overview
 *   GET /api/bitcoin?action=history&range=1d|7d|30d|1y
 *   GET /api/bitcoin?action=activity&address=<addr>[&height=<n>]
 * Kept in one self-contained file so it deploys as a single function with no local imports.
 */

const MAX_SCAN_DEPTH = 5;
const SATS_PER_BTC = 100_000_000;

const RANGES: Record<string, { ms: number; interval: "5m" | "1h" | "1d" }> = {
  "1d": { ms: 24 * 3600_000, interval: "5m" },
  "7d": { ms: 7 * 24 * 3600_000, interval: "1h" },
  "30d": { ms: 30 * 24 * 3600_000, interval: "1h" },
  "1y": { ms: 365 * 24 * 3600_000, interval: "1d" },
};

export type AddressOutput = { txid: string; n: number; sats: number };

type RpcVout = { value?: number; n?: number; scriptPubKey?: { address?: string } };
type RpcTx = { txid?: string; vout?: RpcVout[] };
type RpcBlock = { hash: string; height: number; time: number; tx?: RpcTx[] };

type BlockIndex = { hash: string; height: number; time: number; outputs: Map<string, AddressOutput[]> };

const blockCache = new Map<string, BlockIndex>();
const responseCache = new Map<string, { expires: number; body: unknown }>();

export function isBitcoinAddress(value: string): boolean {
  return /^bc1[ac-hj-np-z02-9]{11,71}$/.test(value) || /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(value);
}

export function btcToSats(btc: number): number {
  return Math.round(btc * SATS_PER_BTC);
}

/** Indexes every output of a verbose block (getblock verbosity 2) by receiving address. */
export function indexBlockOutputs(block: { tx?: RpcTx[] }): Map<string, AddressOutput[]> {
  const outputs = new Map<string, AddressOutput[]>();
  for (const tx of block.tx ?? []) {
    if (!tx.txid) continue;
    for (const vout of tx.vout ?? []) {
      const address = vout.scriptPubKey?.address;
      if (!address || typeof vout.value !== "number") continue;
      const entry = { txid: tx.txid, n: vout.n ?? 0, sats: btcToSats(vout.value) };
      const list = outputs.get(address);
      if (list) list.push(entry);
      else outputs.set(address, [entry]);
    }
  }
  return outputs;
}

function loadApiKey(env: NodeJS.ProcessEnv = process.env): string {
  const apiKey = env.ALCHEMY_API_KEY?.trim();
  if (!apiKey || !/^[A-Za-z0-9_-]+$/.test(apiKey)) {
    throw new Error("Alchemy is not configured on the server.");
  }
  return apiKey;
}

async function rpc<T>(apiKey: string, method: string, params: unknown[] = []): Promise<T> {
  const upstream = await fetch(`https://bitcoin-mainnet.g.alchemy.com/v2/${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!upstream.ok) throw new Error(`Bitcoin RPC ${method} failed`);
  const payload = (await upstream.json()) as { result?: T; error?: unknown };
  if (payload.error || payload.result === undefined) throw new Error(`Bitcoin RPC ${method} failed`);
  return payload.result;
}

async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = responseCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.body as T;
  const body = await load();
  responseCache.set(key, { expires: Date.now() + ttlMs, body });
  return body;
}

async function loadOverview(apiKey: string) {
  const pricesUrl = `https://api.g.alchemy.com/prices/v1/${apiKey}/tokens/by-symbol?symbols=BTC`;
  const [priceRes, chain, mempool, fastFee, slowFee] = await Promise.all([
    fetch(pricesUrl, { headers: { Accept: "application/json" } }),
    rpc<{ blocks: number; bestblockhash: string; time: number; difficulty: number }>(apiKey, "getblockchaininfo"),
    rpc<{ size: number; bytes: number; total_fee: number }>(apiKey, "getmempoolinfo"),
    rpc<{ feerate?: number }>(apiKey, "estimatesmartfee", [2]),
    rpc<{ feerate?: number }>(apiKey, "estimatesmartfee", [6]),
  ]);
  if (!priceRes.ok) throw new Error("Price request failed");
  const pricePayload = (await priceRes.json()) as {
    data?: { prices?: { currency: string; value: string; lastUpdatedAt: string }[] }[];
  };
  const usd = pricePayload.data?.[0]?.prices?.find((p) => p.currency === "usd");
  if (!usd) throw new Error("Price request failed");

  // estimatesmartfee returns BTC per kvB; 1 BTC/kvB = 100,000 sat/vB.
  const toSatPerVb = (fee?: number) => (typeof fee === "number" ? Math.round(fee * 100_000 * 100) / 100 : null);

  return {
    price: { usd: Number(usd.value), updatedAt: usd.lastUpdatedAt },
    tip: { height: chain.blocks, hash: chain.bestblockhash, time: chain.time, difficulty: chain.difficulty },
    mempool: { count: mempool.size, vbytes: mempool.bytes, totalFeeSats: btcToSats(mempool.total_fee) },
    fees: { fastSatPerVb: toSatPerVb(fastFee.feerate), slowSatPerVb: toSatPerVb(slowFee.feerate) },
  };
}

async function loadHistory(apiKey: string, range: string) {
  const { ms, interval } = RANGES[range];
  const end = new Date();
  const upstream = await fetch(`https://api.g.alchemy.com/prices/v1/${apiKey}/tokens/historical`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      symbol: "BTC",
      startTime: new Date(end.getTime() - ms).toISOString(),
      endTime: end.toISOString(),
      interval,
    }),
  });
  if (!upstream.ok) throw new Error("Price history request failed");
  const payload = (await upstream.json()) as { data?: { value: string; timestamp: string }[] };
  return {
    range,
    points: (payload.data ?? []).map((p) => ({ time: p.timestamp, usd: Number(p.value) })),
  };
}

async function loadBlockIndex(apiKey: string, requestedHeight: number | null): Promise<BlockIndex> {
  const tip = await rpc<number>(apiKey, "getblockcount");
  const height = requestedHeight ?? tip;
  if (height > tip || height < tip - MAX_SCAN_DEPTH) {
    throw new RangeError(`height must be within the latest ${MAX_SCAN_DEPTH + 1} blocks`);
  }
  const hash = await rpc<string>(apiKey, "getblockhash", [height]);
  const hit = blockCache.get(hash);
  if (hit) return hit;

  const block = await rpc<RpcBlock>(apiKey, "getblock", [hash, 2]);
  const index = { hash, height: block.height, time: block.time, outputs: indexBlockOutputs(block) };
  blockCache.set(hash, index);
  while (blockCache.size > MAX_SCAN_DEPTH + 1) {
    blockCache.delete(blockCache.keys().next().value as string);
  }
  return index;
}

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function handler(request: VercelRequest, response: VercelResponse): Promise<void> {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  let apiKey: string;
  try {
    apiKey = loadApiKey();
  } catch {
    response.status(503).json({ error: "Alchemy is not configured on the server." });
    return;
  }

  const action = first(request.query.action);
  try {
    if (action === "overview") {
      const body = await cached("overview", 10_000, () => loadOverview(apiKey));
      response.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=20");
      response.status(200).json(body);
      return;
    }

    if (action === "history") {
      const range = first(request.query.range) || "7d";
      if (!(range in RANGES)) {
        response.status(400).json({ error: "range must be one of 1d, 7d, 30d, 1y" });
        return;
      }
      const body = await cached(`history:${range}`, 60_000, () => loadHistory(apiKey, range));
      response.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
      response.status(200).json(body);
      return;
    }

    if (action === "activity") {
      const address = first(request.query.address).trim();
      if (!isBitcoinAddress(address)) {
        response.status(400).json({ error: "address must be a mainnet Bitcoin address" });
        return;
      }
      const rawHeight = first(request.query.height);
      if (rawHeight && !/^\d{1,8}$/.test(rawHeight)) {
        response.status(400).json({ error: "height must be a block height" });
        return;
      }
      const index = await loadBlockIndex(apiKey, rawHeight ? Number(rawHeight) : null);
      response.setHeader("Cache-Control", "no-store");
      response.status(200).json({
        address,
        block: { height: index.height, hash: index.hash, time: index.time },
        received: index.outputs.get(address) ?? [],
      });
      return;
    }

    response.status(400).json({ error: "action must be one of overview, history, activity" });
  } catch (error) {
    if (error instanceof RangeError) {
      response.status(400).json({ error: error.message });
      return;
    }
    response.status(502).json({ error: "Unable to load Bitcoin data from Alchemy. Try again shortly." });
  }
}
