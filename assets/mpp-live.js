/* mpp-live.js - the answer timer. Plain JS, offline, no network calls. Sound never leaves the page: only its loudness is read.
   Assumptions, printed on the widgets: every word takes the same time; a clip starts at the start of a sentence (or takes the
   first or last seconds) and is cut by the clock; the learner marks the point; words are counted, meaning is not. */
(function (root) {
  "use strict";
  var EPS = 1e-9;
  var ALNUM = /[\p{L}\p{N}]/u;
  var SINGLES = ["um", "uh", "er", "erm", "hmm", "ah"];
  var PHRASES = ["you know", "i mean", "sort of", "kind of"];

  function words(text) {
    var c = Array.from(String(text).replace(/[\u2018\u2019]/g, "'")), out = [], cur = "";
    for (var i = 0; i < c.length; i++) {
      if (ALNUM.test(c[i])) { cur += c[i]; continue; }
      var next = i + 1 < c.length && ALNUM.test(c[i + 1]);
      var digits = /[0-9]$/.test(cur) && i + 1 < c.length && /[0-9]/.test(c[i + 1]);
      if (cur && next && (c[i] === "'" || c[i] === "-" || ((c[i] === "." || c[i] === ",") && digits))) { cur += c[i]; continue; }
      if (cur) out.push(cur);
      cur = "";
    }
    if (cur) out.push(cur);
    return out;
  }

  /* A sentence ends at a run of . ! ? followed by a space or the end, or at a new line. */
  function sentences(text) {
    var out = [], at = 0;
    String(text).split(/\n+/).forEach(function (line) {
      line.replace(/([.!?]+["')\u201d\u2019]*)\s+/g, "$1\n").split("\n").forEach(function (s) {
        s = s.trim();
        var n = words(s).length;
        if (!n) return;
        out.push({ text: s, n: n, a: at, b: at + n });
        at += n;
      });
    });
    return out;
  }

  /* Neighbouring marked sentences are one statement of the point. Returns [firstWord, lastWord + 1] pairs. */
  function statements(sents, marks) {
    var out = [];
    sents.forEach(function (s, i) {
      if (marks.indexOf(i) < 0) return;
      if (out.length && marks.indexOf(i - 1) >= 0) out[out.length - 1][1] = s.b;
      else out.push([s.a, s.b]);
    });
    return out;
  }

  /* Share of the best statement that sits inside words a to b. */
  function kept(st, a, b) {
    var best = 0;
    st.forEach(function (x) {
      var o = Math.max(0, Math.min(b, x[1]) - Math.max(a, x[0]));
      best = Math.max(best, o / (x[1] - x[0]));
    });
    return best;
  }

  /* opts: wpm, or seconds when the reply was really timed; clip in seconds. */
  function measure(text, marks, opts) {
    var S = sentences(text), W = S.length ? S[S.length - 1].b : 0;
    if (!W) return null;
    var T = opts.seconds > 0 ? opts.seconds : W / opts.wpm * 60, per = T / W, L = opts.clip;
    var fit = Math.min(W, Math.floor(L / per + EPS)), st = statements(S, marks);
    var clips = S.map(function (s) {
      var b = Math.min(W, s.a + fit);
      return { from: s.a, to: b, at: s.a * per, share: kept(st, s.a, b) };
    });
    var whole = clips.filter(function (c) { return c.share > 1 - EPS; }).length;
    var none = clips.filter(function (c) { return c.share < EPS; }).length;
    return {
      words: W, sentences: S.length, seconds: T, wpm: W / T * 60, fit: fit,
      pointAt: st.length ? st[0][0] * per : null, pointDone: st.length ? st[0][1] * per : null,
      pointWords: st.length ? st[0][1] - st[0][0] : 0,
      first: st.length ? kept(st, 0, fit) : null, last: st.length ? kept(st, W - fit, W) : null,
      clips: clips, whole: st.length ? whole : null, none: st.length ? none : null,
      mean: st.length ? clips.reduce(function (x, c) { return x + c.share; }, 0) / clips.length : null
    };
  }

  function move(text, marks, where) {
    var S = sentences(text).map(function (s) { return s.text; });
    var m = S.filter(function (_, i) { return marks.indexOf(i) >= 0; }), r = S.filter(function (_, i) { return marks.indexOf(i) < 0; });
    var out = where === "end" ? r.concat(m) : m.concat(r), from = where === "end" ? r.length : 0;
    return { text: out.join(" "), marks: m.map(function (_, i) { return from + i; }) };
  }

  /* Marks every sentence that holds all of the listed key words. */
  function markByWords(text, keys) {
    var k = words(keys).map(function (x) { return x.toLowerCase(); }), out = [];
    if (!k.length) return out;
    sentences(text).forEach(function (s, i) {
      var w = words(s.text).map(function (x) { return x.toLowerCase(); });
      if (k.every(function (x) { return w.indexOf(x) >= 0; })) out.push(i);
    });
    return out;
  }

  function fillers(text) {
    var w = words(text).map(function (x) { return x.toLowerCase(); }), hits = [];
    for (var i = 0; i < w.length; i++) {
      if (SINGLES.indexOf(w[i]) >= 0) hits.push(w[i]);
      if (i + 1 < w.length && PHRASES.indexOf(w[i] + " " + w[i + 1]) >= 0) hits.push(w[i] + " " + w[i + 1]);
    }
    return hits;
  }

  /* roles: q answers the question, b bridge, m own message, x anything else */
  function shape(sents, roles, wpm) {
    var S = sentences(sents.join(" ")), per = 60 / wpm, W = S[S.length - 1].b, by = { q: 0, b: 0, m: 0, x: 0 }, q = null, m = null, end = 0;
    S.forEach(function (s, i) {
      var r = roles[i];
      by[r] += s.n;
      if (r === "q" && q === null) q = s.a * per;
      if (r === "m" && m === null) m = s.a * per;
      if (r === "q" || r === "m") end = s.b;
    });
    return { words: W, seconds: W * per, answerAt: q, messageAt: m, by: by, after: W - end, afterSeconds: (W - end) * per };
  }

  function wordsIn(seconds, wpm) { return seconds * wpm / 60; }
  function secondsFor(n, wpm) { return n / wpm * 60; }

  /* One seat on a panel, in minutes. open is the opening statement of each speaker, mod the moderator's share of the talk after it. */
  function slot(o) {
    var talk = o.total - o.intro - o.audience, openings = o.open * o.n, rest = talk - openings;
    if (rest < 0) return { talk: talk, openings: openings, over: -rest, rest: 0, moderator: 0, exchange: 0, each: talk / o.n, answers: 0 };
    var mod = rest * o.mod, ex = (rest - mod) / o.n;
    return { talk: talk, openings: openings, over: 0, rest: rest, moderator: mod, exchange: ex, each: o.open + ex, answers: Math.floor(ex * 60 / o.answer + EPS) };
  }

  /* Seconds from the first sound to the last sound, from a list of loudness readings. */
  function span(levels, step, limit) {
    var a = -1, b = -1;
    levels.forEach(function (v, i) { if (v >= limit) { if (a < 0) a = i; b = i; } });
    return a < 0 ? 0 : (b - a + 1) * step;
  }

  root.MPP = { words: words, sentences: sentences, statements: statements, measure: measure, move: move, markByWords: markByWords, fillers: fillers, shape: shape,
    wordsIn: wordsIn, secondsFor: secondsFor, slot: slot, span: span, SINGLES: SINGLES, PHRASES: PHRASES };
})(typeof window === "undefined" ? globalThis : window);
