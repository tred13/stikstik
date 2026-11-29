"""Offline word timings from public/script.json (3.7 words/sec). Used for local previews and as the fallback when TTS is unavailable.
Real narration (gen_voice_edge.py) overwrites public/audio/words.json with the service's own word timings."""
import json, math, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WPS, LEAD, GAP, TAIL = 3.7, 0.10, 0.22, 0.9

def weights(tokens):
    return [max(2, len(re.sub(r"[^A-Za-z0-9]", "", t))) + 1.5 for t in tokens]

def main():
    script = json.load(open(os.path.join(ROOT, "public", "script.json"), encoding="utf-8"))
    t, lines, words = LEAD, {}, []
    for ln in script["lines"]:
        toks = ln["text"].split()
        pause = [0.20 if re.search(r"[.?!]$", k) else 0.08 if k.endswith(",") else 0.0 for k in toks]
        speak = len(toks) / WPS
        w = weights(toks)
        s0 = t
        for k, tok in enumerate(toks):
            d = speak * w[k] / sum(w)
            words.append({"w": tok, "s": round(t, 3), "e": round(t + d, 3), "startMs": round(t * 1000), "endMs": round((t + d) * 1000), "line": ln["id"]})
            t += d + pause[k]
        lines[ln["id"]] = {"s": round(s0, 3), "e": round(t, 3)}
        t += GAP
    dur = t - GAP
    total = math.ceil((dur + TAIL) * 30)
    ids = [l["id"] for l in script["lines"]]
    for i, k in enumerate(ids):
        lines[k]["f0"] = 0 if i == 0 else round(lines[k]["s"] * 30)
        lines[k]["f1"] = total if i == len(ids) - 1 else round(lines[ids[i + 1]]["s"] * 30)
    out = {"voice": "estimate", "model": "estimate", "durationSec": round(dur, 3), "totalFrames": total, "lines": lines, "words": words}
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, "public", "audio", "words.json"), "w", encoding="utf-8"), indent=1)
    print(f"estimated: {len(words)} words, {dur:.1f}s speech, {total} frames ({total/30:.1f}s)")

if __name__ == "__main__":
    main()
