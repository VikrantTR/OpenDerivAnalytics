# OpenDerivAnalytics

Early-stage open-source educational futures and options analytics toolkit initiated for Vikrant Rajurkar. Initial implementation prepared with AI assistance. No claims of adoption or external contributions.

## Quick start
Python 3.9+; no dependencies. Run `python -m unittest discover -s tests -v` from the repository root. Open `docs/index.html` in a browser or enable GitHub Pages from `main` and `/docs`.

## Features
- European Black–Scholes pricing with continuous dividend yield, Greeks, implied volatility (bounded numerical inversion), and CRR European binomial pricing in Python and the browser.
- Futures fair value with continuous cost of carry; observed basis = futures minus spot.
- Browser pricing dashboard, single-expiry option-chain open interest analytics (PCR and max pain), simple numeric CSV import/export.
- Expiry payoff plots for long calls, puts, straddles and bull call spreads; session-only paper scenario journal and CSV export.

## Model assumptions
Rates and volatility are decimals in Python, percentages in the browser. Time is in years (365-day basis). Greeks use theta per calendar day and vega/rho per percentage point. Prices and payoffs are per underlying unit; multiply by applicable contract size separately. No brokerage, taxes, slippage or margin model. Max pain assumes equal contract multipliers and reports the lowest minimizing strike in a tie. Synthetic demonstration data are not current quotes. No live exchange feed, order execution, or trading recommendations. The browser uses a numerical normal-CDF approximation; the Python library uses erf. Extreme inputs can cause numerical limitations.

## Example
```python
from derivatives import black_scholes, greeks
print(black_scholes(100, 100, 1, .05, .2))
print(greeks(100, 100, 1, .05, .2))
```

See `data/demo_chain.csv` for import format and `CONTRIBUTING.md` for contribution guidelines. MIT licensed.

## Historical market tracker
Import daily numeric OHLCV CSV for one instrument using `date,open,high,low,close,volume` and ISO dates. The dashboard shows candlesticks, volume, a closing-price chart, period return, daily change, sample log-return volatility annualized using 252 sessions, and close-to-close maximum drawdown. Missing sessions are not filled; use consecutive trading sessions for annualized volatility. Two observations are insufficient for sample volatility. Synthetic demo data are labelled; user imports are not independently verified and remain in the browser. No live data redistribution.

Run browser-independent historical analytics tests with `node --test tests/history.test.js` (Node 22 recommended).

## Advanced multi-leg strategies
Seven editable synthetic presets: iron condor, long call butterfly, long and short strangles, bull put and bear call credit spreads, and long straddle. Customize up to 20 European option legs on a common underlying and expiry. Enter the actual contract multiplier manually. Signed lots encode long/short positions. The engine evaluates expiry P/L at strike breakpoints and the terminal slope to determine bounded or unlimited risk, breakeven points and zero-P/L intervals. Premium cash flow and P/L include lot size but exclude fees, margin and early exercise. No live prices or trading recommendations. Run `node --test tests/strategies.test.js`.
