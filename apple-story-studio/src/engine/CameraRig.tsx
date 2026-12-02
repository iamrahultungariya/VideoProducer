import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';
import type { CameraSpec, ShotType } from '../schema/story.schema';

interface CameraRigProps {
  camera: CameraSpec;
  durationFrames: number;
  shotType?: ShotType;
  focusTarget?: { x: number; y: number } | null;
  isShort?: boolean;
  children: React.ReactNode;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const CameraRig: React.FC<CameraRigProps> = ({
  camera,
  durationFrames,
  shotType = 'wide',
  focusTarget = null,
  isShort = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const progress = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hasExplicitZoom = camera.fromZoom !== 1 || camera.toZoom !== 1;
  const hasExplicitPan = camera.fromX !== 0 || camera.toX !== 0 || camera.fromY !== 0 || camera.toY !== 0;

  let baseX = interpolate(progress, [0, 1], [camera.fromX, camera.toX]);
  let baseY = interpolate(progress, [0, 1], [camera.fromY, camera.toY]);
  let zoom = interpolate(progress, [0, 1], [camera.fromZoom, camera.toZoom]);

  if (focusTarget && !hasExplicitZoom && !hasExplicitPan) {
    const stageCx = width / 2;
    const stageCy = height * 0.55;
    const targetHeadY = focusTarget.y - (isShort ? 150 : 200);

    if (shotType === 'medium') {
      zoom = isShort ? 1.18 : 1.32;
      baseX = clamp((stageCx - focusTarget.x) * 0.45, -280, 280);
      baseY = clamp((stageCy - targetHeadY) * 0.25, -120, 120);
    } else if (shotType === 'closeup') {
      zoom = isShort ? 1.42 : 1.72;
      baseX = clamp((stageCx - focusTarget.x) * 0.65, -420, 420);
      baseY = clamp((stageCy - (focusTarget.y - 235)) * 0.45, -180, 180);
    } else if (shotType === 'ots') {
      zoom = isShort ? 1.24 : 1.45;
      baseX = clamp((stageCx - focusTarget.x) * 0.42, -320, 320);
      baseY = clamp((stageCy - targetHeadY) * 0.24, -100, 100);
    } else if (shotType === 'tracking') {
      zoom = isShort ? 1.04 : 1.08;
      const clampedX = clamp(focusTarget.x, 420, 1500);
      baseX = clamp((960 - clampedX) * 0.55, -260, 260);
    }
  }

  const shakeX = noise2D('cam-x', frame * 0.025, 0) * 8 * camera.handheldShake;
  const shakeY = noise2D('cam-y', 0, frame * 0.025) * 5 * camera.handheldShake;
  const microRot = noise2D('cam-rot', frame * 0.015, 3.1) * 0.28 * camera.handheldShake;

  return (
    <div
      style={{
        width,
        height,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transformOrigin: '50% 55%',
          transform: `translate3d(${baseX + shakeX}px, ${baseY + shakeY}px, 0) scale(${zoom}) rotate(${microRot}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};
