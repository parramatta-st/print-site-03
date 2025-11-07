# Success Tutoring — Print Portal (fresh build)

A minimal, production‑ready Next.js (Pages Router) app that connects to your local **Tutoring Print Service** via a secure **server‑side proxy**. The token never reaches the browser.

## Why this is safe & stable
- Server‑side **/api/print-proxy** forwards to your local tunnel using `X-PRINT-TOKEN` from server env.
- Client UI calls **only** the proxy (no secrets in the browser).
- Robust fetch with timeouts and friendly errors.
- Works with your existing `server.js` endpoints.

## Local dev
```bash
npm i
cp .env.local.example .env.local
# set PRINT_API_URL and PRINT_API_TOKEN
npm run dev
```

## Deploy (Vercel)
- Set `PRINT_API_URL`, `PRINT_API_TOKEN`, optional `PRINT_PROXY_TIMEOUT_MS`

## Troubleshooting
- Not connected? Ensure the Mac print service + tunnel are running, and tokens match.
