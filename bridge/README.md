# MT5 WebSocket Bridge

Streams live account, positions and deals from a MetaTrader 5 terminal to the dashboard.

## Requirements
- Windows PC or Windows VPS (MT5's Python library only runs on Windows, or Wine + Windows Python).
- MetaTrader 5 terminal installed, with **Tools → Options → Expert Advisors → Allow algorithmic trading** on.
- Python 3.10+ (64-bit).

## Run
```powershell
cd bridge
pip install -r requirements.txt
$env:BRIDGE_TOKEN="<long random secret>"
$env:MT5_LOGIN="12345678"
$env:MT5_PASSWORD="<investor or main password>"
$env:MT5_SERVER="Exness-MT5Real15"
python server.py
```
Use the **investor (read-only) password** where possible – the bridge never places trades.

## Connect the dashboard
In the dashboard header, click **Bridge**, enter the URL and the same token.
- Local: `ws://localhost:8765` (only works when the dashboard is opened via http on the same PC)
- Hosted dashboard (https): the bridge must be served over `wss://`. Put it behind a TLS proxy, e.g.
  `cloudflared tunnel --url http://localhost:8765` or Caddy (`reverse_proxy localhost:8765`).

## Protocol
1. Client sends `{"type":"auth","token":"..."}` within 10 s.
2. Server sends `{"type":"hello"}` then `{"type":"snapshot", account, positions, deals}` every `BRIDGE_INTERVAL` seconds.
3. Client may send `{"type":"ping","t":<ms>}` → `{"type":"pong","t":<ms>}`.
