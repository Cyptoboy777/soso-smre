'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { X, ArrowRight, Download, Gem, RefreshCw, LockKeyhole, ExternalLink } from 'lucide-react';
import { studyCsv, type Study, type Instrument, type Network, WINDOWS, type WindowKey } from '@/lib/desk';
import { countEvent } from '@/lib/events';
import MarketFlow from './motion/MarketFlow';

const colors = ['#ff913e', '#6eadff', '#32d3a2', '#c391fe', '#ff7086'];
const pct = (v: number) => (v > 0 ? '+' : '') + v.toFixed(2) + '%';
type Mode = {
  mode: 'basic' | 'preview' | 'active';
  expires?: number;
  offer?: { checkout: string; plan: string; support: string };
};
type Props = {
  net: Network;
  pairs: Instrument[];
  onPick: (base: string) => void;
  Token: ComponentType<{ name: string; size: number }>;
  failed: boolean;
  reload: () => void;
};

function Comparison({
  result,
  names,
  Token,
  onPick,
  net,
  range,
}: Props & { result: Study; names: string[]; range: WindowKey }) {
  const [index, setIndex] = useState<number | null>(null);
  const { times, assets, correlations } = result;
  const at = index ?? times.length - 1;
  const all = assets.flatMap((s) => s.values);
  const min = Math.min(0, ...all),
    max = Math.max(0, ...all);
  const y = (v: number) => (max === min ? 105 : 12 + (186 * (max - v)) / (max - min));
  const x = (i: number) => (1000 * i) / (times.length - 1);
  const download = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([studyCsv(result)], { type: 'text/csv;charset=utf-8' }));
    link.download = 'soswap-' + net + '-' + range + '-' + times.at(-1) + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    if (net === 'mainnet') countEvent('Study exported');
  };
  return (
    <>
      <div className="lab-panel lab-performance">
        <div className="lab-row">
          <h2>Relative performance</h2>
          <button className="desk-soft" onClick={download}>
            <Download size={15} />
            Export CSV
          </button>
        </div>
        <p>
          {times.length - 1} closed {WINDOWS[range].interval} intervals · {net} ·{' '}
          {new Date(times[at]).toLocaleString()}
        </p>
        <ul>
          {assets.map((a, i) => (
            <li key={a.symbol} style={{ color: colors[i] }}>
              {names[i]} <b>{pct(a.values[at])}</b>
            </li>
          ))}
        </ul>
        <div
          className="study-graph"
          role="slider"
          aria-label="Relative return history"
          aria-valuemin={0}
          aria-valuemax={times.length - 1}
          aria-valuenow={at}
          aria-valuetext={assets.map((a, i) => names[i] + ' ' + pct(a.values[at])).join(', ')}
          tabIndex={0}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
              e.preventDefault();
              setIndex(Math.max(0, Math.min(times.length - 1, at + (e.key === 'ArrowLeft' ? -1 : 1))));
            }
          }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setIndex(
              Math.max(
                0,
                Math.min(times.length - 1, Math.round(((e.clientX - r.left) / r.width) * (times.length - 1))),
              ),
            );
          }}
          onBlur={() => setIndex(null)}
          onPointerLeave={() => setIndex(null)}
        >
          <svg viewBox="0 0 1000 210" preserveAspectRatio="none" aria-hidden>
            <path d={'M0 ' + y(0) + ' H1000'} stroke="#ffffff44" strokeDasharray="6 4" />
            {assets.map((a, i) => (
              <polyline
                key={a.symbol}
                points={a.values.map((v, j) => x(j) + ',' + y(v)).join(' ')}
                stroke={colors[i]}
                strokeWidth="2"
                fill="none"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d={'M' + x(at) + ' 0 v210'} stroke="#fff8" strokeDasharray="3 3" />
          </svg>
          {assets.map((a, i) => (
            <i
              key={a.symbol}
              style={{ background: colors[i], top: (y(a.values[at]) / 210) * 100 + '%', left: x(at) / 10 + '%' }}
            />
          ))}
        </div>
        <div className="lab-row">
          <p>{new Date(times[0]).toLocaleString()}</p>
          <p>{new Date(times.at(-1)!).toLocaleString()}</p>
        </div>
      </div>
      <div className="lab-grid">
        <div className="lab-panel">
          <h2>Risk breakdown</h2>
          <div className="lab-table">
            <table>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Return</th>
                  <th>Drawdown</th>
                  <th>Volatility</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a, i) => (
                  <tr key={a.symbol}>
                    <td>
                      <button onClick={() => onPick(names[i])} aria-label={'View ' + names[i] + ' on trading desk'}>
                        <Token name={names[i]} size={19} />
                        {names[i]}
                      </button>
                    </td>
                    <td className={a.change >= 0 ? 'is-up' : 'is-down'}>{pct(a.change)}</td>
                    <td>{pct(a.drawdown)}</td>
                    <td>{a.volatility.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Drawdown is the largest decline from a prior peak. Volatility is the sample standard deviation of{' '}
            {WINDOWS[range].interval} returns. Select a token to open its chart.
          </p>
        </div>
        <div className="lab-panel">
          <h2>Correlation</h2>
          <div className="lab-table">
            <table className="lab-heat">
              <thead>
                <tr>
                  <th>Pair</th>
                  {names.map((n) => (
                    <th key={n}>{n}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlations.map((row, i) => (
                  <tr key={i}>
                    <th>{names[i]}</th>
                    {row.map((v, j) => (
                      <td
                        key={j}
                        style={{
                          background:
                            v == null
                              ? 'transparent'
                              : 'rgba(' +
                                (v < 0 ? '244,88,110' : '43,204,162') +
                                ',' +
                                (0.06 + Math.abs(v) * 0.32) +
                                ')',
                        }}
                      >
                        {v?.toFixed(2) ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Pearson correlation of interval returns. +1 means they moved together, −1 means opposite movements. A
            dash means the series was flat.
          </p>
        </div>
      </div>
      <p>
        Based on completed SoDEX spot candles in USDC. Dates show interval starts in your local time. Excludes
        trading costs. Historical data only.
      </p>
    </>
  );
}

export default function ProLab(props: Props) {
  const { net, pairs, failed, reload } = props;
  const [access, setAccess] = useState<Mode>();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState<WindowKey>('1W');
  const [chosen, setChosen] = useState<string[]>(['BTC', 'ETH', 'SOL']);
  const [error, setError] = useState('');
  const [report, setReport] = useState<Study>();
  const [run, setRun] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const names = chosen.filter((n) => pairs.some((p) => p.base === n));
  const symbols = names.map((n) => pairs.find((p) => p.base === n)!.name).join(',');
  const allowed = access && access.mode !== 'basic';
  useEffect(() => {
    if (net === 'mainnet') countEvent('Pro opened');
  }, [net]);
  useEffect(() => {
    let done = false;
    fetch('/api/pro', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const body: Mode = await r.json();
        if (!done) setAccess(body);
      })
      .catch(() => {
        if (!done) setMessage('Access check failed. Try again.');
      });
    return () => {
      done = true;
    };
  }, [attempt]);
  useEffect(() => {
    if (!access?.expires) return;
    const timer = setInterval(() => {
      if (Date.now() >= access.expires!) {
        setReport(undefined);
        setAccess({ ...access, mode: 'basic', expires: undefined });
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [access]);
  const session = async (method: 'POST' | 'DELETE') => {
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/pro', {
        method,
        headers: { 'Content-Type': 'text/plain' },
        body: method === 'POST' ? code.trim() : undefined,
      });
      const result = await r.json();
      if (!r.ok) {
        setMessage(result.error);
        return;
      }
      setCode('');
      setReport(undefined);
      setAccess(undefined);
      setAttempt((n) => n + 1);
      if (net === 'mainnet' && method === 'POST') countEvent('Pro activated');
    } catch {
      setMessage('Could not change access. Please retry.');
    } finally {
      setBusy(false);
    }
  };
  const requestKey = new URLSearchParams({ symbols, net, range }).toString();
  const [loadedKey, setLoadedKey] = useState('');
  useEffect(() => {
    setError('');
    setPending(false);
    setReport(undefined);
    if (!allowed || symbols.split(',').length < 2) return;
    const ctl = new AbortController();
    setPending(true);
    const timer = setTimeout(async () => {
      try {
        const r = await fetch('/api/pro?' + requestKey, { signal: ctl.signal, cache: 'no-store' });
        const result = await r.json();
        if (ctl.signal.aborted) return;
        if (!r.ok) {
          if (r.status === 403) {
            setAccess(undefined);
            setAttempt((n) => n + 1);
          }
          setError(result.error || 'Study unavailable. Please retry.');
          return;
        }
        setLoadedKey(requestKey);
        setReport(result);
      } catch {
        if (!ctl.signal.aborted) setError('Could not load history. Please retry.');
      } finally {
        if (!ctl.signal.aborted) setPending(false);
      }
    }, 320);
    return () => {
      ctl.abort();
      clearTimeout(timer);
    };
  }, [requestKey, run, allowed, symbols]);
  return (
    <section className="pro-lab">
      <div className="lab-hero">
        <MarketFlow />
        <h1>
          <Gem size={27} /> Pro Lab
        </h1>
        <p>Compare up to five markets across the same time period.</p>
        {access?.mode === 'preview' && <b>Free preview · No payment required</b>}
        {access?.mode === 'active' && <b>Active through {new Date(access.expires!).toLocaleString()}</b>}
      </div>
      {!access && (
        <div role="status">
          {message || 'Checking access…'}{' '}
          {message && (
            <button
              className="desk-soft"
              onClick={() => {
                setAttempt((n) => n + 1);
                setMessage('');
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}
      {access?.mode === 'basic' && (
        <div className="lab-grid">
          <div className="lab-panel">
            <h2>Research pass</h2>
            <p>
              Compare relative returns, drawdown, volatility and correlations. Export matched data to CSV. Trading
              and wallet controls remain free.
            </p>
            {access.offer ? (
              <>
                <h3>{access.offer.plan}</h3>
                <p>
                  The seller sends a pass manually after payment. Save your code to restore access on another
                  device. No wallet connection required.
                </p>
                <a
                  className="desk-cta"
                  href={access.offer.checkout}
                  onClick={() => countEvent('Pro checkout')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Checkout at {new URL(access.offer.checkout).hostname} <ExternalLink size={15} />
                </a>
                <a className="desk-soft" href={access.offer.support} target="_blank" rel="noopener noreferrer">
                  Contact seller
                </a>
              </>
            ) : (
              <p>New passes are currently unavailable.</p>
            )}
          </div>
          <form
            className="lab-panel"
            onSubmit={(e) => {
              e.preventDefault();
              void session('POST');
            }}
          >
            <h2>Activate a pass</h2>
            <p>Enter your SoSwapDEX Pro code. Never enter a wallet key or recovery phrase.</p>
            <input
              type="password"
              autoComplete="off"
              aria-label="Pro access code"
              value={code}
              maxLength={120}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ss1.…"
            />
            <button
              className="desk-cta"
              disabled={busy || !/^ss1\.[a-f0-9]{24}\.\d{13}\.[\w-]{43}$/.test(code.trim())}
            >
              <LockKeyhole size={16} /> Activate Pro
            </button>
          </form>
        </div>
      )}
      {message && access && <p role="status">{message}</p>}
      {allowed && (
        <>
          <div className="lab-panel lab-setup">
            <div className="lab-row">
              <h2>Compare markets</h2>
              <button className="desk-soft" disabled={pending} onClick={() => setRun((n) => n + 1)}>
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>
            <div className="lab-row">
              <div className="lab-assets">
                {names.map((n, i) => (
                  <button
                    key={n}
                    aria-label={'Remove ' + n}
                    style={{ color: colors[i] }}
                    onClick={() => setChosen(names.filter((k) => k !== n))}
                  >
                    {n}
                    <X size={13} />
                  </button>
                ))}
                {names.length < 5 && (
                  <select aria-label="Add market" value="" onChange={(e) => setChosen([...names, e.target.value])}>
                    <option value="" disabled>
                      + Add asset
                    </option>
                    {pairs
                      .filter((p) => !names.includes(p.base))
                      .map((p) => (
                        <option value={p.base} key={p.name}>
                          {p.base}
                        </option>
                      ))}
                  </select>
                )}
              </div>
              <div className="desk-toolbar">
                {(Object.keys(WINDOWS) as WindowKey[]).map((k) => (
                  <button key={k} aria-pressed={range === k} onClick={() => setRange(k)}>
                    {k}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {failed && (
            <div role="status">
              Markets unavailable. <button onClick={reload}>Retry</button>
            </div>
          )}
          {!failed && names.length < 2 && (
            <p>{pairs.length ? 'Select at least two assets.' : 'Loading markets…'}</p>
          )}
          {pending && (
            <div className="lab-panel desk-loading" role="status">
              Aligning market history…
            </div>
          )}
          {error && (
            <div role="status">
              {error}{' '}
              <button className="desk-soft" onClick={() => setRun((n) => n + 1)}>
                Retry
              </button>
            </div>
          )}
          {report && requestKey === loadedKey && (
            <Comparison {...props} result={report} names={names} range={range} />
          )}
          {access?.mode === 'active' && (
            <button className="desk-soft" disabled={busy} onClick={() => session('DELETE')}>
              Remove pass from this browser <ArrowRight size={15} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
