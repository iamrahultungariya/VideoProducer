"""
Inspect silence gaps in the 4 uploaded character audio files, split them into
clean per-dialogue WAV clips in `public/audio/story_5min/`, and print exact
durations in seconds and frames (30 fps).
"""

import json
import math
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

SR = 44100
FPS = 30
ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "public" / "audio" / "story_5min"
UPLOAD_DIR = Path(
    r"C:\Users\Shree2\.gemini\antigravity\brain\e27ba98a-791e-48f0-8ee1-ca2572a45e62\.user_uploaded"
)

FILES = {
    "sharma": UPLOAD_DIR / "uploaded_media_0_1796191964643.wav",
    "kabir": UPLOAD_DIR / "uploaded_media_1_1796191964643.wav",
    "meera": UPLOAD_DIR / "uploaded_media_2_1796191964643.wav",
    "rohan": UPLOAD_DIR / "uploaded_media_3_1796191964643.wav",
}

EXPECTED_NAMES = {
    "sharma": ["sharma_s4_uncle"],
    "kabir": ["kabir_s3_taunt"],
    "meera": ["meera_s1_call", "meera_s5_roast", "meera_s6_twist"],
    "rohan": [
        "rohan_s1_lie",
        "rohan_s2_sprint",
        "rohan_s3_timing",
        "rohan_s3_dinner",
        "rohan_s4_escape",
        "rohan_s5_sorry",
        "rohan_s6_wait",
    ],
}


def resample_mono(data: np.ndarray, orig_sr: int) -> np.ndarray:
    if data.ndim > 1:
        data = np.mean(data, axis=1)
    if orig_sr == SR:
        return data.astype(np.float32)
    g = math.gcd(orig_sr, SR)
    return signal.resample_poly(data, SR // g, orig_sr // g).astype(np.float32)


def find_speech_segments(
    audio: np.ndarray,
    expected_count: int,
    min_silence_ms: int = 380,
    thresh_db: float = -36.0,
) -> list[tuple[int, int]]:
    win = int(0.02 * SR)
    hop = int(0.01 * SR)
    rms = np.array(
        [
            np.sqrt(np.mean(audio[i : i + win] ** 2) + 1e-12)
            for i in range(0, max(1, len(audio) - win), hop)
        ]
    )
    peak = np.max(rms) + 1e-12
    thresh = peak * (10 ** (thresh_db / 20.0))
    active = rms > thresh

    # Find contiguous active regions
    raw_segs: list[tuple[int, int]] = []
    in_seg = False
    start = 0
    for i, a in enumerate(active):
        if a and not in_seg:
            start = i * hop
            in_seg = True
        elif not a and in_seg:
            raw_segs.append((start, i * hop + win))
            in_seg = False
    if in_seg:
        raw_segs.append((start, len(audio)))

    # Merge segments separated by less than min_silence_ms
    def merge_with_gap(segs: list[tuple[int, int]], gap_ms: int) -> list[tuple[int, int]]:
        if not segs:
            return []
        merged = [segs[0]]
        gap_samples = int(gap_ms * SR / 1000)
        for s, e in segs[1:]:
            if s - merged[-1][1] < gap_samples:
                merged[-1] = (merged[-1][0], e)
            else:
                merged.append((s, e))
        return merged

    # Auto-tune gap_ms so we hit expected_count cleanly
    for gap_ms in [min_silence_ms, 550, 700, 850, 1000, 300, 220]:
        merged = merge_with_gap(raw_segs, gap_ms)
        # Filter tiny blips < 0.35s
        merged = [(s, e) for s, e in merged if (e - s) > int(0.35 * SR)]
        if len(merged) == expected_count:
            return merged

    # Fallback: return closest merge
    return merge_with_gap(raw_segs, min_silence_ms)


def normalize_and_pad(seg: np.ndarray, pad_ms: int = 60) -> np.ndarray:
    peak = float(np.max(np.abs(seg))) + 1e-9
    seg = seg * (0.88 / peak)
    pad = np.zeros(int(pad_ms * SR / 1000), dtype=np.float32)
    fade = min(int(0.012 * SR), len(seg) // 4)
    if fade > 0:
        seg[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        seg[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return np.concatenate([pad, seg, pad]).astype(np.float32)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, dict] = {}

    for key, path in FILES.items():
        data, orig_sr = sf.read(str(path), dtype="float32")
        audio = resample_mono(data, orig_sr)
        expected = EXPECTED_NAMES[key]
        segs = find_speech_segments(audio, len(expected))
        if key == "rohan" and len(segs) == 8:
            # Merge "Coffee ke liye." (seg 3) + "Par ab lag raha hai..." (seg 4)
            segs = segs[:3] + [(segs[3][0], segs[4][1])] + segs[5:]
        print(f"\n[{key.upper()}] total={len(audio)/SR:.2f}s | expected={len(expected)} | found={len(segs)}")

        if len(segs) != len(expected):
            for idx, (s, e) in enumerate(segs):
                print(f"   raw seg {idx}: {s/SR:.2f}s -> {e/SR:.2f}s ({(e-s)/SR:.2f}s)")
            raise RuntimeError(f"Segment count mismatch for {key}: expected {len(expected)}, got {len(segs)}")

        for name, (s, e) in zip(expected, segs):
            clip = normalize_and_pad(audio[s:e])
            out_wav = OUT_DIR / f"{name}.wav"
            sf.write(str(out_wav), clip, SR, subtype="PCM_16")
            dur = len(clip) / SR
            frames = math.ceil(dur * FPS)
            print(f"  -> {name}.wav: {s/SR:.2f}s-{e/SR:.2f}s | dur={dur:.2f}s ({frames} frames)")
            manifest[name] = {
                "src": f"audio/story_5min/{name}.wav",
                "durationSec": round(dur, 3),
                "frames": frames,
            }

    manifest_path = OUT_DIR / "timing_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nSaved timing manifest -> {manifest_path}")


if __name__ == "__main__":
    main()
