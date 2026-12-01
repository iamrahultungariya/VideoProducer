import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ASSET_CATALOG } from '../registry/assetCatalog';
import { APPLE_THEME } from '../theme/tokens';
import type { BubblePlacement, TimeOfDay } from '../schema/story.schema';

export const BubbleFX: React.FC<{
  bubble: BubblePlacement;
  timeOfDay?: TimeOfDay;
}> = ({ bubble, timeOfDay = 'day' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = frame - bubble.startFrame;
  if (localFrame < 0 || localFrame > bubble.durationFrames) return null;

  const asset = ASSET_CATALOG.fx[bubble.fxId];
  if (!asset) return null;

  const [, , vw, vh] = asset.viewBox;
  const w = vw * bubble.scale;
  const h = vh * bubble.scale;

  const popIn = spring({
    frame: localFrame,
    fps,
    config: { damping: 12, stiffness: 165 },
  });

  const fadeOut = interpolate(
    localFrame,
    [Math.max(0, bubble.durationFrames - 10), bubble.durationFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const floatY = Math.sin(localFrame * 0.09) * 4;

  return (
    <div
      style={{
        position: 'absolute',
        left: bubble.x - w / 2,
        top: bubble.y - h + floatY,
        width: w,
        height: h,
        transformOrigin: '25% 95%',
        transform: `scale(${popIn})`,
        opacity: fadeOut,
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`}
        width={w}
        height={h}
        style={{
          filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.12))',
        }}
      >
        <path d={asset.backingPath} fill="#FFFFFF" />
        <g fill="#1D1D1F" fillRule="evenodd">
          <path d={asset.path} />
        </g>
      </svg>

      {bubble.text && (
        <div
          style={{
            position: 'absolute',
            left: '16%',
            right: '16%',
            top: '20%',
            bottom: '34%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontFamily: APPLE_THEME.typography.fontFamily,
            fontSize: Math.max(16, 22 * bubble.scale),
            fontWeight: 600,
            lineHeight: 1.25,
            letterSpacing: '-0.015em',
            color: APPLE_THEME.colors.ink,
          }}
        >
          {bubble.text}
        </div>
      )}
    </div>
  );
};
