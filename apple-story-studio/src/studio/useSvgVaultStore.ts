import { create } from 'zustand';
import type { CharacterFraming } from '../engine/expressionPaths';
import type { SvgStyleVariant, VaultCategory } from '../registry/vaultCatalog';
import type { EmotionState } from '../schema/story.schema';

export type WebsitePage = 'home' | 'library';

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
}));
