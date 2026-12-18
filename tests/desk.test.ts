import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanBars, formatPrice, marketLink, externalLink, study, studyCsv, WINDOWS } from '../lib/desk.ts';
import { issuePass, verifyPass } from '../lib/pro-pass.ts';
import { perpsRate, approvedRate } from '../lib/monetization.ts';

const series = (symbol: string, prices: number[]) => ({
  symbol,
  closes: prices.map((c, i) => ({ t: (i + 1) * 10, c })),
});
const btc = series('BTC', [100, 120, 60, 90]);
const eth = series('ETH', [10, 12, 6, 9]);
const secret = 'test-only-secret'.repeat(3);
const now = 1797607038789;
test('studies compare matched prices relative to the initial close', () => {
  const data = study([btc, eth], 10, 4)!;
  assert.deepEqual(data.times, [10, 20, 30, 40]);
  assert.equal(data.assets[0].drawdown, -50);
  assert.ok(Math.abs(data.assets[0].change + 10) < 1e-8);
  assert.equal(data.correlations[1][0], 1);
  assert.ok(
    Math.abs(data.assets[0].volatility - Math.sqrt((20 ** 2 + 50 ** 2 + 50 ** 2 - 20 ** 2 / 3) / 2)) < 1e-8,
  );
});
test('flat price does not imply zero correlation', () => {
  const data = study([btc, series('USD', [1, 1, 1, 1])], 10, 4)!;
  assert.equal(data.correlations[0][1], null);
  assert.equal(data.assets[1].volatility, 0);
});
test('missing, duplicate, invalid and unsynchronised prices stop a comparison', () => {
  assert.equal(study([btc, series('X', [10, 0, 8, 8])], 10, 4), null);
  assert.equal(study([btc, series('X', [10, 9, NaN, 8])], 10, 4), null);
  assert.equal(study([btc, { ...eth, closes: eth.closes.map((p) => ({ ...p, t: p.t + 1 })) }], 10, 4), null);
  assert.equal(study([btc, btc], 20, 4), null);
  assert.equal(
    study([btc, { ...eth, closes: [eth.closes[0], eth.closes[0], eth.closes[2], eth.closes[3]] }], 10, 4),
    null,
  );
});
test('export has utc samples and normalized neutral headers', () => {
  const lines = studyCsv(study([btc, series('=X,+', [1, 2, 1, 2])], 10, 4)!).split('\r\n');
  assert.equal(lines.length, 5);
  assert.equal(lines[0], 'UTC,BTC_return_pct,X_return_pct');
  assert.ok(lines[4].endsWith('Z,-10.000000,100.000000'));
});
test('chart rejects malformed candles and sorts accepted unique times', () => {
  const a = { t: 100, c: 12, o: 10, h: 13, l: 9, v: 20 };
  assert.deepEqual(
    cleanBars([a, { ...a, t: 10 }, { ...a, t: 12, l: 15 }, { ...a, t: 9, o: 0 }, { ...a, c: 11 }]).map((p) => p.c),
    [12, 11],
  );
});
test('time range and decimal display match chart labels', () => {
  assert.deepEqual(
    Object.values(WINDOWS).map((w) => w.minutes * w.bars),
    [60, 1440, 10080, 43200, 129600],
  );
  assert.equal(formatPrice(1234.5), '1,234.50');
  assert.equal(formatPrice(0.00000074), '0.00000074');
  assert.equal(formatPrice(Infinity), '—');
});
test('market links only copy shareable fields', () => {
  assert.equal(
    marketLink('https://example.com/?view=swap&amount=900&pair=X', 'LINK', '1M', 'NewS'),
    'https://example.com/?market=LINK&range=1M&ref=news',
  );
  assert.equal(marketLink('https://example.com', 'bad&token', '1D', 'foo:bad'), 'https://example.com/?range=1D');
});
test('sponsors and checkout require valid HTTPS links', () => {
  for (const u of [
    'http://example.org',
    'https://user@example.org/',
    'javascript:alert(1)',
    'https://example.org:9000',
    '/local',
  ])
    assert.equal(externalLink(u), '');
  assert.equal(externalLink('https://example.org/offer'), 'https://example.org/offer');
});
test('passes are unique, time limited and independently revocable', () => {
  const a = issuePass(secret, 30, now),
    b = issuePass(secret, 30, now),
    end = now + 30 * 86400000;
  assert.notEqual(a.pass, b.pass);
  assert.deepEqual(verifyPass(a.pass, secret, b.id, end - 1), { expires: end });
  assert.equal(verifyPass(a.pass, secret, '', end), null);
  assert.equal(verifyPass(a.pass, secret, b.id + ', ' + a.id, now), null);
  assert.equal(verifyPass(a.pass, secret + 'X', '', now), null);
  assert.equal(verifyPass(a.pass.replace(String(end), String(end + 1)), secret, '', now), null);
});
test('invalid pass configurations are rejected', () => {
  assert.throws(() => issuePass('short', 1));
  assert.throws(() => issuePass(secret, 1.5));
  assert.throws(() => issuePass(secret, 0));
  assert.equal(verifyPass('invalid', secret), null);
  assert.equal(verifyPass('', ''), null);
});
test('perpetual requests respect both the product limit and user approval', () => {
  assert.equal(perpsRate(2000), 200);
  assert.equal(perpsRate(10), 10);
  assert.equal(approvedRate(perpsRate(300), 2), 2);
  assert.equal(approvedRate(perpsRate(300), undefined), 0);
  assert.equal(perpsRate(-1), 0);
});
