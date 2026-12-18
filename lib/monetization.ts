/** SoDEX expresses builder rates in tenths of one basis point. */
export function builderConfig(enabled?: string, rawId?: string, rawFee?: string) {
  const id = Number(rawId);
  const fee = rawFee == null ? 10 : Number(rawFee);
  if (enabled !== '1' || !Number.isSafeInteger(id) || id < 1 ||
      !Number.isInteger(fee) || fee < 1 || fee > 2000) {
    return { id: 0, fee: 0 };
  }
  return { id, fee };
}

export function approvedRate(configured: number, approved?: number) {
  return approved && Number.isSafeInteger(approved) && approved > 0
    ? Math.min(configured, approved) : 0;
}

export function referralUrl(value?: string): string {
  if (!value) return '';
  try {
    const url = new URL(value);
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !(host === 'sodex.com' || host.endsWith('.sodex.com'))) return '';
    return url.href;
  } catch { return ''; }
}

/** Perps allow at most 0.2% (200 units), even when Spot requests more. */
export function perpsRate(fee: number) {
  return Number.isSafeInteger(fee) && fee > 0 ? Math.min(fee, 200) : 0;
}
