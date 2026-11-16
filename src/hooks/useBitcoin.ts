import { useCallback, useEffect, useRef, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BitcoinApiError, fetchBlockActivity, fetchOverview, fetchPriceHistory, type PriceRange,
} from "@/lib/bitcoin/api";
import { fetchChainTip, fetchRecord } from "@/lib/bitcoin/explorer";
import { isBitcoinAddress, satsToBtc } from "@/lib/bitcoin/format";

const ADDRESS_KEY = "btc_watch_address";
const ACTIVITY_KEY = "btc_wallet_activity";
const MAX_ACTIVITY = 50;
const INITIAL_SCAN_DEPTH = 3;
const SCAN_RETRY_MS = 15_000;

const noRetryWhenUnavailable = (count: number, error: unknown) =>
  !(error instanceof BitcoinApiError && error.unavailable) && count < 2;

export const useChainTip = () =>
  useQuery({ queryKey: ["btc", "tip"], queryFn: ({ signal }) => fetchChainTip(signal), refetchInterval: 20_000 });

export const useBitcoinOverview = () =>
  useQuery({
    queryKey: ["btc", "overview"],
    queryFn: ({ signal }) => fetchOverview(signal),
    refetchInterval: (query) =>
      query.state.error instanceof BitcoinApiError && query.state.error.unavailable ? false : 20_000,
    retry: noRetryWhenUnavailable,
  });

export const usePriceHistory = (range: PriceRange) =>
  useQuery({
    queryKey: ["btc", "history", range],
    queryFn: ({ signal }) => fetchPriceHistory(range, signal),
    staleTime: 60_000,
    retry: noRetryWhenUnavailable,
  });

export const useAddressRecord = (address: string | null) =>
  useQuery({
    queryKey: ["btc", "address", address],
    queryFn: ({ signal }) => fetchRecord("address", address as string, signal),
    enabled: !!address,
    refetchInterval: 30_000,
  });

export const useTxRecord = (txid: string | null) =>
  useQuery({
    queryKey: ["btc", "tx", txid],
    queryFn: ({ signal }) => fetchRecord("tx", txid as string, signal),
    enabled: !!txid,
    staleTime: 30_000,
  });

/** The latest `count` blocks, newest first. Confirmed blocks never change, so they are cached for good. */
export const useRecentBlocks = (tipHeight: number | undefined, count = 6) =>
  useQueries({
    queries: Array.from({ length: tipHeight ? count : 0 }, (_, i) => {
      const height = (tipHeight as number) - i;
      return {
        queryKey: ["btc", "block", height],
        queryFn: ({ signal }: { signal: AbortSignal }) => fetchRecord("block", height, signal),
        staleTime: Infinity,
      };
    }),
  });

export type WalletActivity = {
  id: string;
  txid: string;
  sats: number;
  height: number;
  time: number;
};

function readActivity(address: string): WalletActivity[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(`${ACTIVITY_KEY}:${address}`) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Watch-only wallet: stores just a public address in this browser. No keys are ever involved. */
export function useWatchedAddress() {
  const [address, setAddressState] = useState<string | null>(() => {
    const stored = localStorage.getItem(ADDRESS_KEY);
    return stored && isBitcoinAddress(stored) ? stored : null;
  });

  const setAddress = useCallback((next: string | null) => {
    if (next) localStorage.setItem(ADDRESS_KEY, next);
    else localStorage.removeItem(ADDRESS_KEY);
    setAddressState(next);
  }, []);

  return { address, setAddress };
}

export type ScanStatus = "idle" | "scanning" | "live" | "unavailable" | "error";

/**
 * Scans each new block for outputs paying `address` and records them as they confirm.
 * The scan runs server-side (one verbose block read), so the browser never downloads a full block.
 */
export function useWalletActivity(address: string | null, tipHeight: number | undefined) {
  const [activity, setActivity] = useState<WalletActivity[]>([]);
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [lastScanned, setLastScanned] = useState<number | null>(null);
  const [retry, setRetry] = useState(0);
  const scanned = useRef<Set<number>>(new Set());
  const primed = useRef(false);

  useEffect(() => {
    scanned.current = new Set();
    primed.current = false;
    setLastScanned(null);
    setStatus("idle");
    setActivity(address ? readActivity(address) : []);
  }, [address]);

  useEffect(() => {
    if (!address || !tipHeight) return;
    const controller = new AbortController();
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const announce = primed.current;
    const from = primed.current ? Math.max(...scanned.current) + 1 : tipHeight - INITIAL_SCAN_DEPTH + 1;
    const heights: number[] = [];
    for (let h = Math.max(from, tipHeight - INITIAL_SCAN_DEPTH + 1); h <= tipHeight; h++) {
      if (!scanned.current.has(h)) heights.push(h);
    }
    if (heights.length === 0) return;

    (async () => {
      setStatus("scanning");
      for (const height of heights) {
        const result = await fetchBlockActivity(address, height, controller.signal);
        scanned.current.add(height);
        setLastScanned(height);
        if (result.received.length === 0) continue;

        const found = result.received.map((o) => ({
          id: `${o.txid}:${o.n}`, txid: o.txid, sats: o.sats, height: result.block.height, time: result.block.time,
        }));
        setActivity((prev) => {
          const known = new Set(prev.map((a) => a.id));
          const fresh = found.filter((a) => !known.has(a.id));
          if (fresh.length === 0) return prev;
          const next = [...fresh, ...prev].sort((a, b) => b.height - a.height).slice(0, MAX_ACTIVITY);
          localStorage.setItem(`${ACTIVITY_KEY}:${address}`, JSON.stringify(next));
          return next;
        });
        if (announce) {
          const total = found.reduce((sum, a) => sum + a.sats, 0);
          toast.success(`Received ${satsToBtc(total)} BTC`, { description: `Confirmed in block #${height.toLocaleString()}` });
        }
      }
      primed.current = true;
      setStatus("live");
    })().catch((error) => {
      if (controller.signal.aborted) return;
      const unavailable = error instanceof BitcoinApiError && error.unavailable;
      setStatus(unavailable ? "unavailable" : "error");
      // The server's node can briefly trail the tip the browser sees; try the same blocks again.
      if (!unavailable) retryTimer = setTimeout(() => setRetry((n) => n + 1), SCAN_RETRY_MS);
    });

    return () => {
      controller.abort();
      clearTimeout(retryTimer);
    };
  }, [address, tipHeight, retry]);

  const clear = useCallback(() => {
    if (address) localStorage.removeItem(`${ACTIVITY_KEY}:${address}`);
    setActivity([]);
  }, [address]);

  return { activity, status, lastScanned, clear };
}
