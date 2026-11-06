# MT5 Insight Hub

A React + TypeScript dashboard for MT5 account monitoring and hedged-equity analysis. The current dashboard uses sample data for its MT5 charts. The MetaCopier card is wired into the dashboard and displays the account count from MetaCopier; this is not an MT5 positions/prices stream.

**Live app:** https://mt5-hedge-wise.lovable.app  
**Lovable project:** https://lovable.dev/projects/97fd18e4-ced3-4b45-ac75-0077822fef45

## Stack

- React 18, TypeScript, Vite
- React Router, TanStack Query, shadcn/ui components, Tailwind CSS
- Vercel serverless endpoint for secure MetaCopier API access

## Quick start

Requirements: Node.js 20+ and npm.

```sh
git clone https://github.com/Horlabrainmoore/mt5-hedge-wise.git
cd mt5-hedge-wise
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:8080`). Run checks with:

```sh
npm run lint
npm test
npm run build
```

## MetaCopier integration setup

The dashboard card requests the same-origin endpoint `/api/metacopier/accounts`. The server endpoint calls MetaCopier `GET /rest/api/v1/accounts` using the `X-API-KEY` header. The API key remains server-side and must never be placed in React code, browser storage, source control, or a `VITE_*` environment variable.

### 1. Create a MetaCopier API key

Create a project-level key (access to all accounts in the project) or use an account-level key (access limited to that account). Prefer the narrowest permission scope needed. Treat the key as a password.

### 2. Add server environment variables

Set these in Vercel **Settings → Environment Variables**:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `METACOPIER_API_KEY` | Yes | — | Secret MetaCopier API key. Server only. |
| `METACOPIER_API_BASE_URL` | No | `https://api.metacopier.io` | API origin; HTTPS and official production/sandbox hosts only. |

Supported origins are `https://api.metacopier.io` and `https://api.metacopier.dev`. The server configuration loader validates the origin and rejects non-HTTPS or unsupported hosts. Redeploy after changing variables.

For local end-to-end testing, run the app with Vercel's local development server (`npx vercel dev`) after linking the project and configuring local server environment variables. A plain `npm run dev` starts Vite only and does not execute the `api/` function.

### 3. Verify

Sign in and open `/dashboard`. The MetaCopier accounts card reports a count and includes a refresh action. Vercel should deploy `api/metacopier/accounts.ts` as the same-origin function. API responses/errors are sanitized; use server-side deployment logs and verify key permissions when a request fails. Do not log or share the key.

### SDK and credential safety

MetaCopier documents `ng-metacopier-api` as its Angular client and `js-metacopier-api` as its React/Axios example. Both patterns require the API key as client configuration when used from a browser. Browser-bundled environment variables are public and can be extracted by users; a project-level or account-level API key is a credential, not a publishable key. For that reason this React application does **not** make authenticated MetaCopier calls from the browser and does not bundle `ng-metacopier-api`. It uses the official REST endpoint behind a server-side adapter instead. This preserves the requested account listing without exposing credentials. If a browser-safe, short-lived MetaCopier token becomes available, the UI can be changed to use the generated SDK with that token.

Official references:

- [MetaCopier TypeScript SDK usage](https://docs.metacopier.io/rest-api/sdk/usage/typescript)
- [MetaCopier OpenAPI document](https://api.metacopier.io/rest/api/documentation/v3/api-docs)
- [MetaCopier Swagger UI](https://api.metacopier.io/rest/api/documentation/swagger-ui/index.html)

## Review of the supplied trading materials

A review of the pasted code and exports identified these concerns. The files `PortfolioScorer.mq5`, the trade export, and the MoonPay OpenAPI document were not repository files and were not edited or compiled here.

### MQL5 portfolio scorer

- **Input mismatch:** the scorer expects `Date,DailyPnL,TradeHour,TradeWeekday`; the supplied trade export is position-level data. Aggregate trades to daily P&L and define the hour/day coverage rules before using the scorer.
- **Correlation alignment:** it compares the first N P&L entries, not matching calendar dates. Align series on shared dates before computing correlation.
- **Potential data overwrite:** fallback sample generation uses `FILE_WRITE` for all sample filenames if fewer than two EAs load. Existing same-named inputs can be overwritten. Use backups and change the fallback to create only missing files or require explicit consent.
- **Drawdown basis:** max drawdown starts from zero cumulative P&L rather than actual starting account equity; state the equity basis and include starting equity.
- **Input validation:** validate dates, numeric fields, missing values, ordering, and configuration weights. State whether rows are real or synthetic.

### Trade export

- The two pasted files contain the same rows; do not treat them as independent trades. Deduplicate carefully by ticket after checking whether repeated tickets can represent partial closes.
- Ticket `2851406626` has a June 30 close timestamp while nearby trades close June 15; verify the timestamp before holding-period or daily calculations.
- Commission, swap, equity, and margin-level fields are blank. Treat these as unknown, not zero.
- The supplied sample contains buy positions only; it cannot establish hedge performance or short-side results.

### Other supplied content

- The included OpenAPI RTF is for MoonPay, not MetaCopier. Do not infer MetaCopier routes or credential handling from it.
- `import OpenAI from "openai";` alone does not configure an OpenAI feature. Never put OpenAI or MetaCopier secrets in browser code.

## Project scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production build in `dist/` |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest once |
| `npm run preview` | Preview the production build |

## Lovable workflow

This project was created with [Lovable](https://lovable.dev). Changes pushed to `main` can sync back to the Lovable project.
