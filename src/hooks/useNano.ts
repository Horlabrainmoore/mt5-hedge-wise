import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  NanoApiError, fetchAccount, fetchBlock, fetchOverview, fetchPriceHistory, type PriceRange,
} from "@/lib/nano/api";
import { isNanoAddress, rawToXno, shortHash } from "@/lib/nano/format";

const ADDRESS_KEY = "xno_watch_address";
const ACTIVITY_KEY = "xno_wallet_activity";
const MAX_ACTIVITY = 50;

const noRetryWhenUnavailable = (count: number, error: unknown) =>
  !(error instanceof NanoApiError && error.unavailable) && count < 2;

export const useNanoOverview = () =>
  useQuery({
    queryKey: ["xno", "overview"],
    queryFn: ({ signal }) => fetchOverview(signal),
    refetchInterval: (query) =>
      query.state.error instanceof NanoApiError && query.state.error.unavailable ? false : 20_000,
    retry: noRetryWhenUnavailable,
  });

export const usePriceHistory = (range: PriceRange) =>
  useQuery({
    queryKey: ["xno", "price-history", range],
    queryFn: ({ signal }) => fetchPriceHistory(range, signal),
    staleTime: 60_000,
    retry: noRetryWhenUnavailable,
  });

export const useAccountRecord = (address: string | null) =>
  useQuery({
    queryKey: ["xno", "account", address],
    queryFn: ({ signal }) => fetchAccount(address as string, signal),
    enabled: !!address,
    refetchInterval: 15_000,
    retry: noRetryWhenUnavailable,
  });

export const useBlockRecord = (hash: string | null) =>
  useQuery({
    queryKey: ["xno", "block", hash],
    queryFn: ({ signal }) => fetchBlock(hash as string, signal),
    enabled: !!hash,
    staleTime: 30_000,
    retry: false,
  });

export type WalletActivity = {
  hash: string;
  amountRaw: string;
  source: string | null;
  detectedAt: number;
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
    return stored && isNanoAddress(stored) ? stored : null;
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
 * Watches the account's receivable sends (incoming payments the account has not received yet).
 * Each hash is recorded once, so a payment appears here as soon as the node lists it.
 */
export function useWalletActivity(address: string | null) {
  const query = useAccountRecord(address);
  const [activity, setActivity] = useState<WalletActivity[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const primed = useRef(false);

  useEffect(() => {
    const stored = address ? readActivity(address) : [];
    setActivity(stored);
    seen.current = new Set(stored.map((item) => item.hash));
    primed.current = false;
  }, [address]);

  useEffect(() => {
    if (!address || !query.data) return;
    const entries = query.data.data.receivable;
    const fresh = entries.filter((entry) => !seen.current.has(entry.hash));
    if (fresh.length === 0) {
      primed.current = true;
      return;
    }
    fresh.forEach((entry) => seen.current.add(entry.hash));
    const detectedAt = Math.floor(Date.now() / 1000);
    const added = fresh.map((entry) => ({
      hash: entry.hash,
      amountRaw: entry.amountRaw,
      source: entry.source,
      detectedAt,
    }));
    setActivity((prev) => {
      const known = new Set(prev.map((item) => item.hash));
      const next = [...added.filter((item) => !known.has(item.hash)), ...prev].slice(0, MAX_ACTIVITY);
      localStorage.setItem(`${ACTIVITY_KEY}:${address}`, JSON.stringify(next));
      return next;
    });
    if (primed.current) {
      const total = fresh.reduce((sum, entry) => sum + BigInt(entry.amountRaw || "0"), 0n);
      const from = fresh[0].source ? ` from ${shortHash(fresh[0].source, 10, 10)}` : "";
      toast.success(`Received ${rawToXno(total)} XNO`, { description: `Pending receipt${from}` });
    }
    primed.current = true;
  }, [address, query.data]);

  const clear = useCallback(() => {
    if (address) localStorage.removeItem(`${ACTIVITY_KEY}:${address}`);
    setActivity([]);
  }, [address]);

  let status: ScanStatus = "idle";
  if (address) {
    if (query.error) {
      status = query.error instanceof NanoApiError && query.error.unavailable ? "unavailable" : "error";
    } else if (query.data) {
      status = "live";
    } else if (query.isFetching) {
      status = "scanning";
    }
  }
  const lastChecked = query.dataUpdatedAt ? Math.floor(query.dataUpdatedAt / 1000) : null;

  return { activity, status, lastChecked, clear };
}
