import rawCatalog from './generatedCatalog.json';
import type {
  CharacterId,
  VehicleId,
  NatureId,
  FxId,
  WorldPropId,
} from './generatedIds';

export type { CharacterId, VehicleId, NatureId, FxId, WorldPropId };

export interface WalkRigLimb {
  path: string;
  backingPath: string;
  pivot: [number, number];
}

export interface WalkRigData {
  viewBox: [number, number, number, number];
  hipPivot: [number, number];
  kneeY: number;
  shoulderPivot: [number, number];
  elbowY: number;
  neckPivot: [number, number];
  waistPivot: [number, number];
  eyeAnchor?: [number, number];
  mouthAnchor?: [number, number];
  torso: WalkRigLimb;
  head: WalkRigLimb;
  thighFront: WalkRigLimb;
  shinFront: WalkRigLimb;
  thighBack: WalkRigLimb;
  shinBack: WalkRigLimb;
  upperArmFront: WalkRigLimb;
  forearmFront: WalkRigLimb;
  upperArmBack: WalkRigLimb;
  forearmBack: WalkRigLimb;
}

export interface BackRigData {
  viewBox: [number, number, number, number];
  torso: WalkRigLimb;
  head: WalkRigLimb;
  shoulderLeft: [number, number];
  shoulderRight: [number, number];
}

export interface PoseLibraryWalkFrame {
  index: number;
  markup: string;
  mouthAnchor?: [number, number];
  eyeAnchor?: [number, number];
}

export interface PoseLibraryData {
  backOtsMarkup: string;
  walkFrames: PoseLibraryWalkFrame[];
}

export interface CharacterAsset {
  id: CharacterId;
  label: string;
  viewBox: [number, number, number, number];
  backingPath: string;
  bodyPath: string;
  eyesPath: string;
  mouthPath: string;
  armLeftPath?: string;
  armLeftBackingPath?: string;
  armRightPath?: string;
  armRightBackingPath?: string;
  shoulderLeft?: [number, number] | null;
  shoulderRight?: [number, number] | null;
  elbowLeft?: [number, number] | null;
  elbowRight?: [number, number] | null;
  eyeLeft: [number, number];
  eyeRight: [number, number];
  mouthCenter: [number, number];
  mouthWidth: number;
  neckY: number;
  waistY: number;
  hipY: number;
  kneeY: number;
  hipCenterX: number;
  legLeftPivot: [number, number];
  legRightPivot: [number, number];
  hasSunglasses: boolean;
  walkRig?: WalkRigData;
  backRig?: BackRigData;
  poseLibrary?: PoseLibraryData;
}

export interface VehicleAsset {
  id: VehicleId;
  label: string;
  viewBox: [number, number, number, number];
  backingPath: string;
  chassisPath: string;
  wheelRearPath: string;
  wheelFrontPath: string;
  wheelRearCenter: [number, number];
  wheelFrontCenter: [number, number];
  wheelRadius: number;
}

export interface SimpleSvgAsset {
  id: string;
  label: string;
  category?: string;
  viewBox: [number, number, number, number];
  backingPath: string;
  path: string;
  svgMarkup?: string;
}

export interface SunAsset {
  id: 'sun_01';
  label: string;
  viewBox: [number, number, number, number];
  backingPath: string;
  corePath: string;
  raysPath: string;
  center: [number, number];
}

export interface DogAsset {
  id: 'nature_02_pet_dog';
  label: string;
  viewBox: [number, number, number, number];
  backingPath: string;
  bodyPath: string;
  tailPath: string;
  tailPivot: [number, number];
}

export interface AssetCatalog {
  characters: Record<CharacterId, CharacterAsset>;
  vehicles: Record<VehicleId, VehicleAsset>;
  nature: {
    cloud_01: SimpleSvgAsset;
    cloud_02: SimpleSvgAsset;
    cloud_03: SimpleSvgAsset;
    sun_01: SunAsset;
    nature_02_pet_dog: DogAsset;
    nature_03_potted_plant: SimpleSvgAsset;
  };
  fx: Record<FxId, SimpleSvgAsset>;
  world: Record<WorldPropId, SimpleSvgAsset>;
}

export const ASSET_CATALOG = rawCatalog as unknown as AssetCatalog;
