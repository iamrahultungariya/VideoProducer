import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { APPLE_THEME, MONOCHROME_MODE, resolveInkPalette } from '../theme/tokens';
import type { CaptionBeat, TimeOfDay } from '../schema/story.schema';

export const AppleCaptions: React.FC<{
  captions: CaptionBeat[];
  isShort?: boolean;
  timeOfDay?: TimeOfDay;
}> = ({ captions, isShort = false, timeOfDay = 'day' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = captions.find(
    (c) => frame >= c.startFrame && frame < c.startFrame + c.durationFrames,
  );
  if (!active) return null;

  const localFrame = frame - active.startFrame;
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 180 },
  });
  const fadeOut = interpolate(
    localFrame,
    [Math.max(0, active.durationFrames - 8), active.durationFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const isNight = timeOfDay === 'night';
  const palette = resolveInkPalette(timeOfDay);
  const words = active.text.split(' ');
  const highlightLower = active.highlightWord?.toLowerCase();

  return (
    <div
      style={{
        position: 'absolute',
        left: isShort ? 48 : 120,
        right: isShort ? 48 : 120,
        bottom: isShort ? APPLE_THEME.safeZones.short9x16.bottom - 60 : 54,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          padding: isShort ? '18px 30px' : '14px 28px',
          borderRadius: APPLE_THEME.radii.lg,
          backgroundColor: isNight ? 'rgba(28, 28, 30, 0.86)' : APPLE_THEME.colors.surfaceGlass,
          border: `1px solid ${isNight ? 'rgba(255,255,255,0.14)' : APPLE_THEME.colors.hairline}`,
          boxShadow: APPLE_THEME.shadows.floating,
          backdropFilter: 'blur(18px)',
          transform: `translateY(${interpolate(pop, [0, 1], [16, 0])}px) scale(${interpolate(
            pop,
            [0, 1],
            [0.94, 1],
          )})`,
          opacity: fadeOut,
          textAlign: 'center',
          fontFamily: APPLE_THEME.typography.fontFamily,
          fontSize: isShort ? 42 : 32,
          fontWeight: 700,
          lineHeight: 1.25,
          letterSpacing: '-0.02em',
          color: isNight ? '#FBFBFD' : APPLE_THEME.colors.ink,
        }}
      >
        {words.map((word, idx) => {
          const clean = word.replace(/[.,!?]/g, '').toLowerCase();
          const isHighlighted = highlightLower && clean === highlightLower;
          return (
            <span
              key={idx}
              style={{
                color: isHighlighted ? palette.captionHighlight : 'inherit',
                textDecoration: isHighlighted && MONOCHROME_MODE ? 'underline' : 'none',
                textUnderlineOffset: 5,
                marginRight: idx < words.length - 1 ? 8 : 0,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
