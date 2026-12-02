import { interpolate } from 'remotion';
import type { CharacterAsset } from '../registry/assetCatalog';
import type { EmotionState } from '../schema/story.schema';
import { APPLE_THEME, MONOCHROME_MODE, resolveInkPalette } from '../theme/tokens';

export type CharacterFraming = 'full' | 'bust' | 'avatar';

export interface ExpressionSpecInput {
  asset: CharacterAsset;
  emotion: EmotionState;
  isBlinking: boolean;
  mouthOpenAmount: number;
  frame: number;
  ink: string;
  backingFill: string;
}

export type ExpressionEyeNode =
  | { kind: 'path'; d: string; fill: string; stroke: string; strokeWidth: number }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string; stroke: string; strokeWidth: number };

export type ExpressionMouthNode =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; stroke: string; strokeWidth: number }
  | { kind: 'path'; d: string; fill: string; stroke: string; strokeWidth: number; lineJoin?: 'round' | 'miter' };

export interface ExpressionSvgParts {
  showOriginalEyes: boolean;
  showOriginalMouth: boolean;
  cheekBlush: Array<{ cx: number; cy: number; rx: number; ry: number; fill: string; opacity: number }>;
  eyePaths: ExpressionEyeNode[];
  browPaths: string[];
  tearPaths: Array<{ d: string; opacity: number }>;
  angerTransform: string | null;
  angerPaths: string[];
  mouthNode: ExpressionMouthNode | null;
}

/**
 * Computes deterministic facial expression primitives shared between Remotion's
 * CharacterRig and standalone SVG previews/exports.
 */
export function computeExpressionSvgParts(input: ExpressionSpecInput): ExpressionSvgParts {
  const { asset, emotion, isBlinking, mouthOpenAmount, frame, ink, backingFill } = input;
  const [lx, ly] = asset.eyeLeft;
  const [rx, ry] = asset.eyeRight;
  const [mx, my] = asset.mouthCenter;
  const mw = Math.max(18, asset.mouthWidth * 1.15);

  const showOriginalEyes =
    !asset.hasSunglasses &&
    !isBlinking &&
    (emotion === 'neutral' || emotion === 'thinking' || emotion === 'sad');

  const showOriginalMouth = emotion === 'neutral' && mouthOpenAmount < 0.08;
  const cheekY = (ly + ry) / 2 + 22;

  const cheekColor = MONOCHROME_MODE
    ? 'rgba(29, 29, 31, 0.12)'
    : APPLE_THEME.colors.accents.cheekPink;
  const cheekBlush =
    emotion === 'smile' || emotion === 'happy_laugh'
      ? [
          { cx: lx - 8, cy: cheekY, rx: 11, ry: 6, fill: cheekColor, opacity: 0.38 },
          { cx: rx + 8, cy: cheekY, rx: 11, ry: 6, fill: cheekColor, opacity: 0.38 },
        ]
      : [];

  const eyePaths: ExpressionEyeNode[] = [];
  if (!asset.hasSunglasses && !showOriginalEyes) {
    if (isBlinking) {
      eyePaths.push(
        { kind: 'path', d: `M${lx - 7} ${ly} Q${lx} ${ly + 4} ${lx + 7} ${ly}`, fill: 'none', stroke: ink, strokeWidth: 3.2 },
        { kind: 'path', d: `M${rx - 7} ${ry} Q${rx} ${ry + 4} ${rx + 7} ${ry}`, fill: 'none', stroke: ink, strokeWidth: 3.2 },
      );
    } else if (emotion === 'smile' || emotion === 'happy_laugh') {
      eyePaths.push(
        { kind: 'path', d: `M${lx - 7} ${ly + 2} Q${lx} ${ly - 7} ${lx + 7} ${ly + 2}`, fill: 'none', stroke: ink, strokeWidth: 3.2 },
        { kind: 'path', d: `M${rx - 7} ${ry + 2} Q${rx} ${ry - 7} ${rx + 7} ${ry + 2}`, fill: 'none', stroke: ink, strokeWidth: 3.2 },
      );
    } else if (emotion === 'crying') {
      eyePaths.push(
        { kind: 'path', d: `M${lx - 8} ${ly - 3} L${lx + 4} ${ly + 1} L${lx - 7} ${ly + 5}`, fill: 'none', stroke: ink, strokeWidth: 3.2 },
        { kind: 'path', d: `M${rx + 8} ${ry - 3} L${rx - 4} ${ry + 1} L${rx + 7} ${ry + 5}`, fill: 'none', stroke: ink, strokeWidth: 3.2 },
      );
    } else if (emotion === 'angry') {
      eyePaths.push(
        { kind: 'circle', cx: lx, cy: ly + 1, r: 3.5, fill: ink, stroke: 'none', strokeWidth: 0 },
        { kind: 'circle', cx: rx, cy: ry + 1, r: 3.5, fill: ink, stroke: 'none', strokeWidth: 0 },
      );
    } else if (emotion === 'surprised') {
      eyePaths.push(
        { kind: 'circle', cx: lx, cy: ly, r: 6.5, fill: backingFill, stroke: ink, strokeWidth: 3 },
        { kind: 'circle', cx: lx, cy: ly, r: 2.5, fill: ink, stroke: 'none', strokeWidth: 0 },
        { kind: 'circle', cx: rx, cy: ry, r: 6.5, fill: backingFill, stroke: ink, strokeWidth: 3 },
        { kind: 'circle', cx: rx, cy: ry, r: 2.5, fill: ink, stroke: 'none', strokeWidth: 0 },
      );
    }
  }

  const browPaths: string[] = [];
  if (!asset.hasSunglasses) {
    if (emotion === 'sad' || emotion === 'crying') {
      browPaths.push(
        `M${lx - 9} ${ly - 11} Q${lx} ${ly - 14} ${lx + 8} ${ly - 18}`,
        `M${rx - 8} ${ry - 18} Q${rx} ${ry - 14} ${rx + 9} ${ry - 11}`,
      );
    } else if (emotion === 'angry') {
      browPaths.push(
        `M${lx - 9} ${ly - 16} L${lx + 8} ${ly - 9}`,
        `M${rx + 9} ${ry - 16} L${rx - 8} ${ry - 9}`,
      );
    } else if (emotion === 'surprised') {
      browPaths.push(
        `M${lx - 8} ${ly - 18} Q${lx} ${ly - 23} ${lx + 8} ${ly - 18}`,
        `M${rx - 8} ${ry - 18} Q${rx} ${ry - 23} ${rx + 8} ${ry - 18}`,
      );
    } else if (emotion === 'thinking') {
      browPaths.push(
        `M${lx - 8} ${ly - 16} Q${lx} ${ly - 21} ${lx + 8} ${ly - 16}`,
        `M${rx - 8} ${ry - 12} L${rx + 8} ${ry - 12}`,
      );
    }
  }

  const tearPaths: Array<{ d: string; opacity: number }> = [];
  if (emotion === 'crying') {
    const cycle = 36;
    [0, 1].forEach((dropIdx) => {
      const pL = ((frame + dropIdx * 18) % cycle) / cycle;
      const pR = ((frame + dropIdx * 18 + 9) % cycle) / cycle;
      const tyL = ly + 6 + pL * 42;
      const tyR = ry + 6 + pR * 42;
      tearPaths.push(
        {
          d: `M${lx - 2} ${tyL - 7} Q${lx + 4} ${tyL + 1} ${lx - 2} ${tyL + 5} Q${lx - 8} ${tyL + 1} ${lx - 2} ${tyL - 7} Z`,
          opacity: interpolate(pL, [0, 0.15, 0.8, 1], [0, 0.95, 0.9, 0]),
        },
        {
          d: `M${rx + 2} ${tyR - 7} Q${rx + 8} ${tyR + 1} ${rx + 2} ${tyR + 5} Q${rx - 4} ${tyR + 1} ${rx + 2} ${tyR - 7} Z`,
          opacity: interpolate(pR, [0, 0.15, 0.8, 1], [0, 0.95, 0.9, 0]),
        },
      );
    });
  }

  const angerTransform = emotion === 'angry' ? `translate(${rx + 22}, ${ry - 34})` : null;
  const angerPaths =
    emotion === 'angry'
      ? ['M-8 -4 Q-2 -2 -4 -8', 'M8 -4 Q2 -2 4 -8', 'M-8 6 Q-2 4 -4 10', 'M8 6 Q2 4 4 10']
      : [];

  let mouthNode: ExpressionMouthNode | null = null;
  if (!showOriginalMouth) {
    if (mouthOpenAmount >= 0.08) {
      mouthNode = {
        kind: 'ellipse',
        cx: mx,
        cy: my + 2,
        rx: mw * 0.44,
        ry: 3 + mouthOpenAmount * 8.5,
        fill: ink,
        stroke: ink,
        strokeWidth: 2,
      };
    } else if (emotion === 'smile') {
      mouthNode = {
        kind: 'path',
        d: `M${mx - mw * 0.55} ${my - 2} Q${mx} ${my + 11} ${mx + mw * 0.55} ${my - 2}`,
        fill: 'none',
        stroke: ink,
        strokeWidth: 3.2,
      };
    } else if (emotion === 'happy_laugh') {
      mouthNode = {
        kind: 'path',
        d: `M${mx - mw * 0.6} ${my - 3} Q${mx} ${my + 18} ${mx + mw * 0.6} ${my - 3} Z`,
        fill: ink,
        stroke: ink,
        strokeWidth: 2.6,
        lineJoin: 'round',
      };
    } else if (emotion === 'sad') {
      mouthNode = {
        kind: 'path',
        d: `M${mx - mw * 0.45} ${my + 6} Q${mx} ${my - 4} ${mx + mw * 0.45} ${my + 6}`,
        fill: 'none',
        stroke: ink,
        strokeWidth: 3,
      };
    } else if (emotion === 'crying') {
      mouthNode = {
        kind: 'path',
        d: `M${mx - mw * 0.5} ${my + 7} Q${mx} ${my - 8} ${mx + mw * 0.5} ${my + 7} Q${mx} ${my + 12} ${mx - mw * 0.5} ${my + 7} Z`,
        fill: ink,
        stroke: ink,
        strokeWidth: 2.2,
      };
    } else if (emotion === 'angry') {
      mouthNode = {
        kind: 'path',
        d: `M${mx - mw * 0.5} ${my + 4} L${mx - mw * 0.16} ${my - 2} L${mx + mw * 0.16} ${my + 4} L${mx + mw * 0.5} ${my - 2}`,
        fill: 'none',
        stroke: ink,
        strokeWidth: 3,
        lineJoin: 'round',
      };
    } else if (emotion === 'surprised') {
      mouthNode = {
        kind: 'ellipse',
        cx: mx,
        cy: my + 2,
        rx: 6.5,
        ry: 8.5,
        fill: ink,
        stroke: 'none',
        strokeWidth: 0,
      };
    } else if (emotion === 'thinking') {
      mouthNode = {
        kind: 'path',
        d: `M${mx - mw * 0.3} ${my + 2} Q${mx + 4} ${my + 1} ${mx + mw * 0.4} ${my - 2}`,
        fill: 'none',
        stroke: ink,
        strokeWidth: 2.8,
      };
    }
  }

  return {
    showOriginalEyes,
    showOriginalMouth,
    cheekBlush,
    eyePaths,
    browPaths,
    tearPaths,
    angerTransform,
    angerPaths,
    mouthNode,
  };
}

/**
 * Computes a clean framing viewBox for full-body, waist-up bust, or head avatar crops.
 */
export function computeCharacterViewBox(
  asset: CharacterAsset,
  framing: CharacterFraming,
): [number, number, number, number] {
  const [vx, vy, vw, vh] = asset.viewBox;
  if (framing === 'full') return [vx, vy, vw, vh];
  if (framing === 'bust') {
    const bustH = Math.max(160, Math.min(vh, Math.round(asset.waistY * 1.04)));
    return [vx, vy, vw, bustH];
  }
  const side = Math.max(180, Math.round(Math.min(vw, asset.neckY * 1.18)));
  const faceCenterX = (asset.eyeLeft[0] + asset.eyeRight[0]) / 2;
  const faceCenterY = (asset.eyeLeft[1] + asset.mouthCenter[1]) / 2 - 14;
  const cx = Math.max(vx, Math.min(vx + vw - side, Math.round(faceCenterX - side / 2)));
  const cy = Math.max(vy, Math.min(vy + vh - side, Math.round(faceCenterY - side / 2)));
  return [cx, cy, side, side];
}

export function serializeExpressionSvgGroup(
  parts: ExpressionSvgParts,
  asset: CharacterAsset,
  ink: string,
): string {
  const lines: string[] = ['  <g id="part-expression">'];

  if (parts.showOriginalEyes && asset.eyesPath) {
    lines.push(`    <path d="${asset.eyesPath}" fill="${ink}" fill-rule="evenodd" />`);
  }
  if (parts.showOriginalMouth && asset.mouthPath) {
    lines.push(`    <path d="${asset.mouthPath}" fill="${ink}" fill-rule="evenodd" />`);
  }
  for (const c of parts.cheekBlush) {
    lines.push(
      `    <ellipse cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}" fill="${c.fill}" opacity="${c.opacity}" />`,
    );
  }
  for (const e of parts.eyePaths) {
    if (e.kind === 'path') {
      lines.push(
        `    <path d="${e.d}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="${e.strokeWidth}" stroke-linecap="round" />`,
      );
    } else {
      lines.push(
        `    <circle cx="${e.cx}" cy="${e.cy}" r="${e.r}" fill="${e.fill}" stroke="${e.stroke}" stroke-width="${e.strokeWidth}" />`,
      );
    }
  }
  for (const b of parts.browPaths) {
    lines.push(
      `    <path d="${b}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round" />`,
    );
  }
  const palette = resolveInkPalette('day');
  for (const t of parts.tearPaths) {
    lines.push(
      `    <path d="${t.d}" fill="${palette.tearFill}" opacity="${t.opacity.toFixed(2)}" />`,
    );
  }
  if (parts.angerTransform && parts.angerPaths.length > 0) {
    lines.push(
      `    <g transform="${parts.angerTransform}" stroke="${palette.angerStroke}" stroke-width="2.5" stroke-linecap="round" fill="none">`,
    );
    for (const ap of parts.angerPaths) {
      lines.push(`      <path d="${ap}" />`);
    }
    lines.push('    </g>');
  }
  if (parts.mouthNode) {
    const m = parts.mouthNode;
    if (m.kind === 'ellipse') {
      lines.push(
        `    <ellipse cx="${m.cx}" cy="${m.cy}" rx="${m.rx}" ry="${m.ry}" fill="${m.fill}" stroke="${m.stroke}" stroke-width="${m.strokeWidth}" />`,
      );
    } else {
      lines.push(
        `    <path d="${m.d}" fill="${m.fill}" stroke="${m.stroke}" stroke-width="${m.strokeWidth}" stroke-linecap="round" stroke-linejoin="${m.lineJoin ?? 'round'}" />`,
      );
    }
  }

  lines.push('  </g>');
  return lines.join('\n');
}
