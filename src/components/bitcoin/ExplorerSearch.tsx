import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import RecordView from "./RecordView";
import { searchRecord } from "@/lib/bitcoin/explorer";
import { classifyQuery, normalizeAddress } from "@/lib/bitcoin/format";

type Props = {
  query: string | null;
  onQueryChange: (query: string | null) => void;
  priceUsd?: number;
  highlightAddress?: string | null;
};

const ExplorerSearch = ({ query, onQueryChange, priceUsd, highlightAddress }: Props) => {
  const [draft, setDraft] = useState(query ?? "");
  const [inputError, setInputError] = useState<string | null>(null);
  const kind = query ? classifyQuery(query) : null;

  useEffect(() => {
    setDraft(query ?? "");
    setInputError(null);
  }, [query]);

  const { data, isFetching, error } = useQuery({
    queryKey: ["btc", "search", query],
    queryFn: ({ signal }) => searchRecord(kind!, query!, signal),
    enabled: !!query && !!kind,
    staleTime: 15_000,
    retry: false,
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = normalizeAddress(draft) ?? draft.trim();
    if (!classifyQuery(value)) {
      setInputError("Enter a block height, a 64-character block hash or transaction ID, or a Bitcoin address.");
      return;
    }
    onQueryChange(value);
  };

  return (
    <section id="explorer" className="panel-gradient scroll-mt-20 rounded-lg border border-border p-4" aria-label="Bitcoin explorer">
      <div className="mb-3 flex items-center gap-2">
        <Search className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Explorer</h3>
        <span className="text-[11px] text-muted-foreground">Powered by Bitcoin.com</span>
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Block height, block hash, transaction ID or address" aria-label="Search the Bitcoin blockchain" className="font-mono text-xs" autoComplete="off" spellCheck={false} />
        <Button type="submit" size="sm" disabled={isFetching}>Search</Button>
        {query && (
          <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={() => onQueryChange(null)} aria-label="Clear search">
            <X className="h-4 w-4" />
          </Button>
        )}
      </form>
      {inputError && <p role="alert" className="mt-2 text-xs text-loss">{inputError}</p>}

      <div className="mt-4">
        {!query ? (
          <p className="text-xs text-muted-foreground">Search above, or click any block, transaction or address on this page to inspect it here.</p>
        ) : isFetching && !data ? (
          <Skeleton className="h-40 w-full" />
        ) : error ? (
          <p role="alert" className="text-xs text-loss">{error instanceof Error ? error.message : "Search failed."}</p>
        ) : data ? (
          <RecordView record={data} priceUsd={priceUsd} highlightAddress={highlightAddress} onSelect={onQueryChange} />
        ) : null}
      </div>
    </section>
  );
};

export default ExplorerSearch;
