# Review notes for supplied trading materials

These notes review the code and data pasted in the implementation request. They are not a validation of broker execution or financial advice. The source files were not in the repository, so findings are based only on the supplied text.

## Findings

1. **Input schema does not match the sample trade export.** `PortfolioScorer.mq5` expects `Date,DailyPnL,TradeHour,TradeWeekday`; the supplied `CopyTrading.txt` rows are position-level exports. Add a preprocessing step that aggregates realized profit by UTC trading date and defines the intended hour/day coverage before feeding the scorer.
2. **Correlation uses positional rather than date alignment.** `BuildCorrelationMatrix` compares the first N entries even if EA datasets cover different dates or have missing dates. Join returns by date and correlate only common calendar observations.
3. **Potentially destructive demo fallback.** If the initial load has fewer than two EAs, `EnsureSampleFiles` generates all sample files using `FILE_WRITE`. Existing sample-named backtest inputs may be overwritten. Do not run that fallback against production data as written.
4. **Drawdown needs account starting equity.** The current cumulative-P&L peak calculation starts equity at zero. Use actual starting balance and a clearly specified closed/open P&L basis.
5. **Trade rows need hygiene checks.** The duplicate pasted blocks should not be double-counted. Verify the apparent June 30 close on ticket `2851406626`. Blank commission/swap/equity/margin fields are unknown, not necessarily zero. The provided sample is all buys, so it cannot establish hedging effectiveness or short-side results.
6. **MoonPay spec is unrelated to MetaCopier.** The RTF OpenAPI document describes MoonPay. Do not infer MetaCopier endpoints or credentials from that specification.

## Suggested safe processing sequence

1. Keep one source export and deduplicate by ticket after checking whether repeated tickets represent duplicate copies or legitimate partial-close records.
2. Parse UTC timestamps explicitly, validate open <= close, and retain missing financial values as null.
3. Aggregate the exact daily return/P&L and coverage series required by the scorer.
4. Align each EA series by date before correlation; report sample size and missing dates.
5. Run analysis on copies, not the original export, until the sample-generation overwrite behavior has been removed.
