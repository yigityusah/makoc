"""Bilgi Sarmal TYT Problemler Soru Bankası (2027): sıcak bölge örnekleri, ÖSYM soruları,
19 oryantasyon testi ve 30 simülasyon testi. sources_all.json'a ekler (aynı id varsa değiştirir).
Cevap anahtarları kitaptaki test sonu tablolarından (PDF yazı katmanı) okundu."""
import json, os
K = {12:'BCBEEAEADBDCBED',14:'EDCBDEEEAAEAA',31:'EAEEADBECBBCD',33:'CACCBAADADCBC',35:'CBDBEBCBBBEB',37:'DEADECBBCCBAE',
     39:'ACADEDDA',45:'ECCBDEBDDDEACCB',51:'CABCCBBECBADCDDB',53:'CBDDBDBDDAAEAEA',55:'CBEBDAACC',57:'EBBDAABCC',
     61:'EAEEDBBCADACBC',66:'BCBDBDBABADACCD',72:'BECBCCBDECDE',74:'EDDDAADBDCB',76:'ADCCBEBCCDD',83:'CEDCEECC',85:'ADACCCBD',
     88:'DDCBBBCDECCC',91:'EEEDACCDBACB',94:'CCCDDBDBDEEE',97:'CDDEADBDDACD',100:'ABBCACCDEABB',103:'EEDDBCEACACC',
     106:'BDBBECBAEAAE',109:'EBCCDAEEABCD',112:'DBEACDCAEECB',115:'BDBEECABDBCC',118:'DDEEDABDDBBA',121:'ADBDEDBECEEB',
     124:'EDECEBCDDCBC',127:'ACEDBBBABEDA',130:'DCDBBEBBDCCB',133:'BAEEBCEDCCEC',136:'CEBBCCACBEDD',139:'DEBCADCCDDBA',
     142:'DAECECCDCDBA',145:'BBEBCBEDCDDD',148:'ADDBDBEBCDBE',151:'DDCEAEAECEDB',154:'EDACBACDCCAA',157:'DADADBCCBBDE',
     160:'DDABBCECDAEC',163:'CCDCCBEDDDAE',166:'CEACCEACBDCA',169:'BCEBCDACCDCB',172:'DCDACDCCDDDB',175:'DBDDBCCBCEDD'}
EX, OS = 'Konu Anlatımı', "ÖSYM'de Çıkmış"
def ex(k, ad, p, n): return [k, 'Sıcak Bölge · ' + ad, p, n, EX, 'Kolay']
def os_(k, p, n): return [k, "Sıcak Bölge · ÖSYM'de Çıkmış Sorular (çözümlü)", p, n, OS, '']
def oy(k, no, alt, a, b):
    ca = K[b]; return [k, 'Oryantasyon Testi %d (%s)' % (no, alt), '%d-%d' % (a, b), len(ca), 'Oryantasyon Testi', 'Orta', {'ca': ca}]
OO, SK, YA, YU, KA, IS, HI, GR = ('Oran-Orantı', 'Sayı ve Kesir Problemleri', 'Yaş Problemleri', 'Yüzde Problemleri',
    'Karışım Problemleri', 'İşçi Problemleri', 'Hız Problemleri', 'Grafik Problemleri')
items = [
    ex(OO, 'Örnek Sorular 1–10 (çözümlü)', '7-9', 10), os_(OO, '10', 2),
    oy(OO, 1, 'Oran-Orantı Problemleri – 1', 11, 12), oy(OO, 2, 'Oran-Orantı Problemleri – 2', 13, 14),
    ex(SK, 'Örnek Sorular 1–18 (çözümlü)', '15-19', 18), ex(SK, 'Örnek Sorular 19–38 (çözümlü)', '20-26', 20), os_(SK, '27-29', 7),
    oy(SK, 3, 'Sayı ve Kesir Problemleri – 1', 30, 31), oy(SK, 4, 'Sayı ve Kesir Problemleri – 2', 32, 33),
    oy(SK, 5, 'Sayı ve Kesir Problemleri – 3', 34, 35), oy(SK, 6, 'Sayı ve Kesir Problemleri – 4', 36, 37),
    oy(SK, 7, 'Sayı ve Kesir Problemleri – 5', 38, 39),
    ex(YA, 'Örnek Sorular 1–11 (çözümlü)', '40-43', 11), os_(YA, '43', 2), oy(YA, 8, 'Yaş Problemleri', 44, 45),
    ex(YU, 'Yüzde, Kâr-Zarar · Örnek Sorular 1–12 (çözümlü)', '46-48', 12), os_(YU, '49', 3),
    oy(YU, 9, 'Yüzde, Kâr-Zarar Problemleri – 1', 50, 51), oy(YU, 10, 'Yüzde, Kâr-Zarar Problemleri – 2', 52, 53),
    oy(YU, 11, 'Yüzde, Kâr-Zarar Problemleri – 3', 54, 55), oy(YU, 12, 'Yüzde, Kâr-Zarar Problemleri – 4', 56, 57),
    ex(KA, 'Örnek Sorular 1–6 (çözümlü)', '58-59', 6), os_(KA, '59', 1), oy(KA, 13, 'Karışım Problemleri', 60, 61),
    ex(IS, 'Örnek Sorular 1–11 (çözümlü)', '62-64', 11), oy(IS, 14, 'İşçi Problemleri', 65, 66),
    ex(HI, 'Hareket · Örnek Sorular 1–11 (çözümlü)', '67-70', 11), os_(HI, '70', 1),
    oy(HI, 15, 'Hareket Problemleri – 1', 71, 72), oy(HI, 16, 'Hareket Problemleri – 2', 73, 74), oy(HI, 17, 'Hareket Problemleri – 3', 75, 76),
    ex(GR, 'Örnek Sorular 1–12 (çözümlü)', '77-81', 12), os_(GR, '79', 1),
    oy(GR, 18, 'Grafik Problemleri – 1', 82, 83), oy(GR, 19, 'Grafik Problemleri – 2', 84, 85),
]
for n in range(1, 31):
    a = 86 + 3 * (n - 1); ca = K[a + 2]
    items.append(['Problemler – Simülasyon Testleri', 'Simülasyon Testi %d' % n, '%d-%d' % (a, a + 2), len(ca), 'Simülasyon Testi', 'Orta-Zor', {'ca': ca}])
SRC = {'id': 'tytmat-bs-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik', 'name': 'Bilgi Sarmal TYT Problemler SB', 'items': items}

if __name__ == '__main__':
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sources_all.json')
    L = json.load(open(f, encoding='utf-8'))
    L = [s for s in L if s['id'] != SRC['id']]
    i = next(i for i, s in enumerate(L) if s['id'] == 'tytmat-bs') + 1
    L.insert(i, SRC)
    json.dump(L, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    t = [x for x in items if x[4] not in (EX, OS)]
    print(len(items), 'öge;', sum(x[3] for x in items), 'soru; test:', len(t), sum(x[3] for x in t),
          '; örnek:', sum(x[3] for x in items if x[4] == EX), '; ösym:', sum(x[3] for x in items if x[4] == OS))
