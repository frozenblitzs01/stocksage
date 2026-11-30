// Unit tests for the StockSage scoring rules (synthetic NAV moves, no API, no chain).
import assert from 'node:assert';
// replicate score() from sage.mjs
function score(nav, prevNav) {
  const chg = ((nav - prevNav) / prevNav) * 100;
  const a = Math.abs(chg);
  if (a >= 2) return { direction: Math.sign(chg) * 2, confidence: Math.min(9500, Math.round(6000 + a * 1000)), chg };
  if (a >= 0.5) return { direction: Math.sign(chg), confidence: Math.min(9000, Math.round(5000 + a * 1500)), chg };
  return { direction: 0, confidence: 5000, chg };
}
const cases = [
  [105, 100, 2, 'up 5% -> STRONG BUY'],
  [97, 100, -2, 'down 3% -> STRONG SELL'],
  [101, 100, 1, 'up 1% -> BUY'],
  [99.2, 100, -1, 'down 0.8% -> SELL'],
  [100.2, 100, 0, 'up 0.2% -> NEUTRAL'],
  [100, 100, 0, 'flat -> NEUTRAL'],
];
for (const [nav, prev, want, label] of cases) {
  const s = score(nav, prev);
  assert.strictEqual(s.direction, want, label);
  assert.ok(s.confidence >= 5000 && s.confidence <= 9500, 'confidence range');
  console.log('PASS', label, '->', s);
}
console.log('ALL RULE TESTS PASSED');
