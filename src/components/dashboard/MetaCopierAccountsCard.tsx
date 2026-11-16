import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

type AccountsResponse = {
  accounts: unknown[];
};

/** Displays only the account count; account details are not copied into browser storage. */
const MetaCopierAccountsCard = () => {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAccounts = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/metacopier/accounts", {
        method: "GET",
        headers: { Accept: "application/json" },
        signal,
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === "object" && payload !== null && "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not load MetaCopier accounts.";
        throw new Error(message);
      }

      if (
        typeof payload !== "object" || payload === null ||
        !("accounts" in payload) || !Array.isArray(payload.accounts)
      ) {
        throw new Error("MetaCopier returned an unexpected response.");
      }

      setCount((payload as AccountsResponse).accounts.length);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setError(cause instanceof Error ? cause.message : "Unable to load accounts.");
      setCount(null);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAccounts(controller.signal);
    return () => controller.abort();
  }, [loadAccounts]);

  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-live="polite">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-foreground">MetaCopier accounts</h2>
            <p className="text-sm text-muted-foreground">
              {loading ? "Loading accounts…" : error ?? `${count ?? 0} accounts connected`}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadAccounts()}
          disabled={loading}
          aria-label="Refresh MetaCopier accounts"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span className="ml-2">Refresh</span>
        </Button>
      </div>
    </section>
  );
};

export default MetaCopierAccountsCard;
