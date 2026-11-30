export const ALLOWED_PROVIDER_IDS = [
  '4khdhub',
  'movieBoxWeb',
  'rogMovies',
  'Joya9tv',
  'moviezwap',
  'torrentio',
] as const;

export type AllowedProviderId = (typeof ALLOWED_PROVIDER_IDS)[number];

export function isAllowedProvider(value: string): value is AllowedProviderId {
  return (ALLOWED_PROVIDER_IDS as readonly string[]).includes(value);
}
