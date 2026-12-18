import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

function sign(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function issuePass(secret: string, days: number, now = Date.now()) {
  if (secret.length < 32 || !Number.isInteger(days) || days < 1 || days > 366)
    throw new Error('Use a strong secret of at least 32 characters and 1–366 days.');
  const id = randomBytes(12).toString('hex');
  const payload = ['ss1', id, now + days * 86400000].join('.');
  return { id, pass: payload + '.' + sign(payload, secret) };
}

export function verifyPass(pass: string, secret: string, revoked = '', now = Date.now()) {
  if (secret.length < 32 || !/^ss1\.[a-f0-9]{24}\.\d{13}\.[\w-]{43}$/.test(pass)) return null;
  const [, id, expiry, sig] = pass.split('.');
  if (
    Number(expiry) <= now ||
    revoked
      .split(',')
      .map((v) => v.trim())
      .includes(id)
  )
    return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(sign(pass.slice(0, -44), secret)))) return null;
  return { expires: Number(expiry) };
}
