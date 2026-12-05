# Pool Lens · Solana
Prototype for the Long Tail Analytics, Data & Media track. A Portuguese, read-only Solana liquidity lens, built during the event. It compares a trending sample's observed 24h volume, current reserve and turnover; it does not estimate trade slippage or identify scams.

## Run
No dependencies, account, environment variables or wallet needed for this prototype.
```sh
python3 -m http.server 8000 --directory docs
# Open http://localhost:8000
node --test test.mjs
```

## How CoinGecko API data is used
The prototype uses CoinGecko's publicly accessible GeckoTerminal endpoint `GET /api/v2/networks/solana/trending_pools`. It calls the endpoint from the browser, computes the volume share of the three busiest pools and the median of volume/liquidity, and draws a logarithmic scatterplot from current reserves and observed 24h volume. It shows real fetch results, clearly labels a cached snapshot after a fetch failure, and never fabricates unavailable data. The included Node server can switch to the event endpoint: set COINGECKO_API_KEY as a server environment variable and run node server.mjs. The key never enters the HTML or frontend. Set COINGECKO_PLAN=demo only when using a Demo key. The request is cached for two minutes and the browser shows the last successful retrieval on refresh failure. The event-key mode has not been exercised with a real key. Do not commit or embed keys.

## How Solana is used
The query is scoped to the Solana network; each row links to its onchain pool details. The app reads open onchain indexing data without signing anything. Dynamic inclusion in the trending sample carries selection bias; the stats are not representative of the chain as a whole, and turnover is not a safety rating.

## Submission status
Working prototype; not submitted. A contest submission also needs a public GitHub repo, a public demo, a video up to 3 minutes, screenshots and compliance with the organizer's rules. This project is independent and does not include personal data or wallet credentials.

## Screenshots
- [Desktop layout](screenshots/desktop.jpg)
- [Mobile layout](screenshots/mobile.jpg)

## Preview
The independently hosted live demo uses the same frontend and the Worker source in this repository. Only the server receives the official CoinGecko API key as a secret. Preview:
https://pool-lens-solana.plentifulgoose5.chatgpt.site/

To generate the Worker bundle from the same HTML and modules, run `node scripts/embed.mjs`. The output is `worker/index.js`; set COINGECKO_API_KEY only in the host secret store.
