// Musique regardée dans l'application YouTube (pas YouTube Music) : clips, fancams, passages en émission,
// chansons des chaînes « - Topic ». Tirée de l'historique Google Takeout (watch-history.json), figée dans
// data/youtube.json ; un nouvel export n'ajoute que les vidéos plus récentes (sync/add-youtube.js).
// Ligne de data/youtube.json : [début (s), artiste, chanson, genre, chaîne] ;
// genre : f fancam, c clip, e émission, t chanson « Topic ».

const MIN_PLAYS = 10; // artiste reconnu : écouté au moins 10 fois sur le site
const SKIPPED = 30; // vidéo quittée : la suivante commence moins de 30 s après
const IGNORED_CHANNELS = new Set(["Fancam Bot"]); // demandé par Sayyll le 2026-12-03

function norm(s) {
  return String(s ?? "")
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const WORD = /[\p{L}\p{N}_]/u;
// Le mot de longueur `length` à la position `i` de `text` est entier (rien de collé avant ni après).
const wholeAt = (text, i, length) => !WORD.test(text[i - 1] || " ") && !WORD.test(text[i + length] || " ");
// `word` apparaît dans `text` comme un mot entier (déjà normalisés).
function hasWord(text, word) {
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) if (wholeAt(text, i, word.length)) return true;
  return false;
}

// Noms d'artistes trop courants pour être cherchés dans un titre de vidéo.
const STOP = new Set(["music", "live", "video", "official", "kpop", "k-pop", "dance", "remix", "intro", "outro", "love", "the show", "you", "me", "it", "her", "him", "one", "bad", "who", "now", "go", "boy", "girl"]);

// Fichier des écoutes (v2) → artistes reconnus : nom normalisé → { name, tracks : titre normalisé → titre }.
export function catalogOf(json) {
  const plays = new Map();
  const tracksOf = new Map();
  for (const ti of json.k) {
    const [title, artists] = json.tracks[ti];
    for (const a of artists) plays.set(a, (plays.get(a) || 0) + 1);
    if (!tracksOf.has(artists[0])) tracksOf.set(artists[0], new Map());
    tracksOf.get(artists[0]).set(norm(title), title);
  }
  const best = new Map(); // nom normalisé → index de l'artiste le plus écouté
  json.artists.forEach(([name], i) => {
    const n = norm(name);
    if ((plays.get(i) || 0) < MIN_PLAYS || name.length < 3 || STOP.has(n)) return;
    if (!best.has(n) || plays.get(i) > plays.get(best.get(n))) best.set(n, i);
  });
  const artists = new Map();
  for (const [n, i] of best) artists.set(n, { name: json.artists[i][0], tracks: tracksOf.get(i) || new Map() });
  return { artists };
}

// Noms coréens des groupes et de leurs membres, quand le titre ne donne pas le nom latin.
const ALIASES = {
  aespa: "에스파 카리나 윈터 지젤 닝닝",
  "le sserafim": "르세라핌 김채원 채원 사쿠라 허윤진 윤진 카즈하 홍은채 은채",
  babymonster: "베이비몬스터 베몬 루카 파리타 아현 라미 로라 치키타",
  hearts2hearts: "하츠투하츠 카르멘 유하 스텔라 주은 에이나 예온",
  meovv: "미야오 수인 가원 나린 엘라",
  ive: "아이브 안유진 가을 장원영 원영 리즈 이서",
  newjeans: "뉴진스 민지 하니 다니엘 해린 혜인",
  "kiss of life": "키스오브라이프 쥴리 나띠 벨",
  "i-dle": "아이들 미연 민니 소연 우기 슈화",
  illit: "아일릿",
  itzy: "있지",
  twice: "트와이스",
  blackpink: "블랙핑크",
  "red velvet": "레드벨벳",
  nmixx: "엔믹스",
  "h1-key": "하이키",
  kiiikiii: "키키",
  fromis_9: "프로미스나인",
  katseye: "캣츠아이",
  stayc: "스테이씨",
  kep1er: "케플러",
  triples: "트리플에스",
  izna: "이즈나",
  "say my name": "세이마이네임",
};
// Mots coréens fréquents dans les titres qui ne sont pas des noms d'artistes.
const GENERIC = new Set(["직캠", "세로직캠", "풀캠", "페이스캠", "안방1열", "뮤직뱅크", "인기가요", "엠카운트다운", "음악중심", "쇼챔피언", "더쇼", "방송", "무대", "교차편집", "스페셜", "컴백", "데뷔", "최초", "공개", "고화질", "뮤비", "티저", "챌린지", "연습", "안무", "라이브", "콘서트", "직캠4K", "단독", "가사", "주간아이돌", "아이돌", "스튜디오", "킬링보이스", "에스엠"]);
const HANGUL = /[가-힣]{2,}/g;

const QUOTE = /['‘’"“”「『]([^'‘’"“”」』]{1,70})['‘’"“”」』]/gu;
const MV = /^【[^】]+】|\bm\/?v\b|music video|official video|performance video|special video|lyric video|visuali[sz]er|official audio|뮤직비디오|live clip|performance film|track video|dance practice|안무 연습|안무영상|choreography video/iu;
const FAN = /fancam|fan cam|직캠|facecam|페이스캠|focus|full ?cam|풀캠/iu;
const SHOW = /music ?bank|뮤직뱅크|inkigayo|인기가요|m ?countdown|엠카운트다운|music ?core|음악중심|show champion|쇼챔피언|the show|더쇼|studio choom|스튜디오 춤|it'?s live|killing voice|킬링보이스|sea of hope|\bmama\b|mma20|gayo daejeon|가요대전|가요대축제|가요제|golden disc|seoul music award|kcon|move to performance|be original|dingo/iu;
const SHOW_CHANNEL = /^(kbs kpop|kbs world tv|sbskpop x inkigayo|sbs kpop|mbckpop|mnet k-pop|m2|all the k-pop|the k-pop|1thek|studio choom|it's live|dingo music|mbc kpop)/iu;
const LABEL_CHANNEL = /^(smtown|hybe labels|jyp entertainment|ygentertainment|yg entertainment|starshipte|stone music entertainment|1thek.*|warner music korea|kakao m|the black label|ador|belift lab|source music|cube entertainment|rbw official|wakeone|genie music)$/iu;
const NOT_SONG = /interview|winner|ceremony|behind|making|reaction|vlog|challenge|챌린지|teaser|티저|trailer|preview|spoiler|countdown live|unboxing|weekly|episode|ep\.\s*\d|#shorts?\b|shorts|moment|reacts?|tiktok/iu;
const COVER = /cover/iu;
const TOPIC = /\s*-\s*Topic$/u;
const WATCHED = /^(Vous avez regardé|Watched)\s+/u;

const quotes = (title) => [...title.matchAll(QUOTE)].map((m) => m[1].trim());

// Éléments de watch-history.json → [[début (s), artiste, chanson, genre, chaîne]], du plus ancien au plus récent.
export function youtubeListens(items, catalog) {
  const names = [...catalog.artists.keys()];
  // Noms d'artistes du texte, dans l'ordre où ils sont écrits ; à une même place, le plus long
  // (« (g)i-dle » plutôt que « i-dle »), et un nom déjà lu n'est pas relu dans un autre.
  const latinIn = (text) => {
    const t = norm(text);
    const hits = [];
    for (const n of names) {
      for (let i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + 1)) if (wholeAt(t, i, n.length)) hits.push([i, n]);
    }
    hits.sort((a, b) => a[0] - b[0] || b[1].length - a[1].length);
    const out = [];
    let end = 0;
    for (const [i, n] of hits) {
      if (i < end) continue;
      out.push(n);
      end = i + n.length;
    }
    return out;
  };

  const watched = items
    .filter((i) => WATCHED.test(i.title || ""))
    .map((i) => ({ ...i, at: Date.parse(i.time) / 1000 }))
    .sort((a, b) => a.at - b.at);
  const videos = watched
    .map((i, n) => ({
      at: i.at,
      skipped: n + 1 < watched.length && watched[n + 1].at - i.at < SKIPPED,
      header: i.header,
      channel: i.subtitles?.[0]?.name,
      title: i.title.replace(WATCHED, ""),
    }))
    .filter((v) => v.header === "YouTube" && v.channel);

  // Alias appris : un mot coréen qui va avec le même nom latin dans au moins 3 titres (60 % des fois).
  const alias = new Map();
  const together = new Map();
  const seen = new Map();
  for (const v of videos) {
    const latin = new Set(latinIn(`${v.title} ${v.channel}`));
    for (const word of new Set(v.title.match(HANGUL) || [])) {
      seen.set(word, (seen.get(word) || 0) + 1);
      if (!together.has(word)) together.set(word, new Map());
      for (const l of latin) together.get(word).set(l, (together.get(word).get(l) || 0) + 1);
    }
  }
  for (const [word, counts] of together) {
    if (GENERIC.has(word) || !counts.size) continue;
    const [latin, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (n >= 3 && n / seen.get(word) >= 0.6) alias.set(word, latin);
  }
  for (const [latin, words] of Object.entries(ALIASES)) {
    if (catalog.artists.has(latin)) for (const w of words.split(" ")) alias.set(w, latin);
  }

  // Chanson de la vidéo pour cet artiste : [titre, connu du site ?].
  const songOf = (title, artist) => {
    const known = artist.tracks;
    for (const q of quotes(title)) if (known.has(norm(q))) return [known.get(norm(q)), true];
    const t = norm(title);
    let best = null;
    for (const [k, v] of known) {
      if (k.length >= 3 && t.includes(k) && hasWord(t, k) && (!best || k.length > norm(best).length)) best = v;
    }
    if (best) return [best, true];
    const q = quotes(title).find((x) => !/^(\d+|s|t)$/u.test(x));
    return q ? [q, false] : [null, false];
  };
  const artistOf = (title, channel) => {
    const found = [];
    const hangul = (title.match(HANGUL) || []).filter((w) => alias.has(w)).map((w) => alias.get(w));
    for (const l of [...latinIn(title), ...latinIn(channel.replace(TOPIC, "")), ...hangul]) if (!found.includes(l)) found.push(l);
    const hit = found.find((l) => songOf(title, catalog.artists.get(l))[1]) ?? found[0];
    return hit ? catalog.artists.get(hit) : null;
  };

  const out = [];
  for (const v of videos) {
    const { title, channel } = v;
    if (IGNORED_CHANNELS.has(channel)) continue;
    const topic = channel.endsWith("- Topic");
    const fan = FAN.test(title) || FAN.test(channel);
    const show = SHOW.test(title) || SHOW_CHANNEL.test(channel);
    const label = LABEL_CHANNEL.test(channel);
    const artist = artistOf(title, channel);
    const own = artist && (norm(channel) === norm(artist.name) || norm(channel.replace(/\s*[([].*?[)\]]/gu, "")) === norm(artist.name));
    if (!(topic || fan || show || label || own)) continue;
    const kind = topic ? "t" : fan ? "f" : show ? "e" : "c";
    let name, song;
    if (topic) {
      name = channel.replace(TOPIC, "");
      song = title;
    } else {
      if (!artist) continue;
      name = artist.name;
      [song] = songOf(title, artist);
    }
    if (!topic && NOT_SONG.test(title)) continue;
    if (v.skipped || (kind === "c" && !MV.test(title)) || COVER.test(title) || !song) continue;
    out.push([Math.floor(v.at), name, song, kind, channel]);
  }
  return out;
}

// Ajoute à l'historique figé les écoutes d'un nouvel export plus récentes que sa dernière.
export function appendYoutube(frozen, listens) {
  const last = frozen.length ? frozen[frozen.length - 1][0] : -Infinity;
  const fresh = listens.filter((l) => l[0] > last).sort((a, b) => a[0] - b[0]);
  return { listens: [...frozen, ...fresh], added: fresh.length };
}
