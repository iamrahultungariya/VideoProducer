import React from 'react';
import { Copy, Plus, Trash2, Volume2 } from 'lucide-react';
import { APPLE_THEME } from '../../theme/tokens';
import { TRANSITION_FRAMES } from '../../compositions/StoryComposition';
import { useStoryStore } from '../useStoryStore';

export const TimelineBar: React.FC<{
  onSelectSceneFrame: (frame: number) => void;
}> = ({ onSelectSceneFrame }) => {
  const project = useStoryStore((s) => s.project);
  const activeSceneId = useStoryStore((s) => s.activeSceneId);
  const setActiveScene = useStoryStore((s) => s.setActiveScene);
  const addScene = useStoryStore((s) => s.addScene);
  const duplicateScene = useStoryStore((s) => s.duplicateScene);
  const deleteScene = useStoryStore((s) => s.deleteScene);

  // Compute start frame offsets accounting for transition overlap
  let cursor = 0;
  const starts = project.scenes.map((scene, idx) => {
    const start = cursor;
    cursor += scene.durationFrames - (idx < project.scenes.length - 1 ? TRANSITION_FRAMES : 0);
    return start;
  });

  return (
    <footer
      style={{
        height: 92,
        backgroundColor: APPLE_THEME.colors.surface,
        borderRadius: APPLE_THEME.radii.lg,
        border: `1px solid ${APPLE_THEME.colors.hairline}`,
        boxShadow: APPLE_THEME.shadows.card,
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        overflowX: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 10px',
          borderRadius: 12,
          backgroundColor: APPLE_THEME.colors.canvasMuted,
          fontSize: 11,
          fontWeight: 600,
          color: APPLE_THEME.colors.inkSecondary,
          flexShrink: 0,
        }}
      >
        <Volume2 size={14} color={APPLE_THEME.colors.accents.blue} />
        {project.audioSrc ? 'Audio Sync ON' : 'Silent'}
      </div>

      {project.scenes.map((scene, idx) => {
        const active = scene.id === activeSceneId;
        const sec = (scene.durationFrames / project.fps).toFixed(1);
        return (
          <div
            key={scene.id}
            onClick={() => {
              setActiveScene(scene.id);
              onSelectSceneFrame(starts[idx]);
            }}
            style={{
              minWidth: 190,
              height: 64,
              borderRadius: 16,
              padding: '8px 12px',
              cursor: 'pointer',
              backgroundColor: active ? 'rgba(0, 122, 255, 0.08)' : APPLE_THEME.colors.canvas,
              border: `1.5px solid ${
                active ? APPLE_THEME.colors.accents.blue : APPLE_THEME.colors.hairline
              }`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: APPLE_THEME.colors.ink,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {idx + 1}. {scene.title}
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateScene(scene.id);
                  }}
                  title="Duplicate scene"
                  style={iconBtnStyle}
                >
                  <Copy size={12} />
                </button>
                {project.scenes.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteScene(scene.id);
                    }}
                    title="Delete scene"
                    style={{ ...iconBtnStyle, color: APPLE_THEME.colors.accents.red }}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11,
                fontWeight: 600,
                color: APPLE_THEME.colors.inkSecondary,
              }}
            >
              <span>
                {scene.timeOfDay} · {scene.weather}
              </span>
              <span>{sec}s</span>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={addScene}
        style={{
          height: 64,
          padding: '0 16px',
          borderRadius: 16,
          border: `1.5px dashed ${APPLE_THEME.colors.hairline}`,
          backgroundColor: APPLE_THEME.colors.canvas,
          color: APPLE_THEME.colors.accents.blue,
          fontSize: 12,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <Plus size={15} />
        Add Scene
      </button>
    </footer>
  );
};

const iconBtnStyle: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  padding: 2,
  cursor: 'pointer',
  color: APPLE_THEME.colors.inkSecondary,
  display: 'flex',
  alignItems: 'center',
};
