# Walking & Hand/Arm Animation Technique (2-Bone Parent-Child FK + Side-Profile Walk Rig)

This document explains the production 2D SVG character walking, running, and hand/arm animation architecture in `CharacterRig.tsx`, `prep_assets.py`, and `walkRunTalk10s.ts`.

---

## 1. Dual-Rig Architecture (Front-Facing vs Side-Profile Walk Rig)

- **`idle`, `talk`, `wave`, `sit`:** Uses the **front-facing** `complete_handdrawn_master_pack` SVG so facial expressions, eye blinking, and audio-reactive lip-sync read clearly.
- **`walk`, `run`:** Automatically switches to `asset.walkRig` — a **side-profile articulated SVG rig** compiled by `prep_assets.py` (`build_side_walk_rig`), where every limb (`torso`, `head`, `thighFront`, `shinFront`, `thighBack`, `shinBack`, `upperArmFront`, `forearmFront`, `upperArmBack`, `forearmBack`) is a self-contained closed `<path>` with opaque `#FFFFFF` / `#EFEFF4` backing. This eliminates sideways scissor kicks, `clipPath` razor cuts, and V-shaped knee/elbow gaps.

---

## 2. Smooth Trigonometric Kinematics (Zero Stutter)

Instead of piecewise `Easing.inOut` interpolation (which caused velocity to hit zero 8 times per cycle), locomotion uses continuous sine/cosine harmonics (`theta = cycleT * Math.PI * 2`):

- **Thighs:** `thighLeftDeg = -Math.cos(theta) * thighMax`, `thighRightDeg = -Math.cos(theta + Math.PI) * thighMax` (`22°` walk / `34°` run)
- **Knees / Shins:** `shinLeftDeg = Math.max(0, Math.sin(theta - 0.55)) * shinBendMax` (`36°` walk / `62°` run) — straight on heel contact, smooth bend during swing/passing.
- **2-Beat Vertical Bounce (`bobY`):** `-Math.abs(Math.sin(theta)) * upPx + ((1 - Math.cos(theta * 2)) * 0.5) * downPx * 0.35` — smooth lift on every step without inverted high-point drops.
- **Stride-to-Speed Lock (Zero Foot-Sliding):** When `distance > 2`, `cycleFrames` is derived from `distance` and rendered leg length (`stridePx = legLengthPx * (isRun ? 1.35 : 0.92)`) so feet cover the exact ground distance translated.

---

## 3. Hand & Arm Animation (`armLeft` + `armRight`)

- **Locomotion (`walk` / `run`):** Arms swing opposite to legs (`upperArmLeftDeg = Math.cos(theta) * armMax`, `upperArmRightDeg = Math.cos(theta + Math.PI) * armMax`) with continuous forearm follow-through lag (`forearmDeg = -14 - Math.max(0, Math.sin(theta - 0.35)) * (isRun ? 24 : 14)`).
- **Waving (`wave`):** Left arm raises (`128 + Math.sin(frame * 0.34) * 16`) with out-of-phase forearm wave (`18 + Math.cos(frame * 0.34) * 14`), while the right arm adds subtle counter-balance.
- **Talking (`talk`):** Both arms animate with seeded conversational gestures.
- **Multi-Character Coverage (`prep_assets.py`):** `armLeft`, `armRight`, `shoulderLeft`, `shoulderRight`, `elbowLeft`, and `elbowRight` are extracted across characters `01, 02, 04, 05, 06, 07, 08`.

---

## 4. Torso vs Head Separation & Depth Shading

- **Head Counter-Rotation (`headCounterDeg`):** Applied strictly to the `head` group around `neckPivot` / `neckY` — never rotating the torso from the neck.
- **Torso Lean (`tiltDeg`):** Applied gently at `waistPivot` / root container.
- **Depth Separation:** Front limbs use `#FFFFFF` (day) / `#242428` (night); rear limbs use `#EFEFF4` (day) / `#19191C` (night).
