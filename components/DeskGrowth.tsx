'use client';

import { Check, Copy, ExternalLink, Share2, Megaphone } from 'lucide-react';
import { useState, useRef, useEffect, type ReactNode } from 'react';
import { externalLink, marketLink, type WindowKey } from '@/lib/desk';
import { countEvent } from '@/lib/events';

const slots = {
  desk: {
    title: process.env.NEXT_PUBLIC_DESK_SPONSOR,
    url: externalLink(process.env.NEXT_PUBLIC_DESK_SPONSOR_URL),
  },
  markets: {
    title: process.env.NEXT_PUBLIC_MARKETS_SPONSOR,
    url: externalLink(process.env.NEXT_PUBLIC_MARKETS_SPONSOR_URL),
  },
};

export function Sponsor({ placement }: { placement: keyof typeof slots }) {
  const { title, url } = slots[placement];
  const contact = externalLink(process.env.NEXT_PUBLIC_SPONSOR_CONTACT);
  const ad = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (
      !ad.current ||
      typeof IntersectionObserver === 'undefined' ||
      process.env.NEXT_PUBLIC_CONVERSION_EVENTS !== '1'
    )
      return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio < 0.5) return;
        timer = setTimeout(() => {
          if (document.hidden) return;
          countEvent(placement === 'desk' ? 'Sponsor desk view' : 'Sponsor markets view');
          observer.disconnect();
        }, 1000);
      },
      { threshold: 0.5 },
    );
    observer.observe(ad.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [placement]);
  if (!title?.trim() || !url)
    return contact ? (
      <a href={contact} className="desk-partner" rel="noopener noreferrer" target="_blank">
        <Megaphone size={15} /> Advertise on SoSwapDEX <ExternalLink size={15} />
      </a>
    ) : null;
  return (
    <a
      ref={ad}
      href={url}
      rel="noopener noreferrer sponsored"
      target="_blank"
      className="desk-partner"
      onClick={() => countEvent(placement === 'desk' ? 'Sponsor desk click' : 'Sponsor markets click')}
    >
      <small>Sponsored</small>
      <b>{title.slice(0, 84)}</b>
      <span>{new URL(url).hostname}</span>
      <ExternalLink size={15} />
    </a>
  );
}

export function ShareMarket({
  base,
  span,
  children,
  mainnet,
}: {
  base: string;
  span: WindowKey;
  children: ReactNode;
  mainnet: boolean;
}) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('');
  const url = marketLink(window.location.origin, base, span, code || 'desk');
  const valid = code.length !== 1;
  const share = async (native: boolean) => {
    try {
      if (native) await navigator.share({ title: 'SoSwapDEX', text: base + '/USDC on SoSwapDEX', url });
      else await navigator.clipboard.writeText(url);
      if (mainnet) countEvent('Market shared');
      setStatus(native ? 'Shared' : 'Copied');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setStatus('Select the link above to copy it manually.');
    }
  };
  return (
    <div className="desk-share">
      <h4>
        {base} / USDC · {span}
      </h4>
      <p>
        Invite someone to this chart. The link only includes the market, time range and public campaign tag. It
        never submits an order or changes networks.
      </p>
      <label>
        Campaign tag{' '}
        <input
          value={code}
          pattern="[a-z0-9_-]{2,24}"
          placeholder="desk"
          maxLength={24}
          onChange={(e) => {
            setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''));
            setStatus('');
          }}
        />
      </label>
      <p>
        {valid
          ? 'Optional. Use a public label such as newsletter. Don’t include personal details.'
          : 'Use at least two characters.'}
      </p>
      <input aria-label="Market link" value={valid ? url : ''} readOnly onFocus={(e) => e.currentTarget.select()} />
      <div className="desk-share-actions">
        <button disabled={!valid} className="desk-cta" onClick={() => share(false)}>
          {status === 'Copied' ? <Check size={16} /> : <Copy size={16} />}
          {status === 'Copied' ? 'Copied' : 'Copy link'}
        </button>
        {typeof navigator.share === 'function' && (
          <button className="desk-soft" disabled={!valid} onClick={() => share(true)}>
            <Share2 size={16} />
            Share
          </button>
        )}
      </div>
      <span role="status">{status !== 'Copied' ? status : ''}</span>
      {children}
    </div>
  );
}
