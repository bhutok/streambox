/// <reference lib="webworker" />
import { isAllowedProvider } from '../providers/constants';
import { createProviderContext } from '../providers/providerContext';

interface WorkerRequest {
  id: string;
  provider: string;
  moduleName: 'catalog' | 'posts' | 'meta' | 'episodes' | 'stream';
  method: string;
  args: unknown[];
}

const moduleCache = new Map<string, Record<string, (...args: unknown[]) => Promise<unknown>>>();
const providerContext = createProviderContext();

async function loadProviderModule(provider: string, moduleName: string) {
  if (!isAllowedProvider(provider)) {
    throw new Error(`Provider "${provider}" tidak diizinkan oleh kebijakan sistem.`);
  }

  const cacheKey = `${provider}:${moduleName}`;
  if (moduleCache.has(cacheKey)) {
    return moduleCache.get(cacheKey)!;
  }

  const res = await fetch(`/providers/${provider}/${moduleName}.js`);
  if (!res.ok) {
    throw new Error(`Gagal memuat modul ${provider}/${moduleName}.js (${res.status})`);
  }

  const code = await res.text();
  const exportsObj: Record<string, (...args: unknown[]) => Promise<unknown>> = {};
  const moduleObj = { exports: exportsObj };

  const factory = new Function(
    'exports',
    'module',
    'require',
    `"use strict";\n${code}`
  );

  const customRequire = (pkg: string) => {
    if (pkg === 'cheerio') return providerContext.cheerio;
    if (pkg === 'axios') return providerContext.axios;
    if (pkg === 'crypto-js') return providerContext.Crypto;
    throw new Error(`Module require('${pkg}') tidak tersedia di sandbox.`);
  };

  factory(exportsObj, moduleObj, customRequire);
  moduleCache.set(cacheKey, moduleObj.exports);
  return moduleObj.exports;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, provider, moduleName, method, args } = event.data;
  try {
    const mod = await loadProviderModule(provider, moduleName);
    const fn = mod[method];
    if (typeof fn !== 'function') {
      throw new Error(`Fungsi ${method} tidak ditemukan pada ${provider}/${moduleName}.js`);
    }

    // Beberapa fungsi di providers menerima signal sebelum providerContext (mis. getPosts, getStream)
    const needsSignal =
      (moduleName === 'posts' && (method === 'getPosts' || method === 'getSearchPosts')) ||
      (moduleName === 'stream' && method === 'getStream');

    const finalArgs = needsSignal
      ? [...args, new AbortController().signal, providerContext]
      : [...args, providerContext];

    const result = await fn(...finalArgs);
    self.postMessage({ id, ok: true, result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const code = (err as { code?: string })?.code;
    self.postMessage({ id, ok: false, error: message, code });
  }
};
