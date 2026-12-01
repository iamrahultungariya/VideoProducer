import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FlipHorizontal2,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  computeCharacterViewBox,
  type CharacterFraming,
} from '../../engine/expressionPaths';
import { FaceExpressionOverlay } from '../../engine/CharacterRig';
import {
  buildStandaloneVaultSvg,
  getAllVaultItems,
  resolveVariantColors,
  VAULT_FONTS,
  VAULT_PASTEL_SWATCHES,
  type SvgStyleVariant,
  type VaultAssetItem,
  type VaultCategory,
  type VaultFontId,
} from '../../registry/vaultCatalog';
import type { EmotionState } from '../../schema/story.schema';
import { useStoryStore } from '../useStoryStore';
import { useSvgVaultStore, type StageBackdrop } from '../useSvgVaultStore';

const CATEGORIES: { id: VaultCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'characters', label: 'Characters' },
  { id: 'world', label: 'World' },
  { id: 'nature', label: 'Nature' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'fx', label: 'FX & Bubbles' },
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

const STYLE_VARIANTS: { id: SvgStyleVariant; label: string }[] = [
  { id: 'cutout', label: 'Cutout' },
  { id: 'linework', label: 'Linework' },
  { id: 'night', label: 'Night' },
  { id: 'pastel', label: 'Pastel' },
];

const FRAMINGS: { id: CharacterFraming; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'bust', label: 'Bust' },
  { id: 'avatar', label: 'Avatar' },
];

const BACKDROPS: { id: StageBackdrop; label: string }[] = [
  { id: 'dots', label: 'Dots' },
  { id: 'paper', label: 'Paper' },
  { id: 'checker', label: 'Alpha' },
  { id: 'night', label: 'Dark' },
];

const VaultSvgPreview: React.FC<{
  item: VaultAssetItem;
  styleVariant: SvgStyleVariant;
  pastelFill: string;
  emotion: EmotionState;
  framing: CharacterFraming;
  facing: 'left' | 'right';
  fontId: VaultFontId;
  bubbleText: string;
  className?: string;
}> = ({
  item,
  styleVariant,
  pastelFill,
  emotion,
  framing,
  facing,
  fontId,
  bubbleText,
  className,
}) => {
  const { ink, backingFill, showBacking } = resolveVariantColors(styleVariant, pastelFill);
  const vb =
    item.kind === 'character' && item.character
      ? computeCharacterViewBox(item.character, framing)
      : item.viewBox;

  const [vx, vy, vw, vh] = vb;
  const isBubble = item.id === 'fx_bubble_speech' || item.id === 'fx_bubble_thought';

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className ?? ''}`}
      style={{
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
      }}
    >
      <svg
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        overflow="hidden"
        className="h-full w-full overflow-hidden"
      >
        {item.kind === 'character' && item.character && (
          <>
            {showBacking && (
              <>
                {item.character.armLeftBackingPath && (
                  <path d={item.character.armLeftBackingPath} fill={backingFill} />
                )}
                <path d={item.character.backingPath} fill={backingFill} />
                {item.character.armRightBackingPath && (
                  <path d={item.character.armRightBackingPath} fill={backingFill} />
                )}
              </>
            )}
            {item.character.armLeftPath && (
              <path d={item.character.armLeftPath} fill={ink} fillRule="evenodd" />
            )}
            <path d={item.character.bodyPath} fill={ink} fillRule="evenodd" />
            {item.character.armRightPath && (
              <path d={item.character.armRightPath} fill={ink} fillRule="evenodd" />
            )}
            <FaceExpressionOverlay
              asset={item.character}
              emotion={emotion}
              isBlinking={false}
              mouthOpenAmount={0}
              frame={14}
              ink={ink}
              backingFill={showBacking ? backingFill : '#FFFFFF'}
            />
          </>
        )}

        {item.kind === 'vehicle' && item.vehicle && (
          <>
            {showBacking && <path d={item.vehicle.backingPath} fill={backingFill} />}
            <path d={item.vehicle.chassisPath} fill={ink} fillRule="evenodd" />
            <path d={item.vehicle.wheelRearPath} fill={ink} fillRule="evenodd" />
            <path d={item.vehicle.wheelFrontPath} fill={ink} fillRule="evenodd" />
          </>
        )}

        {item.kind === 'sun' && item.sun && (
          <>
            {showBacking && <path d={item.sun.backingPath} fill={backingFill} />}
            <path d={item.sun.corePath} fill={ink} fillRule="evenodd" />
            <path d={item.sun.raysPath} fill={ink} fillRule="evenodd" />
          </>
        )}

        {item.kind === 'dog' && item.dog && (
          <>
            {showBacking && <path d={item.dog.backingPath} fill={backingFill} />}
            <path d={item.dog.bodyPath} fill={ink} fillRule="evenodd" />
            <path d={item.dog.tailPath} fill={ink} fillRule="evenodd" />
          </>
        )}

        {item.kind === 'simple' && item.simple && (
          <>
            {showBacking && <path d={item.simple.backingPath} fill={backingFill} />}
            <path d={item.simple.path} fill={ink} fillRule="evenodd" />
          </>
        )}
      </svg>

      {isBubble && bubbleText.trim() && (
        <div
          className="pointer-events-none absolute inset-x-[16%] top-[18%] bottom-[34%] flex items-center justify-center text-center leading-tight font-semibold"
          style={{
            fontFamily: VAULT_FONTS[fontId].family,
            color: ink,
            transform: facing === 'left' ? 'scaleX(-1)' : undefined,
            fontSize: 'clamp(12px, 1.4vw, 20px)',
          }}
        >
          {bubbleText}
        </div>
      )}
    </div>
  );
};

export const SvgVaultSection: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const category = useSvgVaultStore((s) => s.category);
  const search = useSvgVaultStore((s) => s.search);
  const selectedId = useSvgVaultStore((s) => s.selectedId);
  const styleVariant = useSvgVaultStore((s) => s.styleVariant);
  const pastelFill = useSvgVaultStore((s) => s.pastelFill);
  const emotion = useSvgVaultStore((s) => s.emotion);
  const framing = useSvgVaultStore((s) => s.framing);
  const facing = useSvgVaultStore((s) => s.facing);
  const backdrop = useSvgVaultStore((s) => s.backdrop);
  const fontId = useSvgVaultStore((s) => s.fontId);
  const bubbleText = useSvgVaultStore((s) => s.bubbleText);

  const setCategory = useSvgVaultStore((s) => s.setCategory);
  const setSearch = useSvgVaultStore((s) => s.setSearch);
  const setSelectedId = useSvgVaultStore((s) => s.setSelectedId);
  const setStyleVariant = useSvgVaultStore((s) => s.setStyleVariant);
  const setPastelFill = useSvgVaultStore((s) => s.setPastelFill);
  const setEmotion = useSvgVaultStore((s) => s.setEmotion);
  const setFraming = useSvgVaultStore((s) => s.setFraming);
  const toggleFacing = useSvgVaultStore((s) => s.toggleFacing);
  const setBackdrop = useSvgVaultStore((s) => s.setBackdrop);
  const setFontId = useSvgVaultStore((s) => s.setFontId);
  const setBubbleText = useSvgVaultStore((s) => s.setBubbleText);
  const setWorkspaceView = useSvgVaultStore((s) => s.setWorkspaceView);

  const activeSceneId = useStoryStore((s) => s.activeSceneId);
  const addCharacter = useStoryStore((s) => s.addCharacter);
  const addProp = useStoryStore((s) => s.addProp);
  const addVehicle = useStoryStore((s) => s.addVehicle);
  const addBubble = useStoryStore((s) => s.addBubble);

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

  const getSvgString = () =>
    buildStandaloneVaultSvg(selectedItem, {
      styleVariant,
      pastelFill,
      emotion,
      framing,
      facing,
      fontId,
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

  const handleSendToStudio = () => {
    if (selectedItem.kind === 'character') {
      addCharacter(activeSceneId, selectedItem.id, {
        emotion,
        facing,
        tintFill:
          styleVariant === 'pastel'
            ? pastelFill
            : styleVariant === 'night'
              ? '#232326'
              : undefined,
      });
    } else if (selectedItem.kind === 'vehicle') {
      addVehicle(activeSceneId, selectedItem.id);
    } else if (selectedItem.category === 'fx') {
      addBubble(
        activeSceneId,
        selectedItem.id as
          | 'fx_bubble_speech'
          | 'fx_bubble_thought'
          | 'fx_loop_arrow'
          | 'fx_sparkles'
          | 'fx_music_notes',
        bubbleText,
      );
    } else if (selectedItem.category === 'world' || selectedItem.id === 'nature_03_potted_plant') {
      addProp(activeSceneId, selectedItem.id);
    }
    setWorkspaceView('studio');
  };

  const backdropClass =
    backdrop === 'dots'
      ? 'vault-dot-grid'
      : backdrop === 'checker'
        ? 'vault-checker-grid'
        : backdrop === 'night'
          ? 'bg-[#1C1C1E]'
          : 'bg-white';

  const canSendToStudio =
    selectedItem.kind === 'character' ||
    selectedItem.kind === 'vehicle' ||
    selectedItem.category === 'fx' ||
    selectedItem.category === 'world' ||
    selectedItem.id === 'nature_03_potted_plant';

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 font-sans text-[#1D1D1F]">
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1.28fr_0.92fr]">
        {/* Left: Searchable All-36 SVG Cutout Grid */}
        <div className="flex min-h-0 flex-col rounded-[26px] border border-[#1D1D1F]/10 bg-white p-4 shadow-[0_14px_36px_rgba(0,0,0,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#1D1D1F] bg-[#FFF8E7]">
                <Sparkles className="h-4 w-4 text-[#1D1D1F]" />
              </span>
              <div>
                <h2 className="font-display text-[18px] leading-tight font-semibold tracking-tight text-[#1D1D1F]">
                  SVG &amp; Character Vault
                </h2>
                <p className="text-[11.5px] font-medium text-[#6E6E73]">
                  All {allItems.length} monoline vector cutouts, expressions &amp; reusable styles
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-60">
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

          {/* Rounded Category Pills */}
          <div className="flex flex-wrap gap-1.5 pb-3">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-[1.5px] border-[#1D1D1F] bg-[#1D1D1F] text-white shadow-sm'
                      : 'border border-[#1D1D1F]/10 bg-[#F5F5F7] text-[#6E6E73] hover:border-[#1D1D1F]/30 hover:text-[#1D1D1F]'
                  }`}
                >
                  {cat.label} ({counts[cat.id]})
                </button>
              );
            })}
          </div>

          {/* Gallery Cards */}
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item) => {
              const isSelected = item.id === selectedItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`group flex cursor-pointer flex-col items-center justify-between gap-2 rounded-[20px] p-2.5 text-left transition ${
                    isSelected
                      ? 'border-2 border-[#1D1D1F] bg-[#FBFBFD] shadow-[0_10px_22px_rgba(29,29,31,0.09)]'
                      : 'border-[1.5px] border-[#1D1D1F]/10 bg-white hover:-translate-y-0.5 hover:border-[#1D1D1F]/35'
                  }`}
                >
                  <div
                    className={`flex h-24 w-full items-center justify-center rounded-2xl p-2 ${
                      styleVariant === 'night' ? 'bg-[#1C1C1E]' : 'vault-dot-grid'
                    }`}
                  >
                    <VaultSvgPreview
                      item={item}
                      styleVariant={styleVariant}
                      pastelFill={pastelFill}
                      emotion={emotion}
                      framing="full"
                      facing="right"
                      fontId={fontId}
                      bubbleText={bubbleText}
                      className="h-20 w-full"
                    />
                  </div>
                  <div className="flex w-full items-center justify-between gap-1 px-0.5">
                    <span className="truncate font-display text-[12px] font-semibold text-[#1D1D1F]">
                      {item.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-semibold text-[#6E6E73]">
                      {item.kind === 'character' ? '8 Expr' : item.category}
                    </span>
                  </div>
                </button>
              );
            })}

            {filteredItems.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center gap-2 py-12 text-center">
                <p className="font-display text-sm font-semibold text-[#1D1D1F]">
                  No SVGs match &ldquo;{search}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setSearch('');
                  }}
                  className="cursor-pointer rounded-full border border-[#1D1D1F]/15 bg-[#F5F5F7] px-3 py-1 text-xs font-semibold text-[#1D1D1F]"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Reusable Versions, Expressions, Fonts & Export Inspector */}
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-[26px] border border-[#1D1D1F]/10 bg-white p-4 shadow-[0_14px_36px_rgba(0,0,0,0.06)]">
          {/* Header + Backdrop Pills */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate font-display text-[17px] font-semibold text-[#1D1D1F]">
                {selectedItem.label}
              </div>
              <div className="truncate text-[11px] font-medium text-[#6E6E73]">
                {selectedItem.id} · {selectedItem.viewBox[2]}×{selectedItem.viewBox[3]}
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-full bg-[#F5F5F7] p-1">
              {BACKDROPS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBackdrop(bg.id)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    backdrop === bg.id
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Stage */}
          <div
            className={`relative flex h-44 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-[1.5px] border-[#1D1D1F]/12 p-3 ${backdropClass}`}
          >
            <VaultSvgPreview
              item={selectedItem}
              styleVariant={styleVariant}
              pastelFill={pastelFill}
              emotion={emotion}
              framing={selectedItem.kind === 'character' ? framing : 'full'}
              facing={facing}
              fontId={fontId}
              bubbleText={bubbleText}
              className="h-36 w-full max-w-[240px]"
            />

            <button
              type="button"
              onClick={toggleFacing}
              title="Flip horizontal"
              className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#1D1D1F]/15 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#1D1D1F] shadow-xs backdrop-blur-sm hover:border-[#1D1D1F]"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              {facing === 'right' ? 'Right' : 'Left'}
            </button>
          </div>

          {/* Reusable Style Versions */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                Reusable Style Version
              </span>
              <div className="flex items-center gap-1.5">
                {VAULT_PASTEL_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    title={sw.label}
                    onClick={() => setPastelFill(sw.fill)}
                    className={`h-5 w-5 cursor-pointer rounded-full border transition ${
                      styleVariant === 'pastel' && pastelFill === sw.fill
                        ? 'scale-110 border-2 border-[#1D1D1F]'
                        : 'border-[#1D1D1F]/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.fill }}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[#F5F5F7] p-1">
              {STYLE_VARIANTS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setStyleVariant(v.id)}
                  className={`cursor-pointer rounded-xl py-1.5 text-xs font-semibold transition ${
                    styleVariant === v.id
                      ? 'border border-[#1D1D1F]/15 bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {/* Character Framing & 8 Expressions Strip */}
          {selectedItem.kind === 'character' && selectedItem.character && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                  Crop Version
                </span>
                <div className="flex gap-1 rounded-full bg-[#F5F5F7] p-1">
                  {FRAMINGS.map((fr) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => setFraming(fr.id)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        framing === fr.id
                          ? 'bg-white text-[#1D1D1F] shadow-xs'
                          : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                      }`}
                    >
                      {fr.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                  Expressions (8 Live States)
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {EMOTIONS.map((em) => {
                    const active = emotion === em.id;
                    return (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => setEmotion(em.id)}
                        className={`flex cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-2xl p-1.5 transition ${
                          active
                            ? 'border-2 border-[#1D1D1F] bg-[#FFF8E7]'
                            : 'border border-[#1D1D1F]/10 bg-[#FBFBFD] hover:border-[#1D1D1F]/35'
                        }`}
                      >
                        <VaultSvgPreview
                          item={selectedItem}
                          styleVariant={styleVariant}
                          pastelFill={pastelFill}
                          emotion={em.id}
                          framing="avatar"
                          facing="right"
                          fontId={fontId}
                          bubbleText=""
                          className="h-10 w-10 rounded-xl bg-white/80"
                        />
                        <span className="font-display text-[10.5px] font-semibold text-[#1D1D1F]">
                          {em.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Character-Matched Fonts & Bubble Typography */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#1D1D1F]/10 bg-[#FBFBFD] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-[#6E6E73] uppercase">
                Character-Matched Fonts
              </span>
              <span className="text-[11px] font-medium text-[#6E6E73]">
                {VAULT_FONTS[fontId].vibe}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(VAULT_FONTS) as VaultFontId[]).map((fid) => {
                const active = fontId === fid;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => setFontId(fid)}
                    style={{ fontFamily: VAULT_FONTS[fid].family }}
                    className={`cursor-pointer rounded-xl px-2 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[1.5px] border-[#1D1D1F] bg-white text-[#1D1D1F] shadow-xs'
                        : 'border border-[#1D1D1F]/10 bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    {VAULT_FONTS[fid].name.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={bubbleText}
              onChange={(e) => setBubbleText(e.target.value)}
              placeholder="Preview font in bubble / label..."
              style={{ fontFamily: VAULT_FONTS[fontId].family }}
              className="w-full rounded-xl border border-[#1D1D1F]/12 bg-white px-3 py-1.5 text-sm font-medium text-[#1D1D1F] focus:border-[#1D1D1F] focus:outline-none"
            />
          </div>

          {/* Reusable Export & Studio Handoff Bar */}
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#1D1D1F]/15 bg-white px-3 py-2 text-xs font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#34C759]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied SVG' : 'Copy SVG'}
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#1D1D1F]/15 bg-white px-3 py-2 text-xs font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
            >
              <Download className="h-3.5 w-3.5" />
              Save .SVG
            </button>

            {canSendToStudio && (
              <button
                type="button"
                onClick={handleSendToStudio}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#007AFF] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(0,122,255,0.28)] transition hover:bg-[#0066D6]"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Add to Story Scene
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
