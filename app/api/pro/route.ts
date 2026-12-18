import { NextRequest, NextResponse } from 'next/server';
import { verifyPass } from '@/lib/pro-pass';
import { rateLimit, sameOrigin } from '@/lib/rate-limit';
import { study, WINDOWS, externalLink, type WindowKey } from '@/lib/desk';

const COOKIE = 'ss_research';
const secret = () => process.env.PRO_PASS_SECRET || '';
const check = (pass: string) => verifyPass(pass, secret(), process.env.PRO_REVOKED_IDS);
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
const fail = (error: string, status: number) => json({ error }, status);
const access = (req: NextRequest) => check(req.cookies.get(COOKIE)?.value || '');
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/pro',
};

export async function POST(req: NextRequest) {
  if (!sameOrigin(req) || !req.headers.get('origin') || req.headers.get('content-type') !== 'text/plain')
    return fail('Invalid request.', 403);
  if (await rateLimit(req, 'pro-pass', 8)) return fail('Too many attempts. Try again in a minute.', 429);
  const length = Number(req.headers.get('content-length') ?? -1);
  if (!Number.isInteger(length) || length < 1 || length > 180) return fail('Invalid pass length.', 400);
  const code = (await req.text()).trim();
  const valid = check(code);
  if (!valid) return fail('Pass is invalid, expired or revoked.', 403);
  const res = json(valid);
  res.cookies.set(COOKIE, code, { ...cookieOptions, expires: new Date(valid.expires) });
  return res;
}

export function DELETE(req: NextRequest) {
  if (!sameOrigin(req) || !req.headers.get('origin')) return fail('Invalid request.', 403);
  const res = json({ ok: true });
  res.cookies.set(COOKIE, '', { ...cookieOptions, maxAge: 0 });
  return res;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const valid = access(req);
  const configured = secret().length >= 32;
  if (!q.has('symbols')) {
    const checkout = externalLink(process.env.PRO_CHECKOUT_URL);
    const plan = process.env.PRO_OFFER?.trim().slice(0, 80);
    const support = externalLink(process.env.PRO_SUPPORT_URL);
    return json({
      mode: !configured ? 'preview' : valid ? 'active' : 'basic',
      expires: valid?.expires,
      offer: configured && checkout && plan && support ? { checkout, plan, support } : null,
    });
  }
  if (configured && !valid) return fail('Activate your Pro pass to run this study.', 403);
  const symbols = q.get('symbols')!.split(',');
  const key = q.get('range') as WindowKey;
  const net = q.get('net');
  if (
    !['mainnet', 'testnet'].includes(net ?? '') ||
    !Object.prototype.hasOwnProperty.call(WINDOWS, key) ||
    symbols.length < 2 ||
    symbols.length > 5 ||
    new Set(symbols).size !== symbols.length ||
    symbols.some((s) => !/^\w[\w-]{0,39}$/.test(s))
  )
    return fail('Choose two to five different markets.', 400);
  if (await rateLimit(req, 'pro-study', 12)) return fail('Please wait a minute before running another study.', 429);
  const { minutes, interval, bars } = WINDOWS[key];
  const step = minutes * 60000;
  const end = Math.floor(Date.now() / step) * step - step;
  try {
    const data = await Promise.all(
      symbols.map(async (symbol) => {
        const res = await fetch(
          'https://' +
            net +
            '-gw.sodex.dev/api/v1/spot/markets/' +
            symbol +
            '/klines?interval=' +
            interval +
            '&limit=' +
            (bars + 3),
          { signal: AbortSignal.timeout(9000), next: { revalidate: 20 } },
        );
        if (!res.ok) throw new Error();
        const raw = await res.json();
        if (raw.code !== 0 || !Array.isArray(raw.data)) throw new Error();
        const closes = raw.data
          .map((p: { t: number; c: string }) => ({ t: Number(p.t), c: Number(p.c) }))
          .filter((p: { t: number }) => p.t <= end);
        return { symbol, closes };
      }),
    );
    const result = study(data, step, bars + 1);
    if (!result || result.times.at(-1) !== end)
      return fail('Incomplete history. Pick another market or a shorter range, then retry.', 422);
    return json(result);
  } catch {
    return fail('Market history unavailable. Please retry.', 502);
  }
}
