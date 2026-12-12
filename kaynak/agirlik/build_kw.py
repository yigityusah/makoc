# YKS konu ağırlıkları: unirehberi.com çıkmış soru dağılımı tabloları (2018–2026).
# Sütun sırası: 2026,2025,2024,2023,2022,2021,2020,2019,2018. '-' = 0.
import json
Y=[2026,2025,2024,2023,2022,2021,2020,2019,2018]
def row(s): return [0 if x in ('-','') else int(x) for x in s.split(',')]
T={}
T['TYT Türkçe']={
 'Ses Bilgisi':'-,-,-,1,-,1,-,1,3','Dil Bilgisi':'3,3,-,2,3,2,3,8,1','Noktalama':'2,2,2,2,2,2,2,1,1','Yazım Kuralları':'2,2,2,2,2,2,2,2,2',
 'Anlatım Bozukluğu':'-,-,-,-,-,-,-,-,1','Paragraf':'27,26,26,26,26,25,26,22,22','Cümlede Anlam':'3,3,5,4,3,3,6,3,7','Sözcükte Anlam':'3,4,5,3,4,5,1,3,3'}
T['TYT Matematik']={
 'Temel Kavramlar':'-,3,1,2,3,3,1,4,4','Sayı Basamakları':'1,1,2,1,1,2,1,2,1','Bölünebilme':'1,1,1,1,1,1,1,1,-','EBOB-EKOK':'-,-,1,-,-,-,-,-,-',
 'Rasyonel Sayılar':'1,1,2,2,2,-,3,1,-','Basit Eşitsizlikler':'-,1,-,3,1,1,1,-,1','Mutlak Değer':'1,1,2,1,1,1,1,1,1','Üslü Sayılar':'1,1,1,1,1,1,1,1,-',
 'Köklü Sayılar':'1,1,1,1,1,1,1,1,1','Çarpanlara Ayırma':'-,-,-,-,-,-,-,-,1','Oran-Orantı':'2,1,-,1,1,1,1,-,-','Denklem Çözme':'-,1,-,1,-,2,-,1,2',
 'Problemler':'15,12,11,10,13,11,13,12,11','Kümeler':'1,1,1,1,1,1,1,1,2','Mantık':'2,1,1,1,1,1,-,-,-','Fonksiyonlar':'1,1,1,1,1,1,2,2,1',
 'Polinomlar':'-,-,-,-,-,1,-,-,1','Permütasyon-Kombinasyon':'1,1,3,1,-,-,2,1,1','Olasılık':'1,1,1,1,1,1,1,1,2','Veri-İstatistik':'1,1,1,1,1,1,-,1,-'}
T['TYT Geometri']={
 'Açılar ve Üçgenler':'4,4,5,5,4,4,2,2,3','Çokgenler':'1,1,1,1,1,1,1,1,1','Yamuk':'1,1,1,1,-,-,2,-,1','Eşkenar Dörtgen':'-,-,-,-,1,-,-,-,-',
 'Deltoid':'1,-,-,-,-,1,-,-,-','Kare':'-,1,-,-,-,-,1,1,1','Dikdörtgen':'1,1,1,1,1,1,2,1,1','Çember ve Daire':'-,-,-,-,-,-,-,2,1',
 'Analitik Geometri':'-,-,-,-,1,1,-,1,1','Katı Cisimler':'2,2,2,2,2,2,2,2,2'}
T['AYT Geometri']={
 'Doğruda ve Üçgende Açı':'-,-,1,3,1,-,1,-,1','Özel Üçgenler':'-,-,-,-,-,-,2,-,2','Üçgende Alan, Benzerlik':'1,1,-,1,-,-,-,-,-',
 'Açı-Kenar Bağıntıları':'-,-,-,-,-,-,-,1,-','Çokgenler':'-,-,-,-,-,-,1,2,1','Özel Dörtgenler':'-,-,-,1,-,-,-,-,1','Çember ve Daire':'2,2,2,2,2,3,2,2,1',
 'Noktanın Analitiği':'1,1,1,1,1,2,1,-,-','Doğrunun Analitiği':'2,2,3,-,1,2,1,1,2','Dönüşüm Geometrisi':'1,1,-,1,1,-,1,1,1','Katı Cisimler':'1,1,1,1,2,1,1,1,1',
 'Çemberin Analitiği':'1,1,1,-,1,1,-,-,1'}
T['TYT Fizik']={
 'Fizik Bilimine Giriş':'-,-,-,-,-,-,1,-,1','Madde ve Özellikleri':'1,1,1,1,1,1,-,1,-','Kuvvet ve Hareket':'1,1,1,1,1,1,1,1,1','İş, Güç ve Enerji':'-,-,-,-,-,-,-,1,-',
 'Isı, Sıcaklık ve Genleşme':'1,1,1,1,1,1,-,1,1','Elektrostatik':'1,1,-,-,1,-,-,-,1','Elektrik ve Manyetizma':'-,-,1,2,-,1,1,1,-','Basınç':'-,-,-,-,1,1,1,-,-',
 'Kaldırma Kuvveti':'1,1,1,-,-,-,1,-,1','Dalgalar':'1,1,1,-,1,1,1,-,-','Optik':'1,1,1,2,1,1,1,2,2'}
T['TYT Kimya']={
 'Kimya Bilimi':'-,1,1,1,1,1,1,-,2','Atomun Yapısı':'1,1,1,-,-,-,1,1,-','Periyodik Tablo':'-,-,-,1,1,1,-,1,1','Maddenin Halleri':'1,1,1,1,1,1,1,1,1',
 'Kimyasal Türler Arası Etkileşimler':'2,1,1,1,1,1,1,1,1','Kimyasal Hesaplamalar':'1,-,1,-,-,1,1,-,-','Kimyanın Temel Kanunları':'-,-,-,1,1,-,-,-,1',
 'Asit, Baz ve Tuz':'1,1,1,1,1,1,1,1,-','Karışımlar':'1,1,1,1,1,1,1,1,-','Kimya Her Yerde':'-,-,-,-,-,-,-,1,1'}
T['TYT Biyoloji']={
 'Canlıların Ortak Özellikleri':'-,1,-,-,1,-,-,1,-','Canlıların Temel Bileşenleri':'1,-,1,1,-,1,1,1,1','Hücre ve Organeller':'1,-,1,1,1,1,1,-,-',
 'Madde Geçişleri':'1,1,-,-,-,-,-,-,1','Canlıların Sınıflandırılması':'-,1,1,1,1,1,1,1,1','Hücre Bölünmeleri ve Üreme':'1,1,1,1,1,1,1,1,1',
 'Kalıtım':'1,1,1,1,1,1,1,1,-','Ekosistem Ekolojisi':'1,-,1,1,-,1,-,1,1','Güncel Çevre Sorunları':'-,1,-,-,1,-,1,-,1'}
T['TYT Tarih']={
 'Tarih ve Zaman':'-,-,-,-,-,-,-,-,-','İlk ve Orta Çağlarda Türk Dünyası':'1,1,1,1,1,1,1,1,1','İslam Medeniyetinin Doğuşu':'-,-,-,-,-,-,-,-,-',
 'Türklerin İslamiyeti Kabulü ve İlk Türk-İslam Devletleri':'1,1,1,1,1,1,1,1,1','Beylikten Devlete Osmanlı':'1,1,-,-,1,-,-,1,1','Dünya Gücü Osmanlı':'-,-,1,-,-,-,-,-,-',
 'Değişim Çağında Avrupa ve Osmanlı':'-,-,-,-,-,-,-,-,-','Denge Stratejisi (1774-1914)':'-,-,-,1,-,1,1,-,1','XX. Yüzyıl Başlarında Osmanlı ve Dünya':'-,-,-,-,-,-,1,-,1',
 'Milli Mücadele':'1,1,1,1,1,1,1,1,-','Atatürkçülük ve Türk İnkılabı':'1,1,1,1,1,1,-,1,-'}
T['TYT Coğrafya']={
 'Doğa ve İnsan':'-,-,-,-,-,-,-,1,1','Dünyanın Şekli ve Hareketleri':'-,-,-,-,-,1,-,-,-','Coğrafi Konum':'-,-,-,-,-,-,-,-,-','Harita Bilgisi':'-,1,1,-,1,-,1,-,1',
 'İklim Bilgisi':'1,1,1,1,1,1,1,1,1','İç ve Dış Kuvvetler':'-,-,-,1,1,1,1,-,-','Nüfus ve Yerleşme':'1,1,1,1,-,1,1,2,1','Türkiyenin Yer Şekilleri':'1,-,-,-,-,-,-,-,-',
 'Ekonomik Faaliyetler':'-,-,-,-,1,-,-,-,-','Bölgeler':'1,1,1,1,-,1,1,-,-','Uluslararası Ulaşım Hatları':'-,-,-,-,-,-,-,-,-','Doğal Afetler':'1,1,1,1,1,-,-,1,1'}
T['TYT Felsefe']={
 'Felsefenin Konusu':'1,-,1,2,1,2,-,1,-','Bilgi Felsefesi':'1,3,1,2,2,-,1,1,2','Bilim Felsefesi':'-,1,-,-,-,-,-,1,-','Varlık Felsefesi':'1,-,1,-,1,1,1,-,1',
 'Ahlak Felsefesi':'-,1,1,1,1,-,2,1,1','Siyaset Felsefesi':'-,-,-,-,-,1,-,1,-','Din Felsefesi':'-,-,1,-,-,-,1,-,1','Sanat Felsefesi':'-,-,-,-,-,1,-,-,-',
 'İlk Çağ Felsefesi':'1,-,-,-,-,-,-,-,-','20. Yüzyıl Felsefesi':'1,-,-,-,-,-,-,-,-'}
T['TYT Din Kültürü']={
 'Bilgi ve İnanç':'2,1,1,1,1,1,1,2,1','Din ve İslam':'-,1,1,1,1,-,-,-,-','İslam ve İbadet':'-,-,-,-,1,1,-,1,1','Gençlik ve Değerler':'-,-,-,-,-,1,1,1,1',
 'Allah-İnsan İlişkisi':'1,1,1,-,1,-,-,-,-','Hz. Muhammed':'1,1,1,1,-,-,1,1,1','Vahiy ve Akıl':'-,-,-,-,-,1,2,-,1',
 'İslam Düşüncesinde Yorumlar':'1,-,1,1,-,-,-,-,-','Din, Kültür ve Medeniyet':'-,1,-,1,1,1,-,-,-'}
T['AYT Matematik']={
 'Temel Kavramlar':'2,1,2,4,2,3,2,2,1','Sayı Basamakları':'-,1,1,-,-,-,3,-,-','Bölme ve Bölünebilme':'1,1,-,1,-,-,-,1,-','EBOB-EKOK':'-,-,-,-,1,1,-,-,-',
 'Basit Eşitsizlikler':'-,1,1,1,-,1,1,1,-','Mutlak Değer':'1,1,-,1,-,-,1,1,-','Üslü Sayılar':'-,1,-,1,-,1,1,-,-','Köklü Sayılar':'1,-,-,-,-,-,-,-,-',
 'Çarpanlara Ayırma':'-,-,1,-,1,-,-,-,-','Kümeler':'1,1,1,1,1,1,2,1,-','Mantık':'1,1,1,1,1,1,-,1,4','Fonksiyonlar':'2,2,2,2,2,2,2,2,2',
 'Polinomlar':'1,1,-,2,1,1,2,2,1','2. Dereceden Denklem ve Eşitsizlikler':'1,1,1,2,2,1,1,-,1','Parabol':'1,-,1,1,-,1,1,1,1',
 'Permütasyon, Kombinasyon, Olasılık, Binom':'3,3,3,3,3,2,3,2,2','Trigonometri':'5,5,5,5,4,5,4,3,3','Karmaşık Sayılar':'-,-,-,-,-,-,2,1,1',
 'Logaritma':'2,2,1,3,2,1,3,3,2','Diziler':'1,1,1,2,1,1,2,1,1','Limit':'2,2,2,-,2,2,-,2,2','Türev':'3,3,3,-,4,3,-,4,4','İntegral':'3,3,5,-,4,4,-,4,4'}
T['AYT Fizik']={
 'Vektörler':'-,-,-,1,1,-,-,-,-','Hareket':'-,1,1,1,-,-,1,1,-','Newtonun Hareket Yasaları':'1,-,1,1,1,-,1,-,1','Atışlar':'1,1,1,-,-,1,1,1,1',
 'İş, Güç ve Enerji':'1,1,1,1,-,1,1,-,-','İtme ve Momentum':'-,1,1,1,1,-,1,1,1','Kuvvet, Tork ve Denge':'1,-,-,-,-,1,1,1,1','Basit Makineler':'-,-,-,-,1,-,-,-,-',
 'Elektrik Alan ve Potansiyel':'-,1,1,1,-,2,1,1,1','Paralel Levhalar ve Sığa':'1,-,-,-,-,-,-,-,-','Manyetik Alan ve Manyetik Kuvvet':'1,1,1,1,1,1,-,-,-',
 'İndüksiyon, Alternatif Akım ve Transformatörler':'1,1,2,2,1,1,2,2,2','Düzgün Çembersel Hareket':'1,1,-,1,1,1,2,1,1',
 'Dönme, Yuvarlanma ve Açısal Momentum':'1,-,-,1,1,-,1,1,-','Kütle Çekim ve Kepler Yasaları':'-,1,-,1,-,1,-,-,1','Basit Harmonik Hareket':'1,1,1,1,1,1,1,1,1',
 'Dalga Mekaniği':'1,2,1,1,1,1,1,1,1','Atom Fiziği ve Radyoaktivite':'1,1,1,-,1,1,-,1,1','Modern Fizik':'1,-,1,-,2,1,-,1,1',
 'Modern Fiziğin Teknolojideki Uygulamaları':'1,1,1,-,1,1,-,1,1'}
T['AYT Kimya']={
 'Atom ve Yapısı':'-,-,-,-,-,-,-,1,-','Periyodik Sistem':'-,-,-,-,-,1,-,-,1','Kimyasal Hesaplamalar':'-,-,-,-,-,-,-,1,1','Modern Atom Teorisi':'1,1,1,1,1,-,2,-,-',
 'Gazlar':'2,1,1,2,1,1,1,1,1','Sıvı Çözeltiler':'1,1,2,2,2,2,2,1,1','Tepkimelerde Enerji':'1,1,1,1,1,1,1,1,1','Tepkimelerde Hız':'1,1,1,1,1,1,1,1,1',
 'Kimyasal Denge':'1,2,1,2,1,1,1,-,-','Asit-Baz Dengesi':'1,-,1,-,-,1,1,2,1','Çözünürlük Dengesi':'-,-,-,-,1,-,-,-,-','Kimya ve Elektrik':'1,2,2,3,2,2,3,2,2',
 'Organik Kimya':'4,4,3,1,3,3,1,3,4'}
T['AYT Biyoloji']={
 'Sinir Sistemi':'-,-,1,1,-,-,-,-,1','Endokrin Sistem':'1,-,1,2,-,1,1,1,-','Duyu Organları':'-,1,-,-,1,-,1,-,-','Destek ve Hareket Sistemi':'1,-,-,-,1,1,-,-,1',
 'Sindirim Sistemi':'-,1,1,1,-,-,1,1,-','Dolaşım Sistemi':'1,1,1,1,1,1,1,1,1','Solunum Sistemi':'-,-,1,1,1,1,1,1,-','Üriner Sistem':'1,1,-,1,-,-,1,1,1',
 'Üreme Sistemi ve Embriyonik Gelişim':'1,1,-,-,1,-,-,-,-','Komünite ve Popülasyon Ekolojisi':'2,1,2,2,2,2,2,-,2','Genden Proteine':'2,2,2,1,2,2,3,2,3',
 'Canlılık ve Enerji':'-,-,1,1,1,-,-,-,-','Fotosentez ve Kemosentez':'1,1,1,-,1,1,1,1,1','Hücresel Solunum':'1,1,-,1,-,1,1,1,-','Bitki Biyolojisi':'2,2,2,-,2,2,-,3,2',
 'Canlılar ve Çevre':'-,1,-,1,-,1,-,1,1'}
# Yıl ve konu bazında çalışma ekranının çevrimdışı verisi.
from pathlib import Path
past={'years':Y,'topics':{g:{k:row(v) for k,v in t.items()} for g,t in T.items()}}
Path(__file__).with_name('past.json').write_text(json.dumps(past, ensure_ascii=False, separators=(',',':'))+'\n')
EXP={'TYT Türkçe':40,'TYT Matematik':30,'TYT Geometri':10,'AYT Geometri':None,'TYT Fizik':7,'TYT Kimya':7,'TYT Biyoloji':6,'TYT Tarih':5,'TYT Coğrafya':5,'TYT Felsefe':5,'TYT Din Kültürü':5,'AYT Matematik':None,'AYT Fizik':14,'AYT Kimya':13,'AYT Biyoloji':13}
for k,t in T.items():
    sums=[sum(row(v)[i] for v in t.values()) for i in range(9)]
    for v in t.values(): assert len(row(v))==9,(k,v)
    print(f'{k:16s} yıllık toplam: {sums}', '' if EXP[k] is None or all(s==EXP[k] for s in sums) else '  <-- beklenen %s'%EXP[k])
SKIP={'AYT Matematik':{2023,2020}}   # bu iki yılın sütunu kaynakta limit/türev/integral'i içermiyor
def avg(g,cat):
    v=row(T[g][cat]);ys=[y for y in Y if y not in SKIP.get(g,set())];return sum(v[Y.index(y)] for y in ys)/len(ys)
M=json.load(open('/tmp/claude-0/-home-claude/52d79b0a-cc14-5898-8ae1-4fa72e55717c/scratchpad/MUF.json'))
# (kaynak tablo, kategori, gösterilecek ad, hedef grup, hedef konular)
MAP=[]
def m(src,cats,label,grp,konular):MAP.append((src,cats if isinstance(cats,list) else [cats],label,grp,konular))
G='TYT Türkçe'
for c,k in [('Sözcükte Anlam','Sözcükte Anlam'),('Cümlede Anlam','Cümlede Anlam'),('Paragraf','Paragraf'),('Ses Bilgisi','Ses Bilgisi'),('Yazım Kuralları','Yazım Kuralları'),('Noktalama','Noktalama İşaretleri'),('Anlatım Bozukluğu','Anlatım Bozukluğu')]: m(G,c,c,G,[k])
m(G,'Dil Bilgisi','Dil bilgisi',G,['Sözcükte Yapı','İsimler (Adlar)','Sıfatlar (Ön Adlar)','Tamlamalar','Zamirler (Adıllar)','Zarflar (Belirteçler)','Edat, Bağlaç, Ünlem','Fiilde Anlam ve Kip','Fiilde Yapı','Ek Fiil','Fiilimsi (Eylemsi)','Fiilde Çatı','Cümlenin Ögeleri','Cümle Türleri'])
G='TYT Matematik'
for c,k in [('Temel Kavramlar','Temel Kavramlar'),('Sayı Basamakları','Sayı Basamakları'),('Bölünebilme','Bölme ve Bölünebilme'),('EBOB-EKOK','EBOB-EKOK'),('Rasyonel Sayılar','Rasyonel Sayılar'),('Basit Eşitsizlikler','Basit Eşitsizlikler'),('Mutlak Değer','Mutlak Değer'),('Üslü Sayılar','Üslü Sayılar'),('Köklü Sayılar','Köklü Sayılar'),('Çarpanlara Ayırma','Çarpanlara Ayırma'),('Oran-Orantı','Oran-Orantı'),('Denklem Çözme','Birinci Dereceden Denklemler'),('Kümeler','Kümeler ve Kartezyen Çarpım'),('Mantık','Mantık'),('Fonksiyonlar','Fonksiyonlar'),('Polinomlar','Polinomlar'),('Permütasyon-Kombinasyon','Permütasyon ve Kombinasyon'),('Olasılık','Olasılık'),('Veri-İstatistik','Veri ve İstatistik')]: m(G,c,c,G,[k])
m(G,'Problemler','Problemler',G,['Sayı ve Kesir Problemleri','Yaş Problemleri','İşçi Problemleri','Hız Problemleri','Yüzde Problemleri','Karışım Problemleri','Grafik Problemleri'])
for c,k in [('Temel Kavramlar','Temel Kavramlar'),('Sayı Basamakları','Sayı Basamakları'),('Bölme ve Bölünebilme','Bölme ve Bölünebilme'),('EBOB-EKOK','EBOB-EKOK'),('Basit Eşitsizlikler','Basit Eşitsizlikler'),('Mutlak Değer','Mutlak Değer'),('Üslü Sayılar','Üslü Sayılar'),('Köklü Sayılar','Köklü Sayılar'),('Çarpanlara Ayırma','Çarpanlara Ayırma'),('Kümeler','Kümeler ve Kartezyen Çarpım'),('Mantık','Mantık')]: m('AYT Matematik',c,c,G,[k])
G='AYT Matematik'
for c,k in [('Polinomlar','Polinomlar'),('Karmaşık Sayılar','Karmaşık Sayılar'),('Parabol','Parabol'),('Fonksiyonlar','Fonksiyonlar'),('Trigonometri','Trigonometri'),('Logaritma','Logaritma'),('Diziler','Diziler'),('Limit','Limit ve Süreklilik'),('Türev','Türev'),('İntegral','İntegral')]: m(G,c,c,G,[k])
m(G,'2. Dereceden Denklem ve Eşitsizlikler','2. dereceden denklem ve eşitsizlikler',G,['2. Dereceden Denklemler','Eşitsizlikler'])
m(G,'Permütasyon, Kombinasyon, Olasılık, Binom','Permütasyon, kombinasyon, olasılık, binom',G,['Permütasyon ve Kombinasyon','Binom','Olasılık'])
G='TYT-AYT Geometri';TRI=['Temel Kavramlar ve Doğruda Açı','Üçgende Açı','Dik Üçgen ve Özel Üçgenler','İkizkenar ve Eşkenar Üçgen','Açıortay ve Kenarortay','Üçgende Eşlik ve Benzerlik','Üçgende Alan','Açı-Kenar Bağıntıları','Üçgende Merkezler']
CEM=['Çemberde Açı','Çemberde Uzunluk','Dairede Alan']
m('TYT Geometri','Açılar ve Üçgenler','Açılar ve üçgenler',G,TRI)
for c,k in [('Çokgenler','Çokgenler'),('Yamuk','Yamuk'),('Katı Cisimler','Katı Cisimler')]: m('TYT Geometri',c,c,G,[k])
m('TYT Geometri',['Eşkenar Dörtgen','Deltoid'],'Eşkenar dörtgen, deltoid',G,['Eşkenar Dörtgen ve Deltoid'])
m('TYT Geometri',['Kare','Dikdörtgen'],'Kare, dikdörtgen',G,['Dikdörtgen ve Kare'])
m('TYT Geometri','Çember ve Daire','Çember ve daire',G,CEM)
m('TYT Geometri','Analitik Geometri','Analitik geometri',G,['Noktanın Analitiği','Doğrunun Analitiği'])
m('AYT Geometri','Doğruda ve Üçgende Açı','Doğruda ve üçgende açı',G,TRI[:2])
m('AYT Geometri','Özel Üçgenler','Özel üçgenler',G,TRI[2:4])
m('AYT Geometri','Üçgende Alan, Benzerlik','Üçgende alan, benzerlik',G,TRI[5:7])
for c,k in [('Açı-Kenar Bağıntıları','Açı-Kenar Bağıntıları'),('Çokgenler','Çokgenler'),('Noktanın Analitiği','Noktanın Analitiği'),('Doğrunun Analitiği','Doğrunun Analitiği'),('Dönüşüm Geometrisi','Dönüşümler (Simetri, Öteleme, Dönme)'),('Katı Cisimler','Katı Cisimler'),('Çemberin Analitiği','Çemberin Analitiği')]: m('AYT Geometri',c,c,G,[k])
m('AYT Geometri','Özel Dörtgenler','Özel dörtgenler',G,['Dörtgenler','Paralelkenar','Eşkenar Dörtgen ve Deltoid','Dikdörtgen ve Kare','Yamuk'])
m('AYT Geometri','Çember ve Daire','Çember ve daire',G,CEM)
G='TYT Fizik';OPT=[x[0] for x in M[G] if x[0].startswith('Optik')]
for c,k in [('Fizik Bilimine Giriş','Fizik Bilimine Giriş'),('Madde ve Özellikleri','Madde ve Özellikleri'),('İş, Güç ve Enerji','İş, Güç ve Enerji'),('Elektrostatik','Elektrostatik'),('Basınç','Basınç'),('Kaldırma Kuvveti','Kaldırma Kuvveti')]: m(G,c,c,G,[k])
m(G,'Kuvvet ve Hareket','Kuvvet ve hareket',G,['Hareket','Kuvvet ve Newton Yasaları'])
m(G,'Isı, Sıcaklık ve Genleşme','Isı, sıcaklık ve genleşme',G,['Isı ve Sıcaklık','Genleşme'])
m(G,'Elektrik ve Manyetizma','Elektrik ve manyetizma',G,['Elektrik Akımı ve Devreler','Manyetizma'])
m(G,'Dalgalar','Dalgalar',G,['Dalgalar ve Yay Dalgaları','Su Dalgaları','Ses ve Deprem Dalgaları'])
m(G,'Optik','Optik',G,OPT)
G='TYT Kimya'
for c,k in [('Kimya Bilimi','Kimya Bilimi'),('Maddenin Halleri','Maddenin Halleri'),('Kimyasal Türler Arası Etkileşimler','Kimyasal Türler Arası Etkileşimler'),('Kimyanın Temel Kanunları','Kimyanın Temel Kanunları'),('Karışımlar','Karışımlar'),('Asit, Baz ve Tuz','Asitler, Bazlar ve Tuzlar'),('Kimya Her Yerde','Kimya Her Yerde')]: m(G,c,c,G,[k])
m(G,['Atomun Yapısı','Periyodik Tablo'],'Atom, periyodik tablo',G,['Atom ve Periyodik Sistem'])
m(G,'Kimyasal Hesaplamalar','Kimyasal hesaplamalar',G,['Mol Kavramı','Kimyasal Tepkimeler','Kimyasal Hesaplamalar'])
G='TYT Biyoloji'
for c,k in [('Canlıların Ortak Özellikleri','Canlıların Ortak Özellikleri'),('Canlıların Temel Bileşenleri','Canlıların Temel Bileşenleri'),('Hücre ve Organeller','Hücre ve Organeller'),('Madde Geçişleri','Madde Geçişleri'),('Canlıların Sınıflandırılması','Canlıların Sınıflandırılması'),('Kalıtım','Kalıtım'),('Ekosistem Ekolojisi','Ekosistem Ekolojisi'),('Güncel Çevre Sorunları','Güncel Çevre Sorunları')]: m(G,c,c,G,[k])
m(G,'Hücre Bölünmeleri ve Üreme','Hücre bölünmeleri ve üreme',G,['Hücre Bölünmeleri','Üreme'])
G='TYT Tarih'
for c,k in [('Tarih ve Zaman','Tarih ve Zaman'),('İlk ve Orta Çağlarda Türk Dünyası','İlk Türk Devletleri'),('İslam Medeniyetinin Doğuşu','İslam Tarihi ve Uygarlığı'),('Türklerin İslamiyeti Kabulü ve İlk Türk-İslam Devletleri','Türk-İslam Devletleri'),('Beylikten Devlete Osmanlı','Beylikten Devlete Osmanlı'),('Dünya Gücü Osmanlı','Dünya Gücü Osmanlı'),('Değişim Çağında Avrupa ve Osmanlı','Değişim Çağında Avrupa ve Osmanlı'),('Denge Stratejisi (1774-1914)','Uluslararası İlişkilerde Denge Stratejisi (1774-1914)'),('XX. Yüzyıl Başlarında Osmanlı ve Dünya','XX. Yüzyıl Başlarında Osmanlı ve Dünya'),('Milli Mücadele','Milli Mücadele'),('Atatürkçülük ve Türk İnkılabı','Atatürkçülük ve Türk İnkılabı')]: m(G,c,c,G,[k])
G='TYT Coğrafya'
for c,k in [('Doğa ve İnsan','Doğa ve İnsan'),('Dünyanın Şekli ve Hareketleri',"Dünya'nın Şekli ve Hareketleri"),('Coğrafi Konum','Coğrafi Konum'),('Harita Bilgisi','Harita Bilgisi'),('Türkiyenin Yer Şekilleri',"Türkiye'nin Yer Şekilleri"),('Ekonomik Faaliyetler','Ekonomik Faaliyetler'),('Bölgeler','Bölgeler ve Ülkeler'),('Uluslararası Ulaşım Hatları','Uluslararası Ulaşım Hatları'),('Doğal Afetler','Doğal Afetler')]: m(G,c,c,G,[k])
m(G,'İklim Bilgisi','İklim bilgisi',G,['Atmosfer ve Sıcaklık','Basınç ve Rüzgârlar','Nem ve Yağış','İklim Tipleri',"Türkiye'nin İklimi"])
m(G,'İç ve Dış Kuvvetler','İç ve dış kuvvetler',G,["Yer'in Yapısı ve İç Kuvvetler",'Dış Kuvvetler'])
m(G,'Nüfus ve Yerleşme','Nüfus, yerleşme ve göç',G,['Nüfus ve Yerleşme','Göç'])
G='TYT Felsefe'
for c,k in [('Felsefenin Konusu','Felsefenin Konusu ve Alanı'),('Bilgi Felsefesi','Bilgi Felsefesi'),('Varlık Felsefesi','Varlık Felsefesi'),('Ahlak Felsefesi','Ahlak Felsefesi'),('Sanat Felsefesi','Sanat Felsefesi'),('Din Felsefesi','Din Felsefesi'),('Siyaset Felsefesi','Siyaset Felsefesi'),('Bilim Felsefesi','Bilim Felsefesi')]: m(G,c,c,G,[k])
m(G,['İlk Çağ Felsefesi','20. Yüzyıl Felsefesi'],'Felsefe tarihi',G,['Felsefe Tarihi (İlk Çağ – 20. Yüzyıl)'])
G='TYT Din Kültürü'
for c,k in [('Bilgi ve İnanç','Bilgi ve İnanç'),('Din ve İslam','Din ve İslam'),('İslam ve İbadet','İslam ve İbadet'),('Gençlik ve Değerler','Gençlik ve Değerler'),('Allah-İnsan İlişkisi','Allah-İnsan İlişkisi'),('Hz. Muhammed','Hz. Muhammed (s.a.v.)'),('Vahiy ve Akıl','Vahiy ve Akıl'),('İslam Düşüncesinde Yorumlar','İslam Düşüncesinde Yorumlar ve Mezhepler'),('Din, Kültür ve Medeniyet','Din, Kültür ve Medeniyet')]: m(G,c,c,G,[k])
G='AYT Fizik'
for c,k in [('Vektörler','Vektörler'),('Newtonun Hareket Yasaları',"Newton'ın Hareket Yasaları"),('Atışlar','Atışlar'),('İş, Güç ve Enerji','Enerji ve Hareket'),('İtme ve Momentum','İtme ve Çizgisel Momentum'),('Kuvvet, Tork ve Denge','Tork ve Denge'),('Basit Makineler','Basit Makineler'),('Paralel Levhalar ve Sığa','Düzgün Elektrik Alan ve Sığaçlar'),('Manyetik Alan ve Manyetik Kuvvet','Manyetik Alan ve Manyetik Kuvvet'),('Düzgün Çembersel Hareket','Düzgün Çembersel Hareket'),('Dönme, Yuvarlanma ve Açısal Momentum','Dönerek Öteleme ve Açısal Momentum'),('Kütle Çekim ve Kepler Yasaları','Kütle Çekim ve Kepler Yasaları'),('Basit Harmonik Hareket','Basit Harmonik Hareket'),('Modern Fiziğin Teknolojideki Uygulamaları','Modern Fiziğin Teknolojideki Uygulamaları')]: m(G,c,c,G,[k])
m(G,'Hareket','Hareket',G,['Bağıl Hareket','Bir Boyutta Sabit İvmeli Hareket'])
m(G,'Elektrik Alan ve Potansiyel','Elektrik alan ve potansiyel',G,['Elektriksel Kuvvet ve Alan','Elektriksel Potansiyel'])
m(G,'İndüksiyon, Alternatif Akım ve Transformatörler','İndüksiyon, alternatif akım',G,['İndüksiyon','Alternatif Akım ve Transformatörler'])
m(G,'Dalga Mekaniği','Dalga mekaniği',G,['Dalga Mekaniği','Elektromanyetik Dalgalar'])
m(G,'Atom Fiziği ve Radyoaktivite','Atom fiziği ve radyoaktivite',G,['Atom Modelleri','Büyük Patlama ve Atom Altı Parçacıklar','Radyoaktivite'])
m(G,'Modern Fizik','Modern fizik',G,['Özel Görelilik','Siyah Cisim Işıması','Fotoelektrik Olayı','Compton Saçılması ve De Broglie'])
G='AYT Kimya'
for c,k in [('Gazlar','Gazlar'),('Sıvı Çözeltiler','Sıvı Çözeltiler ve Çözünürlük'),('Tepkimelerde Enerji','Kimyasal Tepkimelerde Enerji'),('Tepkimelerde Hız','Kimyasal Tepkimelerde Hız'),('Kimyasal Denge','Kimyasal Denge'),('Asit-Baz Dengesi','Asit-Baz Dengesi'),('Çözünürlük Dengesi','Çözünürlük Dengesi'),('Kimya ve Elektrik','Kimya ve Elektrik'),('Kimyasal Hesaplamalar','Mol ve Kimyasal Hesaplamalar')]: m(G,c,c,G,[k])
m(G,['Modern Atom Teorisi','Atom ve Yapısı','Periyodik Sistem'],'Modern atom teorisi',G,['Modern Atom Teorisi'])
m(G,'Organik Kimya','Organik kimya',G,['Karbon Kimyasına Giriş','Hidrokarbonlar','Fonksiyonel Gruplar'])
G='AYT Biyoloji'
for c,k in [('Sinir Sistemi','Sinir Sistemi'),('Endokrin Sistem','Endokrin Sistem'),('Duyu Organları','Duyu Organları'),('Destek ve Hareket Sistemi','Destek ve Hareket Sistemi'),('Sindirim Sistemi','Sindirim Sistemi'),('Solunum Sistemi','Solunum Sistemi'),('Üriner Sistem','Boşaltım Sistemi'),('Üreme Sistemi ve Embriyonik Gelişim','Üreme Sistemi ve Embriyonik Gelişim'),('Komünite ve Popülasyon Ekolojisi','Komünite ve Popülasyon Ekolojisi'),('Genden Proteine','Genden Proteine'),('Bitki Biyolojisi','Bitki Biyolojisi'),('Canlılar ve Çevre','Canlılar ve Çevre')]: m(G,c,c,G,[k])
m(G,'Dolaşım Sistemi','Dolaşım ve bağışıklık',G,['Dolaşım Sistemi','Bağışıklık Sistemi'])
m(G,['Canlılık ve Enerji','Fotosentez ve Kemosentez','Hücresel Solunum'],'Canlılarda enerji dönüşümleri',G,['Canlılarda Enerji Dönüşümleri'])
# kullanılmayan kategori kalmasın
used={(s,c) for s,cs,_,_,_ in MAP for c in cs}
for s,t in T.items():
    for c in t:
        if (s,c) not in used and sum(row(t[c])): print('KULLANILMADI',s,c)
KW={g:[[] for _ in M[g]] for g in M}
for s,cs,label,g,ks in MAP:
    a=sum(avg(s,c) for c in cs)
    for k in ks:
        i=[x[0] for x in M[g]].index(k)   # konu adı müfredatta olmalı
        KW[g][i].append([s.split()[0],label,round(a,2),len(ks)])
OUT={g:[[ [p[0],p[1],p[2],p[3]] for p in parts] for parts in L] for g,L in KW.items()}
json.dump(OUT,open('/home/claude/kw/kw.json','w'),ensure_ascii=False,separators=(',',':'))
for g,L in KW.items():
    tot=sum(sum(p[2]/p[3] for p in parts) for parts in L)
    print(f'\n## {g}  (toplam ≈{tot:.1f})')
    for x,parts in zip(M[g],L):
        e=sum(p[2]/p[3] for p in parts)
        print(f'  {e:5.2f}  {x[0]}  '+'; '.join(f"{p[0]} {p[1]} {p[2]}/{p[3]}" for p in parts if p[3]>1))
