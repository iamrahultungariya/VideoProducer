import React from 'react';
import { Trash2, Sun, Sunset, Moon, Wind, CloudRain, Sparkles } from 'lucide-react';
import { APPLE_THEME } from '../../theme/tokens';
import { useStoryStore } from '../useStoryStore';
import type { ActionState, EmotionState, TimeOfDay, WeatherMode } from '../../schema/story.schema';

const EMOTIONS: { id: EmotionState; label: string }[] = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'smile', label: 'Smile' },
  { id: 'happy_laugh', label: 'Laugh' },
  { id: 'sad', label: 'Sad' },
  { id: 'crying', label: 'Crying' },
  { id: 'angry', label: 'Angry' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'thinking', label: 'Think' },
];

const ACTIONS: { id: ActionState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'run', label: 'Run' },
  { id: 'talk', label: 'Talk' },
  { id: 'wave', label: 'Wave' },
  { id: 'jump', label: 'Jump' },
  { id: 'sit', label: 'Sit' },
];

export const InspectorPanel: React.FC = () => {
  const project = useStoryStore((s) => s.project);
  const activeSceneId = useStoryStore((s) => s.activeSceneId);
  const selectedActorUid = useStoryStore((s) => s.selectedActorUid);
  const setSelectedActor = useStoryStore((s) => s.setSelectedActor);
  const updateSceneEnvironment = useStoryStore((s) => s.updateSceneEnvironment);
  const updateActorState = useStoryStore((s) => s.updateActorState);
  const removeCharacter = useStoryStore((s) => s.removeCharacter);
  const updatePrimaryCaption = useStoryStore((s) => s.updatePrimaryCaption);

  const scene = project.scenes.find((s) => s.id === activeSceneId) ?? project.scenes[0];
  const actor =
    scene.characters.find((c) => c.uid === selectedActorUid) ?? scene.characters[0] ?? null;

  const caption = scene.captions[0];

  return (
    <aside
      style={{
        width: 300,
        backgroundColor: APPLE_THEME.colors.surface,
        borderRadius: APPLE_THEME.radii.lg,
        border: `1px solid ${APPLE_THEME.colors.hairline}`,
        boxShadow: APPLE_THEME.shadows.card,
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        padding: 16,
        gap: 16,
      }}
    >
      {/* Scene Atmosphere */}
      <section style={sectionStyle}>
        <div style={sectionHeaderStyle}>Scene Atmosphere</div>

        <div style={labelStyle}>Time of Day</div>
        <div style={segmentedRowStyle}>
          {(
            [
              ['day', 'Day', Sun],
              ['sunset', 'Sunset', Sunset],
              ['night', 'Night', Moon],
            ] as const
          ).map(([val, text, Icon]) => {
            const active = scene.timeOfDay === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => updateSceneEnvironment(scene.id, { timeOfDay: val as TimeOfDay })}
                style={segmentedBtnStyle(active)}
              >
                <Icon size={13} />
                {text}
              </button>
            );
          })}
        </div>

        <div style={labelStyle}>Weather</div>
        <div style={segmentedRowStyle}>
          {(
            [
              ['clear', 'Clear', Sparkles],
              ['breeze', 'Breeze', Wind],
              ['rain', 'Rain', CloudRain],
            ] as const
          ).map(([val, text, Icon]) => {
            const active = scene.weather === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => updateSceneEnvironment(scene.id, { weather: val as WeatherMode })}
                style={segmentedBtnStyle(active)}
              >
                <Icon size={13} />
                {text}
              </button>
            );
          })}
        </div>

        <div style={sliderRowStyle}>
          <span style={labelStyle}>Wind Strength ({scene.windStrength.toFixed(1)})</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.1}
            value={scene.windStrength}
            onChange={(e) =>
              updateSceneEnvironment(scene.id, { windStrength: Number(e.target.value) })
            }
            style={{ width: '100%', accentColor: APPLE_THEME.colors.accents.blue }}
          />
        </div>

        <div style={sliderRowStyle}>
          <span style={labelStyle}>Falling Leaves ({scene.fallingLeavesCount})</span>
          <input
            type="range"
            min={0}
            max={30}
            step={1}
            value={scene.fallingLeavesCount}
            onChange={(e) =>
              updateSceneEnvironment(scene.id, { fallingLeavesCount: Number(e.target.value) })
            }
            style={{ width: '100%', accentColor: APPLE_THEME.colors.accents.green }}
          />
        </div>
      </section>

      {/* Caption Quick Editor */}
      <section style={sectionStyle}>
        <div style={sectionHeaderStyle}>Subtitle Pill</div>
        <input
          type="text"
          value={caption?.text ?? ''}
          placeholder="Caption text..."
          onChange={(e) =>
            updatePrimaryCaption(scene.id, e.target.value, caption?.highlightWord)
          }
          style={inputStyle}
        />
        <input
          type="text"
          value={caption?.highlightWord ?? ''}
          placeholder="Blue highlight word..."
          onChange={(e) =>
            updatePrimaryCaption(scene.id, caption?.text ?? '', e.target.value)
          }
          style={inputStyle}
        />
      </section>

      {/* Character Controls */}
      <section style={sectionStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={sectionHeaderStyle}>Character Rig</span>
          {actor && (
            <button
              type="button"
              onClick={() => removeCharacter(scene.id, actor.uid)}
              title="Remove selected character"
              style={{
                border: 'none',
                background: 'transparent',
                color: APPLE_THEME.colors.accents.red,
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        {scene.characters.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {scene.characters.map((c, idx) => {
              const active = actor?.uid === c.uid;
              return (
                <button
                  key={c.uid}
                  type="button"
                  onClick={() => setSelectedActor(c.uid)}
                  style={pillBtnStyle(active)}
                >
                  Actor {idx + 1}
                </button>
              );
            })}
          </div>
        )}

        {actor ? (
          <>
            <div style={labelStyle}>Emotion</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
              {EMOTIONS.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => updateActorState(scene.id, actor.uid, { emotion: em.id })}
                  style={pillBtnStyle(actor.emotion === em.id)}
                >
                  {em.label}
                </button>
              ))}
            </div>

            <div style={labelStyle}>Action</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
              {ACTIONS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => updateActorState(scene.id, actor.uid, { action: act.id })}
                  style={pillBtnStyle(actor.action === act.id)}
                >
                  {act.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <button
                type="button"
                onClick={() =>
                  updateActorState(scene.id, actor.uid, { speaking: !actor.speaking })
                }
                style={pillBtnStyle(actor.speaking)}
              >
                {actor.speaking ? 'Lip-Sync: ON' : 'Lip-Sync: OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActorState(scene.id, actor.uid, {
                    facing: actor.facing === 'right' ? 'left' : 'right',
                  })
                }
                style={pillBtnStyle(false)}
              >
                Facing: {actor.facing.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => updateActorState(scene.id, actor.uid, { boil: !actor.boil })}
                style={pillBtnStyle(actor.boil)}
              >
                Boil
              </button>
            </div>

            <div style={sliderRowStyle}>
              <span style={labelStyle}>Start X ({Math.round(actor.x)})</span>
              <input
                type="range"
                min={140}
                max={1780}
                step={10}
                value={actor.x}
                onChange={(e) =>
                  updateActorState(scene.id, actor.uid, { x: Number(e.target.value) })
                }
                style={{ width: '100%', accentColor: APPLE_THEME.colors.accents.blue }}
              />
            </div>

            <div style={sliderRowStyle}>
              <span style={labelStyle}>End X ({Math.round(actor.toX ?? actor.x)})</span>
              <input
                type="range"
                min={140}
                max={1780}
                step={10}
                value={actor.toX ?? actor.x}
                onChange={(e) =>
                  updateActorState(scene.id, actor.uid, { toX: Number(e.target.value) })
                }
                style={{ width: '100%', accentColor: APPLE_THEME.colors.accents.blue }}
              />
            </div>
          </>
        ) : (
          <div style={{ fontSize: 12, color: APPLE_THEME.colors.inkSecondary }}>
            Add a character from the Cast tab to edit emotions & actions.
          </div>
        )}
      </section>
    </aside>
  );
};

const sectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  paddingBottom: 12,
  borderBottom: `1px solid ${APPLE_THEME.colors.hairline}`,
};

const sectionHeaderStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.03em',
  textTransform: 'uppercase',
  color: APPLE_THEME.colors.inkSecondary,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: APPLE_THEME.colors.inkSecondary,
};

const segmentedRowStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: 4,
  padding: 3,
  borderRadius: 12,
  backgroundColor: APPLE_THEME.colors.canvasMuted,
};

const segmentedBtnStyle = (active: boolean): React.CSSProperties => ({
  border: 'none',
  borderRadius: 9,
  padding: '6px 4px',
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
  backgroundColor: active ? '#FFFFFF' : 'transparent',
  color: active ? APPLE_THEME.colors.ink : APPLE_THEME.colors.inkSecondary,
  boxShadow: active ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
});

const pillBtnStyle = (active: boolean): React.CSSProperties => ({
  border: `1px solid ${active ? APPLE_THEME.colors.accents.blue : APPLE_THEME.colors.hairline}`,
  borderRadius: 10,
  padding: '6px 6px',
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
  backgroundColor: active ? 'rgba(0, 122, 255, 0.10)' : APPLE_THEME.colors.canvas,
  color: active ? APPLE_THEME.colors.accents.blue : APPLE_THEME.colors.ink,
  textAlign: 'center',
});

const sliderRowStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 10px',
  borderRadius: 10,
  border: `1px solid ${APPLE_THEME.colors.hairline}`,
  backgroundColor: APPLE_THEME.colors.canvas,
  fontSize: 12,
  fontWeight: 500,
  color: APPLE_THEME.colors.ink,
  outline: 'none',
};
