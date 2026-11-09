"""
MT5 WebSocket bridge.

Runs next to a MetaTrader 5 terminal (Windows, or Wine on Linux), reads the
account, open positions and recent deals, and streams them to the dashboard.

Env vars:
  MT5_LOGIN, MT5_PASSWORD, MT5_SERVER   - account to log in (optional if the terminal is already logged in)
  MT5_PATH                              - optional path to terminal64.exe
  BRIDGE_TOKEN                          - required shared secret the dashboard must send
  BRIDGE_HOST (default 0.0.0.0), BRIDGE_PORT (default 8765)
  BRIDGE_INTERVAL (seconds, default 1.0), BRIDGE_HISTORY_DAYS (default 7)
"""
import asyncio
import hmac
import json
import os
import time
from datetime import datetime, timedelta, timezone

import MetaTrader5 as mt5
import websockets

TOKEN = os.environ.get("BRIDGE_TOKEN", "")
HOST = os.environ.get("BRIDGE_HOST", "0.0.0.0")
PORT = int(os.environ.get("BRIDGE_PORT", "8765"))
INTERVAL = float(os.environ.get("BRIDGE_INTERVAL", "1.0"))
HISTORY_DAYS = int(os.environ.get("BRIDGE_HISTORY_DAYS", "7"))

CLIENTS: set = set()
_peak_equity = 0.0
_max_dd = 0.0


def log(msg: str) -> None:
    print(f"[{datetime.now().isoformat(timespec='seconds')}] {msg}", flush=True)


def init_mt5() -> bool:
    kwargs = {}
    if os.environ.get("MT5_PATH"):
        kwargs["path"] = os.environ["MT5_PATH"]
    if not mt5.initialize(**kwargs):
        log(f"MT5 initialize failed: {mt5.last_error()}")
        return False
    login = os.environ.get("MT5_LOGIN")
    if login:
        ok = mt5.login(int(login), password=os.environ.get("MT5_PASSWORD", ""),
                       server=os.environ.get("MT5_SERVER", ""))
        if not ok:
            log(f"MT5 login failed: {mt5.last_error()}")
            return False
    info = mt5.account_info()
    log(f"Connected to MT5 account {info.login if info else '?'} on {info.server if info else '?'}")
    return info is not None


def snapshot() -> dict | None:
    global _peak_equity, _max_dd
    acc = mt5.account_info()
    if acc is None:
        return None
    _peak_equity = max(_peak_equity, acc.equity, acc.balance)
    dd = (_peak_equity - acc.equity) / _peak_equity * 100 if _peak_equity else 0.0
    _max_dd = max(_max_dd, dd)

    positions = []
    for p in mt5.positions_get() or []:
        positions.append({
            "ticket": p.ticket, "symbol": p.symbol,
            "type": "buy" if p.type == mt5.POSITION_TYPE_BUY else "sell",
            "volume": p.volume, "openPrice": p.price_open, "currentPrice": p.price_current,
            "sl": p.sl, "tp": p.tp, "profit": p.profit, "swap": p.swap,
            "openTime": p.time * 1000, "magic": p.magic, "comment": p.comment,
        })

    now = datetime.now(timezone.utc)
    deals = []
    for d in mt5.history_deals_get(now - timedelta(days=HISTORY_DAYS), now + timedelta(days=1)) or []:
        if d.type not in (mt5.DEAL_TYPE_BUY, mt5.DEAL_TYPE_SELL):
            continue
        deals.append({
            "ticket": d.ticket, "symbol": d.symbol,
            "type": "buy" if d.type == mt5.DEAL_TYPE_BUY else "sell",
            "volume": d.volume, "price": d.price, "profit": d.profit,
            "commission": d.commission, "swap": d.swap, "time": d.time * 1000,
            "entry": "in" if d.entry == mt5.DEAL_ENTRY_IN else "out",
        })

    return {
        "type": "snapshot",
        "account": {
            "login": acc.login, "server": acc.server, "currency": acc.currency,
            "leverage": acc.leverage, "balance": acc.balance, "equity": acc.equity,
            "margin": acc.margin, "freeMargin": acc.margin_free,
            "marginLevel": acc.margin_level or 0.0, "profit": acc.profit,
            "drawdown": round(dd, 4), "maxDrawdown": round(_max_dd, 4),
            "timestamp": int(time.time() * 1000),
        },
        "positions": positions,
        "deals": deals[-200:],
    }


async def handler(ws):
    try:
        raw = await asyncio.wait_for(ws.recv(), timeout=10)
        msg = json.loads(raw)
        if msg.get("type") != "auth" or not hmac.compare_digest(str(msg.get("token", "")), TOKEN):
            await ws.send(json.dumps({"type": "error", "message": "Unauthorized"}))
            await ws.close(4001, "Unauthorized")
            return
    except Exception:
        await ws.close(4000, "Auth required")
        return
    await ws.send(json.dumps({"type": "hello", "interval": INTERVAL}))
    CLIENTS.add(ws)
    log(f"Client connected ({len(CLIENTS)})")
    try:
        async for raw in ws:
            try:
                m = json.loads(raw)
            except ValueError:
                continue
            if m.get("type") == "ping":
                await ws.send(json.dumps({"type": "pong", "t": m.get("t")}))
    finally:
        CLIENTS.discard(ws)
        log(f"Client disconnected ({len(CLIENTS)})")


async def broadcaster():
    while True:
        if CLIENTS:
            data = snapshot()
            if data is None:
                log("MT5 connection lost, reinitialising")
                mt5.shutdown()
                init_mt5()
                payload = json.dumps({"type": "error", "message": "MT5 terminal not connected"})
            else:
                payload = json.dumps(data)
            websockets.broadcast(CLIENTS, payload)
        await asyncio.sleep(INTERVAL)


async def main():
    if len(TOKEN) < 16:
        raise SystemExit("Set BRIDGE_TOKEN to a random string of at least 16 characters.")
    if not init_mt5():
        raise SystemExit("Could not connect to MetaTrader 5.")
    async with websockets.serve(handler, HOST, PORT, ping_interval=20, max_size=2**16):
        log(f"Bridge listening on ws://{HOST}:{PORT}")
        await broadcaster()


if __name__ == "__main__":
    asyncio.run(main())
