"""Convert a Google Takeout YouTube Music watch-history.json into an
Audioscrobbler (.scrobbler.log) file importable by ListenBrainz."""
import csv
import json
import re
import sys
from datetime import datetime

SKIP_GAP = 30  # seconds: a play followed by another within this delay counts as skipped

SUFFIX_RE = re.compile(
    r"\s*[\(\[【]?\s*(official\s*(music\s*)?(video|audio|mv|m/v|lyric video|visualizer)|"
    r"lyric video|lyrics?|m/v|mv|music video|visualizer|audio|4k|hd)\s*[\)\]】]?\s*$",
    re.I,
)
PREFIX_RE = re.compile(r"^\s*\[[^\]]*\]\s*")  # e.g. "[STATION] "
QUOTED_RE = re.compile(r"^(?P<artist>.+?)\s*['‘’\"“”「『](?P<title>[^'‘’\"“”」』]+)['‘’\"“”」』]")
PAREN_HANGUL_RE = re.compile(r"\s*\([^)]*[ㄱ-힝぀-ヿ一-鿿][^)]*\)")


def clean_title(t):
    prev = None
    while prev != t:
        prev = t
        t = SUFFIX_RE.sub("", t).strip(" -|/")
    return t.strip()


def clean_channel(name):
    name = re.sub(r"VEVO$", "", name).strip()
    name = re.sub(r"\s+(official|Official|OFFICIAL)$", "", name).strip()
    return name


LATIN = re.compile(r"[A-Za-zÀ-ÿ]")
QUOTES = "'‘’\"“”「」『』"
COVER_RE = re.compile(r"^(?P<song>.+?)\s*[\(\[]?\s*cover\s+by\s+(?P<artist>[^\)\]|]+)", re.I)
KNOWN = {}  # lowercase -> canonical artist spelling (from official "Topic" channels)


def split_parens(a):
    """Split top-level (...) groups from the rest, handling nesting."""
    depth, out, groups, cur = 0, [], [], []
    for ch in a:
        if ch == "(":
            if depth:
                cur.append(ch)
            depth += 1
        elif ch == ")" and depth:
            depth -= 1
            if depth:
                cur.append(ch)
            else:
                groups.append("".join(cur)); cur = []
        elif depth:
            cur.append(ch)
        else:
            out.append(ch)
    return groups, re.sub(r"\s+", " ", "".join(out)).strip()


def strip_quoted(b):
    b = b.strip()
    if b and b[0] in QUOTES:
        m = re.match(r"^.([^" + QUOTES + r"]+).", b)
        if m:
            return m.group(1)
    return b.strip(QUOTES + " ")


def normalize_artist(a):
    a = re.sub(r"^\d{6}\s+", "", a).strip(" -|/" + QUOTES)
    inside, outside = split_parens(a)
    if not LATIN.search(outside):
        latin_inside = [x for x in inside if LATIN.search(x)]
        if latin_inside:
            outside = latin_inside[0].strip()
    if LATIN.search(outside):
        outside = " ".join(tok for tok in outside.split() if LATIN.search(tok) or not re.search(r"[ㄱ-힝぀-ヿ一-鿿]", tok))
    outside = outside.strip(" -|/") or a
    return KNOWN.get(outside.lower(), outside)


def parse_video(channel, title):
    """Best-effort artist/title for non-'Topic' channels (music videos, covers...)."""
    t = PREFIX_RE.sub("", title).strip()
    t = re.split(r"\s+\|\s+", t)[0]
    m = COVER_RE.match(t)
    if m:
        song = m.group("song").strip(" -" + QUOTES)
        if " - " in song:
            song = song.split(" - ", 1)[1]
        return normalize_artist(m.group("artist")), clean_title(song.strip(QUOTES + " "))
    if " - " in t and not any(q in t.split(" - ", 1)[0] for q in QUOTES):
        a, b = t.split(" - ", 1)
        if a.strip() and len(a) <= 60:
            return normalize_artist(a), clean_title(strip_quoted(b))
    m = QUOTED_RE.match(t)
    if m and m.group("artist").strip(" " + QUOTES):
        return normalize_artist(m.group("artist")), clean_title(m.group("title"))
    return normalize_artist(clean_channel(channel)), clean_title(t)


def sanitize(s):
    return re.sub(r"[\t\r\n]+", " ", s).strip()


def main(src, dst):
    data = json.load(open(src, encoding="utf-8"))
    for e in data:
        if e.get("subtitles") and e["subtitles"][0]["name"].endswith(" - Topic"):
            name = e["subtitles"][0]["name"][: -len(" - Topic")]
            KNOWN.setdefault(name.lower(), name)
    plays = []
    for e in data:
        if e.get("header", "").replace("\xa0", " ") != "YouTube Music" or not e.get("subtitles"):
            continue
        title = re.sub(r"^(Vous avez regardé|Watched)\s+", "", e["title"])
        channel = e["subtitles"][0]["name"]
        if channel.endswith(" - Topic"):
            artist, track, kind = channel[: -len(" - Topic")], title, "topic"
        else:
            (artist, track), kind = parse_video(channel, title), "video"
        ts = int(datetime.fromisoformat(e["time"].replace("Z", "+00:00")).timestamp())
        if artist and track:
            plays.append((ts, sanitize(artist), sanitize(track), kind))
    plays.sort()

    kept, skipped = [], 0
    for i, p in enumerate(plays):
        if i + 1 < len(plays) and plays[i + 1][0] - p[0] < SKIP_GAP:
            skipped += 1
            continue
        kept.append(p)

    with open(dst, "w", encoding="utf-8", newline="") as f:
        f.write("#AUDIOSCROBBLER/1.1\n#TZ/UTC\n#CLIENT/YouTube Music (Google Takeout)\n")
        w = csv.writer(f, delimiter="\t", quoting=csv.QUOTE_ALL, lineterminator="\n")
        for ts, artist, track, _ in kept:
            w.writerow([artist, "", track, "", "", "L", ts, ""])

    print(f"plays={len(plays)} skipped={skipped} kept={len(kept)}")
    print("topic", sum(1 for p in kept if p[3] == "topic"), "video", sum(1 for p in kept if p[3] == "video"))
    print("range", datetime.utcfromtimestamp(kept[0][0]), datetime.utcfromtimestamp(kept[-1][0]))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
