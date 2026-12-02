import React from 'react';
import { Audio, Series, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useAudioData, visualizeAudio } from '@remotion/media-utils';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { fade } from '@remotion/transitions/fade';
import type { StoryProject } from '../schema/story.schema';
import { SceneRenderer } from '../engine/SceneRenderer';
import { AudioEnergyProvider } from '../engine/AudioEnergyContext';

export const TRANSITION_FRAMES = 12;

export function getStoryDurationInFrames(project: StoryProject): number {
  const totalScenes = project.scenes.reduce((acc, s) => acc + s.durationFrames, 0);
  const mode = project.transitionMode ?? 'cut';
  if (mode === 'cut') {
    return Math.max(30, totalScenes);
  }
  const overlap = Math.max(0, project.scenes.length - 1) * TRANSITION_FRAMES;
  return Math.max(30, totalScenes - overlap);
}

function resolveAudioSrc(audioSrc?: string): string | null {
  if (!audioSrc) return null;
  if (audioSrc.startsWith('http://') || audioSrc.startsWith('https://') || audioSrc.startsWith('/')) {
    return audioSrc;
  }
  return staticFile(audioSrc);
}

const AudioSyncedLayer: React.FC<{
  audioSrc: string;
  children: React.ReactNode;
}> = ({ audioSrc, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const audioData = useAudioData(audioSrc);

  let energy: number | null = null;
  if (audioData) {
    const samples = visualizeAudio({
      fps,
      frame,
      audioData,
      numberOfSamples: 16,
    });
    const vocalBins = samples.slice(1, 9);
    const avg = vocalBins.reduce((a, b) => a + b, 0) / Math.max(1, vocalBins.length);
    energy = Math.min(1, avg * 6.5);
  }

  return (
    <AudioEnergyProvider energy={energy}>
      <Audio src={audioSrc} volume={0.35} />
      {children}
    </AudioEnergyProvider>
  );
};

export const StoryComposition: React.FC<{
  project: StoryProject;
  isShort?: boolean;
}> = ({ project, isShort = false }) => {
  const resolvedAudio = resolveAudioSrc(project.audioSrc);
  const mode = project.transitionMode ?? 'cut';

  const body =
    mode === 'cut' ? (
      <Series>
        {project.scenes.map((scene) => (
          <Series.Sequence key={scene.id} durationInFrames={scene.durationFrames}>
            <SceneRenderer scene={scene} isShort={isShort} />
          </Series.Sequence>
        ))}
      </Series>
    ) : (
      <TransitionSeries>
        {project.scenes.map((scene, index) => (
          <React.Fragment key={scene.id}>
            <TransitionSeries.Sequence durationInFrames={scene.durationFrames}>
              <SceneRenderer scene={scene} isShort={isShort} />
            </TransitionSeries.Sequence>
            {index < project.scenes.length - 1 && (
              <TransitionSeries.Transition
                presentation={
                  mode === 'slide' ? slide({ direction: 'from-right' }) : fade()
                }
                timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
              />
            )}
          </React.Fragment>
        ))}
      </TransitionSeries>
    );

  if (resolvedAudio) {
    return <AudioSyncedLayer audioSrc={resolvedAudio}>{body}</AudioSyncedLayer>;
  }

  return <AudioEnergyProvider energy={null}>{body}</AudioEnergyProvider>;
};
