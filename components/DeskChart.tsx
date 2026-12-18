'use client';

import { useEffect, useId, useMemo, useState, type ComponentType } from 'react';
import {
  Bell,
  ChartCandlestick,
  ChartLine,
  ChevronDown,
  Expand,
  Shrink,
  Star,
  RefreshCw,
  Share2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { WINDOWS, cleanBars, formatPrice, type Quote, type Bar, type Network, type WindowKey } from '@/lib/desk';

type Props = {
  net: Network;
  base: string;
  name?: string;
  quote?: Quote;
  saved: boolean;
  span: WindowKey;
  onRange: (k: WindowKey) => void;
  toggleSave: () => void;
  onChoose: () => void;
  onAlert: () => void;
  onShare: () => void;
  onRetry: () => void;
  failed: boolean;
  loading: boolean;
  load: (net: Network, symbol: string, interval: string, limit: number) => Promise<Bar[]>;
  Token: ComponentType<{ name: string; size: number }>;
};

function stamp(t: number, span: WindowKey, detail = false) {
  return new Date(t).toLocaleString('en-US', {
    ...(detail || !['1H', '1D'].includes(span) ? { month: 'short', day: 'numeric' } : {}),
    ...(detail || ['1H', '1D'].includes(span) ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
  });
}

function Plot({ bars, span, candle, base }: { bars: Bar[]; span: WindowKey; candle: boolean; base: string }) {
  const id = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const long = bars.some((b) => formatPrice(b.c).length > 10);
  const geometry = useMemo(() => {
    const low = Math.min(...bars.map((b) => (candle ? b.l : b.c))),
      high = Math.max(...bars.map((b) => (candle ? b.h : b.c)));
    const pad = Math.max((high - low) * 0.1, high * 0.00003);
    const bottom = low - pad,
      top = high + pad;
    const peak = Math.max(1e-10, ...bars.map((b) => b.v));
    const first = bars[0].t,
      last = bars[bars.length - 1].t;
    const width = Math.min(12, 630 / bars.length);
    const y = (v: number) => ((top - v) / (top - bottom)) * 214;
    const points = bars.map((b) => ({
      x: 7 + ((b.t - first) / (last - first)) * 986,
      y: y(b.c),
      open: y(b.o),
      h: y(b.h),
      l: y(b.l),
      v: (b.v / peak) * 39,
      up: b.c >= b.o,
    }));
    const line = points.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join(' ');
    return { points, width, line, top, bottom, first, last };
  }, [bars, candle]);
  const { points, width, line, top, bottom, first, last } = geometry;
  const i = cursor === null ? bars.length - 1 : Math.min(bars.length - 1, cursor);
  const active = points[i],
    item = bars[i];
  return (
    <div className="desk-plot" data-long={long}>
      <div
        className="desk-canvas"
        role="slider"
        aria-label={base + ' price history, use arrow keys to explore'}
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={i + 1}
        aria-valuetext={stamp(item.t, span, true) + ' ' + formatPrice(item.c) + ' USDC'}
        tabIndex={0}
        onKeyDown={(e) => {
          if (['Home', 'End', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) {
            e.preventDefault();
            setCursor(
              e.key === 'Escape'
                ? null
                : e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? points.length - 1
                    : Math.max(0, Math.min(points.length - 1, i + (e.key === 'ArrowLeft' ? -1 : 1))),
            );
          }
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 1000;
          setCursor(
            points.reduce((best, p, index) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? index : best), 0),
          );
        }}
        onPointerLeave={() => setCursor(null)}
        onPointerCancel={() => setCursor(null)}
        onBlur={() => setCursor(null)}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="desk-grid"
            data-occluded={Math.abs(active.y - (214 * n) / 4) < 25}
            style={{ top: (((214 / 260) * n) / 4) * 100 + '%' }}
          >
            <span>{formatPrice(top - ((top - bottom) * n) / 4)}</span>
          </div>
        ))}
        <svg aria-hidden viewBox="0 0 1000 260" preserveAspectRatio="none">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#ff8025" stopOpacity=".40" />
              <stop offset=".7" stopColor="#ff6614" stopOpacity=".09" />
              <stop offset="1" stopColor="#ff7824" stopOpacity="0" />
            </linearGradient>
          </defs>
          {!candle && (
            <>
              <path className="desk-shade" d={line + ' L993 258 L7 258 Z'} fill={'url(#' + id + ')'} />
              <path
                className="desk-line"
                d={line}
                pathLength={1}
                fill="none"
                stroke="#ff8939"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
          {points.map((p, j) => (
            <g key={j} fill={p.up ? '#2bdaac' : '#fc6279'}>
              <rect x={p.x - width / 2} y={260 - p.v} width={width} height={p.v} opacity=".48" rx="1" />
              {candle && (
                <>
                  <rect x={p.x - 0.75} y={p.h} width={1.5} height={Math.max(1, p.l - p.h)} />
                  <rect
                    x={p.x - width / 2}
                    y={Math.min(p.y, p.open)}
                    width={width}
                    height={Math.max(1.2, Math.abs(p.y - p.open))}
                    rx=".65"
                  />
                </>
              )}
            </g>
          ))}
        </svg>
        <div className="desk-level" style={{ top: (active.y / 260) * 100 + '%' }}>
          <span>{formatPrice(item.c)}</span>
        </div>
        {(cursor !== null || !candle) && (
          <i
            className="desk-dot"
            data-hover={cursor !== null}
            style={{ left: active.x / 10 + '%', top: (active.y / 260) * 100 + '%' }}
          />
        )}
        {cursor !== null && (
          <>
            <div className="desk-guide" style={{ left: active.x / 10 + '%' }} />
            <div className="desk-tip" style={active.x > 500 ? { left: 5 } : { right: 4 }}>
              <b>{stamp(item.t, span, true)}</b>
              <div>
                Open <strong>{formatPrice(item.o)}</strong>
              </div>
              <div>
                High <strong>{formatPrice(item.h)}</strong>
              </div>
              <div>
                Low <strong>{formatPrice(item.l)}</strong>
              </div>
              <div>
                Close <strong>{formatPrice(item.c)}</strong>
              </div>
              <div>
                Volume <strong>{item.v.toLocaleString('en-US', { maximumSignificantDigits: 5 })}</strong>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="desk-time">
        {[0, 1, 2, 3, 4].map((n) => (
          <span key={n}>{stamp(first + ((last - first) * n) / 4, span)}</span>
        ))}
      </div>
    </div>
  );
}

export default function DeskChart(p: Props) {
  const [candle, setCandle] = useState(false);
  const [wide, setWide] = useState(false);
  const [retry, setRetry] = useState(0);
  const [data, setData] = useState<{ key: string; bars: Bar[] } | null>(null);
  const { net, name, span, load, quote } = p;
  const key = [net, name, span, retry].join('/');
  const bars = data?.key === key ? data.bars : null;
  useEffect(() => {
    if (!name) return;
    const range = WINDOWS[span];
    let dead = false,
      running = false,
      timer: ReturnType<typeof setTimeout>;
    async function update() {
      if (dead || running || document.hidden) return;
      running = true;
      let next: Bar[] = [];
      try {
        const raw = await load(net, name!, range.interval, range.bars + 1);
        const step = range.minutes * 60000,
          end = Math.floor(Date.now() / step) * step;
        next = cleanBars(raw).filter((b) => b.t >= end - range.bars * step && b.t <= end);
        if (
          !next.length ||
          next.length < range.bars ||
          next[next.length - 1].t < end - step ||
          next.some((b, i) => i > 0 && b.t - next[i - 1].t !== step)
        )
          next = [];
      } catch {
        /* Empty series shows a retry. */
      }
      running = false;
      if (!dead) {
        setData({ key, bars: next });
        timer = setTimeout(update, 30000);
      }
    }
    const resume = () => {
      clearTimeout(timer);
      if (!document.hidden) void update();
    };
    void update();
    document.addEventListener('visibilitychange', resume);
    return () => {
      dead = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [load, net, name, span, key]);
  useEffect(() => {
    if (!wide) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWide(false);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [wide]);
  const up = (quote?.changePct ?? 0) >= 0;
  const Direction = up ? ArrowUpRight : ArrowDownRight;
  const usable = !p.failed && name && bars && bars.length > 1;
  return (
    <section className="desk-chart" data-wide={wide} aria-label="Spot market chart">
      <div className="desk-market">
        <button className="desk-pair" onClick={p.onChoose} aria-label={'Choose chart market, ' + p.base}>
          <p.Token name={p.base} size={34} />
          <b>
            {p.base}
            <span> / USDC</span>
          </b>
          <ChevronDown size={17} />
        </button>
        <button
          className="desk-icon desk-fav"
          aria-label={'Save ' + p.base + ' market'}
          aria-pressed={p.saved}
          disabled={!name}
          onClick={p.toggleSave}
        >
          <Star size={17} fill={p.saved ? 'currentColor' : 'none'} />
        </button>
        <button className="desk-icon" aria-label="Set price alert" disabled={!name} onClick={p.onAlert}>
          <Bell size={17} />
        </button>
        <button className="desk-icon" aria-label="Share market" onClick={p.onShare}>
          <Share2 size={17} />
        </button>
        <button
          className="desk-icon"
          aria-label={wide ? 'Collapse chart' : 'Expand chart'}
          onClick={() => setWide(!wide)}
        >
          {wide ? <Shrink size={17} /> : <Expand size={17} />}
        </button>
      </div>
      <div className="desk-metrics">
        <div className="desk-price">
          <strong>{quote?.last ? '$' + formatPrice(quote.last) : '—'}</strong>
          {quote && quote.last > 0 && (
            <span className={up ? 'is-up' : 'is-down'}>
              <Direction size={15} />
              {Math.abs(quote.changePct).toFixed(2)}% <small>24h</small>
            </span>
          )}
        </div>
        <dl>
          {[
            ['24h high', formatPrice(quote?.high)],
            ['24h low', formatPrice(quote?.low)],
            [
              '24h volume',
              quote?.quoteVol
                ? '$' + quote.quoteVol.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })
                : '—',
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="desk-toolbar">
        {(Object.keys(WINDOWS) as WindowKey[]).map((k) => (
          <button key={k} aria-pressed={span === k} onClick={() => p.onRange(k)}>
            {k}
          </button>
        ))}
        <div>
          <button aria-label="Line chart" aria-pressed={!candle} onClick={() => setCandle(false)}>
            <ChartLine size={17} />
          </button>
          <button aria-label="Candlestick chart" aria-pressed={candle} onClick={() => setCandle(true)}>
            <ChartCandlestick size={17} />
          </button>
        </div>
      </div>
      {usable ? (
        <Plot key={key} bars={bars} span={span} candle={candle} base={p.base} />
      ) : (
        <div className="desk-empty" role="status">
          {p.failed || (!p.loading && (!name || bars)) ? (
            <>
              <span>Chart unavailable</span>
              <button
                onClick={() => {
                  setRetry((r) => r + 1);
                  if (p.failed || !name) p.onRetry();
                }}
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </>
          ) : (
            <span className="desk-loading">Loading {p.base} history…</span>
          )}
        </div>
      )}
    </section>
  );
}
