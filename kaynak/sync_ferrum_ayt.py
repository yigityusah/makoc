"""Sync Ferrum's public AYT chemistry camp. Saved refs keep their index; a re-recorded lesson only gets its new video."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

from sync_kenan_kara import extract_json, get, nested, norm, seconds, upload_rows, VID

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "kaynak" / "sources_all.json"
OVERLAY = ROOT / "live-ferrum-ayt.json"
SOURCE = "aytkim-v"
PLAYLIST = "PLB0hn7Hw33ss5-gD7SwIcCaN8iyIEk2oK"
OWNER = "ferrum"
YOUTUBE = "https://www.youtube.com"
REVIEW, EXAMS, INTRO = "Tekrar Soru Kampı", "Branş Denemeleri", "Kamp Tanıtımı"
DAY = re.compile(r"\b(\d{1,2})\s*\.?\s*gun\b(?:\s*(\d{1,2})\s*\.?\s*(?:ders|gun)\b)?")
# GitHub pauses schedules in repositories without commits for 60 days.
KEEP_ALIVE = timedelta(days=30)


def parts_of(title):
    return [p.strip() for p in re.split(r"\s*[|–]\s*", title) if p.strip()]


def name_key(title):
    """Lesson name without the day and camp parts; digits stay, 'Deneme - 1' and 'Deneme - 2' differ."""
    keep = [n for p in parts_of(title) if not DAY.search(n := norm(p)) and "kampi" not in n and not re.fullmatch(r"20\d\d", n)]
    return re.sub(r"[^a-z0-9]+", " ", " ".join(keep)).strip()


def days_of(rows):
    found = {}
    for topic, label, *_ in rows:
        m = DAY.search(norm(label))
        if m and topic not in (REVIEW, INTRO):
            found.setdefault(int(m[1]), topic)
    return found


def classify(title, rows):
    """(topic, label, kind) or None. A lesson takes the topic of its namesake, otherwise of its camp day."""
    t, parts = norm(title), parts_of(title)
    if not parts:
        return None
    if "tekrar soru kampi" in t:
        return REVIEW, " – ".join(parts), "s"
    if re.search(r"\bbrans deneme|^\d+\s*\.\s*deneme\b", t):
        return EXAMS, " – ".join(parts), "s"
    day = next((p for p in parts if DAY.search(norm(p))), None)
    if not day or day == parts[0] or "basliyor" in t:
        return None
    kind = "s" if re.search(r"simetrik? deneme|yougis|soru cozumu|cikmis soru", t) else "a"
    # Quiz numbers repeat between units, so only the camp day tells their topic.
    key = name_key(title)
    topics = {r[0] for r in rows if kind == "a" and r[0] not in (REVIEW, EXAMS, INTRO) and name_key(r[1]) == key}
    topic = topics.pop() if len(topics) == 1 else days_of(rows).get(int(DAY.search(norm(day))[1]))
    if not topic:
        return None
    return topic, f"{parts[0]} – {day}", kind


def page_rows(data):
    for z in nested(data, "lockupViewModel"):
        title = next(nested(z.get("metadata", {}), "title"), {})
        badges = nested(z.get("contentImage", {}), "thumbnailBadgeViewModel")
        yield z.get("contentId"), title.get("content", ""), next((n for b in badges if (n := seconds(b.get("text")))), 0)
    for z in nested(data, "playlistVideoRenderer"):
        title = z.get("title", {})
        yield z.get("videoId"), title.get("simpleText") or "".join(
            r.get("text", "") for r in title.get("runs", [])), seconds(z.get("lengthText", {}).get("simpleText"))


def tokens(data):
    return [t["token"] for t in nested(data, "continuationCommand") if isinstance(t, dict) and t.get("token")]


def more(html, token):
    key = re.search(r'"INNERTUBE_API_KEY":"([^"]+)"', html)
    version = re.search(r'"INNERTUBE_CLIENT_VERSION":"([^"]+)"', html)
    if not key or not version:
        raise ValueError("YouTube did not return the paging key")
    body = {"context": {"client": {"clientName": "WEB", "clientVersion": version[1], "hl": "tr", "gl": "TR"}},
            "continuation": token}
    request = Request(f"{YOUTUBE}/youtubei/v1/browse?key={key[1]}", data=json.dumps(body).encode(),
                      headers={"Content-Type": "application/json", "User-Agent": "Makoç education catalog sync/1.0"})
    with urlopen(request, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def read_playlist(html, fetch=more):
    """Returns (rows, complete, channel ids). Without every page nothing is treated as removed."""
    data = extract_json(html, "ytInitialData")
    meta = data.get("metadata", {}).get("playlistMetadataRenderer", {})
    if not any(str(meta.get(k, "")).endswith("list=" + PLAYLIST) for k in ("androidAppindexingLink", "iosAppindexingLink")):
        raise ValueError("Unexpected YouTube playlist")
    contents = data.get("contents", {})
    out = {v: (t, s) for v, t, s in page_rows(contents) if v}
    channels = [b for b in dict.fromkeys(nested({k: v for k, v in data.items() if k != "contents"}, "browseId"))
                if isinstance(b, str) and b.startswith("UC")]
    queue, seen, complete = tokens(contents), set(), True
    while queue and len(seen) < 20:
        token = queue.pop(0)
        if token in seen:
            continue
        seen.add(token)
        try:
            page = fetch(html, token)
        except (OSError, ValueError) as exc:
            print(f"Later playlist page unavailable: {exc}")
            complete = False
            break
        fresh = [(v, t, s) for v, t, s in page_rows(page) if v and v not in out]
        out.update({v: (t, s) for v, t, s in fresh})
        if fresh:
            queue += tokens(page)
    return [(v, *x) for v, x in out.items()], complete and not queue, channels


def recent_uploads(channels):
    """New lessons reach the channel page first, also when the playlist's tail cannot be read."""
    for channel in channels[:3]:
        try:
            html = get(f"{YOUTUBE}/channel/{channel}/videos")
            name = extract_json(html, "ytInitialData").get("metadata", {}).get("channelMetadataRenderer", {}).get("title", "")
            if norm(name).strip() != OWNER:
                continue
            return [(v, t, s) for v, (s, t) in upload_rows(html, channel).items()
                    if re.search(r"ayt kimya", norm(t)) and re.search(r"\bkampi\b", norm(t))]
        except (OSError, ValueError) as exc:
            print(f"Channel page unavailable: {exc}")
    return []


def merged(old, playlist, complete, uploads=()):
    rows, known = [list(r) for r in old], {r[4] for r in old}
    listed = {v for v, _, _ in playlist}
    for vid, title, sec in [*playlist, *uploads]:
        if not isinstance(vid, str) or not VID.fullmatch(vid) or vid in known:
            continue
        entry = classify(title or "", old)
        if not entry or not 90 <= sec <= 18000:
            print(f"Waiting: {vid} {title} ({sec} s)")
            continue
        topic, label, kind = entry
        if len(label) > 240:
            continue
        twins = [i for i, r in enumerate(rows) if r[0] == topic and name_key(r[1]) == name_key(title) and name_key(title)]
        if twins:
            # Same lesson again: use the new recording only when the old one has left the playlist.
            gone = [i for i in twins if rows[i][4] not in listed and rows[i][4] in known]
            if not complete or vid not in listed or len(gone) != 1:
                print(f"Already in the list: {vid} {title}")
                continue
            rows[gone[0]] = [topic, label, kind, sec, vid]
        else:
            rows.append([topic, label, kind, sec, vid])
        known.add(vid)
    return rows


def run(now=None):
    now = now or datetime.now(timezone.utc)
    if OVERLAY.exists():
        payload = json.loads(OVERLAY.read_text(encoding="utf-8"))
    else:
        base = next(s for s in json.loads(CATALOG.read_text(encoding="utf-8")) if s["id"] == SOURCE)
        payload = {"version": 1, "source": SOURCE, "playlist": PLAYLIST, "rows": base["items"]}
    if payload["source"] != SOURCE or payload["playlist"] != PLAYLIST or not payload["rows"]:
        raise ValueError("Invalid catalog")
    old = payload["rows"]
    playlist, complete, channels = read_playlist(get(f"{YOUTUBE}/playlist?list={PLAYLIST}"))
    if not playlist:
        raise ValueError("The playlist did not expose video metadata")
    rows = merged(old, playlist, complete, recent_uploads(channels))
    stamp = payload.get("updatedAt")
    if rows != old or not stamp or now - datetime.fromisoformat(stamp) > KEEP_ALIVE:
        payload.update(rows=rows, updatedAt=now.isoformat())
        OVERLAY.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    swapped = sum(a[4] != b[4] for a, b in zip(old, rows))
    print(f"{len(rows) - len(old)} new, {swapped} re-recorded, {len(rows)} total; playlist {len(playlist)} videos, complete={complete}")


if __name__ == "__main__":
    run()
