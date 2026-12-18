export const WINDOWS = {
  '1H': { interval: '1m', bars: 60, minutes: 1 },
  '1D': { interval: '15m', bars: 96, minutes: 15 },
  '1W': { interval: '1h', bars: 168, minutes: 60 },
  '1M': { interval: '4h', bars: 180, minutes: 240 },
  '3M': { interval: '1d', bars: 90, minutes: 1440 },
} as const;
export type WindowKey = keyof typeof WINDOWS;
export type Bar = { t: number; o: number; h: number; l: number; c: number; v: number };
export type Close = { t: number; c: number };
export type Instrument = { name: string; base: string; halted: boolean };
export type Quote = { last: number; changePct: number; high: number; low: number; quoteVol: number };
export type Network = 'mainnet' | 'testnet';

export function cleanBars(bars: Bar[]): Bar[] {
  const byTime = new Map<number, Bar>();
  for (const b of bars) {
    if (
      Number.isSafeInteger(b.t) &&
      b.t > 0 &&
      [b.c, b.h, b.l, b.o].every((p) => Number.isFinite(p) && p > 0) &&
      b.h >= Math.max(b.o, b.c) &&
      b.l <= Math.min(b.o, b.c) &&
      Number.isFinite(b.v) &&
      b.v >= 0
    )
      byTime.set(b.t, b);
  }
  return Array.from(byTime.values()).sort((a, b) => a.t - b.t);
}

export function formatPrice(price?: number) {
  if (!price || price < 0 || !Number.isFinite(price)) return '—';
  const digits = price >= 100 ? 2 : price >= 1 ? 4 : Math.min(12, 4 - Math.floor(Math.log10(price)));
  return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: digits });
}

export function marketLink(origin: string, base: string, span: WindowKey, campaign = '') {
  const u = new URL('/', origin);
  if (/^[A-Za-z0-9_-]{1,32}$/.test(base)) u.searchParams.set('market', base);
  u.searchParams.set('range', span);
  if (/^[a-z0-9_-]{2,24}$/i.test(campaign)) u.searchParams.set('ref', campaign.toLowerCase());
  return u.href;
}

export function externalLink(raw?: string) {
  if (!raw) return '';
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.port || u.username || u.password || !u.hostname.includes('.')) return '';
    return u.href;
  } catch {
    return '';
  }
}

export type Study = {
  times: number[];
  assets: { symbol: string; values: number[]; change: number; drawdown: number; volatility: number }[];
  correlations: (number | null)[][];
};

function mean(a: number[]) {
  return a.reduce((s, x) => s + x, 0) / a.length;
}
function centered(a: number[]) {
  const m = mean(a);
  return a.map((x) => x - m);
}
function dot(a: number[], b: number[]) {
  return a.reduce((s, x, i) => s + x * b[i], 0);
}

/** Return series use the same closed intervals. Reject missing samples instead of filling gaps. */
export function study(series: { symbol: string; closes: Close[] }[], step: number, size: number): Study | null {
  if (series.length < 2 || size < 3 || !Number.isSafeInteger(size) || step <= 0) return null;
  const maps = series.map(
    ({ closes }) =>
      new Map(
        closes
          .filter((p) => Number.isSafeInteger(p.t) && p.t > 0 && Number.isFinite(p.c) && p.c > 0)
          .map((p) => [p.t, p.c]),
      ),
  );
  const times = Array.from(maps[0].keys())
    .sort((a, b) => a - b)
    .slice(-size);
  if (
    times.length !== size ||
    times.some((t, i) => (i > 0 && t - times[i - 1] !== step) || maps.some((m) => !m.has(t)))
  )
    return null;
  const moves: number[][] = [];
  const assets = series.map(({ symbol }, i) => {
    const prices = times.map((t) => maps[i].get(t)!);
    const values = prices.map((p) => (p / prices[0] - 1) * 100);
    let peak = prices[0],
      drawdown = 0;
    for (const p of prices) {
      peak = Math.max(p, peak);
      drawdown = Math.min(drawdown, (p / peak - 1) * 100);
    }
    const increments = centered(prices.slice(1).map((p, j) => (p / prices[j] - 1) * 100));
    moves.push(increments);
    const volatility = Math.sqrt(dot(increments, increments) / (increments.length - 1));
    return { symbol, values, change: values[values.length - 1], drawdown, volatility };
  });
  const correlations = moves.map((a) =>
    moves.map((b) => {
      const norm = Math.sqrt(dot(a, a) * dot(b, b));
      return norm > 1e-16 ? Math.min(1, Math.max(-1, dot(a, b) / norm)) : null;
    }),
  );
  return { times, assets, correlations };
}

export function studyCsv(result: Study) {
  const headers = result.assets.map((a) => a.symbol.replace(/[^a-zA-Z0-9_]/g, '') + '_return_pct');
  return [
    'UTC,' + headers.join(','),
    ...result.times.map(
      (t, i) => new Date(t).toISOString() + ',' + result.assets.map((a) => a.values[i].toFixed(6)).join(','),
    ),
  ].join('\r\n');
}
