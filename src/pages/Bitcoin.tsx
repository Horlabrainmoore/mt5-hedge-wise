import { useCallback, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bitcoin as BitcoinIcon, Blocks, Gauge, Layers, RefreshCw, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import MetricCard from "@/components/dashboard/MetricCard";
import BtcPriceChart from "@/components/bitcoin/BtcPriceChart";
import WalletCard from "@/components/bitcoin/WalletCard";
import LiveBlocks from "@/components/bitcoin/LiveBlocks";
import ExplorerSearch from "@/components/bitcoin/ExplorerSearch";
import { useBitcoinOverview, useChainTip, useWalletActivity, useWatchedAddress } from "@/hooks/useBitcoin";
import { formatUsd, timeAgo } from "@/lib/bitcoin/format";

const Bitcoin = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const query = params.get("q");

  useEffect(() => {
    if (!localStorage.getItem("mt5_session")) navigate("/");
  }, [navigate]);

  const tip = useChainTip();
  const overview = useBitcoinOverview();
  const tipHeight = tip.data?.height ?? overview.data?.tip.height;
  const tipTime = tip.data?.time ?? overview.data?.tip.time;
  const priceUsd = overview.data?.price.usd;

  const { address, setAddress } = useWatchedAddress();
  const wallet = useWalletActivity(address, tipHeight);

  const select = useCallback((next: string | null) => {
    setParams(next ? { q: next } : {});
    if (next) document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [setParams]);

  const refreshing = tip.isFetching || overview.isFetching;
  const fees = overview.data?.fees;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Dashboard
            </Button>
            <BitcoinIcon className="h-5 w-5 text-warning" />
            <h1 className="text-sm font-semibold text-foreground">Bitcoin</h1>
          </div>
          <Button variant="outline" size="sm" className="h-8 text-xs" disabled={refreshing} onClick={() => void queryClient.invalidateQueries({ queryKey: ["btc"] })}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh all
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard label="BTC Price" value={priceUsd ? formatUsd(priceUsd) : "—"} subValue={priceUsd ? "Alchemy Prices" : "Needs server key"} icon={TrendingUp} delay={0} />
          <MetricCard label="Latest Block" value={tipHeight ? `#${tipHeight.toLocaleString()}` : "—"} subValue={tipTime ? `Mined ${timeAgo(tipTime)}` : undefined} icon={Blocks} delay={0.05} />
          <MetricCard label="Waiting to Confirm" value={overview.data ? overview.data.mempool.count.toLocaleString() : "—"} subValue={overview.data ? `${(overview.data.mempool.vbytes / 1_000_000).toFixed(1)} MvB in mempool` : "Needs server key"} icon={Layers} delay={0.1} />
          <MetricCard label="Network Fee" value={fees?.fastSatPerVb != null ? `${fees.fastSatPerVb} sat/vB` : "—"} subValue={fees?.slowSatPerVb != null ? `Economy ${fees.slowSatPerVb} sat/vB` : fees ? undefined : "Needs server key"} icon={Gauge} delay={0.15} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2"><BtcPriceChart currentUsd={priceUsd} /></div>
          <WalletCard
            address={address}
            onAddressChange={setAddress}
            priceUsd={priceUsd}
            activity={wallet.activity}
            scanStatus={wallet.status}
            lastScanned={wallet.lastScanned}
            onClearActivity={wallet.clear}
            onSelect={select}
          />
        </div>

        <LiveBlocks tipHeight={tipHeight} onSelect={select} />
        <ExplorerSearch query={query} onQueryChange={select} priceUsd={priceUsd} highlightAddress={address} />
      </main>
    </div>
  );
};

export default Bitcoin;
