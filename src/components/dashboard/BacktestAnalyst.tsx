import { useMemo, useRef, useState } from "react";
import { Brain, Copy, Loader2, Square, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { parseBacktest } from "@/lib/backtestParse";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-backtest`;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function renderMarkdown(md: string) {
  return md.split("\n").map((line, i) => {
    if (line.startsWith("## ")) return <h3 key={i} className="mt-4 mb-1 text-sm font-semibold text-primary">{line.slice(3)}</h3>;
    if (line.startsWith("### ")) return <h4 key={i} className="mt-3 text-xs font-semibold text-foreground">{line.slice(4)}</h4>;
    const html = line
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, "<code>$1</code>");
    if (/^\s*[-*] /.test(line))
      return <li key={i} className="ml-4 list-disc text-xs text-muted-foreground" dangerouslySetInnerHTML={{ __html: html.replace(/^\s*[-*] /, "") }} />;
    if (!line.trim()) return <div key={i} className="h-2" />;
    return <p key={i} className="text-xs text-muted-foreground" dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

const fmt = (n: number | null, suffix = "") => (n === null ? "—" : `${n.toLocaleString()}${suffix}`);

const BacktestAnalyst = () => {
  const [data, setData] = useState("");
  const [context, setContext] = useState("");
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const stats = useMemo(() => parseBacktest(data), [data]);

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 2_000_000) return toast.error("File is too large (max 2 MB).");
    setData(await f.text());
  };

  const run = async () => {
    setError(""); setReport(""); setLoading(true);
    const ac = new AbortController(); abortRef.current = ac;
    try {
      const res = await fetch(FN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}`, apikey: KEY },
        body: JSON.stringify({ data, context: context || undefined }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const b = await res.json().catch(() => ({}));
        throw new Error(b.error || `Analysis failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setReport((r) => r + dec.decode(value, { stream: true }));
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      setLoading(false); abortRef.current = null;
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Brain className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold">AI Backtest Analyst</h2>
        <span className="text-[10px] text-muted-foreground">StrategyTune results · AI-powered</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Textarea
            value={data}
            onChange={(e) => setData(e.target.value)}
            placeholder="Paste StrategyTune backtest results: summary stats, report text, JSON, or CSV trade list…"
            className="min-h-[180px] font-mono text-xs"
          />
          <Input
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Optional context: symbol, lot sizing, Martingale multiplier, hedging rules…"
            className="text-xs"
          />
          <div className="grid grid-cols-4 gap-2 text-center">
            {[["Trades", fmt(stats.trades)], ["Net P/L", fmt(stats.netProfit)], ["Max DD", fmt(stats.maxDrawdown)], ["Win rate", fmt(stats.winRate, "%")]].map(([l, v]) => (
              <div key={l} className="rounded border border-border bg-muted/30 p-2">
                <div className="text-[10px] uppercase text-muted-foreground">{l}</div>
                <div className="font-mono text-xs">{v}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {loading ? (
              <Button size="sm" variant="destructive" onClick={() => abortRef.current?.abort()}><Square className="mr-1 h-3 w-3" />Stop</Button>
            ) : (
              <Button size="sm" onClick={run} disabled={data.trim().length < 10}><Brain className="mr-1 h-3 w-3" />Explain</Button>
            )}
            <Button size="sm" variant="outline" asChild>
              <label className="cursor-pointer">
                <Upload className="mr-1 h-3 w-3" />Upload CSV/JSON
                <input type="file" accept=".csv,.json,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setData(""); setContext(""); setReport(""); setError(""); }}><Trash2 className="mr-1 h-3 w-3" />Clear</Button>
          </div>
        </div>
        <div className="min-h-[240px] max-h-[480px] overflow-auto rounded border border-border bg-background/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase text-muted-foreground">Report</span>
            {report && !loading && (
              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => { navigator.clipboard.writeText(report); toast.success("Report copied"); }}>
                <Copy className="h-3 w-3" />
              </Button>
            )}
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          {loading && !report && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Analyzing backtest…</p>}
          {!report && !loading && !error && <p className="text-xs text-muted-foreground">Paste results and click Explain to get a performance, drawdown and hedging-risk breakdown.</p>}
          {renderMarkdown(report)}
        </div>
      </div>
    </div>
  );
};

export default BacktestAnalyst;
