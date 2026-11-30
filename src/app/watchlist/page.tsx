'use client';

import React from 'react';
import Link from 'next/link';
import { useWatchStore } from '@/lib/store/useWatchStore';

export default function WatchlistPage() {
  const { watchlist, toggleWatchlist } = useWatchStore();

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      <h1 className="text-2xl font-bold">Watchlist Saya</h1>
      {watchlist.length === 0 ? (
        <p className="text-sm text-zinc-500">Belum ada film atau serial yang disimpan ke Watchlist.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
          {watchlist.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Link href={`/info/${item.provider}/${encodeURIComponent(item.link)}`}>
                <div className="aspect-[2/3] bg-zinc-800">
                  <img src={item.poster} alt={item.title} className="h-full w-full object-cover" />
                </div>
                <div className="p-2.5">
                  <p className="line-clamp-1 text-xs font-medium">{item.title}</p>
                  <p className="text-[11px] text-zinc-500">{item.provider}</p>
                </div>
              </Link>
              <button
                onClick={() => toggleWatchlist(item)}
                className="absolute right-2 top-2 rounded bg-rose-600 px-2 py-0.5 text-xs text-white"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
