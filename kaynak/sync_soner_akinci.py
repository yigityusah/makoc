"""Sync Soner Akıncı's public 2027 VDK video metadata; never reorder saved refs."""
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

from sync_kenan_kara import get, norm, NS, VID

ROOT = Path(__file__).resolve().parent.parent
OVERLAY = ROOT / "live-soner-2027.json"
SOURCE = "aytmat-soner-2027-v"
PLAYLIST = "PLVTVRAtCWOQU"
CHANNEL = "UCWOLwO_Hu8MFr8FbHMhvvVA"
YOUTUBE = "https://www.youtube.com"
DAY_ONLY = {1, 2, 10, 14, 18, 20, 30, 32, 34, 36, 38, 39, 40, 41, 45, 52, 53, 54, 59}
KEYS = [(d, n) for d in range(1, 61) for n in ((1,) if d in DAY_ONLY else (1, 2))]
TOPICS = [(3, "Polinomlar", "polinomlar"), (6, "2. Dereceden Denklemler", r"(?:ii|2)\.? *dereceden denklemler"),
          (7, "Karmaşık Sayılar", "karmasik sayilar"), (10, "Parabol", "parabol"),
          (13, "Eşitsizlikler", "esitsizlikler"), (16, "Fonksiyonlar", "fonksiyon(?:lar)?"),
          (27, "Trigonometri", "trigonometri"), (32, "Logaritma", "logaritma"),
          (36, "Diziler", "diziler"), (41, "Limit", "limit"), (50, "Türev", "turev"),
          (60, "İntegral", "integral")]


def title_key(title):
    parts = [p.strip() for p in norm(title).split("|")]
    if len(parts) != 3 or parts[2] != "60 gunde ayt matematik kampi 2027":
        return None
    m = re.fullmatch(r"(\d{1,2})\s*\.\s*gun(?:\s*(\d)\s*\.\s*ders)?", parts[1])
    if not m:
        return None
    day, lesson = int(m[1]), int(m[2] or 1)
    if (day, lesson) not in KEYS or (not m[2] and day not in DAY_ONLY):
        return None
    _, topic, pattern = next(t for t in TOPICS if day <= t[0])
    return (day, lesson, topic) if re.fullmatch(pattern, parts[0]) else None


def nested(obj, key):
    if isinstance(obj, dict):
        for k, val in obj.items():
            if k == key:
                yield val
            yield from nested(val, key)
    elif isinstance(obj, list):
        for val in obj:
            yield from nested(val, key)


def seconds(text):
    if not isinstance(text, str) or not re.fullmatch(r"(?:\d+:)?\d{1,2}:\d{2}", text):
        return 0
    parts = [int(p) for p in text.split(":")]
    if any(p >= 60 for p in parts[1:]):
        return 0
    return sum(s * (60 ** i) for i, s in enumerate(reversed(parts)))


def extract_json(html, name):
    m = re.search(r"\b" + re.escape(name) + r"\s*=\s*", html)
    if not m:
        raise ValueError(f"YouTube did not return {name}")
    return json.JSONDecoder().raw_decode(html[m.end():])[0]


def playlist_rows(html):
    data = extract_json(html, "ytInitialData")
    meta = data.get("metadata", {}).get("playlistMetadataRenderer", {})
    urls = [str(meta.get(k, "")) for k in ("androidAppindexingLink", "iosAppindexingLink")]
    if not any(u.endswith("list=" + PLAYLIST) for u in urls):
        raise ValueError("Unexpected YouTube playlist")
    contents = data.get("contents", {})
    for z in nested(contents, "lockupViewModel"):
        label = next(nested(z.get("metadata", {}), "title"), {})
        badges = nested(z.get("contentImage", {}), "thumbnailBadgeViewModel")
        duration = next((n for b in badges if (n := seconds(b.get("text")))), 0)
        yield z.get("contentId"), label.get("content", ""), duration
    for z in nested(contents, "playlistVideoRenderer"):
        title = z.get("title", {})
        yield z.get("videoId"), title.get("simpleText") or "".join(
            r.get("text", "") for r in title.get("runs", [])), seconds(z.get("lengthText", {}).get("simpleText"))


def feed_rows(xml):
    root = ET.fromstring(xml)
    if root.findtext("y:channelId", namespaces=NS) not in (CHANNEL, CHANNEL[2:]):
        raise ValueError("Unexpected YouTube channel")
    for e in root.findall("a:entry", NS):
        if e.findtext("y:channelId", namespaces=NS) == CHANNEL:
            yield e.findtext("y:videoId", namespaces=NS), e.findtext("a:title", namespaces=NS), 0


def watch_duration(html, vid, expected):
    data = extract_json(html, "ytInitialPlayerResponse")
    v = data.get("videoDetails", {})
    if (data.get("playabilityStatus", {}).get("status") != "OK" or v.get("videoId") != vid
            or v.get("channelId") != CHANNEL or v.get("isLiveContent") or v.get("isUpcoming")
            or title_key(v.get("title", "")) != expected):
        return 0
    return int(v.get("lengthSeconds") or 0)


def appended(old, entries, watch):
    pending = {}
    known = {row[4] for row in old}
    for vid, title, sec in entries:
        if not isinstance(vid, str) or not VID.fullmatch(vid) or vid in known:
            continue
        key = title_key(title or "")
        if key:
            opts = pending.setdefault(key[:2], {})
            opts[vid] = (key, max(sec, opts.get(vid, (None, 0))[1]))
    rows = list(old)
    for day, lesson in KEYS[len(old):]:
        opts = pending.get((day, lesson), {})
        if len(opts) != 1:
            if opts or any(k > (day, lesson) for k in pending):
                print(f"Waiting for one verified entry: day {day}, lesson {lesson}")
            break
        vid, (key, sec) = next(iter(opts.items()))
        if not sec:
            sec = watch(vid, key)
        if not 90 <= sec <= 18000:
            print(f"No verified duration: {vid}")
            break
        label = f"{day}. Gün" + (f" {lesson}. Ders" if day not in DAY_ONLY else "") + f" – {key[2]}"
        rows.append([key[2], label, "a", sec, vid])
    return rows


def run():
    payload = json.loads(OVERLAY.read_text(encoding="utf-8")) if OVERLAY.exists() else {
        "version": 1, "source": SOURCE, "playlist": PLAYLIST, "rows": []}
    old = payload["rows"]
    if payload["source"] != SOURCE or payload["playlist"] != PLAYLIST or len(old) > len(KEYS):
        raise ValueError("Invalid catalog")
    entries = list(playlist_rows(get(f"{YOUTUBE}/playlist?list={PLAYLIST}")))
    if not entries:
        raise ValueError("The playlist did not expose video metadata")
    # Covers new videos and the tail beyond YouTube's first playlist page.
    try:
        entries += list(feed_rows(get(f"{YOUTUBE}/feeds/videos.xml?channel_id={CHANNEL}")))
    except (OSError, ValueError, ET.ParseError) as err:
        print(f"Channel feed unavailable, using verified playlist: {err}")
    rows = appended(old, entries, lambda vid, key: watch_duration(get(f"{YOUTUBE}/watch?v={vid}"), vid, key))
    if rows != old:
        payload.update(rows=rows, updatedAt=datetime.now(timezone.utc).isoformat())
        OVERLAY.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(rows)-len(old)} new, {len(rows)}/{len(KEYS)} verified lessons")


if __name__ == "__main__":
    run()
