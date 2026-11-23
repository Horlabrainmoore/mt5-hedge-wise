import { useState } from "react";
import { Blocks, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRecentBlocks } from "@/hooks/useBitcoin";
import { satsToBtc, shortHash, timeAgo } from "@/lib/bitcoin/format";

const PAGE_SIZE = 12;

type Props = { tipHeight?: number; onSelect: (query: string) => void };

const LiveBlocks = ({ tipHeight, onSelect }: Props) => {
  const blocks = useRecentBlocks(tipHeight);
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(0);

  const activeHeight = selected ?? tipHeight;
  const active = blocks.find((b) => b.data?.data.height === activeHeight)?.data;
  const txids = active?.data.txids ?? [];
  const pages = Math.max(1, Math.ceil(txids.length / PAGE_SIZE));
  const visible = txids.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const choose = (height: number) => {
    setSelected(height === tipHeight ? null : height);
    setPage(0);
  };

  return (
    <section className="panel-gradient rounded-lg border border-border p-4" aria-label="Latest blocks">
      <div className="mb-3 flex items-center gap-2">
        <Blocks className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Latest blocks</h3>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="h-1.5 w-1.5 animate-pulse-glow rounded-full bg-profit" /> Live
        </span>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {!tipHeight || blocks.length === 0
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[76px] w-36 shrink-0" />)
          : blocks.map((query, i) => {
              const height = tipHeight - i;
              const block = query.data?.data;
              const isActive = height === activeHeight;
              return (
                <button key={height} type="button" onClick={() => choose(height)} aria-pressed={isActive}
                  className={`w-36 shrink-0 rounded-md border px-3 py-2 text-left transition-colors ${isActive ? "border-primary bg-primary/10" : "border-border bg-secondary/40 hover:border-primary/50"}`}>
                  <p className="font-mono text-sm font-semibold text-foreground">#{height.toLocaleString()}</p>
                  {block ? (
                    <>
                      <p className="text-[11px] text-muted-foreground">{block.nTx.toLocaleString()} txs · {timeAgo(block.time)}</p>
                      <p className="text-[11px] text-muted-foreground">{satsToBtc(block.totalFees).slice(0, 6)} BTC fees</p>
                    </>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">{query.isError ? "Unavailable" : "Loading…"}</p>
                  )}
                </button>
              );
            })}
      </div>

      {active ? (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Transactions in{" "}
              <button type="button" className="font-mono text-info hover:underline" onClick={() => onSelect(String(active.data.height))}>
                block #{active.data.height.toLocaleString()}
              </button>
              {active.data.nTx > txids.length ? ` (first ${txids.length.toLocaleString()} of ${active.data.nTx.toLocaleString()})` : ` (${txids.length.toLocaleString()})`}
            </p>
            <div className="flex items-center gap-1">
              <Button type="button" variant="outline" size="icon" className="h-7 w-7" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous transactions">
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="px-1 font-mono text-[11px] text-muted-foreground">{page + 1} / {pages}</span>
              <Button type="button" variant="outline" size="icon" className="h-7 w-7" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next transactions">
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {visible.map((txid, i) => (
              <li key={txid}>
                <button type="button" onClick={() => onSelect(txid)} title={txid}
                  className="flex w-full items-center justify-between gap-2 rounded bg-secondary/50 px-2 py-1.5 text-xs hover:bg-secondary">
                  <span className="text-muted-foreground">{page * PAGE_SIZE + i === 0 ? "Miner reward" : `#${page * PAGE_SIZE + i + 1}`}</span>
                  <span className="font-mono text-info">{shortHash(txid, 10, 10)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </section>
  );
};

export default LiveBlocks;
