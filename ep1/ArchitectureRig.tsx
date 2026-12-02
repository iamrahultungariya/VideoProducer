import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ASSET_CATALOG } from '../registry/assetCatalog';
import { APPLE_THEME, resolveInkPalette } from '../theme/tokens';
import { SoftShadowEllipse } from './SketchFilter';
import type { TimeOfDay, WorldPropInstance } from '../schema/story.schema';

const ChimneySmoke: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const frame = useCurrentFrame();
  return (
    <svg
      width={120}
      height={160}
      viewBox="0 0 120 160"
      style={{
        position: 'absolute',
        left: x - 60,
        top: y - 150,
        pointerEvents: 'none',
      }}
    >
      {[0, 1, 2, 3].map((i) => {
        const cycle = 90;
        const p = ((frame + i * 22) % cycle) / cycle;
        const py = interpolate(p, [0, 1], [140, 14]);
        const px = 60 + Math.sin(p * Math.PI * 2 + i) * 14 + p * 18;
        const r = interpolate(p, [0, 0.5, 1], [6, 15, 22]);
        const op = interpolate(p, [0, 0.15, 0.75, 1], [0, 0.45, 0.3, 0]);
        return (
          <circle
            key={i}
            cx={px}
            cy={py}
            r={r}
            fill="#E5E5EA"
            fillOpacity={op}
            stroke="#8E8E93"
            strokeOpacity={op * 0.7}
            strokeWidth={1.2}
          />
        );
      })}
    </svg>
  );
};

export const ArchitectureRig: React.FC<{
  prop: WorldPropInstance;
  timeOfDay?: TimeOfDay;
}> = ({ prop, timeOfDay = 'day' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const asset = ASSET_CATALOG.world[prop.assetId as keyof typeof ASSET_CATALOG.world];
  if (!asset) return null;

  const [, , vw, vh] = asset.viewBox;
  const w = vw * prop.scale;
  const h = vh * prop.scale;

  const isLamp = prop.assetId === 'prop_01_streetlamp';
  const isLaptop = prop.assetId === 'indoor_01_laptop_desk';
  const isCafe = prop.assetId === 'building_01_cafe_storefront';
  const isHouse = prop.assetId.startsWith('house_');

  const glowActive = prop.lightsOn || timeOfDay === 'night';
  const lampFlicker = 0.88 + Math.sin(frame * 0.25) * 0.06;
  const laptopPulse = 0.78 + Math.sin(frame * 0.16) * 0.16;

  const palette = resolveInkPalette(timeOfDay);
  const isNight = timeOfDay === 'night';
  const ink = isNight
    ? palette.ink
    : prop.depth === 'far'
      ? palette.inkMuted
      : palette.ink;
  const backingFill = palette.frontFill;
  const skipGroundShadow =
    prop.assetId === 'indoor_08_wall_clock' ||
    prop.assetId === 'creature_01_flying_birds' ||
    prop.assetId === 'street_04_crosswalk';

  return (
    <>
      {!skipGroundShadow && (
        <SoftShadowEllipse x={prop.x} y={prop.y} rx={w * 0.45} ry={12 * prop.scale} opacity={0.14} />
      )}
      <div
        style={{
          position: 'absolute',
          left: prop.x - w / 2,
          top: prop.y - h,
          width: w,
          height: h,
          transformOrigin: '50% 100%',
          transform: 'scale(1)',
          pointerEvents: 'none',
        }}
      >
        {/* Targeted Streetlamp Cone (night/lit only) */}
        {glowActive && isLamp && (
          <div
            style={{
              position: 'absolute',
              left: '26%',
              top: '21%',
              width: '80%',
              height: '76%',
              opacity: lampFlicker,
              background: `linear-gradient(180deg, ${palette.glow} 0%, rgba(255,255,255,0.06) 75%, rgba(255,255,255,0) 100%)`,
              clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
            }}
          />
        )}

        {/* Laptop Screen Glow */}
        {isLaptop && (
          <div
            style={{
              position: 'absolute',
              left: '34%',
              top: '18%',
              width: '32%',
              height: '24%',
              borderRadius: 10,
              opacity: laptopPulse,
              background: `radial-gradient(circle, ${palette.glow} 0%, rgba(255,255,255,0) 75%)`,
            }}
          />
        )}

        <svg viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`} width={w} height={h}>
          {asset.svgMarkup ? (
            <g dangerouslySetInnerHTML={{ __html: asset.svgMarkup }} />
          ) : (
            <>
              {/* 100% Solid Opaque Vector Backing */}
              <path d={asset.backingPath} fill={backingFill} />

              {/* Clean targeted window-pane warm glow strictly behind glass panes (never over awnings!) */}
              {glowActive && isCafe && (
                <g fill={palette.windowGlow} opacity={0.55}>
                  <rect x={175} y={168} width={104} height={116} rx={4} />
                  <rect x={346} y={168} width={86} height={116} rx={4} />
                  <rect x={296} y={445} width={174} height={140} rx={6} />
                </g>
              )}
              {glowActive && isHouse && (
                <g fill={palette.windowGlow} opacity={0.48}>
                  <rect x={vw * 0.25} y={vh * 0.52} width={vw * 0.5} height={vh * 0.24} rx={8} />
                </g>
              )}

              {/* Crisp Vector Ink */}
              <g fill={ink} fillRule="evenodd">
                <path d={asset.path} />
              </g>
            </>
          )}
        </svg>

        {prop.chimneySmoke && <ChimneySmoke x={w * 0.65} y={h * 0.14} />}
      </div>
    </>
  );
};
