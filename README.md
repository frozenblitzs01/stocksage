# StockSage — Agentic Stock Research on Base

**Base Stocks Maxxing Season — Agentic Stock Finance track.**
An autonomous research agent for Coinbase tokenized stocks (B20) on Base.
Paper signals only: research, not trades. No custody, no user funds, no trading enabled for anyone.

- Builder: Adimas (@adimasmfd1 / GitHub `frozenblitzs01`), solo entry, agent wallet `0x514e783bBa5a9087E51D09B1D7aED45F7a11DAd9`
- Status (30 Nov 2026): **deployed on Base Sepolia** — SageSignalRegistry at [`0x7bB5261Bb1D235BDF17675FA5f768eB97ad32edf`](https://sepolia.basescan.org/address/0x7bB5261Bb1D235BDF17675FA5f768eB97ad32edf) (tx [`0xe5b42a69…ddda9b`](https://sepolia.basescan.org/tx/0xe5b42a692c716ae8dfa759b0ae098ebb4f088e98a025eb4fe192ae7581ddda9b), 30 Nov 2026). Live demo: https://frozenblitzs01.github.io/stocksage/
- Deadline: **5 Dec 2026, 11:59pm EST** (form) — 12 days left at time of writing

---

## 1. Verified rules (checked 23 Nov 2026 from official sources)

| Fact | Source |
|---|---|
| Campaign: Stocks Maxxing Season, 5 Nov – 5 Dec 2026, $100,000+ rewards | https://base.org/stocksmaxxing |
| Official rules, sponsor Coinbase Technologies, Inc. | https://www.base.org/stocksmaxxing/rules |
| Entry form (Google Form) | https://docs.google.com/forms/d/1zotYvkeAtDjR2MKk3qNxyNIAfJ_IPQtzTtjNhOAF8js/viewform |
| 3 tracks: Meme and Community Economies / **Agentic Stock Finance** / Programmable Stock Markets | Rules §3 |
| 18+, not resident in an OFAC-sanctioned region; solo or team ≤ 5; 1 submission per track | Rules §4–§5 |
| How to enter: (1) public X post with **video demo** tagging **@buildonbase**, (2) submit the form with the X link | Rules §5 |
| **No purchase/payment needed. Testnet builds allowed and "will not be judged less favorably"** | Rules §5 |
| Prizes in USDC on Base; winners verify identity + tax forms (W-9/W-8), 7 days to respond | Rules §9–§10 |
| **Projects that enable trading for U.S. users are NOT in scope** (form) — StockSage does not trade at all, so it is compliant by design | Entry form |
| Judging: **50% traction (real on-chain usage), 25% product quality, 25% build in public**; separate **$6,000 build-in-public prize** | Campaign page, reported by CryptoBriefing 6 Nov 2026: https://cryptobriefing.com/base-tokenized-stock-builder-competition/ (weights are on the campaign page's track sections; the rules text itself defers weights to the Quest Page) |
| Tokenized Stocks API (public, read-only, **no API key**): `GET https://api.coinbase.com/v1/tokenized-stocks` | https://docs.base.org/sdks/tokenized-stocks/overview |

### Honest odds (read this first)
- **Traction is 50% of the score.** A brand-new project with no users almost cannot win a main track prize against teams that shipped weeks ago and already have usage. That is the single biggest weakness of this entry.
- **Realistic target: the $6,000 build-in-public prize** (25% weight + its own prize) and any small track prize — by shipping in the open, posting daily, and getting real on-chain usage (follows + signal reads) before 5 Dec.
- What helps: the product is genuinely usable the day it deploys (anyone can read signals + follow tickers on-chain for ~$0.001 gas), the track record is verifiable on-chain, and the build-in-public trail is real (repo + daily X posts).
- No promise of winning. If it wins nothing, the cost is $0 (testnet only) and the repo/agent remains reusable.

---

## 2. What was built

```
contracts/SageSignalRegistry.sol   — on-chain research log (Solidity 0.8.20, 4,222 bytes)
agent/sage.mjs                     — the agent: API -> rules engine -> on-chain publish
agent/test-rules.mjs               — unit tests for the scoring rules (6/6 pass)
web/index.html                     — zero-build dashboard (GitHub Pages-ready)
scripts/compile.mjs | estimate-gas.mjs | deploy.mjs
.github/workflows/agent.yml       — agent runs every 6h (dry-run until deploy)
data/                              — live snapshots: signals.json, brief.md, state.json, history.jsonl
docs/demo-run.md                   — labeled simulated demo (seeded NAVs, NOT real moves)
docs/video-script.md               — full video script + X post text for Adimas
```

### Product: how it works
1. **Agent** (`agent/sage.mjs`, Node 24 + ethers v6, zero paid APIs) fetches the 415 Coinbase tokenized stocks from the public Tokenized Stocks API every run and keeps the ones with **fresh NAV (< 12h old)** — Chainlink NAV feeds hold their last value outside market hours, so stale prices never generate signals. Live check 23 Nov: **13 tokens with fresh NAV** (ANTc, CRCLc, TSLAc, GOOGLc, SNDKc, MSTRc, INTCc, NVDAc, SPCXc, METAc, …).
2. **Rules engine v1** (deterministic, documented in the code — no black-box LLM, no paid API): NAV move vs previous run → `|chg| ≥ 2%` STRONG, `0.5–2%` weak, `< 0.5%` NEUTRAL; confidence 50–95%. A signal publishes only when its direction changes or 24h passed (anti-spam cap).
3. **On-chain** (`SageSignalRegistry`): agent-only `publishSignal(ticker, direction, confidence, navPriceUsd6, rationale)` — timestamped + priced, so anyone can verify the call later. Anyone can `follow(ticker)` / `unfollow(ticker)` on-chain (real user interaction, ~$0.001 gas on Base) — this is the traction surface.
4. **Dashboard** (`web/index.html`): live NAV vs signal NAV → paper return per call (the verifiable track record), follow button via injected wallet, read-only without a wallet.
5. **Build in public**: repo + daily X posts + daily brief (`data/brief.md` is written every run and is postable as-is).

### Verified working (23 Nov 2026, no money spent)
- Tokenized Stocks API live: HTTP 200, 415 tokens, 13 with fresh NAV.
- Contract compiles clean (solc 0.8.28, optimizer on).
- Agent dry-run works: run #1 baseline recorded, run #2 no-op (NAV unchanged — correct).
- Rules unit tests: 6/6 pass.
- Simulated demo run (seeded NAVs, labeled as simulation in `docs/demo-run.md`): NVDAc STRONG BUY +5.26%, TSLAc STRONG SELL −2.91%, ANTc NEUTRAL — scoring pipeline proven end-to-end; real state restored afterwards.
- Deploy gas measured on Base Sepolia RPC: **975,709 gas**.

---

## 3. Gas + deploy status — the blocker, with exact numbers

### Balances verified on-chain (23 Nov 2026, public RPCs)
| Wallet | Base mainnet (8453) | Base Sepolia (84532) |
|---|---|---|
| Agent wallet `0x514e…DAd9` | **0 ETH** | **0.2 ETH** (0x2c68af0bb140000 wei) |
| Nilly testnet wallet `0x3b42…F522` (key on disk, testnet-only) | 0 ETH | **0 ETH** |

### Gas prices measured (23 Nov 2026)
- Base mainnet: gasPrice **0.006 gwei** (base fee 0.005 gwei). Base Sepolia: same 0.006 gwei.
- **Deploy: 975,709 gas = 0.000005854 ETH ≈ $0.019** (at ETH $3,300). A `publishSignal` tx is ~90–150k gas ≈ $0.002–0.004; a `follow` is ~45–55k gas ≈ $0.001.
- **The amount is trivial (~$0.02). The blocker is only getting *any* ETH onto Base.** There is no cheap bridge for $0.02 of value, and no top-up will be requested without Adimas's explicit approval.

### Why the agent wallet's 0.2 Sepolia ETH cannot be used
- `baw wallet chains` lists 7 chains: Base mainnet (8453), BSC, Ethereum, Polygon, Robinhood, Solana, Arbitrum. **Base Sepolia (84532) is NOT supported.**
- Proven: `baw contract-call preview --binanceChainId 84532 …` fails with `No wallet address found for the selected network` (code 351721). The Binance wallet cannot sign Base Sepolia txs at all.
- So the 0.2 Sepolia ETH parked in the agent wallet is **unspendable by the agent**. (It is NOT lost — it just cannot be used by baw.)

### Solution path (free, no money) — deploy on Base Sepolia with the Nilly testnet wallet
The Nilly wallet key is already on disk (`~/workspace/nilly/wallet.json`, testnet-only, approved 18 Nov) and `scripts/deploy.mjs` is ready to use it. It only needs **0.01 Sepolia ETH** (≈1,700× the deploy cost). Free faucet options (checked 23 Nov 2026):
1. **Chainlink faucet** — 0.5 ETH/drip, wallet connect: https://faucets.chain.link/base-sepolia — try first.
2. **QuickNode faucet** — 1 claim/12h, paste address, no account: https://faucet.quicknode.com/base/sepolia — note: requires "a small mainnet balance" on the claiming wallet; the Nilly wallet has none, so this may reject it.
3. **Superchain faucet** — 0.01 ETH/24h, sign-in: https://app.optimism.io/faucet — enough for ~1,700 deploys.
4. **Coinbase CDP faucet** — 0.0001 ETH/claim, up to 1,000 claims/24h (0.1 ETH total), needs a CDP account: https://portal.cdp.coinbase.com/products/faucet
5. **Alchemy faucet** — 0.1 ETH/24h but needs ≥0.001 ETH on Ethereum mainnet: https://www.alchemy.com/faucets/base-sepolia — the Nilly wallet does NOT qualify.
6. **Adimas shortcut (fastest, free):** claim any faucet above to his own wallet in the browser, then send **0.01 Base Sepolia ETH** to `0x3b423C0f7E210488820d96EF34685Cf2F1e7F522` (one free testnet tx). Then `node scripts/deploy.mjs` runs immediately.

**After funding, deploy is one command:** `node scripts/deploy.mjs` → writes `data/deployment.json` + `web/config.js`, then `node agent/sage.mjs --live` publishes signals. Then enable the `--live` step in `.github/workflows/agent.yml` and push the repo.

### Mainnet deploy (optional, NOT required)
Rules explicitly allow testnet with no judging penalty, so mainnet is not needed for entry. If ever wanted: same bytecode, same ~0.0000059 ETH (~$0.02) at current gas — but funding it needs a bridge/top-up, which requires Adimas's explicit approval. **Not requested, not done.**

---

## 4. Submit instructions (for Adimas — human steps only)

1. **Create the public repo** (GitHub `frozenblitzs01`): `stocksage` — push this folder. Enable GitHub Pages on `web/` (Settings → Pages → deploy from branch, `/web` folder) so the dashboard has a public URL.
2. **Fund + deploy** (see §3 step 6 or the faucet list) — or tell the agent "funded" and it will run `node scripts/deploy.mjs`.
3. **Record the video** — full script in `docs/video-script.md` (~90 seconds, screen-record the dashboard + agent run). Post it from **@adimasmfd1** as a public X post tagging **@buildonbase**. Copy the post URL.
4. **Fill the form**: https://docs.google.com/forms/d/1zotYvkeAtDjR2MKk3qNxyNIAfJ_IPQtzTtjNhOAF8js/viewform — track: **Agentic Stock Finance**; paste the X post URL, repo URL, dashboard URL, contract address + explorer link. Submit before **5 Dec 2026, 11:59pm EST** (6 Dec, 04:59 UTC).
5. **Build in public (daily until 5 Dec)**: post the daily brief (`data/brief.md`) + one short update from @adimasmfd1 tagging @buildonbase. This is the $6,000-prize surface — do not skip it.
6. **If it wins**: Base notifies by email / X DM; respond within **7 days** with ID/age/residence proof + W-9/W-8 + a Base wallet address for the USDC. Prizes arrive within ~30 days of verification.

## 5. What is NOT done / risks
- Contract **not yet deployed** (faucet funding pending — human step).
- No mainnet deployment (not required; blocked on funding rails, not attempted).
- Traction is 0 today: no users, no follows, no on-chain signals yet. The 50% traction weight is the main risk (see §1).
- Only 13/415 tokens have fresh NAV at a time (market-hours dependent) — the agent correctly scores only those; signal volume will be low on quiet days. This is honest behavior, not a bug.
- NAV is a reference value, not a live bid/ask — signals are paper research, never execution prices.
