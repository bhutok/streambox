'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useProviderStore } from '@/lib/store/useProviderStore';
import { useWatchStore } from '@/lib/store/useWatchStore';
import { sandboxClient } from '@/lib/sandbox/workerClient';
import { CatalogItem, PostItem } from '@/lib/providers/types';

export default function HomePage() {
  const { activeProvider, manifest } = useProviderStore();
  const { continueWatching, removeProgress } = useWatchStore();
  const [rows, setRows] = useState<{ title: string; items: PostItem[] }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchHome() {
      setLoading(true);
      setError(null);
      try {
        const catRes = await sandboxClient.call<{ catalog: CatalogItem[] } | CatalogItem[]>(
          activeProvider,
          'catalog',
          'getCatalog'
        );
        const catalogs = (Array.isArray(catRes) ? catRes : catRes?.catalog || []).slice(0, 4);

        const loadedRows = await Promise.all(
          catalogs.map(async (cat) => {
            const posts = await sandboxClient
              .call<PostItem[]>(activeProvider, 'posts', 'getPosts', [
                cat.filter,
                1,
                activeProvider,
              ])
              .catch(() => []);
            return { title: cat.title, items: posts || [] };
          })
        );

        if (!cancelled) setRows(loadedRows);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat beranda');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchHome();
    return () => {
      cancelled = true;
    };
  }, [activeProvider]);

  const heroItem = rows[0]?.items?.[0];

  return (
    <main className="pb-16">
      {heroItem && (
        <section className="relative h-[48vh] w-full overflow-hidden bg-zinc-900">
          <img
            src={heroItem.image}
            alt={heroItem.title}
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/60 to-transparent" />
          <div className="absolute bottom-8 left-6 right-6 mx-auto max-w-7xl space-y-3 text-white">
            <span className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold uppercase">
              Unggulan • {manifest.find((m) => m.value === activeProvider)?.display_name || activeProvider}
            </span>
            <h1 className="max-w-2xl text-3xl font-bold md:text-5xl">{heroItem.title}</h1>
            <div className="pt-2">
              <Link
                href={`/info/${activeProvider}/${encodeURIComponent(heroItem.link)}`}
                className="inline-flex items-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                Tonton Sekarang
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl space-y-10 px-6 pt-8">
        {continueWatching.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Lanjutkan Menonton</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {continueWatching.map((item) => {
                const pct = Math.min(100, Math.round((item.currentTime / item.duration) * 100));
                return (
                  <div
                    key={item.id}
                    className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <Link
                      href={`/watch/${item.provider}?link=${encodeURIComponent(
                        item.streamLink
                      )}&type=${item.type}&title=${encodeURIComponent(item.title)}&poster=${encodeURIComponent(item.poster)}`}
                    >
                      <div className="relative aspect-[2/3]">
                        <img src={item.poster} alt={item.title} className="h-full w-full object-cover" />
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-700">
                          <div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="p-2.5">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {item.episodeTitle || 'Film'} • {pct}%
                        </p>
                      </div>
                    </Link>
                    <button
                      onClick={() => removeProgress(item.id)}
                      title="Hapus dari riwayat"
                      className="absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white opacity-0 transition group-hover:opacity-100"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-500">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-zinc-500">
            Memuat katalog dari {activeProvider}...
          </div>
        ) : (
          rows.map((row) => (
            <section key={row.title} className="space-y-3">
              <h2 className="text-lg font-semibold">{row.title}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
                {row.items.map((post, idx) => (
                  <Link
                    key={`${post.link}-${idx}`}
                    href={`/info/${activeProvider}/${encodeURIComponent(post.link)}`}
                    className="group overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="aspect-[2/3] overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                      <img
                        src={post.image}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="line-clamp-2 p-2.5 text-xs font-medium">{post.title}</p>
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
