import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowRight, Home, Layers, Sparkles, Volume2 } from 'lucide-react';
import { useSvgVaultStore } from './useSvgVaultStore';
import { AudioStudioPage } from './components/AudioStudioPage';
import { HeroLandingPage } from './components/HeroLandingPage';
import { SvgLibraryPage } from './components/SvgLibraryPage';

export const StudioApp: React.FC = () => {
  const activePage = useSvgVaultStore((s) => s.activePage);
  const setActivePage = useSvgVaultStore((s) => s.setActivePage);
  const openLibraryCategory = useSvgVaultStore((s) => s.openLibraryCategory);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full bg-[#FBFBFD] font-sans text-[#1D1D1F]">
        {/* Sticky Floating Rounded Navbar */}
        <div className="sticky top-0 z-30 px-4 pt-3 pb-2 sm:px-6">
          <header className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 rounded-full border-[1.5px] border-[#1D1D1F]/10 bg-white/85 px-4 shadow-[0_10px_30px_rgba(29,29,31,0.05)] backdrop-blur-md">
            {/* Brand */}
            <button
              type="button"
              onClick={() => setActivePage('home')}
              className="flex cursor-pointer items-center gap-2.5"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#1D1D1F] bg-white">
                <Sparkles className="h-4 w-4 text-[#1D1D1F]" />
              </span>
              <span className="font-display text-[16px] font-semibold tracking-tight text-[#1D1D1F]">
                Monoline SVG
              </span>
              <span className="hidden rounded-full bg-[#F5F5F7] px-2.5 py-0.5 font-hand text-[13px] text-[#6E6E73] sm:inline-block">
                36 cutouts
              </span>
            </button>

            {/* Center Page Switcher with Framer Motion layoutId */}
            <nav className="flex items-center gap-1 rounded-full bg-[#F5F5F7] p-1">
              <button
                type="button"
                onClick={() => setActivePage('home')}
                className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activePage === 'home' ? 'text-[#1D1D1F]' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {activePage === 'home' && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-xs"
                  />
                )}
                <Home className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Home</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('library')}
                className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activePage === 'library'
                    ? 'text-[#1D1D1F]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {activePage === 'library' && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-xs"
                  />
                )}
                <Layers className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">SVG Library</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('audio')}
                className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activePage === 'audio'
                    ? 'text-[#1D1D1F]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {activePage === 'audio' && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-xs"
                  />
                )}
                <Volume2 className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Voices &amp; SFX</span>
              </button>
            </nav>

            {/* Right Contextual CTA */}
            <div className="hidden sm:block">
              {activePage === 'home' ? (
                <button
                  type="button"
                  onClick={() => openLibraryCategory('all')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1D1D1F] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2C2C2E]"
                >
                  Open Library
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActivePage('home')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1D1D1F]/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#1D1D1F] transition hover:border-[#1D1D1F]"
                >
                  Overview
                </button>
              )}
            </div>
          </header>
        </div>

        {/* Page Transitions: Proper Enter & Exit */}
        <main>
          <AnimatePresence mode="wait">
            {activePage === 'home' ? (
              <HeroLandingPage key="page-home" />
            ) : activePage === 'library' ? (
              <SvgLibraryPage key="page-library" />
            ) : (
              <AudioStudioPage key="page-audio" />
            )}
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
};
