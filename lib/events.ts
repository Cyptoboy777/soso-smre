import { track } from '@vercel/analytics';

type EventName = 'Home preview' | 'Market selected' | 'Referral opened' | 'Spot fill' | 'Fee approved';

/** Count steps without including addresses, amounts, pairs or order identifiers. */
export function countEvent(name: EventName) {
  if (process.env.NEXT_PUBLIC_CONVERSION_EVENTS !== '1') return;
  try { track(name); } catch { /* Analytics must never interrupt a trade. */ }
}
