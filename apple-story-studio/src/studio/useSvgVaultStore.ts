import { create } from 'zustand';
import type { CharacterFraming } from '../engine/expressionPaths';
import type { SvgStyleVariant, VaultCategory } from '../registry/vaultCatalog';
import type { EmotionState } from '../schema/story.schema';

export type WebsitePage = 'home' | 'library' | 'audio';

const AUDIO_STORAGE_KEY = 'apple_story_selected_audio_v1';

function loadSavedAudioSelections(): Record<string, string> {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

interface SvgVaultState {
  activePage: WebsitePage;
  category: VaultCategory;
  search: string;
  selectedId: string;
  styleVariant: SvgStyleVariant;
  emotion: EmotionState;
  framing: CharacterFraming;
  facing: 'left' | 'right';
  bubbleText: string;
  heroMood: EmotionState;
  selectedAudioVariants: Record<string, string>;
  setActivePage: (page: WebsitePage) => void;
  openLibraryCategory: (category: VaultCategory, selectedId?: string) => void;
  setCategory: (category: VaultCategory) => void;
  setSearch: (search: string) => void;
  setSelectedId: (id: string) => void;
  setStyleVariant: (variant: SvgStyleVariant) => void;
  setEmotion: (emotion: EmotionState) => void;
  setFraming: (framing: CharacterFraming) => void;
  toggleFacing: () => void;
  setBubbleText: (text: string) => void;
  setHeroMood: (mood: EmotionState) => void;
  selectAudioVariant: (itemId: string, variantId: string) => void;
}

export const useSvgVaultStore = create<SvgVaultState>((set) => ({
  activePage: 'home',
  category: 'all',
  search: '',
  selectedId: 'character_01_turtleneck_man',
  styleVariant: 'cutout',
  emotion: 'smile',
  framing: 'full',
  facing: 'right',
  bubbleText: 'Hey there!',
  heroMood: 'smile',
  selectedAudioVariants: loadSavedAudioSelections(),

  setActivePage: (activePage) => set({ activePage }),
  openLibraryCategory: (category, selectedId) =>
    set((state) => ({
      activePage: 'library',
      category,
      search: '',
      selectedId: selectedId ?? state.selectedId,
    })),
  setCategory: (category) => set({ category }),
  setSearch: (search) => set({ search }),
  setSelectedId: (selectedId) => set({ selectedId }),
  setStyleVariant: (styleVariant) => set({ styleVariant }),
  setEmotion: (emotion) => set({ emotion }),
  setFraming: (framing) => set({ framing }),
  toggleFacing: () =>
    set((state) => ({ facing: state.facing === 'right' ? 'left' : 'right' })),
  setBubbleText: (bubbleText) => set({ bubbleText }),
  setHeroMood: (heroMood) => set({ heroMood }),
  selectAudioVariant: (itemId, variantId) =>
    set((state) => {
      const next = { ...state.selectedAudioVariants, [itemId]: variantId };
      try {
        localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { selectedAudioVariants: next };
    }),
}));
