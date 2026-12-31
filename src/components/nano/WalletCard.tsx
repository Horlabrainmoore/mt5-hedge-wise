import { useState, type FormEvent } from "react";
import { Eye, RefreshCw, Trash2, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import CopyButton from "./CopyButton";
import { useAccountRecord, type ScanStatus, type WalletActivity } from "@/hooks/useNano";
import { formatUsd, normalizeAddress, rawToNumber, rawToXno, shortHash, timeAgo } from "@/lib/nano/format";

type Props = {
  address: string | null;
  onAddressChange: (address: string | null) => void;
  priceUsd?: number;
  activity: WalletActivity[];
  scanStatus: ScanStatus;
  lastChecked: number | null;
  onClearActivity: () => void;
  onSelect: (query: string) => void;
};

const SCAN_LABEL: Record<ScanStatus, string> = {
  idle: "Waiting for incoming sends",
  scanning: "Checking for incoming sends…",
  live: "Watching for incoming sends",
  unavailable: "Nano node RPC is unavailable",
  error: "Account refresh failed; retrying shortly",
};

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-md bg-secondary/50 px-3 py-2">
    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
    <p className="font-mono text-sm text-foreground">{value}</p>
  </div>
);

const WalletCard = ({ address, onAddressChange, priceUsd, activity, scanStatus, lastChecked, onClearActivity, onSelect }: Props) => {
  const [draft, setDraft] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useAccountRecord(address);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = normalizeAddress(draft);
    if (!value) {
      setInputError("Enter a valid Nano address (starts with nano_ or xrb_).");
      return;
    }
    setInputError(null);
    setDraft("");
    onAddressChange(value);
  };

  return (
    <section className="panel-gradient rounded-lg border border-border p-4" aria-label="Watch-only wallet">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Wallet</h3>
          <Badge variant="outline" className="gap-1 text-[10px]"><Eye className="h-3 w-3" /> Watch-only</Badge>
        </div>
        {address && (
          <div className="flex gap-1">
            <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className={`mr-1.5 h-3 w-3 ${isFetching ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => onAddressChange(null)}>
              <Trash2 className="mr-1.5 h-3 w-3" /> Remove
            </Button>
          </div>
        )}
      </div>

      {!address ? (
        <form onSubmit={submit} className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Paste your public Nano address to track its balance and incoming payments. Never enter a private key or seed phrase here.
          </p>
          <div className="flex gap-2">
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="nano_… / xrb_…" aria-label="Nano address" className="font-mono text-xs" autoComplete="off" spellCheck={false} />
            <Button type="submit" size="sm">Watch</Button>
          </div>
          {inputError && <p role="alert" className="text-xs text-loss">{inputError}</p>}
        </form>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-1">
            <button type="button" className="truncate font-mono text-xs text-info hover:underline" title={address} onClick={() => onSelect(address)}>
              {address}
            </button>
            <CopyButton value={address} label="Copy address" />
          </div>

          {isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : error || !data ? (
            <p role="alert" className="text-xs text-loss">{error instanceof Error ? error.message : "Could not load this address."}</p>
          ) : (
            <>
              <div>
                <p className="font-mono text-2xl font-bold text-foreground" data-testid="wallet-balance">{rawToXno(data.data.balanceRaw)} XNO</p>
                {priceUsd ? <p className="text-xs text-muted-foreground">≈ {formatUsd(rawToNumber(data.data.balanceRaw) * priceUsd)}</p> : null}
                {data.data.receivableRaw !== "0" && (
                  <p className="mt-1 text-xs text-warning">
                    {rawToXno(data.data.receivableRaw)} XNO pending in {data.data.receivable.length} incoming send{data.data.receivable.length === 1 ? "" : "s"}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Stat label="Receivable" value={rawToXno(data.data.receivableRaw)} />
                <Stat label="Blocks" value={data.data.blockCount.toLocaleString()} />
                <Stat label="Confirmed" value={data.data.confirmationHeight.toLocaleString()} />
              </div>
            </>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Incoming payments</p>
              {activity.length > 0 && (
                <button type="button" className="text-[11px] text-muted-foreground hover:text-foreground" onClick={onClearActivity}>Clear</button>
              )}
            </div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground" data-testid="scan-status">
              <span className={`h-1.5 w-1.5 rounded-full ${scanStatus === "live" ? "bg-profit animate-pulse-glow" : scanStatus === "scanning" ? "bg-warning" : "bg-muted-foreground"}`} />
              {SCAN_LABEL[scanStatus]}
              {lastChecked && scanStatus !== "unavailable" ? ` · last checked ${timeAgo(lastChecked)}` : ""}
            </p>
            {activity.length === 0 ? (
              <p className="rounded-md bg-secondary/40 px-3 py-3 text-xs text-muted-foreground">
                No payments seen since you started watching. A send appears here as soon as the node lists it as receivable.
              </p>
            ) : (
              <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {activity.map((item) => (
                  <li key={item.hash} className="flex items-center justify-between gap-2 rounded bg-profit/10 px-2 py-1.5 text-xs">
                    <button type="button" className="font-mono text-info hover:underline" title={item.hash} onClick={() => onSelect(item.hash)}>
                      {shortHash(item.hash)}
                    </button>
                    <span className="text-muted-foreground">
                      {item.source ? `from ${shortHash(item.source, 6, 6)} · ` : ""}{timeAgo(item.detectedAt)}
                    </span>
                    <span className="font-mono text-profit">+{rawToXno(item.amountRaw)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default WalletCard;
