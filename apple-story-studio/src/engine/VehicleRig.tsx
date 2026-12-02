import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';
import { ASSET_CATALOG } from '../registry/assetCatalog';
import { CANONICAL_HEIGHT_PX, MONOCHROME_MODE, getCanonicalScale, resolveInkPalette } from '../theme/tokens';
import { SoftShadowEllipse } from './SketchFilter';
import type { TimeOfDay, VehicleInstance } from '../schema/story.schema';

export const VehicleRig: React.FC<{
  vehicle: VehicleInstance;
  durationFrames: number;
  timeOfDay?: TimeOfDay;
}> = ({ vehicle, durationFrames, timeOfDay = 'day' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const asset = ASSET_CATALOG.vehicles[vehicle.assetId as keyof typeof ASSET_CATALOG.vehicles];
  if (!asset) return null;

  const [, , vw, vh] = asset.viewBox;
  const targetHeight =
    vehicle.assetId === 'vehicle_02_bicycle'
      ? CANONICAL_HEIGHT_PX.bicycle
      : vehicle.assetId === 'vehicle_03_scooter'
        ? CANONICAL_HEIGHT_PX.scooter
        : CANONICAL_HEIGHT_PX.car;
  const effectiveScale =
    vehicle.scale >= 0.85 ? getCanonicalScale(vh, targetHeight) * vehicle.scale : vehicle.scale;
  const w = vw * effectiveScale;
  const h = vh * effectiveScale;

  const endX = vehicle.toX ?? vehicle.x;
  const travelProgress = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const currentX = interpolate(travelProgress, [0, 1], [vehicle.x, endX]);
  const deltaX = currentX - vehicle.x;
  const direction = endX >= vehicle.x ? 1 : -1;

  // Deterministic wheel rotation synced to exact travel distance!
  const wheelAngleDeg =
    ((Math.abs(deltaX) / Math.max(12, asset.wheelRadius * effectiveScale)) * (180 / Math.PI)) *
    (vehicle.facing === 'right' ? 1 : -1) *
    direction;

  // Suspension bounce when moving + idle engine rumble
  const isMoving = Math.abs(endX - vehicle.x) > 4;
  const idleRumble = vehicle.engineIdle ? noise2D(`eng-${vehicle.uid}`, frame * 0.45, 0) * 1.4 : 0;
  const roadBounce = isMoving ? Math.sin(frame * 0.55) * 2.2 : 0;
  const brakeTilt =
    isMoving && travelProgress > 0.82
      ? interpolate(travelProgress, [0.82, 0.92, 1], [0, 1.8, 0])
      : 0;

  // Original car/scooter/bike face right in SVG coordinates; flip if facing left
  const flipX = vehicle.facing === 'left' ? -1 : 1;

  const palette = resolveInkPalette(timeOfDay);
  const ink = palette.ink;
  const backingFill = timeOfDay === 'night' ? '#232326' : palette.frontFill;

  return (
    <>
      <SoftShadowEllipse
        x={currentX}
        y={vehicle.y}
        rx={w * 0.42}
        ry={12 * effectiveScale}
        opacity={0.15}
      />
      <div
        style={{
          position: 'absolute',
          left: currentX - w / 2,
          top: vehicle.y - h + idleRumble + roadBounce,
          width: w,
          height: h,
          transformOrigin: '50% 90%',
          transform: `scaleX(${flipX}) rotate(${brakeTilt}deg)`,
          pointerEvents: 'none',
        }}
      >
        {/* Headlight glow */}
        {(vehicle.headlightsOn || timeOfDay === 'night') && (
          <div
            style={{
              position: 'absolute',
              left: '86%',
              top: '48%',
              width: 180 * vehicle.scale,
              height: 90 * vehicle.scale,
              background: MONOCHROME_MODE
                ? 'linear-gradient(90deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 100%)'
                : 'linear-gradient(90deg, rgba(255,214,10,0.45) 0%, rgba(255,214,10,0) 100%)',
              clipPath: 'polygon(0% 35%, 100% 0%, 100% 100%, 0% 65%)',
              pointerEvents: 'none',
            }}
          />
        )}

        <svg viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`} width={w} height={h}>
          <path d={asset.backingPath} fill={backingFill} />
          <g fill={ink} fillRule="evenodd">
            <path d={asset.chassisPath} />
          </g>
          <g
            fill={ink}
            fillRule="evenodd"
            style={{
              transformOrigin: `${asset.wheelRearCenter[0]}px ${asset.wheelRearCenter[1]}px`,
              transform: `rotate(${wheelAngleDeg}deg)`,
            }}
          >
            <path d={asset.wheelRearPath} />
          </g>
          <g
            fill={ink}
            fillRule="evenodd"
            style={{
              transformOrigin: `${asset.wheelFrontCenter[0]}px ${asset.wheelFrontCenter[1]}px`,
              transform: `rotate(${wheelAngleDeg}deg)`,
            }}
          >
            <path d={asset.wheelFrontPath} />
          </g>
        </svg>

        {/* Cute cartoon exhaust puffs when moving */}
        {isMoving && vehicle.assetId !== 'vehicle_02_bicycle' && (
          <svg
            width={80}
            height={50}
            viewBox="0 0 80 50"
            style={{
              position: 'absolute',
              left: -56 * vehicle.scale,
              bottom: 18 * vehicle.scale,
              overflow: 'visible',
            }}
          >
            {[0, 1, 2].map((i) => {
              const p = ((frame * 1.3 + i * 10) % 30) / 30;
              const cx = interpolate(p, [0, 1], [65, 5]);
              const cy = interpolate(p, [0, 1], [34, 14 - i * 4]);
              const r = interpolate(p, [0, 1], [4, 13]);
              const op = interpolate(p, [0, 0.2, 1], [0, 0.45, 0]);
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="#D1D1D6"
                  fillOpacity={op}
                />
              );
            })}
          </svg>
        )}
      </div>
    </>
  );
};
