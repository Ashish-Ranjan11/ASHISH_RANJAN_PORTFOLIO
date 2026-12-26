"""Render score.js to public/audio/{bed,top}.mp3. Needs playwright, numpy and ffmpeg."""
import base64, subprocess
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
RATE, BAR = 44100, 4 * 60 / 83
START, LEN = 4 * BAR + 0.05, 16 * BAR
EDGE = 0.5  # seconds of music kept either side of the loop, so an encoder's padding never lands on the join

with sync_playwright() as p:
    page = p.chromium.launch().new_page()
    page.goto("about:blank")
    page.add_script_tag(path=str(ROOT / "node_modules/tone/build/Tone.js"))
    page.add_script_tag(path=str(HERE / "score.js"))
    parts = {}
    for name in ("bed", "top"):
        raw = np.frombuffer(base64.b64decode(page.evaluate("n => render(n)", name)), np.float32).reshape(-1, 2)
        a, n, e = round(START * RATE), round(LEN * RATE), round(EDGE * RATE)
        loop = raw[a : a + n].copy()
        # the last few milliseconds lean into what comes just before the start, so the join is silent
        f = round(0.06 * RATE)
        k = np.linspace(0, 1, f)[:, None]
        loop[-f:] = loop[-f:] * np.cos(k * np.pi / 2) ** 2 + raw[a - f : a] * np.sin(k * np.pi / 2) ** 2
        parts[name] = np.concatenate([loop[-e:], loop, loop[:e]])

# one gain for both, leaving headroom so nothing clips when they play together
gain = 0.7 / np.abs(parts["bed"] + parts["top"]).max()
(ROOT / "public/audio").mkdir(exist_ok=True)
for name, x in parts.items():
    print(name, "peak %.2f" % np.abs(x * gain).max(), "rms %.3f" % np.sqrt(np.mean((x * gain) ** 2)))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "112k" if name == "bed" else "80k", str(ROOT / f"public/audio/{name}.mp3")], input=(x * gain).astype(np.float32).tobytes(), check=True)
