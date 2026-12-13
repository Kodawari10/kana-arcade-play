// 📜 Kana roots: which kanji each kana grew from. Hiragana are fast, flowing (cursive) versions of a whole
// kanji; katakana are mostly a piece of a kanji. Pure logic (no DOM). of(ch) gives { k, from, maybe, base }.
// Voiced kana borrow the plain kana's root (が → か → 加). Roots follow the standard charts (Wikipedia
// "Hiragana"/"Katakana" origin tables); kana whose root scholars still argue about are marked maybe.
(function (root) {
  var H = "あ安い以う宇え衣お於か加き幾く久け計こ己さ左し之す寸せ世そ曽た太ち知つ川て天と止な奈に仁ぬ奴ね祢の乃" +
          "は波ひ比ふ不へ部ほ保ま末み美む武め女も毛や也ゆ由よ与ら良り利る留れ礼ろ呂わ和を遠ん无";
  var K = "ア阿イ伊ウ宇エ江オ於カ加キ幾ク久ケ介コ己サ散シ之ス須セ世ソ曽タ多チ千ツ州テ天ト止ナ奈ニ二ヌ奴ネ祢ノ乃" +
          "ハ八ヒ比フ不ヘ部ホ保マ末ミ三ム牟メ女モ毛ヤ也ユ由ヨ与ラ良リ利ル流レ礼ロ呂ワ和ヲ乎ン尓";
  var MAYBE = "つキケツトユワン"; // more than one idea about where these came from
  var MAP = {};
  function load(s, script) { for (var i = 0; i < s.length; i += 2) MAP[s[i]] = { k: s[i + 1], script: script }; }
  load(H, "hiragana"); load(K, "katakana");
  function baseOf(ch) {
    if (!ch || ch.length !== 1 || MAP[ch]) return "";
    var d = ch.normalize ? ch.normalize("NFD") : ch;
    return d.length === 2 && MAP[d[0]] ? d[0] : "";
  }
  function of(ch) {
    if (!ch || ch.length !== 1) return null;
    var b = baseOf(ch), key = b || ch, m = MAP[key];
    if (!m) return null;
    return { k: m.k, from: key, base: b, script: m.script, maybe: MAYBE.indexOf(key) >= 0 };
  }
  function text(ch) {
    var o = of(ch); if (!o) return "";
    var how = o.script === "hiragana" ? "written fast and flowing" : "made simpler";
    return (o.base ? "like " + o.base + ": " : "") + o.from + (o.maybe ? " probably comes from the kanji " : " comes from the kanji ") + o.k +
      " (" + how + (o.maybe ? "; there are other ideas too" : "") + ")";
  }
  var API = { of: of, text: text, baseOf: baseOf, all: function () { return Object.keys(MAP); } };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.KA_ORIGIN = API;
})(this);
