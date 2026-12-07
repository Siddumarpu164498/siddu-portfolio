'use client';

import { FormEvent, useState } from 'react';
import { Send } from 'lucide-react';
import { LINKS } from '@/lib/profile';

type Status = 'idle' | 'sending' | 'sent' | 'fallback';

// Sends through /api/contact; if delivery isn't possible it falls back to the visitor's own mail app.
export function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', subject: 'Opportunity / Project inquiry', message: '', website: '' });
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm(f => ({ ...f, [k]: e.target.value }));

  const mailto = () => {
    const body = `${form.message}\n\n— ${form.name} (${form.email})`;
    return `mailto:${LINKS.email}?subject=${encodeURIComponent(form.subject)}&body=${encodeURIComponent(body)}`;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (res.ok) {
        setStatus('sent');
        setForm(f => ({ ...f, message: '' }));
      } else if (res.status === 429) {
        setError('Too many messages from this device — please try again later.');
        setStatus('idle');
      } else if (res.status === 400) {
        setError('Please check your name, email and message, then try again.');
        setStatus('idle');
      } else {
        setStatus('fallback');
        window.location.href = mailto();
      }
    } catch {
      setStatus('fallback');
      window.location.href = mailto();
    }
  };

  const field = 'w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-sm text-fg placeholder:text-muted focus:border-accent/60 focus:outline-none';

  return (
    <form onSubmit={onSubmit} className="relative rounded-2xl border border-line bg-surface p-6 md:p-7">
      <h3 className="text-lg font-semibold text-fg">Send a message</h3>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-fg">
          Your name
          <input required value={form.name} onChange={set('name')} placeholder="e.g. Hiring Manager" className={`mt-1.5 ${field}`} />
        </label>
        <label className="text-sm font-medium text-fg">
          Your email
          <input type="email" required value={form.email} onChange={set('email')} placeholder="name@company.com" className={`mt-1.5 ${field}`} />
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium text-fg">
        Subject
        <input required value={form.subject} onChange={set('subject')} className={`mt-1.5 ${field}`} />
      </label>
      <label className="mt-4 block text-sm font-medium text-fg">
        Message
        <textarea required rows={5} value={form.message} onChange={set('message')} placeholder="Hi Siddardha, I came across your portfolio…" className={`mt-1.5 resize-none ${field}`} />
      </label>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} className="absolute left-[-9999px] h-0 w-0 opacity-0" name="website" />
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={status === 'sending'} className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-60">
          <Send size={15} /> {status === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        <p role="status" className={`text-xs ${error ? 'text-red-500' : status === 'sent' ? 'text-emerald-500' : 'text-muted'}`}>
          {error ||
            (status === 'sent' ? "Message sent — thank you! Siddardha will reply to your email soon." :
             status === 'fallback' ? <>Couldn&apos;t send directly, so your email app should open. Or write to <a className="underline" href={mailto()}>{LINKS.email}</a>.</> :
             'Delivered straight to Siddardha’s inbox.')}
        </p>
      </div>
    </form>
  );
}
