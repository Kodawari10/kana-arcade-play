/* 🍵 Snack time: after a game your companion keeps one little treat.
   The first real game saves a glass of milk. Later games save a cookie, tea,
   onigiri, strawberry or pudding, and a review round saves an apple.
   The tray remembers what you've shared and which days you came back.
   Saved under kanaArcade.snack. A missing or broken value is an empty tray.
   Old saves load unchanged; scores never change. Pure logic is window.KA_SNACK. */
(function (root) {
  "use strict";
  var STORE = "kanaArcade.snack";
  var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var DAY_CAP = 14;
  var COUNT_CAP = 99;
  // Rarest first. The offer picks the first one you don't have yet.
  var MENU = [
    { id: "pudding", emoji: "🍮", jp: "プリン", en: "a pudding", line: "コンボの プリン!", hint: "A 12 combo in one game" },
    { id: "berry", emoji: "🍓", jp: "いちご", en: "a strawberry", line: "あまい!", hint: "8 hits at 80% accuracy" },
    { id: "onigiri", emoji: "🍙", jp: "おにぎり", en: "an onigiri", line: "おなかいっぱい!", hint: "Reach level 4" },
    { id: "tea", emoji: "🍵", jp: "おちゃ", en: "a cup of tea", line: "ほっとするね", hint: "Miss two, then keep going" },
    { id: "apple", emoji: "🍎", jp: "りんご", en: "a review apple", line: "よく復習したね!", hint: "Zap a kana in Review" },
    { id: "milk", emoji: "🥛", jp: "みるく", en: "a glass of milk", line: "おかえりの みるく!", hint: "Your first real game" },
    { id: "cookie", emoji: "🍪", jp: "クッキー", en: "a cookie", line: "よくきたね!", hint: "Zap a kana" }
  ];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayOk(v) { return typeof v === "string" && DAY_RE.test(v); }
  function num(v) { return typeof v === "number" && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function byId(id) { for (var i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i]; return null; }
  function present(id) {
    var m = byId(id); if (!m) return null;
    return { id: m.id, emoji: m.emoji, jp: m.jp, en: m.en, line: m.line, hint: m.hint };
  }
  function normalize(saved) {
    var src = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
    var raw = src.got && typeof src.got === "object" && !Array.isArray(src.got) ? src.got : {};
    var got = {};
    MENU.forEach(function (m) {
      var n = num(raw[m.id]);
      if (n > 0) got[m.id] = Math.min(COUNT_CAP, n);
    });
    var days = [];
    (Array.isArray(src.days) ? src.days : []).forEach(function (d) {
      if (dayOk(d) && days.indexOf(d) < 0) days.push(d);
    });
    days.sort();
    if (days.length > DAY_CAP) days = days.slice(days.length - DAY_CAP);
    return {
      got: got,
      days: days,
      lastDay: dayOk(src.lastDay) ? src.lastDay : "",
      milkDay: dayOk(src.milkDay) ? src.milkDay : ""
    };
  }
  function played(game) {
    if (!game || typeof game !== "object") return false;
    return num(game.hits) > 0 || num(game.words) > 0 || num(game.shots) > 0 || num(game.misses) > 0;
  }
  // Which snacks this game earned, rarest first. Review rounds only earn an apple.
  function candidates(game) {
    if (!played(game)) return [];
    if (game.review) return ["apple"];
    var hits = num(game.hits), shots = num(game.shots);
    if (shots < hits) shots = hits;
    var acc = shots ? Math.round(100 * hits / shots) : 0;
    var misses = num(game.misses) || Math.max(0, shots - hits);
    var list = [];
    if (num(game.combo) >= 12) list.push("pudding");
    if (acc >= 80 && hits >= 8) list.push("berry");
    if (num(game.level) >= 4) list.push("onigiri");
    if (misses >= 2 && hits >= 1) list.push("tea");
    list.push("cookie");
    return list;
  }
  // One snack for this game. The first real game of your life (and each new day until
  // you've tasted milk) is milk, so coming back is how the tray starts.
  function offer(game, saved, today) {
    var s = normalize(saved);
    var cands = candidates(game);
    if (!cands.length) return null;
    var day = dayOk(today) ? today : "";
    if (!game.review && day && !(s.got.milk > 0) && s.milkDay !== day) return present("milk");
    var fresh = cands.filter(function (id) { return !(s.got[id] > 0); });
    return present((fresh.length ? fresh : cands)[0]);
  }
  function picnic(saved, today) {
    var s = normalize(saved);
    var days = s.days.slice(-7);
    var slots = [];
    for (var i = 0; i < 7; i++) {
      var d = days[i] || "";
      slots.push({ on: !!d, today: !!d && d === today, key: d });
    }
    return { slots: slots, filled: days.length, total: 7, full: s.days.length >= 7 };
  }
  function picnicLine(p) {
    if (!p || !p.filled) return "Each cup is a day you came back.";
    if (p.full) return "Seven days of treats. いっぱい!";
    return p.filled + (p.filled === 1 ? " day" : " days") + " together. Tomorrow lights another cup.";
  }
  function accept(saved, id, today) {
    var s = normalize(saved);
    var item = present(id);
    var pic = picnic(s, dayOk(today) ? today : "");
    if (!item) return { ok: false, fresh: false, count: 0, item: null, state: s, picnic: pic };
    var had = s.got[id] || 0;
    s.got[id] = Math.min(COUNT_CAP, had + 1);
    if (dayOk(today)) {
      s.lastDay = today;
      if (id === "milk") s.milkDay = today;
      if (s.days.indexOf(today) < 0) s.days.push(today);
      s.days.sort();
      if (s.days.length > DAY_CAP) s.days = s.days.slice(s.days.length - DAY_CAP);
    }
    pic = picnic(s, dayOk(today) ? today : "");
    return { ok: true, fresh: had === 0, count: s.got[id], item: item, state: s, picnic: pic };
  }
  function tray(saved) {
    var s = normalize(saved);
    return MENU.map(function (m) {
      var n = s.got[m.id] || 0;
      return { id: m.id, emoji: m.emoji, jp: m.jp, en: m.en, line: m.line, hint: m.hint, count: n, got: n > 0 };
    });
  }
  function summary(saved) {
    var t = tray(saved);
    var n = t.filter(function (x) { return x.got; }).length;
    var line = n === 0 ? "No snacks yet. Play a game and one will be waiting." : (n + " of " + t.length + " snacks saved");
    return { have: n, total: t.length, line: line };
  }
  function cardCopy(item, fresh) {
    if (!item) return "";
    return fresh ? (item.en + " · " + item.line) : (item.en + " · また おいしい!");
  }
  function nomText(item, fresh, count) {
    if (!item) return "";
    if (fresh) return "おいしい! あたらしい " + item.emoji;
    var n = num(count) || 1;
    return "おいしい! " + item.emoji + " ×" + n;
  }
  var api = {
    MENU: MENU, STORE: STORE, dayKey: dayKey, dayOk: dayOk, byId: byId, normalize: normalize,
    candidates: candidates, offer: offer, accept: accept, picnic: picnic, picnicLine: picnicLine,
    tray: tray, summary: summary, cardCopy: cardCopy, nomText: nomText
  };
  root.KA_SNACK = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function read() { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function write(state) { try { localStorage.setItem(STORE, JSON.stringify(normalize(state))); } catch (e) {} }
  function isOpen() { var s = $("snackScreen"); return !!(s && !s.classList.contains("hidden")); }
  function paintBtn() {
    var b = $("snackBtn"); if (!b) return;
    var s = summary(read());
    b.title = s.have ? (s.line) : "Snack tray: treats from your games";
  }
  function render() {
    var today = dayKey(new Date()), saved = read(), pic = picnic(saved, today), sum = summary(saved);
    var box = $("snackPicnic");
    if (box) {
      box.innerHTML = pic.slots.map(function (slot) {
        return '<span class="snackCup' + (slot.on ? " on" : "") + (slot.today ? " today" : "") + '" aria-hidden="true">' + (slot.on ? "🍵" : "◌") + "</span>";
      }).join("");
      box.setAttribute("aria-label", picnicLine(pic));
    }
    var pt = $("snackPicnicText"); if (pt) pt.textContent = picnicLine(pic);
    var sub = $("snackSub"); if (sub) sub.textContent = sum.line;
    var grid = $("snackGrid");
    if (grid) {
      grid.innerHTML = tray(saved).map(function (t) {
        var label = t.got
          ? (t.emoji + " " + t.jp + ", shared " + t.count + (t.count === 1 ? " time" : " times"))
          : (t.jp + ", still to taste. " + t.hint);
        return '<div class="snackTile' + (t.got ? " got" : " wait") + '" role="listitem" aria-label="' + esc(label) + '">' +
          '<span class="snackEmoji" aria-hidden="true">' + t.emoji + "</span>" +
          '<b lang="ja">' + esc(t.jp) + "</b>" +
          "<small>" + (t.got ? ("×" + t.count + " · " + esc(t.line)) : ("Still to taste · " + esc(t.hint))) + "</small></div>";
      }).join("");
    }
    paintBtn();
  }
  function open() {
    if (isOpen()) return;
    render();
    $("snackScreen").classList.remove("hidden");
    var b = $("snackBack"); if (b && b.focus) b.focus();
  }
  function close() {
    if (!isOpen()) return;
    $("snackScreen").classList.add("hidden");
    var b = $("snackBtn");
    if (b && b.offsetParent !== null && b.focus) b.focus();
  }
  function onGame(ev) {
    var card = $("overSnack"); if (!card) return;
    var nom = $("snackNom");
    if (nom) { nom.textContent = ""; nom.classList.add("hidden"); }
    card.classList.remove("nom");
    var today = dayKey(new Date());
    var item = offer(ev.detail || {}, read(), today);
    if (!item) { card.classList.add("hidden"); card.dataset.id = ""; return; }
    var res = accept(read(), item.id, today);
    if (!res.ok) { card.classList.add("hidden"); return; }
    write(res.state);
    card.dataset.id = item.id;
    card.dataset.fresh = res.fresh ? "1" : "0";
    card.dataset.count = String(res.count);
    if ($("snackEmoji")) $("snackEmoji").textContent = item.emoji;
    if ($("snackJp")) $("snackJp").textContent = item.jp;
    if ($("snackEn")) $("snackEn").textContent = cardCopy(item, res.fresh);
    card.setAttribute("aria-label", item.emoji + " " + item.jp + ", " + item.en + ". Tap to share it with your companion");
    card.classList.remove("hidden");
    paintBtn();
    try { root.dispatchEvent(new CustomEvent("ka:snackgot", { detail: { id: item.id, fresh: res.fresh, count: res.count } })); } catch (e) {}
  }
  function share() {
    var card = $("overSnack"); if (!card || card.classList.contains("hidden")) return;
    var item = byId(card.dataset.id); if (!item) return;
    card.classList.add("nom");
    var nom = $("snackNom");
    if (nom) { nom.textContent = nomText(item, card.dataset.fresh === "1", +card.dataset.count || 1); nom.classList.remove("hidden"); }
    try { root.dispatchEvent(new CustomEvent("ka:snacknom", { detail: { id: item.id } })); } catch (e) {}
  }
  function boot() {
    if (!$("snackScreen") || !$("overSnack")) return;
    paintBtn();
    $("overSnack").addEventListener("click", share);
    if ($("snackBtn")) $("snackBtn").addEventListener("click", open);
    if ($("snackBack")) $("snackBack").addEventListener("click", close);
    root.addEventListener("ka:snack", onGame);
    root.addEventListener("keydown", function (ev) {
      if (!isOpen() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopImmediatePropagation(); close(); return; }
      ev.stopImmediatePropagation();
    }, true);
  }
  api.isOpen = isOpen;
  api.open = open;
  api.close = close;
  api.render = render;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
