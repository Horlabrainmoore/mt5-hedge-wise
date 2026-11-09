
- AI calls run in Lovable Cloud edge functions (e.g. analyze-backtest) via the AI Gateway; never call models from the browser — keeps the API key server-side.
- Live MT5 data comes from the Python bridge in bridge/ over an authenticated WebSocket; the dashboard falls back to demo data when no bridge is configured — MT5's Python API only runs beside a Windows terminal, not in the cloud.
