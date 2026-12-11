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

## Portfolio risk management
Uses the advanced strategy legs, a common expiry and manually entered lot size. Aggregates signed Black–Scholes model value and delta, gamma, theta per calendar day, vega and rho per percentage point. The stress matrix fully reprices positions under seven spot shocks (-10%, -5%, -2%, 0%, +2%, +5%, +10%) and three absolute volatility shifts (-5, 0, +5 percentage points), without time decay. Historical one-day VaR uses the empirical nearest-rank quantile of signed model losses; Expected Shortfall averages the worst tail with fractional boundary weighting. Daily simple return CSV header is `return`; decimal returns must exceed -1. At least 100 returns at 95% or 500 at 99% are required. Historical repricing advances one calendar day and keeps rates and volatility fixed. Synthetic samples are labelled and not empirical estimates. No volatility smile, liquidity, margin, transaction costs, multi-asset correlations or guarantee against future losses. CSV report includes assumptions, positions, metrics and stress matrix; recalculate after changing inputs. Run `node --test tests/risk.test.js`.

## Trading workspace
The browser workspace stores manually marked watchlists, named advanced-strategy snapshots and simulated futures/option fills in localStorage. Save a strategy in the workspace, then load it back into the advanced builder. Record signed lots, contract multiplier, expiry and execution price; the ledger uses weighted-average entry accounting, supports partial closes and reversals, and displays realized P/L and unrealized P/L for manually marked open positions. Unmarked positions are explicitly identified. Export workspace JSON for an archival copy (restore/import is not implemented). No broker orders, margin, futures daily settlement, expiry settlement, fees or investment recommendations. Clearing browser storage removes saved data. Do not store credentials. Run `node --test tests/workspace.test.js` for ledger tests.

Option-chain OI is displayed with grouped bars and relative intensity cells; colours are descriptive, not trade signals.

## Portfolio performance history
Record manual timestamped equity snapshots from the simulated execution ledger after entering marks for every open position. Equity is fixed starting capital plus cumulative realized and unrealized P/L. Starting capital is locked after the first snapshot until history is reset. The equity curve, cumulative P/L, simple return and peak-to-trough drawdown (including starting capital as the initial peak) use recorded snapshots only; intraperiod drawdowns may be missed. Up to 2,000 snapshots are stored separately in browser localStorage and can be exported as CSV. Resetting history does not reset trades. No live valuations, deposits, withdrawals, fees, margin or daily futures settlement. Prior snapshots are not recomputed when trades are edited. Export history before clearing browser data. Five additional regression tests are included in `tests/workspace.test.js`.

## User guide and browser testing
See [USER_GUIDE.md](USER_GUIDE.md) for usage, examples, limitations and local browser smoke-test instructions. GitHub Actions runs Chromium smoke checks and captures a dashboard screenshot as a workflow artifact when successful.
