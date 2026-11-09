import { useEffect, useRef, useState } from 'react';
import type { EquityMetrics, TradePosition, LogEntry } from '@/lib/mockData';
import { toMetrics, toPositions, type BridgeSnapshot, type BridgeAccount } from '@/lib/mt5Bridge';

export type BridgeStatus = 'off' | 'connecting' | 'live' | 'reconnecting' | 'error';
export interface BridgeConfig { url: string; token: string }

const KEY = 'mt5_bridge_config';
export const loadBridgeConfig = (): BridgeConfig | null => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v?.url ? v : null; } catch { return null; }
};
export const saveBridgeConfig = (c: BridgeConfig | null) =>
  c ? localStorage.setItem(KEY, JSON.stringify(c)) : localStorage.removeItem(KEY);

export function useMT5Bridge(config: BridgeConfig | null) {
  const [status, setStatus] = useState<BridgeStatus>('off');
  const [account, setAccount] = useState<BridgeAccount | null>(null);
  const [positions, setPositions] = useState<TradePosition[]>([]);
  const [history, setHistory] = useState<EquityMetrics[]>([]);
  const [latency, setLatency] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const retry = useRef(0);

  useEffect(() => {
    if (!config) { setStatus('off'); return; }
    let ws: WebSocket | null = null;
    let closed = false;
    let pingTimer: ReturnType<typeof setInterval>;
    let retryTimer: ReturnType<typeof setTimeout>;
    const log = (level: LogEntry['level'], message: string) =>
      setLogs(l => [{ timestamp: new Date(), level, source: 'Bridge', message }, ...l].slice(0, 100));

    const connect = () => {
      setStatus(retry.current ? 'reconnecting' : 'connecting');
      try { ws = new WebSocket(config.url); } catch { setStatus('error'); log('error', 'Invalid bridge URL'); return; }
      ws.onopen = () => ws!.send(JSON.stringify({ type: 'auth', token: config.token }));
      ws.onmessage = ev => {
        let m: any; try { m = JSON.parse(ev.data); } catch { return; }
        if (m.type === 'hello') {
          retry.current = 0; setStatus('live'); log('success', 'Bridge authenticated, streaming live data');
          pingTimer = setInterval(() => ws?.readyState === 1 && ws.send(JSON.stringify({ type: 'ping', t: Date.now() })), 5000);
        } else if (m.type === 'pong') setLatency(Date.now() - m.t);
        else if (m.type === 'error') log('error', m.message);
        else if (m.type === 'snapshot') {
          const s = m as BridgeSnapshot;
          setAccount(s.account);
          setPositions(toPositions(s));
          setHistory(h => [...h.slice(-499), toMetrics(s.account)]);
        }
      };
      ws.onclose = ev => {
        clearInterval(pingTimer);
        if (closed) return;
        if (ev.code === 4001) { setStatus('error'); log('error', 'Bridge rejected the token'); return; }
        setStatus('reconnecting');
        const delay = Math.min(30000, 1000 * 2 ** retry.current++);
        log('warning', `Bridge disconnected, retrying in ${Math.round(delay / 1000)}s`);
        retryTimer = setTimeout(connect, delay);
      };
    };
    retry.current = 0; setHistory([]); connect();
    return () => { closed = true; clearInterval(pingTimer); clearTimeout(retryTimer); ws?.close(); };
  }, [config?.url, config?.token]);

  return { status, account, positions, history, latency, logs };
}
