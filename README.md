# MT5 Insight Hub

Build a full web application called 'MT5 Hedged Equity Analysis Dashboard'. Purpose: provide a real-time monitoring and analytics platform for MetaTrader 5 trading accounts (especially Exness) focused on hedging, Martingale recovery analysis, and equity risk management. Architecture: modern web UI dashboard with authentication, backend services, and WebSocket streaming. Key features: secure login page for MT5 credentials (login id, password, server), connection bridge to MetaTrader 5 via Python service, real-time equity/balance/margin monitoring, open positions viewer, historical deals analysis, automated Martingale sequence detection, drawdown analytics, margin stress simulation, and trade forensic reconstruction. Dashboard widgets: Equity vs Balance chart, Drawdown chart, Hedged exposure meter, Position table, Candlestick chart with open trades overlay, Margin level indicator, Martingale sequence timeline. Data pipeline: MT5 API bridge retrieves account_info, positions_get, history_deals_get, symbol_info_tick and streams updates through WebSocket to the frontend. Backend responsibilities: authentication, encrypted credential storage via environment secrets, MT5 connector service, data transformation to analytics metrics, caching of historical trades, and reconnection logic for MT5 terminal. Frontend: responsive dashboard UI with charts (candlestick, equity curve, drawdown) and real-time updates. Include a diagnostic log viewer for MT5 journal errors (connection reset, socket issues). User flow: user logs in → enters MT5 server credentials → dashboard connects → live equity and trades appear → automated analysis panel computes risk metrics and martingale sequence insights. Data models: User session, BrokerAccount (login, server, connection status), TradePosition, DealHistory, EquityMetrics (balance, equity, drawdown, margin level), MartingaleSequence. Design preferences: professional fintech dashboard style similar to trading terminals, dark theme, modular panels, optimized for desktop and tablet. Deployment target: cloud-hosted web app that can connect to MT5 via bridge service and stream updates in real time.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mt5-hedge-wise.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/97fd18e4-ced3-4b45-ac75-0077822fef45).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
