import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';
import type { CameraSpec } from '../schema/story.schema';

interface CameraRigProps {
  camera: CameraSpec;
  durationFrames: number;
  children: React.ReactNode;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  camera,
  durationFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const progress = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const baseX = interpolate(progress, [0, 1], [camera.fromX, camera.toX]);
  const baseY = interpolate(progress, [0, 1], [camera.fromY, camera.toY]);
  const zoom = interpolate(progress, [0, 1], [camera.fromZoom, camera.toZoom]);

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
