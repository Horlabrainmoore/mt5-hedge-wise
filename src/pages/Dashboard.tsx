import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, LogOut, Wifi, WifiOff, RefreshCw, DollarSign, TrendingDown, Shield, BarChart3 } from 'lucide-react';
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
import {
  generatePositions, generateEquityHistory, generateNextEquityPoint,
  generateMartingaleSequences, generateLogs, type EquityMetrics
} from '@/lib/mockData';

const Dashboard = () => {
  const navigate = useNavigate();
  const [connected, setConnected] = useState(true);
  const [session, setSession] = useState<{ login: string; server: string } | null>(null);
  const [positions, setPositions] = useState(generatePositions());
  const [equityHistory, setEquityHistory] = useState<EquityMetrics[]>([]);
  const [sequences] = useState(generateMartingaleSequences());
  const [logs] = useState(generateLogs());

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

  const latestMetrics = equityHistory[equityHistory.length - 1];

  const handleLogout = useCallback(() => {
    localStorage.removeItem('mt5_session');
    navigate('/');
  }, [navigate]);

  if (!session || !latestMetrics) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border px-4 py-2.5">
        <div className="flex items-center justify-between max-w-[1800px] mx-auto">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-primary" />
            <span className="font-bold text-sm text-foreground">MT5 Hedged Equity</span>
            <span className="text-xs text-muted-foreground hidden sm:inline">Analysis Dashboard</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              {connected ? (
                <span className="flex items-center gap-1.5 text-profit">
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{session.server}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-loss">
                  <WifiOff className="w-3.5 h-3.5" /> Disconnected
                </span>
              )}
              <span className="text-muted-foreground">#{session.login}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-foreground h-8 px-2">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="max-w-[1800px] mx-auto p-4 space-y-4">
        <MetaCopierAccountsCard />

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
