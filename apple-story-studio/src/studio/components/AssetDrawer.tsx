import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { ASSET_CATALOG } from '../../registry/assetCatalog';
import { APPLE_THEME } from '../../theme/tokens';
import { useStoryStore } from '../useStoryStore';

type Tab = 'cast' | 'world' | 'vehicles' | 'fx';

export const AssetDrawer: React.FC = () => {
  const [tab, setTab] = useState<Tab>('cast');
  const activeSceneId = useStoryStore((s) => s.activeSceneId);
  const addCharacter = useStoryStore((s) => s.addCharacter);
  const addProp = useStoryStore((s) => s.addProp);
  const addVehicle = useStoryStore((s) => s.addVehicle);
  const addBubble = useStoryStore((s) => s.addBubble);

  const characters = Object.values(ASSET_CATALOG.characters);
  const worldProps = [
    ...Object.values(ASSET_CATALOG.world),
    ASSET_CATALOG.nature.nature_03_potted_plant,
  ];
  const vehicles = Object.values(ASSET_CATALOG.vehicles);
  const fxItems = Object.values(ASSET_CATALOG.fx);

  return (
    <aside
      style={{
        width: 268,
        backgroundColor: APPLE_THEME.colors.surface,
        borderRadius: APPLE_THEME.radii.lg,
        border: `1px solid ${APPLE_THEME.colors.hairline}`,
        boxShadow: APPLE_THEME.shadows.card,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '14px 14px 10px' }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: APPLE_THEME.colors.inkSecondary,
            marginBottom: 10,
          }}
        >
          Assets Library
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 4,
            padding: 3,
            borderRadius: 12,
            backgroundColor: APPLE_THEME.colors.canvasMuted,
          }}
        >
          {(
            [
              ['cast', 'Cast'],
              ['world', 'World'],
              ['vehicles', 'Ride'],
              ['fx', 'FX'],
            ] as const
          ).map(([key, label]) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                style={{
                  border: 'none',
                  borderRadius: 9,
                  padding: '6px 4px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: active ? '#FFFFFF' : 'transparent',
                  color: active ? APPLE_THEME.colors.ink : APPLE_THEME.colors.inkSecondary,
                  boxShadow: active ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                  transition: 'all 140ms ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '6px 12px 14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 10,
          alignContent: 'start',
        }}
      >
        {tab === 'cast' &&
          characters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => addCharacter(activeSceneId, ch.id)}
              title={`Add ${ch.label}`}
              style={tileStyle}
            >
              <svg
                viewBox={`${ch.viewBox[0]} ${ch.viewBox[1]} ${ch.viewBox[2]} ${ch.viewBox[3]}`}
                style={{ width: '100%', height: 74 }}
              >
                <path d={ch.bodyPath} fill="#1D1D1F" fillRule="evenodd" />
                <path d={ch.eyesPath} fill="#1D1D1F" fillRule="evenodd" />
                <path d={ch.mouthPath} fill="#1D1D1F" fillRule="evenodd" />
              </svg>
              <span style={tileLabelStyle}>{ch.label}</span>
              <span style={plusPillStyle}>
                <Plus size={11} />
              </span>
            </button>
          ))}

        {tab === 'world' &&
          worldProps.map((prop) => (
            <button
              key={prop.id}
              type="button"
              onClick={() => addProp(activeSceneId, prop.id)}
              title={`Add ${prop.label}`}
              style={tileStyle}
            >
              <svg
                viewBox={`${prop.viewBox[0]} ${prop.viewBox[1]} ${prop.viewBox[2]} ${prop.viewBox[3]}`}
                style={{ width: '100%', height: 68 }}
              >
                <path d={prop.path} fill="#1D1D1F" fillRule="evenodd" />
              </svg>
              <span style={tileLabelStyle}>{prop.label.replace(/^[A-Za-z]+ \d+ - /, '')}</span>
              <span style={plusPillStyle}>
                <Plus size={11} />
              </span>
            </button>
          ))}

        {tab === 'vehicles' &&
          vehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => addVehicle(activeSceneId, v.id)}
              title={`Add ${v.label}`}
              style={tileStyle}
            >
              <svg
                viewBox={`${v.viewBox[0]} ${v.viewBox[1]} ${v.viewBox[2]} ${v.viewBox[3]}`}
                style={{ width: '100%', height: 64 }}
              >
                <path d={v.chassisPath} fill="#1D1D1F" fillRule="evenodd" />
                <path d={v.wheelRearPath} fill="#1D1D1F" fillRule="evenodd" />
                <path d={v.wheelFrontPath} fill="#1D1D1F" fillRule="evenodd" />
              </svg>
              <span style={tileLabelStyle}>{v.label}</span>
              <span style={plusPillStyle}>
                <Plus size={11} />
              </span>
            </button>
          ))}

        {tab === 'fx' &&
          fxItems.map((fx) => (
            <button
              key={fx.id}
              type="button"
              onClick={() =>
                addBubble(
                  activeSceneId,
                  fx.id as
                    | 'fx_bubble_speech'
                    | 'fx_bubble_thought'
                    | 'fx_loop_arrow'
                    | 'fx_sparkles'
                    | 'fx_music_notes',
                )
              }
              title={`Add ${fx.label}`}
              style={tileStyle}
            >
              <svg
                viewBox={`${fx.viewBox[0]} ${fx.viewBox[1]} ${fx.viewBox[2]} ${fx.viewBox[3]}`}
                style={{ width: '100%', height: 64 }}
              >
                <path d={fx.path} fill="#1D1D1F" fillRule="evenodd" />
              </svg>
              <span style={tileLabelStyle}>{fx.label}</span>
              <span style={plusPillStyle}>
                <Plus size={11} />
              </span>
            </button>
          ))}
      </div>
    </aside>
  );
};

const tileStyle: React.CSSProperties = {
  position: 'relative',
  border: `1px solid ${APPLE_THEME.colors.hairline}`,
  borderRadius: 16,
  padding: '10px 8px 8px',
  backgroundColor: APPLE_THEME.colors.canvas,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  cursor: 'pointer',
  transition: 'transform 120ms ease, border-color 120ms ease',
};

const tileLabelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: APPLE_THEME.colors.ink,
  textAlign: 'center',
  lineHeight: 1.2,
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const plusPillStyle: React.CSSProperties = {
  position: 'absolute',
  top: 6,
  right: 6,
  width: 18,
  height: 18,
  borderRadius: '50%',
  backgroundColor: '#FFFFFF',
  border: `1px solid ${APPLE_THEME.colors.hairline}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: APPLE_THEME.colors.accents.blue,
};
