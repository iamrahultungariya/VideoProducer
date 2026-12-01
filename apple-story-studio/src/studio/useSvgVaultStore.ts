import { create } from 'zustand';
import type { CharacterFraming } from '../engine/expressionPaths';
import type {
  SvgStyleVariant,
  VaultCategory,
  VaultFontId,
} from '../registry/vaultCatalog';
import type { EmotionState } from '../schema/story.schema';

export type WorkspaceView = 'vault' | 'studio';
export type StageBackdrop = 'dots' | 'paper' | 'checker' | 'night';

interface SvgVaultState {
  workspaceView: WorkspaceView;
  category: VaultCategory;
  search: string;
  selectedId: string;
  styleVariant: SvgStyleVariant;
  pastelFill: string;
  emotion: EmotionState;
  framing: CharacterFraming;
  facing: 'left' | 'right';
  backdrop: StageBackdrop;
  fontId: VaultFontId;
  bubbleText: string;
  setWorkspaceView: (view: WorkspaceView) => void;
  setCategory: (category: VaultCategory) => void;
  setSearch: (search: string) => void;
  setSelectedId: (id: string) => void;
  setStyleVariant: (variant: SvgStyleVariant) => void;
  setPastelFill: (fill: string) => void;
  setEmotion: (emotion: EmotionState) => void;
  setFraming: (framing: CharacterFraming) => void;
  toggleFacing: () => void;
  setBackdrop: (backdrop: StageBackdrop) => void;
  setFontId: (fontId: VaultFontId) => void;
  setBubbleText: (text: string) => void;
}

export const useSvgVaultStore = create<SvgVaultState>((set) => ({
  workspaceView: 'vault',
  category: 'all',
  search: '',
  selectedId: 'character_01_turtleneck_man',
  styleVariant: 'cutout',
  pastelFill: '#FFF8E7',
  emotion: 'smile',
  framing: 'full',
  facing: 'right',
  backdrop: 'dots',
  fontId: 'fredoka',
  bubbleText: 'Hey there!',

  setWorkspaceView: (workspaceView) => set({ workspaceView }),
  setCategory: (category) => set({ category }),
  setSearch: (search) => set({ search }),
  setSelectedId: (selectedId) => set({ selectedId }),
  setStyleVariant: (styleVariant) =>
    set((state) => ({
      styleVariant,
      backdrop:
        styleVariant === 'night'
          ? 'night'
          : state.backdrop === 'night'
            ? 'dots'
            : state.backdrop,
    })),
  setPastelFill: (pastelFill) => set({ pastelFill, styleVariant: 'pastel' }),
  setEmotion: (emotion) => set({ emotion }),
  setFraming: (framing) => set({ framing }),
  toggleFacing: () =>
    set((state) => ({ facing: state.facing === 'right' ? 'left' : 'right' })),
  setBackdrop: (backdrop) => set({ backdrop }),
  setFontId: (fontId) => set({ fontId }),
  setBubbleText: (bubbleText) => set({ bubbleText }),
}));
