import { useState, useEffect, useCallback, useMemo } from 'react';
import BridgeSettings from '@/components/dashboard/BridgeSettings';
import { useMT5Bridge, loadBridgeConfig, saveBridgeConfig, type BridgeConfig } from '@/hooks/useMT5Bridge';
import { detectMartingale } from '@/lib/mt5Bridge';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, Bitcoin, LogOut, Wifi, WifiOff, RefreshCw, DollarSign, TrendingDown, Shield, BarChart3, Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MetricCard from '@/components/dashboard/MetricCard';
import EquityChart from '@/components/dashboard/EquityChart';
import DrawdownChart from '@/components/dashboard/DrawdownChart';
import PositionsTable from '@/components/dashboard/PositionsTable';
import MartingalePanel from '@/components/dashboard/MartingalePanel';
import MarginGauge from '@/components/dashboard/MarginGauge';
import HedgeExposureMeter from '@/components/dashboard/HedgeExposureMeter';
import CandlestickChart from '@/components/dashboard/CandlestickChart';
import DiagnosticLog from '@/components/dashboard/DiagnosticLog';
import BacktestAnalyst from '@/components/dashboard/BacktestAnalyst';
import MetaCopierAccountsCard from '@/components/dashboard/MetaCopierAccountsCard';
import BitcoinRawTransaction from '@/components/dashboard/BitcoinRawTransaction';
import TrustWalletConnect from '@/components/dashboard/TrustWalletConnect';
import {
  generatePositions, generateEquityHistory, generateNextEquityPoint,
  generateMartingaleSequences, generateLogs, type EquityMetrics
} from '@/lib/mockData';

const Dashboard = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<{ login: string; server: string } | null>(null);
  const [demoPositions, setPositions] = useState(generatePositions());
  const [demoHistory, setEquityHistory] = useState<EquityMetrics[]>([]);
  const [demoSequences] = useState(generateMartingaleSequences());
  const [demoLogs] = useState(generateLogs());
  const [bridgeConfig, setBridgeConfig] = useState<BridgeConfig | null>(loadBridgeConfig());
  const bridge = useMT5Bridge(bridgeConfig);
  const connected = bridgeConfig ? bridge.status === 'live' : true;

  useEffect(() => {
    const stored = localStorage.getItem('mt5_session');
    if (!stored) { navigate('/'); return; }
    setSession(JSON.parse(stored));
    setEquityHistory(generateEquityHistory());
  }, [navigate]);

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setEquityHistory(prev => {
        if (prev.length === 0) return prev;
        const next = generateNextEquityPoint(prev[prev.length - 1]);
        return [...prev.slice(-199), next];
      });
      setPositions(generatePositions());
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const live = bridge.status === 'live' && bridge.history.length > 0;
  const equityHistory = live ? bridge.history : demoHistory;
  const positions = live ? bridge.positions : demoPositions;
  const sequences = useMemo(() => (live ? detectMartingale(bridge.positions) : demoSequences), [live, bridge.positions, demoSequences]);
  const logs = useMemo(() => [...bridge.logs, ...demoLogs], [bridge.logs, demoLogs]);
  const latestMetrics = equityHistory[equityHistory.length - 1];
  const handleBridgeSave = (c: BridgeConfig | null) => { saveBridgeConfig(c); setBridgeConfig(c); };

  const handleLogout = useCallback(() => {
    localStorage.removeItem('mt5_session');
    navigate('/');
  }, [navigate]);

  if (!session || !latestMetrics) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-y-2 max-w-[1800px] mx-auto">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-primary" />
            <span className="whitespace-nowrap font-bold text-sm text-foreground">MT5 Hedged Equity</span>
            <span className="text-xs text-muted-foreground hidden sm:inline">Analysis Dashboard</span>
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <div className="flex items-center gap-2 text-xs">
              {connected ? (
                <span className="flex items-center gap-1.5 text-profit">
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{live && bridge.account ? bridge.account.server : session.server}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-loss">
                  <WifiOff className="w-3.5 h-3.5" /> Disconnected
                </span>
              )}
              <span className="hidden text-muted-foreground sm:inline">#{live && bridge.account ? bridge.account.login : session.login}</span>
            </div>
            <TrustWalletConnect />
            <BridgeSettings config={bridgeConfig} status={bridge.status} latency={bridge.latency} onSave={handleBridgeSave} />
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/scalper')}
              className="h-8 px-2 text-xs"
              aria-label="Open the XAUUSD M1 scalper playbook"
              title="XAUUSD M1 scalper playbook"
            >
              <Crosshair className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline">Scalper</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/bitcoin')}
              className="h-8 px-2 text-xs"
              aria-label="Open Bitcoin explorer"
              title="Open Bitcoin explorer"
            >
              <Bitcoin className="w-3.5 h-3.5 text-warning" />
              <span className="hidden sm:inline">Bitcoin</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-foreground h-8 px-2">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="max-w-[1800px] mx-auto p-4 space-y-4">
        <MetaCopierAccountsCard />
        <BitcoinRawTransaction />

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard
            label="Balance"
            value={`$${latestMetrics.balance.toLocaleString()}`}
            icon={DollarSign}
            trend="neutral"
            delay={0}
          />
          <MetricCard
            label="Equity"
            value={`$${latestMetrics.equity.toLocaleString()}`}
            subValue={`P/L: ${latestMetrics.profit >= 0 ? '+' : ''}$${latestMetrics.profit.toFixed(2)}`}
            icon={BarChart3}
            trend={latestMetrics.profit >= 0 ? 'up' : 'down'}
            delay={0.05}
          />
          <MetricCard
            label="Drawdown"
            value={`${latestMetrics.drawdown.toFixed(2)}%`}
            subValue={`Max: ${latestMetrics.maxDrawdown.toFixed(2)}%`}
            icon={TrendingDown}
            trend={latestMetrics.drawdown > 5 ? 'down' : 'neutral'}
            delay={0.1}
          />
          <MetricCard
            label="Margin Level"
            value={`${latestMetrics.marginLevel.toFixed(0)}%`}
            icon={Shield}
            trend={latestMetrics.marginLevel > 500 ? 'up' : 'down'}
            delay={0.15}
          />
        </div>

        {/* Main Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <EquityChart data={equityHistory} />
            <CandlestickChart />
          </div>
          <div className="space-y-4">
            <MarginGauge
              marginLevel={latestMetrics.marginLevel}
              margin={latestMetrics.margin}
              freeMargin={latestMetrics.freeMargin}
            />
            <HedgeExposureMeter positions={positions} />
            <DrawdownChart data={equityHistory} />
          </div>
        </div>

        {/* Positions & Martingale */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <PositionsTable positions={positions} />
          </div>
          <MartingalePanel sequences={sequences} />
        </div>

        {/* Diagnostic Log */}
        <BacktestAnalyst />

        <DiagnosticLog logs={logs} />
      </main>
    </div>
  );
};

export default Dashboard;
