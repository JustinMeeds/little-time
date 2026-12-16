#!/usr/bin/env python3
"""Regenerate the iOS app icon and chime from the same recipes the PWA uses.

- AppIcon: scripts/icon.svg redrawn at 1024 px, opaque (App Store rejects alpha).
- chime.wav: the PWA's Web Audio chime (src/audio/chime.ts) rendered offline,
  C5 + G5 a fifth apart, 25 ms attack, ~1.7 s exponential fade. The same file
  is the in-app chime and the notification sound, so they match.

Usage: python3 ios/scripts/make-assets.py   (needs Pillow for the icon)
"""
import math
import struct
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "LittleTime"


def icon() -> None:
    from PIL import Image, ImageDraw

    size, scale = 1024, 4
    s = size * scale / 512  # icon.svg is drawn on a 512 grid
    img = Image.new("RGB", (size * scale, size * scale), "#66765F")
    d = ImageDraw.Draw(img)
    c, r = 256 * s, 176 * s
    box = (c - r, c - r, c + r, c + r)
    ring = (245 * 0.28 + 0x66 * 0.72, 241 * 0.28 + 0x76 * 0.72, 232 * 0.28 + 0x5F * 0.72)
    d.ellipse(box, outline=tuple(int(v) for v in ring), width=int(10 * s))
    # The remaining three quarters, east round through south and west to north.
    d.pieslice(box, start=0, end=270, fill="#F5F1E8")
    img = img.resize((size, size), Image.LANCZOS)
    img.save(ROOT / "Assets.xcassets/AppIcon.appiconset/AppIcon.png")


def chime() -> None:
    rate, length = 44100, 2.2
    tones = [(523.25, 0.72, 0.0), (783.99, 0.28, 0.08)]
    peak, attack, decay = 0.12, 0.025, 1.7
    # Web Audio's quiet 0.12 peak is too soft for a phone speaker file; normalise.
    samples = []
    for i in range(int(rate * length)):
        t = i / rate
        v = 0.0
        for hz, gain, delay in tones:
            tt = t - delay
            if tt < 0:
                continue
            env = tt / attack if tt < attack else math.exp(-(tt - attack) * 5.5 / decay)
            v += gain * env * math.sin(2 * math.pi * hz * tt)
        samples.append(v * peak)
    top = max(abs(x) for x in samples) or 1
    with wave.open(str(ROOT / "Audio/chime.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(x / top * 0.7 * 32767)) for x in samples))


if __name__ == "__main__":
    icon()
    chime()
    print("wrote AppIcon.png and chime.wav")
