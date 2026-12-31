/* Every number the pages quote, from the page's own engine. node materials/mpp-canon.js > node.json */
const fs = require("fs"), path = require("path");
require(path.join(__dirname, "../assets/mpp-live.js"));
const T = JSON.parse(fs.readFileSync(path.join(__dirname, "mpp-texts.json"), "utf8")), M = globalThis.MPP, out = { bench: {}, story: {}, answer: {}, slot: {}, misc: {} };
function grid(text, marks, clips) {
  const g = {};
  for (const w of [110, 120, 130, 140, 150, 160, 170, 180, 190, 200]) for (const c of clips) g[w + "|" + c] = M.measure(text, marks, { wpm: w, clip: c });
  g.timed = M.measure(text, marks, { seconds: 41.5, clip: 10 });
  return g;
}
for (const k in T.bench) {
  const b = T.bench[k], t = b.s.join(" ");
  out.bench[k] = { grid: grid(t, b.marks, [10, 20, 30]), fillers: M.fillers(t) };
  for (const w of ["start", "end"]) { const m = M.move(t, b.marks, w); out.bench[k][w] = { text: m.text, marks: m.marks, grid: grid(m.text, m.marks, [10, 20, 30]) }; }
}
for (const k in T.story) { const s = T.story[k]; out.story[k] = grid(s.order.map(i => T.storyBank[i]).join(" "), s.marks, [30, 45, 60]); }
for (const k in T.answer) { const a = T.answer[k]; out.answer[k] = {}; for (const w of [120, 150, 180]) out.answer[k][w] = M.shape(a.s, a.roles, w); }
for (const total of [30, 45, 60, 90]) for (const n of [2, 3, 4, 5, 6]) for (const open of [0, 1, 2, 3, 5, 7])
  out.slot[[total, n, open].join("|")] = M.slot({ total, n, open, intro: 5, audience: 15, mod: 0.2, answer: 60 });
out.misc = {
  card: T.card.points.map(p => M.words(p).length), story: M.words(T.card.story).length,
  bite: [43, 48.9, 13.6, 9, 8.9, 4.2].map(s => M.wordsIn(s, 150)), rule: [27 / 9 * 60, M.secondsFor(27, 150), M.secondsFor(27, 152.2), M.wordsIn(9, 150)],
  odd: ["", "One. Two! Three?", "It's 3.5 per cent, or 1,200 people - well-known.", "Dr. No said \"stop.\" Then he left.", "Zo\u00eb asked:\nwhy", "\u4f60\u597d \u4e16\u754c."].map(t => [M.words(t), M.sentences(t)]),
  keys: Object.keys(T.bench).map(k => ["73 children", "Alder road", "moved Closure", "nothing here", ""].map(q => M.markByWords(T.bench[k].s.join(" "), q))),
  span: [M.span([0, 0, .1, .3, 0, .2, 0], .05, .05), M.span([0, 0], .05, .05)]
};
console.log(JSON.stringify(out));
