import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CopyButton from "./CopyButton";
import type { ExplorerRecord, TxVin, TxVout } from "@/lib/bitcoin/explorer";
import { formatUsd, satsToBtc, satsToNumber, shortHash, timeAgo } from "@/lib/bitcoin/format";

type Props = {
  record: ExplorerRecord;
  priceUsd?: number;
  highlightAddress?: string | null;
  onSelect: (query: string) => void;
};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-border/50 py-1.5 text-xs last:border-0">
    <span className="shrink-0 text-muted-foreground">{label}</span>
    <span className="min-w-0 break-all text-right font-mono text-foreground">{children}</span>
  </div>
);

const Btc = ({ sats, priceUsd }: { sats: string | number; priceUsd?: number }) => (
  <>
    {satsToBtc(sats)} BTC
    {priceUsd ? <span className="ml-1.5 text-muted-foreground">({formatUsd(satsToNumber(sats) * priceUsd)})</span> : null}
  </>
);

const LinkButton = ({ value, onSelect }: { value: string; onSelect: (q: string) => void }) => (
  <button type="button" className="font-mono text-info hover:underline" title={value} onClick={() => onSelect(value)}>
    {shortHash(value, 10, 10)}
  </button>
);

const IoList = ({ title, items, highlightAddress, onSelect }: {
  title: string; items: (TxVin | TxVout)[]; highlightAddress?: string | null; onSelect: (q: string) => void;
}) => (
  <div className="min-w-0 flex-1">
    <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">{title} ({items.length})</p>
    <ul className="max-h-48 space-y-1 overflow-y-auto pr-1">
      {items.slice(0, 50).map((item) => {
        const address = item.addresses?.[0];
        const mine = !!address && address === highlightAddress;
        return (
          <li key={item.n} className={`flex items-center justify-between gap-2 rounded px-2 py-1 text-xs ${mine ? "bg-primary/15 ring-1 ring-primary/40" : "bg-secondary/50"}`}>
            {"coinbase" in item && item.coinbase ? (
              <span className="text-accent">Newly mined coins</span>
            ) : address ? (
              <LinkButton value={address} onSelect={onSelect} />
            ) : (
              <span className="text-muted-foreground">Data / non-standard</span>
            )}
            <span className="shrink-0 font-mono text-foreground">{item.value ? satsToBtc(item.value) : "—"}</span>
          </li>
        );
      })}
      {items.length > 50 && <li className="px-2 text-xs text-muted-foreground">+ {items.length - 50} more on Bitcoin.com</li>}
    </ul>
  </div>
);

const RecordView = ({ record, priceUsd, highlightAddress, onSelect }: Props) => {
  const title = record.kind === "tx" ? "Transaction" : record.kind === "block" ? `Block #${record.data.height.toLocaleString()}` : "Address";
  const id = record.kind === "block" ? record.data.hash : record.id;

  return (
    <div className="space-y-3" data-testid={`record-${record.kind}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="secondary" className="shrink-0">{title}</Badge>
          <span className="truncate font-mono text-xs text-muted-foreground" title={id}>{shortHash(id, 12, 12)}</span>
          <CopyButton value={id} label={`Copy ${record.kind} id`} />
        </div>
        <Button asChild variant="outline" size="sm" className="h-7 text-xs">
          <a href={record.url} target="_blank" rel="noreferrer">
            Open on Bitcoin.com <ExternalLink className="ml-1.5 h-3 w-3" />
          </a>
        </Button>
      </div>

      <p className="rounded-md bg-secondary/60 px-3 py-2 text-sm text-foreground">{record.explanation}</p>

      {record.kind === "tx" && (
        <>
          <div>
            <Row label="Status">
              {record.data.confirmations > 0
                ? <span className="text-profit">Confirmed ({record.data.confirmations.toLocaleString()} confirmations)</span>
                : <span className="text-warning">Unconfirmed (in mempool)</span>}
            </Row>
            {record.data.blockHeight !== undefined && record.data.confirmations > 0 ? (
              <Row label="Block">
                <button type="button" className="text-info hover:underline" onClick={() => onSelect(String(record.data.blockHeight))}>
                  #{record.data.blockHeight!.toLocaleString()}
                </button>
                {record.data.blockTime ? <span className="ml-1.5 text-muted-foreground">{timeAgo(record.data.blockTime)}</span> : null}
              </Row>
            ) : null}
            <Row label="Amount moved"><Btc sats={record.data.value} priceUsd={priceUsd} /></Row>
            <Row label="Fee">
              <Btc sats={record.data.fees} priceUsd={priceUsd} />
              {record.data.vsize > 0 && Number(record.data.fees) > 0 && (
                <span className="ml-1.5 text-muted-foreground">{(Number(record.data.fees) / record.data.vsize).toFixed(1)} sat/vB</span>
              )}
            </Row>
            <Row label="Size">{record.data.vsize.toLocaleString()} vB</Row>
          </div>
          <div className="flex flex-col gap-3 md:flex-row">
            <IoList title="From" items={record.data.vin} highlightAddress={highlightAddress} onSelect={onSelect} />
            <IoList title="To" items={record.data.vout} highlightAddress={highlightAddress} onSelect={onSelect} />
          </div>
        </>
      )}

      {record.kind === "block" && (
        <div>
          <Row label="Mined">{new Date(record.data.time * 1000).toLocaleString()} ({timeAgo(record.data.time)})</Row>
          <Row label="Transactions">{record.data.nTx.toLocaleString()}</Row>
          <Row label="Total output"><Btc sats={record.data.totalOutputValue} priceUsd={priceUsd} /></Row>
          <Row label="Fees paid to miner"><Btc sats={record.data.totalFees} priceUsd={priceUsd} /></Row>
          {record.data.medianFeeRate !== undefined && <Row label="Median fee rate">{record.data.medianFeeRate.toFixed(2)} sat/vB</Row>}
          <Row label="Size">{(record.data.size / 1_000_000).toFixed(2)} MB</Row>
          <Row label="Confirmations">{record.data.confirmations.toLocaleString()}</Row>
          {record.data.coinbaseMessage && <Row label="Miner tag">{record.data.coinbaseMessage}</Row>}
        </div>
      )}

      {record.kind === "address" && (
        <div>
          <Row label="Balance"><Btc sats={record.data.balance} priceUsd={priceUsd} /></Row>
          <Row label="Total received"><Btc sats={record.data.totalReceived} priceUsd={priceUsd} /></Row>
          <Row label="Total sent"><Btc sats={record.data.totalSent} priceUsd={priceUsd} /></Row>
          <Row label="Pending">
            {record.data.unconfirmedTxs > 0
              ? <span className="text-warning">{satsToBtc(record.data.unconfirmedBalance)} BTC in {record.data.unconfirmedTxs} tx</span>
              : "None"}
          </Row>
          <Row label="Transactions">{record.data.txs.toLocaleString()}</Row>
        </div>
      )}
    </div>
  );
};

export default RecordView;
