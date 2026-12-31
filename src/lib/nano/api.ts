/** Client for the same-origin /api/nano endpoint (public Nano node RPC + CoinGecko, no key). */
import type { QueryKind } from "./format";

export type NanoOverview = {
  price: { usd: number; change24h: number | null; updatedAt: string };
  market: { capUsd: number | null; volumeUsd: number | null };
  node: { ok: boolean; vendor: string | null; network: string | null; protocolVersion: string | null };
};

export type PriceRange = "1d" | "7d" | "30d" | "1y";
export type PriceHistory = { range: PriceRange; points: { time: string; usd: number }[] };

export type ReceivableEntry = { hash: string; amountRaw: string; source: string | null };

export type AccountBlock = {
  hash: string;
  type: string;
  account: string | null;
  amountRaw: string;
  height: number;
  timestamp: number;
  confirmed: boolean;
};

export type AccountData = {
  address: string;
  balanceRaw: string;
  receivableRaw: string;
  frontier: string | null;
  representative: string | null;
  blockCount: number;
  confirmationHeight: number;
  modifiedAt: number;
  receivable: ReceivableEntry[];
  blocks: AccountBlock[];
};

export type BlockData = {
  hash: string;
  account: string | null;
  subtype: string;
  amountRaw: string;
  balanceRaw: string;
  height: number;
  timestamp: number;
  confirmed: boolean;
  previous: string | null;
  representative: string | null;
  linkAsAccount: string | null;
  successor: string | null;
};

export type AccountRecord = { kind: "account"; id: string; data: AccountData };
export type BlockRecord = { kind: "block"; id: string; data: BlockData };
export type NanoRecord = AccountRecord | BlockRecord;

export class NanoApiError extends Error {
  constructor(message: string, readonly status: number, readonly unavailable = false) {
    super(message);
  }
}

async function get<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/nano?${new URLSearchParams(params)}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  const isJson = response.headers.get("content-type")?.includes("application/json");
  if (!isJson) throw new NanoApiError("The Nano data endpoint is not deployed.", 404, true);
  const payload = await response.json();
  if (!response.ok) {
    throw new NanoApiError(
      typeof payload?.error === "string" ? payload.error : "Could not load Nano data.",
      response.status,
      response.status === 503,
    );
  }
  return payload as T;
}

export const fetchOverview = (signal?: AbortSignal) => get<NanoOverview>({ action: "overview" }, signal);

export const fetchPriceHistory = (range: PriceRange, signal?: AbortSignal) =>
  get<PriceHistory>({ action: "history", range }, signal);

export const fetchAccount = (address: string, signal?: AbortSignal) =>
  get<AccountRecord>({ action: "account", address }, signal);

export const fetchBlock = (hash: string, signal?: AbortSignal) =>
  get<BlockRecord>({ action: "block", hash }, signal);

export const fetchRecord = (kind: QueryKind, id: string, signal?: AbortSignal): Promise<NanoRecord> =>
  kind === "account" ? fetchAccount(id, signal) : fetchBlock(id, signal);
