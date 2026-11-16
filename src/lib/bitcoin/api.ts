/** Client for the same-origin /api/bitcoin endpoint (Alchemy, key stays server-side). */
export type BitcoinOverview = {
  price: { usd: number; updatedAt: string };
  tip: { height: number; hash: string; time: number; difficulty: number };
  mempool: { count: number; vbytes: number; totalFeeSats: number };
  fees: { fastSatPerVb: number | null; slowSatPerVb: number | null };
};

export type PriceRange = "1d" | "7d" | "30d" | "1y";
export type PriceHistory = { range: PriceRange; points: { time: string; usd: number }[] };

export type ReceivedOutput = { txid: string; n: number; sats: number };
export type BlockActivity = {
  address: string;
  block: { height: number; hash: string; time: number };
  received: ReceivedOutput[];
};

export class BitcoinApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
  /** True when the server has no Alchemy key, or the endpoint is not deployed (plain `vite dev`). */
  get unavailable(): boolean {
    return this.status === 503 || this.status === 404;
  }
}

async function get<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/bitcoin?${new URLSearchParams(params)}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  const isJson = response.headers.get("content-type")?.includes("application/json");
  if (!isJson) throw new BitcoinApiError("The Bitcoin data endpoint is not deployed.", 404);
  const payload = await response.json();
  if (!response.ok) {
    throw new BitcoinApiError(
      typeof payload?.error === "string" ? payload.error : "Could not load Bitcoin data.",
      response.status,
    );
  }
  return payload as T;
}

export const fetchOverview = (signal?: AbortSignal) => get<BitcoinOverview>({ action: "overview" }, signal);

export const fetchPriceHistory = (range: PriceRange, signal?: AbortSignal) =>
  get<PriceHistory>({ action: "history", range }, signal);

export const fetchBlockActivity = (address: string, height: number, signal?: AbortSignal) =>
  get<BlockActivity>({ action: "activity", address, height: String(height) }, signal);
