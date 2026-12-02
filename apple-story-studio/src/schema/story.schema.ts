import { z } from 'zod';

export const EmotionSchema = z.enum([
  'neutral',
  'smile',
  'happy_laugh',
  'sad',
  'crying',
  'angry',
  'surprised',
  'thinking',
]);

export const ActionSchema = z.enum([
  'idle',
  'walk',
  'run',
  'talk',
  'wave',
  'jump',
  'sit',
]);

export const TimeOfDaySchema = z.enum(['day', 'sunset', 'night']);
export const WeatherModeSchema = z.enum(['clear', 'breeze', 'rain']);
export const GestureSchema = z.enum(['none', 'explain', 'point', 'open_palm', 'wave', 'think']);
export const CharacterViewSchema = z.enum(['auto', 'front', 'side', 'back']);
export const ShotTypeSchema = z.enum(['wide', 'medium', 'closeup', 'ots', 'tracking']);

export const CharacterActorSchema = z.object({
  uid: z.string(),
  assetId: z.string(),
  x: z.number(),
  y: z.number(),
  toX: z.number().optional(),
  toY: z.number().optional(),
  scale: z.number().default(1),
  facing: z.enum(['left', 'right']).default('right'),
  action: ActionSchema.default('idle'),
  emotion: EmotionSchema.default('neutral'),
  gesture: GestureSchema.optional(),
  view: CharacterViewSchema.optional(),
  speaking: z.boolean().default(false),
  speechSeed: z.number().default(1),
  boil: z.boolean().default(true),
  tintFill: z.string().optional(),
});

export const VehicleInstanceSchema = z.object({
  uid: z.string(),
  assetId: z.string(),
  x: z.number(),
  toX: z.number().optional(),
  y: z.number(),
  scale: z.number().default(1),
  facing: z.enum(['left', 'right']).default('right'),
  engineIdle: z.boolean().default(true),
  headlightsOn: z.boolean().default(false),
});

export const WorldPropInstanceSchema = z.object({
  uid: z.string(),
  assetId: z.string(),
  x: z.number(),
  y: z.number(),
  scale: z.number().default(1),
  depth: z.enum(['far', 'mid', 'near']).default('mid'),
  windStrength: z.number().min(0).max(2).default(0.6),
  popInDelayFrames: z.number().default(0),
  lightsOn: z.boolean().default(false),
  chimneySmoke: z.boolean().default(false),
});

export const BubblePlacementSchema = z.object({
  uid: z.string(),
  fxId: z
    .enum([
      'fx_bubble_speech',
      'fx_bubble_thought',
      'fx_loop_arrow',
      'fx_sparkles',
      'fx_music_notes',
    ])
    .default('fx_bubble_speech'),
  x: z.number(),
  y: z.number(),
  scale: z.number().default(1),
  text: z.string().optional(),
  startFrame: z.number().default(0),
  durationFrames: z.number().default(60),
});

export const CaptionBeatSchema = z.object({
  text: z.string(),
  highlightWord: z.string().optional(),
  startFrame: z.number(),
  durationFrames: z.number(),
});

export const AudioCueSchema = z.object({
  uid: z.string(),
  src: z.string(),
  startFrame: z.number().default(0),
  durationFrames: z.number().optional(),
  volume: z.number().default(1),
  speakerUid: z.string().optional(),
});

export const CameraSpecSchema = z.object({
  fromX: z.number().default(0),
  toX: z.number().default(0),
  fromY: z.number().default(0),
  toY: z.number().default(0),
  fromZoom: z.number().default(1),
  toZoom: z.number().default(1),
  handheldShake: z.number().default(0.25),
});

export const SceneSpecSchema = z.object({
  id: z.string(),
  title: z.string(),
  durationFrames: z.number().min(15),
  timeOfDay: TimeOfDaySchema.default('day'),
  weather: WeatherModeSchema.default('clear'),
  windStrength: z.number().min(0).max(2).default(0.7),
  fallingLeavesCount: z.number().min(0).max(40).default(8),
  groundY: z.number().default(820),
  cardLabel: z.string().optional(),
  shotType: ShotTypeSchema.optional(),
  otsAutoSwitch: z.boolean().optional(),
  directorNote: z.string().optional(),
  camera: CameraSpecSchema.default({}),
  props: z.array(WorldPropInstanceSchema).default([]),
  vehicles: z.array(VehicleInstanceSchema).default([]),
  characters: z.array(CharacterActorSchema).default([]),
  bubbles: z.array(BubblePlacementSchema).default([]),
  captions: z.array(CaptionBeatSchema).default([]),
  audioCues: z.array(AudioCueSchema).optional(),
  petDog: z
    .object({
      x: z.number(),
      toX: z.number().optional(),
      y: z.number(),
      scale: z.number().default(0.32),
      facing: z.enum(['left', 'right']).default('right'),
      happy: z.boolean().default(true),
    })
    .optional(),
});

export const StoryProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  fps: z.number().default(30),
  transitionMode: z.enum(['cut', 'slide', 'fade']).optional(),
  scenes: z.array(SceneSpecSchema).min(1),
  audioSrc: z.string().optional(),
});

export const StoryCompositionPropsSchema = z.object({
  project: StoryProjectSchema,
  isShort: z.boolean().optional(),
});

export type EmotionState = z.infer<typeof EmotionSchema>;
export type ActionState = z.infer<typeof ActionSchema>;
export type GestureState = z.infer<typeof GestureSchema>;
export type CharacterView = z.infer<typeof CharacterViewSchema>;
export type ShotType = z.infer<typeof ShotTypeSchema>;
export type TimeOfDay = z.infer<typeof TimeOfDaySchema>;
export type WeatherMode = z.infer<typeof WeatherModeSchema>;
export type CharacterActor = z.infer<typeof CharacterActorSchema>;
export type VehicleInstance = z.infer<typeof VehicleInstanceSchema>;
export type WorldPropInstance = z.infer<typeof WorldPropInstanceSchema>;
export type BubblePlacement = z.infer<typeof BubblePlacementSchema>;
export type CaptionBeat = z.infer<typeof CaptionBeatSchema>;
export type AudioCue = z.infer<typeof AudioCueSchema>;
export type CameraSpec = z.infer<typeof CameraSpecSchema>;
export type SceneSpec = z.infer<typeof SceneSpecSchema>;
export type StoryProject = z.infer<typeof StoryProjectSchema>;
