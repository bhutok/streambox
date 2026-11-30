import { sandboxClient } from '../sandbox/workerClient';
import { AllowedProviderId } from './constants';
import { CatalogItem, EpisodeItem, MetaResult, PostItem, StreamSource } from './types';

export type DiagnosticStepKey = 'catalog' | 'posts' | 'meta' | 'playback' | 'streams';

export interface StepResult {
  step: DiagnosticStepKey;
  label: string;
  status: 'pending' | 'running' | 'success' | 'error';
  detail?: string;
  durationMs?: number;
}

export interface ProviderTestReport {
  provider: AllowedProviderId;
  steps: StepResult[];
  summary?: {
    catalogName: string;
    sampleTitle: string;
    episodeTitle?: string;
    streamCount: number;
  };
}

export async function runProviderFiveStepTest(
  provider: AllowedProviderId,
  onProgress: (report: ProviderTestReport) => void
): Promise<ProviderTestReport> {
  const report: ProviderTestReport = {
    provider,
    steps: [
      { step: 'catalog', label: '1. Catalog', status: 'pending' },
      { step: 'posts', label: '2. Show list', status: 'pending' },
      { step: 'meta', label: '3. Metadata', status: 'pending' },
      { step: 'playback', label: '4. Playback', status: 'pending' },
      { step: 'streams', label: '5. Streams', status: 'pending' },
    ],
  };

  const updateStep = (idx: number, patch: Partial<StepResult>) => {
    report.steps[idx] = { ...report.steps[idx], ...patch };
    onProgress({ ...report, steps: [...report.steps] });
  };

  try {
    let t0 = performance.now();
    updateStep(0, { status: 'running' });
    const catalogs = await sandboxClient.call<{ catalog: CatalogItem[] } | CatalogItem[]>(
      provider,
      'catalog',
      'getCatalog'
    );
    const catalogList = Array.isArray(catalogs) ? catalogs : catalogs?.catalog || [];
    if (!catalogList.length) throw new Error('Daftar catalog kosong');
    const firstCatalog = catalogList[0];
    updateStep(0, {
      status: 'success',
      detail: `Catalog: ${firstCatalog.title}`,
      durationMs: Math.round(performance.now() - t0),
    });

    t0 = performance.now();
    updateStep(1, { status: 'running' });
    const posts = await sandboxClient.call<PostItem[]>(provider, 'posts', 'getPosts', [
      firstCatalog.filter,
      1,
      provider,
    ]);
    if (!posts?.length) throw new Error('Daftar tayangan kosong');
    const samplePost = posts[0];
    updateStep(1, {
      status: 'success',
      detail: `Sampel: ${samplePost.title} (${posts.length} item)`,
      durationMs: Math.round(performance.now() - t0),
    });

    t0 = performance.now();
    updateStep(2, { status: 'running' });
    const meta = await sandboxClient.call<MetaResult>(provider, 'meta', 'getMeta', [
      samplePost.link,
      provider,
    ]);
    if (!meta?.linkList?.length) throw new Error('Metadata tidak memiliki linkList');
    updateStep(2, {
      status: 'success',
      detail: `${meta.title || samplePost.title} (${meta.type})`,
      durationMs: Math.round(performance.now() - t0),
    });

    t0 = performance.now();
    updateStep(3, { status: 'running' });
    const firstGroup = meta.linkList[0];
    let targetLink = firstGroup.directLinks?.[0]?.link || '';
    let resolvedType: 'movie' | 'series' = firstGroup.directLinks?.[0]?.type || meta.type || 'movie';
    let episodeTitle: string | undefined;

    if (!targetLink && firstGroup.episodesLink) {
      const episodes = await sandboxClient.call<EpisodeItem[]>(provider, 'episodes', 'getEpisodes', [
        firstGroup.episodesLink,
        provider,
      ]);
      if (!episodes?.length) throw new Error('Daftar episode kosong');
      targetLink = episodes[0].link;
      episodeTitle = episodes[0].title;
      resolvedType = 'series';
    }
    if (!targetLink) throw new Error('Tidak ada tautan playback yang dapat diuji');
    updateStep(3, {
      status: 'success',
      detail: episodeTitle ? `Episode: ${episodeTitle}` : `Target: ${firstGroup.title}`,
      durationMs: Math.round(performance.now() - t0),
    });

    t0 = performance.now();
    updateStep(4, { status: 'running' });
    const streams = await sandboxClient.call<StreamSource[]>(provider, 'stream', 'getStream', [
      targetLink,
      resolvedType,
      provider,
    ]);
    const streamCount = streams?.length || 0;
    if (streamCount === 0) throw new Error('0 stream ditemukan');
    updateStep(4, {
      status: 'success',
      detail: `${streamCount} stream tersedia (${streams[0].server})`,
      durationMs: Math.round(performance.now() - t0),
    });

    report.summary = {
      catalogName: firstCatalog.title,
      sampleTitle: meta.title || samplePost.title,
      episodeTitle,
      streamCount,
    };
    onProgress({ ...report });
    return report;
  } catch (err: unknown) {
    const failedIdx = report.steps.findIndex((s) => s.status === 'running');
    if (failedIdx >= 0) {
      updateStep(failedIdx, {
        status: 'error',
        detail: err instanceof Error ? err.message : 'Gagal',
      });
    }
    return report;
  }
}
