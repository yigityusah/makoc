import json
import sys
from pathlib import Path
import unittest
from unittest import mock
from urllib.error import HTTPError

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

    def test_solids_lessons_without_the_word_solid(self):
        self.assertEqual(sync.parse_title('TEMEL DİKLİK TEOREMİ | 23.Hafta | 2027 TYT_AYT Geometri 🔥'),
                         (23, 1, 'Katı Cisimler'))
        self.assertEqual(sync.parse_title('KÜP | 23.Hafta 6.Ders | 2027 TYT_AYT Geometri 🔥'),
                         (23, 6, 'Katı Cisimler'))

    def test_get_retries_only_temporary_errors(self):
        def err(code):
            return HTTPError('u', code, 'x', {}, None)
        ok = mock.MagicMock()
        ok.__enter__.return_value.read.return_value = b'ok'
        with mock.patch.object(sync.time, 'sleep'):
            with mock.patch.object(sync, 'urlopen', side_effect=[err(503), ok]) as u:
                self.assertEqual(sync.get('https://x'), 'ok')
                self.assertEqual(u.call_count, 2)
            with mock.patch.object(sync, 'urlopen', side_effect=err(404)) as u:
                with self.assertRaises(HTTPError):
                    sync.get('https://x')
                self.assertEqual(u.call_count, 1)

    def test_filter_and_sort(self):
        def entry(vid, lesson, ch=sync.CHANNEL):
            return f'<entry><yt:channelId>{ch}</yt:channelId><yt:videoId>{vid}</yt:videoId><title>ÇEMBER ANALİTİĞİ | 22.Hafta {lesson}.Ders | 2027 TYT_AYT Geometri</title></entry>'
        xml = ('<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">'
               f'<yt:channelId>{sync.CHANNEL[2:]}</yt:channelId>'
               + entry('ddddddddddd', 4) + entry('bbbbbbbbbbb', 2)
               + entry('ccccccccccc', 3, 'wrong') + entry('eeeeeeeeeee', 5) + '</feed>')
        hits = sync.candidates(xml, {'ddddddddddd'})
        self.assertEqual([e[2] for e in hits], ['bbbbbbbbbbb', 'eeeeeeeeeee'])

    def test_duration_from_channel_page(self):
        def lockup(vid, badge):
            return {'lockupViewModel': {'contentId': vid,
                    'metadata': {'lockupMetadataViewModel': {'title': {'content': 'KÜP | 23.Hafta 6.Ders | 2027 TYT_AYT Geometri'}}},
                    'contentImage': {'x': [{'thumbnailBadgeViewModel': {'text': badge}}]}}}
        d = {'metadata': {'channelMetadataRenderer': {'externalId': sync.CHANNEL}},
             'contents': [lockup('gTA5fBY8Ysc', '1:46:23'), lockup('bbbbbbbbbbb', 'Yakında')]}
        rows = sync.upload_rows('var ytInitialData = ' + json.dumps(d))
        self.assertEqual(list(rows), ['gTA5fBY8Ysc'])
        entry = (23, 6, 'gTA5fBY8Ysc', rows['gTA5fBY8Ysc'][1], 'Katı Cisimler')
        with mock.patch.object(sync, 'get', side_effect=AssertionError):
            self.assertEqual(sync.lesson_row(entry, rows),
                             (['Katı Cisimler', '23.Hafta 6.Ders – KÜP', 'a', 6383, 'gTA5fBY8Ysc'], ''))
        d['metadata']['channelMetadataRenderer']['externalId'] = 'other'
        with self.assertRaises(ValueError):
            sync.upload_rows('var ytInitialData = ' + json.dumps(d))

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
