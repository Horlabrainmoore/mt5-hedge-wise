import { Blocks } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { AccountBlock } from "@/lib/nano/api";
import { rawToXno, shortHash, timeAgo } from "@/lib/nano/format";

type Props = { address: string | null; blocks: AccountBlock[]; loading?: boolean; onSelect: (query: string) => void };

const TYPE_LABEL: Record<string, string> = {
  send: "Send",
  receive: "Receive",
  epoch: "Epoch",
  open: "Open",
  change: "Change",
};

const LiveBlocks = ({ address, blocks, loading, onSelect }: Props) => (
  <section className="panel-gradient rounded-lg border border-border p-4" aria-label="Latest blocks">
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <Blocks className="h-4 w-4 text-primary" />
      <h3 className="text-sm font-semibold text-foreground">Latest blocks</h3>
      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="h-1.5 w-1.5 animate-pulse-glow rounded-full bg-profit" /> Live
      </span>
      <span className="text-[11px] text-muted-foreground">of the watched account</span>
    </div>

    {!address ? (
      <p className="rounded-md bg-secondary/40 px-3 py-6 text-center text-xs text-muted-foreground">
        Watch an account above to see its latest blocks.
      </p>
    ) : loading ? (
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}
      </div>
    ) : blocks.length === 0 ? (
      <p className="rounded-md bg-secondary/40 px-3 py-6 text-center text-xs text-muted-foreground">
        This account has no blocks on the Nano network yet.
      </p>
    ) : (
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {blocks.map((block) => (
          <li key={block.hash}>
            <button type="button" onClick={() => onSelect(block.hash)} title={block.hash}
              className="flex w-full items-center justify-between gap-2 rounded bg-secondary/50 px-2 py-1.5 text-xs hover:bg-secondary">
              <span className="flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${block.type === "receive" ? "bg-profit/15 text-profit" : block.type === "send" ? "bg-warning/15 text-warning" : "bg-secondary text-muted-foreground"}`}>
                  {TYPE_LABEL[block.type] ?? block.type}
                </span>
                <span className="font-mono text-muted-foreground">#{block.height.toLocaleString()}</span>
              </span>
              <span className="flex items-center gap-2">
                {block.amountRaw !== "0" && <span className="font-mono text-foreground">{rawToXno(block.amountRaw)} XNO</span>}
                <span className="font-mono text-info">{shortHash(block.hash, 8, 8)}</span>
                <span className="text-muted-foreground">{timeAgo(block.timestamp)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default LiveBlocks;
