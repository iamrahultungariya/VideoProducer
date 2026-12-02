import React from 'react';
import { Composition } from 'remotion';
import { StoryCompositionPropsSchema, type StoryProject } from './schema/story.schema';
import {
  DEMO_STORY_WITH_AUDIO,
  STREET_COMMUTE_STORY,
  WFH_CREATOR_SHORT,
} from './stories/templates';
import { WALK_RUN_TALK_10S } from './stories/walkRunTalk10s';
import { BAS_5_MIN_STORY } from './stories/bas5MinStory';
import {
  StoryComposition,
  getStoryDurationInFrames,
} from './compositions/StoryComposition';

type CompositionProps = {
  project: StoryProject;
  isShort?: boolean;
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition<typeof StoryCompositionPropsSchema, CompositionProps>
        id="Story16x9"
        component={StoryComposition}
        schema={StoryCompositionPropsSchema}
        durationInFrames={getStoryDurationInFrames(DEMO_STORY_WITH_AUDIO)}
        fps={DEMO_STORY_WITH_AUDIO.fps}
        width={1920}
        height={1080}
        defaultProps={{
          project: DEMO_STORY_WITH_AUDIO,
          isShort: false,
        }}
        calculateMetadata={({ props }) => ({
          durationInFrames: getStoryDurationInFrames(props.project),
          fps: props.project.fps,
        })}
      />
      <Composition<typeof StoryCompositionPropsSchema, CompositionProps>
        id="Short9x16"
        component={StoryComposition}
        schema={StoryCompositionPropsSchema}
        durationInFrames={getStoryDurationInFrames(DEMO_STORY_WITH_AUDIO)}
        fps={DEMO_STORY_WITH_AUDIO.fps}
        width={1080}
        height={1920}
        defaultProps={{
          project: DEMO_STORY_WITH_AUDIO,
          isShort: true,
        }}
        calculateMetadata={({ props }) => ({
          durationInFrames: getStoryDurationInFrames(props.project),
          fps: props.project.fps,
        })}
      />
      <Composition<typeof StoryCompositionPropsSchema, CompositionProps>
        id="CreatorShort9x16"
        component={StoryComposition}
        schema={StoryCompositionPropsSchema}
        durationInFrames={getStoryDurationInFrames(WFH_CREATOR_SHORT)}
        fps={WFH_CREATOR_SHORT.fps}
        width={1080}
        height={1920}
        defaultProps={{
          project: WFH_CREATOR_SHORT,
          isShort: true,
        }}
        calculateMetadata={({ props }) => ({
          durationInFrames: getStoryDurationInFrames(props.project),
          fps: props.project.fps,
        })}
      />
      <Composition<typeof StoryCompositionPropsSchema, CompositionProps>
        id="WalkRunTalk10s"
        component={StoryComposition}
        schema={StoryCompositionPropsSchema}
        durationInFrames={getStoryDurationInFrames(WALK_RUN_TALK_10S)}
        fps={WALK_RUN_TALK_10S.fps}
        width={1920}
        height={1080}
        defaultProps={{
          project: WALK_RUN_TALK_10S,
          isShort: false,
        }}
        calculateMetadata={({ props }) => ({
          durationInFrames: getStoryDurationInFrames(props.project),
          fps: props.project.fps,
        })}
      />
      <Composition<typeof StoryCompositionPropsSchema, CompositionProps>
        id="CityCommute16x9"
        component={StoryComposition}
        schema={StoryCompositionPropsSchema}
        durationInFrames={getStoryDurationInFrames(STREET_COMMUTE_STORY)}
        fps={STREET_COMMUTE_STORY.fps}
        width={1920}
        height={1080}
        defaultProps={{
          project: STREET_COMMUTE_STORY,
          isShort: false,
        }}
        calculateMetadata={({ props }) => ({
          durationInFrames: getStoryDurationInFrames(props.project),
          fps: props.project.fps,
        })}
      />
      <Composition<typeof StoryCompositionPropsSchema, CompositionProps>
        id="Bas5MinStory"
        component={StoryComposition}
        schema={StoryCompositionPropsSchema}
        durationInFrames={getStoryDurationInFrames(BAS_5_MIN_STORY)}
        fps={BAS_5_MIN_STORY.fps}
        width={1920}
        height={1080}
        defaultProps={{
          project: BAS_5_MIN_STORY,
          isShort: false,
        }}
        calculateMetadata={({ props }) => ({
          durationInFrames: getStoryDurationInFrames(props.project),
          fps: props.project.fps,
        })}
      />
    </>
  );
};
