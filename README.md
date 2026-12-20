# Market tracker

A single-page app that tracks crypto, meme coins, hot DEX tokens and stocks live in your browser. No server and no build step.

- **Recommendations**: everything grouped into Worth considering, Speculative only, Wait and watch, and Avoid for now, plus a full ranking by 0–100 signal with risk and type filters
- **Corner badges**: every heatmap tile and list item carries a small badge whose colour shows risk and volatility (Low, Moderate, Elevated, High, Extreme) and whose arrow shows the signal (▲ up, • flat, ▼ down)
- **Detail pages**: tap anything for a separate Recommendation section (verdict at the current price, possible return vs. risk, what would change it), a risk rating, current signal, how hard it is to profit, the exact reasons behind each, a price chart or 52-week range, analyst ratings (stocks), live news, and a background on who they are and how they started
- **Overview**: heatmap of the top 40 coins by 24h change, biggest gainers and losers, trending coins, hottest meme coins
- **Crypto**: top 250 coins with search, sorting (market cap, 1h/24h/7d change, volume) and 7-day sparklines
- **Meme coins**: top 100 meme tokens by market cap
- **Hot on DEX**: the most-boosted new tokens on DexScreener, with liquidity, volume and age
- **Stocks**: your ticker list with real-time quotes (needs a free [Finnhub](https://finnhub.io/register) API key)
- **Watchlist**: starred coins plus your stocks, saved in your browser

Data refreshes every 90 seconds while the page is open.

## Run it

Open `index.html` in any browser. It calls CoinGecko, DexScreener and Finnhub directly.

## How signals work

Signals and risk ratings are calculated only from the numbers the page shows: recent price changes, trend versus the 7-day average, typical daily swing, market cap and, for stocks, analyst ratings, P/E, beta and the 52-week range; for DEX tokens, liquidity, age and buys versus sells. Each detail page lists the reasons. They describe the current picture, not a prediction.

Market data only, not financial advice.

## Also in this repo

- [`learn/`](learn/): **Zero to JavaScript Teacher**, a complete beginner-to-advanced JavaScript course that runs in your browser. Open `learn/index.html`.
