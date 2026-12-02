import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';
import { ASSET_CATALOG, type CharacterAsset } from '../registry/assetCatalog';
import {
  APPLE_THEME,
  CANONICAL_HUMAN_HEIGHT_PX,
  MONOCHROME_MODE,
  getCanonicalScale,
  resolveInkPalette,
} from '../theme/tokens';
import { computeExpressionSvgParts } from './expressionPaths';
import { SoftShadowEllipse } from './SketchFilter';
import { useAudioEnergy } from './AudioEnergyContext';
import type { CharacterActor, EmotionState, TimeOfDay } from '../schema/story.schema';

// Continuous harmonic phase helpers (zero segment-easing stutter)
const TAU = Math.PI * 2;

interface FaceOverlayProps {
  asset: CharacterAsset;
  emotion: EmotionState;
  isBlinking: boolean;
  mouthOpenAmount: number;
  frame: number;
  ink: string;
  backingFill: string;
}

export const FaceExpressionOverlay: React.FC<FaceOverlayProps> = ({
  asset,
  emotion,
  isBlinking,
  mouthOpenAmount,
  frame,
  ink,
  backingFill,
}) => {
  const parts = computeExpressionSvgParts({
    asset,
    emotion,
    isBlinking,
    mouthOpenAmount,
    frame,
    ink,
    backingFill,
  });

  return (
    <g>
      {parts.showOriginalEyes && (
        <g fill={ink} fillRule="evenodd">
          <path d={asset.eyesPath} />
        </g>
      )}

      {parts.showOriginalMouth && (
        <g fill={ink} fillRule="evenodd">
          <path d={asset.mouthPath} />
        </g>
      )}

      {parts.cheekBlush.length > 0 && (
        <g>
          {parts.cheekBlush.map((c, idx) => (
            <ellipse
              key={idx}
              cx={c.cx}
              cy={c.cy}
              rx={c.rx}
              ry={c.ry}
              fill={c.fill}
              opacity={c.opacity}
            />
          ))}
        </g>
      )}

      {parts.eyePaths.length > 0 && (
        <g stroke={ink} strokeWidth={3.2} strokeLinecap="round" fill="none">
          {parts.eyePaths.map((e, idx) =>
            e.kind === 'path' ? (
              <path key={idx} d={e.d} fill={e.fill} stroke={e.stroke} strokeWidth={e.strokeWidth} />
            ) : (
              <circle
                key={idx}
                cx={e.cx}
                cy={e.cy}
                r={e.r}
                fill={e.fill}
                stroke={e.stroke}
                strokeWidth={e.strokeWidth}
              />
            ),
          )}
        </g>
      )}

      {parts.browPaths.length > 0 && (
        <g stroke={ink} strokeWidth={2.8} strokeLinecap="round" fill="none">
          {parts.browPaths.map((d, idx) => (
            <path key={idx} d={d} />
          ))}
        </g>
      )}

      {parts.tearPaths.length > 0 && (
        <g>
          {parts.tearPaths.map((t, idx) => (
            <path
              key={idx}
              d={t.d}
              fill={MONOCHROME_MODE ? '#8E8E93' : APPLE_THEME.colors.accents.sky}
              opacity={t.opacity}
            />
          ))}
        </g>
      )}

      {parts.angerTransform && parts.angerPaths.length > 0 && (
        <g
          stroke={MONOCHROME_MODE ? ink : APPLE_THEME.colors.accents.red}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
          transform={parts.angerTransform}
        >
          {parts.angerPaths.map((d, idx) => (
            <path key={idx} d={d} />
          ))}
        </g>
      )}

      {parts.mouthNode && (
        <g>
          {parts.mouthNode.kind === 'ellipse' ? (
            <ellipse
              cx={parts.mouthNode.cx}
              cy={parts.mouthNode.cy}
              rx={parts.mouthNode.rx}
              ry={parts.mouthNode.ry}
              fill={parts.mouthNode.fill}
              stroke={parts.mouthNode.stroke}
              strokeWidth={parts.mouthNode.strokeWidth}
            />
          ) : (
            <path
              d={parts.mouthNode.d}
              fill={parts.mouthNode.fill}
              stroke={parts.mouthNode.stroke}
              strokeWidth={parts.mouthNode.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin={parts.mouthNode.lineJoin ?? 'round'}
            />
          )}
        </g>
      )}
    </g>
  );
};

export const CharacterRig: React.FC<{
  actor: CharacterActor;
  durationFrames: number;
  timeOfDay?: TimeOfDay;
  resolvedView?: 'auto' | 'front' | 'side' | 'back';
  otsScaleMultiplier?: number;
}> = ({
  actor,
  durationFrames,
  timeOfDay = 'day',
  resolvedView = 'auto',
  otsScaleMultiplier = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const audioEnergy = useAudioEnergy(actor.uid);

  const asset = ASSET_CATALOG.characters[actor.assetId as keyof typeof ASSET_CATALOG.characters];
  if (!asset) return null;

  const [, , vw, vh] = asset.viewBox;
  // Support canonical scale (scale=1 -> 300px) while preserving legacy raw scales (< 0.6)
  const effectiveScale =
    (actor.scale >= 0.6 ? getCanonicalScale(vh, CANONICAL_HUMAN_HEIGHT_PX) * actor.scale : actor.scale) *
    otsScaleMultiplier;
  const w = vw * effectiveScale;
  const h = vh * effectiveScale;

  // Position interpolation
  const endX = actor.toX ?? actor.x;
  const endY = actor.toY ?? actor.y;
  const isLocomotion = actor.action === 'walk' || actor.action === 'run';
  const isRun = actor.action === 'run';

  const moveProgress = interpolate(frame, [0, Math.max(1, durationFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: isLocomotion ? Easing.linear : Easing.inOut(Easing.cubic),
  });
  const posX = interpolate(moveProgress, [0, 1], [actor.x, endX]);
  const posY = interpolate(moveProgress, [0, 1], [actor.y, endY]);

  // Stride-to-Speed Lock (Zero Foot-Sliding) + Continuous Trig Kinematics
  const distance = Math.hypot(endX - actor.x, endY - actor.y);
  const legLengthPx = Math.max(80, (vh - asset.hipY) * effectiveScale);
  const stridePx = legLengthPx * (isRun ? 1.35 : 0.92);
  const defaultCycleFrames = isRun ? 17 : 29;
  const cycleFrames =
    isLocomotion && distance > 2
      ? Math.max(10, (Math.max(1, durationFrames - 1) * 2) / Math.max(1, Math.round(distance / stridePx)))
      : defaultCycleFrames;

  const cycleT = (((frame + actor.speechSeed * 5) % cycleFrames) + cycleFrames) % cycleFrames / cycleFrames;
  const theta = cycleT * TAU;
  const thetaOpp = theta + Math.PI;
  const thetaHead = ((((frame - 3 + actor.speechSeed * 5) % cycleFrames) + cycleFrames) % cycleFrames / cycleFrames) * TAU;

  // Thigh angles (Contact=±spread, Passing=0) — continuous cosine (zero stutter!)
  const thighMax = isRun ? 34 : 22;
  const shinBendMax = isRun ? 62 : 36;

  // Left Leg 2-Bone FK (0: Contact Forward, 0.25: Midstance, 0.5: Contact Back, 0.75: Passing Forward w/ Knee Bend)
  const thighLeftDeg = isLocomotion ? -Math.cos(theta) * thighMax : 0;
  const shinLeftDeg = isLocomotion ? Math.max(0, Math.sin(theta - 0.55)) * shinBendMax : 0;

  // Right Leg exact 0.5 cycle offset (PI radians)
  const thighRightDeg = isLocomotion ? -Math.cos(thetaOpp) * thighMax : 0;
  const shinRightDeg = isLocomotion ? Math.max(0, Math.sin(thetaOpp - 0.55)) * shinBendMax : 0;

  // Acting-aware speech gate: when audioEnergy is tracked per speaker, only animate
  // speech/gestures while this character is actively speaking (silence = restrained listening).
  const isActivelySpeaking =
    Boolean(actor.speaking) && (audioEnergy === null || audioEnergy > 0.03);
  const speechDrive = isActivelySpeaking
    ? audioEnergy !== null
      ? Math.min(1, 0.35 + audioEnergy * 1.35)
      : 1
    : 0;

  // 2-Bone Parent-Child Arm FK (opposite to legs + motivated gesture presets)
  let upperArmLeftDeg = 0;
  let forearmLeftDeg = 0;
  let upperArmRightDeg = 0;
  let forearmRightDeg = 0;
  const gesture = actor.gesture ?? 'none';

  if (isLocomotion) {
    const armMax = isRun ? 28 : 18;
    // Left arm swings opposite to left leg (in phase with right leg)
    upperArmLeftDeg = Math.cos(theta) * armMax;
    forearmLeftDeg = -14 - Math.max(0, Math.sin(theta - 0.35)) * (isRun ? 24 : 14);
    // Right arm swings opposite to right leg
    upperArmRightDeg = Math.cos(thetaOpp) * armMax;
    forearmRightDeg = -14 - Math.max(0, Math.sin(thetaOpp - 0.35)) * (isRun ? 24 : 14);

    // Blend front arm into conversational gesture only while actively speaking
    if (isActivelySpeaking && gesture !== 'none') {
      upperArmLeftDeg = upperArmLeftDeg * 0.35 - 24 + Math.sin(frame * 0.22 + actor.speechSeed) * 8 * speechDrive;
      forearmLeftDeg = -34 + Math.cos(frame * 0.26 + actor.speechSeed) * 10 * speechDrive;
    }
  } else if (actor.action === 'wave' || gesture === 'wave') {
    // Motivated greeting wave: brief wave during opening beat (frames 0..48), then settle
    const waveEnvelope = interpolate(frame, [0, 8, 40, 56], [0, 1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    upperArmLeftDeg = waveEnvelope * (124 + Math.sin(frame * 0.32) * 14);
    forearmLeftDeg = waveEnvelope * (16 + Math.cos(frame * 0.32) * 12);
    upperArmRightDeg = 2;
    forearmRightDeg = -6;
  } else if (!isActivelySpeaking) {
    // Listener / resting pose: stillness with subtle grounded posture (no robotic waving)
    upperArmLeftDeg = 2;
    forearmLeftDeg = -6;
    upperArmRightDeg = -2;
    forearmRightDeg = 6;
  } else if (gesture === 'point') {
    upperArmLeftDeg = -70 + Math.sin(frame * 0.12 + actor.speechSeed) * 3 * speechDrive;
    forearmLeftDeg = -8 + Math.cos(frame * 0.12 + actor.speechSeed) * 2 * speechDrive;
    upperArmRightDeg = 3;
    forearmRightDeg = -8;
  } else if (gesture === 'open_palm') {
    upperArmLeftDeg = -32 + Math.sin(frame * 0.16 + actor.speechSeed) * 5 * speechDrive;
    forearmLeftDeg = -26 + Math.cos(frame * 0.16 + actor.speechSeed) * 6 * speechDrive;
    upperArmRightDeg = 24 - Math.sin(frame * 0.16 + actor.speechSeed) * 4 * speechDrive;
    forearmRightDeg = 20 - Math.cos(frame * 0.16 + actor.speechSeed) * 5 * speechDrive;
  } else if (gesture === 'think') {
    upperArmLeftDeg = -46 + Math.sin(frame * 0.08 + actor.speechSeed) * 2;
    forearmLeftDeg = -64 + Math.cos(frame * 0.08 + actor.speechSeed) * 3;
    upperArmRightDeg = 4;
    forearmRightDeg = -10;
  } else if (gesture === 'explain' || (actor.action === 'talk' && gesture !== 'none')) {
    upperArmLeftDeg = -16 + Math.sin(frame * 0.18 + actor.speechSeed) * 8 * speechDrive;
    forearmLeftDeg = -24 + Math.cos(frame * 0.22 + actor.speechSeed) * 10 * speechDrive;
    upperArmRightDeg = 12 - Math.sin(frame * 0.16 + actor.speechSeed + 1.2) * 6 * speechDrive;
    forearmRightDeg = 16 + Math.cos(frame * 0.2 + actor.speechSeed + 1.2) * 8 * speechDrive;
  }

  // Weight-bearing 2-beat vertical bounce: smooth harmonic (zero inverted high-point)
  let bobY = 0;
  let tiltDeg = 0;
  let headCounterDeg = 0;
  let scaleX = 1;
  let scaleY = 1;
  let shadowPulse = 1;

  if (actor.action === 'idle' || actor.action === 'sit') {
    const breath = Math.sin(frame * 0.08 + actor.speechSeed);
    scaleY = 1 + breath * 0.012;
    scaleX = 1 - breath * 0.006;
  } else if (isLocomotion) {
    const downPx = (isRun ? 5 : 3.5) * actor.scale * 3.0;
    const upPx = (isRun ? 18 : 8.5) * actor.scale * 3.0;
    bobY = -Math.abs(Math.sin(theta)) * upPx + ((1 - Math.cos(theta * 2)) * 0.5) * downPx * 0.35;
    tiltDeg = isRun ? 7.5 : 2.6;
    headCounterDeg = Math.sin(thetaHead) * 1.4;
    shadowPulse = 0.92 + Math.abs(Math.cos(theta)) * 0.14;
  } else if (actor.action === 'talk') {
    if (isActivelySpeaking) {
      const talkBounce = Math.sin(frame * 0.22 + actor.speechSeed);
      bobY = -Math.abs(talkBounce) * 2.4 * actor.scale * speechDrive;
      tiltDeg = noise2D(`talk-tilt-${actor.uid}`, frame * 0.08, actor.speechSeed) * 1.4 * speechDrive;
    } else {
      // Listening: subtle breathing only
      const breath = Math.sin(frame * 0.07 + actor.speechSeed);
      scaleY = 1 + breath * 0.009;
      scaleX = 1 - breath * 0.004;
    }
  } else if (actor.action === 'jump') {
    const jumpLoop = Math.abs(Math.sin(frame * 0.14));
    bobY = -jumpLoop * 55 * actor.scale;
    scaleY = 1 + (jumpLoop > 0.3 ? 0.04 : -0.05);
    scaleX = 1 / scaleY;
  } else if (actor.action === 'wave') {
    const waveTiltEnv = interpolate(frame, [0, 8, 40, 56], [0, 1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    tiltDeg = Math.sin(frame * 0.18) * 1.8 * waveTiltEnv;
    bobY = Math.sin(frame * 0.18) * -2.0 * actor.scale * waveTiltEnv;
  }

  // Emotion posture modifiers (restrained, no robotic loops)
  if (actor.emotion === 'crying') {
    const quiver = noise2D(`cry-${actor.uid}`, frame * 0.45, 0) * 2.2;
    tiltDeg += 3.5 + quiver * 0.5;
    bobY += Math.abs(Math.sin(frame * 0.35)) * 3 * actor.scale;
  } else if (actor.emotion === 'happy_laugh') {
    bobY += -2.5 * actor.scale;
    tiltDeg += -1.2;
  } else if (actor.emotion === 'sad') {
    tiltDeg += 3.2;
  } else if (actor.emotion === 'surprised') {
    const pop = spring({ frame, fps, config: { damping: 12, stiffness: 180 } });
    scaleY *= interpolate(pop, [0, 1], [1.04, 1]);
  }

  // Auto-blink
  const blinkMod = (frame + Math.round(actor.speechSeed * 29)) % 115;
  const isBlinking = blinkMod >= 111;

  // Per-speaker audio-reactive lip-sync
  const fallbackSyllable =
    (Math.sin(frame * 0.58 + actor.speechSeed * 7) * 0.5 + 0.5) *
    (0.45 + 0.55 * Math.abs(noise2D(`lip-${actor.uid}`, frame * 0.28, actor.speechSeed)));
  const mouthOpenAmount = actor.speaking
    ? Math.max(0, Math.min(1, audioEnergy !== null ? audioEnergy : fallbackSyllable))
    : 0;

  const flipX = actor.facing === 'left' ? -1 : 1;
  const palette = resolveInkPalette(timeOfDay);
  const ink = palette.ink;
  const frontFill = MONOCHROME_MODE ? palette.frontFill : (actor.tintFill ?? palette.frontFill);
  const rearFill = palette.rearFill; // Depth separation on rear limbs!

  const safeUid = actor.uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  const clipThighL = `clip-${safeUid}-thigh-l`;
  const clipShinL = `clip-${safeUid}-shin-l`;
  const clipThighR = `clip-${safeUid}-thigh-r`;
  const clipShinR = `clip-${safeUid}-shin-r`;
  const clipTorso = `clip-${safeUid}-torso`;
  const clipHead = `clip-${safeUid}-head`;
  const clipUpperArmL = `clip-${safeUid}-uarm-l`;
  const clipForearmL = `clip-${safeUid}-farm-l`;
  const clipUpperArmR = `clip-${safeUid}-uarm-r`;
  const clipForearmR = `clip-${safeUid}-farm-r`;

  const hipY = asset.hipY;
  const kneeY = asset.kneeY;
  const neckY = asset.neckY;
  const hipMid = asset.hipCenterX;
  const [legLX, legLY] = asset.legLeftPivot;
  const [legRX, legRY] = asset.legRightPivot;

  // Front leg is whichever leg is currently forward (more negative thighDeg)
  const leftLegInFront = thighLeftDeg <= thighRightDeg;

  const hasArmLeft = Boolean(asset.armLeftPath && asset.shoulderLeft && asset.elbowLeft);
  const hasArmRight = Boolean(asset.armRightPath && asset.shoulderRight && asset.elbowRight);
  const effectiveView =
    resolvedView !== 'auto'
      ? resolvedView
      : isLocomotion
        ? 'side'
        : actor.view && actor.view !== 'auto'
          ? actor.view
          : 'front';
  const walkFrames = effectiveView === 'side' ? asset.poseLibrary?.walkFrames : undefined;
  const backOtsMarkup = effectiveView === 'back' ? asset.poseLibrary?.backOtsMarkup : undefined;
  const useWalkFrames = Boolean(walkFrames && walkFrames.length > 0);
  const useBackOts = Boolean(backOtsMarkup);

  const renderFkLeg = (side: 'left' | 'right', isFront: boolean) => {
    const isLeft = side === 'left';
    const thighDeg = isLeft ? thighLeftDeg : thighRightDeg;
    const shinDeg = isLeft ? shinLeftDeg : shinRightDeg;
    const [px, py] = isLeft ? [legLX, legLY] : [legRX, legRY];
    const thighClip = isLeft ? clipThighL : clipThighR;
    const shinClip = isLeft ? clipShinL : clipShinR;
    const fill = isFront ? frontFill : rearFill;

    return (
      <g
        key={side}
        style={{
          transformOrigin: `${px}px ${py}px`,
          transform: `rotate(${thighDeg}deg)`,
        }}
      >
        {/* Thigh */}
        <g clipPath={`url(#${thighClip})`}>
          <path d={asset.backingPath} fill={fill} />
          <g fill={ink} fillRule="evenodd">
            <path d={asset.bodyPath} />
          </g>
        </g>

        {/* Knee Joint Overlap Cap */}
        <circle cx={px} cy={kneeY} r={22} fill={fill} />

        {/* Nested Parent-Child Shin + Shoe */}
        <g
          clipPath={`url(#${shinClip})`}
          style={{
            transformOrigin: `${px}px ${kneeY}px`,
            transform: `rotate(${shinDeg}deg)`,
          }}
        >
          <path d={asset.backingPath} fill={fill} />
          <g fill={ink} fillRule="evenodd">
            <path d={asset.bodyPath} />
          </g>
        </g>
      </g>
    );
  };

  const renderFrontArm = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const armPath = isLeft ? asset.armLeftPath : asset.armRightPath;
    const armBacking = isLeft ? asset.armLeftBackingPath : asset.armRightBackingPath;
    const shoulder = isLeft ? asset.shoulderLeft : asset.shoulderRight;
    const elbow = isLeft ? asset.elbowLeft : asset.elbowRight;
    if (!armPath || !shoulder || !elbow) return null;

    const upperDeg = isLeft ? upperArmLeftDeg : upperArmRightDeg;
    const foreDeg = isLeft ? forearmLeftDeg : forearmRightDeg;
    const clipU = isLeft ? clipUpperArmL : clipUpperArmR;
    const clipF = isLeft ? clipForearmL : clipForearmR;

    return (
      <g
        key={`arm-${side}`}
        style={{
          transformOrigin: `${shoulder[0]}px ${shoulder[1]}px`,
          transform: `rotate(${upperDeg}deg)`,
        }}
      >
        <g clipPath={`url(#${clipU})`}>
          {armBacking && <path d={armBacking} fill={rearFill} />}
          <g fill={ink} fillRule="evenodd">
            <path d={armPath} />
          </g>
        </g>
        <circle cx={elbow[0]} cy={elbow[1]} r={14} fill={rearFill} />
        <g
          clipPath={`url(#${clipF})`}
          style={{
            transformOrigin: `${elbow[0]}px ${elbow[1]}px`,
            transform: `rotate(${foreDeg}deg)`,
          }}
        >
          {armBacking && <path d={armBacking} fill={rearFill} />}
          <g fill={ink} fillRule="evenodd">
            <path d={armPath} />
          </g>
        </g>
      </g>
    );
  };

  const renderWalkFrames = () => {
    if (!walkFrames || walkFrames.length === 0) return null;
    const frameIdx = Math.floor(cycleT * walkFrames.length) % walkFrames.length;
    const wf = walkFrames[frameIdx] ?? walkFrames[0];
    const mouthPt = wf.mouthAnchor;
    const eyePt = wf.eyeAnchor;

    return (
      <svg
        viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`}
        width={w}
        height={h}
        overflow="visible"
      >
        <g dangerouslySetInnerHTML={{ __html: wf.markup }} />
        {/* Side-profile blink lid */}
        {isBlinking && eyePt && !asset.hasSunglasses && (
          <line
            x1={eyePt[0] - 6}
            y1={eyePt[1]}
            x2={eyePt[0] + 6}
            y2={eyePt[1]}
            stroke={ink}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        )}
        {/* Side-profile lip-sync mouth */}
        {mouthPt && (
          isActivelySpeaking || mouthOpenAmount > 0.06 ? (
            <ellipse
              cx={mouthPt[0]}
              cy={mouthPt[1]}
              rx={5.5 + mouthOpenAmount * 3.5}
              ry={2.0 + mouthOpenAmount * 6.5}
              fill={ink}
            />
          ) : (
            <path
              d={`M ${mouthPt[0] - 7} ${mouthPt[1]} Q ${mouthPt[0]} ${mouthPt[1] + 2} ${mouthPt[0] + 5} ${mouthPt[1]}`}
              stroke={ink}
              strokeWidth={2.8}
              strokeLinecap="round"
              fill="none"
            />
          )
        )}
      </svg>
    );
  };

  const renderBackOts = () => {
    if (!backOtsMarkup) return null;
    return (
      <svg
        viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`}
        width={w}
        height={h}
        overflow="visible"
      >
        <g dangerouslySetInnerHTML={{ __html: backOtsMarkup }} />
      </svg>
    );
  };

  return (
    <>
      <SoftShadowEllipse
        x={posX}
        y={posY}
        rx={w * 0.35}
        ry={10 * effectiveScale}
        scale={shadowPulse}
        opacity={0.16}
      />
      <div
        style={{
          position: 'absolute',
          left: posX - w / 2,
          top: posY - h + (useWalkFrames ? 0 : bobY),
          width: w,
          height: h,
          transformOrigin: '50% 96%',
          transform: `scaleX(${flipX * scaleX}) scaleY(${scaleY}) rotate(${useWalkFrames || useBackOts ? tiltDeg * 0.2 : tiltDeg}deg)`,
          pointerEvents: 'none',
        }}
      >
        {useWalkFrames ? (
          renderWalkFrames()
        ) : useBackOts ? (
          renderBackOts()
        ) : (
          <svg
            viewBox={`${asset.viewBox[0]} ${asset.viewBox[1]} ${vw} ${vh}`}
            width={w}
            height={h}
            overflow="visible"
          >
            <defs>
              <clipPath id={clipThighL}>
                <rect x={-120} y={hipY - 18} width={hipMid + 120} height={kneeY - hipY + 22} />
              </clipPath>
              <clipPath id={clipShinL}>
                <rect x={-140} y={kneeY - 2} width={hipMid + 140} height={vh - kneeY + 150} />
              </clipPath>
              <clipPath id={clipThighR}>
                <rect x={hipMid} y={hipY - 18} width={vw - hipMid + 120} height={kneeY - hipY + 22} />
              </clipPath>
              <clipPath id={clipShinR}>
                <rect x={hipMid} y={kneeY - 2} width={vw - hipMid + 150} height={vh - kneeY + 150} />
              </clipPath>
              <clipPath id={clipTorso}>
                <rect x={-120} y={neckY - 6} width={vw + 240} height={hipY - neckY + 14} />
              </clipPath>
              <clipPath id={clipHead}>
                <rect x={-120} y={-80} width={vw + 240} height={neckY + 88} />
              </clipPath>
              {hasArmLeft && (
                <>
                  <clipPath id={clipUpperArmL}>
                    <rect x={-120} y={-80} width={vw + 240} height={asset.elbowLeft![1] + 83} />
                  </clipPath>
                  <clipPath id={clipForearmL}>
                    <rect
                      x={-140}
                      y={asset.elbowLeft![1] - 2}
                      width={vw + 280}
                      height={vh - asset.elbowLeft![1] + 140}
                    />
                  </clipPath>
                </>
              )}
              {hasArmRight && (
                <>
                  <clipPath id={clipUpperArmR}>
                    <rect x={-120} y={-80} width={vw + 240} height={asset.elbowRight![1] + 83} />
                  </clipPath>
                  <clipPath id={clipForearmR}>
                    <rect
                      x={-140}
                      y={asset.elbowRight![1] - 2}
                      width={vw + 280}
                      height={vh - asset.elbowRight![1] + 140}
                    />
                  </clipPath>
                </>
              )}
            </defs>

            {/* Back Free Arms (Parent-Child FK: Upper Arm -> Forearm) */}
            {hasArmLeft && renderFrontArm('left')}
            {hasArmRight && renderFrontArm('right')}

            {/* Seamless Hip Joint Backing Cap behind legs */}
            {isLocomotion && (
              <ellipse
                cx={hipMid}
                cy={hipY + 6}
                rx={vw * 0.24}
                ry={30}
                fill={rearFill}
              />
            )}

            {/* 2-Bone FK Alternating Legs (fallback when walkRig not present) */}
            {isLocomotion ? (
              <>
                {leftLegInFront ? renderFkLeg('right', false) : renderFkLeg('left', false)}
                {leftLegInFront ? renderFkLeg('left', true) : renderFkLeg('right', true)}
              </>
            ) : (
              <>
                <path d={asset.backingPath} fill={frontFill} />
                <g fill={ink} fillRule="evenodd">
                  <path d={asset.bodyPath} />
                </g>
              </>
            )}

            {/* Torso (separated from Head — never swings from neckY!) */}
            {isLocomotion && (
              <g clipPath={`url(#${clipTorso})`}>
                <path d={asset.backingPath} fill={frontFill} />
                <g fill={ink} fillRule="evenodd">
                  <path d={asset.bodyPath} />
                </g>
              </g>
            )}

            {/* Head + Expressions (independent headCounterDeg around neckY) */}
            <g
              clipPath={isLocomotion ? `url(#${clipHead})` : undefined}
              style={{
                transformOrigin: `${hipMid}px ${neckY}px`,
                transform: isLocomotion ? `rotate(${headCounterDeg}deg)` : undefined,
              }}
            >
              {isLocomotion && (
                <>
                  <path d={asset.backingPath} fill={frontFill} />
                  <g fill={ink} fillRule="evenodd">
                    <path d={asset.bodyPath} />
                  </g>
                </>
              )}
              <FaceExpressionOverlay
                asset={asset}
                emotion={actor.emotion}
                isBlinking={isBlinking}
                mouthOpenAmount={mouthOpenAmount}
                frame={frame}
                ink={ink}
                backingFill={frontFill}
              />
            </g>
          </svg>
        )}
      </div>
    </>
  );
};
