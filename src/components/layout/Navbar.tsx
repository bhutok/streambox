'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useProviderStore } from '@/lib/store/useProviderStore';
import { useSettingsStore } from '@/lib/store/useSettingsStore';
import { AllowedProviderId } from '@/lib/providers/constants';

export function Navbar() {
  const pathname = usePathname();
  const { activeProvider, setActiveProvider, loadManifest, getEnabledProviders } = useProviderStore();
  const { theme, setTheme } = useSettingsStore();

  useEffect(() => {
    loadManifest();
  }, [loadManifest]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const enabledProviders = getEnabledProviders();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            StreamBox
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/"
              className={pathname === '/' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}
            >
              Beranda
            </Link>
            <Link
              href="/search"
              className={pathname === '/search' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}
            >
              Pencarian
            </Link>
            <Link
              href="/watchlist"
              className={pathname === '/watchlist' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}
            >
              Watchlist
            </Link>
            <Link
              href="/settings"
              className={pathname === '/settings' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}
            >
              Pengaturan & Provider
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="provider-switcher" className="text-xs text-zinc-500 dark:text-zinc-400">
              Provider:
            </label>
            <select
              id="provider-switcher"
              value={activeProvider}
              onChange={(e) => setActiveProvider(e.target.value as AllowedProviderId)}
              className="rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {enabledProviders.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.display_name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? 'Terang' : 'Gelap'}
          </button>
        </div>
      </div>
    </header>
  );
}
