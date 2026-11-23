# MT5 Hedged Equity - Thirdweb wallet authentication

## Browser configuration

Set `VITE_THIRDWEB_CLIENT_ID` in Vercel environment settings and redeploy.

## Server configuration

Set these server-only variables in Vercel. Never prefix them with `VITE_`:

- `THIRDWEB_SECRET_KEY`
- `THIRDWEB_AUTH_PRIVATE_KEY`: dedicated server wallet private key
- `THIRDWEB_AUTH_DOMAIN`: production domain, for example `mt5-hedge-wise.vercel.app`

The login flow replaces the demo MT5 credentials form. Users connect a wallet and sign a server-generated SIWE challenge. The server verifies the signature, creates a short-lived signed session, and stores it in an HTTP-only cookie. `/dashboard` and `/bitcoin` require that server session.

No wallet connection, signature, or login grants MT5 trading or cryptocurrency transfer permission.
