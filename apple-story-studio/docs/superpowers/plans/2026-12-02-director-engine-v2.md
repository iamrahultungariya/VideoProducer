# Director Engine V2 (Side-Profile Rigs, OTS Dialogue, Monochrome, Canonical Scale & Scene Director) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Apple Story Studio so characters walk/run in character-accurate side-profile rigs without X-leg crossing or joint gaps, converse via side-profile walk-talk or automatic Over-the-Shoulder (OTS) A/B shots, render in strict grayscale/alpha monochrome, obey fixed canonical human-relative scaling with zero ground pop-ins, and follow a structured Scene Director playbook before rendering.

**Architecture:** Extend `prep_assets.py` (with a standalone catalog fallback when `complete_handdrawn_master_pack` is absent) to compile character-specific `walkRig` (hair, beard, glasses, cap, outfit, side mouth) and `backRig` (OTS foreground back-of-head/shoulders) into `generatedCatalog.json`. Update `story.schema.ts`, `tokens.ts`, `CameraRig.tsx`, `CharacterRig.tsx`, `VehicleRig.tsx`, `ArchitectureRig.tsx`, `NatureRig.tsx`, `StageCanvas.tsx`, `expressionPaths.ts`, and `AppleCaptions.tsx` to enforce monochrome tokens, canonical `300px` human height scaling, OTS speaker-driven framing, gesture presets, and offscreen/parked entrances, backed by a dedicated Scene Director `.md` skill.

**Tech Stack:** TypeScript 5.8, React 19, Remotion 4.0.548, Zod 3.24+, Python 3.12 + Pillow 12.3.0.

**Spec:** User `/grill-me` specification from 2026-12-02 session (Monochrome grayscale/alpha, upgraded per-character side-profile `walkRig`, side-profile + automatic audioCue OTS dialogue, canonical `300px` human height scale + zero ground pop-in, `shotType` + `gesture` presets + Scene Director `.md` skill).

## Global Constraints

- **Monochrome Mode:** `MONOCHROME_MODE = true` in `src/theme/tokens.ts`; zero hue colors (`#007AFF`, `#FFD60A`, `#FF3B30`, `#FF8A80`, `#5AC8FA`, `#D99B26`, `#7D9B76`, sunset `#FDEBD6`, etc.) anywhere in rendered video frames; only `#FFFFFF`, `#FBFBFD`, `#F5F5F7`, `#EFEFF4`, `#E5E5EA`, `#8E8E93`, `#6E6E73`, `#3A3A3C`, `#242428`, `#1D1D1F`, `#161618` and grayscale `rgba(0,0,0,a)` / `rgba(255,255,255,a)` allowed.
- **Canonical Human Height:** `CANONICAL_HUMAN_HEIGHT_PX = 300` on `1920x1080` stage (`1m ≈ 170px`). All vehicles, buildings, trees, and pets derive default scale from `CANONICAL_HUMAN_HEIGHT_PX`.
- **Zero Ground Pop-In:** Static architecture, trees, and parked vehicles must render at `scale = 1` from frame `0` (no spring scale-from-zero). Moving characters and vehicles enter smoothly from offscreen (`x < -w/2` or `x > 1920 + w/2`) or start at an established scene edge.
- **Zero Joint Gaps / Jitter:** All 2-bone FK joints (`hip`, `knee`, `shoulder`, `elbow`, `neck`) must have overlapping backing caps and continuous `sin`/`cos` harmonics (`TAU = Math.PI * 2`), never piecewise `Easing.inOut`.
- **Fallback Asset Compilation:** `scripts/prep_assets.py` must succeed both when `SRC_ROOT` exists and when only `src/registry/generatedCatalog.json` exists in the repo.
- **No Unrequested Rendering Tests:** Do not run `remotion render` / `remotion still` unless explicitly requested; verify with `python scripts/prep_assets.py` and `npx tsc --noEmit`.

## Review Focus

- **Walk+Talk Side-Profile Lip-Sync:** When `action === 'walk' | 'run'` and `speaking === true`, `CharacterRig` must animate a side-profile mouth/jaw on `walkRig.head` without falling back to the front-facing X-leg rig.
- **OTS Switching Edge Cases:** When a 2-character OTS scene has `audioCues` with gaps between lines or >2 characters, `SceneRenderer` must hold the previous active speaker's OTS framing during short pauses and cleanly fall back to `'wide'` when no OTS pair is specified.
- **Vehicle Wheel Rotation vs Facing:** Moving left (`toX < x`) with `facing: 'left'` or `facing: 'right'` must rotate wheels in the exact direction of ground travel (`deltaX / (wheelRadius * scale)`), never spinning backwards or sliding.
- **Short 9:16 Stage Scaling:** Canonical `300px` human height and `CameraRig` `shotType` framing must compose cleanly under `stageScale = 0.72` in `Short9x16` without clipping heads or captions.
- **Missing `SRC_ROOT` on Secondary PC:** Running `python apple-story-studio/scripts/prep_assets.py` on a machine without `complete_handdrawn_master_pack` must update `walkRig` and `backRig` in `generatedCatalog.json` cleanly without `FileNotFoundError`.

---

### Task 1: Monochrome Theme Tokens & Canonical Scale Constants

**Files:**
- Modify: `apple-story-studio/src/theme/tokens.ts:1-51`
- Modify: `apple-story-studio/src/engine/expressionPaths.ts`
- Modify: `apple-story-studio/src/engine/AppleCaptions.tsx:71-85`
- Modify: `apple-story-studio/src/engine/StageCanvas.tsx:45-160`
- Modify: `apple-story-studio/src/engine/ArchitectureRig.tsx`
- Modify: `apple-story-studio/src/engine/VehicleRig.tsx:78-92`

**Interfaces:**
- Produces in `src/theme/tokens.ts`:
  - `export const MONOCHROME_MODE = true;`
  - `export const CANONICAL_HUMAN_HEIGHT_PX = 300;`
  - `export const CANONICAL_HEIGHT_PX = { human: 300, car: 230, scooter: 185, bicycle: 195, dog: 110, cafe: 720, apartment: 900, house: 640, tree: 520, streetlamp: 460 } as const;`
  - `export function getCanonicalScale(assetHeightPx: number, targetHeightPx: number): number`
  - `export function resolveInkPalette(timeOfDay: 'day' | 'sunset' | 'night'): { ink: string; inkMuted: string; frontFill: string; rearFill: string; glow: string; rainStroke: string; captionHighlight: string }`

- [ ] **Step 1: Add `MONOCHROME_MODE`, `CANONICAL_HUMAN_HEIGHT_PX`, `CANONICAL_HEIGHT_PX`, `getCanonicalScale`, and `resolveInkPalette` to `src/theme/tokens.ts`**

When `MONOCHROME_MODE` is `true`, `resolveInkPalette` returns strictly grayscale/alpha tokens (`#FFFFFF`, `#EFEFF4`, `#6E6E73`, `#1D1D1F`, `#F2F2F7`, `#242428`, `#19191C`, `rgba(255,255,255,0.22)` / `rgba(0,0,0,0.08)`).

- [ ] **Step 2: Replace all hue colors in `StageCanvas.tsx`, `ArchitectureRig.tsx`, `VehicleRig.tsx`, `expressionPaths.ts`, `CharacterRig.tsx`, and `AppleCaptions.tsx` with `resolveInkPalette` / grayscale tokens**

Ensure:
- `StageCanvas.tsx`: sky gradients (`#EAECEF -> #FBFBFD` day, `#DCDFE4 -> #F5F5F7` sunset, `#161618 -> #242428` night), falling leaves (`#6E6E73` / `#8E8E93`), rain strokes (`rgba(60, 60, 67, 0.45)` day / `rgba(235, 235, 245, 0.45)` night), sun backing `#FFFFFF`.
- `ArchitectureRig.tsx`: window/lamp glows use `rgba(255, 255, 255, 0.38)` (day/night grayscale glow) instead of `#FFD60A`.
- `VehicleRig.tsx`: headlight cone uses `linear-gradient(90deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 100%)`.
- `CharacterRig.tsx` & `expressionPaths.ts`: tears use `#8E8E93`, blush uses `rgba(29, 29, 31, 0.12)` (subtle grayscale cheek shading), anger uses `#1D1D1F` (or `#F2F2F7` at night), `tintFill` is ignored when `MONOCHROME_MODE` is `true`.
- `AppleCaptions.tsx`: `highlightWord` uses bold underline / `#1D1D1F` (day) or `#FFFFFF` (night) instead of `#007AFF`.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `cd "d:\ytAnimation video\apple-story-studio" && npx tsc --noEmit`
Expected: Exit code `0`, zero errors.

- [ ] **Step 4: Commit**

```bash
git add apple-story-studio/src/theme/tokens.ts apple-story-studio/src/engine/
git commit -m "feat: enforce grayscale monochrome palette and canonical scale tokens"
```

---

### Task 2: Upgrade `prep_assets.py` for Character-Accurate Side `walkRig` + OTS `backRig`

**Files:**
- Modify: `apple-story-studio/scripts/prep_assets.py:207-471`
- Modify: `apple-story-studio/src/registry/assetCatalog.ts:12-67`
- Regenerate: `apple-story-studio/src/registry/generatedCatalog.json`

**Interfaces:**
- Produces in `WalkRigData` (`src/registry/assetCatalog.ts`):
  - `head`: adds optional `mouthAnchor: [number, number]` and `eyeAnchor: [number, number]` for side-profile lip-sync and blink.
  - `backRig`: `{ viewBox: [number, number, number, number]; torso: WalkRigLimb; head: WalkRigLimb; shoulderLeft: [number, number]; shoulderRight: [number, number] }` on `CharacterAsset`.

- [ ] **Step 1: Add `SRC_ROOT` fallback mode to `prep_assets.py`**

If `SRC_ROOT.exists()` is `False`, load existing `OUT_JSON` (`generatedCatalog.json`) and rebuild `walkRig` and `backRig` for all 8 characters in `CHARACTER_RIGS` using each character's existing `viewBox`, `neckY`, `waistY`, `hipY`, and feature flags (`hairStyle`, `hasBeard`, `hasGlasses`, `hasSunglasses`, `hasCap`, `collarStyle`), then write `OUT_JSON`.

- [ ] **Step 2: Upgrade `build_side_walk_rig` in `prep_assets.py` per character**

Add per-character side-profile feature descriptors to `CHARACTER_RIGS` (`hairStyle`: `'short_parted' | 'long_wavy' | 'cap' | 'bob_tie' | 'turtleneck_crop' | 'bearded_short' | 'bob_side' | 'curly_afro'`, `hasBeard`, `hasGlasses`, `collarStyle`: `'turtleneck' | 'choker' | 'crew' | 'jacket'`), and render:
- Distinct side-profile hair silhouette, beard/jawline, glasses/sunglasses temple + lens, or cap brim on `head`.
- Distinct collar/jacket/turtleneck silhouette on `torso`.
- Overlapping circular joint caps (`hip`, `knee`, `shoulder`, `elbow`) baked cleanly so limbs never separate or show V-gaps during rotation.
- Export `mouthAnchor` and `eyeAnchor` in `walkRig` for side-profile lip-sync and blinking.

- [ ] **Step 3: Add `build_back_view_rig(vb, cfg, name)` in `prep_assets.py`**

Generate a clean OTS foreground `'back'` view rig (`torso` + `head` back-of-head hair/cap/ear/collar silhouette) for each of the 8 characters so the foreground listener in an OTS shot matches the exact character's silhouette.

- [ ] **Step 4: Update `assetCatalog.ts` interfaces (`WalkRigData`, `BackRigData`, `CharacterAsset.backRig`)**

- [ ] **Step 5: Run `prep_assets.py` and verify output + TypeScript**

Run: `python "d:\ytAnimation video\apple-story-studio\scripts\prep_assets.py"`
Expected: Exits `0`, prints summary of 8 characters with `walkRig` + `backRig` updated in `generatedCatalog.json`.
Run: `cd "d:\ytAnimation video\apple-story-studio" && npx tsc --noEmit`
Expected: Exit code `0`.

- [ ] **Step 6: Commit**

```bash
git add apple-story-studio/scripts/prep_assets.py apple-story-studio/src/registry/
git commit -m "feat: upgrade per-character side walkRig and add OTS backRig"
```

---

### Task 3: Schema Extensions (`shotType`, `gesture`, `view`, `otsPair`, `directorNote`) & `CameraRig` Auto-Framing

**Files:**
- Modify: `apple-story-studio/src/schema/story.schema.ts:14-141`
- Modify: `apple-story-studio/src/engine/CameraRig.tsx:1-56`

**Interfaces:**
- Produces in `src/schema/story.schema.ts`:
  - `export const GestureSchema = z.enum(['none', 'explain', 'point', 'open_palm', 'wave', 'think']);`
  - `export const CharacterViewSchema = z.enum(['auto', 'front', 'side', 'back']);`
  - `export const ShotTypeSchema = z.enum(['wide', 'medium', 'closeup', 'ots', 'tracking']);`
  - `CharacterActorSchema` gains `gesture: GestureSchema.default('none')`, `view: CharacterViewSchema.default('auto')`.
  - `SceneSpecSchema` gains `shotType: ShotTypeSchema.default('wide')`, `otsAutoSwitch: z.boolean().default(true)`, `directorNote: z.string().optional()`.

- [ ] **Step 1: Add `GestureSchema`, `CharacterViewSchema`, `ShotTypeSchema`, and scene/actor fields to `story.schema.ts`**

Keep all new fields optional with `.default(...)` so existing story files remain 100% valid.

- [ ] **Step 2: Extend `CameraRig.tsx` to support `shotType` framing & target tracking**

Accept optional `shotType`, `focusTarget?: { x: number; y: number }`, and `isShort?: boolean` in `CameraRig`.
- `'wide'`: `zoom = 1.0` (respecting `camera.fromZoom`/`toZoom` when explicitly overridden).
- `'medium'`: `zoom ≈ 1.32` centered smoothly on `focusTarget`.
- `'closeup'`: `zoom ≈ 1.75` centered on `focusTarget`'s upper torso/head (`y - 210`).
- `'ots'`: `zoom ≈ 1.48` framing the active speaker in mid-ground while the foreground listener sits near the left/right lower third.
- `'tracking'`: pans `baseX` smoothly to keep `focusTarget.x` centered within `[400, 1520]` on the `1920` stage.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `cd "d:\ytAnimation video\apple-story-studio" && npx tsc --noEmit`
Expected: Exit code `0`.

- [ ] **Step 4: Commit**

```bash
git add apple-story-studio/src/schema/story.schema.ts apple-story-studio/src/engine/CameraRig.tsx
git commit -m "feat: add shotType, gesture, view schemas and CameraRig auto-framing"
```

---

### Task 4: `CharacterRig.tsx` Side-Profile Walk+Talk, Back-View OTS Rig & Hand Gestures

**Files:**
- Modify: `apple-story-studio/src/engine/CharacterRig.tsx:156-686`
- Modify: `apple-story-studio/src/engine/SceneRenderer.tsx:88-215`

**Interfaces:**
- Consumes: `WalkRigData`, `BackRigData` from `assetCatalog.ts`; `resolveInkPalette`, `CANONICAL_HUMAN_HEIGHT_PX` from `tokens.ts`; `view`, `gesture`, `shotType`, `otsAutoSwitch` from `story.schema.ts`.
- Produces:
  - `CharacterRig` props: `{ actor: CharacterActor; durationFrames: number; timeOfDay?: TimeOfDay; resolvedView?: 'front' | 'side' | 'back'; otsScaleMultiplier?: number }`
  - `resolveActiveSpeakerUid(scene: SceneSpec, frame: number): string | null` helper in `SceneRenderer.tsx`.

- [ ] **Step 1: Implement `resolveActiveSpeakerUid` and OTS role assignment in `SceneRenderer.tsx`**

When `scene.shotType === 'ots'` and `scene.otsAutoSwitch` is `true` with ≥ 2 characters:
- Find active `audioCue` at current `frame` (or most recent `speakerUid` during brief pauses between lines).
- Set the active speaker's `resolvedView = 'front'` (or `'side'` if walking), positioned in mid-ground (`otsScaleMultiplier = 1.0`).
- Set the listener's `resolvedView = 'back'`, positioned in foreground (`otsScaleMultiplier = 1.28`, `zIndex` above speaker).
- When `actor.action === 'walk' | 'run'`, always force `resolvedView = 'side'` (never front-facing X-legs!).

- [ ] **Step 2: Add side-profile lip-sync + talking arm gestures in `CharacterRig.tsx` `renderWalkRig()`**

- When `actor.speaking` is `true` in `walkRig`, render an animated side-profile mouth path at `walkRig.head.mouthAnchor` driven by `mouthOpenAmount` (same per-speaker `useAudioEnergy(actor.uid)`).
- When `actor.speaking` or `actor.gesture !== 'none'` during walking, blend the front arm (`upperArmFront` / `forearmFront`) between stride swing and gesture pose cleanly with zero disappearing limbs.

- [ ] **Step 3: Add `renderBackRig()` and expressive `gesture` presets in `CharacterRig.tsx`**

- Implement `renderBackRig()` using `asset.backRig` with subtle breathing/head-nod motion so the foreground listener feels alive.
- Implement `gesture` presets (`'explain'`, `'point'`, `'open_palm'`, `'wave'`, `'think'`) on `renderFrontArm` using continuous `Math.sin`/`Math.cos` curves and shoulder/elbow backing caps so hands never vanish or jitter.

- [ ] **Step 4: Enforce canonical human height default in `CharacterRig.tsx`**

Compute effective pixel height from `CANONICAL_HUMAN_HEIGHT_PX * actor.scale * (otsScaleMultiplier ?? 1)` (normalizing against `vh`) so all 8 characters share a consistent `300px` canonical height at `scale = 1`.

- [ ] **Step 5: Verify TypeScript compilation**

Run: `cd "d:\ytAnimation video\apple-story-studio" && npx tsc --noEmit`
Expected: Exit code `0`.

- [ ] **Step 6: Commit**

```bash
git add apple-story-studio/src/engine/CharacterRig.tsx apple-story-studio/src/engine/SceneRenderer.tsx
git commit -m "feat: add side walk-talk lip-sync, OTS back-view switching, and gesture presets"
```

---

### Task 5: Remove Ground Pop-Ins, Enforce Canonical Prop/Vehicle Scaling & Offscreen Entrances

**Files:**
- Modify: `apple-story-studio/src/engine/ArchitectureRig.tsx:47-120`
- Modify: `apple-story-studio/src/engine/NatureRig.tsx:8-60`
- Modify: `apple-story-studio/src/engine/VehicleRig.tsx:16-80`
- Modify: `apple-story-studio/src/stories/walkRunTalk10s.ts`
- Modify: `apple-story-studio/src/stories/templates.ts`

**Interfaces:**
- Consumes: `CANONICAL_HEIGHT_PX`, `getCanonicalScale` from `src/theme/tokens.ts`.

- [ ] **Step 1: Remove `pop` spring scale-from-zero in `ArchitectureRig.tsx` and `NatureRig.tsx`**

Replace `scale(${pop})` with `scale(1)` so buildings, streetlamps, desks, and trees are grounded in the world from frame `0` (never popping out of the ground).

- [ ] **Step 2: Normalize default prop & vehicle scales against `CANONICAL_HEIGHT_PX` and verify `VehicleRig` wheel-to-distance rotation**

- Ensure `VehicleRig` wheel rotation `wheelAngleDeg` strictly matches `(deltaX / (asset.wheelRadius * effectiveScale)) * (180 / Math.PI)` with proper sign for `left -> right` vs `right -> left` travel, and zero horizontal sliding when parked (`x === toX`).
- Update `walkRunTalk10s.ts` and `templates.ts` so:
  - Characters use canonical `scale: 1` (`300px` height), vehicles/buildings use canonical ratios, `popInDelayFrames: 0`.
  - Moving vehicles/characters enter from offscreen (`x = -260` or `2180`) instead of spawning mid-street, and 2-person dialogue scenes demonstrate `shotType: 'ots'` + `gesture` presets.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `cd "d:\ytAnimation video\apple-story-studio" && npx tsc --noEmit`
Expected: Exit code `0`.

- [ ] **Step 4: Commit**

```bash
git add apple-story-studio/src/engine/ArchitectureRig.tsx apple-story-studio/src/engine/NatureRig.tsx apple-story-studio/src/engine/VehicleRig.tsx apple-story-studio/src/stories/
git commit -m "feat: remove ground pop-ins, enforce canonical scaling and offscreen entrances"
```

---

### Task 6: Scene Director Playbook & Skill (`.md`) + `MUST_READ.md` Sync

**Files:**
- Create: `apple-story-studio/DIRECTOR_PLAYBOOK.md`
- Create: `C:\Users\Shree2\.gemini\config\skills\apple-story-animation-director\SKILL.md`
- Modify: `MUST_READ.md:33-69`

- [ ] **Step 1: Write `apple-story-studio/DIRECTOR_PLAYBOOK.md` and install canonical `apple-story-animation-director/SKILL.md`**

Document the mandatory pre-render Scene Director workflow whenever the user gives a story:
1. **Story-to-Scene Breakdown:** Split story into beats with `durationFrames` (`30fps`).
2. **Camera & Shot Selection Checklist:** Choose `shotType` (`wide` establishing, `medium` action, `closeup` emotion, `ots` 2-person dialogue A/B auto-switching, `tracking` walk/run) BEFORE placing actors.
3. **View & Locomotion Rules:** `walk`/`run` -> `'side'` (`walkRig` only); walk+talk -> `'side'` + lip-sync; stationary 2-person talk -> `'ots'` (`'front'` speaker + `'back'` foreground listener).
4. **Expression & Gesture Mapping:** Assign `emotion` + `gesture` (`explain`, `point`, `open_palm`, `wave`, `think`) per speaking beat.
5. **Canonical Scale & Entrances:** `human = 300px`, `car = 230px`, `scooter = 185px`, `cafe = 720px`, `apt = 900px`; zero ground pop-ins; moving vehicles/actors enter from offscreen with wheel rotation locked to distance.
6. **Monochrome Standard:** Keep grayscale/alpha palette (`MONOCHROME_MODE = true`) until user explicitly requests color.

- [ ] **Step 2: Update `MUST_READ.md` to reference `DIRECTOR_PLAYBOOK.md` and new schema fields**

- [ ] **Step 3: Commit**

```bash
git add apple-story-studio/DIRECTOR_PLAYBOOK.md MUST_READ.md
git commit -m "docs: add Scene Director Playbook and sync MUST_READ.md"
```

---

## Self-Review Summary

- **Spec coverage:** All 5 user requirements (1: side-profile walking w/ character features & zero X-legs/gaps, 2: side walk-talk + automatic A/B OTS dialogue, 3: grayscale/alpha monochrome with zero hue colors, 4: camera angle + hand gestures + Scene Director `.md` skill, 5: fixed `300px` canonical human height, proportional object sizes, zero ground pop-ins, offscreen entrances & synced wheel rotation) are mapped 1-to-1 to Tasks 1–6.
- **Type consistency:** `MONOCHROME_MODE`, `CANONICAL_HUMAN_HEIGHT_PX`, `CANONICAL_HEIGHT_PX`, `resolveInkPalette`, `WalkRigData`, `BackRigData`, `ShotTypeSchema`, `GestureSchema`, `CharacterViewSchema`, and `resolveActiveSpeakerUid` match across all tasks.
- **Review Focus coverage:** Walk+talk side lip-sync (Task 4), OTS pause/multi-actor fallback (Task 4), vehicle wheel rotation direction (Task 5), `Short9x16` stage scaling (Task 3 & 4), and `prep_assets.py` fallback when `SRC_ROOT` is missing (Task 2) are all explicitly addressed.
