'use client';

import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { StreamSource } from '@/lib/providers/types';
import { AllowedProviderId } from '@/lib/providers/constants';
import { useWatchStore } from '@/lib/store/useWatchStore';

interface VideoPlayerProps {
  streams: StreamSource[];
  provider: AllowedProviderId;
  mediaMeta: {
    id: string;
    title: string;
    episodeTitle?: string;
    poster: string;
    infoLink: string;
    streamLink: string;
    type: 'movie' | 'series';
  };
}

export function VideoPlayer({ streams, provider, mediaMeta }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [copiedMagnet, setCopiedMagnet] = useState(false);

  const { continueWatching, saveProgress } = useWatchStore();
  const activeStream = streams[selectedIndex];
  const isTorrent =
    provider === 'torrentio' ||
    activeStream?.type === 'torrent' ||
    activeStream?.link?.startsWith('magnet:');

  const buildPlayableUrl = (stream: StreamSource) => {
    const referer = stream.headers?.Referer || stream.headers?.referer;
    if (referer || stream.link.includes('.m3u8')) {
      return `/api/proxy?url=${encodeURIComponent(stream.link)}${
        referer ? `&referer=${encodeURIComponent(referer)}` : ''
      }`;
    }
    return stream.link;
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStream || isTorrent) return;

    const playableUrl = buildPlayableUrl(activeStream);
    const saved = continueWatching.find((c) => c.id === mediaMeta.id);
    let hls: Hls | null = null;

    const applyResume = () => {
      if (saved && saved.currentTime > 5 && saved.currentTime < saved.duration - 15) {
        video.currentTime = saved.currentTime;
      }
    };

    if (Hls.isSupported() && (activeStream.type === 'm3u8' || activeStream.link.includes('.m3u8'))) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(playableUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        applyResume();
        video.play().catch(() => {});
      });
    } else {
      video.src = playableUrl;
      video.onloadedmetadata = () => {
        applyResume();
        video.play().catch(() => {});
      };
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [activeStream, isTorrent, mediaMeta.id]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    if (Math.floor(video.currentTime) % 5 === 0) {
      saveProgress({
        ...mediaMeta,
        provider,
        currentTime: video.currentTime,
        duration: video.duration,
      });
    }
  };

  const handleCopyMagnet = async () => {
    if (!activeStream?.link) return;
    await navigator.clipboard.writeText(activeStream.link);
    setCopiedMagnet(true);
    setTimeout(() => setCopiedMagnet(false), 2500);
  };

  if (!streams.length) {
    return (
      <div className="flex h-80 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400">
        Tidak ada sumber stream yang tersedia untuk tayangan ini.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isTorrent ? (
        <div className="rounded-xl border border-amber-500/30 bg-zinc-900 p-6 text-zinc-100">
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-300">
              Torrentio P2P / Magnet Stream
            </span>
            <span className="text-xs text-zinc-400">{activeStream.server}</span>
          </div>
          <p className="mb-4 text-sm text-zinc-300">
            Stream ini menggunakan protokol BitTorrent/Magnet. Buka menggunakan klien torrent eksternal
            (Stremio, WebTorrent Desktop, MPV + Peerflix) atau salin tautan magnet di bawah ini:
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={activeStream.link}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Buka di Aplikasi Torrent
            </a>
            <button
              onClick={handleCopyMagnet}
              className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-700"
            >
              {copiedMagnet ? 'Tautan Magnet Tersalin!' : 'Salin Tautan Magnet'}
            </button>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-black shadow-2xl">
          <video
            ref={videoRef}
            controls
            playsInline
            crossOrigin="anonymous"
            onTimeUpdate={handleTimeUpdate}
            className="aspect-video w-full"
          >
            {activeStream.subtitles?.map((sub, i) => (
              <track
                key={i}
                kind="subtitles"
                label={sub.title || sub.language}
                srcLang={sub.language}
                src={`/api/proxy?url=${encodeURIComponent(sub.uri)}`}
                default={i === 0}
              />
            ))}
          </video>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 text-zinc-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Server / Kualitas:
          </span>
          {streams.map((s, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedIndex(idx)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                idx === selectedIndex
                  ? 'bg-indigo-600 text-white'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {s.server} {s.quality ? `(${s.quality}p)` : ''}
            </button>
          ))}
        </div>

        {!isTorrent && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">Kecepatan:</span>
            {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
              <button
                key={rate}
                onClick={() => setPlaybackRate(rate)}
                className={`rounded px-2 py-1 text-xs ${
                  playbackRate === rate
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
