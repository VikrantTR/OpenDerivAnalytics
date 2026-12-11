# User guide

## Start
Open https://vikranttr.github.io/OpenDerivAnalytics/ or clone the repository and open docs/index.html. The dashboard runs in the browser; all market examples are synthetic or manually imported.

## Market history
Upload daily CSV with header date,open,high,low,close,volume. Use ISO dates, one instrument, consistent units and consecutive sessions. Select candlestick or close-price view. Annualized volatility assumes 252 sessions. Export the data as CSV.

## Pricing
Enter spot, strike, days remaining, risk-free rate, implied volatility, dividend yield, call/put, observed futures price and option premium. Rates are percentages in the UI. Model values are per unit, not per lot. The European Black–Scholes and CRR models exclude liquidity and transaction costs.

## Option chain
Import CSV with header strike,call_oi,put_oi, unique positive strikes, one expiry and equal contract multipliers. PCR divides put OI by call OI; max pain minimizes aggregate intrinsic settlement payout over supplied strikes. Neither is a forecast.

## Advanced strategies
Choose a preset, click Load preset, edit strikes and premiums or add legs. Positive lots buy; negative lots sell. Enter actual contract size and expiry spot. Calculate portfolio to see expiry P/L, risk limits and breakevens. All legs must share an underlying and expiry.

## Risk
Enter current spot, days, rate, implied volatility and yield, then calculate portfolio risk. Greeks aggregate signed exposures. Stress scenarios fully reprice the portfolio. For historical VaR/ES, import decimal simple returns with header return (100 observations at 95%, 500 at 99%) or load the clearly labelled synthetic sample. Export the CSV after recalculation. Historical shocks use fixed volatility/rates and one calendar day of decay.

## Workspace and performance
Save the current strategy under a name; load it later. Watchlist prices are manual. Record simulated futures or option fills with symbol, expiry, strike, signed lots, contract size and price. Mark every open position manually; marks are cleared for affected contracts after a fill or undo. Weighted-average accounting tracks realized and unrealized P/L. Enter starting capital and record valuations in Performance to build an equity curve. Snapshots are not live, do not recompute after ledger edits and may miss intraperiod drawdowns. Export workspace JSON and performance CSV separately. JSON restore is not implemented; browser storage can be cleared.

## Verification
Run python -m unittest discover -s tests -v and node --test tests/*.test.js. Browser smoke testing: install playwright==1.51.0, run python -m playwright install chromium, start python -m http.server 8000 --directory docs, then run python tests/browser_smoke.py in another terminal.

## Limitations
Educational only; no orders, live quotes, margin, taxes, fees, daily futures settlement or automated expiry settlement. Risk models do not capture volatility smiles, changing correlations or liquidity. Never store brokerage credentials in the repository or browser workspace.
