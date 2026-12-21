"""Add new videos from Kenan Kara's public 2027 course; existing refs are immutable."""
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import time
import unicodedata
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "kaynak" / "sources_all.json"
OVERLAY = ROOT / "live-kenan-2027.json"
CHANNEL = "UC1X0FciySnrdUZld0O_tDXw"
SERIES = "PLXBLXrG0S1vI"
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}"
UPLOADS = f"https://www.youtube.com/channel/{CHANNEL}/videos"
NS = {"a": "http://www.w3.org/2005/Atom", "y": "http://www.youtube.com/xml/schemas/2015"}
VID = re.compile(r"[A-Za-z0-9_-]{11}")
WEEK = re.compile(r"\b(\d{1,2})\s*\.\s*(?:hafta|week)\b")
LESSON = re.compile(r"\b(\d{1,2})\s*\.\s*ders\b")


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s.casefold().replace("ı", "i"))
                   if not unicodedata.combining(c))


# More specific phrases first. Unknown lessons are reviewed, never guessed.
TOPICS = [
    (r"cember.{0,10}anali|dairenin analiti|cember denklemi|analitik cember", "Çemberin Analitiği"),
    (r"kati cisim|prizma|piramit|silindir|koni\b|kure\b|\bkup(ler)?\b|temel diklik|uc dikme|geometrik cisim|uc boyut", "Katı Cisimler"),
    (r"simetri|oteleme|dondurme|donme\b|donusum|yansima", "Dönüşümler (Simetri, Öteleme, Dönme)"),
    (r"dogr(u|unun|uda).{0,8}anali|dogru denklemi", "Doğrunun Analitiği"),
    (r"nokt(a|anin|ada).{0,8}anali", "Noktanın Analitiği"),
    (r"eskenar dortgen|deltoid", "Eşkenar Dörtgen ve Deltoid"),
    (r"dikdortgen|\bkare\b", "Dikdörtgen ve Kare"),
    (r"paralelkenar", "Paralelkenar"),
    (r"\byamuk\b", "Yamuk"),
    (r"cokgen", "Çokgenler"),
    (r"dortgen", "Dörtgenler"),
    (r"ucgende merkez|agirlik merkezi|cevre[l ]cember|diklik merkezi", "Üçgende Merkezler"),
    (r"aci[ -]kenar", "Açı-Kenar Bağıntıları"),
    (r"benzerlik|ucgende eslik", "Üçgende Eşlik ve Benzerlik"),
    (r"ucgende alan", "Üçgende Alan"),
    (r"aciortay|kenarortay", "Açıortay ve Kenarortay"),
    (r"ikizkenar|eskenar ucgen", "İkizkenar ve Eşkenar Üçgen"),
    (r"pisagor|dik ucgen|oklid|ozel kenar|ozel acili", "Dik Üçgen ve Özel Üçgenler"),
    (r"ucgende aci|ek cizim", "Üçgende Açı"),
    (r"temel kavram|dogruda aci", "Temel Kavramlar ve Doğruda Açı"),
    (r"daire.{0,10}alan|daire dilimi", "Dairede Alan"),
    (r"cember.{0,10}uzunluk|kiris.{0,10}uzunluk", "Çemberde Uzunluk"),
    (r"cember.{0,10}aci|merkez aci|cevre aci", "Çemberde Açı"),
]


def parse_title(title):
    t = norm(title)
    if not re.search(r"\b2027\b.*\btyt[ _/–-]+ayt\b.*geometri", t):
        return None
    week = WEEK.search(t)
    if not week:
        return None
    lesson = LESSON.search(t)
    subject = t.split("|", 1)[0].strip()
    topic = next((name for pattern, name in TOPICS if re.search(pattern, subject)), None)
    return int(week[1]), int(lesson[1]) if lesson else 1, topic


def get(url):
    request = Request(url, headers={"User-Agent": "Makoç education catalog sync/1.0",
                                    "Accept-Language": "tr-TR,tr;q=0.9", "Cache-Control": "no-cache"})
    # YouTube occasionally answers 5xx/429 for a moment; retry those, not permanent errors.
    for wait in (3, 10, None):
        try:
            with urlopen(request, timeout=20) as r:
                return r.read().decode("utf-8")
        except (URLError, TimeoutError) as exc:
            if wait is None or isinstance(exc, HTTPError) and exc.code != 429 and exc.code < 500:
                raise
            time.sleep(wait)


def candidates(xml, known):
    root = ET.fromstring(xml)
    if root.findtext("y:channelId", namespaces=NS) not in (CHANNEL, CHANNEL[2:]):
        raise ValueError("Unexpected YouTube channel")
    out = []
    for e in root.findall("a:entry", NS):
        vid = e.findtext("y:videoId", namespaces=NS) or ""
        title = e.findtext("a:title", namespaces=NS) or ""
        key = parse_title(title)
        if (e.findtext("y:channelId", namespaces=NS) == CHANNEL
                and VID.fullmatch(vid) and vid not in known and key):
            out.append((key[0], key[1], vid, title, key[2]))
    return sorted({x[2]:x for x in out}.values())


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


def upload_rows(html, channel=CHANNEL):
    """Title and duration of the channel's latest recorded uploads (upcoming/live ones show no duration)."""
    data = extract_json(html, "ytInitialData")
    if data.get("metadata", {}).get("channelMetadataRenderer", {}).get("externalId") != channel:
        raise ValueError("Unexpected YouTube channel page")
    out = {}
    for z in nested(data.get("contents", {}), "lockupViewModel"):
        title = next(nested(z.get("metadata", {}), "title"), {})
        badges = nested(z.get("contentImage", {}), "thumbnailBadgeViewModel")
        sec = next((n for b in badges if (n := seconds(b.get("text")))), 0)
        if sec and isinstance(title, dict):
            out[z.get("contentId")] = (sec, title.get("content") or "")
    return out


def parse_watch(html, vid):
    m = re.search(r"(?:var\s+)?ytInitialPlayerResponse\s*=\s*", html)
    data = json.JSONDecoder().raw_decode(html[m.end():])[0] if m else {}
    v = data.get("videoDetails", {})
    if (data.get("playabilityStatus", {}).get("status") != "OK" or v.get("videoId") != vid
            or v.get("channelId") != CHANNEL or v.get("isLiveContent") or v.get("isUpcoming")):
        raise ValueError("Public recorded video metadata unavailable")
    sec = int(v.get("lengthSeconds", 0))
    if not 90 <= sec <= 18000:
        raise ValueError("Invalid or unavailable duration")
    title = str(v.get("title") or "")
    if not parse_title(title):
        raise ValueError("Video title no longer matches the cohort")
    return sec, title


def lesson_row(entry, uploads):
    week, lesson, vid, title, topic = entry
    if not topic:
        return None, f"Needs a topic: {vid} {title}"
    try:
        sec, checked = uploads.get(vid) or parse_watch(get(f"https://www.youtube.com/watch?v={vid}"), vid)
        if not 90 <= sec <= 18000:
            raise ValueError("Invalid or unavailable duration")
        if parse_title(checked) != (week, lesson, topic):
            raise ValueError("Feed and verified metadata disagree")
        section = checked.split("|", 1)[0].strip()
        label = f"{week}.Hafta{' '+str(lesson)+'.Ders' if lesson>1 else ''} – {section}"
        return [topic, label, "s" if re.search(r"soru cozumu|test cozumu", norm(section)) else "a", sec, vid], ""
    except (ValueError, OSError) as exc:
        return None, f"Deferred {vid}: {exc}"


def run():
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    source = next(s for s in data if s["id"] == "geo-v")
    old = source["items"]
    found = candidates(get(FEED), {r[4] for r in old})
    uploads = {}
    if found:
        # One page covers every recent duration; watch pages are often rate limited on servers.
        try:
            uploads = upload_rows(get(UPLOADS))
        except (OSError, ValueError) as exc:
            print(f"Channel page unavailable, using watch pages: {exc}")
    added = []
    for entry in found:
        row, warning = lesson_row(entry, uploads)
        if warning:
            print(warning)
            # Do not append a later lesson while this earlier candidate still needs review.
            break
        added.append(row)
    if not added and found:
        raise SystemExit("No candidate could be verified; the catalog was not changed")
    if added:
        source["items"] = [*old, *added]
        assert source["items"][:len(old)] == old
        CATALOG.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    rows = source["items"]
    old_overlay = json.loads(OVERLAY.read_text(encoding="utf-8")) if OVERLAY.exists() else {}
    if old_overlay.get("rows") != rows:
        if old_overlay.get("rows") and rows[:len(old_overlay["rows"])] != old_overlay["rows"]:
            raise SystemExit("Catalog is not append-only; live overlay was not changed")
        payload = {"version": 1, "source": "geo-v", "playlist": SERIES, "updatedAt": datetime.now(timezone.utc).isoformat(),
                   "rows": rows}
        OVERLAY.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    for r in added:
        print(f"Added: {r[0]} | {r[1]} | {r[3]} s | {r[4]}")
    print(f"Verified {len(added)} new lessons; {len(rows)} total in geo-v")


if __name__ == "__main__":
    run()
