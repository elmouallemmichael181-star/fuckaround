# Market tracker

A single-page app that tracks crypto, meme coins, hot DEX tokens and stocks live in your browser. No server and no build step.

- **Overview**: heatmap of the top 40 coins by 24h change, biggest gainers and losers, trending coins, hottest meme coins
- **Crypto**: top 250 coins with search, sorting (market cap, 1h/24h/7d change, volume) and 7-day sparklines
- **Meme coins**: top 100 meme tokens by market cap
- **Hot on DEX**: the most-boosted new tokens on DexScreener, with liquidity, volume and age
- **Stocks**: your ticker list with real-time quotes (needs a free [Finnhub](https://finnhub.io/register) API key)
- **Watchlist**: starred coins plus your stocks, saved in your browser

Data refreshes every 90 seconds while the page is open.

## Run it

Open `index.html` in any browser. It calls CoinGecko, DexScreener and Finnhub directly.

Market data only, not financial advice.
