import { LINKS } from '@/lib/profile';

export const runtime = 'nodejs';

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string) {
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || e.reset < now) { hits.set(ip, { count: 1, reset: now + RATE_WINDOW_MS }); return false; }
  e.count += 1;
  return e.count > RATE_LIMIT;
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Delivers contact messages to Siddardha's inbox.
 * - With RESEND_API_KEY (+ optional CONTACT_FROM) it sends through Resend.
 * - Otherwise it relays through FormSubmit.co, which needs no key but must be activated once
 *   (the first message triggers a confirmation email to the owner).
 * Failures return 502 so the page can fall back to the visitor's own mail app.
 */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(ip)) return Response.json({ error: 'rate_limited' }, { status: 429 });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }

  if (clean(body.website, 100)) return Response.json({ ok: true }); // honeypot: bots fill hidden fields

  const name = clean(body.name, 100);
  const email = clean(body.email, 200);
  const subject = clean(body.subject, 150) || 'Portfolio inquiry';
  const message = clean(body.message, 4000);
  if (!name || !EMAIL.test(email) || message.length < 5) return Response.json({ error: 'invalid' }, { status: 400 });

  try {
    const key = process.env.RESEND_API_KEY;
    const res = key
      ? await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
            to: [LINKS.email],
            reply_to: email,
            subject: `[Portfolio] ${subject}`,
            text: `From: ${name} <${email}>\n\n${message}`,
          }),
          signal: AbortSignal.timeout(15000),
        })
      : await fetch(`https://formsubmit.co/ajax/${LINKS.email}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name, email, _replyto: email, _subject: `[Portfolio] ${subject}`, message, _captcha: 'false', _template: 'table' }),
          signal: AbortSignal.timeout(15000),
        });
    if (!res.ok) throw new Error(`mail provider ${res.status}`);
    if (!key) {
      const data = await res.json().catch(() => ({}));
      if (data?.success === 'false' || data?.success === false) throw new Error(`formsubmit: ${data?.message}`);
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error('Contact delivery failed:', err);
    return Response.json({ error: 'delivery_failed' }, { status: 502 });
  }
}
