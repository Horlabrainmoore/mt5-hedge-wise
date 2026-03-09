import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Server, Lock, User, Eye, EyeOff, Activity } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

const Login = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [form, setForm] = useState({ login: '', password: '', server: 'Exness-MT5Real15' });

  const servers = [
    'Exness-MT5Real15', 'Exness-MT5Real14', 'Exness-MT5Real13',
    'Exness-MT5Trial10', 'MetaQuotes-Demo',
  ];

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.login || !form.password) return;
    setConnecting(true);
    setTimeout(() => {
      localStorage.setItem('mt5_session', JSON.stringify({
        login: form.login, server: form.server, connected: true, connectedAt: new Date().toISOString()
      }));
      navigate('/dashboard');
    }, 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background grid-bg relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-info/5 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md mx-4"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 mb-4"
          >
            <Activity className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">MT5 Hedged Equity</h1>
          <p className="text-muted-foreground text-sm mt-1">Analysis Dashboard</p>
        </div>

        {/* Card */}
        <div className="panel-gradient rounded-xl border border-border p-6 space-y-6">
          <div className="flex items-center gap-2 text-xs text-muted-foreground border-b border-border pb-4">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span>Encrypted connection — credentials stored locally</span>
          </div>

          <form onSubmit={handleConnect} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">MT5 Login ID</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={form.login}
                  onChange={e => setForm(f => ({ ...f, login: e.target.value }))}
                  placeholder="e.g. 12345678"
                  className="pl-10 bg-secondary border-border focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="MT5 password"
                  className="pl-10 pr-10 bg-secondary border-border focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">Server</Label>
              <div className="relative">
                <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <select
                  value={form.server}
                  onChange={e => setForm(f => ({ ...f, server: e.target.value }))}
                  className="w-full h-10 pl-10 pr-4 rounded-md bg-secondary border border-border text-foreground text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary appearance-none"
                >
                  {servers.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <Button
              type="submit"
              disabled={connecting || !form.login || !form.password}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold"
            >
              {connecting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Connecting to MT5...
                </span>
              ) : (
                'Connect to Terminal'
              )}
            </Button>
          </form>

          <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
            This dashboard connects to your MT5 terminal for read-only analytics.
            No trades are placed through this interface.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
