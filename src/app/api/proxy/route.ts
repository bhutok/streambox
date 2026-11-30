import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface ProxyPayload {
  url: string;
  method?: 'GET' | 'POST' | 'HEAD';
  headers?: Record<string, string>;
  body?: string | Record<string, unknown>;
  responseType?: 'text' | 'json' | 'base64';
}

function isWafBlocked(status: number, bodyText: string, headers: Headers): boolean {
  const server = (headers.get('server') || '').toLowerCase();
  const cfMitigated = headers.get('cf-mitigated');
  if (cfMitigated === 'challenge') return true;
  if ([403, 429, 503].includes(status) && (server.includes('cloudflare') || server.includes('ddos-guard'))) {
    return true;
  }
  const lower = bodyText.slice(0, 4000).toLowerCase();
  return (
    lower.includes('cf-browser-verification') ||
    lower.includes('just a moment...') ||
    lower.includes('attention required! | cloudflare')
  );
}

export async function POST(req: NextRequest) {
  try {
    const payload: ProxyPayload = await req.json();
    const { url, method = 'GET', headers = {}, body, responseType = 'text' } = payload;

    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: 'URL tidak valid' }, { status: 400 });
    }

    const targetUrl = new URL(url);
    const outgoingHeaders = new Headers();

    for (const [k, v] of Object.entries(headers)) {
      if (v && !['host', 'content-length', 'connection'].includes(k.toLowerCase())) {
        outgoingHeaders.set(k, String(v));
      }
    }

    if (!outgoingHeaders.has('user-agent')) {
      outgoingHeaders.set('user-agent', DEFAULT_UA);
    }
    if (!outgoingHeaders.has('referer')) {
      outgoingHeaders.set('referer', `${targetUrl.origin}/`);
    }

    let requestBody: string | undefined;
    if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
      if (typeof body === 'string') {
        requestBody = body;
      } else {
        requestBody = JSON.stringify(body);
        if (!outgoingHeaders.has('content-type')) {
          outgoingHeaders.set('content-type', 'application/json');
        }
      }
    }

    const upstream = await fetch(targetUrl.toString(), {
      method,
      headers: outgoingHeaders,
      body: requestBody,
      redirect: 'follow',
      cache: 'no-store',
    });

    const rawBuffer = await upstream.arrayBuffer();
    const textPreview = new TextDecoder('utf-8', { fatal: false }).decode(rawBuffer);

    if (isWafBlocked(upstream.status, textPreview, upstream.headers)) {
      return NextResponse.json(
        {
          ok: false,
          wafBlocked: true,
          status: upstream.status,
          finalUrl: upstream.url,
          error: `WAF / Cloudflare Challenge terdeteksi pada ${targetUrl.hostname}`,
        },
        { status: 403 }
      );
    }

    const responseHeaders: Record<string, string> = {};
    upstream.headers.forEach((val, key) => {
      responseHeaders[key] = val;
    });

    let data: unknown = textPreview;
    if (responseType === 'json') {
      try {
        data = JSON.parse(textPreview);
      } catch {
        data = null;
      }
    } else if (responseType === 'base64') {
      data = Buffer.from(rawBuffer).toString('base64');
    }

    return NextResponse.json({
      ok: upstream.ok,
      status: upstream.status,
      finalUrl: upstream.url,
      headers: responseHeaders,
      data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Proxy network error';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function GET(req: NextRequest) {
  const target = req.nextUrl.searchParams.get('url');
  const referer = req.nextUrl.searchParams.get('referer');
  if (!target || !/^https?:\/\//i.test(target)) {
    return new NextResponse('Invalid URL', { status: 400 });
  }

  const headers: Record<string, string> = { 'User-Agent': DEFAULT_UA };
  if (referer) headers['Referer'] = referer;

  const res = await fetch(target, { headers, redirect: 'follow' });
  const contentType = res.headers.get('content-type') || 'application/octet-stream';

  if (contentType.includes('mpegurl') || target.includes('.m3u8')) {
    const text = await res.text();
    const base = new URL(res.url || target);
    const rewritten = text
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        const abs = new URL(trimmed, base).toString();
        return `/api/proxy?url=${encodeURIComponent(abs)}${referer ? `&referer=${encodeURIComponent(referer)}` : ''}`;
      })
      .join('\n');

    return new NextResponse(rewritten, {
      status: res.status,
      headers: {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return new NextResponse(res.body, {
    status: res.status,
    headers: {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
    },
  });
}
