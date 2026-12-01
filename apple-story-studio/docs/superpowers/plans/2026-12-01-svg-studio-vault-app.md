# SVG & Character Vault Production App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-grade, Apple-light-theme SVG & Character Vault studio inside `apple-story-studio` where users can browse all 36 project SVGs, switch and preview reusable style/framing/pose/expression variants live, test character-matched fonts in speech bubbles and captions, export standalone `.svg`/`.png`/React JSX assets, and send configured assets directly into `Story Studio`.

**Architecture:** Extract shared character facial expression geometry and smart crop math into a pure module (`src/engine/expressionPaths.ts`) consumed by both Remotion's `CharacterRig` and a standalone SVG/PNG/JSX serializer (`src/utils/svgExporter.ts`). Wrap a unified asset query layer (`src/registry/assetCatalogQueries.ts`) and dedicated Zustand vault store (`src/studio/useVaultStore.ts`) behind a rounded, monoline-ink-accented UI (`VaultWorkspace`) paired alongside the existing `Story Studio` via a top pill workspace switcher in `StudioApp.tsx`.

**Tech Stack:** React 19, TypeScript 5.8, Vite 6, Remotion 4 (`@remotion/player`, `@remotion/noise`), Zustand 5 + Zundo, Zod, Lucide React, Vitest (for TDD unit tests).

**Spec:** User request in session — unified viewer for all SVGs in `apple-story-studio`, reusable versions & expressions, light rounded UI matching the hand-drawn monoline character art style, and matching fonts.

## Global Constraints

- Workspace root is `c:\Users\Rahul\OneDrive\Desktop\Yt Videos\apple-story-studio`.
- TypeScript strict mode (`"strict": true` in `tsconfig.json`); `npm run typecheck` must exit 0 after every task.
- All 36 assets in `src/registry/generatedCatalog.json` (`8` characters, `3` vehicles, `6` nature, `5` fx, `14` world) must be surfaced without breaking existing Remotion compositions (`Story16x9`, `Short9x16`, `CreatorShort9x16`).
- Light-theme rounded Apple Editorial × Hand-Drawn Monoline aesthetic: `#FBFBFD` / `#FFFFFF` / `#F5F5F7` surfaces, `#1D1D1F` monoline ink, rounded squircle/pill radii (`12px`–`9999px`), opaque white vector backing (`backingPath`) preserved on cutout variants.
- Character-matched typography stack loaded in `index.html`: `Plus Jakarta Sans`, `Fredoka`, `Nunito`, `Patrick Hand`, `Caveat`.
- Note: `apple-story-studio` is not currently a git repository; initialize git (`git init`) before running commit steps, or treat commit steps as checkpoint milestones if working without git.

## Review Focus

- Character with `hasSunglasses: true` (`character_08_curly_sunglasses`): facial expression overlay must never draw open eyes over sunglasses while still rendering eyebrows/tears/anger-marks/mouth expressions cleanly.
- Characters without articulated arms (`character_02`..`character_08`, where `armLeftPath` is empty): pose/action switcher (`walk`, `run`, `wave`) and standalone SVG export must degrade cleanly without emitting empty `<g>` transforms with `null` shoulder pivots.
- SVG `viewBox` framing crops (`bust` and `avatar` modes) on tall/wide characters: must clamp within valid positive bounds and never produce `NaN` or zero width/height even for custom or minimal viewBoxes.
- PNG export (`svgToPngBlob`) with `boil` or non-ASCII bubble text: standalone serialized `<svg>` must include explicit `xmlns="http://www.w3.org/2000/svg"`, numeric `width`/`height`, and XML-escaped text so `Image` + `<canvas>` never fails to decode.
- Switching between `SVG Vault` and `Story Studio` and clicking "Send to Story Studio": must preserve `StoryProject` schema validity (`StoryProjectSchema.parse`) and never drop existing scenes or undo history.

---

## File Structure Map

| File | Responsibility |
|---|---|
| `package.json` | Add `vitest` + `test` script for automated verification |
| `index.html` | Load Google Fonts (`Plus Jakarta Sans`, `Fredoka`, `Nunito`, `Patrick Hand`, `Caveat`) |
| `src/theme/tokens.ts` | Curated character-matched fonts, reusable pastel/ink palettes, sticker border tokens |
| `src/registry/assetCatalogQueries.ts` | Unified normalized catalog list (36 items), search, category filters, capability flags |
| `src/engine/expressionPaths.ts` | Pure SVG expression primitives (eyes, brows, blush, tears, anger mark, mouth) + framing `viewBox` math (`full`, `bust`, `avatar`) |
| `src/engine/CharacterRig.tsx` | Refactor `FaceExpressionOverlay` to consume `expressionPaths.ts` (zero visual regression) |
| `src/utils/svgExporter.ts` | Standalone `<svg>` serializer for all 36 assets & variants, React TSX snippet generator, Canvas PNG exporter |
| `src/studio/useVaultStore.ts` | Zustand store for Vault filters, selected asset, reusable variant controls, live animation scrubber, font & bubble state |
| `src/studio/useStoryStore.ts` | Accept optional `initialOverrides` in `addCharacter`, `addProp`, `addVehicle`, `addBubble` for Vault→Studio handoff |
| `src/studio/components/VaultAssetCard.tsx` | Rounded monoline-bordered preview card for any SVG item with live variant rendering |
| `src/studio/components/VaultGrid.tsx` | Left/main searchable gallery with category pills, global style preview toggle, global character expression toggle |
| `src/studio/components/ExpressionMatrix.tsx` | 8-expression visual sheet for characters + 7-pose strip with per-tile Copy/Download SVG |
| `src/studio/components/FontPairingShowcase.tsx` | Character-matched typography & speech-bubble / caption pairing playground |
| `src/studio/components/VaultInspector.tsx` | Right-hand dock: Style Variant, Pastel Swatches, Framing, Emotion/Action/Rig sliders, Prop/Vehicle/FX controls, Export Bar |
| `src/studio/components/VaultWorkspace.tsx` | Top-level Vault workspace composing Gallery, Interactive Stage (Preview / Expression Matrix / Font Kit), and Inspector |
| `src/studio/StudioApp.tsx` | Top pill switcher (`SVG Vault` ↔ `Story Studio`) + handoff integration |

---

### Task 1: Test Runner, Theme Tokens & Character-Matched Fonts

**Files:**
- Modify: `package.json:6-41`
- Modify: `index.html:1-22`
- Modify: `src/theme/tokens.ts:1-51`
- Create: `src/theme/tokens.test.ts`

**Interfaces:**
- Produces in `src/theme/tokens.ts`:
  - `CHARACTER_FONT_PRESETS: readonly CharacterFontPreset[]` where `CharacterFontPreset = { id: FontPresetId; name: string; fontFamily: string; role: string; sampleLine: string; googleFontSpec: string }`
  - `FontPresetId = 'jakarta' | 'fredoka' | 'nunito' | 'patrick' | 'caveat'`
  - `REUSABLE_INK_PALETTES: readonly ReusablePalette[]` where `ReusablePalette = { id: string; label: string; backingFill: string; ink: string; border: string }`
  - `APPLE_THEME` (preserving all existing keys and adding `fonts` and `stickerBorder`)

- [ ] **Step 1: Install Vitest and add test script**

Run in `c:\Users\Rahul\OneDrive\Desktop\Yt Videos\apple-story-studio`:
```bash
npm install -D vitest
```
Add `"test": "vitest run"` to `package.json` scripts.

- [ ] **Step 2: Write the failing test**

Create `src/theme/tokens.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  APPLE_THEME,
  CHARACTER_FONT_PRESETS,
  REUSABLE_INK_PALETTES,
} from './tokens';

describe('theme tokens', () => {
  it('exposes 5 character-matched font presets including hand-drawn and rounded faces', () => {
    expect(CHARACTER_FONT_PRESETS.map((f) => f.id)).toEqual([
      'jakarta',
      'fredoka',
      'nunito',
      'patrick',
      'caveat',
    ]);
    for (const preset of CHARACTER_FONT_PRESETS) {
      expect(preset.fontFamily.length).toBeGreaterThan(4);
      expect(preset.sampleLine.length).toBeGreaterThan(0);
    }
  });

  it('exposes cutout, night, and pastel reusable ink palettes keeping monoline contrast', () => {
    const ids = REUSABLE_INK_PALETTES.map((p) => p.id);
    expect(ids).toContain('paper');
    expect(ids).toContain('night');
    expect(ids).toContain('sky');
    expect(ids).toContain('cream');
    expect(APPLE_THEME.colors.ink).toBe('#1D1D1F');
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/theme/tokens.test.ts`
Expected: FAIL with missing exports `CHARACTER_FONT_PRESETS` and `REUSABLE_INK_PALETTES`.

- [ ] **Step 4: Update `index.html` and `src/theme/tokens.ts`**

1. In `index.html`, add Google Fonts `<link>` tags in `<head>` for `Plus Jakarta Sans:wght@500;600;700;800`, `Fredoka:wght@500;600;700`, `Nunito:wght@500;700;800`, `Patrick Hand`, and `Caveat:wght@600;700`, plus update `<title>` to `Apple Story Studio · SVG & Character Vault` and body background `#FBFBFD`.
2. In `src/theme/tokens.ts`, keep every existing property of `APPLE_THEME` untouched, add `CHARACTER_FONT_PRESETS`, `REUSABLE_INK_PALETTES` (`paper`, `cream`, `sky`, `mint`, `blush`, `lavender`, `night`), and `stickerBorder: '1.5px solid rgba(29, 29, 31, 0.14)'` / `stickerBorderActive: '2px solid #1D1D1F'` on `APPLE_THEME.colors`.

- [ ] **Step 5: Run test and typecheck to verify they pass**

Run: `npx vitest run src/theme/tokens.test.ts && npm run typecheck`
Expected: PASS (2 tests) and typecheck exits 0.

---

### Task 2: Unified SVG Catalog Query & Capability Registry

**Files:**
- Create: `src/registry/assetCatalogQueries.ts`
- Create: `src/registry/assetCatalogQueries.test.ts`

**Interfaces:**
- Consumes: `ASSET_CATALOG` from `src/registry/assetCatalog.ts`
- Produces in `src/registry/assetCatalogQueries.ts`:
  - `export type VaultCategory = 'all' | 'character' | 'building' | 'nature' | 'vehicle' | 'prop' | 'fx'`
  - `export interface UnifiedVaultAsset { id: string; label: string; category: Exclude<VaultCategory, 'all'>; subcategory: string; viewBox: [number, number, number, number]; tags: string[]; capabilities: string[]; scaleHint: string }`
  - `export function getAllVaultAssets(): UnifiedVaultAsset[]`
  - `export function filterVaultAssets(assets: UnifiedVaultAsset[], category: VaultCategory, query: string): UnifiedVaultAsset[]`
  - `export function getVaultCategoryCounts(assets: UnifiedVaultAsset[]): Record<VaultCategory, number>`
  - `export function getVaultAssetById(id: string): UnifiedVaultAsset | undefined`

- [ ] **Step 1: Write the failing test**

Create `src/registry/assetCatalogQueries.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  filterVaultAssets,
  getAllVaultAssets,
  getVaultAssetById,
  getVaultCategoryCounts,
} from './assetCatalogQueries';

describe('assetCatalogQueries', () => {
  it('returns all 36 processed SVG assets across all categories', () => {
    const all = getAllVaultAssets();
    expect(all).toHaveLength(36);
    const counts = getVaultCategoryCounts(all);
    expect(counts.all).toBe(36);
    expect(counts.character).toBe(8);
    expect(counts.vehicle).toBe(3);
    expect(counts.fx).toBe(5);
    expect(counts.building).toBe(6);
    expect(counts.nature).toBe(9);
    expect(counts.prop).toBe(5);
  });

  it('filters by category and case-insensitive search query on label, id, or tags', () => {
    const all = getAllVaultAssets();
    expect(filterVaultAssets(all, 'character', 'turtleneck')).toHaveLength(2);
    expect(filterVaultAssets(all, 'all', 'sunglasses').map((a) => a.id)).toContain(
      'character_08_curly_sunglasses',
    );
    expect(filterVaultAssets(all, 'nature', 'dog').map((a) => a.id)).toEqual([
      'nature_02_pet_dog',
    ]);
  });

  it('marks character capabilities and sunglasses metadata accurately', () => {
    const man = getVaultAssetById('character_01_turtleneck_man');
    const shades = getVaultAssetById('character_08_curly_sunglasses');
    expect(man?.capabilities).toContain('8 Expressions');
    expect(man?.capabilities).toContain('Arm Rig');
    expect(shades?.capabilities).toContain('Sunglasses');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/registry/assetCatalogQueries.test.ts`
Expected: FAIL with module not found `assetCatalogQueries`.

- [ ] **Step 3: Implement `src/registry/assetCatalogQueries.ts`**

Map all 5 buckets of `ASSET_CATALOG`:
- `characters` → `category: 'character'` (capabilities: `['8 Expressions', '7 Poses', 'Lip-Sync']` + `'Arm Rig'` if `armLeftPath`/`armRightPath` non-empty, `'Sunglasses'` if `hasSunglasses`).
- `vehicles` → `category: 'vehicle'` (`['Wheel Rotation', 'Headlights', 'Exhaust FX']`).
- `nature` → `category: 'nature'` (`cloud_01..03`, `sun_01`, `nature_02_pet_dog`, `nature_03_potted_plant`).
- `world`:
  - `building_*` and `house_*` → `category: 'building'` (`['Day/Night Glow', 'Depth Blur']` + `'Chimney Smoke'` for `house_01_cozy_cottage`).
  - `tree_*` → `category: 'nature'` (`['Wind Sway', 'Depth Blur']`).
  - `prop_*` and `indoor_*` → `category: 'prop'` (`['Day/Night Glow']` for `prop_01_streetlamp` and `indoor_01_laptop_desk`).
- `fx` → `category: 'fx'` (`['Editable Text', 'Font Kit']` for speech/thought bubbles, `['Cutout / Linework']` for others).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/registry/assetCatalogQueries.test.ts && npm run typecheck`
Expected: PASS (3 tests) and typecheck exits 0.

---

### Task 3: Shared Character Expression Primitives & Smart Framing Math

**Files:**
- Create: `src/engine/expressionPaths.ts`
- Create: `src/engine/expressionPaths.test.ts`
- Modify: `src/engine/CharacterRig.tsx:10-245`

**Interfaces:**
- Consumes: `CharacterAsset` from `src/registry/assetCatalog.ts`, `EmotionState` from `src/schema/story.schema.ts`, `APPLE_THEME` from `src/theme/tokens.ts`
- Produces in `src/engine/expressionPaths.ts`:
  - `export type CharacterFraming = 'full' | 'bust' | 'avatar'`
  - `export interface ExpressionSpecInput { asset: CharacterAsset; emotion: EmotionState; isBlinking: boolean; mouthOpenAmount: number; frame: number; ink: string; backingFill: string }`
  - `export interface ExpressionSvgParts { showOriginalEyes: boolean; showOriginalMouth: boolean; cheekBlush: Array<{ cx: number; cy: number; rx: number; ry: number; fill: string; opacity: number }>; eyePaths: Array<{ kind: 'path' | 'circle'; d?: string; cx?: number; cy?: number; r?: number; fill: string; stroke: string; strokeWidth: number }>; browPaths: string[]; tearPaths: Array<{ d: string; opacity: number }>; angerTransform: string | null; angerPaths: string[]; mouthNode: { kind: 'ellipse' | 'path'; d?: string; cx?: number; cy?: number; rx?: number; ry?: number; fill: string; stroke: string; strokeWidth: number } | null }`
  - `export function computeExpressionSvgParts(input: ExpressionSpecInput): ExpressionSvgParts`
  - `export function serializeExpressionSvgGroup(parts: ExpressionSvgParts, asset: CharacterAsset): string`
  - `export function computeCharacterViewBox(asset: CharacterAsset, framing: CharacterFraming): [number, number, number, number]`

- [ ] **Step 1: Write the failing test**

Create `src/engine/expressionPaths.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { ASSET_CATALOG } from '../registry/assetCatalog';
import {
  computeCharacterViewBox,
  computeExpressionSvgParts,
  serializeExpressionSvgGroup,
} from './expressionPaths';

describe('expressionPaths', () => {
  const man = ASSET_CATALOG.characters.character_01_turtleneck_man;
  const shades = ASSET_CATALOG.characters.character_08_curly_sunglasses;

  it('uses original eyes and mouth for neutral resting state when not blinking or speaking', () => {
    const parts = computeExpressionSvgParts({
      asset: man,
      emotion: 'neutral',
      isBlinking: false,
      mouthOpenAmount: 0,
      frame: 0,
      ink: '#1D1D1F',
      backingFill: '#FFFFFF',
    });
    expect(parts.showOriginalEyes).toBe(true);
    expect(parts.showOriginalMouth).toBe(true);
    expect(parts.tearPaths).toHaveLength(0);
  });

  it('suppresses eye paths and brow paths for sunglasses character while preserving mouth & tears', () => {
    const parts = computeExpressionSvgParts({
      asset: shades,
      emotion: 'crying',
      isBlinking: false,
      mouthOpenAmount: 0,
      frame: 12,
      ink: '#1D1D1F',
      backingFill: '#FFFFFF',
    });
    expect(parts.showOriginalEyes).toBe(false);
    expect(parts.eyePaths).toHaveLength(0);
    expect(parts.browPaths).toHaveLength(0);
    expect(parts.tearPaths.length).toBeGreaterThan(0);
    expect(parts.mouthNode).not.toBeNull();
  });

  it('produces valid positive bust and avatar viewBox crops inside full dimensions', () => {
    const full = computeCharacterViewBox(man, 'full');
    const bust = computeCharacterViewBox(man, 'bust');
    const avatar = computeCharacterViewBox(man, 'avatar');
    expect(full).toEqual(man.viewBox);
    expect(bust[3]).toBeLessThan(full[3]);
    expect(bust[2]).toBeGreaterThan(0);
    expect(avatar[2]).toBe(avatar[3]);
    expect(avatar[2]).toBeGreaterThan(80);
  });

  it('serializes valid SVG group markup for non-neutral expressions', () => {
    const parts = computeExpressionSvgParts({
      asset: man,
      emotion: 'happy_laugh',
      isBlinking: false,
      mouthOpenAmount: 0.4,
      frame: 5,
      ink: '#1D1D1F',
      backingFill: '#FFFFFF',
    });
    const svgGroup = serializeExpressionSvgGroup(parts, man);
    expect(svgGroup).toContain('<g id="part-expression">');
    expect(svgGroup).toContain('<ellipse');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/expressionPaths.test.ts`
Expected: FAIL with module not found `expressionPaths`.

- [ ] **Step 3: Implement `src/engine/expressionPaths.ts` and wire `CharacterRig.tsx`**

1. Move the exact expression geometry logic from `FaceExpressionOverlay` in `src/engine/CharacterRig.tsx` into `computeExpressionSvgParts` (handling all 8 emotions: `neutral`, `smile`, `happy_laugh`, `sad`, `crying`, `angry`, `surprised`, `thinking`, blinking, mouth lip-sync `mouthOpenAmount >= 0.08`, cheek blush, tears, anger vein, and `hasSunglasses` guard).
2. Implement `serializeExpressionSvgGroup(parts, asset)` emitting crisp `<g id="part-expression">...</g>` SVG markup matching the React output.
3. Implement `computeCharacterViewBox(asset, framing)`:
   - `'full'`: returns `asset.viewBox`
   - `'bust'`: `[vx, vy, vw, Math.max(120, Math.round(asset.waistY * 1.06))]`
   - `'avatar'`: square crop centered horizontally on `(eyeLeft[0] + eyeRight[0]) / 2` and vertically around `(eyeLeft[1] + mouthCenter[1]) / 2 - 12` with side `Math.max(160, Math.round(asset.neckY * 1.15))`, clamped nicely so head/hair stays framed.
4. Update `FaceExpressionOverlay` in `src/engine/CharacterRig.tsx` to render directly from `computeExpressionSvgParts`.

- [ ] **Step 4: Run test and typecheck to verify they pass**

Run: `npx vitest run src/engine/expressionPaths.test.ts && npm run typecheck`
Expected: PASS (4 tests) and typecheck exits 0.

---

### Task 4: Reusable SVG Variant Serializer, React Snippet & PNG Exporter

**Files:**
- Create: `src/utils/svgExporter.ts`
- Create: `src/utils/svgExporter.test.ts`

**Interfaces:**
- Consumes: `ASSET_CATALOG` (`src/registry/assetCatalog.ts`), `computeExpressionSvgParts`, `serializeExpressionSvgGroup`, `computeCharacterViewBox`, `CharacterFraming` (`src/engine/expressionPaths.ts`), `CHARACTER_FONT_PRESETS`, `FontPresetId` (`src/theme/tokens.ts`), `EmotionState`, `ActionState` (`src/schema/story.schema.ts`)
- Produces in `src/utils/svgExporter.ts`:
  - `export type SvgStyleVariant = 'cutout' | 'linework' | 'night' | 'tinted'`
  - `export interface VaultRenderConfig { styleVariant: SvgStyleVariant; backingFill: string; inkColor: string; facing: 'left' | 'right'; emotion: EmotionState; action: ActionState; framing: CharacterFraming; isBlinking: boolean; mouthOpen: number; boil: boolean; animFrame: number; wheelAngleDeg: number; lightsOn: boolean; chimneySmoke: boolean; dogHappy: boolean; bubbleText: string; fontId: FontPresetId }`
  - `export const DEFAULT_VAULT_RENDER_CONFIG: VaultRenderConfig`
  - `export function buildStandaloneSvg(assetId: string, config: VaultRenderConfig): string`
  - `export function buildReactJsxSnippet(assetId: string, config: VaultRenderConfig): string`
  - `export function buildExportFilename(assetId: string, config: VaultRenderConfig, ext: 'svg' | 'png'): string`
  - `export function svgMarkupToPngBlob(svgMarkup: string, scale?: 1 | 2 | 4, background?: string | null): Promise<Blob>`

- [ ] **Step 1: Write the failing test**

Create `src/utils/svgExporter.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VAULT_RENDER_CONFIG,
  buildExportFilename,
  buildReactJsxSnippet,
  buildStandaloneSvg,
} from './svgExporter';

describe('svgExporter', () => {
  it('builds standalone SVG with opaque backing in cutout mode and omits backing in linework mode', () => {
    const cutoutSvg = buildStandaloneSvg('character_01_turtleneck_man', {
      ...DEFAULT_VAULT_RENDER_CONFIG,
      styleVariant: 'cutout',
      emotion: 'smile',
    });
    expect(cutoutSvg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(cutoutSvg).toContain('id="part-backing"');
    expect(cutoutSvg).toContain('id="part-expression"');

    const lineworkSvg = buildStandaloneSvg('character_01_turtleneck_man', {
      ...DEFAULT_VAULT_RENDER_CONFIG,
      styleVariant: 'linework',
      emotion: 'angry',
    });
    expect(lineworkSvg).not.toContain('id="part-backing"');
    expect(lineworkSvg).toContain('id="part-expression"');

    const armlessPoseSvg = buildStandaloneSvg('character_02_long_wavy_woman', {
      ...DEFAULT_VAULT_RENDER_CONFIG,
      action: 'wave',
    });
    expect(armlessPoseSvg).not.toContain('NaN');
    expect(armlessPoseSvg).not.toContain('null');
  });

  it('escapes XML special characters in speech bubble text and applies selected font', () => {
    const svg = buildStandaloneSvg('fx_bubble_speech', {
      ...DEFAULT_VAULT_RENDER_CONFIG,
      bubbleText: 'Hello <World> & Friends!',
      fontId: 'patrick',
    });
    expect(svg).toContain('Hello &lt;World&gt; &amp; Friends!');
    expect(svg).toContain('Patrick Hand');
  });

  it('handles vehicles, sun, dog, and static world props cleanly', () => {
    const car = buildStandaloneSvg('vehicle_01_compact_car', {
      ...DEFAULT_VAULT_RENDER_CONFIG,
      wheelAngleDeg: 45,
      lightsOn: true,
    });
    expect(car).toContain('rotate(45');
    expect(buildStandaloneSvg('sun_01', DEFAULT_VAULT_RENDER_CONFIG)).toContain('sun-rays');
    expect(buildStandaloneSvg('nature_02_pet_dog', DEFAULT_VAULT_RENDER_CONFIG)).toContain('part-tail');
    expect(buildStandaloneSvg('building_01_cafe_storefront', DEFAULT_VAULT_RENDER_CONFIG)).toContain('part-linework');
  });

  it('generates clean React TSX component snippet and deterministic filenames', () => {
    const jsx = buildReactJsxSnippet('character_03_cap_glasses', {
      ...DEFAULT_VAULT_RENDER_CONFIG,
      emotion: 'surprised',
      framing: 'avatar',
    });
    expect(jsx).toContain('export const Character03CapGlasses');
    expect(jsx).toContain('viewBox=');
    expect(
      buildExportFilename('character_03_cap_glasses', {
        ...DEFAULT_VAULT_RENDER_CONFIG,
        emotion: 'surprised',
        framing: 'avatar',
        styleVariant: 'tinted',
      }, 'png'),
    ).toBe('character_03_cap_glasses-surprised-avatar-tinted.png');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/utils/svgExporter.test.ts`
Expected: FAIL with module not found `svgExporter`.

- [ ] **Step 3: Implement `src/utils/svgExporter.ts`**

- Implement XML escaping (`&`, `<`, `>`, `"`, `'`), facing flip (`scale(-1, 1)` transform around viewBox center when `facing === 'left'`), character arm handling (only emit `<g>` for `armLeftPath`/`armRightPath` when non-empty and `shoulderLeft`/`shoulderRight` non-null), character pose transforms for `walk`/`run`/`wave` based on `animFrame` when exporting animated pose snapshots, `computeCharacterViewBox` for `full`/`bust`/`avatar`, vehicle wheel rotation transforms, dog tail wag angle, sun rays, and `fx_bubble_speech`/`fx_bubble_thought` embedded `<text>` / `<tspan>` with the chosen `CHARACTER_FONT_PRESETS` font family.
- Implement `svgMarkupToPngBlob(svgMarkup, scale = 2, background = null)` using `Blob` + `URL.createObjectURL` + `Image` + HTML `<canvas>` `toBlob('image/png')`.

- [ ] **Step 4: Run test and typecheck to verify they pass**

Run: `npx vitest run src/utils/svgExporter.test.ts && npm run typecheck`
Expected: PASS (4 tests) and typecheck exits 0.

---

### Task 5: Vault Store & Story Studio Handoff Bridge

**Files:**
- Create: `src/studio/useVaultStore.ts`
- Modify: `src/studio/useStoryStore.ts:39-258`
- Create: `src/studio/useVaultStore.test.ts`

**Interfaces:**
- Consumes: `VaultCategory` (`src/registry/assetCatalogQueries.ts`), `VaultRenderConfig`, `DEFAULT_VAULT_RENDER_CONFIG`, `SvgStyleVariant` (`src/utils/svgExporter.ts`), `REUSABLE_INK_PALETTES`, `FontPresetId` (`src/theme/tokens.ts`), `StoryProjectSchema` (`src/schema/story.schema.ts`)
- Produces in `src/studio/useVaultStore.ts`:
  - `export type WorkspaceMode = 'vault' | 'studio'`
  - `export type VaultCenterTab = 'stage' | 'expressions' | 'fonts'`
  - `export type StageBackdrop = 'paper' | 'dots' | 'checker' | 'sky' | 'night'`
  - `export const useVaultStore` with `workspaceMode`, `centerTab`, `category`, `searchQuery`, `selectedAssetId`, `stageBackdrop`, `animPlaying`, `renderConfig: VaultRenderConfig`, `globalEmotionPreview: EmotionState | null`, and setters + `applyPalette(paletteId: string)` + `resetRenderConfig()`.
- Produces in `src/studio/useStoryStore.ts`:
  - Extended `addCharacter(sceneId: string, assetId: string, overrides?: Partial<Pick<CharacterActor, 'action' | 'emotion' | 'facing' | 'boil' | 'tintFill'>>)`
  - Extended `addProp(sceneId: string, assetId: string, overrides?: Partial<Pick<WorldPropInstance, 'lightsOn' | 'chimneySmoke' | 'windStrength'>>)`
  - Extended `addVehicle(sceneId: string, assetId: string, overrides?: Partial<Pick<VehicleInstance, 'facing' | 'headlightsOn'>>)`

- [ ] **Step 1: Write the failing test**

Create `src/studio/useVaultStore.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { StoryProjectSchema } from '../schema/story.schema';
import { useStoryStore } from './useStoryStore';
import { useVaultStore } from './useVaultStore';

describe('useVaultStore and Story Studio handoff', () => {
  it('switches palettes and updates styleVariant coherently', () => {
    const store = useVaultStore.getState();
    store.applyPalette('night');
    expect(useVaultStore.getState().renderConfig.styleVariant).toBe('night');
    expect(useVaultStore.getState().renderConfig.backingFill).toBe('#232326');

    store.applyPalette('sky');
    expect(useVaultStore.getState().renderConfig.styleVariant).toBe('tinted');
  });

  it('inserts configured character from Vault into active Story Studio scene preserving emotion and tint', () => {
    const story = useStoryStore.getState();
    const sceneId = story.activeSceneId;
    story.addCharacter(sceneId, 'character_05_black_turtleneck_glasses', {
      emotion: 'happy_laugh',
      action: 'wave',
      facing: 'left',
      tintFill: '#EAF4FF',
      boil: false,
    });
    const updated = useStoryStore.getState().project;
    expect(() => StoryProjectSchema.parse(updated)).not.toThrow();
    const scene = updated.scenes.find((s) => s.id === sceneId)!;
    const added = scene.characters[scene.characters.length - 1];
    expect(added.assetId).toBe('character_05_black_turtleneck_glasses');
    expect(added.emotion).toBe('happy_laugh');
    expect(added.tintFill).toBe('#EAF4FF');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/studio/useVaultStore.test.ts`
Expected: FAIL with module not found `useVaultStore`.

- [ ] **Step 3: Implement `src/studio/useVaultStore.ts` and update `src/studio/useStoryStore.ts`**

- Implement `useVaultStore` defaulting `workspaceMode: 'vault'`, `selectedAssetId: 'character_01_turtleneck_man'`, `centerTab: 'stage'`, `stageBackdrop: 'dots'`, `animPlaying: true`.
- Update `addCharacter`, `addProp`, `addVehicle` in `src/studio/useStoryStore.ts` with optional `overrides` parameters (backward-compatible with existing `AssetDrawer.tsx` callers).

- [ ] **Step 4: Run test and typecheck to verify they pass**

Run: `npx vitest run src/studio/useVaultStore.test.ts && npm run typecheck`
Expected: PASS (2 tests) and typecheck exits 0.

---

### Task 6: Rounded Monoline Asset Card & Searchable Gallery (`VaultAssetCard` & `VaultGrid`)

**Files:**
- Create: `src/studio/components/VaultAssetCard.tsx`
- Create: `src/studio/components/VaultGrid.tsx`

**Interfaces:**
- Consumes: `UnifiedVaultAsset`, `filterVaultAssets`, `getAllVaultAssets`, `getVaultCategoryCounts` (`src/registry/assetCatalogQueries.ts`), `buildStandaloneSvg` (`src/utils/svgExporter.ts`), `useVaultStore` (`src/studio/useVaultStore.ts`), `APPLE_THEME` (`src/theme/tokens.ts`)
- Produces:
  - `export const VaultAssetCard: React.FC<{ asset: UnifiedVaultAsset; selected: boolean; previewConfig: VaultRenderConfig; onSelect: (id: string) => void }>`
  - `export const VaultGrid: React.FC`

- [ ] **Step 1: Create `src/studio/components/VaultAssetCard.tsx`**

- Rounded paper-cutout card (`borderRadius: 22`, `padding: 12`, `#FFFFFF` surface, subtle dot/cream preview frame `borderRadius: 16`, crisp `2px solid #1D1D1F` active border with soft offset sticker shadow `0 8px 24px rgba(29,29,31,0.10)`).
- Render live inline SVG preview using `ASSET_CATALOG` paths directly (fast, zero DOM injection overhead, respecting `previewConfig.styleVariant`, `backingFill`, `inkColor`, and `globalEmotionPreview` for characters).
- Show clean rounded category/capability chip (`8 Expr`, `Wheel Rig`, `Glow`, etc.).

- [ ] **Step 2: Create `src/studio/components/VaultGrid.tsx`**

- Rounded search pill input with clear button (`Search 36 SVGs, characters, props...`).
- Horizontal scrollable rounded category pills (`All 36`, `Characters 8`, `Buildings 6`, `Nature 9`, `Vehicles 3`, `Props 5`, `FX 5`).
- Quick-preview bar for browsing: **Global Style Pill** (`Paper` / `Linework` / `Night` / `Sky Tint`) + **Quick Character Expression Strip** (let user click `Smile`, `Laugh`, `Angry`, `Crying`, `Surprised`, `Think` and watch all 8 characters in the grid switch expressions live!).

- [ ] **Step 3: Run typecheck to verify compilation**

Run: `npm run typecheck`
Expected: PASS with exit code 0.

---

### Task 7: Expression Matrix, Pose Strip & Font Pairing Showcase

**Files:**
- Create: `src/studio/components/ExpressionMatrix.tsx`
- Create: `src/studio/components/FontPairingShowcase.tsx`

**Interfaces:**
- Consumes: `ASSET_CATALOG` (`src/registry/assetCatalog.ts`), `computeExpressionSvgParts`, `computeCharacterViewBox` (`src/engine/expressionPaths.ts`), `buildStandaloneSvg`, `buildExportFilename` (`src/utils/svgExporter.ts`), `CHARACTER_FONT_PRESETS` (`src/theme/tokens.ts`), `useVaultStore` (`src/studio/useVaultStore.ts`)
- Produces:
  - `export const ExpressionMatrix: React.FC`
  - `export const FontPairingShowcase: React.FC`

- [ ] **Step 1: Create `src/studio/components/ExpressionMatrix.tsx`**

- Displays the currently selected character (or lets user pick any of the 8 characters via rounded avatar pills at the top) across **all 8 Emotions** (`neutral`, `smile`, `happy_laugh`, `sad`, `crying`, `angry`, `surprised`, `thinking`) in a responsive 4×2 rounded card grid.
- Each expression card renders the character in `avatar` or `bust` framing (toggleable `Head Avatar` / `Bust` / `Full`), highlights the active emotion, and offers 1-click **Select**, **Copy SVG**, and **Download SVG** mini pill buttons!
- Below the 8 expressions, includes a **7-Pose / Action Preview Strip** (`idle`, `walk`, `run`, `talk`, `wave`, `jump`, `sit`) showing live silhouette/rig previews so users can compare poses at a glance.

- [ ] **Step 2: Create `src/studio/components/FontPairingShowcase.tsx`**

- Showcases all 5 character-matched fonts (`Plus Jakarta Sans`, `Fredoka`, `Nunito`, `Patrick Hand`, `Caveat`) paired with real characters, speech bubbles (`fx_bubble_speech`), thought bubbles (`fx_bubble_thought`), and Apple-style subtitle pills.
- Includes an editable live phrase input ("Type your own dialogue or headline...") that updates every font card + SVG speech bubble simultaneously.
- Each font card has **"Use in Bubble & Stage"** (sets `renderConfig.fontId`) and **"Copy CSS Stack"** buttons.

- [ ] **Step 3: Run typecheck to verify compilation**

Run: `npm run typecheck`
Expected: PASS with exit code 0.

---

### Task 8: Vault Inspector, Live Stage, Export Dock & `StudioApp` Integration

**Files:**
- Create: `src/studio/components/VaultInspector.tsx`
- Create: `src/studio/components/VaultWorkspace.tsx`
- Modify: `src/studio/StudioApp.tsx:1-330`

**Interfaces:**
- Consumes: `VaultGrid`, `ExpressionMatrix`, `FontPairingShowcase`, `useVaultStore`, `useStoryStore`, `buildStandaloneSvg`, `buildReactJsxSnippet`, `buildExportFilename`, `svgMarkupToPngBlob`, `CharacterRig`, `VehicleRig`, `ArchitectureRig`, `TreeOrPlantRig`, `PetDogRig`, `BubbleFX`, `SketchBoilFilterDefs`
- Produces:
  - `export const VaultInspector: React.FC`
  - `export const VaultWorkspace: React.FC`
  - Updated `StudioApp` with top workspace switcher (`SVG Vault` ↔ `Story Studio`) and `#/vault` / `#/studio` URL hash sync.

- [ ] **Step 1: Create `src/studio/components/VaultInspector.tsx`**

- Right-hand rounded panel (`width: 320`, `borderRadius: 24`):
  - **Style & Variant Section**: Segmented pill for `Cutout` / `Linework` / `Night` / `Tinted`, plus 7 circular pastel & night palette swatches (`REUSABLE_INK_PALETTES`), Boil toggle, Facing `Left`/`Right` toggle.
  - **Context-Aware Asset Controls**:
    - For `character`: Framing pills (`Full` / `Bust` / `Avatar`), 8 Emotion pills, 7 Action pills, Blink toggle, Mouth Openness slider (`0..1`), Play/Pause Animation + Frame Scrubber (`0..60`).
    - For `vehicle`: Headlights ON/OFF, Wheel Rotation slider (`0°..360°`), Drive Motion toggle.
    - For `building` / `prop`: Lights Glow ON/OFF, Chimney Smoke ON/OFF (for `house_01`), Time of Day preview (`day`/`sunset`/`night`).
    - For `nature`: Pet Dog Happy/Calm toggle, Sun Rays angle/spin, Tree Wind Sway slider.
    - For `fx`: Editable Bubble Text input + Font Preset selector (`Plus Jakarta Sans`, `Fredoka`, `Nunito`, `Patrick Hand`, `Caveat`).
  - **Reusable Export Dock**:
    - `Copy SVG` (with `Check` feedback)
    - `Download .SVG`
    - `Download .PNG` with scale pill (`1x` / `2x` / `4x`) & transparent/paper toggle
    - `Copy React TSX`
    - Prominent primary rounded pill button: **`Send to Story Studio →`** (calls `addCharacter` / `addProp` / `addVehicle` / `addBubble` with current Vault overrides and switches `workspaceMode` to `'studio'`).

- [ ] **Step 2: Create `src/studio/components/VaultWorkspace.tsx`**

- Clean 3-column layout matching `StudioApp`:
  - Left: `VaultGrid` (collapsible or fixed `340px` rounded surface card)
  - Center: Top rounded pill sub-tabs (`Live Stage` | `8 Expressions & Poses` | `Fonts & Bubbles`) + Backdrop switcher (`Paper`, `Dot Grid`, `Checkerboard`, `Sky`, `Night`) + Live interactive stage powered by `@remotion/player` (for live animated characters/vehicles/trees/dog/bubbles using a lightweight single-asset `VaultStageComposition`!) OR crisp cropped SVG view in `bust`/`avatar` framing + dimension/scale metadata badge (`viewBox`, real-world height ratio).
  - Right: `VaultInspector`.

- [ ] **Step 3: Integrate into `src/studio/StudioApp.tsx`**

- Add a crisp top-center rounded pill mode switcher `[ SVG & Character Vault | Story Studio ]` inside the frosted glass header (alongside a small monoline character avatar badge and `fx_sparkles` accent).
- Sync `workspaceMode` with `window.location.hash` (`#/vault` vs `#/studio`) so refreshing keeps the active workspace.
- When `workspaceMode === 'vault'`, render `<VaultWorkspace />`; when `workspaceMode === 'studio'`, render the existing 3-column Remotion Story Studio untouched.

- [ ] **Step 4: Run full test suite, typecheck, and Vite production build**

Run in `c:\Users\Rahul\OneDrive\Desktop\Yt Videos\apple-story-studio`:
```bash
npm test && npm run typecheck && npm run studio:build
```
Expected: All Vitest tests PASS, `tsc --noEmit` exits 0, and `vite build` outputs `dist-studio/` with 0 errors.

- [ ] **Step 5: Browser visual verification**

Start dev server (`npm run studio:ui`), open `http://localhost:5173` in browser, and verify:
1. All 36 SVGs render visibly in the Vault grid across all category pills.
2. Selecting a character updates the Live Stage and `8 Expressions & Poses` matrix (all 8 expressions distinct, sunglasses character clean).
3. Switching `Cutout` / `Linework` / `Night` / `Pastel Tint` and `Full` / `Bust` / `Avatar` updates stage and exports valid `.svg`/`.png`.
4. `Fonts & Bubbles` tab renders all 5 loaded Google Fonts cleanly inside rounded cards and speech bubbles.
5. Clicking `Send to Story Studio →` switches to `Story Studio` with the configured character/asset added to the active scene.
