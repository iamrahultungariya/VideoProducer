"""
Generates a clean deterministic 10-second stereo WAV audio track
(warm ambient pad + syllable-modulated speech-like vocal cadence)
for testing Remotion Audio + visualizeAudio lip-sync offline.
"""

import math
import struct
import wave
from pathlib import Path

OUT_WAV = Path(__file__).resolve().parent.parent / "public" / "audio" / "demo-story-audio.wav"
SAMPLE_RATE = 44100
DURATION_SEC = 10.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)


def clamp16(v: float) -> int:
    return max(-32767, min(32767, int(v * 32767)))


def main():
    OUT_WAV.parent.mkdir(parents=True, exist_ok=True)
    # Warm major7 chords switching at 3.3s and 6.6s
    chords = [
        [261.63, 329.63, 392.00, 493.88],  # Cmaj7 (Morning)
        [220.00, 261.63, 329.63, 392.00],  # Am7 (Rain)
        [174.61, 220.00, 261.63, 329.63],  # Fmaj7 (Resolution)
    ]

    frames = bytearray()
    for i in range(NUM_SAMPLES):
        t = i / SAMPLE_RATE
        chord_idx = min(2, int(t / 3.33))
        freqs = chords[chord_idx]

        # Soft ambient pad envelope
        pad_env = min(1.0, t / 0.4) * min(1.0, (DURATION_SEC - t) / 0.5)
        pad = sum(math.sin(2 * math.pi * f * t) for f in freqs) * 0.045 * pad_env

        # Rhythmic vocal-like syllable bursts (active during speaking moments:
        # 0.6s-3.0s, 3.8s-6.2s, 7.0s-9.4s) so visualizeAudio has realistic pauses & peaks
        in_speech = (0.6 <= t <= 3.0) or (3.8 <= t <= 6.2) or (7.0 <= t <= 9.4)
        syllable_gate = max(0.0, math.sin(2 * math.pi * 3.4 * t)) ** 1.5 if in_speech else 0.0
        # Warm formant-like tone (fundamental + 2nd/3rd harmonic)
        f0 = 165.0 + 22.0 * math.sin(2 * math.pi * 0.9 * t)
        voice = (
            (
                math.sin(2 * math.pi * f0 * t) * 0.55
                + math.sin(2 * math.pi * (f0 * 2.0) * t) * 0.25
                + math.sin(2 * math.pi * (f0 * 3.0) * t) * 0.12
            )
            * 0.16
            * syllable_gate
        )

        # Gentle rain texture during middle scene (3.3s - 6.6s)
        rain = 0.0
        if 3.2 <= t <= 6.7:
            rain_env = min(1.0, (t - 3.2) / 0.3) * min(1.0, (6.7 - t) / 0.3)
            # Deterministic pseudo-noise via fast sine sum
            noise = math.sin(i * 12.9898) * 0.5 + math.sin(i * 78.233) * 0.5
            rain = noise * 0.025 * rain_env

        left = clamp16(pad + voice + rain)
        right = clamp16(pad * 0.95 + voice + rain * 0.9)
        frames.extend(struct.pack("<hh", left, right))

    with wave.open(str(OUT_WAV), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(frames))

    print(f"Generated demo WAV: {OUT_WAV} ({OUT_WAV.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
