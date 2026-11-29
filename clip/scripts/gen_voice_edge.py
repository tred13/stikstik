"""Narration with edge-tts (free, no API key) -> public/audio/voice.wav + public/audio/words.json.
Word timings come from the service's own word-boundary events; if they are missing or the service is unreachable,
timings are estimated (and voice.wav is silent) so the render still works."""
import asyncio, json, math, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from dsp import SR, read_wav, write_wav  # noqa: E402

AUDIO = os.path.join(ROOT, "public", "audio")
LEAD, GAP, TAIL = 0.10, 0.22, 0.9
SILENCE_DB = -50.0


def weights(tokens):
    return [max(2, len(re.sub(r"[^A-Za-z0-9]", "", t))) + 1.5 for t in tokens]


def spread(tokens, t0, t1):
    """distribute tokens over [t0, t1] proportionally to their length"""
    w, tot, t, out = weights(tokens), sum(weights(tokens)), t0, []
    for k, tok in enumerate(tokens):
        d = (t1 - t0) * w[k] / tot
        out.append((tok, t, t + d))
        t += d
    return out


async def edge_line(text, voice, rate, mp3):
    import edge_tts
    try:
        com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    except TypeError:
        com = edge_tts.Communicate(text, voice, rate=rate)
    wb = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                wb.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
    return wb


def mp3_to_mono(mp3, wav):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), wav], check=True)
    x, sr = read_wav(wav)
    assert sr == SR
    return x[0]


def trim(x):
    """cut leading/trailing silence; return (audio, seconds removed at the start)"""
    pk = float(np.max(np.abs(x))) or 1.0
    idx = np.where(np.abs(x) > pk * 10 ** (SILENCE_DB / 20))[0]
    if idx.size == 0:
        return x, 0.0
    a, b = max(0, idx[0] - int(0.01 * SR)), min(len(x), idx[-1] + int(0.03 * SR))
    return x[a:b], a / SR


def build(script, synth_line):
    """synth_line(line_dict) -> (mono samples at SR, [(word, s, e)] relative to the raw clip)"""
    t, clips, lines, words = LEAD, [], {}, []
    for ln in script["lines"]:
        toks = ln["text"].split()
        raw, wb = synth_line(ln)
        x, cut = trim(raw)
        dur = len(x) / SR
        if len(wb) == len(toks):
            tm = [(tok, max(0.0, s - cut), max(0.0, e - cut)) for tok, (_, s, e) in zip(toks, wb)]
        else:  # boundary events missing or tokenised differently: spread proportionally
            tm = spread(toks, 0.0, dur)
        for tok, s, e in tm:
            words.append({"w": tok, "s": round(t + s, 3), "e": round(t + min(e, dur), 3), "startMs": round((t + s) * 1000),
                          "endMs": round((t + min(e, dur)) * 1000), "line": ln["id"]})
        lines[ln["id"]] = {"s": round(t, 3), "e": round(t + dur, 3)}
        clips.append((t, x))
        t += dur + GAP
    total_dur = t - GAP
    buf = np.zeros(int(math.ceil((total_dur + 0.3) * SR)))
    for t0, x in clips:
        a = int(t0 * SR)
        buf[a:a + len(x)] += x
    total = math.ceil((total_dur + TAIL) * 30)
    ids = [l["id"] for l in script["lines"]]
    for i, k in enumerate(ids):
        lines[k]["f0"] = 0 if i == 0 else round(lines[k]["s"] * 30)
        lines[k]["f1"] = total if i == len(ids) - 1 else round(lines[ids[i + 1]]["s"] * 30)
    meta = {"voice": script.get("voice", "?"), "model": "edge-tts", "durationSec": round(total_dur, 3), "totalFrames": total,
            "lines": lines, "words": words}
    return buf, meta


def main():
    script = json.load(open(os.path.join(ROOT, "public", "script.json"), encoding="utf-8"))
    os.makedirs(AUDIO, exist_ok=True)
    tmp = os.path.join(AUDIO, "_lines")
    os.makedirs(tmp, exist_ok=True)

    def synth(ln):
        mp3, wav = os.path.join(tmp, ln["id"] + ".mp3"), os.path.join(tmp, ln["id"] + ".wav")
        wb = asyncio.run(edge_line(ln["text"], script["voice"], script.get("rate", "+0%"), mp3))
        return mp3_to_mono(mp3, wav), wb

    try:
        buf, meta = build(script, synth)
        write_wav(os.path.join(AUDIO, "voice.wav"), np.stack([buf, buf]), bits=24)
        json.dump(meta, open(os.path.join(AUDIO, "words.json"), "w", encoding="utf-8"), indent=1)
        print(f"voice.wav + words.json written: {meta['durationSec']:.1f}s speech, {meta['totalFrames']} frames ({meta['totalFrames']/30:.1f}s)")
    except Exception as e:  # service down / blocked: keep the render working with estimated timings and no voice
        print(f"!! TTS failed ({type(e).__name__}: {e}). Falling back to estimated timings, NO narration audio.")
        subprocess.run([sys.executable, os.path.join(HERE, "estimate_words.py")], check=True)
        voice = os.path.join(AUDIO, "voice.wav")
        if os.path.exists(voice):
            os.remove(voice)


if __name__ == "__main__":
    main()
