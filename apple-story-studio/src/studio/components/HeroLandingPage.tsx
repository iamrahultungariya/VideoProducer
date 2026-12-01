import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, Users } from 'lucide-react';
import {
  CATEGORY_META,
  getAllVaultItems,
  type VaultCategory,
} from '../../registry/vaultCatalog';
import type { EmotionState } from '../../schema/story.schema';
import { useSvgVaultStore } from '../useSvgVaultStore';
import { VaultSvgPreview } from './VaultSvgPreview';

const HERO_MOODS: { id: EmotionState; label: string; quote: string }[] = [
  { id: 'smile', label: 'Smile', quote: 'Clean monoline magic!' },
  { id: 'happy_laugh', label: 'Laugh', quote: '8 live expressions!' },
  { id: 'surprised', label: 'Surprised', quote: 'Pure scalable SVGs!' },
  { id: 'thinking', label: 'Thinking', quote: 'Pick any crop cut...' },
];

const HERO_STATS = [
  { value: '36', label: 'Pure Vector SVGs' },
  { value: '8', label: 'Live Expressions' },
  { value: '3', label: 'Character Crops' },
  { value: '2', label: 'Cutout Ink Modes' },
];

const SHOWCASE_CATEGORIES: Array<Exclude<VaultCategory, 'all'>> = [
  'characters',
  'world',
  'nature',
  'vehicles',
  'fx',
];

const EASE_APPLE = [0.22, 1, 0.36, 1] as const;

export const HeroLandingPage: React.FC = () => {
  const heroMood = useSvgVaultStore((s) => s.heroMood);
  const setHeroMood = useSvgVaultStore((s) => s.setHeroMood);
  const openLibraryCategory = useSvgVaultStore((s) => s.openLibraryCategory);

  const allItems = useMemo(() => getAllVaultItems(), []);
  const byId = useMemo(
    () => Object.fromEntries(allItems.map((i) => [i.id, i])),
    [allItems],
  );

  const activeMoodObj = HERO_MOODS.find((m) => m.id === heroMood) ?? HERO_MOODS[0];

  const man = byId['character_01_turtleneck_man'];
  const woman = byId['character_02_long_wavy_woman'];
  const cap = byId['character_03_cap_glasses'];
  const dog = byId['nature_02_pet_dog'];
  const sun = byId['sun_01'];
  const cloud = byId['cloud_01'];
  const bubble = byId['fx_bubble_speech'];
  const sparkles = byId['fx_sparkles'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: EASE_APPLE }}
      className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 pt-4 pb-16 sm:px-6"
    >
      {/* Modern Hero Section */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-[34px] border-[1.5px] border-[#1D1D1F]/10 bg-white p-6 shadow-[0_18px_50px_rgba(29,29,31,0.05)] sm:p-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
        {/* Left Copy & Purposeful Stagger */}
        <div className="flex flex-col items-start gap-5">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.04, ease: EASE_APPLE }}
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#1D1D1F]/15 bg-[#FBFBFD] px-3.5 py-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#1D1D1F]" />
            <span className="font-hand text-[15px] leading-none font-normal text-[#1D1D1F]">
              Hand-drawn monoline vector kit · 36 SVGs
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.1, ease: EASE_APPLE }}
            className="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-[#1D1D1F] sm:text-5xl lg:text-[54px]"
          >
            Characters that{' '}
            <span className="relative inline-block">
              react
              <svg
                viewBox="0 0 140 14"
                className="absolute -bottom-1.5 left-0 w-full overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M2 9 Q 38 2, 72 8 T 138 6"
                  fill="none"
                  stroke="#007AFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            &amp; vector scenes built to reuse.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.16, ease: EASE_APPLE }}
            className="max-w-xl text-base leading-relaxed font-medium text-[#6E6E73] sm:text-[17px]"
          >
            Explore every hand-drawn character, building, vehicle, nature prop, and FX bubble in
            one clean light library. Switch expressions, crop cuts, and Day/Night cutouts — then
            copy or download pure SVGs in one click.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.22, ease: EASE_APPLE }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <button
              type="button"
              onClick={() => openLibraryCategory('all')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1D1D1F] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(29,29,31,0.18)] transition hover:-translate-y-0.5 hover:bg-[#2C2C2E]"
            >
              Browse All 36 SVGs
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => openLibraryCategory('characters')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#1D1D1F]/20 bg-white px-5 py-3 text-sm font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
            >
              <Users className="h-4 w-4" />
              Explore Characters
            </button>
          </motion.div>

          {/* Clean Proof Stats */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.28, ease: EASE_APPLE }}
            className="grid w-full grid-cols-2 gap-3 pt-3 sm:grid-cols-4"
          >
            {HERO_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#1D1D1F]/8 bg-[#FBFBFD] px-3.5 py-2.5"
              >
                <div className="font-display text-2xl font-semibold text-[#1D1D1F]">
                  {stat.value}
                </div>
                <div className="text-[11.5px] font-semibold text-[#6E6E73]">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right Interactive Character Stage */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.14, ease: EASE_APPLE }}
          className="flex flex-col gap-4 rounded-[28px] border-[1.5px] border-[#1D1D1F]/12 bg-[#FBFBFD] p-5"
        >
          <div className="relative flex h-[320px] items-end justify-center overflow-hidden rounded-[22px] border border-[#1D1D1F]/8 bg-white px-4 pt-6 pb-4 sm:h-[360px]">
            {/* Ambient Sky Accents */}
            {sun && (
              <div className="pointer-events-none absolute top-4 right-5 h-16 w-16 opacity-90">
                <VaultSvgPreview item={sun} className="h-full w-full" />
              </div>
            )}
            {cloud && (
              <div className="pointer-events-none absolute top-5 left-5 h-12 w-24 opacity-85">
                <VaultSvgPreview item={cloud} className="h-full w-full" />
              </div>
            )}
            {sparkles && (
              <div className="pointer-events-none absolute top-14 right-24 h-10 w-10 opacity-75">
                <VaultSvgPreview item={sparkles} className="h-full w-full" />
              </div>
            )}

            {/* Live Reacting Speech Bubble */}
            {bubble && (
              <div className="pointer-events-none absolute top-6 left-1/2 z-10 w-44 -translate-x-1/2 sm:w-48">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMoodObj.id}
                    initial={{ opacity: 0, y: 8, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                  >
                    <VaultSvgPreview
                      item={bubble}
                      bubbleText={activeMoodObj.quote}
                      className="h-28 w-full"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            {/* Ground Line */}
            <div className="pointer-events-none absolute right-6 bottom-4 left-6 h-[1.5px] rounded-full bg-[#1D1D1F]/12" />

            {/* Interactive Cast Lineup */}
            <div className="relative z-10 flex w-full items-end justify-center gap-2 sm:gap-4">
              {woman && (
                <motion.button
                  type="button"
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                  onClick={() => openLibraryCategory('characters', woman.id)}
                  title="Inspect Long Wavy Woman"
                  className="h-44 w-24 cursor-pointer sm:h-52 sm:w-28"
                >
                  <VaultSvgPreview
                    item={woman}
                    emotion={heroMood}
                    className="h-full w-full"
                  />
                </motion.button>
              )}

              {man && (
                <motion.button
                  type="button"
                  whileHover={{ y: -8 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                  onClick={() => openLibraryCategory('characters', man.id)}
                  title="Inspect Turtleneck Man"
                  className="h-48 w-24 cursor-pointer sm:h-56 sm:w-28"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={heroMood}
                      initial={{ scale: 0.97 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                      className="h-full w-full"
                    >
                      <VaultSvgPreview
                        item={man}
                        emotion={heroMood}
                        className="h-full w-full"
                      />
                    </motion.div>
                  </AnimatePresence>
                </motion.button>
              )}

              {cap && (
                <motion.button
                  type="button"
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                  onClick={() => openLibraryCategory('characters', cap.id)}
                  title="Inspect Cap & Glasses"
                  className="h-44 w-24 cursor-pointer sm:h-52 sm:w-28"
                >
                  <VaultSvgPreview
                    item={cap}
                    emotion={heroMood}
                    facing="left"
                    className="h-full w-full"
                  />
                </motion.button>
              )}

              {dog && (
                <motion.button
                  type="button"
                  whileHover={{ y: -4, rotate: -3 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                  onClick={() => openLibraryCategory('nature', dog.id)}
                  title="Inspect Pet Dog"
                  className="hidden h-20 w-20 cursor-pointer sm:block"
                >
                  <VaultSvgPreview item={dog} className="h-full w-full" />
                </motion.button>
              )}
            </div>
          </div>

          {/* Purposeful Mood Switcher: lets user test expressions right inside Hero */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="font-hand text-base text-[#6E6E73]">
              Try a live expression:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {HERO_MOODS.map((m) => {
                const active = heroMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHeroMood(m.id)}
                    className={`relative cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active ? 'text-white' : 'bg-white text-[#1D1D1F] hover:bg-[#F5F5F7]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-mood-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#1D1D1F]"
                      />
                    )}
                    <span className="relative z-10">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Category Preview Strip -> Routes directly into Page 2 Category View */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1D1D1F] sm:text-3xl">
              Browse by Category
            </h2>
            <p className="font-hand text-lg text-[#6E6E73]">
              Every character, building, nature piece, vehicle &amp; FX organized cleanly
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLibraryCategory('all')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1D1D1F]/15 bg-white px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
          >
            Open Full Library
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {SHOWCASE_CATEGORIES.map((cat, idx) => {
            const catItems = allItems.filter((i) => i.category === cat);
            const meta = CATEGORY_META[cat];
            const samples = catItems.slice(0, 2);

            return (
              <motion.button
                key={cat}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.08 + idx * 0.05, ease: EASE_APPLE }}
                whileHover={{ y: -4 }}
                onClick={() => openLibraryCategory(cat, catItems[0]?.id)}
                className="group flex cursor-pointer flex-col justify-between gap-4 rounded-[26px] border-[1.5px] border-[#1D1D1F]/10 bg-white p-4 text-left shadow-[0_10px_28px_rgba(29,29,31,0.04)] transition hover:border-[#1D1D1F]"
              >
                <div className="flex h-32 w-full items-center justify-center gap-2 rounded-2xl bg-[#FBFBFD] p-3">
                  {samples.map((sample) => (
                    <VaultSvgPreview
                      key={sample.id}
                      item={sample}
                      emotion="smile"
                      className="h-24 w-1/2"
                    />
                  ))}
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-semibold text-[#1D1D1F]">
                      {meta.title.split(' & ')[0]}
                    </span>
                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-bold text-[#1D1D1F]">
                      {catItems.length}
                    </span>
                  </div>
                  <span className="font-hand text-[14px] leading-snug text-[#6E6E73]">
                    {meta.note}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
};
