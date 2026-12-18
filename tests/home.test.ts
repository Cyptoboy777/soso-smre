import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builderConfig, referralUrl, approvedRate } from '../lib/monetization.ts';
import { quoteSwap, estimatedCosts, type SwapBooks } from '../lib/spot-quote.ts';

const usdc = { key: 'USDC', isQuote: true, symbol: null };
const token = (key: string) => ({key, isQuote: false, symbol: { name: key, taker: 0.001, minNotional: '5', step:'0.01', marketMinQty:'0.02' }});
const a = token('A'), b = token('B');
const books: SwapBooks = {
  A: {bids: [{price: 10, size: 20}], asks: [{price: 11, size: 1}, {price: 12, size: 2}]},
  B: {bids: [], asks: [{price: 20, size: 7}]},
};
const close = (x: number, y: number) => assert.ok(Math.abs(x-y) < 1e-9, x + ' vs ' + y);

test('builder collection defaults to off', () => {
  assert.equal(builderConfig(undefined, '2674', '10').id, 0);
  assert.equal(builderConfig('1', '').id, 0);
  assert.equal(builderConfig('1', '9007199254740993').id, 0);
});
test('enabled builder defaults to 1 basis point only with an explicit id', () => {
  assert.deepEqual(builderConfig('1', '2674'), {id:2674, fee:10});
});
test('invalid fees never select a different fee', () => {
  for (const rate of ['', '0', '1.5', '2001', 'x', '-10']) assert.deepEqual(builderConfig('1','123',rate), {id:0, fee:0});
});
test('approval limits and invalid or unknown approval', () => {
  assert.equal(approvedRate(10, 5), 5);
  assert.equal(approvedRate(10, 30), 10);
  for (const raw of [undefined, 0, NaN, 0.5, -3]) assert.equal(approvedRate(10,raw), 0);
});
test('referrals only link to the indicated exchange', () => {
  assert.equal(referralUrl('https://sodex.com/join?ref=abc'), 'https://sodex.com/join?ref=abc');
  assert.equal(referralUrl('https://app.sodex.com/'), 'https://app.sodex.com/');
  for (const bad of [undefined,'','http://sodex.com', 'https://sodex.com.example.com', 'https://user@sodex.com', 'https://othersodex.com']) assert.equal(referralUrl(bad), '');
});
test('invalid amounts and identical assets have no quote', () => {
  for (const raw of [0,-1,NaN,Infinity]) assert.equal(quoteSwap(a,b,raw,books), null);
  assert.equal(quoteSwap(a,a,1,books), null);
});
test('a multi-level buy shows actual book impact and exchange fees', () => {
  const q = quoteSwap(usdc,a,23,books)!;
  close(q.out, 1.998); close(q.impact, .5/11*100); close(q.feeUsd, .023);
  assert.equal(estimatedCosts(q, 0).appFee, 0);
  assert.deepEqual(q.route,['USDC','A']);
});
test('a sell has one leg and a fee on that fill only', () => {
  const q = quoteSwap(a,usdc,10,books)!;
  close(q.out,99.9); close(estimatedCosts(q,10).appFee, .01);
  assert.deepEqual(q.route,['A','USDC']);
});
test('two-leg fees use the smaller second order after exchange fee and rounding buffer', () => {
  const q = quoteSwap(a,b,10,books)!;
  const spend = 100 * .999 * .999;
  close(estimatedCosts(q,10).appFee, (100 + spend) * .0001);
  close(q.out, spend / 20 * .999);
  assert.deepEqual(q.route,['A','USDC','B']);
});
test('the second leg must meet the minimum after the first fee', () => {
  assert.equal(quoteSwap(a,b,.5,books)?.belowMin,true);
  assert.equal(quoteSwap(a,usdc,.5,books)?.belowMin,false);
});
test('loading and insufficient liquidity are distinct', () => {
  assert.equal(quoteSwap(a,b,1,{A:books.A})?.loading,true);
  assert.equal(quoteSwap(usdc,a,40,books)?.short,true);
  assert.equal(quoteSwap(b,usdc,1,books)?.short,true);
});

test('sell estimates use the same lot size as the final order', () => {
  const q = quoteSwap(a,usdc,1.239,books)!;
  close(q.pay,1.23);
  close(q.out,12.3 * .999);
  assert.equal(quoteSwap(a,usdc,.019,books)?.belowQty,true);
});
test('USDC spend truncates to six decimals before the buy', () => {
  const q = quoteSwap(usdc,a,8.1234569,books)!;
  close(q.buyFunds,8.123456);
  close(q.out,8.123456 / 11 * .999);
});
