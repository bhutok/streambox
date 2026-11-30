import * as cheerio from 'cheerio';
import CryptoJS from 'crypto-js';

async function proxyRequest(config: {
  url: string;
  method?: 'GET' | 'POST' | 'HEAD';
  headers?: Record<string, string>;
  data?: unknown;
  responseType?: 'text' | 'json' | 'base64';
}) {
  const res = await fetch('/api/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: config.url,
      method: config.method || 'GET',
      headers: config.headers || {},
      body: config.data,
      responseType: config.responseType || 'text',
    }),
  });

  const payload = await res.json();
  if (payload.wafBlocked) {
    const err = new Error(payload.error || 'WAF / Cloudflare Challenge Terdeteksi');
    (err as Error & { code?: string }).code = 'WAF_BLOCKED';
    throw err;
  }
  if (!res.ok || payload.ok === false) {
    throw new Error(payload.error || `HTTP ${payload.status || res.status}`);
  }

  return {
    data: payload.data,
    status: payload.status,
    headers: payload.headers,
    request: { responseURL: payload.finalUrl },
  };
}

const axiosCompat = Object.assign(
  (config: string | Record<string, unknown>) => {
    if (typeof config === 'string') return proxyRequest({ url: config });
    return proxyRequest({
      url: String(config.url),
      method: (config.method as 'GET' | 'POST') || 'GET',
      headers: (config.headers as Record<string, string>) || {},
      data: config.data,
      responseType: (config.responseType as 'text' | 'json') || 'text',
    });
  },
  {
    get: (url: string, cfg: Record<string, unknown> = {}) =>
      proxyRequest({
        url,
        method: 'GET',
        headers: (cfg.headers as Record<string, string>) || {},
        responseType: (cfg.responseType as 'text' | 'json') || 'text',
      }),
    post: (url: string, data?: unknown, cfg: Record<string, unknown> = {}) =>
      proxyRequest({
        url,
        method: 'POST',
        data,
        headers: (cfg.headers as Record<string, string>) || {},
        responseType: (cfg.responseType as 'text' | 'json') || 'text',
      }),
  }
);

const baseUrlCache = new Map<string, { url: string; exp: number }>();

async function getBaseUrl(providerValue: string): Promise<string> {
  const cached = baseUrlCache.get(providerValue);
  if (cached && cached.exp > Date.now()) return cached.url;

  try {
    const res = await proxyRequest({
      url: 'https://himanshu8443.github.io/providers/modpro.json',
      responseType: 'json',
    });
    const map = res.data as Record<string, { url: string }>;
    const resolved = map?.[providerValue]?.url || '';
    if (resolved) {
      baseUrlCache.set(providerValue, { url: resolved, exp: Date.now() + 3600_000 });
    }
    return resolved;
  } catch {
    return '';
  }
}

export function createProviderContext() {
  return {
    axios: axiosCompat,
    cheerio,
    Crypto: CryptoJS,
    base64: {
      encode: (str: string) => btoa(unescape(encodeURIComponent(str))),
      decode: (str: string) => decodeURIComponent(escape(atob(str))),
    },
    getBaseUrl,
    commonHeaders: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    },
    extractors: {
      hubcloudExtracter: async (link: string, signal?: AbortSignal) => {
        const page = await axiosCompat.get(link);
        const $ = cheerio.load(String(page.data));
        const streams: { server: string; link: string; type: string }[] = [];
        $('a[href*="pixeldrain"], a[href*="fsl"], a[href*=".mkv"], a[href*=".mp4"]').each((_, el) => {
          const href = $(el).attr('href');
          if (href && !signal?.aborted) {
            streams.push({ server: $(el).text().trim() || 'HubCloud', link: href, type: 'mkv' });
          }
        });
        return streams;
      },
      gofileExtracter: async (id: string) => {
        const account = await axiosCompat.post('https://api.gofile.io/accounts', {});
        const token = account.data?.data?.token;
        const content = await axiosCompat.get(`https://api.gofile.io/contents/${id}?wt=4fd6sg89d7s6`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return { link: Object.values(content.data?.data?.children || {})[0] || '', token };
      },
      gdFlixExtracter: async (link: string) => {
        const page = await axiosCompat.get(link);
        const $ = cheerio.load(String(page.data));
        const streams: { server: string; link: string; type: string }[] = [];
        $('a[href*="pixeldrain"], a[href*="workers.dev"], a[href*=".mkv"]').each((_, el) => {
          const href = $(el).attr('href');
          if (href) streams.push({ server: $(el).text().trim() || 'GDFlix', link: href, type: 'mkv' });
        });
        return streams;
      },
      superVideoExtractor: async (data: string) => {
        const match = data.match(/file:\s*["'](https?:\/\/[^"']+\.m3u8[^"']*)["']/);
        return match ? match[1] : '';
      },
      zcloudExtracter: async (link: string) => {
        const page = await axiosCompat.get(link);
        const $ = cheerio.load(String(page.data));
        const streams: { server: string; link: string; type: string }[] = [];
        $('a[href*=".mkv"], a[href*=".mp4"]').each((_, el) => {
          const href = $(el).attr('href');
          if (href) streams.push({ server: 'ZCloud', link: href, type: 'mkv' });
        });
        return streams;
      },
    },
  };
}
