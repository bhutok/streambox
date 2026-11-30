import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  theme: 'dark' | 'light';
  subtitleSize: 'sm' | 'md' | 'lg';
  subtitleColor: string;
  setTheme: (theme: 'dark' | 'light') => void;
  setSubtitleSize: (size: 'sm' | 'md' | 'lg') => void;
  setSubtitleColor: (color: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      subtitleSize: 'md',
      subtitleColor: '#ffffff',
      setTheme: (theme) => set({ theme }),
      setSubtitleSize: (subtitleSize) => set({ subtitleSize }),
      setSubtitleColor: (subtitleColor) => set({ subtitleColor }),
    }),
    { name: 'streambox-settings-v1' }
  )
);
