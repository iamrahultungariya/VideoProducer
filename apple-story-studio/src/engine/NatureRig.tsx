import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';
import { ASSET_CATALOG } from '../registry/assetCatalog';
import { SoftShadowEllipse } from './SketchFilter';
import type { TimeOfDay, WorldPropInstance } from '../schema/story.schema';

export const TreeOrPlantRig: React.FC<{
  prop: WorldPropInstance;
  timeOfDay?: TimeOfDay;
}> = ({ prop, timeOfDay = 'day' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const asset =
    prop.assetId === 'nature_03_potted_plant'
      ? ASSET_CATALOG.nature.nature_03_potted_plant
      : ASSET_CATALOG.world[prop.assetId as keyof typeof ASSET_CATALOG.world];

  if (!asset) return null;

  const [, , vw, vh] = asset.viewBox;
  const w = vw * prop.scale;
  const h = vh * prop.scale;

  const pop = spring({
    frame: Math.max(0, frame - prop.popInDelayFrames),
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  // Deterministic wind sway from ground anchor (crisp vector — zero blur!)
  const gust = noise2D(`wind-${prop.uid}`, frame * 0.022, prop.x * 0.01);
  const swayDeg =
    gust * prop.windStrength * 3.5 + Math.sin(frame * 0.055 + prop.x) * prop.windStrength * 1.2;
  const skewDeg = gust * prop.windStrength * 1.8;

  const isNight = timeOfDay === 'night';
  const ink = isNight ? '#E5E5EA' : prop.depth === 'far' ? '#48484A' : '#1D1D1F';
  const backingFill = isNight ? '#242428' : '#FFFFFF';

  return (
    <>
      <SoftShadowEllipse x={prop.x} y={prop.y} rx={w * 0.34} ry={10 * prop.scale} opacity={0.14} />
      <div
        style={{
          position: 'absolute',
          left: prop.x - w / 2,
          top: prop.y - h,
          width: w,
          height: h,
          transformOrigin: '50% 96%',
          transform: `scale(${pop}) rotate(${swayDeg}deg) skewX(${skewDeg}deg)`,
          pointerEvents: 'none',
        }}
      >
        <svg viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`} width={w} height={h}>
          <path d={asset.backingPath} fill={backingFill} />
          <g fill={ink} fillRule="evenodd">
            <path d={asset.path} />
          </g>
        </svg>
      </div>
    </>
  );
};

export const PetDogRig: React.FC<{
  x: number;
  toX?: number;
  y: number;
  durationFrames?: number;
  scale?: number;
  facing?: 'left' | 'right';
  happy?: boolean;
  timeOfDay?: TimeOfDay;
}> = ({
  x,
  toX,
  y,
  durationFrames = 90,
  scale = 0.3,
  facing = 'right',
  happy = true,
  timeOfDay = 'day',
}) => {
  const frame = useCurrentFrame();
  const dog = ASSET_CATALOG.nature.nature_02_pet_dog;
  const [, , vw, vh] = dog.viewBox;
  const w = vw * scale;
  const h = vh * scale;

  const endX = toX ?? x;
  const moveP = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const currentX = interpolate(moveP, [0, 1], [x, endX]);
  const isTrotting = Math.abs(endX - x) > 8 && moveP < 0.96;

  // Energetic visible tail wag + playful trot hop & body rock
  const tailSpeed = happy ? 0.55 : 0.18;
  const tailDeg = Math.sin(frame * tailSpeed) * (happy ? 26 : 8);
  const hopPhase = frame * (isTrotting ? 0.48 : 0.26);
  const happyHop = happy || isTrotting ? -Math.abs(Math.sin(hopPhase)) * (isTrotting ? 16 : 11) : 0;
  const bodyRock = isTrotting ? Math.sin(hopPhase) * 4.5 : Math.sin(frame * 0.16) * 1.8;

  const flipX = facing === 'right' ? -1 : 1; // Original dog faces left
  const isNight = timeOfDay === 'night';
  const ink = isNight ? '#F2F2F7' : '#1D1D1F';
  const backingFill = isNight ? '#242428' : '#FFFFFF';
  const shadowScale = Math.max(0.75, 1 + happyHop / 80);

  return (
    <>
      <SoftShadowEllipse
        x={currentX}
        y={y}
        rx={w * 0.4}
        ry={8 * scale}
        scale={shadowScale}
        opacity={0.16}
      />
      <div
        style={{
          position: 'absolute',
          left: currentX - w / 2,
          top: y - h + happyHop,
          width: w,
          height: h,
          transformOrigin: '50% 90%',
          transform: `scaleX(${flipX}) rotate(${bodyRock}deg)`,
          pointerEvents: 'none',
        }}
      >
        <svg viewBox={`${dog.viewBox[0]} ${dog.viewBox[1]} ${vw} ${vh}`} width={w} height={h} overflow="visible">
          {/* Tail rendered first behind/with clear swing */}
          <g
            fill={ink}
            fillRule="evenodd"
            style={{
              transformOrigin: `${dog.tailPivot[0]}px ${dog.tailPivot[1]}px`,
              transform: `rotate(${tailDeg}deg)`,
            }}
          >
            <path d={dog.tailPath} />
          </g>
          <path d={dog.backingPath} fill={backingFill} />
          <g fill={ink} fillRule="evenodd">
            <path d={dog.bodyPath} />
          </g>
        </svg>
      </div>
    </>
  );
};
