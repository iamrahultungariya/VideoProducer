"""
Generate 3 distinct Hindi voice variants per character and 3 SFX variants per
sound-producing object/creature/vehicle for "Bas 5 Minute Mein Pahuncha".

Uses:
  - edge-tts (hi-IN-MadhurNeural, hi-IN-SwaraNeural) for natural Hindi speech
  - numpy + scipy.signal + soundfile for DSP EQ, warmth/presence shaping,
    telephone/outdoor filtering, normalization, and procedural SFX synthesis.

All generated clips are strictly <= 10.0 seconds and saved as 44.1 kHz WAV
files in `public/audio/variants/`, alongside `src/studio/audioCatalog.json`.
"""

import asyncio
import json
import math
import tempfile
from pathlib import Path
from typing import Callable

import edge_tts
import numpy as np
import soundfile as sf
from scipy import signal

ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "public" / "audio" / "variants"
CATALOG_PATH = ROOT_DIR / "src" / "studio" / "audioCatalog.json"

SR = 44100
MAX_DURATION_SEC = 9.8


# ---------------------------------------------------------------------------
# DSP Helpers (scipy.signal + numpy)
# ---------------------------------------------------------------------------

def resample_to_sr(audio: np.ndarray, orig_sr: int, target_sr: int = SR) -> np.ndarray:
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1)
    if orig_sr == target_sr:
        return audio.astype(np.float32)
    gcd = math.gcd(orig_sr, target_sr)
    up = target_sr // gcd
    down = orig_sr // gcd
    return signal.resample_poly(audio, up, down).astype(np.float32)


def peaking_eq(audio: np.ndarray, freq: float, gain_db: float, q: float = 1.2) -> np.ndarray:
    if abs(gain_db) < 0.1:
        return audio
    w0 = 2 * math.pi * freq / SR
    alpha = math.sin(w0) / (2 * q)
    A = 10 ** (gain_db / 40.0)
    b0 = 1 + alpha * A
    b1 = -2 * math.cos(w0)
    b2 = 1 - alpha * A
    a0 = 1 + alpha / A
    a1 = -2 * math.cos(w0)
    a2 = 1 - alpha / A
    b = np.array([b0 / a0, b1 / a0, b2 / a0], dtype=np.float64)
    a = np.array([1.0, a1 / a0, a2 / a0], dtype=np.float64)
    return signal.lfilter(b, a, audio).astype(np.float32)


def bandpass_filter(audio: np.ndarray, low_hz: float, high_hz: float, order: int = 3) -> np.ndarray:
    sos = signal.butter(order, [low_hz, high_hz], btype="bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, audio).astype(np.float32)


def lowpass_filter(audio: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, cutoff_hz, btype="lowpass", fs=SR, output="sos")
    return signal.sosfilt(sos, audio).astype(np.float32)


def highpass_filter(audio: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, cutoff_hz, btype="highpass", fs=SR, output="sos")
    return signal.sosfilt(sos, audio).astype(np.float32)


def add_subtle_room(audio: np.ndarray, wet: float = 0.08, delay_ms: float = 28.0) -> np.ndarray:
    d1 = int(SR * delay_ms / 1000.0)
    d2 = int(SR * (delay_ms * 1.67) / 1000.0)
    out = audio.copy()
    if len(audio) > d1:
        out[d1:] += audio[:-d1] * wet
    if len(audio) > d2:
        out[d2:] += audio[:-d2] * (wet * 0.6)
    return out


def finalize_audio(audio: np.ndarray, target_peak: float = 0.88) -> np.ndarray:
    max_samples = int(MAX_DURATION_SEC * SR)
    if len(audio) > max_samples:
        audio = audio[:max_samples]
    # Trim trailing silence gently (keep 120ms tail)
    peak = float(np.max(np.abs(audio))) if len(audio) > 0 else 0.0
    if peak > 1e-6:
        audio = audio * (target_peak / peak)
    # 15ms fade in / 40ms fade out
    fade_in = min(int(0.015 * SR), len(audio) // 4)
    fade_out = min(int(0.040 * SR), len(audio) // 4)
    if fade_in > 0:
        audio[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)
    if fade_out > 0:
        audio[-fade_out:] *= np.linspace(1.0, 0.0, fade_out, dtype=np.float32)
    return np.clip(audio, -0.98, 0.98).astype(np.float32)


# ---------------------------------------------------------------------------
# Voice Specifications (4 Characters x 3 Hindi Variants = 12 Voices)
# ---------------------------------------------------------------------------

VOICE_SPECS = [
    {
        "id": "rohan",
        "name": "Rohan",
        "assetId": "character_01_turtleneck_man",
        "category": "character",
        "role": "Lead — The Eternal '5-Minute' Friend",
        "scenes": "Scenes 1–6",
        "sampleText": "अरे बस सिग्नल पे हूँ यार, पाँच मिनट में पहुँचा! ट्रैफिक बहुत है आज।",
        "variants": [
            {
                "id": "rohan_v1",
                "label": "Variant 1 — Natural Casual",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "+2Hz",
                "rate": "+5%",
                "pitchInfo": "Medium (+2 Hz)",
                "toneInfo": "Warm, conversational, relatable",
                "expressionInfo": "Confident white-lie & friendly smile",
                "dsp": lambda x: add_subtle_room(peaking_eq(highpass_filter(x, 85), 240, 2.5), wet=0.05),
            },
            {
                "id": "rohan_v2",
                "label": "Variant 2 — Hurried & Breathless",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "+7Hz",
                "rate": "+16%",
                "pitchInfo": "Medium-High (+7 Hz)",
                "toneInfo": "Fast, urgent, slightly panicked",
                "expressionInfo": "Sprinting out the door, out of breath",
                "dsp": lambda x: peaking_eq(peaking_eq(highpass_filter(x, 110), 2800, 3.0), 180, -1.5),
            },
            {
                "id": "rohan_v3",
                "label": "Variant 3 — Deep Deadpan",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "-8Hz",
                "rate": "-2%",
                "pitchInfo": "Low-Medium (-8 Hz)",
                "toneInfo": "Calm, dry, deadpan comic",
                "expressionInfo": "Tired sigh at red light, straight-faced",
                "dsp": lambda x: add_subtle_room(peaking_eq(highpass_filter(x, 70), 180, 4.0), wet=0.06),
            },
        ],
    },
    {
        "id": "meera",
        "name": "Meera",
        "assetId": "character_02_long_wavy_woman",
        "category": "character",
        "role": "Best Friend — The Timekeeper",
        "scenes": "Scenes 1, 5, 6",
        "sampleText": "रोहन, दस बजकर पंद्रह मिनट हो गए। कहाँ है तू? मुझे पता था तू लेट आएगा।",
        "variants": [
            {
                "id": "meera_v1",
                "label": "Variant 1 — Sharp & Knowing",
                "voice": "hi-IN-SwaraNeural",
                "pitch": "+0Hz",
                "rate": "+4%",
                "pitchInfo": "Natural Mid (0 Hz)",
                "toneInfo": "Crisp, deadpan, unbothered",
                "expressionInfo": "Raised eyebrow, reading newspaper at cafe",
                "dsp": lambda x: peaking_eq(highpass_filter(x, 120), 3200, 2.2),
            },
            {
                "id": "meera_v2",
                "label": "Variant 2 — Playful Teasing",
                "voice": "hi-IN-SwaraNeural",
                "pitch": "+9Hz",
                "rate": "+9%",
                "pitchInfo": "Bright (+9 Hz)",
                "toneInfo": "Light, witty, smiling sarcasm",
                "expressionInfo": "Amused smirk & laughing at 10:25 twist",
                "dsp": lambda x: add_subtle_room(peaking_eq(highpass_filter(x, 130), 4200, 3.0), wet=0.05),
            },
            {
                "id": "meera_v3",
                "label": "Variant 3 — Phone-Call Warm",
                "voice": "hi-IN-SwaraNeural",
                "pitch": "-5Hz",
                "rate": "-3%",
                "pitchInfo": "Warm Low-Mid (-5 Hz)",
                "toneInfo": "Calm, grounded, slight phone filter",
                "expressionInfo": "Checking watch on morning phone call",
                "dsp": lambda x: peaking_eq(bandpass_filter(x, 280, 4600, order=2), 1400, 2.5),
            },
        ],
    },
    {
        "id": "kabir",
        "name": "Kabir",
        "assetId": "character_03_cap_glasses",
        "category": "character",
        "role": "Neighborhood Scooter Guy",
        "scenes": "Scene 3",
        "sampleText": "भाई, ऑफिस के लिए लेट है या डेट के लिए? चल निकल जल्दी!",
        "variants": [
            {
                "id": "kabir_v1",
                "label": "Variant 1 — Cheeky Street-Smart",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "+14Hz",
                "rate": "+12%",
                "pitchInfo": "High (+14 Hz)",
                "toneInfo": "Energetic, teasing, youthful",
                "expressionInfo": "Cheeky grin while riding past on scooter",
                "dsp": lambda x: peaking_eq(highpass_filter(x, 140), 2600, 3.5),
            },
            {
                "id": "kabir_v2",
                "label": "Variant 2 — Fast Drive-By Taunt",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "+18Hz",
                "rate": "+20%",
                "pitchInfo": "Very High (+18 Hz)",
                "toneInfo": "Snappy, outdoor open-air",
                "expressionInfo": "Quick shout over scooter engine",
                "dsp": lambda x: add_subtle_room(peaking_eq(highpass_filter(x, 180), 3000, 4.0), wet=0.09, delay_ms=42),
            },
            {
                "id": "kabir_v3",
                "label": "Variant 3 — Chill Sarcastic",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "+8Hz",
                "rate": "+2%",
                "pitchInfo": "Medium-High (+8 Hz)",
                "toneInfo": "Relaxed, unhurried, dry taunt",
                "expressionInfo": "Cool sunglasses nod at red light",
                "dsp": lambda x: peaking_eq(highpass_filter(x, 110), 1900, 2.2),
            },
        ],
    },
    {
        "id": "sharma_uncle",
        "name": "Sharma Uncle",
        "assetId": "character_06_bearded_glasses_man",
        "category": "character",
        "role": "Morning-Walk Neighbor",
        "scenes": "Scene 4",
        "sampleText": "अरे रोहन बेटा! आजकल दिखते ही नहीं। जॉब कैसी चल रही है, और शादी का क्या सोचा?",
        "variants": [
            {
                "id": "sharma_v1",
                "label": "Variant 1 — Warm Elderly Booming",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "-22Hz",
                "rate": "-8%",
                "pitchInfo": "Deep (-22 Hz)",
                "toneInfo": "Fatherly, warm, resonant",
                "expressionInfo": "Big welcoming smile & enthusiastic wave",
                "dsp": lambda x: lowpass_filter(peaking_eq(highpass_filter(x, 65), 160, 4.5), 5800),
            },
            {
                "id": "sharma_v2",
                "label": "Variant 2 — Extra Cheerful Morning",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "-15Hz",
                "rate": "-2%",
                "pitchInfo": "Low-Mid (-15 Hz)",
                "toneInfo": "Upbeat, loud, park-ambient",
                "expressionInfo": "Excited to chat while walking puppy",
                "dsp": lambda x: add_subtle_room(peaking_eq(highpass_filter(x, 75), 220, 3.0), wet=0.08, delay_ms=35),
            },
            {
                "id": "sharma_v3",
                "label": "Variant 3 — Slow Nosy Grandpa",
                "voice": "hi-IN-MadhurNeural",
                "pitch": "-28Hz",
                "rate": "-14%",
                "pitchInfo": "Very Deep (-28 Hz)",
                "toneInfo": "Slow, lingering, curious",
                "expressionInfo": "Asking 'shaadi ka kya socha' with raised brow",
                "dsp": lambda x: lowpass_filter(peaking_eq(highpass_filter(x, 60), 140, 5.5), 4800),
            },
        ],
    },
]


# ---------------------------------------------------------------------------
# Procedural SFX Synthesizers (7 Things/Creatures/Vehicles x 3 Variants = 21)
# ---------------------------------------------------------------------------

def env_ad(n: int, attack_s: float, decay_s: float) -> np.ndarray:
    a = max(1, int(attack_s * SR))
    t = np.arange(n, dtype=np.float32) / SR
    env = np.exp(-t / max(decay_s, 1e-4))
    if a < n:
        env[:a] *= np.linspace(0.0, 1.0, a, dtype=np.float32)
    return env


def add_at(buf: np.ndarray, clip: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    idx = int(start_s * SR)
    end = min(len(buf), idx + len(clip))
    if end > idx and idx >= 0:
        buf[idx:end] += clip[: end - idx] * gain


def sfx_phone_ring(variant: int) -> np.ndarray:
    dur = 3.2
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    if variant == 1:
        # Classic Digital Marimba Ping (2 rings + pickup click)
        notes = [880.0, 1174.66, 1318.51, 1567.98]
        for rep in (0.15, 1.35):
            for i, f in enumerate(notes):
                n = int(0.24 * SR)
                t = np.arange(n, dtype=np.float32) / SR
                tone = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env_ad(n, 0.005, 0.09)
                add_at(buf, tone, rep + i * 0.11, 0.45)
        # Pickup click
        n_c = int(0.04 * SR)
        tc = np.arange(n_c, dtype=np.float32) / SR
        click = np.sin(2 * np.pi * 1800 * tc) * env_ad(n_c, 0.001, 0.008)
        add_at(buf, click, 2.75, 0.7)
    elif variant == 2:
        # Soft Modern Chime + Subtle Buzz
        for rep in (0.15, 1.45):
            n = int(0.65 * SR)
            t = np.arange(n, dtype=np.float32) / SR
            chime = (np.sin(2 * np.pi * 659.25 * t) * 0.6 + np.sin(2 * np.pi * 987.77 * t) * 0.4) * env_ad(n, 0.01, 0.25)
            buzz = np.sin(2 * np.pi * 135 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t)) * env_ad(n, 0.02, 0.28) * 0.22
            add_at(buf, chime + buzz, rep, 0.55)
    else:
        # Crisp Dual-Tone Ring + Click
        for rep in (0.15, 1.25):
            n = int(0.55 * SR)
            t = np.arange(n, dtype=np.float32) / SR
            ring = (np.sin(2 * np.pi * 1046.5 * t) + np.sin(2 * np.pi * 1396.9 * t)) * (
                0.5 + 0.5 * np.sin(2 * np.pi * 22 * t)
            ) * env_ad(n, 0.01, 0.35)
            add_at(buf, ring, rep, 0.4)
        n_c = int(0.03 * SR)
        tc = np.arange(n_c, dtype=np.float32) / SR
        add_at(buf, np.sin(2 * np.pi * 2200 * tc) * env_ad(n_c, 0.001, 0.006), 2.55, 0.7)
    return finalize_audio(buf, 0.80)


def sfx_cat(variant: int) -> np.ndarray:
    dur = 2.2
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    buf = np.zeros(n, dtype=np.float32)
    if variant == 1:
        # Short judging "Meow?" (rising-falling pitch contour)
        m_n = int(0.58 * SR)
        tm = np.arange(m_n, dtype=np.float32) / SR
        f0 = 420.0 + 180.0 * np.sin(np.pi * tm / 0.58) - 60.0 * (tm / 0.58)
        phase = 2 * np.pi * np.cumsum(f0) / SR
        raw = 0.6 * np.sin(phase) + 0.28 * np.sin(2 * phase) + 0.12 * np.sin(3 * phase)
        meow = peaking_eq(raw.astype(np.float32), 1150, 5.0) * env_ad(m_n, 0.06, 0.26)
        add_at(buf, meow, 0.35, 0.8)
    elif variant == 2:
        # Soft annoyed Purr-Mrrp
        p_n = int(1.3 * SR)
        tp = np.arange(p_n, dtype=np.float32) / SR
        purr = np.sin(2 * np.pi * 28 * tp) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.6 * tp))
        purr = lowpass_filter((purr + 0.25 * np.sin(2 * np.pi * 84 * tp)).astype(np.float32), 260) * env_ad(p_n, 0.15, 0.7)
        add_at(buf, purr, 0.25, 0.8)
        m_n = int(0.32 * SR)
        tm = np.arange(m_n, dtype=np.float32) / SR
        f0 = 360.0 + 140.0 * (tm / 0.32)
        phase = 2 * np.pi * np.cumsum(f0) / SR
        add_at(buf, np.sin(phase).astype(np.float32) * env_ad(m_n, 0.04, 0.14), 1.45, 0.55)
    else:
        # High sassy chirp-meow
        m_n = int(0.42 * SR)
        tm = np.arange(m_n, dtype=np.float32) / SR
        f0 = 560.0 + 240.0 * np.sin(np.pi * tm / 0.42)
        phase = 2 * np.pi * np.cumsum(f0) / SR
        raw = 0.65 * np.sin(phase) + 0.3 * np.sin(2 * phase)
        add_at(buf, raw.astype(np.float32) * env_ad(m_n, 0.03, 0.18), 0.4, 0.8)
    return finalize_audio(buf, 0.78)


def sfx_door_footsteps(variant: int) -> np.ndarray:
    dur = 4.0
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    rng = np.random.default_rng(42 + variant)

    # Door slam at 0.2s
    d_n = int(0.28 * SR)
    td = np.arange(d_n, dtype=np.float32) / SR
    thud_freq = 110.0 if variant != 2 else 82.0
    noise = rng.normal(0, 1, d_n).astype(np.float32)
    door = lowpass_filter(noise, 650 if variant != 3 else 1100) * env_ad(d_n, 0.004, 0.06)
    door += np.sin(2 * np.pi * thud_freq * td) * env_ad(d_n, 0.003, 0.08) * 0.9
    add_at(buf, door, 0.2, 0.9)

    # Footsteps cadence
    step_gap = 0.22 if variant == 1 else (0.30 if variant == 2 else 0.19)
    t_step = 0.65
    while t_step < 3.6:
        s_n = int(0.09 * SR)
        sn = rng.normal(0, 1, s_n).astype(np.float32)
        step = bandpass_filter(sn, 220, 1800) * env_ad(s_n, 0.003, 0.025)
        add_at(buf, step, t_step, 0.55)
        t_step += step_gap
    return finalize_audio(buf, 0.85)


def sfx_birds(variant: int) -> np.ndarray:
    dur = 3.5
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    rng = np.random.default_rng(100 + variant)

    # Wing flutter bursts
    for wf_t in (0.25, 0.55, 0.9):
        w_n = int(0.45 * SR)
        tw = np.arange(w_n, dtype=np.float32) / SR
        noise = rng.normal(0, 1, w_n).astype(np.float32)
        flutter = bandpass_filter(noise, 350, 2200) * (0.5 + 0.5 * np.sin(2 * np.pi * (14 + variant * 3) * tw))
        add_at(buf, flutter * env_ad(w_n, 0.05, 0.22), wf_t, 0.32)

    # Bird chirps
    base_f = 2600.0 if variant == 1 else (3100.0 if variant == 2 else 2200.0)
    num_chirps = 7 if variant != 2 else 11
    for i in range(num_chirps):
        c_t = 0.2 + i * (2.8 / num_chirps) + float(rng.uniform(-0.04, 0.04))
        c_n = int(0.11 * SR)
        tc = np.arange(c_n, dtype=np.float32) / SR
        f0 = base_f + rng.uniform(-300, 500) + 900.0 * np.sin(np.pi * tc / 0.11)
        chirp = np.sin(2 * np.pi * np.cumsum(f0) / SR).astype(np.float32) * env_ad(c_n, 0.01, 0.045)
        add_at(buf, chirp, max(0.05, c_t), 0.45)
    return finalize_audio(buf, 0.82)


def sfx_traffic(variant: int) -> np.ndarray:
    dur = 5.0
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    rng = np.random.default_rng(200 + variant)

    # 1. City Bus Whoosh (0.2s - 2.4s)
    b_n = int(2.2 * SR)
    tb = np.arange(b_n, dtype=np.float32) / SR
    b_noise = lowpass_filter(rng.normal(0, 1, b_n).astype(np.float32), 420 if variant == 2 else 620)
    b_rumble = np.sin(2 * np.pi * (68 if variant == 2 else 82) * tb) * 0.35
    b_env = np.sin(np.pi * tb / 2.2) ** 1.4
    add_at(buf, (b_noise * 0.65 + b_rumble) * b_env, 0.2, 0.65)

    # 2. Single Taxi Horn Beep (2.0s)
    h_n = int(0.28 * SR)
    th = np.arange(h_n, dtype=np.float32) / SR
    hf = 415.0 if variant == 1 else (370.0 if variant == 2 else 466.0)
    horn = (0.55 * np.sin(2 * np.pi * hf * th) + 0.35 * np.sin(2 * np.pi * hf * 1.25 * th)) * env_ad(h_n, 0.015, 0.18)
    add_at(buf, horn, 2.0, 0.55)

    # 3. Scooter Hum + Puddle Splash (2.8s - 4.7s)
    s_n = int(1.8 * SR)
    ts = np.arange(s_n, dtype=np.float32) / SR
    sfreq = 125.0 + 35.0 * np.sin(np.pi * ts / 1.8)
    scooter = (np.sin(2 * np.pi * np.cumsum(sfreq) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(sfreq) / SR)).astype(
        np.float32
    )
    scooter = bandpass_filter(scooter, 110, 950) * np.sin(np.pi * ts / 1.8)
    add_at(buf, scooter, 2.8, 0.5)

    # Puddle splash at 3.5s
    p_n = int(0.45 * SR)
    splash = bandpass_filter(rng.normal(0, 1, p_n).astype(np.float32), 700, 4800) * env_ad(p_n, 0.01, 0.14)
    add_at(buf, splash, 3.5, 0.6)

    return finalize_audio(buf, 0.84)


def sfx_puppy_park(variant: int) -> np.ndarray:
    dur = 3.5
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    rng = np.random.default_rng(300 + variant)

    # Gentle park fountain water trickle
    w_n = int(3.2 * SR)
    water = bandpass_filter(rng.normal(0, 1, w_n).astype(np.float32), 900, 4500) * 0.12 * env_ad(w_n, 0.3, 2.8)
    add_at(buf, water, 0.1, 0.8)

    # Cute puppy barks
    bark_times = [0.6, 0.95] if variant in (1, 2) else [0.8]
    base_f = 580.0 if variant == 1 else (480.0 if variant == 2 else 410.0)
    for bt in bark_times:
        k_n = int(0.18 * SR)
        tk = np.arange(k_n, dtype=np.float32) / SR
        f0 = base_f + 220.0 * np.sin(np.pi * tk / 0.18) - 120.0 * (tk / 0.18)
        phase = 2 * np.pi * np.cumsum(f0) / SR
        bark = (0.6 * np.sin(phase) + 0.3 * np.sin(2 * phase)) * env_ad(k_n, 0.012, 0.07)
        add_at(buf, bark.astype(np.float32), bt, 0.78)
    return finalize_audio(buf, 0.82)


def sfx_cafe_outro(variant: int) -> np.ndarray:
    dur = 4.8
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    rng = np.random.default_rng(400 + variant)

    # Warm lo-fi chord pad
    chords = {
        1: [261.63, 329.63, 392.00, 493.88],  # Cmaj7
        2: [220.00, 277.18, 329.63, 415.30],  # Amaj7
        3: [174.61, 220.00, 261.63, 329.63],  # Fmaj7
    }[variant]
    c_n = int(4.4 * SR)
    tc = np.arange(c_n, dtype=np.float32) / SR
    pad = sum(np.sin(2 * np.pi * f * tc) for f in chords) * 0.18 * env_ad(c_n, 0.25, 3.2)
    add_at(buf, pad.astype(np.float32), 0.1, 0.8)

    # Ceramic coffee cup slide + soft clink at 1.4s
    s_n = int(0.38 * SR)
    slide = bandpass_filter(rng.normal(0, 1, s_n).astype(np.float32), 600, 2400) * env_ad(s_n, 0.04, 0.16)
    add_at(buf, slide, 1.3, 0.35)
    cl_n = int(0.16 * SR)
    tcl = np.arange(cl_n, dtype=np.float32) / SR
    clink = (np.sin(2 * np.pi * 2450 * tcl) + 0.5 * np.sin(2 * np.pi * 3820 * tcl)) * env_ad(cl_n, 0.002, 0.04)
    add_at(buf, clink, 1.72, 0.45)

    # Bicycle bell outro ping at 3.1s
    b_n = int(0.75 * SR)
    tb = np.arange(b_n, dtype=np.float32) / SR
    bell = (np.sin(2 * np.pi * 1980 * tb) + 0.4 * np.sin(2 * np.pi * 3960 * tb)) * env_ad(b_n, 0.003, 0.26)
    add_at(buf, bell, 3.1, 0.45)
    add_at(buf, bell, 3.28, 0.35)

    return finalize_audio(buf, 0.80)


SFX_SPECS: list[dict] = [
    {
        "id": "sfx_phone_ring",
        "name": "Phone Ring & Pickup",
        "assetId": "hand_prop_smartphone",
        "category": "sfx",
        "role": "Scene 1 — Meera's Morning Call",
        "scenes": "Scene 1",
        "sampleText": "Smartphone ringtone + pickup click",
        "fn": sfx_phone_ring,
        "variants": [
            {"id": "phone_v1", "label": "Variant 1 — Classic Marimba Ping", "pitchInfo": "Bright (880–1568 Hz)", "toneInfo": "Clean, crisp mobile chime", "expressionInfo": "Urgent morning wake-up call"},
            {"id": "phone_v2", "label": "Variant 2 — Soft Chime + Vibrate", "pitchInfo": "Mid-Bright (659 Hz)", "toneInfo": "Gentle chime with table buzz", "expressionInfo": "Subtle bedroom ambience"},
            {"id": "phone_v3", "label": "Variant 3 — Dual-Tone Ring + Click", "pitchInfo": "Crisp High (1046 Hz)", "toneInfo": "Snappy, classic ring + click", "expressionInfo": "Quick pickup beat"},
        ],
    },
    {
        "id": "sfx_cat",
        "name": "Judging Cat",
        "assetId": "creature_02_sitting_cat",
        "category": "sfx",
        "role": "Scene 1 — Bedroom Lie Detector",
        "scenes": "Scene 1",
        "sampleText": "Tail-wag stare + subtle cat reaction",
        "fn": sfx_cat,
        "variants": [
            {"id": "cat_v1", "label": "Variant 1 — Judging 'Meow?'", "pitchInfo": "Mid-High (420→600 Hz)", "toneInfo": "Questioning, deadpan", "expressionInfo": "Staring at Rohan's 400th lie"},
            {"id": "cat_v2", "label": "Variant 2 — Soft Purr-Mrrp", "pitchInfo": "Low Purr (28 Hz) + Chirp", "toneInfo": "Unimpressed, cozy", "expressionInfo": "Slow tail wag on bedroom floor"},
            {"id": "cat_v3", "label": "Variant 3 — Sassy High Chirp", "pitchInfo": "High (560→800 Hz)", "toneInfo": "Sharp, witty reaction", "expressionInfo": "Quick side-eye beat"},
        ],
    },
    {
        "id": "sfx_door_footsteps",
        "name": "Door Slam & Sprint",
        "assetId": "house_02_two_story_home",
        "category": "sfx",
        "role": "Scene 2 — Olympic Sprint Exit",
        "scenes": "Scene 2",
        "sampleText": "Door slam + rapid running footsteps",
        "fn": sfx_door_footsteps,
        "variants": [
            {"id": "door_v1", "label": "Variant 1 — Crisp Slam + Fast Sprint", "pitchInfo": "Punchy Mid-Low (110 Hz)", "toneInfo": "Energetic, comedic rush", "expressionInfo": "Bursting out of the house"},
            {"id": "door_v2", "label": "Variant 2 — Heavy Thud + Brisk Jog", "pitchInfo": "Deep (82 Hz)", "toneInfo": "Solid wood thud, steady pace", "expressionInfo": "Slightly heavier backpack run"},
            {"id": "door_v3", "label": "Variant 3 — Light Latch + Rapid Steps", "pitchInfo": "Snappy High-Mid", "toneInfo": "Quick latch + fast cadence", "expressionInfo": "Light-footed morning dash"},
        ],
    },
    {
        "id": "sfx_birds",
        "name": "Flying Birds",
        "assetId": "creature_01_flying_birds",
        "category": "sfx",
        "role": "Scene 2 — Startled Tree Flock",
        "scenes": "Scene 2",
        "sampleText": "Wing flutter + morning bird chirps",
        "fn": sfx_birds,
        "variants": [
            {"id": "birds_v1", "label": "Variant 1 — Morning Sparrows + Flutter", "pitchInfo": "Bright (2.6–3.5 kHz)", "toneInfo": "Airy, natural outdoor", "expressionInfo": "Birds scattering as Rohan runs"},
            {"id": "birds_v2", "label": "Variant 2 — Startled Flock Scatter", "pitchInfo": "High (3.1–4.0 kHz)", "toneInfo": "Fast, busy flock chirps", "expressionInfo": "Sudden burst from tree"},
            {"id": "birds_v3", "label": "Variant 3 — Soft Park Songbirds", "pitchInfo": "Warm High (2.2 kHz)", "toneInfo": "Gentle, melodic morning", "expressionInfo": "Subtle background life"},
        ],
    },
    {
        "id": "sfx_traffic",
        "name": "Bus, Taxi & Scooter",
        "assetId": "vehicle_03_scooter",
        "category": "sfx",
        "role": "Scene 3 — Red Light Crosswalk",
        "scenes": "Scene 3",
        "sampleText": "City bus whoosh + taxi beep + scooter puddle splash",
        "fn": sfx_traffic,
        "variants": [
            {"id": "traffic_v1", "label": "Variant 1 — Balanced City Crosswalk", "pitchInfo": "Full-Range (82–4800 Hz)", "toneInfo": "Clear bus, crisp horn, splash", "expressionInfo": "Busy morning signal"},
            {"id": "traffic_v2", "label": "Variant 2 — Deep Diesel Bus + Soft Horn", "pitchInfo": "Low-Heavy (68 Hz)", "toneInfo": "Heavier bus rumble, mellow horn", "expressionInfo": "Comedic stuck-at-signal mood"},
            {"id": "traffic_v3", "label": "Variant 3 — Light Traffic + Zippy Scooter", "pitchInfo": "Mid-Bright (466 Hz horn)", "toneInfo": "Quick, light street pass-by", "expressionInfo": "Fast Kabir scooter entrance"},
        ],
    },
    {
        "id": "sfx_puppy_park",
        "name": "Puppy & Park Fountain",
        "assetId": "nature_02_pet_dog",
        "category": "sfx",
        "role": "Scene 4 — Sharma Uncle's Dog",
        "scenes": "Scene 4",
        "sampleText": "Cute puppy bark + park fountain trickle",
        "fn": sfx_puppy_park,
        "variants": [
            {"id": "puppy_v1", "label": "Variant 1 — Cute High Yip-Yip + Fountain", "pitchInfo": "Cute High (580 Hz)", "toneInfo": "Playful, friendly", "expressionInfo": "Puppy trotting after Rohan"},
            {"id": "puppy_v2", "label": "Variant 2 — Double Bark + Park Ambience", "pitchInfo": "Mid-High (480 Hz)", "toneInfo": "Warm, cheerful", "expressionInfo": "Happy morning walk energy"},
            {"id": "puppy_v3", "label": "Variant 3 — Tiny Single Woof", "pitchInfo": "Soft Mid (410 Hz)", "toneInfo": "Gentle, non-intrusive", "expressionInfo": "Quick cute beat behind Uncle"},
        ],
    },
    {
        "id": "sfx_cafe_outro",
        "name": "Cafe Cup Slide & Bicycle Bell",
        "assetId": "hand_prop_coffee_cup",
        "category": "sfx",
        "role": "Scenes 5–6 — Cozy Cafe & 10:25 Outro",
        "scenes": "Scenes 5, 6",
        "sampleText": "Lo-fi chord + coffee cup slide + bicycle bell",
        "fn": sfx_cafe_outro,
        "variants": [
            {"id": "cafe_v1", "label": "Variant 1 — Warm Cmaj7 + Cup + Bell", "pitchInfo": "Warm Major7", "toneInfo": "Cozy, heartwarming, upbeat", "expressionInfo": "Friendly laugh & 10:25 reveal"},
            {"id": "cafe_v2", "label": "Variant 2 — Cozy Amaj7 + Ceramic Clink", "pitchInfo": "Mellow Major7", "toneInfo": "Soft acoustic cafe vibe", "expressionInfo": "Relaxed morning hangout"},
            {"id": "cafe_v3", "label": "Variant 3 — Gentle Fmaj7 + Outro Sparkle", "pitchInfo": "Soft Warm Fmaj7", "toneInfo": "Nostalgic, calm fade-out", "expressionInfo": "Ending bicycle roll-past"},
        ],
    },
]


async def generate_voice_clip(voice: str, text: str, pitch: str, rate: str, dsp_fn: Callable[[np.ndarray], np.ndarray], out_wav: Path) -> float:
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        comm = edge_tts.Communicate(text=text, voice=voice, pitch=pitch, rate=rate)
        await comm.save(str(tmp_path))
        data, orig_sr = sf.read(str(tmp_path), dtype="float32")
    finally:
        if tmp_path.exists():
            tmp_path.unlink()

    mono = resample_to_sr(data, orig_sr, SR)
    processed = finalize_audio(dsp_fn(mono), target_peak=0.88)
    sf.write(str(out_wav), processed, SR, subtype="PCM_16")
    return round(len(processed) / SR, 2)


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    catalog_items = []

    print("Generating Hindi character voices (edge-tts + scipy DSP)...")
    for char_spec in VOICE_SPECS:
        variants_out = []
        for v in char_spec["variants"]:
            filename = f"{v['id']}.wav"
            out_wav = OUT_DIR / filename
            dur = await generate_voice_clip(
                voice=v["voice"],
                text=char_spec["sampleText"],
                pitch=v["pitch"],
                rate=v["rate"],
                dsp_fn=v["dsp"],
                out_wav=out_wav,
            )
            print(f"  [VOICE] {filename} -> {dur:.2f}s ({v['label']})")
            variants_out.append({
                "id": v["id"],
                "label": v["label"],
                "audioUrl": f"/audio/variants/{filename}",
                "durationSec": dur,
                "pitchInfo": v["pitchInfo"],
                "toneInfo": v["toneInfo"],
                "expressionInfo": v["expressionInfo"],
            })
        catalog_items.append({
            "id": char_spec["id"],
            "name": char_spec["name"],
            "assetId": char_spec["assetId"],
            "category": char_spec["category"],
            "role": char_spec["role"],
            "scenes": char_spec["scenes"],
            "sampleText": char_spec["sampleText"],
            "variants": variants_out,
        })

    print("\nSynthesizing SFX variants (numpy + scipy.signal)...")
    for sfx_spec in SFX_SPECS:
        variants_out = []
        for idx, v in enumerate(sfx_spec["variants"], start=1):
            filename = f"{v['id']}.wav"
            out_wav = OUT_DIR / filename
            audio = sfx_spec["fn"](idx)
            sf.write(str(out_wav), audio, SR, subtype="PCM_16")
            dur = round(len(audio) / SR, 2)
            print(f"  [SFX]   {filename} -> {dur:.2f}s ({v['label']})")
            variants_out.append({
                "id": v["id"],
                "label": v["label"],
                "audioUrl": f"/audio/variants/{filename}",
                "durationSec": dur,
                "pitchInfo": v["pitchInfo"],
                "toneInfo": v["toneInfo"],
                "expressionInfo": v["expressionInfo"],
            })
        catalog_items.append({
            "id": sfx_spec["id"],
            "name": sfx_spec["name"],
            "assetId": sfx_spec["assetId"],
            "category": sfx_spec["category"],
            "role": sfx_spec["role"],
            "scenes": sfx_spec["scenes"],
            "sampleText": sfx_spec["sampleText"],
            "variants": variants_out,
        })

    CATALOG_PATH.write_text(json.dumps(catalog_items, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDone! Wrote {len(catalog_items)} items (33 WAV files) and catalog -> {CATALOG_PATH}")


if __name__ == "__main__":
    asyncio.run(main())
