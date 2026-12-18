import { track } from '@vercel/analytics';

type EventName =
  | 'Home preview'
  | 'Market selected'
  | 'Referral opened'
  | 'Spot fill'
  | 'Fee approved'
  | 'Market shared'
  | 'Campaign visit'
  | 'Sponsor desk click'
  | 'Sponsor markets click'
  | 'Sponsor desk view'
  | 'Sponsor markets view'
  | 'Pro opened'
  | 'Pro checkout'
  | 'Pro activated'
  | 'Study exported';

/** Attribute within this page session. Only labels the operator explicitly allows can be sent. */
export function countEvent(name: EventName) {
  if (process.env.NEXT_PUBLIC_CONVERSION_EVENTS !== '1' || typeof window === 'undefined') return;
  try {
    const label = new URLSearchParams(window.location.search).get('ref')?.toLowerCase();
    const allowed = (process.env.NEXT_PUBLIC_CAMPAIGNS || 'desk').split(',').map((v) => v.trim().toLowerCase());
    const campaign = label && /^[a-z0-9_-]{2,24}$/.test(label) && allowed.includes(label) ? label : undefined;
    track(name, campaign ? { campaign } : undefined);
  } catch {
    /* Analytics must never interrupt a trade. */
  }
}
