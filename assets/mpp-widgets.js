/* mpp-widgets.js - the practice widgets. Each one looks for its own empty div. Numbers come from mpp-live.js. */
(function () {
  "use strict";
  var M = window.MPP, T = window.MPP_TEXTS;
  if (!M || !T) return;

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function r1(x) { return (Math.round(x * 10 + 1e-7) / 10).toFixed(1); }
  function trim(x) { return String(Math.round(x * 10 + 1e-7) / 10); }
  function pct(x) { return Math.round(x * 100 + 1e-7) + "%"; }
  function many(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }
  function box(id, title, rail) {
    var host = document.getElementById(id);
    if (!host) return null;
    host.className = "mpp-box";
    add(host, el("p", "mpp-title", title), el("p", "mpp-rail", rail));
    return host;
  }
  function pill(txt, fn, cls) { var b = el("button", "mpp-pill" + (cls ? " " + cls : ""), txt); b.type = "button"; b.addEventListener("click", fn); return b; }
  function row() { return el("div", "mpp-row"); }
  function slider(label, min, max, step, val, unit, fn) {
    var w = el("label", "mpp-slide"), t = el("span"), i = document.createElement("input");
    i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val; i.setAttribute("aria-label", label);
    function say() { t.textContent = label + ": " + i.value + " " + unit; }
    i.addEventListener("input", function () { say(); fn(+i.value); });
    say(); add(w, t, i);
    w.set = function (v) { i.value = v; say(); };
    w.input = i;
    return w;
  }
  function choice(list, cur, fn) {
    var r = el("div", "mpp-pills"), bs = [];
    list.forEach(function (o) {
      var b = pill(o[1], function () { pick(o[0]); fn(o[0]); });
      b.dataset.v = o[0]; bs.push(b); r.appendChild(b);
    });
    function pick(v) { bs.forEach(function (b) { var on = b.dataset.v === String(v); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); }); }
    pick(cur); r.pick = pick;
    return r;
  }
  function table(head, rows) {
    var s = el("div", "mpp-scroll"), t = el("table", "mpp-table"), h = el("tr");
    head.forEach(function (x) { h.appendChild(el("th", null, x)); });
    t.appendChild(h);
    rows.forEach(function (r) { var tr = el("tr"); r.forEach(function (x) { tr.appendChild(el("td", null, x)); }); t.appendChild(tr); });
    return add(s, t);
  }
  /* A bar of sentences, each as wide as its share of the words. kinds: css class per sentence. from and to mark the clip, in shares. */
  function bar(sents, kinds, from, to) {
    var W = sents[sents.length - 1].b, b = el("div", "mpp-bar");
    b.setAttribute("aria-hidden", "true");
    sents.forEach(function (s, i) { var x = el("i", kinds[i]); x.style.width = s.n / W * 100 + "%"; b.appendChild(x); });
    if (to > from) { var c = el("span", "mpp-clip"); c.style.left = from * 100 + "%"; c.style.width = (to - from) * 100 + "%"; b.appendChild(c); }
    return b;
  }

  /* ---------- session 1: how many words fit ---------- */
  (function () {
    var h = box("mpp-words", "How many words fit in the clip?", "Computed: seconds times pace. Assumed: a steady pace and no pauses. The interview length is your guess.");
    if (!h) return;
    var s = { sec: 9, wpm: 150, min: 20 }, out = el("div", "mpp-result");
    out.setAttribute("aria-live", "polite");
    function paint() {
      out.textContent = "";
      var w = Math.floor(M.wordsIn(s.sec, s.wpm) + 1e-9);
      add(out, el("p", "mpp-big", "About " + many(w, "word") + " fit in " + many(s.sec, "second") + "."),
        el("p", "mpp-small", "That is " + (Math.round(s.sec / (s.min * 60) * 10000) / 100) + "% of a " + s.min + "-minute interview. Everything else you said is cut, retold in other words or not used."));
    }
    add(h, slider("Clip", 4, 60, 1, s.sec, "seconds", function (v) { s.sec = v; paint(); }),
      slider("Pace", 110, 200, 10, s.wpm, "words a minute", function (v) { s.wpm = v; paint(); }),
      slider("Interview", 5, 60, 5, s.min, "minutes", function (v) { s.min = v; paint(); }), out);
    paint();
  })();

  /* ---------- session 2: the message card ---------- */
  (function () {
    var h = box("mpp-card", "The message card", "Computed: words and seconds at your pace. Not judged: whether the point is true, clear or worth saying.");
    if (!h) return;
    var s = { wpm: 150 }, ins = [], out = el("div", "mpp-result");
    out.setAttribute("aria-live", "polite");
    function field(label, val, big) {
      var l = el("label", "mpp-field"), t = document.createElement(big ? "textarea" : "input");
      if (!big) t.type = "text";
      t.value = val; t.addEventListener("input", paint); ins.push(t);
      return add(l, el("span", null, label), t);
    }
    function paint() {
      var n = ins.map(function (t) { return M.words(t.value).length; }), three = n[0] + n[1] + n[2];
      out.textContent = "";
      add(out, el("p", "mpp-big", "Three points: " + many(three, "word") + ", " + r1(M.secondsFor(three, s.wpm)) + " seconds."));
      add(out, table(["Line", "Words", "Seconds", "Against the guides"], n.map(function (k, i) {
        var note = i < 3 ? (k === 0 ? "empty" : k > 20 ? "over 20 words: long for one line" : "20 words or fewer")
          : M.secondsFor(n[0] + k, s.wpm) <= 30 ? "point 1 and the story fit in 30 seconds" : "point 1 and the story run past 30 seconds";
        return [i < 3 ? "Point " + (i + 1) : "Story", String(k), r1(M.secondsFor(k, s.wpm)), note];
      })));
      add(out, el("p", "mpp-small", three <= 27 ? "All three fit the 27-word rule in the WHO handbook." : "All three run past the 27-word rule in the WHO handbook by " + many(three - 27, "word") + "."));
    }
    T.card.points.forEach(function (p, i) { h.appendChild(field("Point " + (i + 1), p)); });
    add(h, field("One true story, short", T.card.story, true), slider("Pace", 110, 200, 10, 150, "words a minute", function (v) { s.wpm = v; paint(); }), out);
    paint();
  })();

  /* ---------- session 3: the shape of an answer ---------- */
  (function () {
    var h = box("mpp-answer", "When does the answer arrive?", "Computed: words and seconds. Decided by a person: which sentence answers the question, which is a bridge and which is the speaker's own message. All four replies are constructed.");
    if (!h) return;
    var s = { k: "dodge", wpm: 150 }, out = el("div", "mpp-result"), KIND = { q: "is-q", b: "is-b", m: "is-m", x: "is-x" }, NAME = { q: "answer", b: "bridge", m: "own message", x: "other" };
    out.setAttribute("aria-live", "polite");
    function paint() {
      var a = T.answer[s.k], r = M.shape(a.s, a.roles, s.wpm), S = M.sentences(a.s.join(" "));
      out.textContent = "";
      add(out, el("p", "mpp-big", r.answerAt === null ? "The question is never answered." : r.answerAt < 1e-9 ? "The answer comes first, at 0 seconds." : "The answer arrives after " + r1(r.answerAt) + " seconds."));
      add(out, bar(S, a.roles.map(function (x) { return KIND[x]; })));
      var ol = el("ol", "mpp-lines");
      a.s.forEach(function (t, i) { ol.appendChild(add(el("li"), el("b", "mpp-tag " + KIND[a.roles[i]], NAME[a.roles[i]]), document.createTextNode(" " + t))); });
      out.appendChild(ol);
      add(out, table(["Part", "Words", "Share of the reply"], ["q", "b", "m", "x"].map(function (k) { return [NAME[k], String(r.by[k]), pct(r.by[k] / r.words)]; })));
      add(out, el("p", "mpp-small", "Whole reply: " + many(r.words, "word") + ", " + r1(r.seconds) + " seconds. " + (r.after ? "Words after the last useful sentence: " + r.after + ", or " + r1(r.afterSeconds) + " seconds." : "It ends when the last useful sentence ends.")));
    }
    add(h, el("p", "mpp-ask", "Question: " + T.question),
      choice(Object.keys(T.answer).map(function (k) { return [k, T.answer[k].name]; }), s.k, function (v) { s.k = v; paint(); }),
      slider("Pace", 110, 200, 10, 150, "words a minute", function (v) { s.wpm = v; paint(); }), out);
    paint();
  })();

  /* ---------- session 4: the answer timer ---------- */
  (function () {
    var h = box("mpp-bench", "The answer timer", "Computed: words, seconds and how many words of your point a clip keeps. Assumed: every word takes the same time, a clip starts where a sentence starts, and the clock cuts it even in the middle of a sentence. An editor listens for sense and can also trim inside your answer. You mark the point. The page counts words, not meaning.");
    if (!h) return;
    var s = { k: "last", marks: [], wpm: 150, clip: 10, seconds: 0 }, timer = null, mic = null;
    var ta = document.createElement("textarea"); ta.className = "mpp-text"; ta.setAttribute("aria-label", "Your reply");
    var list = el("div", "mpp-sents"), out = el("div", "mpp-result"), note = el("p", "mpp-small mpp-note"), marksay = el("p", "mpp-small");
    out.setAttribute("aria-live", "polite"); note.setAttribute("aria-live", "polite");
    var pre = choice(Object.keys(T.bench).map(function (k) { return [k, T.bench[k].name]; }), s.k, load);
    var pace = slider("Pace", 110, 200, 10, 150, "words a minute", function (v) { s.wpm = v; s.seconds = 0; note.textContent = ""; paint(); });
    var clip = choice([[10, "10 seconds"], [20, "20 seconds"], [30, "30 seconds"]], 10, function (v) { s.clip = +v; paint(); });

    function load(k) { s.k = k; ta.value = T.bench[k].s.join(" "); s.marks = T.bench[k].marks.slice(); s.seconds = 0; note.textContent = ""; paint(); }
    function shift(where) {
      if (!s.marks.length) { marksay.textContent = "Mark your point first."; return; }
      var m = M.move(ta.value, s.marks, where); ta.value = m.text; s.marks = m.marks; pre.pick(""); paint();
    }
    ta.addEventListener("input", function () { var n = M.sentences(ta.value).length; s.marks = s.marks.filter(function (i) { return i < n; }); s.seconds = 0; pre.pick(""); paint(); });

    function setTime(sec, how) {
      if (sec < 0.5) { note.textContent = "Too short to use. Try again, or keep the pace slider."; return; }
      if (!M.words(ta.value).length) { note.textContent = "Type or paste the words first. The page does not turn speech into text."; return; }
      s.seconds = sec; var w = M.words(ta.value).length / sec * 60;
      note.textContent = how + ": " + r1(sec) + " seconds. The timer now uses your real length." + (w > 260 || w < 60 ? " That gives " + Math.round(w) + " words a minute, which is unusual. Check that the typed words are the words you said." : ""); paint();
    }
    var watch = pill("Start the stopwatch", function () {
      if (timer === null) { timer = performance.now(); watch.textContent = "Stop the stopwatch"; note.textContent = "Read your reply aloud. Press stop when you finish."; }
      else { var d = (performance.now() - timer) / 1000; timer = null; watch.textContent = "Start the stopwatch"; setTime(d, "Stopwatch"); }
    });
    var LIMIT = 0.02;
    var rec = pill("Time it with the microphone", function () {
      if (mic) return stopMic();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { note.textContent = "This browser gives no microphone here. The stopwatch does the same job."; return; }
      rec.disabled = true;
      note.textContent = "Waiting for your browser to allow the microphone.";
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        rec.disabled = false;
        var C = window.AudioContext || window.webkitAudioContext, ctx = new C(), an = ctx.createAnalyser(), buf = new Float32Array(1024);
        an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an);
        mic = { stream: stream, ctx: ctx, levels: [], t0: performance.now() };
        mic.id = setInterval(function () {
          an.getFloatTimeDomainData(buf);
          var q = 0; for (var i = 0; i < buf.length; i++) q += buf[i] * buf[i];
          mic.levels.push(Math.sqrt(q / buf.length));
        }, 50);
        rec.textContent = "Stop the microphone"; rec.classList.add("is-on");
        note.textContent = "Listening for loudness only. No sound is kept. Press stop when you finish.";
      }).catch(function () { rec.disabled = false; note.textContent = "No microphone, or you said no. That is fine: use the stopwatch or the pace slider."; });
    });
    function stopMic() {
      var d = (performance.now() - mic.t0) / 1000, n = mic.levels.length, sec = n ? M.span(mic.levels, d / n, LIMIT) : 0;
      clearInterval(mic.id); mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.ctx.close(); mic = null;
      rec.textContent = "Time it with the microphone"; rec.classList.remove("is-on");
      if (!sec) { note.textContent = "The page heard no clear sound. Use the stopwatch instead."; return; }
      setTime(sec, "Microphone, from first sound to last sound");
    }

    var keys = document.createElement("input"); keys.type = "text"; keys.className = "mpp-keys"; keys.placeholder = "73 children"; keys.setAttribute("aria-label", "Key words of your point");
    var find = pill("Mark by key words", function () {
      var m = M.markByWords(ta.value, keys.value);
      s.marks = m; paint();
      marksay.textContent = m.length ? "Marked " + many(m.length, "sentence") + " that hold all of those words." : "No sentence holds all of those words, so nothing is marked.";
    });

    function paint() {
      var S = M.sentences(ta.value), m = M.measure(ta.value, s.marks, s.seconds ? { seconds: s.seconds, clip: s.clip } : { wpm: s.wpm, clip: s.clip });
      list.textContent = ""; out.textContent = ""; out.className = "mpp-result"; marksay.textContent = "";
      if (!m) { out.appendChild(el("p", "mpp-big", "Type or paste a reply to start.")); return; }
      S.forEach(function (x, i) {
        var on = s.marks.indexOf(i) >= 0, b = el("button", "mpp-sent" + (on ? " is-on" : ""));
        b.type = "button"; b.setAttribute("aria-pressed", on);
        add(b, el("b", null, on ? "your point" : "sentence " + (i + 1)), document.createTextNode(x.text));
        b.addEventListener("click", function () { s.marks = on ? s.marks.filter(function (k) { return k !== i; }) : s.marks.concat(i).sort(function (a, c) { return a - c; }); paint(); });
        list.appendChild(b);
      });
      var tot = many(m.words, "word") + " in " + r1(m.seconds) + " seconds, " + Math.round(m.wpm) + " words a minute" + (s.seconds ? " (timed)" : " (from the slider)");
      if (m.pointAt === null) {
        add(out, el("p", "mpp-big", "No sentence is marked, so there is no point to keep."), bar(S, S.map(function () { return "is-x"; }), 0, m.fit / m.words), el("p", "mpp-small", tot + "."));
      } else {
        var got = Math.round(m.first * m.pointWords);
        if (m.first < 1 - 1e-9) out.className += " is-bad";
        add(out, el("p", "mpp-big", "The first " + s.clip + " seconds keep " + (m.first > 1 - 1e-9 ? "your whole point." : m.first < 1e-9 ? "none of your point." : got + " of the " + m.pointWords + " words of your point.")));
        add(out, bar(S, S.map(function (_, i) { return s.marks.indexOf(i) >= 0 ? "is-q" : "is-x"; }), 0, m.fit / m.words));
        add(out, el("p", "mpp-small", "Dark: your point. Outline: the first " + s.clip + " seconds."));
        add(out, table(["What we measured", "Result"], [
          ["Length", tot],
          ["The point starts at", r1(m.pointAt) + " seconds"],
          ["The point is finished at", r1(m.pointDone) + " seconds"],
          ["First " + s.clip + " seconds keep", pct(m.first) + " of the point"],
          ["Last " + s.clip + " seconds keep", pct(m.last) + " of the point"],
          ["Clips from every sentence start", m.whole + " of " + m.clips.length + (m.whole === 1 ? " holds" : " hold") + " the whole point, " + m.none + (m.none === 1 ? " holds" : " hold") + " none"]
        ]));
      }
      var f = M.fillers(ta.value);
      add(out, el("p", "mpp-small", f.length ? "Filler words found: " + f.length + " (" + f.join(", ").replace(/\bi mean/g, "I mean") + "). A list cannot tell a habit from a real use, so read each one." : "Filler words found: 0. The list is: " + M.SINGLES.concat(M.PHRASES).join(", ").replace("i mean", "I mean") + "."));
    }

    var wrow = row(), mv = row(), kr = row();
    add(mv, pill("Bury the point at the end", function () { shift("end"); }, "is-warn"), pill("Move the point to the start", function () { shift("start"); }));
    add(kr, keys, find);
    add(wrow, watch, rec);
    add(h, el("p", "mpp-ask", "Practice question: " + T.question), el("p", "mpp-label", "1. Load a reply, or type your own"), pre, ta,
      el("p", "mpp-label", "2. Click the sentence that carries your point"), list, kr, marksay,
      el("p", "mpp-label", "3. Set the length"), pace, wrow, note,
      el("p", "mpp-small", "Sound stays on this device. The microphone is used for length only: the page reads how loud the sound is, keeps no recording and sends nothing. It does not write down your words."),
      el("p", "mpp-label", "4. Cut a clip"), clip, mv, out);
    load("last");
  })();

  /* ---------- session 5: a long story, cut anywhere ---------- */
  (function () {
    var h = box("mpp-story", "One story, every possible clip", "Computed: for a clip that starts at each sentence, how much of the point it keeps. Assumed: every sentence start is as likely as any other. A real editor does not choose at random. The story is constructed.");
    if (!h) return;
    var s = { k: "end", clip: 30, wpm: 150 }, out = el("div", "mpp-result");
    out.setAttribute("aria-live", "polite");
    function paint() {
      var o = T.story[s.k], text = o.order.map(function (i) { return T.storyBank[i]; }).join(" "), S = M.sentences(text), m = M.measure(text, o.marks, { wpm: s.wpm, clip: s.clip });
      out.textContent = ""; out.className = "mpp-result" + (m.whole ? "" : " is-bad");
      add(out, el("p", "mpp-big", m.whole === null ? "The point is never said, so no clip can hold it." : m.whole + " of " + m.clips.length + " clips hold the whole point."));
      var ol = el("ol", "mpp-lines");
      S.forEach(function (x, i) {
        var c = m.clips[i], v = m.whole === null ? "no point" : c.share > 1 - 1e-9 ? "whole point" : c.share < 1e-9 ? "none" : pct(c.share);
        ol.appendChild(add(el("li", o.marks.indexOf(i) >= 0 ? "is-point" : null), el("b", "mpp-tag " + (v === "whole point" ? "is-q" : v === "none" || v === "no point" ? "is-x" : "is-b"), r1(c.at) + " s · " + v), document.createTextNode(" " + x.text)));
      });
      add(out, el("p", "mpp-small", "Each line: when that sentence starts, and what a " + s.clip + "-second clip from there keeps. The shaded lines are the point."), ol,
        el("p", "mpp-small", "Whole story: " + many(m.words, "word") + ", " + r1(m.seconds) + " seconds."));
    }
    add(h, choice(Object.keys(T.story).map(function (k) { return [k, T.story[k].name]; }), s.k, function (v) { s.k = v; paint(); }),
      choice([[30, "30 seconds"], [45, "45 seconds"], [60, "60 seconds"]], 30, function (v) { s.clip = +v; paint(); }),
      slider("Pace", 110, 200, 10, 150, "words a minute", function (v) { s.wpm = v; paint(); }), out);
    paint();
  })();

  /* ---------- session 6: your minutes on a panel ---------- */
  (function () {
    var h = box("mpp-slot", "Your minutes on the panel", "Computed: simple arithmetic. Assumed: speakers share the time equally, and the moderator takes a fixed share of the talk after the opening statements. Real panels are not equal.");
    if (!h) return;
    var s = { total: 45, n: 4, open: 0, intro: 5, audience: 15, mod: 0.2, answer: 60 }, out = el("div", "mpp-result");
    out.setAttribute("aria-live", "polite");
    function paint() {
      var r = M.slot(s);
      out.textContent = ""; out.className = "mpp-result" + (r.over || r.answers < 2 ? " is-bad" : "");
      if (r.talk <= 0) { add(out, el("p", "mpp-big", "The introductions and the audience take all the time. Nothing is left for the panel.")); return; }
      if (r.over) add(out, el("p", "mpp-big", "The opening statements alone run " + many(+trim(r.over), "minute") + " over. There is no discussion."));
      else add(out, el("p", "mpp-big", "You get about " + many(+trim(r.each), "minute") + ", with room for " + many(r.answers, "answer") + " after your opening."));
      add(out, table(["Where the time goes", "Minutes"], [
        ["Introductions and close", trim(s.intro)], ["Audience questions", trim(s.audience)],
        ["Opening statements, all speakers", trim(r.openings)], ["Moderator", trim(r.moderator)], ["Each speaker, after the opening", trim(r.exchange)]
      ]));
    }
    function set(k) { return function (v) { s[k] = v; paint(); }; }
    var open = slider("Opening statement", 0, 7, 1, 0, "minutes each", set("open"));
    add(h, slider("Session", 30, 90, 15, 45, "minutes", set("total")), slider("Speakers", 2, 6, 1, 4, "people", set("n")), open,
      slider("Introductions and close", 0, 15, 1, 5, "minutes", set("intro")), slider("Audience questions", 0, 30, 5, 15, "minutes", set("audience")),
      slider("One answer", 30, 180, 15, 60, "seconds", set("answer")),
      add(row(), pill("Everyone opens for 5 minutes", function () { s.open = 5; open.set(5); paint(); }, "is-warn"), pill("No opening statements", function () { s.open = 0; open.set(0); paint(); })), out);
    paint();
  })();
})();
