import {
  ASSET_CATALOG,
  type CharacterAsset,
  type DogAsset,
  type SimpleSvgAsset,
  type SunAsset,
  type VehicleAsset,
} from './assetCatalog';
import {
  computeCharacterViewBox,
  computeExpressionSvgParts,
  serializeExpressionSvgGroup,
  type CharacterFraming,
} from '../engine/expressionPaths';
import type { EmotionState } from '../schema/story.schema';

export type VaultCategory = 'all' | 'characters' | 'world' | 'nature' | 'vehicles' | 'fx';
export type SvgStyleVariant = 'cutout' | 'linework' | 'night' | 'pastel';
export type VaultFontId = 'jakarta' | 'fredoka' | 'patrick';

export interface VaultAssetItem {
  id: string;
  label: string;
  category: Exclude<VaultCategory, 'all'>;
  viewBox: [number, number, number, number];
  kind: 'character' | 'vehicle' | 'sun' | 'dog' | 'simple';
  character?: CharacterAsset;
  vehicle?: VehicleAsset;
  sun?: SunAsset;
  dog?: DogAsset;
  simple?: SimpleSvgAsset;
}

export const VAULT_PASTEL_SWATCHES = [
  { id: 'cream', label: 'Warm Cream', fill: '#FFF8E7' },
  { id: 'sky', label: 'Studio Sky', fill: '#EAF4FF' },
  { id: 'mint', label: 'Mint Paper', fill: '#EBFBF0' },
  { id: 'blush', label: 'Coral Blush', fill: '#FFF0EE' },
  { id: 'lavender', label: 'Soft Lilac', fill: '#F3EEFF' },
] as const;

export const VAULT_FONTS: Record<VaultFontId, { name: string; family: string; vibe: string }> = {
  jakarta: {
    name: 'Plus Jakarta Sans',
    family: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    vibe: 'Editorial Apple Clean',
  },
  fredoka: {
    name: 'Fredoka',
    family: '"Fredoka", "Plus Jakarta Sans", sans-serif',
    vibe: 'Rounded Character Display',
  },
  patrick: {
    name: 'Patrick Hand',
    family: '"Patrick Hand", cursive, sans-serif',
    vibe: 'Hand-Drawn Monoline Ink',
  },
};

export function getAllVaultItems(): VaultAssetItem[] {
  const items: VaultAssetItem[] = [];

  for (const ch of Object.values(ASSET_CATALOG.characters)) {
    items.push({
      id: ch.id,
      label: ch.label,
      category: 'characters',
      viewBox: ch.viewBox,
      kind: 'character',
      character: ch,
    });
  }

  for (const w of Object.values(ASSET_CATALOG.world)) {
    items.push({
      id: w.id,
      label: w.label.replace(/^[A-Za-z]+ \d+ - /, ''),
      category: 'world',
      viewBox: w.viewBox,
      kind: 'simple',
      simple: w,
    });
  }

  const nat = ASSET_CATALOG.nature;
  for (const cloud of [nat.cloud_01, nat.cloud_02, nat.cloud_03, nat.nature_03_potted_plant]) {
    items.push({
      id: cloud.id,
      label: cloud.label,
      category: 'nature',
      viewBox: cloud.viewBox,
      kind: 'simple',
      simple: cloud,
    });
  }
  items.push({
    id: nat.sun_01.id,
    label: nat.sun_01.label,
    category: 'nature',
    viewBox: nat.sun_01.viewBox,
    kind: 'sun',
    sun: nat.sun_01,
  });
  items.push({
    id: nat.nature_02_pet_dog.id,
    label: nat.nature_02_pet_dog.label,
    category: 'nature',
    viewBox: nat.nature_02_pet_dog.viewBox,
    kind: 'dog',
    dog: nat.nature_02_pet_dog,
  });

  for (const v of Object.values(ASSET_CATALOG.vehicles)) {
    items.push({
      id: v.id,
      label: v.label,
      category: 'vehicles',
      viewBox: v.viewBox,
      kind: 'vehicle',
      vehicle: v,
    });
  }

  for (const fx of Object.values(ASSET_CATALOG.fx)) {
    items.push({
      id: fx.id,
      label: fx.label,
      category: 'fx',
      viewBox: fx.viewBox,
      kind: 'simple',
      simple: fx,
    });
  }

  return items;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface StandaloneSvgOptions {
  styleVariant: SvgStyleVariant;
  pastelFill: string;
  emotion: EmotionState;
  framing: CharacterFraming;
  facing: 'left' | 'right';
  fontId: VaultFontId;
  bubbleText: string;
}

export function resolveVariantColors(styleVariant: SvgStyleVariant, pastelFill: string) {
  if (styleVariant === 'night') {
    return { ink: '#F2F2F7', backingFill: '#232326', showBacking: true };
  }
  if (styleVariant === 'linework') {
    return { ink: '#1D1D1F', backingFill: 'none', showBacking: false };
  }
  if (styleVariant === 'pastel') {
    return { ink: '#1D1D1F', backingFill: pastelFill, showBacking: true };
  }
  return { ink: '#1D1D1F', backingFill: '#FFFFFF', showBacking: true };
}

/**
 * Serializes any of the 36 catalog SVGs with its active reusable style,
 * expression, framing, facing, and bubble text into standalone valid SVG markup.
 */
export function buildStandaloneVaultSvg(
  item: VaultAssetItem,
  opts: StandaloneSvgOptions,
): string {
  const { ink, backingFill, showBacking } = resolveVariantColors(opts.styleVariant, opts.pastelFill);
  const vb =
    item.kind === 'character' && item.character
      ? computeCharacterViewBox(item.character, opts.framing)
      : item.viewBox;

  const [vx, vy, vw, vh] = vb;
  const cx = vx + vw / 2;
  const innerParts: string[] = [];

  if (item.kind === 'character' && item.character) {
    const ch = item.character;
    if (showBacking) {
      if (ch.armLeftBackingPath) {
        innerParts.push(`  <path id="part-arm-left-backing" d="${ch.armLeftBackingPath}" fill="${backingFill}" />`);
      }
      innerParts.push(`  <path id="part-backing" d="${ch.backingPath}" fill="${backingFill}" />`);
      if (ch.armRightBackingPath) {
        innerParts.push(`  <path id="part-arm-right-backing" d="${ch.armRightBackingPath}" fill="${backingFill}" />`);
      }
    }
    if (ch.armLeftPath) {
      innerParts.push(`  <path id="part-arm-left" d="${ch.armLeftPath}" fill="${ink}" fill-rule="evenodd" />`);
    }
    innerParts.push(`  <path id="part-body" d="${ch.bodyPath}" fill="${ink}" fill-rule="evenodd" />`);
    if (ch.armRightPath) {
      innerParts.push(`  <path id="part-arm-right" d="${ch.armRightPath}" fill="${ink}" fill-rule="evenodd" />`);
    }
    const expr = computeExpressionSvgParts({
      asset: ch,
      emotion: opts.emotion,
      isBlinking: false,
      mouthOpenAmount: 0,
      frame: 14,
      ink,
      backingFill: showBacking ? backingFill : '#FFFFFF',
    });
    innerParts.push(serializeExpressionSvgGroup(expr, ch, ink));
  } else if (item.kind === 'vehicle' && item.vehicle) {
    const v = item.vehicle;
    if (showBacking) innerParts.push(`  <path id="part-backing" d="${v.backingPath}" fill="${backingFill}" />`);
    innerParts.push(`  <path id="part-chassis" d="${v.chassisPath}" fill="${ink}" fill-rule="evenodd" />`);
    innerParts.push(`  <path id="wheel-rear" d="${v.wheelRearPath}" fill="${ink}" fill-rule="evenodd" />`);
    innerParts.push(`  <path id="wheel-front" d="${v.wheelFrontPath}" fill="${ink}" fill-rule="evenodd" />`);
  } else if (item.kind === 'sun' && item.sun) {
    const s = item.sun;
    if (showBacking) innerParts.push(`  <path id="part-backing" d="${s.backingPath}" fill="${backingFill}" />`);
    innerParts.push(`  <path id="sun-core" d="${s.corePath}" fill="${ink}" fill-rule="evenodd" />`);
    innerParts.push(`  <path id="sun-rays" d="${s.raysPath}" fill="${ink}" fill-rule="evenodd" />`);
  } else if (item.kind === 'dog' && item.dog) {
    const d = item.dog;
    if (showBacking) innerParts.push(`  <path id="part-backing" d="${d.backingPath}" fill="${backingFill}" />`);
    innerParts.push(`  <path id="part-body" d="${d.bodyPath}" fill="${ink}" fill-rule="evenodd" />`);
    innerParts.push(`  <path id="part-tail" d="${d.tailPath}" fill="${ink}" fill-rule="evenodd" />`);
  } else if (item.simple) {
    const s = item.simple;
    if (showBacking) innerParts.push(`  <path id="part-backing" d="${s.backingPath}" fill="${backingFill}" />`);
    innerParts.push(`  <path id="part-linework" d="${s.path}" fill="${ink}" fill-rule="evenodd" />`);
    if ((item.id === 'fx_bubble_speech' || item.id === 'fx_bubble_thought') && opts.bubbleText.trim()) {
      const font = VAULT_FONTS[opts.fontId].family;
      innerParts.push(
        `  <text x="${cx}" y="${vy + vh * 0.43}" text-anchor="middle" dominant-baseline="middle" fill="${ink}" font-family="${escapeXml(font)}" font-size="28" font-weight="600">${escapeXml(opts.bubbleText)}</text>`,
      );
    }
  }

  const body =
    opts.facing === 'left'
      ? `  <g transform="translate(${cx * 2}, 0) scale(-1, 1)">\n${innerParts.join('\n')}\n  </g>`
      : innerParts.join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}" overflow="hidden">`,
    `  <title>${escapeXml(item.label)}</title>`,
    body,
    '</svg>',
  ].join('\n');
}
