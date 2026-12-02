# Apple Story Studio — Scene Director Playbook

Mandatory pre-render planning workflow whenever turning a user story into scenes in `src/stories/*.ts`.

---

## Step 1: Story-to-Scene Beat Breakdown
Before writing any JSX or scene JSON, break the story into numbered scenes (`30 fps`):
- **Scene Goal:** What narrative beat happens here?
- **Duration (`durationFrames`):** Match audio cue duration + `12–18` frames breathing room.
- **Time & Weather:** `day | sunset | night` and `clear | breeze | rain`.

---

## Step 2: Camera & Shot Selection (`shotType`)
Decide where the camera sits **before** placing actors or props:
1. **`wide`** — Establishing shot (street, cafe exterior, house, arriving vehicle). Shows environment & scale.
2. **`tracking`** — Side-scrolling follow shot for `walk` or `run` locomotion (`x -> toX`).
3. **`ots`** — Over-the-Shoulder 2-character dialogue (`otsAutoSwitch: true`). When Speaker A talks (`audioCues.speakerUid`), camera frames Speaker A (`view: 'front'`) over Listener B's shoulder (`view: 'back'`, foreground `1.28x` scale), then flips automatically when Speaker B replies.
4. **`medium`** — Waist-up framing for single-character explanation or reaction.
5. **`closeup`** — Head-and-shoulders framing for strong emotion (`surprised`, `crying`, `happy_laugh`, `thinking`).

> **Rule:** Never cross-fade (`fade`) between two busy line-art scenes. Use `cut` or `slide`.

---

## Step 3: Character View, Expressions & Hand Gestures
- **Walking / Running (`action: 'walk' | 'run'`):**
  - **ALWAYS** side-profile (`view: 'side'` / `walkRig`). Never animate front-facing legs in a walk cycle.
  - **Walk + Talk:** Set `action: 'walk'`, `speaking: true`, and `gesture: 'explain'` — `CharacterRig` animates side-profile mouth lip-sync and blends the front arm into conversational motion while walking.
- **2-Person Stationary Dialogue:**
  - Use `shotType: 'ots'` + `otsAutoSwitch: true` + `audioCues` with `speakerUid` per line.
- **Hand Gestures (`gesture`):**
  - `explain` — conversational two-hand emphasis while speaking
  - `point` — directing attention to a prop, vehicle, or person
  - `open_palm` — welcoming, offering, or questioning
  - `wave` — greeting/farewell
  - `think` — hand raised in thought (`emotion: 'thinking'`)
  - `none` — natural stride swing or relaxed idle

---

## Step 4: Canonical Scale & Realistic Entrances
- **Fixed Human Height (`1920x1080`):** `CANONICAL_HUMAN_HEIGHT_PX = 300` (`scale: 1` -> `300px`, `1m ≈ 170px`).
- **Proportional Object Ratios (`CANONICAL_HEIGHT_PX`):**
  - Human: `300px` (`scale: 1`)
  - Car: `230px` (`scale: 1`)
  - Bicycle: `195px` (`scale: 1`)
  - Scooter: `185px` (`scale: 1`)
  - Pet Dog: `110px`
  - 2-Story Cafe: `~720px`
  - 3-Story Apartment: `~900px`
- **Zero Ground Pop-Ins:** Static buildings, trees, lamps, and benches must exist from frame `0` (no spring scale-from-zero).
- **Offscreen Entrances & Wheel Lock:**
  - Moving characters (`walk`/`run`) and moving vehicles enter from offscreen (`x: -140` / `-280` or `x: 2060` / `2200`) unless continuing from a prior shot.
  - Vehicles only move (`x !== toX`) when driven; parked vehicles keep `x === toX`. Wheel rotation is locked to `deltaX / (wheelRadius * scale)`.

---

## Step 5: Monochrome Standard (`MONOCHROME_MODE`)
- While `MONOCHROME_MODE = true` in `src/theme/tokens.ts`, render strictly in grayscale/alpha (`#FFFFFF`, `#F5F5F7`, `#EFEFF4`, `#6E6E73`, `#1D1D1F`, `#242428`, `#19191C`). Do **not** add hue colors (yellow, blue, red, green, pink) until explicitly requested.

---

## Step 6: Pre-Render Checklist
1. Every scene has `directorNote`, `shotType`, `groundY`, and canonical `scale`.
2. Every speaking character has an `audioCue` with `speakerUid`, `emotion`, and `gesture`.
3. Run `python scripts/prep_assets.py` (if rigs/SVGs changed) and `npx tsc --noEmit`.
