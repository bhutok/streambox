import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ALLOWED_PROVIDER_IDS, AllowedProviderId, isAllowedProvider } from '../providers/constants';
import { ProviderManifestItem } from '../providers/types';

interface ProviderState {
  manifest: ProviderManifestItem[];
  activeProvider: AllowedProviderId;
  disabledProviders: AllowedProviderId[];
  loadManifest: () => Promise<void>;
  setActiveProvider: (id: AllowedProviderId) => void;
  toggleProviderEnabled: (id: AllowedProviderId) => void;
  getEnabledProviders: () => ProviderManifestItem[];
}

export const useProviderStore = create<ProviderState>()(
  persist(
    (set, get) => ({
      manifest: [],
      activeProvider: '4khdhub',
      disabledProviders: [],

      loadManifest: async () => {
        const res = await fetch('/providers/manifest.json');
        const raw: ProviderManifestItem[] = await res.json();
        const filtered = raw.filter((item) => isAllowedProvider(item.value));
        set({ manifest: filtered });

        const current = get().activeProvider;
        if (!isAllowedProvider(current)) {
          set({ activeProvider: ALLOWED_PROVIDER_IDS[0] });
        }
      },

      setActiveProvider: (id) => {
        if (isAllowedProvider(id)) set({ activeProvider: id });
      },

      toggleProviderEnabled: (id) => {
        if (!isAllowedProvider(id)) return;
        const disabled = new Set(get().disabledProviders);
        if (disabled.has(id)) {
          disabled.delete(id);
        } else {
          if (disabled.size >= ALLOWED_PROVIDER_IDS.length - 1) return;
          disabled.add(id);
        }
        const nextDisabled = Array.from(disabled);
        const nextActive = disabled.has(get().activeProvider)
          ? ALLOWED_PROVIDER_IDS.find((p) => !disabled.has(p)) || '4khdhub'
          : get().activeProvider;

        set({ disabledProviders: nextDisabled, activeProvider: nextActive });
      },

      getEnabledProviders: () => {
        const { manifest, disabledProviders } = get();
        return manifest.filter((m) => !disabledProviders.includes(m.value));
      },
    }),
    {
      name: 'streambox-providers-v1',
      partialize: (state) => ({
        activeProvider: state.activeProvider,
        disabledProviders: state.disabledProviders,
      }),
    }
  )
);
