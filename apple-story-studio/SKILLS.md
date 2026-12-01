# Apple Story Animation Director Skill

See canonical installed skill at:
`C:\Users\Rahul\.gemini\config\skills\apple-story-animation-director\SKILL.md`

Key enforced standards in this repository:
1. Non-ghosting scene transitions (`slide`/`wipe`/hard cut, never line-art cross-fade).
2. 100% opaque vector backing across all solid props & characters (`verify_point` build checks).
3. Real-world scale ratios (`1m ≈ 170px`, human `~300px`, 2-story cafe `~720px`, 3-story apt `~900px`, car `~230px`, scooter `~185px`).
4. Crisp 4K vector parity (zero CSS `blur()` on background SVGs).
5. Vehicle/rider integrity + circular wheel-only axle rotation (no rotating fenders/covers).
6. 2-bone Parent-Child FK (`thigh -> shin`, `upper-arm -> forearm`) with 4-beat Contact/Down/Passing rhythm, phase lag, and `#FFFFFF`/`#EFEFF4` limb depth shading.
7. Audio-first per-speaker TTS/VO (`visualizeAudio` per speaker) instead of silent speech bubbles.
8. Grounded street/sidewalk/horizon lighting with clean window/lamp light geometry.
