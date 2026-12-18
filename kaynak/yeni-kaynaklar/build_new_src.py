"""Yeni kaynaklar: 3 branş deneme kitabı (TYT Matematik) + Limit Kronometre Paragraf SB.
sources_all.json'a ekler (aynı id varsa değiştirir)."""
import json, sys, re
sys.path.insert(0, '/home/claude/kw')
from eyb_mini import EYB

# ---------- soru etiketi -> uygulamadaki TYT Matematik konusu ----------
LM = [
    (r'^(rasyonel sayılar|ondalık sayılar|rasyonel ifadeler)$', 'Rasyonel Sayılar'),
    (r'^üslü sayılar$', 'Üslü Sayılar'),
    (r'^(oran ve orantı|oran)$', 'Oran-Orantı'),
    (r'^(köklü sayılar|kareköklü sayılar|köklü ifadeler)$', 'Köklü Sayılar'),
    (r'^(tek ve çift sayılar|sayıların işaretleri|ardışık .*sayılar|faktöriyel|asal sayılar|tam sayılar|temel kavram)$', 'Temel Kavramlar'),
    (r'^mutlak değer$', 'Mutlak Değer'),
    (r'^(eşitsizlikler|eşitsizlik|aralıklar|aralıklar ve eşitsizlikler)$', 'Basit Eşitsizlikler'),
    (r'^(basamak kavramı|basamak)$', 'Sayı Basamakları'),
    (r'^(bölünebilme.*|asal çarpan.*|pozitif bölen.*|sayılar)$', 'Bölme ve Bölünebilme'),
    (r'^(önermeler ve mantık bağlaçları|sözel mantık|mantıksal çıkarım|mantık)$', 'Mantık'),
    (r'^birinci dereceden denklemler$', 'Birinci Dereceden Denklemler'),
    (r'^(cebirsel ifadeler|çarpanlara ayırma)$', 'Çarpanlara Ayırma'),
    (r'^(kümeler|küme işlemleri|kümelerde birleşim ve kesişim)$', 'Kümeler ve Kartezyen Çarpım'),
    (r'^(fonksiyon.*|doğrusal fonksiyonlar)$', 'Fonksiyonlar'),
    (r'^periyodik olaylar$', 'EBOB-EKOK'),
    (r'^sayma yöntemleri$', 'Permütasyon ve Kombinasyon'),
    (r'^yüzde$', 'Yüzde Problemleri'),
    (r'^grafik yorumlama$', 'Grafik Problemleri'),
]
def konu_of(label, special=None):
    if special and label in special:
        return special[label]
    for part in [p.strip().lower() for p in label.split('/')]:
        for rx, k in LM:
            if re.match(rx, part):
                return k
    return ''

MUF_TM = {'Temel Kavramlar','Sayı Basamakları','Bölme ve Bölünebilme','EBOB-EKOK','Rasyonel Sayılar','Birinci Dereceden Denklemler','Basit Eşitsizlikler',
          'Mutlak Değer','Üslü Sayılar','Köklü Sayılar','Çarpanlara Ayırma','Oran-Orantı','Sayı ve Kesir Problemleri','Yaş Problemleri','İşçi Problemleri',
          'Hız Problemleri','Yüzde Problemleri','Karışım Problemleri','Grafik Problemleri','Veri ve İstatistik','Kümeler ve Kartezyen Çarpım','Mantık',
          'Fonksiyonlar','Permütasyon ve Kombinasyon','Binom','Olasılık','Polinomlar','2. Dereceden Denklemler','Karmaşık Sayılar'}

# ---------- 1) Eyüp B. TYT İlk 12 Konu Mini Deneme ----------
eyb_items = []
for n in range(1, 20):
    dk, hd, labels = EYB[n]
    q = [[l, konu_of(l)] for l in labels]
    p = 3 + 4 * (n - 1)
    eyb_items.append(['Denemeler', 'Deneme %d' % n, '%d-%d' % (p, p + 3), 12, 'Mini Deneme', '', {'dk': dk, 'hd': hd, 'q': q}])

# ---------- 2) Anıl Hoca TYT Matematik İlk 12 Soru Denemeleri (kitaptaki analiz tabloları) ----------
TK, SG, BS, OK, MD, KI, TO, KU, BO, MA, SB, YO, GR, M1 = ('Temel kavram / Problem', 'Şekil / Geometrik model', 'Basamak / Sayı', 'Oran / Kesir',
    'Mutlak değer / Eşitsizlik', 'Köklü ifadeler', 'Tablo / Örüntü', 'Kümeler', 'Bölünebilme', 'Mantık', 'Sayılar / Bölünebilme', 'Yüzde / Oran',
    'Grafik yorumlama', 'Mutlak değer')
A12 = {
 1: ([3.5,3.5,2.5,1.5,2.5,2.5,1.5,2.5,1.5,1.0,2.5,3.0], [SG,TK,SG,BS,TK,BS,TK,SG,OK,SG,MD,TK]),
 2: ([2.0,2.5,3.0,2.0,3.0,3.5,2.0,3.5,3.5,3.0,4.5,2.5], [TK,TK,TK,TK,SG,TK,TK,KI,TO,KU,BO,MA]),
 3: ([2.0,2.0,2.5,3.5,2.0,2.5,2.0,2.5,3.5,4.0,3.5,2.0], [SG,BS,TK,KU,BS,KI,TK,TK,MA,SG,SG,TK]),
 4: ([2.0,1.5,3.0,2.5,3.0,3.5,2.0,2.0,3.5,1.5,2.5,2.0], [TK,TK,SG,OK,TK,SB,TK,TK,SG,SG,SG,KI]),
 5: ([3.0,3.0,2.0,3.5,3.0,2.5,4.0,2.0,2.5,3.0,3.5,3.5], [SB,TO,SG,TK,SG,TK,SB,SG,KU,BS,TK,MA]),
 6: ([2.0,2.5,2.5,3.0,3.0,3.5,2.5,2.0,2.0,3.0,3.5,4.0], [SG,TK,SG,KU,TK,SG,KU,SG,SG,SB,KI,GR]),
 7: ([3.5,2.0,3.0,2.0,2.5,2.5,3.5,3.5,4.0,2.5,3.0,3.5], [SG,BS,TK,SG,KI,TK,YO,SG,TO,MD,KI,TK]),
 8: ([3.0,2.5,3.5,3.5,2.0,3.0,3.0,3.5,2.5,2.5,2.5,2.5], [TK,SG,TK,M1,TK,SG,TK,TK,SG,MA,TK,TK]),
 9: ([2.5,2.5,2.0,3.5,2.0,3.5,3.5,3.0,3.5,3.5,2.5,3.0], [YO,SG,TK,SG,MA,OK,SG,BS,SG,SB,TK,TK]),
 10: ([3.0,2.5,1.5,2.5,2.5,3.5,3.0,3.5,3.0,2.5,4.0,3.0], [TK,TK,BS,KI,MD,TO,SG,TK,TK,TK,TK,YO]),
 11: ([2.5,3.0,3.0,2.0,2.5,3.5,3.5,1.5,3.0,4.0,2.5,3.0], [TK,SB,SG,SG,SG,SG,BS,SG,M1,TK,KI,MA]),
 12: ([2.0,3.0,3.0,3.0,2.0,1.5,3.5,4.0,3.5,3.0,2.5,2.5], [BS,SB,TK,SG,TK,TK,SB,SG,SG,KU,SG,MA]),
 13: ([2.5,2.0,4.0,3.0,3.0,3.5,4.0,3.0,3.0,2.0,3.0,3.0], [TK,TK,TK,BS,KI,TK,MD,TK,TK,TK,TK,TK]),
 14: ([3.0,2.5,3.5,2.5,3.0,4.0,3.5,3.0,3.0,2.5,3.5,4.0], [BS,TK,BS,TK,BS,BS,TK,KI,TK,SG,MA,TK]),
 15: ([3.5,4.0,3.5,3.5,3.0,3.5,4.0,3.5,3.0,3.0,3.0,2.5], [SG,BS,SB,SG,TK,SG,BS,TK,TK,TK,OK,TK]),
 16: ([3.0,2.5,3.0,4.0,3.5,3.5,3.5,2.0,3.0,3.5,4.5,3.0], [SG,TK,SG,SB,SG,SG,TK,KI,TO,TK,TO,SG]),
 17: ([3.5,3.5,4.0,3.0,3.5,3.5,3.0,4.0,3.5,3.5,4.0,3.5], [SG,SG,SG,TK,SG,BS,TK,BS,BS,BS,TK,KI]),
 18: ([3.5,3.5,3.0,3.5,3.0,4.0,3.5,2.5,3.5,3.5,2.5,3.0], [SG,SB,SG,TK,TK,SG,TK,KI,YO,SG,KU,TK]),
 19: ([3.0,3.0,4.0,3.5,4.0,4.0,3.5,4.0,2.5,2.0,3.0,3.0], [TK,SG,BS,TK,TK,SG,MD,KU,KI,TK,MA,KU]),
 20: ([4.5,4.5,4.0,4.0,3.5,3.0,3.5,4.0,4.5,3.5,4.0,3.0], [TK,SG,SG,TO,TK,BS,MD,TK,TK,KI,BS,SG]),
}
# Anıl Hoca etiketlerinde "Temel kavram / Problem" ilk 12 sorunun temel kavram sorularıdır; "Oran / Kesir" oran-orantı.
SP12 = {TK: 'Temel Kavramlar', SG: '', TO: '', OK: 'Oran-Orantı', YO: 'Yüzde Problemleri', SB: 'Bölme ve Bölünebilme'}
# Kitapların basılı cevap anahtarları (deneme sırasıyla)
CA12 = ('EBBEBCCBEBBB CEBCCEBBECCE CDEBCEEDDDCC CCDBDCBCDEED EBCBCAACACAB DDDDBDDDCEDC AEECBDCDBEDC BDCBAEDDCADE CDBEABDCECBD EDCCCDCACECD '
        'DACECEEACBED CACCCAACBCDC BDEBCBDEEBBA CBBDDEDDECCC BBBCDCABAAEC DBCCBBCCDBBC BDDEDCECADAD ADACCEBCBDCB DDECEEDDBBDC DABABBBCBADE').split()
a12_items = []
for n in range(1, 21):
    z, ls = A12[n]
    assert len(z) == 12 and len(ls) == 12, n
    q = [[l, konu_of(l, SP12), zz] for l, zz in zip(ls, z)]
    a12_items.append(['Denemeler', 'Deneme %d' % n, '', 12, 'İlk 12 Soru', '', {'dk': 24, 'ca': CA12[n - 1], 'z': round(sum(z) / 12, 2), 'q': q}])

# ---------- 3) Anıl Hoca Problemler 20+1 Deneme (zorluk haritası) ----------
PR = {
 1: [2.5,2.0,2.5,3.5,3.0,2.5,2.5,3.0,3.0,3.0], 2: [2.5,3.0,2.5,3.0,2.0,2.5,3.5,3.0,4.0,3.0],
 3: [3.0,3.5,2.5,2.5,2.5,2.5,3.5,2.5,3.0,3.5], 4: [3.0,2.5,2.5,2.5,2.0,3.0,3.5,2.0,3.0,2.0],
 5: [2.5,2.5,2.5,2.5,2.5,3.0,3.5,3.0,3.5,3.5], 6: [2.0,2.5,2.0,3.0,3.0,2.5,3.0,3.5,3.0,3.0],
 7: [2.5,2.5,2.5,3.0,2.0,3.0,3.0,3.5,2.5,2.5], 8: [3.0,2.5,3.0,3.5,2.0,2.5,2.5,3.0,3.0,3.5],
 9: [3.0,3.0,2.5,2.5,3.0,2.5,2.5,3.0,3.0,3.5], 10: [3.0,2.5,3.0,3.0,2.0,2.5,3.0,2.5,3.0,4.0],
 11: [3.5,2.5,3.0,3.5,2.5,4.0,4.0,2.5,3.0,3.5], 12: [2.5,2.5,3.0,3.0,3.0,2.5,2.5,2.5,3.5,3.0],
 13: [2.0,3.5,2.5,2.5,3.0,3.0,3.0,3.0,3.0,4.0], 14: [3.0,3.0,3.0,3.0,3.0,3.0,3.0,4.0,3.5,3.0],
 15: [3.0,3.5,2.0,3.0,3.5,2.5,2.5,2.5,3.0,3.5], 16: [2.5,2.5,2.0,3.0,3.0,3.0,3.0,3.0,2.5,3.5],
 17: [3.0,3.0,2.5,3.5,3.0,2.5,4.0,3.0,3.5,4.0], 18: [3.5,2.0,3.0,4.0,3.0,3.0,3.0,3.0,2.0,3.0],
 19: [3.0,3.0,3.0,3.0,3.5,3.0,2.5,3.0,3.5,3.0], 20: [4.0,3.0,3.5,2.5,3.0,3.0,3.5,2.5,3.0,2.5],
}
ORT = [2.75,2.90,2.90,2.60,2.90,2.75,2.70,2.85,2.85,2.85,3.20,2.80,2.95,3.15,2.90,2.80,3.20,2.95,3.05,3.05]
allz = [v for n in PR for v in PR[n]]
assert all(abs(sum(PR[n]) / 10 - ORT[n - 1]) < 1e-9 for n in PR), 'ortalama tutmadı'
hard = sorted((n, i + 1) for n in PR for i, v in enumerate(PR[n]) if v >= 4)
assert hard == [(2, 9), (10, 10), (11, 6), (11, 7), (13, 10), (14, 8), (17, 7), (17, 10), (18, 4), (20, 1)], hard
assert (sum(v <= 2.5 for v in allz), sum(3 <= v <= 3.5 for v in allz), sum(v >= 4 for v in allz)) == (74, 116, 10)
assert abs(sum(allz) / 200 - 2.90) < 0.005
CAPR = ('DDBAEDDCBC EADCBEBDED DCCBADEEDE CBDCBEADBB ACCAECEDEA BCBDBDEBCD BCCAABCABD CCAEDDBDBC BCCCADCDEC ADCECDBBCC '
        'CBDEBCBCAC CCEDAADCCB BCACDADBBE ABCDDEDCCC CBEDCDCBCD DBDCECDCAD CBDEDCACDD ACAEDCCEEC CAEDBABDBC DDBDCACDCE').split()
pr_items = [['Denemeler', 'Deneme %d' % n, '', 10, 'Problem Denemesi', '', {'dk': 25, 'ca': CAPR[n - 1], 'z': ORT[n - 1], 'q': [['', '', v] for v in PR[n]]}] for n in range(1, 21)]
PRK = ['Sayı ve Kesir Problemleri', 'Yaş Problemleri', 'İşçi Problemleri', 'Hız Problemleri', 'Yüzde Problemleri', 'Karışım Problemleri', 'Grafik Problemleri', 'Oran-Orantı']

for it in eyb_items + a12_items:
    for q in it[6]['q']:
        assert q[1] == '' or q[1] in MUF_TM, q

# ---------- 4) Limit Kronometre Paragraf Soru Bankası (cevap anahtarından soru sayıları) ----------
B1, B2, B3a, B3b, B4, B5 = ('Sözcükte, Söz Öbeklerinde ve Cümlede Anlam', 'Anlatım Biçimleri ve Düşünceyi Geliştirme Yolları',
    'Paragrafta Yapı – Boşluk Tamamlama', 'Paragrafta Yapı – Diyalog Tamamlama', 'Paragrafta Konu ve Ana Düşünce', 'Paragrafta Yardımcı Düşünceler')
B6a, B6b, B6c = 'Paragraf Özel – Tematik Testler', 'Paragraf Özel – Bir Metne Bağlı Çoklu Sorular', 'Paragraf Özel – Görsel ve Grafik Okuma'
par = []
def blk(konu, tur, start, counts, pages_each=2, name=None, last=None):
    p = start
    for i, c in enumerate(counts):
        pe = pages_each if isinstance(pages_each, int) else pages_each[i]
        par.append([konu, '%s %d' % (name or tur, i + 1), '%d-%d' % (p, p + pe - 1), c, tur, ''])
        p += pe
    if last is not None:
        assert p - 1 == last, (konu, tur, p - 1, last)
ISI = 'Isınma Testi'
# 1. bölüm
blk(B1, ISI, 17, [4, 4], last=20); blk(B1, 'Giriş Testi', 21, [9, 9], last=24)
blk(B1, 'Gelişme Testi', 25, [9, 10, 9, 11, 9, 10, 10, 10, 10, 10, 9], last=46)
blk(B1, 'Sonuç Testi', 47, [18], 4, last=50); blk(B1, 'MR Testi', 51, [8, 7], last=54)
# 2. bölüm
blk(B2, ISI, 59, [4], last=60); blk(B2, 'Giriş Testi', 61, [9, 9], last=64)
blk(B2, 'Gelişme Testi', 65, [8, 10, 9, 9], last=72); blk(B2, 'Sonuç Testi', 73, [18], 4, last=76); blk(B2, 'MR Testi', 77, [9], last=78)
# 3. bölüm
blk(B3a, ISI, 81, [4, 4], last=84); blk(B3a, 'Giriş Testi', 85, [10, 8], last=88)
blk(B3a, 'Gelişme Testi', 89, [9, 9, 9, 8, 8, 7, 9, 9, 10, 8, 9, 8, 8, 8, 9, 8, 8, 8, 8, 8, 8], last=130)
blk(B3a, 'Sonuç Testi', 131, [36], 8, last=138)
blk(B3b, 'Giriş Testi', 139, [4], last=140); blk(B3b, 'Gelişme Testi', 141, [4, 4], last=144)
blk(B3b, 'Sonuç Testi', 145, [4], last=146); blk(B3b, 'MR Testi', 147, [8, 7, 8], last=152)
# 4. bölüm
blk(B4, ISI, 155, [4, 4], last=158); blk(B4, 'Giriş Testi', 159, [8, 8], last=162)
blk(B4, 'Gelişme Testi', 163, [9, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 8, 8, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 8], last=214)
blk(B4, 'Sonuç Testi', 215, [32], 8, last=222); blk(B4, 'MR Testi', 223, [8, 8, 8, 7], last=230)
# 5. bölüm
blk(B5, ISI, 233, [4, 4], last=236); blk(B5, 'Giriş Testi', 237, [8, 8], last=240)
blk(B5, 'Gelişme Testi', 241, [8, 8, 8, 8, 7, 8, 8, 8, 8, 7, 8, 8, 6, 7, 7, 8, 6, 8, 8, 8, 7, 8, 8], last=286)
blk(B5, 'Sonuç Testi', 287, [31], 8, last=294); blk(B5, 'MR Testi', 295, [8, 7, 7], last=300)
# 6. bölüm
blk(B6a, 'Tematik Test', 303, [8, 7, 8, 7, 8, 7, 8, 8, 8, 7, 8, 8, 8, 8, 8], last=332)
blk(B6b, 'Giriş Testi', 333, [8], last=334); blk(B6b, 'Gelişme Testi', 335, [8, 8, 8], last=340); blk(B6b, 'Sonuç Testi', 341, [8], last=342)
blk(B6c, 'Özel Test', 343, [8, 4, 2, 2, 3, 3], last=354)
for r in par:
    if r[4] == ISI:
        r[1] = r[1] + ' (çözümlü)'

NEW = [
    {'id': 'tytmat-den-eyb12', 'type': 'den', 'exam': 'TYT', 'ders': 'Matematik', 'name': 'Eyüp B. TYT İlk 12 Konu Mini Deneme', 'items': eyb_items},
    {'id': 'tytmat-den-anil12', 'type': 'den', 'exam': 'TYT', 'ders': 'Matematik', 'name': 'Anıl Hoca İlk 12 Soru Denemeleri', 'items': a12_items},
    {'id': 'tytmat-den-anilpr', 'type': 'den', 'exam': 'TYT', 'ders': 'Matematik', 'name': 'Anıl Hoca Problemler 20+1 Deneme', 'ks': PRK, 'items': pr_items},
    {'id': 'tyttr-par-limit', 'type': 'sb', 'exam': 'TYT', 'ders': 'Türkçe', 'name': 'Limit Kronometre Paragraf SB', 'items': par},
]

if __name__ == '__main__':
    path = '/home/claude/site/sources_all.json'
    S = json.load(open(path))
    ids = {s['id'] for s in NEW}
    S = [s for s in S if s['id'] not in ids]
    # deneme kitapları ilgili dersin soru bankalarından sonra, paragraf Türkçe kaynaklarının yanına
    def ins_after(lst, pred, objs):
        idx = max([i for i, s in enumerate(lst) if pred(s)], default=len(lst) - 1)
        return lst[:idx + 1] + objs + lst[idx + 1:]
    S = ins_after(S, lambda s: s['exam'] == 'TYT' and s['ders'] == 'Türkçe' and s['type'] == 'sb', [NEW[3]])
    S = S + NEW[:3]
    json.dump(S, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('paragraf testleri:', len(par), 'soru:', sum(r[3] for r in par))
    from collections import Counter
    print(Counter(r[0] for r in par))
    um = Counter(q[0] for it in eyb_items + a12_items for q in it[6]['q'] if not q[1])
    print('eşlenmeyen etiketler:', um)
    km = Counter(q[1] for it in eyb_items for q in it[6]['q'])
    print('Eyüp konu dağılımı:', km.most_common())
    print('Anıl 12 zorluk ort.:', [it[6]['z'] for it in a12_items])
