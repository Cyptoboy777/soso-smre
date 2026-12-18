import { floorStep, fixedStr } from './swap-ux';

/** Keep this much of the first fill available to buy. The balance stays in USDC. */
export const SECOND_LEG_FRACTION = 0.999;

type Level = { price: number; size: number };
type QuoteAsset = { key: string; isQuote: boolean; symbol: { name: string; taker: number; minNotional: string; step: string; marketMinQty: string } | null };

/* ───────── quoting against the live order book ───────── */

/** Selling `qty` base: walk bids. Returns proceeds (quote) and the average price. */
function quoteSell(bids: Level[], qty: number) {
  let left = qty, got = 0;
  for (const l of bids) { const t = Math.min(left, l.size); got += t * l.price; left -= t; if (left <= 1e-12) break; }
  const filled = qty - left;
  return { quote: got, avg: filled > 0 ? got / filled : 0, shortfall: left > 1e-9 };
}
/** Spending `funds` quote: walk asks. Returns base received and the average price. */
function quoteBuy(asks: Level[], funds: number) {
  let left = funds, base = 0;
  for (const l of asks) { const cost = l.size * l.price; const t = Math.min(left, cost); base += t / l.price; left -= t; if (left <= 1e-9) break; }
  const spent = funds - left;
  return { base, avg: base > 0 ? spent / base : 0, shortfall: left > 1e-6 };
}

export type SwapBooks = Record<string, { bids: Level[]; asks: Level[] }>;
export function quoteSwap(fromA: QuoteAsset, toA: QuoteAsset, amt: number, books: SwapBooks) {
  if (!fromA || !toA || !(amt > 0) || !Number.isFinite(amt) || fromA.key === toA.key) return null;
  const pay = Number(fromA.isQuote ? fixedStr(amt, 6) : floorStep(amt, fromA.symbol!.step));
  let proceeds = pay, impact = 0, notional = pay, feeUsd = 0, short = false, loading = false;
  const route: string[] = [fromA.key];
  let sellAvg = 0, buyAvg = 0;
  if (!fromA.isQuote) {
    const b = books[fromA.symbol!.name];
    if (!b) loading = true; else {
      const r = quoteSell(b.bids, pay);
      notional = r.quote; short = short || r.shortfall; sellAvg = r.avg;
      feeUsd += r.quote * fromA.symbol!.taker;
      proceeds = r.quote * (1 - fromA.symbol!.taker);
      if (!toA.isQuote) proceeds = Number(fixedStr(proceeds * SECOND_LEG_FRACTION, 6));
      if (b.bids[0]) impact += Math.max(0, ((b.bids[0].price - r.avg) / b.bids[0].price) * 100);
    }
    route.push('USDC');
  }
  let out = proceeds;
  if (!toA.isQuote) {
    const b = books[toA.symbol!.name];
    if (!b) loading = true; else {
      const r = quoteBuy(b.asks, proceeds);
      short = short || r.shortfall; buyAvg = r.avg;
      feeUsd += proceeds * toA.symbol!.taker;
      out = r.base * (1 - toA.symbol!.taker);
      if (b.asks[0]) impact += Math.max(0, ((r.avg - b.asks[0].price) / b.asks[0].price) * 100);
    }
  }
  route.push(toA.key === 'USDC' ? '' : toA.key);
  const legsN = (!fromA.isQuote ? 1 : 0) + (!toA.isQuote ? 1 : 0);
  const feeNotional = (fromA.isQuote ? 0 : notional) + (toA.isQuote ? 0 : proceeds);
  const minNotionals = [fromA, toA].filter((a) => !a.isQuote).map((a) => Number(a.symbol!.minNotional));
  const belowQty = !fromA.isQuote && pay < Number(fromA.symbol!.marketMinQty);
  const belowMin = belowQty || pay === 0 || (!fromA.isQuote && notional < Number(fromA.symbol!.minNotional)) ||
    (!toA.isQuote && proceeds < Number(toA.symbol!.minNotional));
  return { pay, out, impact, feeUsd, feeNotional, buyFunds: toA.isQuote ? 0 : proceeds, belowQty, short, loading, notional, route: route.filter(Boolean), legsN, belowMin, minNotional: Math.max(0, ...minNotionals), sellAvg, buyAvg };
}

export function estimatedCosts(q: NonNullable<ReturnType<typeof quoteSwap>>, feeRate: number) {
  const impactUsd = q.notional * q.impact / 100;
  const appFee = q.feeNotional * feeRate / 100000;
  const totalUsd = impactUsd + q.feeUsd + appFee;
  return { impactUsd, appFee, totalUsd, pct: q.notional > 0 ? totalUsd / q.notional * 100 : 0 };
}
