import { useCallback, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Blocks, Coins, Layers, RefreshCw, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import MetricCard from "@/components/dashboard/MetricCard";
import XnoPriceChart from "@/components/nano/XnoPriceChart";
import WalletCard from "@/components/nano/WalletCard";
import LiveBlocks from "@/components/nano/LiveBlocks";
import ExplorerSearch from "@/components/nano/ExplorerSearch";
import { useAccountRecord, useNanoOverview, useWalletActivity, useWatchedAddress } from "@/hooks/useNano";
import { formatUsd } from "@/lib/nano/format";

const Nano = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const query = params.get("q");

  useEffect(() => {
    if (!localStorage.getItem("mt5_session")) navigate("/");
  }, [navigate]);

  const overview = useNanoOverview();
  const priceUsd = overview.data?.price.usd;
  const market = overview.data?.market;
  const node = overview.data?.node;

  const { address, setAddress } = useWatchedAddress();
  const wallet = useWalletActivity(address);
  const account = useAccountRecord(address);

  const select = useCallback((next: string | null) => {
    setParams(next ? { q: next } : {});
    if (next) document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [setParams]);

  const refreshing = overview.isFetching || account.isFetching;
  const change24h = overview.data?.price.change24h;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Dashboard
            </Button>
            <Coins className="h-5 w-5 text-primary" />
            <h1 className="text-sm font-semibold text-foreground">Nano (XNO)</h1>
          </div>
          <Button variant="outline" size="sm" className="h-8 text-xs" disabled={refreshing} onClick={() => void queryClient.invalidateQueries({ queryKey: ["xno"] })}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh all
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            label="XNO Price"
            value={priceUsd != null ? formatUsd(priceUsd, priceUsd < 1 ? 4 : 2) : "—"}
            subValue={change24h != null ? `${change24h >= 0 ? "+" : ""}${change24h.toFixed(2)}% 24h · CoinGecko` : "CoinGecko"}
            icon={TrendingUp}
            delay={0}
          />
          <MetricCard
            label="Market Cap"
            value={market?.capUsd != null ? formatUsd(market.capUsd, 0) : "—"}
            subValue={market?.volumeUsd != null ? `${formatUsd(market.volumeUsd, 0)} 24h volume` : "CoinGecko"}
            icon={Layers}
            delay={0.05}
          />
          <MetricCard
            label="Node"
            value={node ? (node.ok ? "Online" : "Unavailable") : "—"}
            subValue={node?.ok ? (node.vendor ?? node.network ?? "Nano RPC") : "Nano node RPC"}
            icon={Blocks}
            delay={0.1}
          />
          <MetricCard
            label="Watched Blocks"
            value={address && account.data ? account.data.data.blockCount.toLocaleString() : "—"}
            subValue={address ? (account.data ? `Confirmed ${account.data.data.confirmationHeight.toLocaleString()}` : "Loading…") : "No account watched"}
            icon={Blocks}
            delay={0.15}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2"><XnoPriceChart currentUsd={priceUsd} /></div>
          <WalletCard
            address={address}
            onAddressChange={setAddress}
            priceUsd={priceUsd}
            activity={wallet.activity}
            scanStatus={wallet.status}
            lastChecked={wallet.lastChecked}
            onClearActivity={wallet.clear}
            onSelect={select}
          />
        </div>

        <LiveBlocks
          address={address}
          blocks={account.data?.data.blocks ?? []}
          loading={account.isLoading}
          onSelect={select}
        />
        <ExplorerSearch query={query} onQueryChange={select} priceUsd={priceUsd} highlightAddress={address} />
      </main>
    </div>
  );
};

export default Nano;
