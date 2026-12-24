/* Proficiency path: unlock units, checkpoints, level tests, furigana helper.
   Save key: kanaArcade.path. Exposes window.KA_PATH / module.exports. */
(function (root) {
  "use strict";
  var PD = root.KA_PATH_DATA || (typeof require === "function" ? require("./path-data.js") : null);
  var KD = root.KA_KANJI_DATA || (typeof require === "function" ? require("./kanji-data.js") : null);
  var GD = root.KA_GRAMMAR_DATA || (typeof require === "function" ? require("./grammar-data.js") : null);
  var RD = root.KA_READING_DATA || (typeof require === "function" ? require("./reading-data.js") : null);
  function syncPathData() {
    if (root.KA_PATH_DATA) PD = root.KA_PATH_DATA;
    if (root.KA_KANJI_DATA) KD = root.KA_KANJI_DATA;
    if (root.KA_GRAMMAR_DATA) GD = root.KA_GRAMMAR_DATA;
    if (root.KA_READING_DATA) RD = root.KA_READING_DATA;
    if (PD && typeof API !== "undefined" && API) { API.LEVELS = PD.LEVELS; API.UNITS = PD.UNITS; }
    return !!PD;
  }
  if (!PD && typeof document === "undefined") return;
  var KEY = "kanaArcade.path", FURI_KEY = "kanaArcade.furigana";

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        units: v.units && typeof v.units === "object" ? v.units : {},
        levels: v.levels && typeof v.levels === "object" ? v.levels : {},
        kanaDone: !!v.kanaDone
      };
    } catch (e) { return { units: {}, levels: {}, kanaDone: false }; }
  }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} return st; }
  function furiganaOn() { try { return JSON.parse(localStorage.getItem(FURI_KEY) || "true") !== false; } catch (e) { return true; } }
  function setFurigana(on) { try { localStorage.setItem(FURI_KEY, JSON.stringify(!!on)); } catch (e) {} return !!on; }

  function levelById(id) { if (!PD) syncPathData(); if (!PD) return null; return PD.LEVELS.filter(function (l) { return l.id === id; })[0] || null; }
  function unitsFor(level) { if (!PD) syncPathData(); if (!PD) return []; return PD.UNITS.filter(function (u) { return u.level === level; }).sort(function (a, b) { return a.order - b.order; }); }
  function unitById(id) { if (!PD) syncPathData(); if (!PD) return null; return PD.UNITS.filter(function (u) { return u.id === id; })[0] || null; }
  function kanjiByCh(ch) { return (KD && KD.KANJI || []).filter(function (k) { return k.ch === ch; })[0] || null; }
  function kanjiForLevel(lv) { return (KD && KD.KANJI || []).filter(function (k) { return k.level === lv; }); }
  function grammarById(id) { return (GD && GD.GRAMMAR || []).filter(function (g) { return g.id === id; })[0] || null; }
  function readingById(id) { return (RD && RD.READINGS || []).filter(function (r) { return r.id === id; })[0] || null; }

  function markKanaDone(st) { st = st || load(); st.kanaDone = true; return save(st); }
  function unitPass(st, unitId, score, total) {
    st = st || load(); var pct = total ? Math.round(100 * score / total) : 0;
    var prev = st.units[unitId] || { best: 0, passes: 0 };
    st.units[unitId] = { best: Math.max(prev.best || 0, pct), passes: (prev.passes || 0) + (pct >= 60 ? 1 : 0), last: pct };
    return save(st);
  }
  function levelPass(st, levelId, score, total) {
    st = st || load(); var pct = total ? Math.round(100 * score / total) : 0;
    var prev = st.levels[levelId] || { best: 0, passed: false };
    st.levels[levelId] = { best: Math.max(prev.best || 0, pct), passed: prev.passed || pct >= 60, last: pct };
    return save(st);
  }

  function isLevelUnlocked(st, levelId) {
    st = st || load(); var lv = levelById(levelId); if (!lv) return false;
    if (lv.unlock === "free") return true;
    if (lv.unlock === "kana") return !!st.kanaDone || true; // kana arcade always available; path treats as unlocked
    var prev = st.levels[lv.unlock];
    return !!(prev && prev.passed);
  }
  function isUnitUnlocked(st, unitId) {
    st = st || load(); var u = unitById(unitId); if (!u) return false;
    if (!isLevelUnlocked(st, u.level)) return false;
    var list = unitsFor(u.level);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === unitId) return true;
      var p = st.units[list[i].id];
      if (!p || (p.best || 0) < 60) return false;
    }
    return false;
  }
  function proficiency(st) {
    st = st || load();
    var order = ["N1", "N2", "N3", "N4", "N5"];
    for (var i = 0; i < order.length; i++) {
      if (st.levels[order[i]] && st.levels[order[i]].passed) return order[i];
    }
    var n5 = unitsFor("N5"), done = 0;
    n5.forEach(function (u) { if (st.units[u.id] && st.units[u.id].best >= 60) done++; });
    if (done >= n5.length) return "N5 ready";
    if (done > 0) return "N5 in progress (" + done + "/" + n5.length + " units)";
    return "Kana learner";
  }

  // Build a short checkpoint quiz from unit content
  function checkpointQuiz(unitId) {
    var u = unitById(unitId); if (!u) return [];
    var q = [], n = u.checkpoint || 8;
    (u.grammar || []).forEach(function (gid) {
      var g = grammarById(gid); if (!g) return;
      (g.drills || []).forEach(function (d) {
        q.push({ kind: "grammar", id: gid, type: d.type, prompt: g.title + ": " + d.q, options: d.options.slice(), answer: d.answer });
      });
    });
    (u.kanji || []).forEach(function (ch) {
      var k = kanjiByCh(ch); if (!k) return;
      q.push({ kind: "kanji", id: k.id, type: "meaning", prompt: "What does 「" + k.ch + "」 mean?", options: null, answer: k.meaning, ch: k.ch });
      var rq = (N3 === k.level || k.level === "N2") ? wordReadingQ(k) : null;
      if (rq) q.push(rq);
    });
    if (u.reading) {
      var r = readingById(u.reading);
      if (r) r.questions.forEach(function (qq) {
        q.push({ kind: "reading", id: r.id, type: "comp", prompt: qq.q, options: qq.options.slice(), answer: qq.answer });
      });
    }
    // N3 units list their own real deck words (open-anki-jlpt-decks): always ask a few of them
    var uw = unitWords(u), wq = [];
    if (uw.length) {
      shuffleInPlace(uw.slice()).slice(0, Math.min(3, n)).forEach(function (it) {
        wq.push({ kind: "vocab", id: it.id, type: "meaning", prompt: "What does 「" + (it.kanji || it.kana) + "」" + (it.kanji ? "（" + it.kana + "）" : "") + " mean?", options: null, answer: it.en, item: it });
      });
    }
    // fill with vocab meaning from decks if short
    var V = root.KA_VOCAB;
    if (V && !uw.length && q.length < n) {
      (u.decks || []).forEach(function (deck) {
        V.items(deck).slice(0, 6).forEach(function (it) {
          q.push({ kind: "vocab", id: it.id, type: "meaning", prompt: it.kana + (it.kanji ? "（" + it.kanji + "）" : ""), options: null, answer: it.en, item: it });
        });
      });
    }
    // shuffle & trim; for items without options, create distractors later in UI
    for (var i = q.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; }
    // v74: an N2 "more words" unit (no kanji of its own) asks all its checkpoint questions about its words:
    // meanings, plus 読み (how do you read 「明け方」?) for words written with kanji.
    if (wq.length && u.level === "N2" && !(u.kanji || []).length) {
      var picked = shuffleInPlace(uw.slice()).slice(0, n), qs = [];
      var ki = 0;
      picked.forEach(function (it) {
        var rq = it.kanji && (ki++ % 2 === 1) ? vocabReadingQ(it) : null;
        qs.push(rq || { kind: "vocab", id: it.id, type: "meaning", prompt: "What does 「" + (it.kanji || it.kana) + "」" + (it.kanji ? "（" + it.kana + "）" : "") + " mean?", options: null, answer: it.en, item: it });
      });
      return shuffleInPlace(qs);
    }
    if (wq.length) return shuffleInPlace(q.slice(0, n - wq.length).concat(wq));
    return q.slice(0, n);
  }

  // Words of a unit (u.vocab = item ids). Read from the N3 pack itself so a word is never
  // swapped for a lower-level word that shares its id.
  function unitWords(u) {
    if (!u || !u.vocab || !u.vocab.length) return [];
    var name = u.level === "N2" ? "KA_N2_PACK" : "KA_N3_PACK";
    var pack = root[name] || (typeof global !== "undefined" ? global[name] : null);
    var src = (pack && pack.ITEMS) || (root.KA_VOCAB_DATA && root.KA_VOCAB_DATA.ITEMS) || [];
    var map = {};
    src.forEach(function (it) { map[it.id] = it; });
    return u.vocab.map(function (id) { return map[id]; }).filter(Boolean);
  }

  // 読み (reading): for N3 kanji, read a real example word (open-anki-jlpt-decks) written with it.
  // Wrong choices are readings of other real example words of similar length, never made-up kana.
  // 読み for a unit word: wrong choices are readings of other real words of similar length, never made-up kana.
  function vocabReadingQ(it) {
    var pool = [], V = root.KA_VOCAB;
    var items = (V && V.items) ? V.items(null, "w") : [];
    items.forEach(function (o) {
      if (o.kana && o.kana !== it.kana && (o.kanji || o.kana) !== it.kanji && Math.abs(o.kana.length - it.kana.length) <= 1 && pool.indexOf(o.kana) < 0) pool.push(o.kana);
    });
    shuffleInPlace(pool);
    var opts = [it.kana].concat(pool.slice(0, 3));
    if (opts.length < 4) return null;
    shuffleInPlace(opts);
    return { kind: "kanji", id: it.id, type: "read", prompt: "How do you read 「" + it.kanji + "」?", options: opts, answer: it.kana, word: { kanji: it.kanji, kana: it.kana, ro: it.ro, en: it.en } };
  }

  var N3 = "N3";
  function wordReadingQ(k) {
    var words = (k.examples || []).filter(function (e) { return e.kanji && e.kana && e.kanji !== e.kana && e.kanji.length > 1; });
    if (!words.length) return null;
    var w = words[Math.floor(Math.random() * words.length)];
    var pool = [];
    (KD && KD.KANJI || []).forEach(function (o) {
      (o.examples || []).forEach(function (e) {
        if (e.kana && e.kana !== w.kana && e.kanji !== w.kanji && Math.abs(e.kana.length - w.kana.length) <= 1 && pool.indexOf(e.kana) < 0) pool.push(e.kana);
      });
    });
    shuffleInPlace(pool);
    var opts = [w.kana].concat(pool.slice(0, 3));
    if (opts.length < 4) return null;
    shuffleInPlace(opts);
    return { kind: "kanji", id: k.id, type: "read", prompt: "How do you read 「" + w.kanji + "」?", options: opts, answer: w.kana, ch: k.ch, word: w };
  }

  function shuffleInPlace(q) {
    for (var i = q.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; }
    return q;
  }
  // 聴解 (listening): hear a real N-level word from the decks (spoken by the device voice), pick its meaning.
  function listenQs(levelId, n) {
    var pool = [];
    var VDATA = root.KA_VOCAB_DATA || (typeof global !== "undefined" ? global.KA_VOCAB_DATA : null);
    ((VDATA && VDATA.ITEMS) || []).forEach(function (it) { if (it.level === levelId && it.kana) pool.push(it); });
    shuffleInPlace(pool);
    return pool.slice(0, n).map(function (it) {
      return { kind: "listen", id: it.id, type: "listen", prompt: "🔊 Listen, then pick the meaning", options: null, answer: it.en, kana: it.kana, item: it };
    });
  }
  function levelTest(levelId) {
    var units = unitsFor(levelId);
    var raw = [];
    units.forEach(function (u) { checkpointQuiz(u.id).forEach(function (x) { raw.push(x); }); });
    function take(kind, n) {
      var pool = shuffleInPlace(raw.filter(function (x) { return x.kind === kind; }).slice());
      return pool.slice(0, n);
    }
    if (levelId === "N3" || levelId === "N2") {
      // JLPT-like sections: vocab, grammar, reading (listening reuses reading/grammar with a listen tag)
      var q = take("vocab", 7).concat(take("grammar", 7), take("kanji", 5), take("reading", 5), listenQs(levelId, 4));
      if (q.length < 20) {
        shuffleInPlace(raw);
        raw.forEach(function (x) { if (q.length < 24 && q.indexOf(x) < 0) q.push(x); });
      }
      q.forEach(function (x, i) {
        var sec = x.kind === "vocab" || x.kind === "kanji" ? "語彙" : x.kind === "grammar" ? "文法" : x.kind === "listen" ? "聴解" : "読解";
        x.prompt = "【" + sec + "】 " + x.prompt;
      });
      return q.slice(0, Math.min(28, Math.max(18, q.length)));
    }
    var q = [];
    units.forEach(function (u) { checkpointQuiz(u.id).slice(0, 3).forEach(function (x) { q.push(x); }); });
    shuffleInPlace(q);
    return q.slice(0, Math.min(20, Math.max(12, q.length)));
  }

  function withOptions(item) {
    if (item.options && item.options.length) return item;
    var opts = [], ans = item.answer;
    if (item.kind === "kanji") {
      var pool = (KD && KD.KANJI || []).map(function (k) { return k.meaning; });
      opts = [ans];
      while (opts.length < 4 && pool.length) {
        var m = pool[Math.floor(Math.random() * pool.length)];
        if (opts.indexOf(m) < 0) opts.push(m);
      }
    } else if ((item.kind === "vocab" || item.kind === "listen") && item.item && root.KA_VOCAB) {
      opts = root.KA_VOCAB.quizChoices(item.item, 4).map(function (o) { return o.en; });
      return Object.assign({}, item, { options: opts, answer: item.item.en });
    } else {
      opts = [ans, "—", "—", "—"];
    }
    for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
    return Object.assign({}, item, { options: opts });
  }

  // Furigana HTML: wrap kanji with ruby using parallel kana string when lengths allow; else show kana below
  function rubyHtml(kanji, kana) {
    if (!furiganaOn() || !kanji) return "<span lang='ja'>" + escape(kanji || kana || "") + "</span>";
    if (!kana || kanji === kana) return "<span lang='ja'>" + escape(kanji) + "</span>";
    return "<ruby lang='ja'>" + escape(kanji) + "<rt>" + escape(kana) + "</rt></ruby>";
  }
  function escape(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }

  var API = {
    KEY: KEY, LEVELS: PD ? PD.LEVELS : [], UNITS: PD ? PD.UNITS : [],
    syncData: syncPathData,
    load: load, save: save, furiganaOn: furiganaOn, setFurigana: setFurigana,
    levelById: levelById, unitsFor: unitsFor, unitById: unitById,
    kanjiByCh: kanjiByCh, kanjiForLevel: kanjiForLevel, grammarById: grammarById, readingById: readingById,
    markKanaDone: markKanaDone, unitPass: unitPass, levelPass: levelPass,
    isLevelUnlocked: isLevelUnlocked, isUnitUnlocked: isUnitUnlocked, proficiency: proficiency,
    checkpointQuiz: checkpointQuiz, unitWords: unitWords, levelTest: levelTest, listenQs: listenQs, withOptions: withOptions, rubyHtml: rubyHtml,
    counts: function () {
      var g = (GD && GD.GRAMMAR) || [];
      var r = (RD && RD.READINGS) || [];
      return {
        kanjiN5: kanjiForLevel("N5").length,
        kanjiN4: kanjiForLevel("N4").length,
        kanjiN3: kanjiForLevel("N3").length,
        grammar: g.length,
        grammarN5: g.filter(function (x) { return x.level === "N5"; }).length,
        grammarN4: g.filter(function (x) { return x.level === "N4"; }).length,
        grammarN3: g.filter(function (x) { return x.level === "N3"; }).length,
        readings: r.length,
        readingsN5: r.filter(function (x) { return x.level === "N5"; }).length,
        readingsN4: r.filter(function (x) { return x.level === "N4"; }).length,
        readingsN3: r.filter(function (x) { return x.level === "N3"; }).length,
        unitsN5: unitsFor("N5").length,
        unitsN4: unitsFor("N4").length,
        unitsN3: unitsFor("N3").length,
        kanjiN2: kanjiForLevel("N2").length,
        unitsN2: unitsFor("N2").length
      };
    }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.KA_PATH = API;
})(typeof window !== "undefined" ? window : this);
