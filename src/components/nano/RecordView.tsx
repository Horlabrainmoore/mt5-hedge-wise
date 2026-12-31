import { Badge } from "@/components/ui/badge";
import CopyButton from "./CopyButton";
import type { NanoRecord, ReceivableEntry } from "@/lib/nano/api";
import { formatUsd, rawToNumber, rawToXno, shortHash, timeAgo } from "@/lib/nano/format";

type Props = {
  record: NanoRecord;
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

const Xno = ({ raw, priceUsd }: { raw: string; priceUsd?: number }) => (
  <>
    {rawToXno(raw)} XNO
    {priceUsd ? <span className="ml-1.5 text-muted-foreground">({formatUsd(rawToNumber(raw) * priceUsd)})</span> : null}
  </>
);

const LinkButton = ({ value, onSelect }: { value: string; onSelect: (q: string) => void }) => (
  <button type="button" className="font-mono text-info hover:underline" title={value} onClick={() => onSelect(value)}>
    {shortHash(value, 10, 10)}
  </button>
);

const isZero = (value: string | null) => !value || /^0+$/.test(value);

const ReceivableList = ({ items, priceUsd, onSelect }: {
  items: ReceivableEntry[]; priceUsd?: number; onSelect: (q: string) => void;
}) => (
  <div>
    <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Pending receives ({items.length})</p>
    {items.length === 0 ? (
      <p className="rounded-md bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">None</p>
    ) : (
      <ul className="max-h-48 space-y-1 overflow-y-auto pr-1">
        {items.slice(0, 50).map((item) => (
          <li key={item.hash} className="flex items-center justify-between gap-2 rounded bg-secondary/50 px-2 py-1 text-xs">
            <LinkButton value={item.hash} onSelect={onSelect} />
            {item.source ? (
              <span className="text-muted-foreground">from <LinkButton value={item.source} onSelect={onSelect} /></span>
            ) : null}
            <span className="shrink-0 font-mono text-foreground"><Xno raw={item.amountRaw} priceUsd={priceUsd} /></span>
          </li>
        ))}
      </ul>
    )}
  </div>
);

const RecordView = ({ record, priceUsd, highlightAddress, onSelect }: Props) => {
  const title = record.kind === "block" ? "Block" : "Account";
  const id = record.kind === "block" ? record.data.hash : record.data.address;
  const mine = record.kind === "account" && record.data.address === highlightAddress;

  return (
    <div className="space-y-3" data-testid={`record-${record.kind}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="secondary" className="shrink-0">{title}</Badge>
          {mine && <Badge variant="outline" className="shrink-0 text-[10px]">Watched</Badge>}
          <span className="truncate font-mono text-xs text-muted-foreground" title={id}>{shortHash(id, 12, 12)}</span>
          <CopyButton value={id} label={`Copy ${record.kind} id`} />
        </div>
      </div>

      {record.kind === "block" && (
        <div>
          <Row label="Status">
            {record.data.confirmed
              ? <span className="text-profit">Confirmed by quorum</span>
              : <span className="text-warning">Unconfirmed</span>}
          </Row>
          {record.data.account && (
            <Row label="Account">
              <LinkButton value={record.data.account} onSelect={onSelect} />
            </Row>
          )}
          <Row label="Type">{record.data.subtype}</Row>
          <Row label="Amount"><Xno raw={record.data.amountRaw} priceUsd={priceUsd} /></Row>
          <Row label="Balance after"><Xno raw={record.data.balanceRaw} priceUsd={priceUsd} /></Row>
          <Row label="Height">#{record.data.height.toLocaleString()}</Row>
          <Row label="Time">
            {new Date(record.data.timestamp * 1000).toLocaleString()} ({timeAgo(record.data.timestamp)})
          </Row>
          {!isZero(record.data.representative) && (
            <Row label="Representative">
              <LinkButton value={record.data.representative!} onSelect={onSelect} />
            </Row>
          )}
          {record.data.linkAsAccount && (
            <Row label="Linked account">
              <LinkButton value={record.data.linkAsAccount} onSelect={onSelect} />
            </Row>
          )}
          {!isZero(record.data.previous) && (
            <Row label="Previous">
              <LinkButton value={record.data.previous!} onSelect={onSelect} />
            </Row>
          )}
          {!isZero(record.data.successor) && (
            <Row label="Successor">
              <LinkButton value={record.data.successor!} onSelect={onSelect} />
            </Row>
          )}
        </div>
      )}

      {record.kind === "account" && (
        <>
          <div>
            <Row label="Balance"><Xno raw={record.data.balanceRaw} priceUsd={priceUsd} /></Row>
            <Row label="Receivable"><Xno raw={record.data.receivableRaw} priceUsd={priceUsd} /></Row>
            <Row label="Frontier">
              {isZero(record.data.frontier) ? "None" : <LinkButton value={record.data.frontier!} onSelect={onSelect} />}
            </Row>
            <Row label="Representative">
              {isZero(record.data.representative) ? "None" : <LinkButton value={record.data.representative!} onSelect={onSelect} />}
            </Row>
            <Row label="Blocks">{record.data.blockCount.toLocaleString()}</Row>
            <Row label="Confirmed height">{record.data.confirmationHeight.toLocaleString()}</Row>
            <Row label="Last activity">
              {record.data.modifiedAt > 0
                ? `${new Date(record.data.modifiedAt * 1000).toLocaleString()} (${timeAgo(record.data.modifiedAt)})`
                : "None"}
            </Row>
          </div>
          <ReceivableList items={record.data.receivable} priceUsd={priceUsd} onSelect={onSelect} />
        </>
      )}
    </div>
  );
};

export default RecordView;
