'use client';

import React, { useState } from 'react';
import { useProviderStore } from '@/lib/store/useProviderStore';
import { AllowedProviderId } from '@/lib/providers/constants';
import { ProviderTestReport, runProviderFiveStepTest } from '@/lib/providers/diagnostics';

export function ProviderManager() {
  const { manifest, activeProvider, disabledProviders, setActiveProvider, toggleProviderEnabled } =
    useProviderStore();
  const [testingId, setTestingId] = useState<AllowedProviderId | null>(null);
  const [report, setReport] = useState<ProviderTestReport | null>(null);

  const handleRunTest = async (providerId: AllowedProviderId) => {
    setTestingId(providerId);
    setReport(null);
    await runProviderFiveStepTest(providerId, (progress) => {
      setReport(progress);
    });
    setTestingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {manifest.map((item) => {
          const isDisabled = disabledProviders.includes(item.value);
          const isActive = activeProvider === item.value;

          return (
            <div
              key={item.value}
              className={`rounded-xl border p-4 transition ${
                isActive
                  ? 'border-indigo-500 bg-indigo-950/20'
                  : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={item.icon}
                    alt={item.display_name}
                    className="h-10 w-10 rounded-lg bg-zinc-200 object-contain p-1 dark:bg-zinc-800"
                  />
                  <div>
                    <h3 className="font-semibold">{item.display_name}</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      ID: <code>{item.value}</code> • v{item.version}
                    </p>
                  </div>
                </div>
                <span className="rounded bg-zinc-200 px-2 py-0.5 text-[11px] uppercase dark:bg-zinc-800">
                  {item.type}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  disabled={isDisabled}
                  onClick={() => setActiveProvider(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-200 text-zinc-800 hover:bg-zinc-300 disabled:opacity-40 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {isActive ? 'Provider Aktif' : 'Gunakan'}
                </button>

                <button
                  onClick={() => toggleProviderEnabled(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    isDisabled
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                      : 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {isDisabled ? 'Aktifkan' : 'Nonaktifkan'}
                </button>

                <button
                  disabled={testingId !== null}
                  onClick={() => handleRunTest(item.value)}
                  className="ml-auto rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  {testingId === item.value ? 'Menguji...' : 'Provider Test'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {report && (
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h4 className="mb-3 text-sm font-semibold">
            Hasil Diagnostik 5 Langkah: <span className="text-indigo-500">{report.provider}</span>
          </h4>
          <div className="space-y-2">
            {report.steps.map((s) => (
              <div
                key={s.step}
                className="flex items-center justify-between rounded-lg bg-zinc-100 px-3 py-2 text-xs dark:bg-zinc-950/70"
              >
                <div className="flex items-center gap-2">
                  <span>
                    {s.status === 'success' && '✅'}
                    {s.status === 'error' && '❌'}
                    {s.status === 'running' && '⏳'}
                    {s.status === 'pending' && '⚪'}
                  </span>
                  <span className="font-medium">{s.label}</span>
                  {s.detail && <span className="text-zinc-500 dark:text-zinc-400">— {s.detail}</span>}
                </div>
                {s.durationMs !== undefined && (
                  <span className="font-mono text-zinc-500">{s.durationMs}ms</span>
                )}
              </div>
            ))}
          </div>

          {report.summary && (
            <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
              <strong>Ringkasan Uji Berhasil:</strong> Catalog <em>{report.summary.catalogName}</em>{' '}
              → Judul <em>{report.summary.sampleTitle}</em>
              {report.summary.episodeTitle ? ` (${report.summary.episodeTitle})` : ''} →{' '}
              <strong>{report.summary.streamCount} stream</strong> ditemukan.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
