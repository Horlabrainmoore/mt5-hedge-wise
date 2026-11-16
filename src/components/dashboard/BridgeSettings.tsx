import { useState } from 'react';
import { Plug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import type { BridgeConfig, BridgeStatus } from '@/hooks/useMT5Bridge';

const statusStyle: Record<BridgeStatus, string> = {
  off: 'text-muted-foreground', connecting: 'text-warning', reconnecting: 'text-warning',
  live: 'text-profit', error: 'text-loss',
};
const statusLabel: Record<BridgeStatus, string> = {
  off: 'Demo data', connecting: 'Connecting…', reconnecting: 'Reconnecting…', live: 'Live', error: 'Bridge error',
};

export default function BridgeSettings({ config, status, latency, onSave }: {
  config: BridgeConfig | null; status: BridgeStatus; latency: number | null; onSave: (c: BridgeConfig | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(config?.url ?? 'ws://localhost:8765');
  const [token, setToken] = useState(config?.token ?? '');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className={`h-8 px-2 text-xs gap-1.5 ${statusStyle[status]}`}>
          <Plug className="w-3.5 h-3.5" />
          {statusLabel[status]}{status === 'live' && latency != null ? ` · ${latency}ms` : ''}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>MT5 bridge connection</DialogTitle>
          <DialogDescription>Connect to the bridge running next to your MetaTrader 5 terminal to see live equity and trades.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Bridge address</Label>
            <Input value={url} onChange={e => setUrl(e.target.value)} placeholder="wss://your-bridge.example.com" />
          </div>
          <div className="space-y-1.5">
            <Label>Access token</Label>
            <Input type="password" value={token} onChange={e => setToken(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            {config && <Button variant="outline" onClick={() => { onSave(null); setOpen(false); }}>Disconnect</Button>}
            <Button disabled={!/^wss?:\/\//.test(url) || !token}
              onClick={() => { onSave({ url: url.trim(), token }); setOpen(false); }}>Connect</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
