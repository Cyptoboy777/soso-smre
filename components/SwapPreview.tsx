'use client';

import { ArrowDownUp, ArrowRight, ChevronDown, RefreshCw, Settings2, ShieldCheck } from 'lucide-react';
import { useState, type ComponentType, type Ref } from 'react';

type Props = {
  extraFee: boolean; from: string; to: string; amount: string; output: string;
  payValue: string; receiveValue: string; message: string; canRetry: boolean; refreshing: boolean;
  rate: string; costs: {label: string; value: string}[];
  Token: ComponentType<{name: string; size: number}>; inputRef: Ref<HTMLInputElement>;
  onAmount: (amount: string) => void; onPick: (side: 'from' | 'to') => void; onReverse: () => void;
  onRefresh: () => void; onSettings: () => void; onPreview: () => void;
};

export default function SwapPreview(p: Props) {
  const [open, setOpen] = useState(false);
  const select = (side: 'from' | 'to') => (
    <button className="quote-token" type="button" onClick={() => p.onPick(side)} aria-label={`Select ${side === 'from' ? 'pay' : 'receive'} token, ${p[side]}`}>
      <p.Token name={p[side]} size={26} /><span>{p[side]}</span><ChevronDown size={16}/>
    </button>
  );
  return (
    <form className="quick-swap" aria-label="Quick swap" onSubmit={e => {
      e.preventDefault();
      if (p.canRetry) p.onRefresh();
      else if (!p.message) p.onPreview();
    }}>
      <div className="quote-heading">
        <h2>Quick swap</h2>
        <button type="button" disabled={p.refreshing} onClick={p.onRefresh} aria-label="Refresh quote"><RefreshCw size={17} className={p.refreshing ? 'animate-spin' : ''}/></button>
        <button type="button" onClick={p.onSettings} aria-label="Swap settings"><Settings2 size={19} /></button>
      </div>
      <div className="quote-fields">
        <div className="quote-field">
          <label htmlFor="quick-pay">You pay</label>
          <div className="quote-controls">
            <input value={p.amount} id="quick-pay" ref={p.inputRef} autoComplete="off" inputMode="decimal" placeholder="0.00" data-long={p.amount.length > 9}
              onChange={e => { const value = e.target.value.replace(',', '.'); if (/^\d{0,12}(\.\d{0,12})?$/.test(value)) p.onAmount(value); }} />
            {select('from')}
          </div>
          <span>{p.payValue}</span>
        </div>
        <button className="quote-reverse" aria-label="Reverse tokens" type="button" onClick={p.onReverse}><ArrowDownUp size={18} strokeWidth={2.25} /></button>
        <div className="quote-field">
          <span>{p.extraFee ? 'Est. before app fee' : 'You receive (est.)'}</span>
          <div className="quote-controls">
            <output htmlFor="quick-pay" aria-label="Estimated output" aria-live="off" data-long={p.output.length > 9} title={p.output}>{p.output}</output>
            {select('to')}
          </div>
          <span>{p.receiveValue}</span>
        </div>
      </div>
      {p.message ? <div role="status" className="quote-note">{p.message}</div> : (
        <>
          <button type="button" className="quote-details" aria-expanded={open} onClick={() => setOpen(v => !v)}>
            <span>{p.rate}</span><span>Costs <ChevronDown size={15}/></span>
          </button>
          {open && <dl className="quote-costs">{p.costs.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
        </>
      )}
      <button className="quote-action" disabled={!!p.message && !p.canRetry}>
        {p.canRetry ? 'Retry quote' : 'Preview swap'} <ArrowRight size={19}/>
      </button>
      <div className="quote-caption"><ShieldCheck size={14} /> No wallet needed to preview</div>
    </form>
  );
}
