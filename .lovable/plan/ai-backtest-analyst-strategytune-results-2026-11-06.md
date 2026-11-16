# AI Backtest Analyst (StrategyTune results)

## What the trader gets
A new "Backtest Analyst" panel on the dashboard where a trader can:
1. Paste StrategyTune backtest results (summary stats, trade list as CSV/JSON, or a run ID/report text) or upload a CSV/JSON file.
2. Optionally add context: symbol, lot sizing, whether Martingale/hedging was used.
3. Click "Explain" and see a streamed AI report with sections:
   - Performance summary (net profit, win rate, profit factor, expectancy)
   - Drawdown analysis (max/relative DD, recovery time, worst streaks)
   - Hedging & Martingale risk (lot escalation, exposure stacking, margin-call scenarios)
   - Actionable recommendations and a risk score (Low / Medium / High / Extreme)
4. Copy the report, or clear and run another.

Before sending, a quick client-side parse shows key stats (trades, net P/L, max DD) so the trader can confirm the data was read.

## Scope notes
- Lovable Cloud is enabled to run the AI call securely on the server (no keys in the browser).
- No saved history in this version (can add later).
- The uploaded MetaCopier async-accounts note is not used here.

## Technical details
- Enable Lovable Cloud; create edge function `analyze-backtest` using the AI SDK through Lovable AI Gateway Responses API, model `openai/gpt-6-astra`, reasoning effort medium, streamed text back to the client.
- System prompt specialised in MT5 hedging/Martingale risk; input truncated/summarised if very large.
- Handle 402/429/403 by showing the gateway's message in the panel; no auto retries.
- Frontend: `src/components/dashboard/BacktestAnalyst.tsx` (textarea + file upload, stat preview, streamed markdown output), added to `Dashboard.tsx` as a new panel/tab.
- Small parser util `src/lib/backtestParse.ts` with a unit test for stat extraction.
- Verify with a real call using a sample backtest.
