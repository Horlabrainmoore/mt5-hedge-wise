import type { QueryKind } from "./format";

/** Client for the keyless, read-only Bitcoin.com Explorer API (60 uncached requests/min per IP). */
const EXPLORER_BASE = "https://www.bitcoin.com/explorer/btc";
const EXPLORER_MCP = "https://www.bitcoin.com/api/explorer/mcp/";

export type TxVin = { n: number; coinbase?: boolean; value?: string; addresses?: string[] };
export type TxVout = { n: number; value: string; scriptType?: string; spent?: boolean; addresses?: string[] };

export type TxData = {
  txid: string;
  blockHeight?: number;
  blockTime?: number;
  confirmations: number;
  size: number;
  vsize: number;
  value: string;
  valueIn: string;
  fees: string;
  rbf?: boolean;
  vin: TxVin[];
  vout: TxVout[];
};

export type BlockData = {
  hash: string;
  height: number;
  time: number;
  size: number;
  weight: number;
  nTx: number;
  confirmations: number;
  difficulty: number;
  totalFees: string;
  totalOutputValue: string;
  medianFeeRate?: number;
  coinbaseMessage?: string;
  txids: string[];
};

export type AddressData = {
  address: string;
  balance: string;
  totalReceived: string;
  totalSent: string;
  unconfirmedBalance: string;
  unconfirmedTxs: number;
  txs: number;
  utxoCount?: number;
};

type RecordBase = { id: string; explanation: string; url: string; asOf: string };
export type TxRecord = RecordBase & { kind: "tx"; data: TxData };
export type BlockRecord = RecordBase & { kind: "block"; data: BlockData };
export type AddressRecord = RecordBase & { kind: "address"; data: AddressData };
export type ExplorerRecord = TxRecord | BlockRecord | AddressRecord;

export type ChainTip = { height: number; hash: string; time: number };

export class ExplorerError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function fetchRecord(kind: "tx", id: string, signal?: AbortSignal): Promise<TxRecord>;
export async function fetchRecord(kind: "block", id: string | number, signal?: AbortSignal): Promise<BlockRecord>;
export async function fetchRecord(kind: "address", id: string, signal?: AbortSignal): Promise<AddressRecord>;
export async function fetchRecord(kind: QueryKind, id: string | number, signal?: AbortSignal): Promise<ExplorerRecord>;
export async function fetchRecord(kind: QueryKind, id: string | number, signal?: AbortSignal): Promise<ExplorerRecord> {
  const response = await fetch(`${EXPLORER_BASE}/${kind}/${encodeURIComponent(String(id))}/?format=json`, { signal });
  if (!response.ok) {
    const message =
      response.status === 404
        ? "No such record on the Bitcoin blockchain."
        : response.status === 429
          ? "Bitcoin.com rate limit reached. Try again in a minute."
          : "Bitcoin.com Explorer is unavailable right now.";
    throw new ExplorerError(message, response.status);
  }
  return (await response.json()) as ExplorerRecord;
}

/** Looks up a 64-hex id as the guessed kind, then as the other kind if it is not found. */
export async function searchRecord(kind: QueryKind, query: string, signal?: AbortSignal): Promise<ExplorerRecord> {
  try {
    return await fetchRecord(kind, query, signal);
  } catch (error) {
    const isHash = /^[0-9a-fA-F]{64}$/.test(query);
    if (isHash && error instanceof ExplorerError && error.status === 404) {
      return fetchRecord(kind === "tx" ? "block" : "tx", query, signal);
    }
    throw error;
  }
}

export async function fetchChainTip(signal?: AbortSignal): Promise<ChainTip> {
  const response = await fetch(EXPLORER_MCP, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_chain_tip", arguments: {} },
    }),
    signal,
  });
  if (!response.ok) throw new ExplorerError("Could not read the latest Bitcoin block.", response.status);
  const payload = await response.json();
  const data = payload?.result?.structuredContent?.data;
  if (typeof data?.bestHeight !== "number") {
    throw new ExplorerError("Could not read the latest Bitcoin block.", 502);
  }
  return { height: data.bestHeight, hash: data.bestHash, time: data.bestBlockTime };
}
