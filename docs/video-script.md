# Video demo script — StockSage (Base Stocks Maxxing, Agentic Stock Finance)

For Adimas (@adimasmfd1). Record a screen recording (~90 seconds, phone or Loom — Loom is explicitly
suggested in the official rules). Speak in English (judges are Base's panel) or mix English with a
short Indonesian intro — English is safer for judging. Do NOT claim the product trades, holds money,
or guarantees returns. Everything below is true of the shipped code.

## What to show on screen (in order)
1. **Dashboard** (`web/index.html`, or the GitHub Pages URL after deploy): the signal table + "paper return" column.
2. **Terminal**: `node agent/sage.mjs` running — show the API fetch (415 tokens, 13 fresh NAV) and the run summary.
3. **BaseScan Sepolia**: the deployed `SageSignalRegistry` contract + one `SignalPublished` event (after deploy).
4. **Repo**: github.com/frozenblitzs01/stocksage — show the README, the contract, the agent code, the workflow.

## Script (90 seconds, read at a normal pace)
> "Hi, I'm Adimas from Indonesia, and this is StockSage — an autonomous research agent for
> Coinbase tokenized stocks on Base, built for the Agentic Stock Finance track.
>
> Every six hours, the agent reads NAV reference prices for all 415 Coinbase tokenized stocks
> from Base's public Tokenized Stocks API — no API key needed — and it only scores the ones with
> fresh prices, so stale data never creates a signal.
>
> It runs a transparent momentum rule: a move over two percent is a strong signal, half a percent
> to two percent is a weak signal, anything smaller is neutral. No black box, no paid data.
>
> Changed signals are published on-chain to the SageSignalRegistry contract — timestamped and
> priced, so anyone can check the agent's track record later. And anyone can follow a ticker
> on-chain for about a tenth of a cent in gas.
>
> It never trades, never holds your money, and never places an order — it's research only,
> which also means it doesn't enable trading for US users.
>
> It's built in the open: the code, the rules, and every daily brief are public on GitHub,
> and the agent runs itself on GitHub Actions. Try it, follow a ticker, and check my calls.
> Thank you, Base!"

## X post text (paste with the video)
```
🤖 StockSage — an autonomous research agent for @coinbase tokenized stocks on Base.

It reads NAV prices for 415 stocks, scores them with transparent rules, and publishes every call on-chain — timestamped + priced, so you can verify the track record.

Research only. Never trades. Never holds your money.

Built in public 👇 [repo URL] | Live demo 👇 [dashboard URL]

@buildonbase #StocksMaxxing
```

## Build-in-public plan (daily until 5 Dec — this is the $6,000-prize surface)
- **Every morning:** post `data/brief.md` (the agent writes it each run) + tag @buildonbase.
- **Every 2–3 days:** one short post — a signal that played out (paper return from the dashboard), a code change, or a lesson (e.g. "only 13 of 415 tokens had fresh NAV today — stale prices don't get signals").
- **After deploy:** post the contract address + BaseScan link, and a 30-second clip of a `follow(ticker)` tx.
- **Do NOT:** buy engagement, fake users, or inflate traction — the rules disqualify manipulated metrics (Rules §13). Real follows from real people only.

## Pre-record checklist
- [ ] Contract deployed (Base Sepolia) + address in `web/config.js` (deploy script does this automatically)
- [ ] GitHub repo public + GitHub Pages on `web/` live
- [ ] Dashboard shows at least the baseline ("no signals yet" is fine — say so honestly in the video if no signal has fired yet; or wait for the first real NAV move)
- [ ] Video is public, tags @buildonbase, and the post URL is pasted into the entry form
