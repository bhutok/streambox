'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useProviderStore } from '@/lib/store/useProviderStore';
import { sandboxClient } from '@/lib/sandbox/workerClient';
import { PostItem } from '@/lib/providers/types';
import { AllowedProviderId } from '@/lib/providers/constants';

export default function SearchPage() {
  const { getEnabledProviders, activeProvider } = useProviderStore();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | AllowedProviderId>('all');
  const [results, setResults] = useState<{ provider: AllowedProviderId; name: string; items: PostItem[] }[]>([]);
  const [searching, setSearching] = useState(false);

  const enabledProviders = getEnabledProviders();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setResults([]);

    const targets =
      scope === 'all'
        ? enabledProviders
        : enabledProviders.filter((p) => p.value === scope);

    const responses = await Promise.all(
      targets.map(async (p) => {
        const items = await sandboxClient
          .call<PostItem[]>(p.value, 'posts', 'getSearchPosts', [query.trim(), 1, p.value])
          .catch(() => []);
        return { provider: p.value, name: p.display_name, items: items || [] };
      })
    );

    setResults(responses);
    setSearching(false);
  };

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari judul film atau serial..."
          className="min-w-[260px] flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as 'all' | AllowedProviderId)}
          className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          <option value="all">Semua 6 Provider Aktif</option>
          {enabledProviders.map((p) => (
            <option key={p.value} value={p.value}>
              Hanya {p.display_name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={searching}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {searching ? 'Mencari...' : 'Cari'}
        </button>
      </form>

      <div className="space-y-8">
        {results.map((group) => (
          <section key={group.provider} className="space-y-3">
            <h2 className="text-base font-semibold">
              {group.name} <span className="text-xs text-zinc-500">({group.items.length} hasil)</span>
            </h2>
            {group.items.length === 0 ? (
              <p className="text-xs text-zinc-500">Tidak ada hasil ditemukan.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
                {group.items.map((post, i) => (
                  <Link
                    key={i}
                    href={`/info/${group.provider}/${encodeURIComponent(post.link)}`}
                    className="overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="aspect-[2/3] bg-zinc-200 dark:bg-zinc-800">
                      <img src={post.image} alt={post.title} className="h-full w-full object-cover" />
                    </div>
                    <p className="line-clamp-2 p-2.5 text-xs font-medium">{post.title}</p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
