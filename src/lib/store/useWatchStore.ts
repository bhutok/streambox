import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AllowedProviderId } from '../providers/constants';

export interface WatchProgressItem {
  id: string;
  provider: AllowedProviderId;
  title: string;
  episodeTitle?: string;
  poster: string;
  infoLink: string;
  streamLink: string;
  type: 'movie' | 'series';
  currentTime: number;
  duration: number;
  updatedAt: number;
}

export interface WatchlistItem {
  id: string;
  provider: AllowedProviderId;
  title: string;
  poster: string;
  link: string;
  addedAt: number;
}

interface WatchState {
  continueWatching: WatchProgressItem[];
  watchlist: WatchlistItem[];
  saveProgress: (item: Omit<WatchProgressItem, 'updatedAt'>) => void;
  removeProgress: (id: string) => void;
  toggleWatchlist: (item: Omit<WatchlistItem, 'addedAt'>) => void;
  isInWatchlist: (id: string) => boolean;
  clearHistory: () => void;
}

export const useWatchStore = create<WatchState>()(
  persist(
    (set, get) => ({
      continueWatching: [],
      watchlist: [],

      saveProgress: (item) => {
        const filtered = get().continueWatching.filter((x) => x.id !== item.id);
        set({
          continueWatching: [{ ...item, updatedAt: Date.now() }, ...filtered].slice(0, 30),
        });
      },

      removeProgress: (id) =>
        set({ continueWatching: get().continueWatching.filter((x) => x.id !== id) }),

      toggleWatchlist: (item) => {
        const exists = get().watchlist.some((x) => x.id === item.id);
        if (exists) {
          set({ watchlist: get().watchlist.filter((x) => x.id !== item.id) });
        } else {
          set({ watchlist: [{ ...item, addedAt: Date.now() }, ...get().watchlist] });
        }
      },

      isInWatchlist: (id) => get().watchlist.some((x) => x.id === id),

      clearHistory: () => set({ continueWatching: [] }),
    }),
    { name: 'streambox-watch-history-v1' }
  )
);
