import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Mic, Pause, Play, Sparkles, Volume2 } from 'lucide-react';
import { getAllVaultItems } from '../../registry/vaultCatalog';
import audioCatalogData from '../audioCatalog.json';
import { useSvgVaultStore } from '../useSvgVaultStore';
import { VaultSvgPreview } from './VaultSvgPreview';

export interface AudioVariantSpec {
  id: string;
  label: string;
  audioUrl: string;
  durationSec: number;
  pitchInfo: string;
  toneInfo: string;
  expressionInfo: string;
}

export interface AudioCatalogItem {
  id: string;
  name: string;
  assetId: string;
  category: 'character' | 'sfx';
  role: string;
  scenes: string;
  sampleText: string;
  variants: AudioVariantSpec[];
}

const CATALOG = audioCatalogData as AudioCatalogItem[];

type FilterTab = 'all' | 'character' | 'sfx';

export const AudioStudioPage: React.FC = () => {
  const selectedAudioVariants = useSvgVaultStore((s) => s.selectedAudioVariants);
  const selectAudioVariant = useSvgVaultStore((s) => s.selectAudioVariant);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [copiedJson, setCopiedJson] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const vaultMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getAllVaultItems>[number]>();
    for (const item of getAllVaultItems()) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  useEffect(() => {
    const el = new Audio();
    audioRef.current = el;

    const onTimeUpdate = () => {
      if (el.duration > 0) {
        setProgress(el.currentTime / el.duration);
      }
    };
    const onEnded = () => {
      setPlayingId(null);
      setProgress(0);
    };

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('ended', onEnded);
    return () => {
      el.pause();
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = (variant: AudioVariantSpec) => {
    const el = audioRef.current;
    if (!el) return;

    if (playingId === variant.id) {
      el.pause();
      setPlayingId(null);
      return;
    }

    el.src = variant.audioUrl;
    el.currentTime = 0;
    setProgress(0);
    setPlayingId(variant.id);
    void el.play().catch(() => {
      setPlayingId(null);
    });
  };

  const filteredItems = useMemo(() => {
    if (filter === 'all') return CATALOG;
    return CATALOG.filter((item) => item.category === filter);
  }, [filter]);

  const lockedCount = useMemo(
    () => CATALOG.filter((item) => Boolean(selectedAudioVariants[item.id])).length,
    [selectedAudioVariants]
  );

  const handleCopySelections = () => {
    const summary = CATALOG.map((item) => {
      const chosenId = selectedAudioVariants[item.id] ?? item.variants[0]?.id;
      const chosen = item.variants.find((v) => v.id === chosenId) ?? item.variants[0];
      return {
        id: item.id,
        name: item.name,
        category: item.category,
        selectedVariantId: chosen?.id,
        selectedLabel: chosen?.label,
        audioUrl: chosen?.audioUrl,
      };
    });
    void navigator.clipboard.writeText(JSON.stringify(summary, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-7xl px-4 pt-4 pb-20 sm:px-6"
    >
      {/* Hero Header */}
      <section className="mb-8 rounded-3xl border-[1.5px] border-[#1D1D1F]/10 bg-white p-6 shadow-[0_12px_32px_rgba(29,29,31,0.04)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-semibold text-[#1D1D1F]">
              <Volume2 className="h-3.5 w-3.5" />
              <span>"Bas 5 Minute Mein Pahuncha" — Audition Studio</span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1D1D1F] sm:text-3xl">
              Hindi Voices &amp; Sound Variants
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#6E6E73]">
              Har character aur sound-making thing ke 3 designed variants (&le;10s) suno aur apna{' '}
              <span className="font-semibold text-[#1D1D1F]">All-Time Audio</span> lock karo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-[#1D1D1F]/10 bg-[#FBFBFD] px-4 py-2.5 text-xs">
              <span className="text-[#6E6E73]">Locked Choices: </span>
              <span className="font-semibold text-[#1D1D1F]">
                {lockedCount} / {CATALOG.length}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopySelections}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1D1D1F] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2C2C2E]"
            >
              {copiedJson ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedJson ? 'Copied Selections!' : 'Copy Locked JSON'}
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${CATALOG.length})` },
              {
                id: 'character',
                label: `Characters — Hindi Voices (${CATALOG.filter((c) => c.category === 'character').length})`,
              },
              {
                id: 'sfx',
                label: `Things, Creatures & Vehicles (${CATALOG.filter((c) => c.category === 'sfx').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-[#1D1D1F] text-white'
                  : 'bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {filteredItems.map((item) => {
          const vaultAsset = vaultMap.get(item.assetId);
          const lockedVariantId = selectedAudioVariants[item.id];

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border-[1.5px] border-[#1D1D1F]/10 bg-white p-5 shadow-[0_10px_28px_rgba(29,29,31,0.04)] sm:p-6"
            >
              {/* Card Header with SVG Preview */}
              <div className="mb-4 flex items-start gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1D1D1F]/10 bg-[#FBFBFD] p-1.5">
                  {vaultAsset ? (
                    <VaultSvgPreview
                      item={vaultAsset}
                      styleVariant="cutout"
                      emotion="smile"
                      framing="full"
                      facing="right"
                    />
                  ) : (
                    <Sparkles className="h-6 w-6 text-[#6E6E73]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D1D1F]">
                      {item.category === 'character' ? (
                        <Mic className="h-3 w-3" />
                      ) : (
                        <Volume2 className="h-3 w-3" />
                      )}
                      {item.category === 'character' ? 'Hindi Voice' : 'SFX'}
                    </span>
                    <span className="rounded-full border border-[#1D1D1F]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#6E6E73]">
                      {item.scenes}
                    </span>
                  </div>

                  <h2 className="mt-1.5 font-display text-lg font-semibold text-[#1D1D1F]">
                    {item.name}
                  </h2>
                  <p className="text-xs text-[#6E6E73]">{item.role}</p>
                </div>
              </div>

              {/* Sample Line / Description */}
              <div className="mb-4 rounded-2xl bg-[#F5F5F7]/80 px-3.5 py-2.5 text-xs text-[#1D1D1F]">
                <span className="font-semibold text-[#6E6E73]">
                  {item.category === 'character' ? 'Sample Hindi Line: ' : 'Sound Cue: '}
                </span>
                {item.sampleText}
              </div>

              {/* 3 Variants List */}
              <div className="space-y-2.5">
                {item.variants.map((variant) => {
                  const isPlaying = playingId === variant.id;
                  const isLocked = lockedVariantId === variant.id;

                  return (
                    <div
                      key={variant.id}
                      className={`relative overflow-hidden rounded-2xl border p-3 transition ${
                        isLocked
                          ? 'border-[#1D1D1F] bg-[#FBFBFD] shadow-xs'
                          : 'border-[#1D1D1F]/10 bg-white hover:border-[#1D1D1F]/25'
                      }`}
                    >
                      {/* Subtle playback progress bar */}
                      {isPlaying && (
                        <div
                          className="pointer-events-none absolute inset-y-0 left-0 bg-[#1D1D1F]/[0.05] transition-all duration-75"
                          style={{ width: `${Math.min(100, progress * 100)}%` }}
                        />
                      )}

                      <div className="relative flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <button
                            type="button"
                            onClick={() => togglePlay(variant)}
                            aria-label={isPlaying ? `Pause ${variant.label}` : `Play ${variant.label}`}
                            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                              isPlaying
                                ? 'bg-[#1D1D1F] text-white'
                                : 'border border-[#1D1D1F]/15 bg-white text-[#1D1D1F] hover:border-[#1D1D1F]'
                            }`}
                          >
                            {isPlaying ? (
                              <Pause className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="ml-0.5 h-3.5 w-3.5" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-xs font-semibold text-[#1D1D1F]">
                                {variant.label}
                              </span>
                              <span className="shrink-0 rounded-md bg-[#F5F5F7] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#6E6E73]">
                                {variant.durationSec.toFixed(1)}s
                              </span>
                            </div>

                            {/* Pitch / Tone / Expression metadata */}
                            <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-[#6E6E73]">
                              <span className="rounded-full bg-[#F5F5F7] px-2 py-0.5">
                                <strong className="font-medium text-[#1D1D1F]">Pitch:</strong>{' '}
                                {variant.pitchInfo}
                              </span>
                              <span className="rounded-full bg-[#F5F5F7] px-2 py-0.5">
                                <strong className="font-medium text-[#1D1D1F]">Tone:</strong>{' '}
                                {variant.toneInfo}
                              </span>
                              <span className="rounded-full bg-[#F5F5F7] px-2 py-0.5">
                                <strong className="font-medium text-[#1D1D1F]">Expr:</strong>{' '}
                                {variant.expressionInfo}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => selectAudioVariant(item.id, variant.id)}
                          className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                            isLocked
                              ? 'bg-[#1D1D1F] text-white'
                              : 'border border-[#1D1D1F]/15 bg-white text-[#1D1D1F] hover:border-[#1D1D1F]'
                          }`}
                        >
                          {isLocked ? (
                            <span className="inline-flex items-center gap-1">
                              <Check className="h-3 w-3" />
                              All-Time
                            </span>
                          ) : (
                            'Use This'
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
