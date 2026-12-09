import json
import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import sync_kenan_kara as sync


class SyncTest(unittest.TestCase):
    def test_lesson_mapping(self):
        self.assertEqual(sync.parse_title('ÇEMBER ANALİTİĞİ | 22.Hafta 2.Ders | 2027 TYT_AYT Geometri 🔥'),
                         (22, 2, 'Çemberin Analitiği'))
        self.assertEqual(sync.parse_title('KATI CİSİMLER – PRİZMALAR | 24.Hafta 3.Ders | 2027 TYT - AYT Geometri'),
                         (24, 3, 'Katı Cisimler'))
        self.assertEqual(sync.parse_title('FARKLI BAŞLIK | 24.Hafta | 2027 TYT - AYT Geometri'), (24, 1, None))
        self.assertIsNone(sync.parse_title('Katı Cisimler | 24.Hafta | 2026 TYT - AYT Geometri'))
        self.assertIsNone(sync.parse_title('OLAY BU 😎🔥'))

    def test_filter_and_sort(self):
        def entry(vid, lesson, ch=sync.CHANNEL):
            return f'<entry><yt:channelId>{ch}</yt:channelId><yt:videoId>{vid}</yt:videoId><title>ÇEMBER ANALİTİĞİ | 22.Hafta {lesson}.Ders | 2027 TYT_AYT Geometri</title></entry>'
        xml = ('<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">'
               f'<yt:channelId>{sync.CHANNEL[2:]}</yt:channelId>'
               + entry('ddddddddddd', 4) + entry('bbbbbbbbbbb', 2)
               + entry('ccccccccccc', 3, 'wrong') + entry('eeeeeeeeeee', 5) + '</feed>')
        hits = sync.candidates(xml, {'ddddddddddd'})
        self.assertEqual([e[2] for e in hits], ['bbbbbbbbbbb', 'eeeeeeeeeee'])

    def test_duration_requires_verified_non_live_metadata(self):
        vid = 'hcERQn_8PlM'
        d = {'playabilityStatus': {'status': 'OK'}, 'videoDetails': {'videoId': vid, 'channelId': sync.CHANNEL,
             'lengthSeconds': '2270', 'title': 'ÇEMBER ANALİTİĞİ | 22.Hafta | 2027 TYT_AYT Geometri'}}
        wrap = lambda: 'var ytInitialPlayerResponse = ' + json.dumps(d)
        self.assertEqual(sync.parse_watch(wrap(), vid)[0], 2270)
        d['videoDetails']['isUpcoming'] = True
        with self.assertRaises(ValueError):
            sync.parse_watch(wrap(), vid)


if __name__ == '__main__':
    unittest.main()
