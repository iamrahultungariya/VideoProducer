import { create } from 'zustand';
import { temporal } from 'zundo';
import type {
  ActionState,
  CharacterActor,
  EmotionState,
  SceneSpec,
  StoryProject,
} from '../schema/story.schema';
import { DEMO_STORY_WITH_AUDIO } from '../stories/templates';

interface StudioState {
  project: StoryProject;
  activeSceneId: string;
  aspect: '16:9' | '9:16';
  selectedActorUid: string | null;
  setAspect: (aspect: '16:9' | '9:16') => void;
  setActiveScene: (sceneId: string) => void;
  setSelectedActor: (uid: string | null) => void;
  updateSceneEnvironment: (
    sceneId: string,
    patch: Partial<
      Pick<
        SceneSpec,
        'title' | 'cardLabel' | 'durationFrames' | 'weather' | 'timeOfDay' | 'windStrength' | 'fallingLeavesCount'
      >
    >,
  ) => void;
  updateActorState: (
    sceneId: string,
    actorUid: string,
    patch: Partial<
      Pick<
        CharacterActor,
        'action' | 'emotion' | 'speaking' | 'facing' | 'x' | 'toX' | 'scale' | 'boil'
      >
    >,
  ) => void;
  addCharacter: (
    sceneId: string,
    assetId: string,
    overrides?: Partial<Pick<CharacterActor, 'emotion' | 'action' | 'facing' | 'tintFill' | 'boil'>>,
  ) => void;
  removeCharacter: (sceneId: string, actorUid: string) => void;
  addProp: (sceneId: string, assetId: string) => void;
  removeProp: (sceneId: string, propUid: string) => void;
  addVehicle: (sceneId: string, assetId: string) => void;
  addBubble: (
    sceneId: string,
    fxId: 'fx_bubble_speech' | 'fx_bubble_thought' | 'fx_loop_arrow' | 'fx_sparkles' | 'fx_music_notes',
    text?: string,
  ) => void;
  updatePrimaryCaption: (sceneId: string, text: string, highlightWord?: string) => void;
  addScene: () => void;
  duplicateScene: (sceneId: string) => void;
  deleteScene: (sceneId: string) => void;
  loadProject: (project: StoryProject) => void;
}

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7)}`;

export const useStoryStore = create<StudioState>()(
  temporal(
    (set) => ({
      project: DEMO_STORY_WITH_AUDIO,
      activeSceneId: DEMO_STORY_WITH_AUDIO.scenes[0].id,
      aspect: '16:9',
      selectedActorUid: DEMO_STORY_WITH_AUDIO.scenes[0].characters[0]?.uid ?? null,

      setAspect: (aspect) => set({ aspect }),
      setActiveScene: (sceneId) =>
        set((state) => {
          const target = state.project.scenes.find((s) => s.id === sceneId);
          return {
            activeSceneId: sceneId,
            selectedActorUid: target?.characters[0]?.uid ?? null,
          };
        }),
      setSelectedActor: (actorUid) => set({ selectedActorUid: actorUid }),

      updateSceneEnvironment: (sceneId, patch) =>
        set((state) => ({
          project: {
            ...state.project,
            scenes: state.project.scenes.map((s) =>
              s.id === sceneId ? { ...s, ...patch } : s,
            ),
          },
        })),

      updateActorState: (sceneId, actorUid, patch) =>
        set((state) => ({
          project: {
            ...state.project,
            scenes: state.project.scenes.map((s) =>
              s.id === sceneId
                ? {
                    ...s,
                    characters: s.characters.map((c) =>
                      c.uid === actorUid ? { ...c, ...patch } : c,
                    ),
                  }
                : s,
            ),
          },
        })),

      addCharacter: (sceneId, assetId, overrides) =>
        set((state) => {
          const newUid = uid('char');
          const count =
            state.project.scenes.find((s) => s.id === sceneId)?.characters.length ?? 0;
          const x = 680 + ((count * 210) % 720);
          const newActor: CharacterActor = {
            uid: newUid,
            assetId,
            x,
            y: 840,
            scale: 0.46,
            facing: overrides?.facing ?? (count % 2 === 0 ? 'right' : 'left'),
            action: overrides?.action ?? 'idle',
            emotion: overrides?.emotion ?? 'smile',
            speaking: false,
            speechSeed: count + 1.5,
            boil: overrides?.boil ?? true,
            tintFill: overrides?.tintFill,
          };
          return {
            selectedActorUid: newUid,
            project: {
              ...state.project,
              scenes: state.project.scenes.map((s) =>
                s.id === sceneId
                  ? { ...s, characters: [...s.characters, newActor] }
                  : s,
              ),
            },
          };
        }),

      removeCharacter: (sceneId, actorUid) =>
        set((state) => {
          const updatedScenes = state.project.scenes.map((s) =>
            s.id === sceneId
              ? { ...s, characters: s.characters.filter((c) => c.uid !== actorUid) }
              : s,
          );
          const currentScene = updatedScenes.find((s) => s.id === sceneId);
          return {
            selectedActorUid:
              state.selectedActorUid === actorUid
                ? currentScene?.characters[0]?.uid ?? null
                : state.selectedActorUid,
            project: { ...state.project, scenes: updatedScenes },
          };
        }),

      addProp: (sceneId, assetId) =>
        set((state) => {
          const scene = state.project.scenes.find((s) => s.id === sceneId);
          const count = scene?.props.length ?? 0;
          const isBuilding =
            assetId.startsWith('building_') || assetId.startsWith('house_');
          const defaultScale = isBuilding ? 0.72 : assetId.startsWith('tree_') ? 0.68 : 0.48;
          const x = 360 + ((count * 290) % 1200);
          return {
            project: {
              ...state.project,
              scenes: state.project.scenes.map((s) =>
                s.id === sceneId
                  ? {
                      ...s,
                      props: [
                        ...s.props,
                        {
                          uid: uid('prop'),
                          assetId,
                          x,
                          y: s.groundY,
                          scale: defaultScale,
                          depth: isBuilding ? 'far' : 'mid',
                          windStrength: assetId.startsWith('tree_') ? 0.9 : 0,
                          popInDelayFrames: 0,
                          lightsOn: s.timeOfDay === 'night',
                          chimneySmoke: assetId === 'house_01_cozy_cottage',
                        },
                      ],
                    }
                  : s,
              ),
            },
          };
        }),

      removeProp: (sceneId, propUid) =>
        set((state) => ({
          project: {
            ...state.project,
            scenes: state.project.scenes.map((s) =>
              s.id === sceneId
                ? { ...s, props: s.props.filter((p) => p.uid !== propUid) }
                : s,
            ),
          },
        })),

      addVehicle: (sceneId, assetId) =>
        set((state) => ({
          project: {
            ...state.project,
            scenes: state.project.scenes.map((s) =>
              s.id === sceneId
                ? {
                    ...s,
                    vehicles: [
                      ...s.vehicles,
                      {
                        uid: uid('veh'),
                        assetId,
                        x: 240,
                        toX: 980,
                        y: s.groundY,
                        scale: 0.42,
                        facing: 'right',
                        engineIdle: true,
                        headlightsOn: s.timeOfDay === 'night',
                      },
                    ],
                  }
                : s,
            ),
          },
        })),

      addBubble: (sceneId, fxId, text) =>
        set((state) => ({
          project: {
            ...state.project,
            scenes: state.project.scenes.map((s) => {
              if (s.id !== sceneId) return s;
              const anchorX = s.characters[0]?.x ?? 960;
              return {
                ...s,
                bubbles: [
                  ...s.bubbles,
                  {
                    uid: uid('fx'),
                    fxId,
                    x: anchorX + 120,
                    y: 340,
                    scale: 0.82,
                    text:
                      fxId === 'fx_bubble_speech' || fxId === 'fx_bubble_thought'
                        ? text ?? 'Hey there!'
                        : undefined,
                    startFrame: 10,
                    durationFrames: Math.max(30, s.durationFrames - 20),
                  },
                ],
              };
            }),
          },
        })),

      updatePrimaryCaption: (sceneId, text, highlightWord) =>
        set((state) => ({
          project: {
            ...state.project,
            scenes: state.project.scenes.map((s) => {
              if (s.id !== sceneId) return s;
              const existing = s.captions[0];
              const updatedBeat = {
                text,
                highlightWord: highlightWord ?? existing?.highlightWord,
                startFrame: existing?.startFrame ?? 8,
                durationFrames: existing?.durationFrames ?? Math.max(40, s.durationFrames - 18),
              };
              return {
                ...s,
                captions: text.trim() ? [updatedBeat, ...s.captions.slice(1)] : s.captions.slice(1),
              };
            }),
          },
        })),

      addScene: () =>
        set((state) => {
          const n = state.project.scenes.length + 1;
          const newId = uid('scene');
          const newScene: SceneSpec = {
            id: newId,
            title: `New Scene ${n}`,
            cardLabel: `Scene ${n} · New Beat`,
            durationFrames: 90,
            timeOfDay: 'day',
            weather: 'breeze',
            windStrength: 0.7,
            fallingLeavesCount: 8,
            groundY: 840,
            camera: {
              fromX: 0,
              toX: 0,
              fromY: 0,
              toY: 0,
              fromZoom: 1,
              toZoom: 1.05,
              handheldShake: 0.2,
            },
            props: [
              {
                uid: uid('prop'),
                assetId: 'tree_01_round_leafy',
                x: 1500,
                y: 840,
                scale: 0.7,
                depth: 'mid',
                windStrength: 0.9,
                popInDelayFrames: 0,
                lightsOn: false,
                chimneySmoke: false,
              },
            ],
            vehicles: [],
            characters: [
              {
                uid: uid('char'),
                assetId: 'character_01_turtleneck_man',
                x: 960,
                y: 840,
                scale: 0.48,
                facing: 'right',
                action: 'talk',
                emotion: 'smile',
                speaking: true,
                speechSeed: n,
                boil: true,
              },
            ],
            bubbles: [],
            captions: [
              {
                text: 'Write your next story beat here.',
                highlightWord: 'story',
                startFrame: 6,
                durationFrames: 75,
              },
            ],
          };
          return {
            activeSceneId: newId,
            selectedActorUid: newScene.characters[0].uid,
            project: {
              ...state.project,
              scenes: [...state.project.scenes, newScene],
            },
          };
        }),

      duplicateScene: (sceneId) =>
        set((state) => {
          const source = state.project.scenes.find((s) => s.id === sceneId);
          if (!source) return state;
          const copyId = uid('scene');
          const copy: SceneSpec = {
            ...JSON.parse(JSON.stringify(source)),
            id: copyId,
            title: `${source.title} (Copy)`,
          };
          const idx = state.project.scenes.findIndex((s) => s.id === sceneId);
          const nextScenes = [...state.project.scenes];
          nextScenes.splice(idx + 1, 0, copy);
          return {
            activeSceneId: copyId,
            selectedActorUid: copy.characters[0]?.uid ?? null,
            project: { ...state.project, scenes: nextScenes },
          };
        }),

      deleteScene: (sceneId) =>
        set((state) => {
          if (state.project.scenes.length <= 1) return state;
          const remaining = state.project.scenes.filter((s) => s.id !== sceneId);
          const nextActive =
            state.activeSceneId === sceneId ? remaining[0].id : state.activeSceneId;
          const activeTarget = remaining.find((s) => s.id === nextActive);
          return {
            activeSceneId: nextActive,
            selectedActorUid: activeTarget?.characters[0]?.uid ?? null,
            project: { ...state.project, scenes: remaining },
          };
        }),

      loadProject: (project) =>
        set({
          project,
          activeSceneId: project.scenes[0]?.id ?? '',
          selectedActorUid: project.scenes[0]?.characters[0]?.uid ?? null,
        }),
    }),
    { limit: 40 },
  ),
);
