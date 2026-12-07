'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Code2, GitFork, Search, Star } from 'lucide-react';
import { LINKS } from '@/lib/profile';

type Repo = {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  pushed_at: string;
};

type User = { avatar_url: string; bio: string | null; public_repos: number };

// The profile README repo and an empty scratch repo aren't useful to show.
const HIDDEN = new Set([LINKS.githubUser.toLowerCase(), 'git']);

export function GithubRepos() {
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [failed, setFailed] = useState(false);
  const [lang, setLang] = useState('All');
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);

  useEffect(() => {
    const api = `https://api.github.com/users/${LINKS.githubUser}`;
    Promise.all([fetch(api), fetch(`${api}/repos?per_page=100&sort=pushed`)])
      .then(async ([u, r]) => {
        if (!u.ok || !r.ok) throw new Error('GitHub API error');
        setUser(await u.json());
        const list: Repo[] = await r.json();
        setRepos(list.filter(x => !HIDDEN.has(x.name.toLowerCase())));
      })
      .catch(() => setFailed(true));
  }, []);

  const card = 'spot rounded-2xl border border-line bg-surface';

  const langs = useMemo(() => {
    const n: Record<string, number> = {};
    repos?.forEach(r => { if (r.language) n[r.language] = (n[r.language] ?? 0) + 1; });
    return Object.entries(n).sort((a, b) => b[1] - a[1]);
  }, [repos]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (repos ?? []).filter(r =>
      (lang === 'All' || r.language === lang) && `${r.name} ${r.description ?? ''}`.toLowerCase().includes(q));
  }, [repos, lang, query]);
  const visible = all || query || lang !== 'All' ? shown : shown.slice(0, 9);

  return (
    <div>
      <div className={`mx-auto mb-8 flex max-w-2xl flex-wrap items-center gap-4 ${card} px-5 py-4`}>
        {user ? (
          <Image src={user.avatar_url} alt="" width={48} height={48} className="h-12 w-12 rounded-full" unoptimized />
        ) : (
          <span className="h-12 w-12 rounded-full bg-surface-2" />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-fg">
            {LINKS.githubUser} <span className="text-xs font-normal text-accent">@{LINKS.githubUser}</span>
          </p>
          <p className="truncate text-sm text-muted">{user?.bio ?? 'Software Engineer · Data Science/ML · Full-stack · ServiceNow'}</p>
        </div>
        {user && <span className="rounded-md bg-surface-2 px-2.5 py-1 text-xs text-muted">{user.public_repos} public repos</span>}
        <a href={LINKS.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-fg hover:text-accent">
          Visit profile <ArrowUpRight size={15} />
        </a>
      </div>

      {repos && repos.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <div className="flex w-max gap-2">
              {[['All', repos.length] as [string, number], ...langs].map(([l, n]) => (
                <button key={l} onClick={() => setLang(l)} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors ${lang === l ? 'bg-accent font-semibold text-on-accent' : 'border border-line bg-surface text-muted hover:text-fg'}`}>
                  {l} <span className="ml-1 opacity-60">{n}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="relative block sm:w-60">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search repositories" className="w-full rounded-xl border border-line bg-surface py-2 pl-10 pr-3 text-sm text-fg placeholder:text-muted focus:border-accent/60 focus:outline-none" />
          </label>
        </div>
      )}

      {failed ? (
        <p className="text-center text-sm text-muted">
          Couldn&apos;t load repositories right now —{' '}
          <a href={LINKS.github} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">view them on GitHub</a>.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(repos ? visible : Array.from({ length: 6 }, () => null)).map((r, i) =>
            r ? (
              <a key={r.name} href={r.html_url} target="_blank" rel="noopener noreferrer" className={`group flex flex-col ${card} p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-2 font-semibold text-fg">
                    <Code2 size={16} className="shrink-0 text-accent" />
                    <span className="truncate">{r.name}</span>
                  </p>
                  <ArrowUpRight size={16} className="shrink-0 text-muted transition-colors group-hover:text-accent" />
                </div>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{r.description ?? 'No description provided.'}</p>
                <div className="mt-4 flex items-center gap-4 border-t border-line pt-3 text-xs text-muted">
                  {r.language && (
                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent" />{r.language}</span>
                  )}
                  <span className="flex items-center gap-1"><Star size={12} />{r.stargazers_count}</span>
                  <span className="flex items-center gap-1"><GitFork size={12} />{r.forks_count}</span>
                  {r.fork && <span className="ml-auto rounded bg-surface-2 px-1.5 py-0.5">fork</span>}
                </div>
              </a>
            ) : (
              <div key={i} className={`h-36 animate-pulse ${card}`} />
            ),
          )}
        </div>
      )}
      {repos && !failed && shown.length === 0 && <p className="text-center text-sm text-muted">No repositories match.</p>}
      {repos && !failed && !all && !query && lang === 'All' && shown.length > 9 && (
        <div className="mt-8 text-center">
          <button onClick={() => setAll(true)} className="rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-fg hover:border-accent/50">
            Show all {shown.length} repositories
          </button>
        </div>
      )}
    </div>
  );
}
