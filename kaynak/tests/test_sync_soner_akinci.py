import json
from pathlib import Path
import sys
import unittest

SRC = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SRC))
from sync_soner_akinci import (KEYS, PLAYLIST, appended, playlist_rows, title_key)


def title(topic, key):
    return f"{topic} | {key} | 60 Günde AYT Matematik Kampı 2027"


class SonerSyncTest(unittest.TestCase):
    def test_book_days_and_cohort(self):
        self.assertEqual(len(KEYS), 101)
        self.assertEqual(title_key(title("II.Dereceden Denklemler", "4.Gün 2.Ders")), (4, 2, "2. Dereceden Denklemler"))
        self.assertEqual(title_key(title("Fonksiyonlar", "14.Gün 1.Ders")), (14, 1, "Fonksiyonlar"))
        self.assertIsNone(title_key(title("Türev", "41.Gün")))
        self.assertIsNone(title_key(title("Limit", "41.Gün").replace("2027", "2026")))
        self.assertIsNone(title_key(title("Polinomlar", "3.Gün")))

    def test_playlist_identity_and_duration(self):
        r = {"contentId": "abcdefghijk", "metadata": {"title": {"content": title("Polinomlar", "1.Gün")}},
             "contentImage": {"thumbnailBadgeViewModel": {"text": "1:10:48"}}}
        meta = {"playlistMetadataRenderer": {"androidAppindexingLink": "example?list=" + PLAYLIST}}
        data = {"metadata": meta, "contents": {"lockupViewModel": r}}
        got = list(playlist_rows("var ytInitialData = " + json.dumps(data)))
        self.assertEqual(got, [("abcdefghijk", title("Polinomlar", "1.Gün"), 4248)])
        meta["playlistMetadataRenderer"]["androidAppindexingLink"] += "wrong"
        with self.assertRaises(ValueError):
            list(playlist_rows("var ytInitialData = " + json.dumps(data)))

    def test_append_contiguous_and_keep_refs(self):
        one = ("abcdefghijk", title("Polinomlar", "1.Gün"), 1800)
        two = ("abcdefghijkl"[:10]+"z", title("Polinomlar", "2.Gün"), 0)
        three = ("zzzzzzzzzzz", title("Polinomlar", "3.Gün 1.Ders"), 2200)
        initial = appended([], [one, three], lambda *_: 0)
        self.assertEqual(len(initial), 1)
        full = appended(initial, [three, one, two], lambda *_: 2200)
        self.assertEqual(len(full), 3)
        self.assertEqual(full[:1], initial)
        self.assertEqual(appended(full, [one, two, three], lambda *_: 0), full)
        self.assertEqual(appended(initial, [two, ("acdefghijkl", two[1], 20)], lambda *_: 2200), initial)
