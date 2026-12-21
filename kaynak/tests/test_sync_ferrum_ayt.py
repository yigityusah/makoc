from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock

SRC = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SRC))
import sync_ferrum_ayt as sync

CAMP = "46 Günde AYT Kimya Kampı"
ROWS = next(s for s in json.loads((SRC / "sources_all.json").read_text(encoding="utf-8")) if s["id"] == sync.SOURCE)["items"]


def listed(rows):
    return [(r[4], r[1], r[3]) for r in rows]


def lockup(vid, title, length):
    return {"lockupViewModel": {"contentId": vid, "metadata": {"title": {"content": title}},
                                "contentImage": {"thumbnailBadgeViewModel": {"text": length}}}}


class FerrumSyncTest(unittest.TestCase):
    def test_known_lessons_keep_their_topic(self):
        for i, r in enumerate(ROWS):
            if r[0] == sync.INTRO or r[2] != "s" and r[0] == sync.REVIEW:
                continue
            got = sync.classify(r[1].replace(" – ", " | ") + ("" if r[0] in (sync.REVIEW, sync.EXAMS) else " | " + CAMP),
                                ROWS[:i] + ROWS[i + 1:])
            self.assertEqual((got[0], got[2]), (r[0], r[2]), r[1])

    def test_new_lessons_are_appended_and_intros_wait(self):
        new = [("aaaaaaaaaaa", f"Gaz Yasaları 3 | 6. Gün 4. Ders | {CAMP}", 900),
               ("bbbbbbbbbbb", "05. Deneme", 2100),
               ("ccccccccccc", f"Bugün Kampta Ne Var? | {CAMP}", 300),
               ("ddddddddddd", f"Gaz Yasaları 4 | 6. Gün 5. Ders | {CAMP}", 0)]
        rows = sync.merged(ROWS, [*listed(ROWS), *new], True)
        self.assertEqual(rows[:len(ROWS)], ROWS)
        self.assertEqual(rows[len(ROWS):], [["Gazlar", "Gaz Yasaları 3 – 6. Gün 4. Ders", "a", 900, "aaaaaaaaaaa"],
                                            ["Branş Denemeleri", "05. Deneme", "s", 2100, "bbbbbbbbbbb"]])
        self.assertEqual(sync.merged(rows, [*listed(ROWS), *new], True), rows)

    def test_re_recorded_lesson_replaces_only_a_removed_video(self):
        i = next(i for i, r in enumerate(ROWS) if r[1].startswith("Titrasyon"))
        again = ("eeeeeeeeeee", f"Titrasyon | 23. Gün 2. Ders | {CAMP} | 2027", 2500)
        without = [x for x in listed(ROWS) if x[0] != ROWS[i][4]]
        rows = sync.merged(ROWS, [*without, again], True)
        self.assertEqual(len(rows), len(ROWS))
        self.assertEqual(rows[i], ["Asit-Baz Dengesi", "Titrasyon – 23. Gün 2. Ders", "a", 2500, "eeeeeeeeeee"])
        self.assertEqual(rows[:i] + rows[i + 1:], ROWS[:i] + ROWS[i + 1:])
        self.assertEqual(sync.merged(ROWS, [*without, again], False), ROWS)
        self.assertEqual(sync.merged(ROWS, [*listed(ROWS), again], True), ROWS)
        self.assertEqual(sync.merged(ROWS, without, True, [again]), ROWS)

    def test_playlist_pages_and_identity(self):
        meta = {"playlistMetadataRenderer": {"androidAppindexingLink": "x?list=" + sync.PLAYLIST}}
        data = {"metadata": meta, "header": {"browseId": "UCabc"}, "contents": [lockup("aaaaaaaaaaa", "Bir", "10:00"),
                {"continuationCommand": {"token": "iki"}}]}
        html = lambda: "var ytInitialData = " + json.dumps(data) + ";"
        page = {"x": [lockup("bbbbbbbbbbb", "İki", "1:00:05")]}
        rows, complete, channels = sync.read_playlist(html(), lambda h, t: page)
        self.assertEqual((rows, complete, channels),
                         ([("aaaaaaaaaaa", "Bir", 600), ("bbbbbbbbbbb", "İki", 3605)], True, ["UCabc"]))

        def fail(*_):
            raise OSError("limit")
        self.assertEqual(sync.read_playlist(html(), fail)[:2], ([("aaaaaaaaaaa", "Bir", 600)], False))
        meta["playlistMetadataRenderer"]["androidAppindexingLink"] += "z"
        with self.assertRaises(ValueError):
            sync.read_playlist(html(), fail)

    def test_file_is_touched_only_for_changes_or_once_a_month(self):
        now = datetime(2026, 12, 22, tzinfo=timezone.utc)
        with tempfile.TemporaryDirectory() as d, mock.patch.object(sync, "OVERLAY", Path(d) / "x.json"), \
                mock.patch.object(sync, "get", return_value=""), mock.patch.object(sync, "recent_uploads", return_value=[]), \
                mock.patch.object(sync, "read_playlist", return_value=(listed(ROWS), True, [])):
            sync.run(now)
            first = sync.OVERLAY.read_text(encoding="utf-8")
            self.assertEqual(json.loads(first)["rows"], ROWS)
            sync.run(now + timedelta(days=29))
            self.assertEqual(sync.OVERLAY.read_text(encoding="utf-8"), first)
            sync.run(now + timedelta(days=31))
            self.assertNotEqual(sync.OVERLAY.read_text(encoding="utf-8"), first)


if __name__ == "__main__":
    unittest.main()
