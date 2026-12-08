"""TYT Problemler kitapları (Aralık 2026): Aktif, 345 Start, 345 0 Risk, Apotemi, Hız ve Renk, Orijinal
soru bankaları/fasikülleri ve Mert Hoca TYT Problemler Konu Denemeleri.
Taranmış PDF'lerden (OCR + sayfa sayfa görsel kontrol) çıkarıldı. sources_all.json'a ekler (aynı id varsa değiştirir).
Sayfa numaraları kitabın kendi sayfa numaralarıdır."""
import json, os

OO, SK, YA, IS, HI, YU, KA, GR = ('Oran-Orantı', 'Sayı ve Kesir Problemleri', 'Yaş Problemleri', 'İşçi Problemleri',
    'Hız Problemleri', 'Yüzde Problemleri', 'Karışım Problemleri', 'Grafik Problemleri')
SM, PER, KR = 'Sayısal Mantık Problemleri', 'EBOB-EKOK', 'Problemler – Karma Testler'
EX, OSY = 'Konu Anlatımı', "ÖSYM'de Çıkmış"


def it(konu, ad, sayfa, n, tur, lv='', ca=None):
    r = [konu, ad, str(sayfa), n, tur, lv]
    if ca:
        assert len(ca) == n, (ad, n, ca)
        r.append({'ca': ca})
    return r


def ex(konu, ad, sayfa, n):
    return it(konu, ad + ' (çözümlü)', sayfa, n, EX, 'Kolay')


def pg(a, b=None):
    return str(a) if b is None or b == a else '%d-%d' % (a, b)


# ------------------------------------------------------------------ Aktif
def aktif():
    I = []
    def kt(konu, nm, a, ca):
        I.append(it(konu, nm, pg(a, a + 1 if len(ca) <= 16 else a + 2), len(ca), 'Konu Testi', 'Orta', ca))
    def kav(konu, n0, n1, a, b, note=''):
        I.append(ex(konu, 'Kavrama · Örnek %d–%d%s' % (n0, n1, note), pg(a, b), n1 - n0 + 1))
        I.append(it(konu, 'Uygulama · Soru %d–%d%s' % (n0, n1, note), pg(a, b), n1 - n0 + 1, 'Uygulama', 'Kolay'))
    kav(OO, 1, 23, 5, 13); kav(OO, 24, 43, 14, 22)
    for i, (a, ca) in enumerate([(23, 'CDADCDDBCADA'), (25, 'DBECCECDDEB'), (27, 'CDDCACCCEDE'), (29, 'AEBDAEEDBEC')], 1):
        kt(OO, 'Oran-Orantı · Konu Testi %d' % i, a, ca)
    kav(SK, 1, 23, 31, 42); kav(SK, 24, 45, 43, 54)
    sk = ['DAEACDCEBDBBCDE', 'BECDCDBEAABD', 'AEBCDEDBCEEE', 'DACCBAEEADA', 'DCBBAEDADC', 'CCBCBACBEDC',
          'DEDADADC', 'CDCBBED', 'BDCCBDEDB', 'CAEDDDDAE', 'EDCCAECEB', 'ACDADBEDE']
    for i, ca in enumerate(sk, 1):
        kt(SK, 'Sayı-Kesir · Konu Testi %d' % i, 55 + 2 * (i - 1), ca)
    kav(YA, 1, 15, 79, 84)
    for i, (a, ca) in enumerate([(85, 'DCDEBBCDBEAEDC'), (87, 'DADEEBDCCACA'), (89, 'BECAEBDEBBD')], 1):
        kt(YA, 'Yaş · Konu Testi %d' % i, a, ca)
    kav(IS, 1, 15, 91, 97, ' (s. 92-93 PDF\'te yok)')
    kt(IS, 'İşçi · Konu Testi 1', 98, 'DAEBCBADACCBBEA')
    kt(IS, 'İşçi · Konu Testi 2', 100, 'EEADADADBBCEDECDA')
    kav(YU, 1, 26, 103, 114)
    for i, (a, ca) in enumerate([(115, 'DBEBEBBAACABAE'), (117, 'ECEEDECECCADB'), (119, 'AEDCDDCCACBEC'), (121, 'DCCBBEDBEBDE')], 1):
        kt(YU, 'Yüzde · Konu Testi %d' % i, a, ca)
    kav(KA, 1, 14, 123, 128)
    for i, (a, ca) in enumerate([(129, 'ACDBEDCECECABABD'), (131, 'DDBCCABDAC'), (133, 'ACABBCCBCABE')], 1):
        kt(KA, 'Karışım · Konu Testi %d' % i, a, ca)
    kav(HI, 1, 21, 135, 146)
    for i, (a, ca) in enumerate([(147, 'BCECBBCBBCBECBA'), (149, 'BABADABCBE'), (151, 'EBEBDECBCD'), (153, 'EDEDDCEBC')], 1):
        kt(HI, 'Hareket · Konu Testi %d' % i, a, ca)
    kav(GR, 1, 16, 155, 164)
    for i, (a, ca) in enumerate([(165, 'DCABCDCBE'), (167, 'CEAEDEDEBD'), (169, 'DACCEBDCB'), (171, 'ADCDDEAEB')], 1):
        kt(GR, 'Grafik · Konu Testi %d' % i, a, ca)
    kav(SM, 1, 18, 173, 180)
    for i, (a, ca) in enumerate([(181, 'ADECDEDEAECA'), (183, 'DCCACDBCCCDC'), (185, 'BCBBDBECBD'), (187, 'CDCBACAAD')], 1):
        kt(SM, 'Mantık · Konu Testi %d' % i, a, ca)
    I.append(it(KR, "ÖSYM Çıkmış Sorular", '189-192', 22, OSY, '', 'DEDEEBCBCDEDBCDCBAAABD'))
    return {'id': 'tytmat-akt-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik',
            'name': 'Aktif Kuvvet Serisi TYT Problemler SB', 'items': I}


# ------------------------------------------------------------------ 345 Start
def start345():
    I = []
    def sec(konu, ad, ca_ex, ka, ob, sg):
        if ca_ex:
            I.append(ex(konu, ad + ' · Çözüm Asistanı Örnekleri', ca_ex[0], ca_ex[1]))
        for i, (p, ca) in enumerate(ka, 1):
            I.append(it(konu, ad + ' · Konuya Alış %d' % i, p, len(ca), 'Konuya Alış', 'Kolay', ca))
        for i, (p, ca) in enumerate(ob, 1):
            I.append(it(konu, ad + " · 0'dan Başla %d" % i, pg(p, p + 1), len(ca), "0'dan Başla", 'Kolay', ca))
        for i, (p, ca) in enumerate(sg, 1):
            I.append(it(konu, ad + ' · Sınava Geçiş %d' % i, pg(p, p + 1), len(ca), 'Sınava Geçiş', 'Orta', ca))
    sec(SK, 'Sayı', ('8-14', 7),
        [(7, 'CBECEACACD'), (9, 'EEBACDE'), (11, 'CDDABBE'), (13, 'BCACAECB'), (15, 'CBDACBCD')],
        [(16, 'DEBDAACDBACEDCBDB'), (18, 'BCDCAEACCDCACC'), (20, 'CDAEABDBEABB'), (22, 'DEDEBEAAEADDDAE'), (24, 'DEBCECADDBEB'),
         (26, 'CABCBCDAEDCB'), (28, 'EBACBDCCEEBCD'), (30, 'CACCDBBDECA')],
        [(32, 'DCADCDECDC'), (34, 'BDBCBDBBAC'), (36, 'ABCDBDECEE'), (38, 'CBCDCDADE'), (40, 'ABCBEBBCE'), (42, 'ECDDCABDDBB'),
         (44, 'CEEBDBEC'), (46, 'EACBECAD'), (48, 'CEDCBDAE')])
    sec(SK, 'Kesir', ('54-58', 6),
        [(53, 'BEBDBCABA'), (55, 'DCCADEEB'), (57, 'DCBEAACB'), (59, 'AECAAE')],
        [(60, 'EDBCAEBDBEDAAC'), (62, 'DBCACCEDCCAEED'), (64, 'CDCECEEDDA'), (66, 'ADAABBEADC'), (68, 'DABEECECDC')],
        [(70, 'ADEAACAEABAD'), (72, 'BEBCABDCBC'), (74, 'CCADCCEACDE'), (76, 'ACDCDDEBE'), (78, 'EDDBBAED')])
    sec(YA, 'Yaş', ('84', 2), [(83, 'BADCCEEB'), (85, 'DAEACBC')],
        [(86, 'BEAABCDEAEAEBDC'), (88, 'ECCEBBDAAEBABCCB'), (90, 'ACCBEABADAAEBD'), (92, 'ABCDDCBDDECBCC')],
        [(94, 'BDECABCEBCDEBD'), (96, 'ABBEDABBCDAE'), (98, 'ACDEBBBCDADC'), (100, 'BDCBDDBECBD'), (102, 'DAAAEACACCE')])
    sec(YU, 'Yüzde', ('108-112', 6), [(107, 'DDBABEDBC'), (109, 'EBCABEAB'), (111, 'ABCDBEBC'), (113, 'BAECCEC')],
        [(114, 'EECADDCDBAADCABEDB'), (116, 'CBABEEDDAACEBADA'), (118, 'DBCCAEEADEBCB'), (120, 'EBBDDCEDBCDEBA'),
         (122, 'ADBDCEACDDAAEB'), (124, 'ADACBEBDCACBB')],
        [(126, 'CDAEACBDCC'), (128, 'BDEBCBDEBACD'), (130, 'ADCADDDBBDC'), (132, 'ECBDBBBECE'), (134, 'DCEAADABDBA')])
    sec(HI, 'Hareket', ('138-142', 6), [(139, 'BCADEBB'), (141, 'EBBEAC'), (143, 'DDCBA'), (145, 'CDDDAC')],
        [(146, 'BCBEECDABCBDADB'), (148, 'BEECBABCADEBCB'), (150, 'CDEBAABDBCA'), (152, 'CBEACDADAE'), (154, 'AEBCCDBAACCE')],
        [(156, 'DCCBADAEB'), (158, 'ABEDCACECA'), (160, 'BDCBDBABE'), (162, 'CDBABEDDCA'), (164, 'ABDEDEBB'), (166, 'BDBEADCC')])
    sec(GR, 'Grafik', None, [(171, 'ACAB'), (173, 'DABD')],
        [(174, 'DCBAEEEB'), (176, 'CACBBDAD'), (178, 'BBBEDADC'), (180, 'BDEABCA'), (182, 'CADDDBBE')],
        [(184, 'CDBAADC'), (186, 'EEADCBA'), (188, 'BDADCCE'), (190, 'BAECDD'), (192, 'DBBCEAD')])
    return {'id': 'tytmat-345start-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik',
            'name': '345 Start Problemler', 'items': I}


# ------------------------------------------------------------------ 345 0 Risk
def risk():
    I = [ex(SK, 'Bilinmeyen Nasıl Kullanılır? · Örnek 1–6', '9-11', 6)]
    def nc(konu, ad, sayfa, ci, su, ss):
        if ci: I.append(ex(konu, ad + ' · Nasıl Çözülür? – Çözümü İncele', sayfa, ci))
        if su: I.append(it(konu, ad + ' · Nasıl Çözülür? – Soruda Uygula', sayfa, su, 'Soruda Uygula', 'Kolay'))
        if ss: I.append(it(konu, ad + ' · Sıra Sende (boşluk doldurma)', sayfa, ss, 'Sıra Sende', 'Kolay'))
    def ev(konu, ad, i, sayfa, n, note=''):
        I.append(it(konu, ad + ' · Eksik Verili Sorular %d%s' % (i, note), sayfa, n, 'Eksik Verili', 'Orta'))
    def es(konu, ad, i, sayfa, kisa, uzun):
        I.append(it(konu, ad + ' · Esnek Sorular %d – Kısa hâli' % i, sayfa, len(kisa), 'Esnek Sorular', 'Orta', kisa))
        I.append(it(konu, ad + ' · Esnek Sorular %d – Uzun hâli' % i, sayfa, len(uzun), 'Esnek Sorular', 'Orta', uzun))
    def tp(konu, ad, sayfa):
        I.append(ex(konu, ad + ' · Tıpatıp Sorular (2 klasik + 2 TYT tarzı)', sayfa, 4))
    def os(konu, ad, lst):
        for i, (sayfa, ca) in enumerate(lst, 1):
            I.append(it(konu, ad + ' · ÖSYM Tarzında Sorular %d' % i, sayfa, len(ca), 'ÖSYM Tarzı', 'Orta', ca))
    nc(SK, 'Sayı', '14-41', 23, 51, 20)
    ev(SK, 'Sayı', 1, '42-43', 12); ev(SK, 'Sayı', 2, '44-45', 9)
    es(SK, 'Sayı', 1, '46-47', 'CCBA', 'BBCE'); es(SK, 'Sayı', 2, '48-49', 'AEBA', 'BACC'); tp(SK, 'Sayı', '50-51')
    os(SK, 'Sayı', [('52-53', 'BDEDADBCC'), ('54-55', 'BACBDAD'), ('56-57', 'BADBCAC'), ('58-59', 'BDCAAECC'),
                    ('60-61', 'AEBDBCB'), ('62-63', 'ADBBCE'), ('64-66', 'ACBCBCDAA')])
    nc(SK, 'Kesir', '68-79', 11, 19, 18)
    ev(SK, 'Kesir', 1, '80-81', 11); ev(SK, 'Kesir', 2, '82-83', 11)
    es(SK, 'Kesir', 1, '84-85', 'CABA', 'EEAD'); es(SK, 'Kesir', 2, '86-87', 'DACD', 'BCAA'); tp(SK, 'Kesir', '88-89')
    os(SK, 'Kesir', [('90-91', 'EDDCECCB'), ('92-93', 'ACEDDDBC'), ('94-95', 'DAABDCA'), ('96-98', 'EDCEADCCB')])
    nc(YA, 'Yaş', '100-107', 8, 17, 10)
    ev(YA, 'Yaş', 1, '108-109', 12); ev(YA, 'Yaş', 2, '110-111', 9)
    es(YA, 'Yaş', 1, '112-113', 'DDBACB', 'BCCEDD'); tp(YA, 'Yaş', '114-115')
    os(YA, 'Yaş', [('116-117', 'CDECBCACA'), ('118-119', 'DABADBDBC'), ('120-121', 'BDEECEB'), ('122-124', 'ACBBDDEDA')])
    nc(YU, 'Yüzde', '126-143', 18, 38, 22)
    ev(YU, 'Yüzde', 1, '144-145', 13); ev(YU, 'Yüzde', 2, '146-147', 7)
    es(YU, 'Yüzde', 1, '148-149', 'DCBA', 'ADCB'); es(YU, 'Yüzde', 2, '150-151', 'EEAB', 'AACC'); tp(YU, 'Yüzde', '152-153')
    os(YU, 'Yüzde', [('154-155', 'DABDEDBB'), ('156-157', 'DCCDCCD'), ('158-159', 'CBBDCEE'), ('160-162', 'EECDBBABC')])
    nc(KA, 'Karışım', '164-175', 10, 18, 13)
    ev(KA, 'Karışım', 1, '176-177', 12)
    ev(KA, 'Karışım', 2, '178', 5, ' (ilk 5 soru; s. 179 PDF\'te yok)')
    nc(IS, 'Emek', '239', 1, 2, 0)
    ev(IS, 'Emek', 1, '240-241', 11); ev(IS, 'Emek', 2, '242-243', 8)
    es(IS, 'Emek', 1, '244-245', 'CAAB', 'BDCA'); es(IS, 'Emek', 2, '246-247', 'BDDD', 'EEAB'); tp(IS, 'Emek', '248-249')
    os(IS, 'Emek', [('250-251', 'CAEEBCCACB'), ('252-253', 'DCCBDBBDB'), ('254-256', 'EEEAEDABE')])
    nc(GR, 'Grafik', '258-265', 4, 8, 8)
    I.append(ex(GR, 'Grafik · Grafik Nasıl Çizilir? – Çizimi İncele', '266-269', 3))
    I.append(it(GR, 'Grafik · Grafik Nasıl Çizilir? – Soruda Uygula', '267-269', 4, 'Soruda Uygula', 'Kolay', 'AABB'))
    ev(GR, 'Grafik', 1, '270-271', 7); ev(GR, 'Grafik', 2, '272-273', 6)
    os(GR, 'Grafik', [('274-275', 'BBEBEE'), ('276-277', 'DBADAEB'), ('278-280', 'BDADCB')])
    return {'id': 'tytmat-345risk-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik',
            'name': '345 0 Risk Problemler SB', 'items': I}


# ------------------------------------------------------------------ Apotemi
def apotemi():
    I = []
    def ap(konu, ad, sayfa, n, tur='Adım Pekiştirme', lv='Orta'):
        I.append(it(konu, ad, sayfa, n, tur, lv))
    I.append(ex(SM, 'Bölüm 1 Genel Yetenek · Örnek 1–7', '9-12', 7))
    for i, n in enumerate([8, 6, 7, 7, 6, 8, 7, 5], 1):
        ap(SM, 'Bölüm 1 Genel Yetenek · Adım Pekiştirme Testi %d' % i, pg(13 + 2 * (i - 1), 14 + 2 * (i - 1)), n)
    sec = [  # (konu, ad, örnek sayfa, örnek, [(test sayfa, soru)])
        (OO, 'Doğru Orantı', '31-32', 5, [('33', 5)]),
        (OO, 'Ters Orantı', '34-35', 6, [('36', 6)]),
        (SK, 'Sayı Problemleri', '37-42', 17, [('43-44', 11), ('45-46', 9), ('47-48', 9), ('49-50', 8), ('51-52', 7)]),
        (SK, 'Denklem Kurarak Çözülen Sayısal Mantık Problemleri', '53-56', 9, [('57-58', 8), ('59-60', 8)]),
        (SK, 'Yaş Üzüm – Yaş Sabun Problemleri', '61-62', 6, [('63', 6)]),
        (SK, 'Mum Problemleri', '64-65', 5, [('66', 6)]),
        (SK, 'Özel Sayı Türü Problemleri', '67-68', 6, [('69-70', 8)]),
        (PER, 'Tekrar Eden Durum Problemleri', '71-72', 6, [('73-74', 11)]),
        (SK, 'Kesir Problemleri', '75-77', 6, [('78-80', 12)]),
        (SK, 'Boş Kap Ağırlığı Problemleri', '81', 3, [('82', 4)]),
        (SK, 'Maliyetteki Artış Problemleri', '83-84', 7, [('85', 6)]),
        (SK, 'Tel – Çubuk Kesilen Problemler', '86', 2, [('87', 5)]),
    ]
    def add(sec):
        for konu, ad, es_, en, tests in sec:
            I.append(ex(konu, ad + ' · Örnekler', es_, en))
            for i, (s, n) in enumerate(tests, 1):
                ap(konu, ad + ' · Adım Pekiştirme Testi' + (' %d' % i if len(tests) > 1 else ''), s, n)
    add(sec)
    for i, (s, n) in enumerate([('89-91', 12), ('95-96', 8), ('99-100', 8), ('101-102', 10), ('103-104', 7), ('105-106', 8), ('107-108', 8)], 1):
        ap(KR, 'Bölüm 2 · Adım Güçlendirme Testi %d' % i, s, n, 'Adım Güçlendirme', 'Orta-Zor')
    I.append(ex(YA, 'Yaş Problemleri · Örnekler 1', '111-112', 5)); ap(YA, 'Yaş Problemleri · Adım Pekiştirme Testi 1', '113', 6)
    I.append(ex(YA, 'Yaş Problemleri · Örnekler 2', '114-115', 5)); ap(YA, 'Yaş Problemleri · Adım Pekiştirme Testi 2', '116', 6)
    add([(IS, 'İşçi Problemleri', '117-122', 15, [('123-125', 16)]),
         (HI, 'Hız Problemleri', '126-134', 19, [('135-136', 9), ('137-139', 9)]),
         (YU, 'Yüzde Problemleri', '140-142', 10, [('143-144', 10)]),
         (YU, 'Kâr – Zarar Problemleri', '145-147', 9, [('148-150', 15)]),
         (KA, 'Karışım Problemleri', '151-154', 9, [('155-157', 16)]),
         (GR, 'Grafik Problemleri', '158-160', 5, [('161-163', 11)])])
    for i, (s, n) in enumerate([('164-165', 9), ('168-169', 10), ('170-171', 8), ('172-173', 7), ('174-175', 8), ('176-177', 8), ('178-180', 14)], 1):
        ap(KR, 'Bölüm 3 · Adım Güçlendirme Testi %d' % i, s, n, 'Adım Güçlendirme', 'Orta-Zor')
    for ad, s, n in [('Sayı Paylaşımı Problemleri', '183-184', 5), ('Sayı Tabloları Problemleri', '185-186', 4),
                     ('Sayı ve Şekil Örüntüleri', '187-190', 8), ('Özel Tanımlama Problemleri', '191-192', 5),
                     ('Permütasyon Kullanılan Problemler', '193-196', 9)]:
        I.append(ex(SM, 'Bölüm 4 · ' + ad + ' · Örnekler', s, n))
    for i, n in enumerate([6, 8, 8, 8, 6, 6, 7, 6, 7], 1):
        ap(SM, 'Bölüm 4 Sayısal Mantık · Adım Güçlendirme Testi %d' % i, pg(199 + 2 * (i - 1), 200 + 2 * (i - 1)), n, 'Adım Güçlendirme', 'Orta-Zor')
    for i, n in enumerate([8, 8, 7, 8, 8, 9, 8, 8, 8, 10], 1):
        s = pg(219 + 2 * (i - 1), 220 + 2 * (i - 1)) if i < 10 else '237-240'
        ap(KR, 'Maraton Testi %d' % i + (' (PDF 240. sayfada bitiyor)' if i == 10 else ''), s, n, 'Maraton Testi', 'Zor')
    return {'id': 'tytmat-apo-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik',
            'name': 'Apotemi TYT Problemler Fasikülü', 'items': I}


# ------------------------------------------------------------------ Hız ve Renk
def hizrenk():
    I = []
    M, K, T = ('Mavi Hız Testi (Konu Kavrama)', 'Kolay-Orta'), ('Kırmızı Hız Testi (Konu Pekiştirme)', 'Orta'), ('Turuncu Hız Testi', 'Orta-Zor')
    def sec(konu, ad, es_, en, a, tests):
        I.append(ex(konu, ad + ' · Çözümlü Örnekler', es_, en))
        for i, (kind, ca) in enumerate(tests, 1):
            I.append(it(konu, '%s · %02d %s' % (ad, i, kind[0]), pg(a + 2 * (i - 1), a + 1 + 2 * (i - 1)), len(ca), kind[0].split(' (')[0], kind[1], ca))
    sec(OO, 'Oran-Orantı', '6-8', 12, 9, [(M, 'DCEDEDABCBADDBE'), (M, 'CDDDBCBEBCEAAC'), (K, 'DBEDBEBA'), (K, 'EEBAECBC'), (T, 'DEACADBC'), (T, 'ABDECDAE')])
    sec(SK, 'Sayı', '22-28', 26, 29, [(M, 'AEDBCDBEDEABCEB'), (M, 'ABCDBABBEEADADB'), (M, 'CECABAADEEBE'), (M, 'BABECAEC'),
        (K, 'AAADCCBE'), (K, 'DDACACBA'), (K, 'DEBADABC'), (K, 'ADCEDCDC'), (K, 'CBDEAADA'), (K, 'CCAACDDC'),
        (T, 'CAEADDBC'), (T, 'ACEAECAC'), (T, 'BBAEEBBC'), (T, 'DECACDAB')])
    sec(YA, 'Yaş', '57-60', 14, 61, [(M, 'EABCDCBAABECDBA'), (M, 'AEADEBCBEEBCA'), (K, 'BDDEDCCE'), (K, 'BBCDBECA'), (T, 'EADBCDCB'), (T, 'ECDDCCDC')])
    sec(YU, 'Yüzde', '73-76', 15, 77, [(M, 'ABECDCAEDCCDBBA'), (M, 'BBDCEDCABAACCD'), (K, 'BABBCBDE'), (K, 'ABDACAEC'), (T, 'ABDDCBBC'), (T, 'CEEAEEDA')])
    sec(YU, 'Kâr-Zarar', '90-92', 12, 93, [(M, 'ACBDDAAEBDACECB'), (M, 'BBCDDAEECCEAADC'), (K, 'AEAACCBA'), (K, 'CEEADCBD'), (T, 'BADBDDAC'), (T, 'ECCAAAEA')])
    sec(KA, 'Karışım', '106-108', 12, 109, [(M, 'ABCEABBCBBDEAEE'), (M, 'DCCEACDABBCAA'), (K, 'EAEDBBBA'), (K, 'BCCBEABD'), (T, 'DCCDECAC'), (T, 'BCDADDBE')])
    sec(IS, 'İşçi', '122-124', 12, 125, [(M, 'DCCDCAEEBACADAA'), (M, 'BACDBEDEACAEBCA'), (K, 'EDEBBBCB'), (K, 'CDCCADBA'), (T, 'BBBDBEAA'), (T, 'EABBCDDA')])
    sec(HI, 'Hareket', '139-142', 16, 143, [(M, 'CADAEBBDBADCD'), (M, 'ADDCBBDDCEACA'), (K, 'BDCEBAAA'), (K, 'ACEBBDCB'), (K, 'AEAACCEC'), (T, 'DBBDBBDD'), (T, 'CEBEEBCA')])
    den = [('157-160', 'AEEBCDEACAAC', 'Deneme 1'), ('162-165', 'DDBAEBBCBABD', 'Deneme 2'), ('167-170', 'CECDAABABBBD', 'Deneme 3'),
           ('172-175', 'CCCBBCCCAEAB', 'Deneme 4'), ('177-180', 'DCEACDDAEDDB', 'Deneme 5'),
           ('182-185', 'ABCCBDECBBEB', 'Deneme 6 – TYT 2024 Problem Soruları'), ('187-190', 'BDCBDDADECAE', 'Deneme 7 – MSÜ 2024 Problem Soruları')]
    for s, ca, ad in den:
        I.append(it(KR, ad, s, 12, OSY if '2024' in ad else 'Deneme', '' if '2024' in ad else 'Orta', ca))
    return {'id': 'tytmat-hr-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik',
            'name': 'Hız ve Renk TYT Problemler SB', 'items': I}


# ------------------------------------------------------------------ Orijinal
def orijinal():
    I = []
    def sec(konu, bol, ad, ex_, osy, kts, ots):
        for s, n, nm in ex_:
            I.append(ex(konu, '%d. Bölüm %s · %s' % (bol, ad, nm), s, n))
        if osy:
            I.append(it(konu, "%d. Bölüm %s · ÖSYM'de Çıkmış Sorular (çözümlü)" % (bol, ad), osy[0], osy[1], OSY))
        k = 0
        for s, ca in kts:
            k += 1; I.append(it(konu, '%d. Bölüm %s · Kazanım Testi %d' % (bol, ad, k), s, len(ca), 'Kazanım Testi', 'Kolay', ca))
        for s, ca in ots:
            k += 1; I.append(it(konu, '%d. Bölüm %s · ÖSYM Tarzı Test %d' % (bol, ad, k), s, len(ca), 'ÖSYM Tarzı', 'Orta', ca))
    sec(OO, 1, 'Oran-Orantı', [('4-11', 25, 'Kazanım Örnekleri 1–25')], ('6-11', 3),
        [('12-13', 'CBBBCDCCCCAE'), ('14-15', 'DDDEDBDDBBBA')],
        [('16-17', 'DCECDCCD'), ('18-19', 'EEBBCCBC'), ('20-21', 'BEDABEBD'), ('22-23', 'ACDDCDEB'), ('24-25', 'DDCEDDEC')])
    sec(SK, 2, 'Sayı', [('27-32', 25, 'Kazanım Örnekleri 1–25')], ('29-32', 3),
        [('33-34', 'ADBAABDECBCBB'), ('35-36', 'BBDBDACBAEEC'), ('37-38', 'DECAEDAAECBA')],
        [('39-40', 'EDEBCCBEDCBB'), ('41-42', 'CCDEBDDD'), ('43-44', 'CDCCBCCB'), ('45-46', 'AEDABBDB'), ('47-48', 'ABBDDCAB'),
         ('49-50', 'CBABEEBD'), ('51-52', 'DEEDDEAD'), ('53-54', 'CCEBCECC')])
    sec(SK, 3, 'Kesir', [('56-57', 9, 'Kazanım Örnekleri 1–9')], None,
        [('58-59', 'ECDAEBBEBCBC'), ('60-61', 'CBACDEAEADBB')], [('62-63', 'BCDCDADDC'), ('64-65', 'BEBCCACBC'), ('66-67', 'BBCACBDD')])
    sec(YA, 4, 'Yaş', [('69-70', 10, 'Kazanım Örnekleri 1–10')], None, [('71-72', 'DBAACBCCDEABAB')],
        [('73-74', 'ABDAADDBDD'), ('75-76', 'EBDEDBCBE'), ('77-78', 'DDCDBDACCB'), ('79-80', 'ADDCBCDA')])
    sec(IS, 5, 'İşçi', [('82-84', 13, 'Kazanım Örnekleri 1–13')], ('84', 1), [('85-86', 'DDCBCBECEBCC')],
        [('87-88', 'ECBEBBDCCAB'), ('89-90', 'DCCECBAC'), ('91', 'BCDC')])
    sec(YU, 6, 'Yüzde – Kâr-Zarar', [('93-94', 9, 'Yüzde · Kazanım Örnekleri 1–9'), ('95-96', 11, 'Kâr-Zarar · Kazanım Örnekleri 1–11')], ('94-95', 3),
        [('97-98', 'AADBEBEDEBEDE'), ('99-100', 'DCCCAADCCBDDDA'), ('101-102', 'CBDBDABDCDDCC')],
        [('103-104', 'DEABEEDBCE'), ('105-106', 'DDDBCCDE'), ('107-108', 'DCEBCBAD'), ('109-110', 'BCCCEDEA'),
         ('111-112', 'ECADDBCB'), ('113-114', 'ADBBEDEAD'), ('115-116', 'BDCBDCEA')])
    sec(KA, 7, 'Karışım', [('118-119', 11, 'Kazanım Örnekleri 1–11')], None, [('120-121', 'CDBBBCCCACACAD')],
        [('122-123', 'DCDBCDAAC'), ('124-125', 'BBDDBBDCD'), ('126-127', 'CCCADDDCE')])
    sec(HI, 8, 'Hareket', [('129-133', 15, 'Kazanım Örnekleri 1–15')], ('130-133', 3),
        [('134-135', 'EBDDCEBECBCCB'), ('136-137', 'CCABCBDBACCDE')],
        [('138-139', 'AACABDEECB'), ('140-141', 'AACEADAE'), ('142-143', 'EEEADAEC'), ('144-145', 'EDAADDDDB'),
         ('146-147', 'DAECCBACD'), ('148-149', 'DCCABCACC')])
    sec(SM, 9, 'Periyodik – Grafik – Sayısal Mantık', [('151-157', 21, 'Kazanım Örnekleri 1–21')], ('152-157', 5),
        [('158-159', 'EEBBDADCE'), ('160-161', 'BDCCDDECA'), ('162-163', 'BDDCEDCD'), ('164-165', 'DDCDCBCBA')],
        [('166-167', 'BEDADCDE'), ('168-169', 'DCEDDABB'), ('170-171', 'CDCCCADE')])
    den = ['BBCDEECCCCCB', 'CBDBBADADCDD', 'DDDBBEABECCA', 'DBBDDDADAAAD', 'CBBCACBECEEC', 'BBDBEDACCCDA',
           'AEBBCBBCEDDC', 'DCBBCECCCBCC', 'CEEDEDCCDBDB', 'CCDCCCBEDBED', 'CCBDCBBCDDDD']
    for i, ca in enumerate(den, 1):
        a = 173 + 3 * (i - 1)
        I.append(it(KR, '10. Bölüm · ÖSYM Tarzı Deneme %d' % i, pg(a, a + 2), 12, 'Deneme', 'Orta-Zor', ca))
    return {'id': 'tytmat-or-prob', 'type': 'sb', 'exam': 'TYT', 'ders': 'Matematik',
            'name': 'Orijinal TYT Problemler Fasikülü', 'items': I}


# ------------------------------------------------------------------ Mert Hoca (branş deneme)
def mert():
    keys = ['BEBDACDECCBA', 'DCCEBEBDADEA', 'BEACECBCCADD', 'BECDCADCCAEC', 'BDDDACEBBDDE', 'BCDEADDBEEDE', 'ACEADCDDAEDC',
            'ACADECECEBCC', 'DDBAECBDCBAC', 'CBBCEEBDCEBB', 'DBEDEDBBDBDC', 'DDDABDEEECEA', 'CDBADBDDDBCD', 'AABBAAADCDDB',
            'DACEAABADECC', 'ECABDBEDBAAC', 'DDCBEDDCACBB', 'DBCCEBDDCBBB', 'CEACDCADBBDC', 'EDDCCCECDDED']
    pages = ['3-7', '8-12', '13-17', '18-23', '24-27', '28-32', '33-36', '37-41', '42-46', '47-50', '51-55', '56-59', '60-63',
             '64-67', '68-72', '73-77', '78-82', '83-86', '87-91', '92-96']
    # 1. denemenin kitaptaki analiz tablosu: soru konusu + zorluk (1-5)
    a1 = [('Sayı Problemleri', SK, 2), ('Sayı Problemleri', SK, 2), ('Sayı Problemleri', SK, 3), ('Sayı Problemleri', SK, 2),
          ('Yaş Problemleri', YA, 3), ('Yüzde Problemleri', YU, 2), ('Kar Zarar Problemleri', YU, 4), ('Hareket Problemleri', HI, 3),
          ('Hareket Problemleri', HI, 4), ('Sıradışı Problemler', '', 2), ('Tablo-Grafik Problemleri', GR, 2),
          ('Periyodik Tekrar Eden Durum Problemleri', PER, 4)]
    I = []
    for i, (ca, p) in enumerate(zip(keys, pages), 1):
        meta = {'dk': 24, 'ca': ca}
        if i == 1:
            meta['q'] = [[l, k, z] for l, k, z in a1]; meta['z'] = 2.75
        I.append(['Denemeler', 'Deneme %d' % i, p, 12, 'Problem Denemesi', '', meta])
    return {'id': 'tytmat-den-mert-prob', 'type': 'den', 'exam': 'TYT', 'ders': 'Matematik',
            'name': 'Mert Hoca TYT Matematik Problemler Konu Denemeleri',
            'ks': [SK, YA, YU, IS, HI, KA, GR, OO, PER], 'items': I}


NEW = [aktif(), start345(), risk(), apotemi(), hizrenk(), orijinal()]
DEN = mert()

if __name__ == '__main__':
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sources_all.json')
    L = json.load(open(f, encoding='utf-8'))
    ids = {s['id'] for s in NEW} | {DEN['id']}
    L = [s for s in L if s['id'] not in ids]
    for s in L:  # Bilgi Sarmal simülasyon testlerinin konu adı ortak "karma" konusuna
        if s['id'] == 'tytmat-bs-prob':
            for r in s['items']:
                if r[0] == 'Problemler – Simülasyon Testleri':
                    r[0] = KR
    i = next(i for i, s in enumerate(L) if s['id'] == 'tytmat-bs-prob') + 1
    L[i:i] = NEW
    j = next(i for i, s in enumerate(L) if s['id'] == 'tytmat-den-anilpr') + 1
    L.insert(j, DEN)
    json.dump(L, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    for s in NEW + [DEN]:
        q = sum(r[3] for r in s['items']); e = sum(r[3] for r in s['items'] if r[4] == EX)
        k = sum(1 for r in s['items'] if len(r) > 6 and r[6].get('ca'))
        print('%-55s öge %3d  soru %4d  (çözümlü %3d)  anahtarlı öge %d' % (s['name'], len(s['items']), q, e, k))
