"""The same numbers from separate Python code. python3 materials/mpp_reference.py > python.json

Written with fractions and a word-by-word timeline, not as a copy of the page's formulas: each word gets a start and an end time,
and a clip keeps the words whose whole time lies inside it.
"""
import json
import pathlib
import re
from fractions import Fraction as F

T = json.loads((pathlib.Path(__file__).parent / "mpp-texts.json").read_text())


def words(text):
    text = text.replace("\u2018", "'").replace("\u2019", "'")
    return re.findall(r"[^\W_]+(?:(?:['-](?=[^\W_])|(?<=[0-9])[.,](?=[0-9]))[^\W_]+)*", text)


def sentences(text):
    out, at = [], 0
    for line in text.split("\n"):
        for s in re.split(r"(?:(?<=[.!?])|(?<=[.!?][\"')\u201d\u2019]))\s+", line):
            n = len(words(s))
            if n:
                out.append({"text": s.strip(), "n": n, "a": at, "b": at + n})
                at += n
    return out


def statements(sents, marks):
    out, run = [], []
    for i, s in enumerate(sents):
        if i in marks:
            run += list(range(s["a"], s["b"]))
        elif run:
            out.append(run)
            run = []
    return out + ([run] if run else [])


def measure(text, marks, clip, wpm=None, seconds=None):
    sents = sentences(text)
    total = sum(s["n"] for s in sents)
    dur = F(str(seconds)) if seconds else F(total * 60, wpm)
    per = dur / total
    starts = [i * per for i in range(total)]
    st = statements(sents, marks)

    def inside(t0, t1):
        return {i for i in range(total) if starts[i] >= t0 and starts[i] + per <= t1}

    def share(ws):
        return max((F(len(ws & set(run)), len(run)) for run in st), default=F(0))

    clips = []
    for s in sents:
        ws = inside(starts[s["a"]], starts[s["a"]] + clip)
        clips.append({"from": s["a"], "to": s["a"] + len(ws), "at": float(starts[s["a"]]), "share": float(share(ws))})
    f = inside(F(0), F(clip))
    last = inside(dur - clip, dur)
    has = bool(st)
    return {
        "words": total, "sentences": len(sents), "seconds": float(dur), "wpm": float(total / dur * 60), "fit": len(f),
        "pointAt": float(starts[st[0][0]]) if has else None, "pointDone": float(starts[st[0][-1]] + per) if has else None,
        "pointWords": len(st[0]) if has else 0, "first": float(share(f)) if has else None, "last": float(share(last)) if has else None,
        "clips": clips, "whole": sum(c["share"] == 1 for c in clips) if has else None,
        "none": sum(c["share"] == 0 for c in clips) if has else None,
        "mean": sum(c["share"] for c in clips) / len(clips) if has else None,
    }


def grid(text, marks, clips):
    g = {f"{w}|{c}": measure(text, marks, c, wpm=w) for w in range(110, 201, 10) for c in clips}
    g["timed"] = measure(text, marks, 10, seconds=41.5)
    return g


def fillers(text):
    low = " ".join(words(text)).lower()
    return re.findall(r"(?<!\S)(?:you know|i mean|sort of|kind of|um|uh|er|erm|hmm|ah)(?!\S)", low)


def move(text, marks, where):
    s = [x["text"] for x in sentences(text)]
    point = [s[i] for i in sorted(marks)]
    rest = [x for i, x in enumerate(s) if i not in marks]
    full = rest + point if where == "end" else point + rest
    first = len(rest) if where == "end" else 0
    return " ".join(full), list(range(first, first + len(point)))


def by_words(text, keys):
    want = {w.lower() for w in words(keys)}
    return [i for i, s in enumerate(sentences(text)) if want and want <= {w.lower() for w in words(s["text"])}]


def shape(sents, roles, wpm):
    tag = [r for s, r in zip(sents, roles) for _ in words(s)]
    sec = F(60, wpm)
    after = next((i for i, r in enumerate(reversed(tag)) if r in "qm"), len(tag))
    at = {r: float(tag.index(r) * sec) if r in tag else None for r in "qm"}
    return {"words": len(tag), "seconds": float(len(tag) * sec), "answerAt": at["q"], "messageAt": at["m"],
            "by": {r: tag.count(r) for r in "qbmx"}, "after": after, "afterSeconds": float(after * sec)}


def slot(total, n, opening):
    left = F(total - 5 - 15)
    talk, used = left, F(opening * n)
    if used > talk:
        return {"talk": float(talk), "openings": float(used), "over": float(used - talk), "rest": 0, "moderator": 0, "exchange": 0,
                "each": float(talk / n), "answers": 0}
    rest = talk - used
    ex = rest * F(4, 5) / n
    return {"talk": float(talk), "openings": float(used), "over": 0, "rest": float(rest), "moderator": float(rest / 5),
            "exchange": float(ex), "each": float(opening + ex), "answers": int(ex)}


def span(levels, step, limit):
    on = [i for i, v in enumerate(levels) if v >= limit]
    return (on[-1] - on[0] + 1) * step if on else 0


out = {"bench": {}, "story": {}, "answer": {}, "slot": {}, "misc": {}}
for k, b in T["bench"].items():
    t = " ".join(b["s"])
    out["bench"][k] = {"grid": grid(t, b["marks"], [10, 20, 30]), "fillers": fillers(t)}
    for w in ("start", "end"):
        mt, mm = move(t, b["marks"], w)
        out["bench"][k][w] = {"text": mt, "marks": mm, "grid": grid(mt, mm, [10, 20, 30])}
for k, s in T["story"].items():
    out["story"][k] = grid(" ".join(T["storyBank"][i] for i in s["order"]), s["marks"], [30, 45, 60])
for k, a in T["answer"].items():
    out["answer"][k] = {str(w): shape(a["s"], a["roles"], w) for w in (120, 150, 180)}
for total in (30, 45, 60, 90):
    for n in (2, 3, 4, 5, 6):
        for o in (0, 1, 2, 3, 5, 7):
            out["slot"][f"{total}|{n}|{o}"] = slot(total, n, o)
odd = ["", "One. Two! Three?", "It's 3.5 per cent, or 1,200 people - well-known.", 'Dr. No said "stop." Then he left.', "Zo\u00eb asked:\nwhy", "\u4f60\u597d \u4e16\u754c."]
out["misc"] = {
    "card": [len(words(p)) for p in T["card"]["points"]], "story": len(words(T["card"]["story"])),
    "bite": [float(F(s) * 150 / 60) for s in ("43", "48.9", "13.6", "9", "8.9", "4.2")],
    "rule": [180.0, float(F(27 * 60, 150)), float(27 * 60 / F("152.2")), 22.5],
    "odd": [[words(t), sentences(t)] for t in odd],
    "keys": [[by_words(" ".join(b["s"]), q) for q in ("73 children", "Alder road", "moved Closure", "nothing here", "")] for b in T["bench"].values()],
    "span": [span([0, 0, .1, .3, 0, .2, 0], .05, .05), span([0, 0], .05, .05)],
}
print(json.dumps(out))
