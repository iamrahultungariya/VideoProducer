import React, { useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { useStore } from 'zustand';
import { Undo2, Redo2, Download, Terminal, Check, Film, Smartphone, Monitor, Layers } from 'lucide-react';
import { APPLE_THEME } from '../theme/tokens';
import { STORY_TEMPLATES } from '../stories/templates';
import {
  StoryComposition,
  getStoryDurationInFrames,
} from '../compositions/StoryComposition';
import { useStoryStore } from './useStoryStore';
import { useSvgVaultStore } from './useSvgVaultStore';
import { AssetDrawer } from './components/AssetDrawer';
import { InspectorPanel } from './components/InspectorPanel';
import { TimelineBar } from './components/TimelineBar';
import { SvgVaultSection } from './components/SvgVaultSection';

export const StudioApp: React.FC = () => {
  const playerRef = useRef<PlayerRef>(null);
  const [copiedCli, setCopiedCli] = useState(false);

  const workspaceView = useSvgVaultStore((s) => s.workspaceView);
  const setWorkspaceView = useSvgVaultStore((s) => s.setWorkspaceView);

  const project = useStoryStore((s) => s.project);
  const aspect = useStoryStore((s) => s.aspect);
  const setAspect = useStoryStore((s) => s.setAspect);
  const loadProject = useStoryStore((s) => s.loadProject);

  const { undo, redo, pastStates, futureStates } = useStore(useStoryStore.temporal);

  const isShort = aspect === '9:16';
  const compWidth = isShort ? 1080 : 1920;
  const compHeight = isShort ? 1920 : 1080;
  const totalFrames = useMemo(() => getStoryDurationInFrames(project), [project]);

  const inputProps = useMemo(() => ({ project, isShort }), [project, isShort]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(inputProps, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}-${isShort ? '9x16' : '16x9'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCli = async () => {
    const compId = isShort ? 'Short9x16' : 'Story16x9';
    const file = `${project.id}-${isShort ? '9x16' : '16x9'}.json`;
    const cmd = `npx remotion render src/index.ts ${compId} out/${project.id}.mp4 --props=./${file}`;
    await navigator.clipboard?.writeText(cmd);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 1800);
  };

  return (
    <div
      style={{
        height: '100vh',
        width: '100vw',
        backgroundColor: APPLE_THEME.colors.canvasMuted,
        fontFamily: APPLE_THEME.typography.fontFamily,
        color: APPLE_THEME.colors.ink,
        display: 'flex',
        flexDirection: 'column',
        padding: 14,
        gap: 12,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Top Frosted Glass Bar */}
      <header
        style={{
          height: 56,
          backgroundColor: APPLE_THEME.colors.surfaceGlass,
          backdropFilter: 'blur(18px)',
          borderRadius: APPLE_THEME.radii.lg,
          border: `1px solid ${APPLE_THEME.colors.hairline}`,
          boxShadow: APPLE_THEME.shadows.card,
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: APPLE_THEME.colors.ink,
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Film size={16} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Apple Story Studio
            </div>
            <div style={{ fontSize: 11, color: APPLE_THEME.colors.inkSecondary }}>
              {project.title}
            </div>
          </div>

          {/* Workspace Switcher */}
          <div
            style={{
              marginLeft: 8,
              display: 'flex',
              gap: 4,
              padding: 3,
              borderRadius: 9999,
              backgroundColor: APPLE_THEME.colors.canvasMuted,
              border: `1px solid ${APPLE_THEME.colors.hairline}`,
            }}
          >
            <button
              type="button"
              onClick={() => setWorkspaceView('vault')}
              style={aspectBtnStyle(workspaceView === 'vault')}
            >
              <Layers size={13} />
              SVG Vault
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceView('studio')}
              style={aspectBtnStyle(workspaceView === 'studio')}
            >
              <Film size={13} />
              Story Studio
            </button>
          </div>

          {workspaceView === 'studio' && (
            <div
              style={{
                marginLeft: 8,
                display: 'flex',
                gap: 4,
                padding: 3,
                borderRadius: 12,
                backgroundColor: APPLE_THEME.colors.canvasMuted,
              }}
            >
              {STORY_TEMPLATES.map((tpl) => {
                const active = tpl.id === project.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => loadProject(tpl)}
                    style={{
                      border: 'none',
                      borderRadius: 9,
                      padding: '5px 10px',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      backgroundColor: active ? '#FFFFFF' : 'transparent',
                      color: active ? APPLE_THEME.colors.ink : APPLE_THEME.colors.inkSecondary,
                      boxShadow: active ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    {tpl.id === 'walk-run-talk-10s'
                      ? 'Walk/Run 10s'
                      : tpl.id === 'cafe-rain-smile-demo'
                        ? 'Cafe Story'
                        : tpl.id === 'wfh-creator-short'
                          ? 'Creator Short'
                          : 'City Rush'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Center Format Switcher (Story Studio only) */}
        {workspaceView === 'studio' && (
          <div
            style={{
              display: 'flex',
              gap: 4,
              padding: 3,
              borderRadius: 12,
              backgroundColor: APPLE_THEME.colors.canvasMuted,
            }}
          >
            <button
              type="button"
              onClick={() => setAspect('16:9')}
              style={aspectBtnStyle(aspect === '16:9')}
            >
              <Monitor size={13} />
              16:9 Story
            </button>
            <button
              type="button"
              onClick={() => setAspect('9:16')}
              style={aspectBtnStyle(aspect === '9:16')}
            >
              <Smartphone size={13} />
              9:16 Short
            </button>
          </div>
        )}

        {/* Right Actions */}
        {workspaceView === 'studio' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              disabled={pastStates.length === 0}
              onClick={() => undo()}
              title="Undo"
              style={circleBtnStyle(pastStates.length === 0)}
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              disabled={futureStates.length === 0}
              onClick={() => redo()}
              title="Redo"
              style={circleBtnStyle(futureStates.length === 0)}
            >
              <Redo2 size={14} />
            </button>

            <button type="button" onClick={handleCopyCli} style={secondaryBtnStyle}>
              {copiedCli ? <Check size={13} /> : <Terminal size={13} />}
              {copiedCli ? 'Copied CLI' : 'Copy Render CLI'}
            </button>

            <button type="button" onClick={handleExportJson} style={primaryBtnStyle}>
              <Download size={13} />
              Export JSON
            </button>
          </div>
        ) : (
          <div style={{ fontSize: 12, fontWeight: 600, color: APPLE_THEME.colors.inkSecondary }}>
            React + Tailwind v4 + Zustand
          </div>
        )}
      </header>

      {workspaceView === 'vault' ? (
        <SvgVaultSection />
      ) : (
        <>
          {/* Main 3-Column Workspace */}
          <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 12 }}>
            <AssetDrawer />

            {/* Center Live @remotion/player Stage */}
            <main
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#ECECEF',
                borderRadius: APPLE_THEME.radii.xl,
                border: `1px solid ${APPLE_THEME.colors.hairline}`,
                padding: 20,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: isShort ? undefined : '100%',
                  height: isShort ? '100%' : undefined,
                  maxWidth: isShort ? 'none' : 980,
                  aspectRatio: `${compWidth} / ${compHeight}`,
                  borderRadius: APPLE_THEME.radii.lg,
                  overflow: 'hidden',
                  boxShadow: APPLE_THEME.shadows.floating,
                  border: `1px solid ${APPLE_THEME.colors.hairline}`,
                  backgroundColor: '#FFFFFF',
                }}
              >
                <Player
                  ref={playerRef}
                  component={StoryComposition}
                  inputProps={inputProps}
                  durationInFrames={totalFrames}
                  fps={project.fps}
                  compositionWidth={compWidth}
                  compositionHeight={compHeight}
                  controls
                  loop
                  style={{
                    width: '100%',
                    height: '100%',
                  }}
                />
              </div>
            </main>

            <InspectorPanel />
          </div>

          {/* Bottom Timeline */}
          <TimelineBar onSelectSceneFrame={(f) => playerRef.current?.seekTo(f)} />
        </>
      )}
    </div>
  );
};

const aspectBtnStyle = (active: boolean): React.CSSProperties => ({
  border: 'none',
  borderRadius: 9,
  padding: '6px 12px',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  backgroundColor: active ? '#FFFFFF' : 'transparent',
  color: active ? APPLE_THEME.colors.ink : APPLE_THEME.colors.inkSecondary,
  boxShadow: active ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
});

const circleBtnStyle = (disabled: boolean): React.CSSProperties => ({
  width: 32,
  height: 32,
  borderRadius: '50%',
  border: `1px solid ${APPLE_THEME.colors.hairline}`,
  backgroundColor: '#FFFFFF',
  color: APPLE_THEME.colors.ink,
  opacity: disabled ? 0.38 : 1,
  cursor: disabled ? 'default' : 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

const secondaryBtnStyle: React.CSSProperties = {
  border: `1px solid ${APPLE_THEME.colors.hairline}`,
  borderRadius: APPLE_THEME.radii.pill,
  padding: '7px 14px',
  fontSize: 12,
  fontWeight: 600,
  backgroundColor: '#FFFFFF',
  color: APPLE_THEME.colors.ink,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

const primaryBtnStyle: React.CSSProperties = {
  border: 'none',
  borderRadius: APPLE_THEME.radii.pill,
  padding: '8px 16px',
  fontSize: 12,
  fontWeight: 600,
  backgroundColor: APPLE_THEME.colors.accents.blue,
  color: '#FFFFFF',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  boxShadow: '0 4px 12px rgba(0, 122, 255, 0.25)',
};
