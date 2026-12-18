import { useId } from 'react';

// Local vector marks keep the most common selectors legible without a third-party request.
export const featuredTokens = new Set(['BTC', 'ETH', 'USDC', 'SOL', 'XRP', 'LINK']);

export function TokenMark({ name, size }: { name: string; size: number }) {
  const gradient = useId();
  const color: Record<string, string> = { BTC: '#f7931a', ETH: '#627eea', USDC: '#2775ca', SOL: '#090a0b', XRP: '#e8ebf0', LINK: '#2a5ada' };
  return (
    <svg role="img" aria-label={name} width={size} height={size} viewBox="0 0 40 40" className="shrink-0">
      <circle cx="20" cy="20" r="20" fill={color[name]} />
      {name === 'BTC' && <g fill="white" transform="rotate(14 20 20)">
        <path fillRule="evenodd" d="M11 10h11c9 0 9 8 4 9.5 6.5 1.4 5 10.5-3.5 10.5H11l.7-3H14V13h-3zm8 3v5.2c7.3.6 7.3-5.7 0-5.2zm0 8v5.7c9 .7 9-6.4 0-5.7z"/>
        <path d="M16 6h2.6v5H16zm5 0h2.6v5H21zm-5 23h2.6v5H16zm5 0h2.6v5H21z"/></g>}
      {name === 'ETH' && <g fill="#fff">
        <path d="M20 4 10.5 20 20 25z"/><path opacity=".62" d="M20 4 29.5 20 20 25z"/>
        <path opacity=".22" fill="#162965" d="M20 15.8 10.5 20 20 25 29.5 20z"/>
        <path d="M20 27.4 10.5 22 20 35.5z"/><path opacity=".62" d="M20 27.4 29.5 22 20 35.5z"/>
      </g>}
      {name === 'USDC' && <g stroke="white" strokeWidth="2.1" fill="none" strokeLinecap="round">
        <path d="M14.4 6.8a14.3 14.3 0 0 0 0 26.4m11.2 0a14.3 14.3 0 0 0 0-26.4M24.8 16.3c-1.1-5-10.1-4-9.4.9.6 4.1 9.4 1.5 9.4 6.3 0 4.5-9 5-9.9.1M20 10.5v2.4M20 27v2.5"/>
      </g>}
      {name === 'SOL' && <>
        <defs><linearGradient id={gradient} x1="0" y1="1" x2=".45" y2="0"><stop stopColor="#9845ff"/><stop offset=".52" stopColor="#47a4e8"/><stop offset="1" stopColor="#14f195"/></linearGradient></defs>
        <path fill={`url(#${gradient})`} d="M12 9h21l-5 5H7zm-5 8.5h21l5 5H12zM12 26h21l-5 5H7z"/>
      </>}
      {name === 'XRP' && <path fill="none" stroke="#15151a" strokeWidth="3" d="M7 10h2l7 6q4 3.5 8 0l7-6h2M7 30h2l7-6q4-3.5 8 0l7 6h2"/>}
      {name === 'LINK' && <path d="M20 8 31 14v12l-11 6-11-6V14z" stroke="white" fill="none" strokeWidth="4"/>}
    </svg>
  );
}
