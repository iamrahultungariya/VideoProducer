import React from 'react';
import { Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useAudioData, visualizeAudio } from '@remotion/media-utils';
import { APPLE_THEME } from '../theme/tokens';
import type { AudioCue, SceneSpec } from '../schema/story.schema';
import { AppleCardBadge } from './SketchFilter';
import { CameraRig } from './CameraRig';
import { StageCanvas } from './StageCanvas';
import { TreeOrPlantRig, PetDogRig } from './NatureRig';
import { ArchitectureRig } from './ArchitectureRig';
import { VehicleRig } from './VehicleRig';
import { CharacterRig } from './CharacterRig';
import { BubbleFX } from './BubbleFX';
import { AppleCaptions } from './AppleCaptions';
import { AudioEnergyProvider, useAudioEnergy } from './AudioEnergyContext';

const isNatureProp = (assetId: string) =>
  assetId.startsWith('tree_') || assetId === 'nature_03_potted_plant';

function resolveCueSrc(src: string): string {
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
    return src;
  }
  return staticFile(src);
}

const SingleCueAudioTracker: React.FC<{
  cue: AudioCue;
  onEnergy: (speakerUid: string | undefined, val: number) => void;
}> = ({ cue }) => {
  const src = resolveCueSrc(cue.src);
  return (
    <Sequence from={cue.startFrame} durationInFrames={cue.durationFrames}>
      <Audio src={src} volume={cue.volume} />
    </Sequence>
  );
};

/**
 * Evaluates visualizeAudio energy for each active speaker cue in the scene,
 * then provides speaker-isolated lip-sync energy down to CharacterRig.
 */
const CueEnergyEvaluator: React.FC<{
  cues: AudioCue[];
  children: React.ReactNode;
}> = ({ cues, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const parentGlobal = useAudioEnergy();

  const speakerEnergies: Record<string, number> = {};
  for (const cue of cues) {
    const src = resolveCueSrc(cue.src);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const audioData = useAudioData(src);
    const localF = frame - cue.startFrame;
    const active =
      localF >= 0 && (cue.durationFrames === undefined || localF < cue.durationFrames);

    if (cue.speakerUid) {
      if (active && audioData) {
        const bins = visualizeAudio({
          fps,
          frame: localF,
          audioData,
          numberOfSamples: 16,
        });
        const vocal = bins.slice(1, 9);
        const avg = vocal.reduce((a, b) => a + b, 0) / Math.max(1, vocal.length);
        const val = Math.min(1, avg * 7.5);
        speakerEnergies[cue.speakerUid] = Math.max(
          speakerEnergies[cue.speakerUid] ?? 0,
          val,
        );
      } else if (!(cue.speakerUid in speakerEnergies)) {
        speakerEnergies[cue.speakerUid] = 0;
      }
    }
  }

  return (
    <AudioEnergyProvider energy={parentGlobal} speakerEnergies={speakerEnergies}>
      {children}
    </AudioEnergyProvider>
  );
};

export function resolveActiveSpeakerUid(scene: SceneSpec, frame: number): string | null {
  const cues = (scene.audioCues ?? []).filter((c) => Boolean(c.speakerUid));
  if (cues.length > 0) {
    const active = cues.find(
      (c) =>
        frame >= c.startFrame &&
        (c.durationFrames === undefined || frame < c.startFrame + c.durationFrames),
    );
    if (active?.speakerUid) return active.speakerUid;

    // Hold previous speaker during short pauses between dialogue turns
    let latestPast: AudioCue | null = null;
    for (const c of cues) {
      if (c.startFrame <= frame && (!latestPast || c.startFrame >= latestPast.startFrame)) {
        latestPast = c;
      }
    }
    if (latestPast?.speakerUid) return latestPast.speakerUid;
    return cues[0].speakerUid ?? null;
  }

  const speakingActor = scene.characters.find((c) => c.speaking);
  return speakingActor?.uid ?? scene.characters[0]?.uid ?? null;
}

export const SceneRenderer: React.FC<{
  scene: SceneSpec;
  isShort?: boolean;
}> = ({ scene, isShort = false }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const stageScale = isShort ? 0.72 : 1;
  const stageOffsetX = isShort ? -(1920 * stageScale - width) / 2 : 0;
  const stageOffsetY = isShort ? (height - 1080 * stageScale) * 0.45 : 0;

  const activeSpeakerUid = resolveActiveSpeakerUid(scene, frame);
  const isOtsScene =
    scene.shotType === 'ots' &&
    scene.otsAutoSwitch !== false &&
    scene.characters.length >= 2 &&
    activeSpeakerUid !== null;

  const focusActor =
    scene.characters.find((c) => c.uid === activeSpeakerUid) ?? scene.characters[0] ?? null;
  let focusTarget: { x: number; y: number } | null = null;
  if (focusActor) {
    const isLoc = focusActor.action === 'walk' || focusActor.action === 'run';
    const p = interpolate(frame, [0, Math.max(1, scene.durationFrames - 1)], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: isLoc ? Easing.linear : Easing.inOut(Easing.cubic),
    });
    const fx = interpolate(p, [0, 1], [focusActor.x, focusActor.toX ?? focusActor.x]);
    const fy = interpolate(p, [0, 1], [focusActor.y, focusActor.toY ?? focusActor.y]);
    focusTarget = {
      x: fx * stageScale + stageOffsetX,
      y: fy * stageScale + stageOffsetY,
    };
  }

  const resolvedCharacters = scene.characters
    .map((actor, idx) => {
      const isLocomotion = actor.action === 'walk' || actor.action === 'run';
      let resolvedView: 'front' | 'side' | 'back' = 'front';
      let otsScaleMultiplier = 1;
      let zOrder = 1;

      if (isLocomotion) {
        resolvedView = 'side';
      } else if (actor.view && actor.view !== 'auto') {
        resolvedView = actor.view;
        if (resolvedView === 'back') {
          otsScaleMultiplier = 1.28;
          zOrder = 2;
        }
      } else if (isOtsScene) {
        if (actor.uid === activeSpeakerUid) {
          resolvedView = 'front';
          zOrder = 1;
        } else if (idx <= 1 || scene.characters[0]?.uid === activeSpeakerUid) {
          resolvedView = 'back';
          otsScaleMultiplier = 1.28;
          zOrder = 2;
        }
      }
      return { actor, resolvedView, otsScaleMultiplier, zOrder };
    })
    .sort((a, b) => a.zOrder - b.zOrder);

  const farProps = scene.props.filter((p) => p.depth === 'far');
  const midProps = scene.props.filter((p) => p.depth === 'mid');
  const nearProps = scene.props.filter((p) => p.depth === 'near');

  const renderProp = (prop: (typeof scene.props)[number]) =>
    isNatureProp(prop.assetId) ? (
      <TreeOrPlantRig key={prop.uid} prop={prop} timeOfDay={scene.timeOfDay} />
    ) : (
      <ArchitectureRig key={prop.uid} prop={prop} timeOfDay={scene.timeOfDay} />
    );

  const stageContent = (
    <div
      style={{
        width,
        height,
        position: 'relative',
        backgroundColor:
          scene.timeOfDay === 'night'
            ? APPLE_THEME.colors.skyNightTop
            : APPLE_THEME.colors.canvas,
        overflow: 'hidden',
      }}
    >
      {(scene.audioCues ?? []).map((cue) => (
        <SingleCueAudioTracker key={cue.uid} cue={cue} onEnergy={() => {}} />
      ))}

      <StageCanvas
        timeOfDay={scene.timeOfDay}
        weather={scene.weather}
        windStrength={scene.windStrength}
        fallingLeavesCount={scene.fallingLeavesCount}
        groundY={isShort ? scene.groundY * stageScale + stageOffsetY : scene.groundY}
      >
        <CameraRig
          camera={scene.camera}
          durationFrames={scene.durationFrames}
          shotType={scene.shotType}
          focusTarget={focusTarget}
          isShort={isShort}
        >
          <div
            style={{
              position: 'absolute',
              left: stageOffsetX,
              top: stageOffsetY,
              width: 1920,
              height: 1080,
              transformOrigin: '0 0',
              transform: `scale(${stageScale})`,
            }}
          >
            {farProps.map(renderProp)}
            {midProps.map(renderProp)}

            {scene.vehicles.map((v) => (
              <VehicleRig
                key={v.uid}
                vehicle={v}
                durationFrames={scene.durationFrames}
                timeOfDay={scene.timeOfDay}
              />
            ))}

            {scene.petDog && (
              <PetDogRig
                x={scene.petDog.x}
                toX={scene.petDog.toX}
                y={scene.petDog.y}
                durationFrames={scene.durationFrames}
                scale={scene.petDog.scale}
                facing={scene.petDog.facing}
                happy={scene.petDog.happy}
                timeOfDay={scene.timeOfDay}
              />
            )}

            {resolvedCharacters.map(({ actor, resolvedView, otsScaleMultiplier }) => (
              <CharacterRig
                key={actor.uid}
                actor={actor}
                durationFrames={scene.durationFrames}
                timeOfDay={scene.timeOfDay}
                resolvedView={resolvedView}
                otsScaleMultiplier={otsScaleMultiplier}
              />
            ))}

            {nearProps.map(renderProp)}

            {scene.bubbles.map((b) => (
              <BubbleFX key={b.uid} bubble={b} timeOfDay={scene.timeOfDay} />
            ))}
          </div>
        </CameraRig>
      </StageCanvas>

      {scene.cardLabel && (
        <div
          style={{
            position: 'absolute',
            left: isShort ? APPLE_THEME.safeZones.short9x16.horizontal : 48,
            top: isShort ? APPLE_THEME.safeZones.short9x16.top - 56 : 36,
            pointerEvents: 'none',
          }}
        >
          <AppleCardBadge label={scene.cardLabel} isNight={scene.timeOfDay === 'night'} />
        </div>
      )}

      <AppleCaptions
        captions={scene.captions}
        isShort={isShort}
        timeOfDay={scene.timeOfDay}
      />
    </div>
  );

  const audioCues = scene.audioCues ?? [];
  if (audioCues.length > 0) {
    return <CueEnergyEvaluator cues={audioCues}>{stageContent}</CueEnergyEvaluator>;
  }

  return stageContent;
};
