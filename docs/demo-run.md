SIMULATED DEMO RUN — previous NAVs were artificially seeded +/-3-5% to demonstrate scoring. NOT real market moves. Real baseline restored afterwards.
# StockSage brief — 2026-11-23

Autonomous research agent for Coinbase tokenized stocks on Base. 13 tokens with fresh NAV (of 415 listed); 402 stale/missing NAV skipped.
Run #3 (dry run — no chain writes). Paper signals only: research, not trades, not financial advice.

- **ANTc** — NEUTRAL (confidence 50%) — NAV $92.85 (+0.1001% vs $92.75715). ANTc NAV $92.85 (+0.10% vs $92.75715). Momentum rule v1: NEUTRAL. Paper signal — not a trade.
- **TSLAc** — STRONG SELL (confidence 89%) — NAV $361.995 (-2.9126% vs $372.85485). TSLAc NAV $361.995 (-2.91% vs $372.85485). Momentum rule v1: STRONG SELL. Paper signal — not a trade.
- **NVDAc** — STRONG BUY (confidence 95%) — NAV $136.82356323 (+5.2632% vs $129.98238506849998). NVDAc NAV $136.82356323 (+5.26% vs $129.98238506849998). Momentum rule v1: STRONG BUY. Paper signal — not a trade.

Track record: every signal is timestamped + priced on-chain in SageSignalRegistry, verifiable against the public Tokenized Stocks API.