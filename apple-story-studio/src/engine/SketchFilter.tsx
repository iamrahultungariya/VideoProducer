import React from 'react';
import { useCurrentFrame } from 'remotion';
import { APPLE_THEME } from '../theme/tokens';

export const SketchBoilFilterDefs: React.FC<{ id?: string; intensity?: number }> = ({
  id = 'apple-sketch-boil',
  intensity = 1.25,
}) => {
  const frame = useCurrentFrame();
  // Hold each boil variation for 4 frames (~7.5 fps hand-drawn boil)
  const boilSeed = Math.floor(frame / 4);

  return (
    <svg width={0} height={0} style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves={2}
            seed={boilSeed}
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={intensity}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
};

export const SoftShadowEllipse: React.FC<{
  x: number;
  y: number;
  rx: number;
  ry?: number;
  scale?: number;
  opacity?: number;
}> = ({ x, y, rx, ry = 10, scale = 1, opacity = 0.14 }) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: x - rx * scale,
        top: y - ry * scale,
        width: rx * 2 * scale,
        height: ry * 2 * scale,
        borderRadius: '50%',
        background: `radial-gradient(ellipse at center, rgba(29,29,31,${opacity}) 0%, rgba(29,29,31,0) 72%)`,
        pointerEvents: 'none',
      }}
    />
  );
};

export const AppleCardBadge: React.FC<{ label: string; isNight?: boolean }> = ({
  label,
  isNight = false,
}) => {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 18px',
        borderRadius: APPLE_THEME.radii.pill,
        backgroundColor: isNight ? 'rgba(44, 44, 46, 0.85)' : APPLE_THEME.colors.surfaceGlass,
        border: `1px solid ${isNight ? 'rgba(255,255,255,0.12)' : APPLE_THEME.colors.hairline}`,
        boxShadow: APPLE_THEME.shadows.pill,
        backdropFilter: 'blur(16px)',
        fontFamily: APPLE_THEME.typography.fontFamily,
        fontSize: 20,
        fontWeight: 600,
        letterSpacing: '-0.01em',
        color: isNight ? '#F5F5F7' : APPLE_THEME.colors.ink,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          backgroundColor: APPLE_THEME.colors.accents.blue,
        }}
      />
      {label}
    </div>
  );
};
