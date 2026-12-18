'use client';

import { Activity, ArrowRight, ArrowDownRight, ArrowUpRight, Star } from 'lucide-react';
import { useEffect, useId, useState, type ComponentType } from 'react';

type Network = 'mainnet' | 'testnet';
type Row = { name: string; base: string; price: string; change: number | undefined; saved: boolean };
type Prices = (
  network: Network,
  name: string,
  interval: string,
  limit: number,
) => Promise<{ t: number; c: number }[]>;

function Sparkline({ net, name, fetchPrices }: { net: Network; name: string; fetchPrices: Prices }) {
  const [points, setPoints] = useState<string>('');
  const id = useId();
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      if (stopped) return;
      if (!document.hidden) {
        try {
          const candles = await fetchPrices(net, name, '15m', 96);
          if (stopped) return;
          const recent = candles.filter((v) => v.c > 0 && v.t > Date.now() - 86400000);
          const min = Math.min(...recent.map((v) => v.c));
          const max = Math.max(...recent.map((v) => v.c));
          const span = recent.length > 1 ? recent[recent.length - 1].t - recent[0].t : 0;
          setPoints(
            span > 0
              ? recent
                  .map((v) => {
                    const x = ((v.t - recent[0].t) / span) * 130;
                    const y = max > min ? 44 - ((v.c - min) / (max - min)) * 40 : 24;
                    return x.toFixed(1) + ',' + y.toFixed(1);
                  })
                  .join(' ')
              : '',
          );
        } catch {
          if (!stopped) setPoints('');
        }
      }
      if (!stopped) timer = setTimeout(refresh, 60000);
    }
    void refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [net, name, fetchPrices]);
  if (!points) return null;
  return (
    <svg viewBox="0 0 130 52" className="pulse-chart" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon fill={`url(#${id})`} points={`0,52 ${points} 130,52`} />
      <polyline
        points={points}
        pathLength="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

type Props = {
  group: string;
  onGroup: (g: string) => void;
  rows: Row[];
  net: Network;
  failed: boolean;
  loading: boolean;
  fetchPrices: Prices;
  Token: ComponentType<{ name: string; size: number }>;
  onSelect: (base: string) => void;
  onSave: (name: string) => void;
  onMore: () => void;
  onRetry: () => void;
};

export default function MarketPulse({
  group,
  onGroup,
  rows,
  net,
  failed,
  loading,
  Token,
  fetchPrices,
  onSelect,
  onSave,
  onMore,
  onRetry,
}: Props) {
  return (
    <section className="pulse-section" aria-labelledby="pulse-title">
      <div className="pulse-head">
        <h2 id="pulse-title">
          <Activity size={23} aria-hidden />
          Market pulse
        </h2>
        <span className="pulse-duration">24h</span>
        <div className="desk-filter">
          {['Featured', 'Gainers', 'Volume', 'Saved'].map((g) => (
            <button key={g} onClick={() => onGroup(g)} aria-pressed={group === g}>
              {g}
            </button>
          ))}
        </div>
        <button className="intro-markets" onClick={onMore}>
          All markets <ArrowRight size={16} />
        </button>
      </div>
      {!loading && !failed && group === 'Saved' && !rows.length ? (
        <div className="pulse-error">
          Star a market to save it on this device. <button onClick={() => onGroup('Featured')}>See featured</button>
        </div>
      ) : failed || (!loading && !rows.length) ? (
        <div className="pulse-error">
          Prices are unavailable. <button onClick={onRetry}>Retry</button>
        </div>
      ) : (
        <div className="pulse-grid">
          {!rows.length && [1, 2, 3, 4].map((i) => <div key={i} className="ss-skel pulse-tile" />)}
          {rows.map((row) => {
            const falling = (row.change ?? 0) < 0;
            return (
              <article key={net + row.name} className="pulse-tile">
                <button
                  type="button"
                  className="pulse-select"
                  onClick={() => onSelect(row.base)}
                  aria-label={`Preview ${row.base} swap, ${row.price}`}
                >
                  <span className="pulse-asset">
                    <Token name={row.base} size={30} />
                    <b>{row.base}</b>
                    <span>/ USDC</span>
                  </span>
                  <span className="pulse-price" data-long={row.price.length > 10}>
                    {row.price}
                  </span>
                  {row.change != null && (
                    <span className={falling ? 'pulse-loss' : 'pulse-gain'}>
                      {falling ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
                      {row.change > 0 ? '+' : ''}
                      {row.change.toFixed(2)}%
                      <Sparkline net={net} name={row.name} fetchPrices={fetchPrices} />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="pulse-star"
                  aria-label={`Watch ${row.base}`}
                  aria-pressed={row.saved}
                  onClick={() => onSave(row.name)}
                >
                  <Star size={16} fill={row.saved ? 'currentColor' : 'none'} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
