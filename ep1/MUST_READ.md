# VideoProducer — MUST READ Guide

Complete architecture map, file-by-file purpose, and mandatory scene rules for **Apple Story Studio** (`Remotion` 2D SVG animation engine) and **Walking & Hand Animation** reference.

---

## 1. Repository Map (Kaunsi File Mein Kya Hai & Kyu Use Karni Hai)

### Root Folders
- **`apple-story-studio/`** — Main Remotion + Vite Studio video production app.
- **`walking-and-hand-animation/`** — Focused, standalone reference folder containing ONLY the walking & hand/arm animation code, asset prep script, example story, and technique `.md` doc.

### Inside `apple-story-studio/`

| File / Folder | Kya Hai Ismein | Kab & Kyu Use Karna Hai |
|---|---|---|
| `scripts/prep_assets.py` | Python SVG asset compiler (`complete_handdrawn_master_pack` -> `generatedCatalog.json`, `generatedIds.ts`, `src/assets/processed/*`). Extracts `armLeft`/`armRight`, builds opaque `#FFFFFF` backing (`verify_point`), and generates side-profile `walkRig` for all 8 characters. | Jab bhi naya SVG add karo, character pivots/arms update karo, ya `walkRig` modify karo — **hamesha `python scripts/prep_assets.py` run karo**. |
| `scripts/generate_demo_audio.py` & `generate_dialogue_audio.ps1` | TTS / dialogue audio generation scripts (`public/audio/*.wav`). | Jab naye scenes ke liye per-speaker voiceover/dialogue tracks banane hon. |
| `src/schema/story.schema.ts` | TypeScript schema for `StoryProject`, `SceneSpec`, `CharacterActor`, `VehicleActor`, `PropActor`, `EmotionState`, `TimeOfDay`. | Naye actions, emotions, weather types, ya scene properties add karne ke liye. |
| `src/registry/assetCatalog.ts` | Typed interface (`CharacterAsset`, `WalkRigData`, `VehicleAsset`, `SimpleSvgAsset`) wrapping `generatedCatalog.json`. | Jab `prep_assets.py` ke JSON output mein naye fields add hon. |
| `src/engine/CharacterRig.tsx` | **Core character animator:** Dual-rig renderer (side-profile `walkRig` for `walk`/`run`, front-facing SVG for `idle`/`talk`/`wave`/`sit`), continuous trig 2-bone FK, stride-to-speed lock, head/torso separation, auto-blink, and audio-reactive lip-sync. | Character locomotion, arm/hand gestures, ya expression timing tune karne ke liye. |
| `src/engine/expressionPaths.ts` | Procedural facial expression SVG paths (eyes, brows, blush, tears, anger, mouth shapes). | Naye emotions ya mouth/eye shapes add karne ke liye. |
| `src/engine/VehicleRig.tsx` | Car, bicycle, and scooter renderer with circular wheel-only axle rotation. | Vehicle movement, wheel rotation, ya headlights/idle vibration ke liye. |
| `src/engine/ArchitectureRig.tsx` & `NatureRig.tsx` | Buildings, houses, trees (wind sway), clouds, sun, and active pet dog rig. | Background props, wind sway, lit windows, aur pet animations ke liye. |
| `src/engine/StageCanvas.tsx` & `SceneRenderer.tsx` | Grounded world backdrop (sky gradient, horizon, sidewalk/street, weather, camera rig, and actor layering). | Scene composition, ground `groundY`, weather (`breeze`/`rain`), aur camera pan/zoom ke liye. |
| `src/engine/AudioEnergyContext.tsx` & `AppleCaptions.tsx` | Per-speaker `visualizeAudio` energy provider and Apple-style subtitles. | Lip-sync ko exact speaker audio se bind karne aur captions dikhane ke liye. |
| `src/compositions/StoryComposition.tsx` & `src/Root.tsx` | Remotion root & scene transition sequencer (zero-ghosting cuts/slides). | Video resolution, FPS (`30`), aur total duration register karne ke liye. |
| `src/stories/*.ts` (`walkRunTalk10s.ts`, `demoStory.ts`, `templates.ts`) | Declarative story/scene JSON-like definitions. | Nayi story ya 10s/30s video script likhne ke liye. |
| `src/studio/*` | Visual browser-based Studio UI (`StudioApp.tsx`, `TimelineBar.tsx`, `InspectorPanel.tsx`, `AssetDrawer.tsx`, `SvgVaultSection.tsx`). | Interactive preview aur timeline editing ke liye. |

---

## 2. Mandatory Instructions: Particular Scene Ke Hisaab Se Rules

### A. Walk / Run Scenes (`action: 'walk' | 'run'`)
1. **Side-Profile `walkRig` Mandatory:** Front-facing characters par kabhi Z-rotation walk mat chalao (penguin kick lagta hai). `CharacterRig.tsx` automatically `asset.walkRig` use karta hai jab `action === 'walk' || action === 'run'`.
2. **Continuous Trig Math Only:** Kabhi piecewise `Easing.inOut` (`eval4Beat`) use mat karo — har beat par stutter aata hai. Sirf continuous `sin`/`cos` harmonics (`theta = cycleT * Math.PI * 2`) use karo.
3. **Zero Foot-Sliding:** `x` aur `toX` set karo; `CharacterRig.tsx` automatically `distance` aur leg length se `cycleFrames` lock karta hai.
4. **Torso vs Head:** `headCounterDeg` sirf `head` (`neckPivot`) par lagao, torso par nahi.
5. **Real-World Scale (`1920x1080`):** Human height `~290–330px` (`scale ≈ 0.27` on `1150px` SVGs). `groundY` sabhi actors & props ke liye consistent rakho (e.g., `840`).

### B. Talking / Dialogue Scenes (`action: 'talk'`)
1. **Front-Facing Rig + Audio-First Lip-Sync:** `talk` action front-facing SVG use karta hai taaki expressions, blink, aur mouth shapes clear dikhein.
2. **Per-Speaker Audio:** Silent speech bubbles avoid karo; har speaker ke liye `<Sequence from={startFrame}><Audio src={...} /></Sequence>` aur `speaking: true` + matching `uid` use karo taaki sirf bolne wala character lip-sync kare.
3. **Hand Gestures:** `prep_assets.py` se extracted `armLeft` & `armRight` subtle conversational motion dete hain.

### C. Wave / Idle / Sit Scenes (`action: 'wave' | 'idle' | 'sit'`)
1. **Breathing & Micro-Motion:** `idle`/`sit` mein subtle breathing (`scaleY` / `scaleX`) aur auto-blink chalta hai; `wave` mein left arm raise + forearm counter-phase wave chalta hai.
2. **No Floating Characters:** `SoftShadowEllipse` hamesha `posY` par grounded rehna chahiye.

### D. Day / Night, Weather & Lighting Scenes
1. **Day vs Night Palette:**
   - Day: Ink `#1D1D1F`, Front `#FFFFFF`, Rear `#EFEFF4`.
   - Night: Ink `#F2F2F7`, Front `#242428`, Rear `#19191C`.
2. **Crisp 4K Vector Parity:** Background SVGs par kabhi CSS `filter: blur(...)` mat lagao — depth ke liye muted ink (`#6E6E73`) aur scale use karo.
3. **Contextual FX:** Falling leaves sirf `weather: 'breeze'` aur trees ke paas spawn karo; rain sirf `weather: 'rain'` mein.

### E. Vehicle Scenes
1. **No Ghost Drivers:** Vehicle sirf tab translate (`x -> toX`) kare jab driver/rider visible ho; warna parked (`x === toX`) rakho.
2. **Wheel-Only Rotation:** Sirf wheel spokes/tires axle ke around rotate hon; fenders/chassis locked rahein.

### F. Transitions, Director Playbook & Export
1. **Director Playbook First:** Har nayi story ke liye pehle `apple-story-studio/DIRECTOR_PLAYBOOK.md` follow karo (`shotType`, `otsAutoSwitch`, `gesture`, `directorNote`, canonical `scale: 1`, offscreen entrances, zero ground pop-ins, aur `MONOCHROME_MODE`).
2. **Zero-Ghosting Transitions:** Do busy line-art scenes ko kabhi `fade()` cross-dissolve mat karo — crisp `cut`, `slide`, ya `wipe` use karo.
3. **Mandatory Verification Commands (Before Any Push/Render):**
   ```powershell
   python apple-story-studio/scripts/prep_assets.py
   cd apple-story-studio
   npx tsc --noEmit
   ```
