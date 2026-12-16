// 📝 A word for every kana: one easy everyday word that uses each basic kana, so learners see it in a
// real word. Hiragana get Japanese words; katakana get words borrowed from other languages, the way
// katakana is really used. を only appears as a particle, so it gets a tiny phrase. Pure logic (no DOM).
// of(ch) gives { w, ro, en, e } or null (voiced kana and ヲ have none).
(function (root) {
  var W = {
    "あ": ["あめ", "ame", "rain", "☔"], "い": ["いぬ", "inu", "dog", "🐶"], "う": ["うさぎ", "usagi", "rabbit", "🐰"],
    "え": ["えんぴつ", "enpitsu", "pencil", "✏️"], "お": ["おにぎり", "onigiri", "rice ball", "🍙"],
    "か": ["かさ", "kasa", "umbrella", "☂️"], "き": ["きつね", "kitsune", "fox", "🦊"], "く": ["くま", "kuma", "bear", "🐻"],
    "け": ["けいと", "keito", "knitting yarn", "🧶"], "こ": ["こおり", "kōri", "ice", "🧊"],
    "さ": ["さかな", "sakana", "fish", "🐟"], "し": ["しか", "shika", "deer", "🦌"], "す": ["すし", "sushi", "sushi", "🍣"],
    "せ": ["せんせい", "sensei", "teacher", "🧑‍🏫"], "そ": ["そら", "sora", "sky", "🌤️"],
    "た": ["たまご", "tamago", "egg", "🥚"], "ち": ["ちず", "chizu", "map", "🗺️"], "つ": ["つき", "tsuki", "moon", "🌙"],
    "て": ["て", "te", "hand", "✋"], "と": ["とり", "tori", "bird", "🐦"],
    "な": ["なす", "nasu", "eggplant", "🍆"], "に": ["にんじん", "ninjin", "carrot", "🥕"], "ぬ": ["ぬいぐるみ", "nuigurumi", "cuddly toy", "🧸"],
    "ね": ["ねこ", "neko", "cat", "🐱"], "の": ["のみもの", "nomimono", "drink", "🥤"],
    "は": ["はな", "hana", "flower", "🌸"], "ひ": ["ひこうき", "hikōki", "airplane", "✈️"], "ふ": ["ふね", "fune", "boat", "⛵"],
    "へ": ["へび", "hebi", "snake", "🐍"], "ほ": ["ほし", "hoshi", "star", "⭐"],
    "ま": ["まど", "mado", "window", "🪟"], "み": ["みかん", "mikan", "mandarin orange", "🍊"], "む": ["むし", "mushi", "bug", "🐛"],
    "め": ["めがね", "megane", "glasses", "👓"], "も": ["もも", "momo", "peach", "🍑"],
    "や": ["やま", "yama", "mountain", "⛰️"], "ゆ": ["ゆき", "yuki", "snow", "❄️"], "よ": ["よる", "yoru", "night", "🌃"],
    "ら": ["らくだ", "rakuda", "camel", "🐫"], "り": ["りんご", "ringo", "apple", "🍎"], "る": ["くるま", "kuruma", "car", "🚗"],
    "れ": ["れっしゃ", "ressha", "train", "🚆"], "ろ": ["ろうそく", "rōsoku", "candle", "🕯️"],
    "わ": ["わに", "wani", "crocodile", "🐊"], "を": ["みずをのむ", "mizu o nomu", "drink water", "💧"], "ん": ["きりん", "kirin", "giraffe", "🦒"],
    "ア": ["アイス", "aisu", "ice cream", "🍨"], "イ": ["イヤホン", "iyahon", "earphones", "🎧"], "ウ": ["ウインク", "uinku", "wink", "😉"],
    "エ": ["エレベーター", "erebētā", "elevator", "🛗"], "オ": ["オレンジ", "orenji", "orange", "🍊"],
    "カ": ["カメラ", "kamera", "camera", "📷"], "キ": ["キウイ", "kiui", "kiwi fruit", "🥝"], "ク": ["クッキー", "kukkī", "cookie", "🍪"],
    "ケ": ["ケーキ", "kēki", "cake", "🍰"], "コ": ["コアラ", "koara", "koala", "🐨"],
    "サ": ["サッカー", "sakkā", "soccer", "⚽"], "シ": ["シャツ", "shatsu", "shirt", "👕"], "ス": ["スプーン", "supūn", "spoon", "🥄"],
    "セ": ["セーター", "sētā", "sweater", "🧶"], "ソ": ["ソファ", "sofa", "sofa", "🛋️"],
    "タ": ["タクシー", "takushī", "taxi", "🚕"], "チ": ["チーズ", "chīzu", "cheese", "🧀"], "ツ": ["ツナ", "tsuna", "tuna", "🐟"],
    "テ": ["テレビ", "terebi", "TV", "📺"], "ト": ["トマト", "tomato", "tomato", "🍅"],
    "ナ": ["バナナ", "banana", "banana", "🍌"], "ニ": ["ニュース", "nyūsu", "news", "📰"], "ヌ": ["ヌードル", "nūdoru", "noodles", "🍜"],
    "ネ": ["ネクタイ", "nekutai", "necktie", "👔"], "ノ": ["ノート", "nōto", "notebook", "📓"],
    "ハ": ["ハンバーガー", "hanbāgā", "hamburger", "🍔"], "ヒ": ["ヒーロー", "hīrō", "hero", "🦸"], "フ": ["フォーク", "fōku", "fork", "🍴"],
    "ヘ": ["ヘリコプター", "herikoputā", "helicopter", "🚁"], "ホ": ["ホテル", "hoteru", "hotel", "🏨"],
    "マ": ["マスク", "masuku", "face mask", "😷"], "ミ": ["ミルク", "miruku", "milk", "🥛"], "ム": ["ゲーム", "gēmu", "game", "🎮"],
    "メ": ["メロン", "meron", "melon", "🍈"], "モ": ["メモ", "memo", "memo", "📝"],
    "ヤ": ["タイヤ", "taiya", "tire", "🛞"], "ユ": ["ユーフォー", "yūfō", "UFO", "🛸"], "ヨ": ["ヨーグルト", "yōguruto", "yogurt", "🥣"],
    "ラ": ["ライオン", "raion", "lion", "🦁"], "リ": ["リボン", "ribon", "ribbon", "🎀"], "ル": ["ルビー", "rubī", "ruby", "💎"],
    "レ": ["レモン", "remon", "lemon", "🍋"], "ロ": ["ロボット", "robotto", "robot", "🤖"],
    "ワ": ["ワッフル", "waffuru", "waffle", "🧇"], "ン": ["パン", "pan", "bread", "🍞"]
  };
  function of(ch) {
    var r = ch && ch.length === 1 && W[ch]; if (!r) return null;
    return { w: r[0], ro: r[1], en: r[2], e: r[3] };
  }
  var api = { of: of, all: function () { return Object.keys(W); } };
  root.KA_KANAWORD = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
