import { useState, type FormEvent } from "react";
import { Eye, RefreshCw, Trash2, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import CopyButton from "./CopyButton";
import { useAddressRecord, type ScanStatus, type WalletActivity } from "@/hooks/useBitcoin";
import { formatUsd, isBitcoinAddress, satsToBtc, satsToNumber, shortHash, timeAgo } from "@/lib/bitcoin/format";

type Props = {
  address: string | null;
  onAddressChange: (address: string | null) => void;
  priceUsd?: number;
  activity: WalletActivity[];
  scanStatus: ScanStatus;
  lastScanned: number | null;
  onClearActivity: () => void;
  onSelect: (query: string) => void;
};

const SCAN_LABEL: Record<ScanStatus, string> = {
  idle: "Waiting for the next block",
  scanning: "Scanning new block…",
  live: "Watching new blocks",
  unavailable: "Live block scan needs ALCHEMY_API_KEY on the server",
  error: "Block scan failed; retrying on the next block",
};

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-md bg-secondary/50 px-3 py-2">
    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
    <p className="font-mono text-sm text-foreground">{value}</p>
  </div>
);

const WalletCard = ({ address, onAddressChange, priceUsd, activity, scanStatus, lastScanned, onClearActivity, onSelect }: Props) => {
  const [draft, setDraft] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useAddressRecord(address);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    if (!isBitcoinAddress(value)) {
      setInputError("Enter a valid Bitcoin mainnet address (starts with 1, 3 or bc1).");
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
            Paste your public Bitcoin address to track its balance and incoming payments. Never enter a private key or seed phrase here.
          </p>
          <div className="flex gap-2">
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="bc1q… / 1… / 3…" aria-label="Bitcoin address" className="font-mono text-xs" autoComplete="off" spellCheck={false} />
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
                <p className="font-mono text-2xl font-bold text-foreground" data-testid="wallet-balance">{satsToBtc(data.data.balance)} BTC</p>
                {priceUsd ? <p className="text-xs text-muted-foreground">≈ {formatUsd(satsToNumber(data.data.balance) * priceUsd)}</p> : null}
                {data.data.unconfirmedTxs > 0 && (
                  <p className="mt-1 text-xs text-warning">
                    {satsToBtc(data.data.unconfirmedBalance)} BTC pending in {data.data.unconfirmedTxs} unconfirmed transaction{data.data.unconfirmedTxs === 1 ? "" : "s"}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Stat label="Received" value={satsToBtc(data.data.totalReceived)} />
                <Stat label="Sent" value={satsToBtc(data.data.totalSent)} />
                <Stat label="Transactions" value={data.data.txs.toLocaleString()} />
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
              {lastScanned && scanStatus !== "unavailable" ? ` · last checked #${lastScanned.toLocaleString()}` : ""}
            </p>
            {activity.length === 0 ? (
              <p className="rounded-md bg-secondary/40 px-3 py-3 text-xs text-muted-foreground">
                No payments seen since you started watching. A payment appears here as soon as it is included in a block.
              </p>
            ) : (
              <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
                {activity.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 rounded bg-profit/10 px-2 py-1.5 text-xs">
                    <button type="button" className="font-mono text-info hover:underline" title={item.txid} onClick={() => onSelect(item.txid)}>
                      {shortHash(item.txid)}
                    </button>
                    <span className="text-muted-foreground">#{item.height.toLocaleString()} · {timeAgo(item.time)}</span>
                    <span className="font-mono text-profit">+{satsToBtc(item.sats)}</span>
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
