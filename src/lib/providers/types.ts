import { AllowedProviderId } from './constants';

export interface ProviderManifestItem {
  value: AllowedProviderId;
  display_name: string;
  version: string;
  icon: string;
  type: 'global' | 'india' | string;
  disabled: boolean;
}

export interface CatalogItem {
  title: string;
  filter: string;
}

export interface PostItem {
  title: string;
  link: string;
  image: string;
  provider?: AllowedProviderId;
}

export interface LinkOption {
  title: string;
  quality?: string;
  episodesLink?: string;
  directLinks?: {
    title: string;
    link: string;
    type?: 'movie' | 'series';
  }[];
}

export interface MetaResult {
  title: string;
  synopsis: string;
  image: string;
  imdbId: string;
  type: 'movie' | 'series';
  rating?: string;
  year?: string;
  tags?: string[];
  linkList: LinkOption[];
}

export interface EpisodeItem {
  title: string;
  link: string;
}

export interface StreamSource {
  server: string;
  link: string;
  type: 'mp4' | 'm3u8' | 'mkv' | 'torrent' | 'magnet' | string;
  quality?: string;
  headers?: Record<string, string>;
  subtitles?: {
    title: string;
    language: string;
    type: 'vtt' | 'srt' | 'ass' | string;
    uri: string;
  }[];
}
