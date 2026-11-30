'use client';

import React from 'react';
import { ProviderManager } from '@/components/settings/ProviderManager';
import { useSettingsStore } from '@/lib/store/useSettingsStore';
import { useWatchStore } from '@/lib/store/useWatchStore';
import { sandboxClient } from '@/lib/sandbox/workerClient';

export default function SettingsPage() {
  const { theme, setTheme, subtitleSize, setSubtitleSize } = useSettingsStore();
  const { clearHistory } = useWatchStore();

  const handleResetWorker = () => {
    sandboxClient.reset();
    alert('Cache & Sandbox Worker berhasil di-reset.');
  };

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-6 py-8">
      <section className="space-y-4">
        <h1 className="text-2xl font-bold">Manajemen Provider (6 Provider Terpilih)</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Kelola status aktif/nonaktif dan jalankan pengujian 5 langkah (Catalog → Show list → Metadata → Playback → Streams).
        </p>
        <ProviderManager />
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-semibold">Tampilan & Subtitle</h2>
          <div className="flex items-center justify-between text-sm">
            <span>Tema Aplikasi</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
              className="rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-1.5 dark:border-zinc-700 dark:bg-zinc-800"
            >
              <option value="dark">Gelap (Dark)</option>
              <option value="light">Terang (Light)</option>
            </select>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span>Ukuran Subtitle</span>
            <select
              value={subtitleSize}
              onChange={(e) => setSubtitleSize(e.target.value as 'sm' | 'md' | 'lg')}
              className="rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-1.5 dark:border-zinc-700 dark:bg-zinc-800"
            >
              <option value="sm">Kecil</option>
              <option value="md">Sedang</option>
              <option value="lg">Besar</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-semibold">Cache & Penyimpanan</h2>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handleResetWorker}
              className="rounded-lg bg-zinc-200 px-4 py-2 text-xs font-medium hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700"
            >
              Reset Sandbox Worker Cache
            </button>
            <button
              onClick={() => {
                clearHistory();
                alert('Riwayat Continue Watching dibersihkan.');
              }}
              className="rounded-lg bg-rose-500/20 px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-300"
            >
              Hapus Riwayat Tontonan
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
