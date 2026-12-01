import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  FlipHorizontal2,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { CharacterFraming } from '../../engine/expressionPaths';
import {
  buildStandaloneVaultSvg,
  CATEGORY_META,
  getAllVaultItems,
  type SvgStyleVariant,
  type VaultAssetItem,
  type VaultCategory,
} from '../../registry/vaultCatalog';
import type { EmotionState } from '../../schema/story.schema';
import { useSvgVaultStore } from '../useSvgVaultStore';
import { VaultSvgPreview } from './VaultSvgPreview';

const CATEGORIES: { id: VaultCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'characters', label: 'Characters' },
  { id: 'world', label: 'World' },
  { id: 'nature', label: 'Nature' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'fx', label: 'FX & Bubbles' },
];

const ORDERED_SECTION_CATEGORIES: Array<Exclude<VaultCategory, 'all'>> = [
  'characters',
  'world',
  'nature',
  'vehicles',
  'fx',
];

const EMOTIONS: { id: EmotionState; label: string }[] = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'smile', label: 'Smile' },
  { id: 'happy_laugh', label: 'Laugh' },
  { id: 'sad', label: 'Sad' },
  { id: 'crying', label: 'Crying' },
  { id: 'angry', label: 'Angry' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'thinking', label: 'Thinking' },
];

const STYLE_VARIANTS: { id: SvgStyleVariant; label: string; Icon: typeof Sun }[] = [
  { id: 'cutout', label: 'Cutout', Icon: Sun },
  { id: 'night', label: 'Night', Icon: Moon },
];

const FRAMINGS: { id: CharacterFraming; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'bust', label: 'Bust' },
  { id: 'avatar', label: 'Avatar' },
];

const EASE_APPLE = [0.22, 1, 0.36, 1] as const;

const AssetCard: React.FC<{
  item: VaultAssetItem;
  isSelected: boolean;
  styleVariant: SvgStyleVariant;
  emotion: EmotionState;
  bubbleText: string;
  onSelect: (id: string) => void;
}> = ({ item, isSelected, styleVariant, emotion, bubbleText, onSelect }) => {
  const frameHeightClass =
    item.category === 'characters'
      ? 'h-32'
      : item.category === 'world'
        ? 'h-28'
        : 'h-24';

  return (
    <motion.button
      layout
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 6 }}
      transition={{ duration: 0.22, ease: EASE_APPLE }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      type="button"
      onClick={() => onSelect(item.id)}
      className={`group flex cursor-pointer flex-col justify-between gap-2.5 rounded-[22px] p-3 text-left transition-colors ${
        isSelected
          ? 'border-2 border-[#1D1D1F] bg-white shadow-[0_12px_28px_rgba(29,29,31,0.09)]'
          : 'border-[1.5px] border-[#1D1D1F]/10 bg-white hover:border-[#1D1D1F]/35'
      }`}
    >
      <div
        className={`flex w-full items-center justify-center rounded-2xl bg-[#FBFBFD] p-2.5 ${frameHeightClass}`}
      >
        <VaultSvgPreview
          item={item}
          styleVariant={styleVariant}
          emotion={emotion}
          framing="full"
          facing="right"
          bubbleText={bubbleText}
          className="h-full w-full"
        />
      </div>

      <div className="flex w-full items-center justify-between gap-2 px-0.5">
        <span className="truncate font-display text-[13px] font-semibold text-[#1D1D1F]">
          {item.label}
        </span>
        <span className="shrink-0 rounded-full bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-semibold text-[#6E6E73]">
          {item.kind === 'character' ? '8 Expr' : `${item.viewBox[2]}×${item.viewBox[3]}`}
        </span>
      </div>
    </motion.button>
  );
};

export const SvgLibraryPage: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const category = useSvgVaultStore((s) => s.category);
  const search = useSvgVaultStore((s) => s.search);
  const selectedId = useSvgVaultStore((s) => s.selectedId);
  const styleVariant = useSvgVaultStore((s) => s.styleVariant);
  const emotion = useSvgVaultStore((s) => s.emotion);
  const framing = useSvgVaultStore((s) => s.framing);
  const facing = useSvgVaultStore((s) => s.facing);
  const bubbleText = useSvgVaultStore((s) => s.bubbleText);

  const setCategory = useSvgVaultStore((s) => s.setCategory);
  const setSearch = useSvgVaultStore((s) => s.setSearch);
  const setSelectedId = useSvgVaultStore((s) => s.setSelectedId);
  const setStyleVariant = useSvgVaultStore((s) => s.setStyleVariant);
  const setEmotion = useSvgVaultStore((s) => s.setEmotion);
  const setFraming = useSvgVaultStore((s) => s.setFraming);
  const toggleFacing = useSvgVaultStore((s) => s.toggleFacing);
  const setBubbleText = useSvgVaultStore((s) => s.setBubbleText);

  const allItems = useMemo(() => getAllVaultItems(), []);

  const counts = useMemo(() => {
    const map: Record<VaultCategory, number> = {
      all: allItems.length,
      characters: 0,
      world: 0,
      nature: 0,
      vehicles: 0,
      fx: 0,
    };
    for (const item of allItems) map[item.category] += 1;
    return map;
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [allItems, category, search]);

  const selectedItem =
    allItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? allItems[0];

  const isGroupedView = category === 'all' && search.trim() === '';
  const isBubble =
    selectedItem.id === 'fx_bubble_speech' || selectedItem.id === 'fx_bubble_thought';

  const getSvgString = () =>
    buildStandaloneVaultSvg(selectedItem, {
      styleVariant,
      emotion,
      framing,
      facing,
      bubbleText,
    });

  const handleCopySvg = async () => {
    await navigator.clipboard?.writeText(getSvgString());
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadSvg = () => {
    const svg = getSvgString();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const suffix =
      selectedItem.kind === 'character'
        ? `${emotion}-${framing}-${styleVariant}`
        : styleVariant;
    a.href = url;
    a.download = `${selectedItem.id}-${suffix}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: EASE_APPLE }}
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-2 pb-16 sm:px-6"
    >
      {/* Top Category & Filter Toolbar */}
      <div className="sticky top-[82px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border-[1.5px] border-[#1D1D1F]/10 bg-white/92 p-3 shadow-[0_12px_32px_rgba(29,29,31,0.06)] backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active ? 'text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="library-cat-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#1D1D1F]"
                  />
                )}
                <span className="relative z-10">
                  {cat.label} ({counts[cat.id]})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          {/* Global Reusable Style Mode Toggle: Cutout vs Night */}
          <div className="flex items-center gap-1 rounded-full bg-[#F5F5F7] p-1">
            {STYLE_VARIANTS.map(({ id, label, Icon }) => {
              const active = styleVariant === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStyleVariant(id)}
                  className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active ? 'text-[#1D1D1F]' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="library-style-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E73]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SVGs..."
              className="w-full rounded-full border border-[#1D1D1F]/10 bg-[#F5F5F7] py-1.5 pr-8 pl-8 text-xs font-medium text-[#1D1D1F] placeholder:text-[#6E6E73] focus:border-[#1D1D1F] focus:bg-white focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[#6E6E73] hover:text-[#1D1D1F]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content: Category-Wise Proper Viewing + Sticky Inspector */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_380px]">
        {/* Left: Category Sections or Filtered Grid */}
        <div className="flex flex-col gap-8">
          <AnimatePresence mode="wait">
            {isGroupedView ? (
              <motion.div
                key="grouped-sections"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_APPLE }}
                className="flex flex-col gap-9"
              >
                {ORDERED_SECTION_CATEGORIES.map((catKey) => {
                  const sectionItems = allItems.filter((i) => i.category === catKey);
                  const meta = CATEGORY_META[catKey];
                  return (
                    <section key={catKey} className="flex flex-col gap-3.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                        <div className="flex items-baseline gap-2.5">
                          <h2 className="font-display text-xl font-semibold text-[#1D1D1F] sm:text-2xl">
                            {meta.title}
                          </h2>
                          <span className="rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-xs font-bold text-[#1D1D1F]">
                            {sectionItems.length}
                          </span>
                        </div>
                        <span className="font-hand text-[15px] text-[#6E6E73]">{meta.note}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                        {sectionItems.map((item) => (
                          <AssetCard
                            key={item.id}
                            item={item}
                            isSelected={item.id === selectedItem.id}
                            styleVariant={styleVariant}
                            emotion={emotion}
                            bubbleText={bubbleText}
                            onSelect={setSelectedId}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key={`filtered-${category}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE_APPLE }}
                className="flex flex-col gap-4"
              >
                {category !== 'all' && (
                  <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="font-display text-2xl font-semibold text-[#1D1D1F]">
                        {CATEGORY_META[category].title}
                      </h2>
                      <span className="rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-xs font-bold text-[#1D1D1F]">
                        {filteredItems.length}
                      </span>
                    </div>
                    <span className="font-hand text-[15px] text-[#6E6E73]">
                      {CATEGORY_META[category].note}
                    </span>
                  </div>
                )}

                <motion.div
                  layout
                  className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredItems.map((item) => (
                      <AssetCard
                        key={item.id}
                        item={item}
                        isSelected={item.id === selectedItem.id}
                        styleVariant={styleVariant}
                        emotion={emotion}
                        bubbleText={bubbleText}
                        onSelect={setSelectedId}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>

                {filteredItems.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center gap-3 rounded-[26px] border-[1.5px] border-[#1D1D1F]/10 bg-white py-16 text-center"
                  >
                    <p className="font-display text-base font-semibold text-[#1D1D1F]">
                      No SVGs found for &ldquo;{search}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('all');
                        setSearch('');
                      }}
                      className="cursor-pointer rounded-full border-[1.5px] border-[#1D1D1F]/15 bg-[#FBFBFD] px-4 py-1.5 text-xs font-semibold text-[#1D1D1F] hover:border-[#1D1D1F]"
                    >
                      Show all 36 SVGs
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Sticky Reusable Versions & Expressions Inspector */}
        <aside className="sticky top-[154px] flex flex-col gap-4 rounded-[28px] border-[1.5px] border-[#1D1D1F]/12 bg-white p-5 shadow-[0_18px_42px_rgba(29,29,31,0.06)]">
          {/* Selected Asset Title */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-semibold text-[#1D1D1F]">
                {selectedItem.label}
              </h3>
              <p className="truncate text-[11.5px] font-medium text-[#6E6E73]">
                {selectedItem.id} · {selectedItem.viewBox[2]}×{selectedItem.viewBox[3]}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleFacing}
              title="Flip horizontal"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#1D1D1F]/15 bg-[#FBFBFD] px-3 py-1 text-[11px] font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              {facing === 'right' ? 'Right' : 'Left'}
            </button>
          </div>

          {/* Clean Light Stage with Enter/Exit Asset Transition */}
          <div className="relative flex h-52 items-center justify-center overflow-hidden rounded-3xl border border-[#1D1D1F]/10 bg-[#FBFBFD] p-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedItem.id}-${selectedItem.kind === 'character' ? framing : 'full'}`}
                initial={{ opacity: 0, scale: 0.94, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_APPLE }}
                className="flex h-44 w-full items-center justify-center"
              >
                <VaultSvgPreview
                  item={selectedItem}
                  styleVariant={styleVariant}
                  emotion={emotion}
                  framing={selectedItem.kind === 'character' ? framing : 'full'}
                  facing={facing}
                  bubbleText={bubbleText}
                  className="h-44 w-full max-w-[240px]"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Reusable Style Version: Cutout vs Night */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
              Style Version
            </span>
            <div className="flex gap-1 rounded-full bg-[#F5F5F7] p-1">
              {STYLE_VARIANTS.map(({ id, label, Icon }) => {
                const active = styleVariant === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStyleVariant(id)}
                    className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active ? 'text-[#1D1D1F]' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="inspector-style-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Character Crop + 8 Live Expressions (smooth enter/exit) */}
          <AnimatePresence initial={false}>
            {selectedItem.kind === 'character' && selectedItem.character && (
              <motion.div
                key="character-controls"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: EASE_APPLE }}
                className="flex flex-col gap-3 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                    Crop Cut
                  </span>
                  <div className="flex gap-1 rounded-full bg-[#F5F5F7] p-1">
                    {FRAMINGS.map((fr) => {
                      const active = framing === fr.id;
                      return (
                        <button
                          key={fr.id}
                          type="button"
                          onClick={() => setFraming(fr.id)}
                          className={`relative cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                            active ? 'text-[#1D1D1F]' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="inspector-crop-pill"
                              transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-white shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{fr.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                      Expressions (8)
                    </span>
                    <span className="font-hand text-[13px] text-[#6E6E73]">
                      Click to switch face
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EMOTIONS.map((em) => {
                      const active = emotion === em.id;
                      return (
                        <motion.button
                          key={em.id}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={() => setEmotion(em.id)}
                          className={`flex cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-2xl p-1.5 transition ${
                            active
                              ? 'border-2 border-[#1D1D1F] bg-[#F5F5F7]'
                              : 'border border-[#1D1D1F]/10 bg-[#FBFBFD] hover:border-[#1D1D1F]/35'
                          }`}
                        >
                          <VaultSvgPreview
                            item={selectedItem}
                            styleVariant={styleVariant}
                            emotion={em.id}
                            framing="avatar"
                            facing="right"
                            className="h-10 w-10 rounded-xl bg-white"
                          />
                          <span className="font-display text-[10.5px] font-semibold text-[#1D1D1F]">
                            {em.label}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bubble Copy Editor (only when speech or thought bubble is selected) */}
          <AnimatePresence initial={false}>
            {isBubble && (
              <motion.div
                key="bubble-controls"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: EASE_APPLE }}
                className="flex flex-col gap-1.5 overflow-hidden"
              >
                <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                  Bubble Text
                </span>
                <input
                  type="text"
                  value={bubbleText}
                  onChange={(e) => setBubbleText(e.target.value)}
                  placeholder="Write inside bubble..."
                  className="w-full rounded-2xl border border-[#1D1D1F]/15 bg-[#FBFBFD] px-3.5 py-2 font-hand text-base text-[#1D1D1F] focus:border-[#1D1D1F] focus:bg-white focus:outline-none"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean Reusable Export Bar */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#1D1D1F]/15 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.15 }}
                    className="inline-flex items-center gap-1.5 text-[#34C759]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Copied SVG
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.15 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy SVG
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_18px_rgba(29,29,31,0.16)] transition hover:bg-[#2C2C2E]"
            >
              <Download className="h-3.5 w-3.5" />
              Save .SVG
            </button>
          </div>
        </aside>
      </div>
    </motion.div>
  );
};
