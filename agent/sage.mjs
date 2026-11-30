#!/usr/bin/env node
/**
 * StockSage agent — autonomous research agent for Coinbase tokenized stocks on Base.
 *
 * Track: Agentic Stock Finance (Base Stocks Maxxing Season).
 * What it does:
 *   1. Reads the public, keyless Tokenized Stocks API (api.coinbase.com) —
 *      NAV/reference price per Coinbase B20 tokenized stock on Base.
 *   2. Applies a transparent, deterministic rules engine (v1, documented below)
 *      to turn NAV moves into paper research signals. NO trades, NO custody,
 *      NO user funds — research only.
 *   3. In --live mode, publishes changed signals on-chain to SageSignalRegistry
 *      (Base Sepolia now; Base mainnet-ready, same bytecode).
 *   4. Always writes data/signals.json + data/brief.md (public feed the
 *      dashboard reads) and appends a NAV snapshot to data/history.jsonl.
 *
 * RULES ENGINE v1 (momentum on NAV, fully deterministic — no LLM, no paid API):
 *   - Only tokens with a nav_price updated in the last 12h are scored
 *     (Chainlink NAV feeds hold their last value outside market hours; stale
 *     prices must not generate signals).
 *   - change% = (nav - prevNav) / prevNav, vs the previous run's snapshot.
 *   - |change| >= 2.0%  -> STRONG (direction +/-2), confidence 6000 + |chg|*1000 bps, capped 9500
 *   - 0.5% <= |change| < 2.0% -> direction +/-1, confidence 5000 + |chg|*1500 bps, capped 9000
 *   - |change| < 0.5%   -> NEUTRAL (0), confidence 5000
 *   - A signal is published only if its direction differs from the last
 *     published direction for that ticker, OR 24h passed since the last
 *     publish for that ticker. First run only records a baseline (no signals).
 *
 * Usage:
 *   node agent/sage.mjs            # dry run: fetch + score + write files, no chain writes
 *   node agent/sage.mjs --live     # also publish changed signals on-chain
 * Env (live mode):
 *   RPC_URL, CONTRACT_ADDRESS, DEPLOYER_KEY (hex private key, testnet-only wallet)
 *   or DEPLOYER_KEY_FILE (path to a wallet.json with a `private_key` field,
 *   e.g. the Nilly testnet wallet). Never commit a key.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ethers } from 'ethers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true });

const API = 'https://api.coinbase.com/v1/tokenized-stocks?page_size=500';
const LIVE = process.argv.includes('--live');
const STALENESS_MS = 12 * 60 * 60 * 1000;
const STATE_FILE = path.join(DATA, 'state.json');
const SIGNALS_FILE = path.join(DATA, 'signals.json');
const BRIEF_FILE = path.join(DATA, 'brief.md');
const HISTORY_FILE = path.join(DATA, 'history.jsonl');

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); }
  catch { return { prevNav: {}, lastSignal: {}, runs: 0 }; }
}

function score(nav, prevNav) {
  const chg = ((nav - prevNav) / prevNav) * 100;
  const a = Math.abs(chg);
  if (a >= 2) return { direction: Math.sign(chg) * 2, confidence: Math.min(9500, Math.round(6000 + a * 1000)), chg };
  if (a >= 0.5) return { direction: Math.sign(chg), confidence: Math.min(9000, Math.round(5000 + a * 1500)), chg };
  return { direction: 0, confidence: 5000, chg };
}

const DIR_LABEL = { '-2': 'STRONG SELL', '-1': 'SELL', 0: 'NEUTRAL', 1: 'BUY', 2: 'STRONG BUY' };

async function main() {
  const now = new Date();
  const state = loadState();
  const res = await fetch(API);
  if (!res.ok) throw new Error(`Tokenized Stocks API HTTP ${res.status}`);
  const { tokens = [] } = await res.json();
  const fresh = tokens.filter(t => t.nav_price && t.nav_price_updated_at &&
    (now - new Date(t.nav_price_updated_at)) < STALENESS_MS);
  const stale = tokens.length - fresh.length;

  const signals = [];
  const skipped = [];
  for (const t of fresh) {
    const prev = state.prevNav[t.symbol];
    if (prev === undefined || prev === t.nav_price) {
      if (prev === undefined) skipped.push(`${t.symbol}: baseline (no previous NAV)`);
      continue;
    }
    const s = score(t.nav_price, prev);
    const last = state.lastSignal[t.symbol];
    const hoursSince = last ? (now - new Date(last.at)) / 36e5 : Infinity;
    if (last && last.direction === s.direction && hoursSince < 24) {
      skipped.push(`${t.symbol}: unchanged ${DIR_LABEL[s.direction]} (${hoursSince.toFixed(1)}h ago)`);
      continue;
    }
    const rationale = `${t.symbol} NAV $${t.nav_price} (${s.chg >= 0 ? '+' : ''}${s.chg.toFixed(2)}% vs $${prev}). Momentum rule v1: ${DIR_LABEL[s.direction]}. Paper signal — not a trade.`;
    signals.push({
      symbol: t.symbol, name: t.name, contract: t.contract_address,
      direction: s.direction, directionLabel: DIR_LABEL[s.direction],
      confidenceBps: s.confidence, navPrice: t.nav_price,
      navPriceUsd6: Math.round(t.nav_price * 1e6), prevNav: prev,
      changePct: +s.chg.toFixed(4), navUpdatedAt: t.nav_price_updated_at,
      rationale: rationale.slice(0, 180), at: now.toISOString(),
    });
  }

  // Persist snapshot + history (always, even in dry run)
  const nextPrev = { ...state.prevNav };
  for (const t of fresh) nextPrev[t.symbol] = t.nav_price;
  const nextState = { ...state, prevNav: nextPrev, runs: (state.runs || 0) + 1, lastRun: now.toISOString() };
  for (const s of signals) nextState.lastSignal[s.symbol] = { direction: s.direction, at: s.at, navPrice: s.navPrice };
  fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2));
  fs.appendFileSync(HISTORY_FILE, JSON.stringify({ at: now.toISOString(), nav: Object.fromEntries(fresh.map(t => [t.symbol, t.nav_price])) }) + '\n');
  fs.writeFileSync(SIGNALS_FILE, JSON.stringify({ generatedAt: now.toISOString(), live: LIVE, tokensTracked: tokens.length, freshNav: fresh.length, staleOrMissingNav: stale, signals }, null, 2));
  // Keep the dashboard copy in sync (GitHub Pages serves web/).
  try { fs.mkdirSync(path.join(ROOT, 'web/data'), { recursive: true }); fs.copyFileSync(SIGNALS_FILE, path.join(ROOT, 'web/data/signals.json')); } catch {}

  // On-chain publish (live only)
  let published = [];
  if (LIVE && signals.length) {
    const rpc = process.env.RPC_URL || 'https://sepolia.base.org';
    const address = process.env.CONTRACT_ADDRESS;
    if (!address) throw new Error('LIVE mode needs CONTRACT_ADDRESS env');
    let pk = process.env.DEPLOYER_KEY;
    if (!pk && process.env.DEPLOYER_KEY_FILE) {
      const w = JSON.parse(fs.readFileSync(process.env.DEPLOYER_KEY_FILE, 'utf8'));
      pk = w.private_key || w['0']?.private_key;
    }
    if (!pk) throw new Error('LIVE mode needs DEPLOYER_KEY or DEPLOYER_KEY_FILE env');
    const provider = new ethers.JsonRpcProvider(rpc);
    const wallet = new ethers.Wallet(pk, provider);
    const abi = JSON.parse(fs.readFileSync(path.join(ROOT, 'contracts/out/SageSignalRegistry.abi.json'), 'utf8'));
    const contract = new ethers.Contract(address, abi, wallet);
    const agentOnChain = await contract.agent();
    if (agentOnChain.toLowerCase() !== wallet.address.toLowerCase())
      throw new Error(`deployer ${wallet.address} is not the on-chain agent ${agentOnChain}`);
    for (const s of signals) {
      const ticker = ethers.encodeBytes32String(s.symbol);
      const tx = await contract.publishSignal(ticker, s.direction, s.confidenceBps, s.navPriceUsd6, s.rationale);
      const rc = await tx.wait();
      published.push({ symbol: s.symbol, tx: rc.hash });
      console.log(`  on-chain: ${s.symbol} ${s.directionLabel} tx ${rc.hash}`);
    }
  }

  // Daily brief (public, postable)
  const lines = [
    `# StockSage brief — ${now.toISOString().slice(0, 10)}`,
    ``,
    `Autonomous research agent for Coinbase tokenized stocks on Base. ${fresh.length} tokens with fresh NAV (of ${tokens.length} listed); ${stale} stale/missing NAV skipped.`,
    `Run #${nextState.runs} (${LIVE ? 'LIVE — published on-chain' : 'dry run — no chain writes'}). Paper signals only: research, not trades, not financial advice.`,
    ``,
  ];
  if (!signals.length) lines.push('No new signals this run (no direction change vs last publish).');
  for (const s of signals) {
    lines.push(`- **${s.symbol}** — ${s.directionLabel} (confidence ${(s.confidenceBps / 100).toFixed(0)}%) — NAV $${s.navPrice} (${s.changePct >= 0 ? '+' : ''}${s.changePct}% vs $${s.prevNav}). ${s.rationale}`);
  }
  lines.push(``, `Track record: every signal is timestamped + priced on-chain in SageSignalRegistry, verifiable against the public Tokenized Stocks API.`);
  fs.writeFileSync(BRIEF_FILE, lines.join('\n'));

  console.log(`StockSage run #${nextState.runs} @ ${now.toISOString()}`);
  console.log(`  tokens listed: ${tokens.length}, fresh NAV: ${fresh.length}, stale/missing: ${stale}`);
  console.log(`  new signals: ${signals.length}${LIVE ? `, published on-chain: ${published.length}` : ' (dry run)'}`);
  for (const s of signals) console.log(`  - ${s.symbol}: ${s.directionLabel} ${s.confidenceBps}bps NAV $${s.navPrice} (${s.changePct}%)`);
  for (const s of skipped.slice(0, 10)) console.log(`  skip: ${s}`);
}

main().catch(e => { console.error('AGENT FAILED:', e.message); process.exit(1); });
