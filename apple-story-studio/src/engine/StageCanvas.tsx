import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';
import { ASSET_CATALOG } from '../registry/assetCatalog';
import { APPLE_THEME } from '../theme/tokens';
import type { TimeOfDay, WeatherMode } from '../schema/story.schema';

interface StageCanvasProps {
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  windStrength: number;
  fallingLeavesCount: number;
  groundY: number;
  children?: React.ReactNode;
}

const FallingLeavesLayer: React.FC<{
  count: number;
  windStrength: number;
  groundY: number;
  width: number;
}> = ({ count, windStrength, groundY, width }) => {
  const frame = useCurrentFrame();
  if (count <= 0) return null;

  const leaves = Array.from({ length: count }, (_, idx) => {
    const seed = idx * 17.3 + 5.1;
    const speed = 1.3 + (idx % 4) * 0.35;
    const cycle = 240;
    const t = (frame * speed + idx * 41) % cycle;
    const progress = t / cycle;

    const startX = ((idx * 211) % (width + 160)) - 80;
    const windDrift = windStrength * 140 * progress;
    const flutter = Math.sin(frame * 0.08 + seed) * (18 + windStrength * 14);
    const x = startX + windDrift + flutter;
    const y = interpolate(progress, [0, 1], [120, groundY + 8]);
    const rot = Math.sin(frame * 0.09 + seed) * 40 + progress * 110;

    const opacity = interpolate(progress, [0, 0.12, 0.82, 1], [0, 0.72, 0.72, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    // Warm Apple autumn / muted olive palette matching hand-drawn aesthetic
    const leafColor = idx % 3 === 0 ? '#D99B26' : idx % 3 === 1 ? '#7D9B76' : '#8E8E93';

    return (
      <svg
        key={idx}
        width={18}
        height={13}
        viewBox="0 0 22 16"
        style={{
          position: 'absolute',
          left: x,
          top: y,
          opacity,
          transform: `rotate(${rot}deg)`,
          pointerEvents: 'none',
        }}
      >
        <path
          d="M2 8 Q11 1 20 8 Q11 15 2 8 Z"
          fill={leafColor}
          fillOpacity={0.28}
          stroke={leafColor}
          strokeWidth={1.5}
        />
      </svg>
    );
  });

  return <>{leaves}</>;
};

const RainOverlay: React.FC<{ width: number; groundY: number; windStrength: number }> = ({
  width,
  groundY,
  windStrength,
}) => {
  const frame = useCurrentFrame();
  const drops = Array.from({ length: 42 }, (_, idx) => {
    const cycle = 34;
    const offset = (idx * 11.7) % cycle;
    const p = ((frame * 1.45 + offset) % cycle) / cycle;
    const x = ((idx * 137) % (width + 160)) - 40 - p * (36 + windStrength * 45);
    const y = interpolate(p, [0, 1], [-40, groundY + 8]);
    const len = 24 + (idx % 3) * 10;

    return (
      <line
        key={idx}
        x1={x}
        y1={y}
        x2={x - 6 - windStrength * 6}
        y2={y + len}
        stroke={APPLE_THEME.colors.accents.sky}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeOpacity={0.55}
      />
    );
  });

  return (
    <svg
      width={width}
      height={groundY + 40}
      style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
    >
      {drops}
    </svg>
  );
};

export const StageCanvas: React.FC<StageCanvasProps> = ({
  timeOfDay,
  weather,
  windStrength,
  fallingLeavesCount,
  groundY,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const isNight = timeOfDay === 'night';
  const skyBg = isNight
    ? `linear-gradient(180deg, #161618 0%, #242428 78%)`
    : timeOfDay === 'sunset'
      ? `linear-gradient(180deg, #FDEBD6 0%, #FFF7EC 52%, #FBFBFD 84%)`
      : `linear-gradient(180deg, #EAF2FB 0%, #F5F8FC 54%, #FBFBFD 84%)`;

  const sun = ASSET_CATALOG.nature.sun_01;
  const c1 = ASSET_CATALOG.nature.cloud_01;
  const c2 = ASSET_CATALOG.nature.cloud_02;
  const c3 = ASSET_CATALOG.nature.cloud_03;

  const cloudDrift1 = (frame * (0.35 + windStrength * 0.45)) % (width + 420);
  const cloudDrift2 = ((frame * (0.22 + windStrength * 0.3)) + 520) % (width + 460);
  const cloudDrift3 = ((frame * (0.42 + windStrength * 0.5)) + 980) % (width + 380);
  const sunRotate = frame * 0.22;
  const sunPulse = 1 + Math.sin(frame * 0.06) * 0.025;

  const cloudInk = isNight ? '#8E8E93' : '#3A3A3C';
  const cloudFill = isNight ? '#242428' : '#FFFFFF';
  const horizonColor = isNight ? '#202024' : timeOfDay === 'sunset' ? '#F3E6D8' : '#E5EBF2';

  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        background: skyBg,
        overflow: 'hidden',
        fontFamily: APPLE_THEME.typography.fontFamily,
      }}
    >
      {/* Directional Warm Sunlight Bloom from Top-Right */}
      {!isNight && weather !== 'rain' && (
        <div
          style={{
            position: 'absolute',
            right: -120,
            top: -120,
            width: 960,
            height: 760,
            background:
              timeOfDay === 'sunset'
                ? 'radial-gradient(circle at 75% 25%, rgba(255,179,71,0.26) 0%, rgba(255,179,71,0) 70%)'
                : 'radial-gradient(circle at 75% 25%, rgba(255,224,130,0.24) 0%, rgba(255,224,130,0) 70%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Distant Crisp Skyline & Rolling Hills Silhouette (Eliminates Empty White Void!) */}
      <svg
        width={width}
        height={groundY}
        viewBox={`0 0 ${width} ${groundY}`}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
      >
        <path
          d={`M0 ${groundY - 90} Q ${width * 0.2} ${groundY - 160} ${width * 0.45} ${groundY - 105} T ${width} ${groundY - 125} L ${width} ${groundY} L 0 ${groundY} Z`}
          fill={horizonColor}
          opacity={0.75}
        />
        {/* Soft distant architectural skyline silhouettes */}
        <g fill={horizonColor} opacity={0.9}>
          <rect x={width * 0.08} y={groundY - 190} width={75} height={190} rx={4} />
          <rect x={width * 0.13} y={groundY - 240} width={92} height={240} rx={4} />
          <rect x={width * 0.48} y={groundY - 170} width={85} height={170} rx={4} />
          <rect x={width * 0.54} y={groundY - 220} width={110} height={220} rx={4} />
          <rect x={width * 0.82} y={groundY - 165} width={96} height={165} rx={4} />
        </g>
      </svg>

      {/* Sun (visible in day & sunset) */}
      {!isNight && (
        <div
          style={{
            position: 'absolute',
            right: width * 0.08,
            top: height * 0.06,
            width: 148,
            height: 148,
            opacity: weather === 'rain' ? 0.25 : 0.96,
            transform: `scale(${sunPulse})`,
          }}
        >
          <svg
            viewBox={`${sun.viewBox[0]} ${sun.viewBox[1]} ${sun.viewBox[2]} ${sun.viewBox[3]}`}
            width={148}
            height={148}
          >
            <path d={sun.backingPath} fill="#FFF0A8" />
            <g fill="#1D1D1F" fillRule="evenodd">
              <path d={sun.corePath} />
            </g>
            <g
              fill="#1D1D1F"
              fillRule="evenodd"
              style={{
                transformOrigin: `${sun.center[0]}px ${sun.center[1]}px`,
                transform: `rotate(${sunRotate}deg)`,
              }}
            >
              <path d={sun.raysPath} />
            </g>
          </svg>
        </div>
      )}

      {/* Drifting Clouds */}
      {[
        { asset: c1, x: cloudDrift1 - 320, y: height * 0.08, w: 220, op: 0.85 },
        { asset: c2, x: cloudDrift2 - 340, y: height * 0.14, w: 185, op: 0.78 },
        { asset: c3, x: cloudDrift3 - 280, y: height * 0.06, w: 145, op: 0.7 },
      ].map((cl, i) => {
        const bobY = noise2D(`cloud-${i}`, frame * 0.01, i) * 5;
        return (
          <svg
            key={i}
            viewBox={`${cl.asset.viewBox[0]} ${cl.asset.viewBox[1]} ${cl.asset.viewBox[2]} ${cl.asset.viewBox[3]}`}
            width={cl.w}
            style={{
              position: 'absolute',
              left: cl.x,
              top: cl.y + bobY,
              opacity: isNight ? cl.op * 0.4 : cl.op,
              pointerEvents: 'none',
            }}
          >
            <path d={cl.asset.backingPath} fill={cloudFill} />
            <g fill={cloudInk} fillRule="evenodd">
              <path d={cl.asset.path} />
            </g>
          </svg>
        );
      })}

      {/* Grounded Sidewalk + Curb + Street Plane */}
      <div
        style={{
          position: 'absolute',
          left: -120,
          right: -120,
          top: groundY - 14,
          height: 22,
          backgroundColor: isNight ? '#262629' : '#EAEAEF',
          borderTop: `2px solid ${isNight ? 'rgba(255,255,255,0.16)' : 'rgba(29,29,31,0.16)'}`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -120,
          right: -120,
          top: groundY + 8,
          bottom: -120,
          backgroundColor: isNight ? '#161618' : '#E2E2E7',
          borderTop: `2px solid ${isNight ? 'rgba(255,255,255,0.12)' : 'rgba(29,29,31,0.14)'}`,
        }}
      />

      {/* Scene Actors & Props */}
      {children}

      {/* Contextual Atmospheric Particles */}
      {weather !== 'rain' && (
        <FallingLeavesLayer
          count={fallingLeavesCount}
          windStrength={windStrength}
          groundY={groundY}
          width={width}
        />
      )}
      {weather === 'rain' && (
        <RainOverlay width={width} groundY={groundY} windStrength={windStrength} />
      )}
    </div>
  );
};
