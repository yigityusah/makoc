# Bitirme hedefi ve haftalık program masası · Telefon ve tablet kabul testleri

Bu belge, bitiş tarihinden haftalık pay hesaplayan **haftalık program masası** için **elle** yapılacak kabul testlerini anlatır.

> **Durum:** Bu özellikler ayrı bir geliştirme dalında yazılıyor. Bu belge yazılırken `main` dalında bu özellikler yoktu ve **hiçbir senaryo çalıştırılmadı.** Bütün sonuç kutuları boş. Testi yapan kişi sonucu kendisi işaretlemelidir. Çalıştırılmayan bir adımı `[x] geçti` olarak işaretleme.

- Kapsam: Bitiş tarihinden otomatik haftalık pay, video ve soru bankası (SB) sırası, isteğe bağlı aşama, süre maliyeti, aynı testin iki kez sayılmaması, haftanın kısmen geçmesi, telafi günü, elle yerleştirme, kilitli günler, yalnızca eksiği tamamlama, onay ve güvenli geri alma, taslaklar, yapay zekâya havuz aktarımı ve gün kurtarma.
- Kapsam dışı: Makrono, Makonu'nun kendi ekranları, PDF kitaplığı, deneme analizi, Konu Havuzu'nun `tests/havuz-kabul.md` içinde zaten sınanan davranışları.
- Düğme ve ekran adları geliştirme dalında farklı olabilir. Ad farklıysa senaryoyu aynı işi yapan düğmeyle yap ve gerçek adı notlara yaz. Ad farkı tek başına "kaldı" sebebi değildir.
- Sonuç yazımı: her kutuya `[x] geçti`, `[!] kaldı` veya `[-] yapılmadı` yaz. Kalan adımlar için ekran görüntüsü ve kısa bir not ekle. Senaryonun yalnızca bir kısmı yapıldıysa `[-]` yaz ve hangi adımda kaldığını not et.

## 0. Hazırlık

### 0.1 Cihazlar

| Kod | Cihaz | Tarayıcı | Yön |
|---|---|---|---|
| T | Android telefon (yaklaşık 360–412 px genişlik) | Chrome, uygulama olarak yüklü | Yalnızca dikey |
| B | Android tablet (yaklaşık 800 px ve üstü) | Chrome, uygulama olarak yüklü | Dikey ve yatay |

Her senaryo üç sütunda işaretlenir: **T dikey**, **B dikey**, **B yatay**. Sayısal sonuçlar cihazdan bağımsızdır. Üç düzende de aynı sayılar görünmelidir.

### 0.2 Test hesabı ve ayarlar

- Gerçek hesabını kullanma. Yalnızca test için açılmış bir hesap kullan, örneğin `test.ogrenci@example.com`. Kişisel veri girme.
- Test öncesi **Ayarlar → Hesap ve yedek** içinden yedek al. Test bitince yedeği ve test hesabını sil.
- Yeni görünüm, Konu Havuzu, Program kur ve haftalık program masası açık olmalı.
- Sabit ayarlar:

| Ayar | Değer |
|---|---|
| Günlük hedef | 4 sa (240 dk) |
| Telafi günü | Pazar |
| Okuma / izleme hızı | 1x (video süresi olduğu gibi sayılır) |
| İş günü | Pazartesi–Cumartesi (6 gün) |
| Haftalık kapasite | 6 × 240 = 1440 dk |

### 0.3 Tarih gösterimi

Testin yapıldığı haftanın Pazartesisi **P** ile gösterilir: P = Pazartesi, P+1 = Salı, …, P+6 = Pazar (telafi). Sonraki haftalar P+7, P+14, …

Senaryolar aksi yazmadıkça **P (Pazartesi)** günü başlar. Pazartesi dışında başlarsan 6. senaryodaki formülle beklenen değeri yeniden hesapla ve notlara yaz.

### 0.4 Testin varsaydığı kurallar

Beklenen sayılar aşağıdaki kurallara göre hesaplandı. Geliştirme dalındaki kural farklıysa testi yapmadan önce bu tabloyu güncelle. Güncellemeden yapılan ve farklı sayı veren test **kaldı** değil, **kural farkı** olarak not edilir.

| # | Kural |
|---|---|
| R1 | Haftalık pay = kalan zorunlu iş × (bu haftanın kalan iş günü ÷ bitiş tarihine kadar kalan toplam iş günü). Telafi günü ve kilitli günler iş günü sayılmaz. Kesirli sonuç yukarı yuvarlanır. |
| R2 | Pay hafta içinde bir kez hesaplanır. Bu hafta tamamlanan veya takvime konmuş iş paydan düşer, yeniden hesap payı büyütmez. |
| R3 | Paralel planda SB testi *n*, video *n*'den önce yerleştirilemez. Aynı güne düşerse video önce gelir. |
| R4 | İsteğe bağlı aşama kapalıyken paya ve süreye girmez. Açılınca kalan işin sonuna eklenir. |
| R5 | Süre maliyeti = video için video süresi ÷ izleme hızı, test için kaynaktaki test süresi. Haftalık maliyet bu sürelerin toplamıdır. |
| R6 | Bir test veya video, takvimde, havuzda ve tamamlananlarda kaç yerde görünürse görünsün paya **bir kez** sayılır. |
| R7 | Otomatik dağıtım telafi gününe ve kilitli günlere iş koymaz. Hiçbir güne günlük hedeften fazla iş koymaz. |
| R8 | Onaydan önce takvime hiçbir şey yazılmaz. Geri alma yalnızca yerleştirmeden sonra değişmemiş görevleri geri çevirir. |

### 0.5 Örnek veriler (DOLU)

Değerler bilerek küçük ve kolay toplanabilir seçildi.

| Kod | Kaynak | Plan | İçerik | Tamamlanan | Kalan zorunlu iş | Bitiş tarihi |
|---|---|---|---|---|---|---|
| K1 | TYT Matematik SB | Tek kaynak | 40 test × 30 dk. İsteğe bağlı aşama "Karma testler": 4 test × 30 dk, **kapalı** | Test 1–8 | Test 9–40: 32 test, 960 dk | P+27 (4. haftanın Pazarı) |
| K2 | AYT Fizik video + SB | Paralel (önce video) | 20 video × 25 dk, 20 test × 20 dk | Video 1–4, test 1–2 | Video 5–20: 16 × 25 = 400 dk. Test 3–20: 18 × 20 = 360 dk | P+13 (2. haftanın Pazarı) |
| K3 | TYT Geometri SB | Plansız, yalnızca Kitaplığım'da | 20 test × 30 dk | Yok | — | Yok |

Takvimde başlangıçta yalnızca şu görev olsun: **P günü, K1 test 9, açık, 30 dk** (elle konmuş).

**P günü beklenen haftalık paylar (R1):** P'den bitişe kadar K1 için 4 × 6 = 24, K2 için 2 × 6 = 12 iş günü var. Bu hafta 6 iş günü kaldı.

| Kaynak | Hesap | Bu haftanın payı | Süre |
|---|---|---|---|
| K1 | 32 × 6 ÷ 24 = 8 | 8 test | 240 dk |
| K2 video | 16 × 6 ÷ 12 = 8 | Video 5–12 | 200 dk |
| K2 test | 18 × 6 ÷ 12 = 9 | Test 3–11 | 180 dk |
| **Toplam** | | **25 iş** | **620 dk = 10 sa 20 dk** |

- Haftalık kapasite 1440 dk. Pay kapasitenin %43'üdür (620 ÷ 1440 = 0,43). Uyarı çıkmamalı.
- K1 test 9 zaten takvimde. Bu yüzden K1 için **eksik 7 test** (test 10–16, 210 dk) kalır (R2, R6).
- K3'ün bitiş tarihi yok. Masada "Bitiş tarihi yok" gibi bir not görünür, pay hesaplanmaz ve otomatik iş eklenmez.

Plan kurulduktan sonra şu sayıları not et. Sonraki senaryolarda "başlangıç sayısı" olarak kullanılır.

| | Not |
|---|---|
| Bu hafta takvimdeki toplam görev sayısı | ____ (beklenen 1) |
| Masada görünen toplam haftalık pay | ____ (beklenen 25 iş, 10 sa 20 dk) |

**BOŞ** durumu: yeni test hesabı, hiç görev, kaynak ve plan yok.

### 0.6 Genel başarısızlık koşulları

Bu durumlar hangi senaryoda görülürse görülsün o senaryo **kaldı** sayılır:

- Sayfa beyaz kalır, donar veya bir düğme tepki vermez.
- Telefonda dikey düzende yatay kaydırma çubuğu çıkar, bir sayı kesilir ("8 te…" gibi) ya da bir düğme ekranın veya alt menünün arkasında kalır.
- Tablet dikey ve yatay arasında çevrilince açık masa, seçili hafta veya henüz onaylanmamış önizleme kaybolur.
- Android klavyesi açılınca odaklanan alan (ör. bitiş tarihi, günlük süre) klavyenin altında kalır.
- **Onay vermeden takvime görev yazılır, görev silinir veya taşınır.**
- Sayfa yenilenince veya uygulama kapatılıp açılınca onaylanmış bir değişiklik kaybolur.
- Aynı görev aynı güne veya aynı haftada iki güne iki kez yazılır.
- Bir güne günlük hedeften (240 dk) fazla iş **otomatik** konur.

---

## 1. Bitiş tarihinden otomatik haftalık pay

**Amaç:** Her ders için bitiş tarihi girilince bu haftanın payı kendiliğinden hesaplanır.

1. DOLU verilerle haftalık program masasını aç.
2. K1, K2 ve K3 satırlarındaki haftalık payı ve süreyi not et.
3. K1'in bitiş tarihini P+27'den P+13'e çek. Kaydet.
4. Payı yeniden oku. Sonra bitiş tarihini P+27'ye geri al.
5. K3'e bitiş tarihi olarak P+20 gir.
6. K1'e geçmiş bir tarih (P−1) girmeyi dene.

**Beklenen sonuç**

- 2'de K1 `8 test · 4 sa`, K2 `8 video + 9 test · 6 sa 20 dk`, K3 "Bitiş tarihi yok". Toplam `10 sa 20 dk`.
- 3'te K1: 32 × 6 ÷ 12 = 16 test, `8 sa` (480 dk). Toplam 860 dk = `14 sa 20 dk`.
- 4'te değerler 2'deki hâline döner.
- 5'te K3: P'den P+20'ye 3 × 6 = 18 iş günü, 20 × 6 ÷ 18 = 6,67 → **7 test**, `3 sa 30 dk`.
- 6'da geçmiş tarih kabul edilmez ya da "Bitiş tarihi geçti" uyarısı verilir. Pay sonsuz, negatif veya `NaN` olmaz.
- Bitiş tarihini değiştirmek takvime görev yazmaz. Takvimdeki görev sayısı 1 kalır.

**Başarısızlık koşulu:** Pay elle "Yenile" demeden güncellenmez, bitiş tarihi yok iken pay gösterilir, yuvarlama aşağı yapılır (K3 için 6 test) ya da tarih değişikliği takvime iş ekler.

BOŞ hesapta: masa boş durum metni gösterir ("Önce kaynak ve bitiş tarihi ekle" benzeri), toplam `0 dk`.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| DOLU | [ ] | [ ] | [ ] |
| BOŞ | [ ] | [ ] | [ ] |

---

## 2. Video ve SB sırası

**Amaç:** Paralel planda test *n*, video *n*'den önce yer almaz (R3).

1. DOLU verilerle K2 için önizleme oluştur ("Eksiği tamamla" veya "Haftayı dağıt").
2. Önizlemede K2 video 5–12 ve test 3–11'in günlerini tabloya yaz.
3. Test 7'yi elle P gününe, video 7'yi P+2 gününe taşımayı dene.
4. Video 7 ile test 7'yi aynı güne (P+3) koy ve gün içindeki sırayı oku.

**Beklenen sonuç**

- 2'de her *n* için test *n*'nin günü, video *n*'nin gününe eşit veya ondan sonradır. Test 3 ve 4'ün videoları önceden izlendiği için bu hafta herhangi bir güne konabilir.
- Bu hafta test 12 ve sonrası **yoktur**, çünkü pay test 3–11'dir.
- 3'te uygulama ya taşımayı engeller ya da "Önce video 7" uyarısı verir ve onaydan önce düzeltme ister. Sessizce kabul etmez.
- 4'te aynı gün içinde video 7, test 7'nin üstündedir.

**Başarısızlık koşulu:** Önizlemede herhangi bir test kendi videosundan önceki bir güne konur, video hiç planlanmadan test planlanır ya da uyarı yalnızca telefonda veya yalnızca tablette çıkar.

| Video / test | Video günü | Test günü |
|---|---|---|
| 5 | | |
| 6 | | |
| 7 | | |
| 8 | | |
| 9 | | |
| 10 | | |
| 11 | | |

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 3. İsteğe bağlı aşama

**Amaç:** Kapalı aşama paya girmez. Açılınca sona eklenir (R4).

1. DOLU verilerle K1 payını oku: `8 test · 4 sa`.
2. K1'in "Karma testler" aşamasını aç.
3. Payı yeniden oku.
4. Aşamayı kapat.

**Beklenen sonuç**

- 3'te kalan zorunlu iş 32 + 4 = 36 test, 1080 dk. Pay 36 × 6 ÷ 24 = **9 test**, `4 sa 30 dk`. Toplam `10 sa 50 dk` (650 dk).
- Bu haftaki 9 test test 9–17'dir. Karma testler bu hafta **görünmez**, çünkü sona eklenir.
- 4'te pay `8 test · 4 sa`'e döner. Aşama kapalıyken takvime konmuş bir karma test varsa silinmez, yalnızca paydan çıkar ve "isteğe bağlı" olarak etiketlenir.

**Başarısızlık koşulu:** Kapalı aşama paya veya süreye eklenir, açılınca aşama testleri ilk sıraya geçer ya da kapatınca takvimdeki görevler silinir.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 4. Süre maliyeti

**Amaç:** Masadaki süre, işlerin gerçek süreleri toplamına eşittir ve kapasite aşımı gösterilir (R5).

1. DOLU verilerle masadaki haftalık toplamı oku.
2. Günlük hedefi 4 sa'ten 1 sa 30 dk'ya (90 dk) indir.
3. Masayı yeniden oku ve önizleme oluştur.
4. İzleme hızını 1,25x yap. K2 video süresini oku.
5. Günlük hedefi 240 dk'ya, hızı 1x'e geri al.

**Beklenen sonuç**

- 1'de toplam `10 sa 20 dk` (240 + 200 + 180). Kapasite `24 sa`.
- 3'te kapasite 6 × 90 = 540 dk. Masa "80 dk sığmıyor" (620 − 540) benzeri bir uyarı gösterir. Önizlemede hiçbir gün 90 dk'yı geçmez. Sığmayan işler "Sığmadı" listesinde görünür, silinmez ve takvime yazılmaz.
- 4'te K2 video payı 200 ÷ 1,25 = **160 dk**. Toplam 580 dk = `9 sa 40 dk`. Test süreleri değişmez.
- 5'te değerler 1'deki hâline döner.

**Başarısızlık koşulu:** Toplam, satırların toplamına eşit değildir, kapasite aşımı sessizce geçilir, bir güne 90 dk'dan fazla iş konur ya da hız test sürelerini de değiştirir.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 5. Aynı test iki kez sayılmaz

**Amaç:** Bir iş, kaç yerde görünürse görünsün paya bir kez sayılır (R6).

1. DOLU verilerle masada K1 için "Planlandı / Pay" değerini oku.
2. Konu Havuzu'nda K1 test 9'u seç (zaten P gününde takvimde).
3. Masaya dön ve değeri yeniden oku.
4. K1 test 9'u P gününden P+1 gününe taşı.
5. K1 test 9'u tamamla (30 dk).
6. Tamamlamayı geri al ve yeniden tamamla.

**Beklenen sonuç**

- 1'de K1 `1 / 8`, eksik 7.
- 3'te yine `1 / 8`. Havuzda seçmek sayıyı `2 / 8` yapmaz.
- 4'te yine `1 / 8`. Taşımak ikinci kayıt oluşturmaz.
- 5'te `1 / 8` kalır, ayrıca "Yapılan 30 dk" görünür. Eksik 7 kalır.
- 6'dan sonra yine `1 / 8` ve "Yapılan 30 dk". Tamamlanan test kalan işten iki kez düşmez; kalan zorunlu iş 31 test olur, 30 değil.

**Başarısızlık koşulu:** Aynı test için sayı 2 olur, eksik sayısı 6'ya düşer, kalan iş iki kez azalır ya da havuz seçimi takvime ikinci bir görev yazar.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 6. Haftanın kısmen geçmesi

**Amaç:** Hafta ortasında başlanınca bu haftanın payı yalnızca kalan iş günlerine göre hesaplanır (R1).

Bu senaryo **P+3 (Perşembe)** günü yapılır. Ek veri:

| Kod | Kaynak | İçerik | Tamamlanan | Bitiş |
|---|---|---|---|---|
| K4 | TYT Kimya SB, tek kaynak | 30 test × 20 dk | Yok | P+20 |

1. P+3 günü masayı aç. K4 satırını oku.
2. Gelecek haftaya (P+7) geç ve K4 payını oku.
3. Bir sonraki haftaya (P+14) geç ve oku.

**Beklenen sonuç**

- Kalan iş günü: bu hafta P+3, P+4, P+5 = 3 gün. Sonraki iki hafta 12 gün. Toplam 15.
- 1'de K4 bu hafta 30 × 3 ÷ 15 = **6 test**, `2 sa`.
- 2'de ve 3'te K4 haftalık **12 test**, `4 sa`. Toplam 6 + 12 + 12 = 30.
- P, P+1, P+2 için geriye dönük iş önerilmez.

Başka bir gün başlarsan formül: `kalan test × (bu hafta kalan iş günü ÷ toplam kalan iş günü)`, yukarı yuvarla.

**Başarısızlık koşulu:** Bu hafta 10 test (30 ÷ 3 hafta, geçen günler yok sayılarak) veya 15 test (bu hafta hiç sayılmadan) gösterilir ya da geçmiş günlere iş konur.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 7. Telafi günü

**Amaç:** Otomatik dağıtım telafi gününe iş koymaz. Elle konabilir (R7).

1. DOLU verilerle "Haftayı dağıt" önizlemesini oluştur.
2. Her günün toplam süresini oku.
3. Önizlemeden K1 test 10'u Pazar'a (P+6) elle taşı.
4. Önizlemeyi kapat (onaylama). Ayarlarda telafi gününü Cumartesi yap. Masayı yeniden aç ve 1–2'yi tekrarla.
5. Telafi gününü Pazar'a geri al.

**Beklenen sonuç**

- 2'de P+6 (Pazar) `0 dk`. P–P+5 toplamı 590 dk (620 − takvimdeki test 9'un 30 dk'sı). Hiçbir gün 240 dk'yı geçmez.
- 3'te taşıma kabul edilir, Pazar satırında "Telafi" etiketi veya uyarısı görünür.
- 4'te P+5 (Cumartesi) `0 dk`, Pazar iş günü sayılır. Pay değişmez (yine 6 iş günü).
- Onaylanmayan önizleme takvime yazılmaz.

**Başarısızlık koşulu:** Otomatik dağıtım telafi gününe iş koyar, telafi günü değişince eski telafi günü boş kalır ya da elle taşıma sessizce geri alınır.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 8. Elle yerleştirme

**Amaç:** Masadan veya havuzdan bir iş elle bir güne konabilir ve paya sayılır.

1. DOLU verilerle masada K1 test 10'u seç, P+1 gününe koy.
2. K2 video 5'i P+1 gününe, test 5'i P+2 gününe koy.
3. P+1 gününe günlük hedefi aşacak kadar iş koymayı dene: P+1'e K1 test 11–17 (7 × 30 = 210 dk) ekle.
4. Telefonda sürükle-bırak yoksa "Güne ekle" menüsünü kullan, tablette ikisini de dene.

**Beklenen sonuç**

- 1'de K1 `2 / 8`, eksik 6. Takvimde P+1'de test 10 görünür (onaydan sonra).
- 2'de K2 video `1 / 8`, test `1 / 9`. Sıra kuralına uyar.
- 3'te P+1 toplamı 30 + 25 + 210 = 265 dk. Elle yerleştirmede uygulama "240 dk'yı 25 dk aşıyor" uyarısı verir. Kullanıcı isterse kabul edebilir. Otomatik akış bu aşımı yapmaz.
- 4'te iki giriş yolu da aynı sonucu verir. Telefonda menü, alt menünün arkasında kalmaz.

**Başarısızlık koşulu:** Elle konan iş paya sayılmaz, aynı iş hem elle hem otomatik konur, aşım uyarısı çıkmaz ya da telefonda bir işi güne koymanın yolu yoktur.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 9. Kilitli günler

**Amaç:** Kilitli güne otomatik iş konmaz, oradaki görevlere dokunulmaz.

1. DOLU verilerle P+2 gününe elle K1 test 10 koy ve onayla. Sonra P+2 ve P+4 günlerini kilitle.
2. "Haftayı dağıt" önizlemesini oluştur.
3. P–P+5 arasında P+1 hariç bütün günleri kilitle (5 gün kilitli). Önizlemeyi yeniden oluştur.
4. Kilitleri kaldır.

**Beklenen sonuç**

- 2'de kalan iş günü 4 (P, P+1, P+3, P+5). Kapasite 960 dk. Pay R1'e göre kilitli günler çıkarılarak yeniden hesaplanır ve önizleme yalnızca bu 4 güne iş koyar. P+2'deki test 10 yerinde durur ve paya sayılır.
- 2'de P+2 ve P+4'e yeni iş eklenmez, oradaki görevler silinmez veya taşınmaz.
- 3'te kapasite 240 dk. Masa sığmayan süreyi gösterir. Hiçbir iş kilitli güne kaçmaz.
- 4'ten sonra önizleme 6 güne dağılır.
- Kilit uygulama kapatılıp açılınca korunur.

Not: Kilitli günlerin payı nasıl etkilediği (R1'de payın küçülmesi veya aynı kalıp kalan günlere sıkışması) geliştirme dalındaki kurala göre değişebilir. Gördüğün sayıyı yaz.

| | Kilitli gün sayısı | Görünen pay | Görünen kapasite |
|---|---|---|---|
| 2. adım | 2 | | |
| 3. adım | 5 | | |

**Başarısızlık koşulu:** Kilitli güne yeni iş konur, kilitli gündeki görev silinir veya taşınır ya da kilit yenilemeden sonra kaybolur.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 10. Yalnızca eksiği tamamlama

**Amaç:** "Eksiği tamamla" yalnızca payın eksik kısmını ekler, var olan görevleri taşımaz.

1. DOLU verilere ek olarak elle şunları koy ve onayla: K1 test 10–13 (P+1, P+2), K2 video 5–7 (P+1).
2. Masada eksikleri oku.
3. "Eksiği tamamla" önizlemesini oluştur.
4. Önizlemeyi onaylamadan kapat.

**Beklenen sonuç**

- 2'de K1 `5 / 8` (test 9–13), eksik 3. K2 video `3 / 8`, eksik 5. K2 test `0 / 9`, eksik 9.
- 3'te önizleme tam olarak **17 iş** önerir: K1 test 14–16 (90 dk), K2 video 8–12 (125 dk), K2 test 3–11 (180 dk). Toplam 395 dk.
- Elle konmuş test 9–13 ve video 5–7 önizlemede "değişmeyecek" olarak görünür, günleri değişmez.
- 4'te takvim değişmez.

**Başarısızlık koşulu:** Önizleme var olan görevleri yeniden ekler, taşır veya siler, eksik sayısından fazla iş önerir ya da elle konan işleri yok sayar.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 11. Onay ve güvenli geri alma

**Amaç:** Önizleme onaylanmadan yazılmaz. Geri alma yalnızca değişmemiş görevleri geri çevirir (R8).

1. DOLU verilerle "Eksiği tamamla" önizlemesini oluştur. Takvimdeki görev sayısını oku.
2. **Onayla**. Takvimdeki görev sayısını oku.
3. Eklenenlerden K1 test 10'u tamamla. K2 video 5'in süresini 25 dk'dan 35 dk'ya çevir.
4. Uygulamayı kapatıp aç.
5. **Geri al** → onay penceresini oku → kabul et.
6. Geri al düğmesini yeniden ara.

**Beklenen sonuç**

- 1'de önizleme 24 iş gösterir: K1 test 10–16 (7), K2 video 5–12 (8), K2 test 3–11 (9). Toplam 590 dk. Takvimde hâlâ 1 görev var.
- 2'de takvimde 1 + 24 = 25 görev.
- 4'ten sonra Geri al düğmesi görünür.
- 5'te onay metni yalnızca değişmemiş **22** görevi sayar ve değişen 2 görevin dokunulmadan kalacağını söyler. Sonrasında takvimde 1 + 2 = **3** görev kalır: test 9, tamamlanan test 10 ve süresi değişen video 5.
- 6'da Geri al düğmesi görünmez. İkinci kez geri alınamaz.

**Başarısızlık koşulu:** Onaydan önce görev yazılır, geri alma tamamlanan veya düzenlenen görevi siler, elle konan test 9'u siler, yenilemeden sonra geri alma kaybolur ya da iki kez çalışır.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 12. Taslaklar

**Amaç:** Önizleme taslak olarak saklanabilir, takvime yazılmaz ve uygulandığında çakışmalar atlanır.

1. DOLU verilerle "Eksiği tamamla" önizlemesini **taslak olarak kaydet**. Adını "Hafta taslağı 1" yap.
2. Takvimdeki görev sayısını oku.
3. Uygulamayı kapatıp aç, taslağı aç.
4. Taslağı uygulamadan önce K1 test 10'u elle P+3 gününe koy ve onayla.
5. Taslağı uygula → önizlemeyi oku → onayla.
6. Yeni bir taslak oluştur ve sil.

**Beklenen sonuç**

- 2'de takvimde 1 görev. Taslak takvime yazmaz.
- 3'te taslak 24 işle ve aynı günlerle açılır. Tablet ile telefon aynı hesaptaysa taslağın diğer cihazda görünüp görünmediğini notlara yaz.
- 5'te uygulama test 10'un artık takvimde olduğunu söyler ve onu atlar. Takvime **23** iş yazılır. Takvimde 1 + 1 + 23 = 25 görev olur.
- 6'da silinen taslak listeden kalkar, takvim değişmez.

**Başarısızlık koşulu:** Taslak kaydedilince takvime yazılır, yenilemeden sonra kaybolur ya da uygulanırken test 10 ikinci kez yazılır.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] |

---

## 13. Yapay zekâya havuz aktarımı

**Amaç:** Havuz, paylar ve kısıtlar tek metin olarak kopyalanır. Cevap yalnızca havuzdaki kodlarla ve onaydan sonra uygulanır.

1. DOLU verilerle P+2'yi kilitle. "Yapay zekâya aktar" (veya Program kur → Yapay zekâ önersin) ile metni kopyala ve bir not uygulamasına yapıştır.
2. Metinde şunları ara: K1 ve K2'nin bu haftaki eksik işlerinin kodları, her kodun süresi, haftalık paylar (`8 test`, `8 video`, `9 test`), günlük hedef 240 dk, telafi günü Pazar, kilitli gün P+2, video–test sırası kuralı.
3. Aşağıdaki gibi bir cevap hazırla. Kodları 2'deki metinden al. Tarihleri gerçek tarihle yaz.

```json
{"makoc":"program","gunler":{
  "P":   ["<K1 test 10>", "<K1 test 10>", "<K2 video 5>"],
  "P+1": ["<K2 test 6>", "<K2 video 6>"],
  "P+2": ["<K1 test 11>"],
  "P+3": ["<K3 test 1>", "<K1 test 12>"],
  "P+6": ["<K1 test 13>"]
}}
```

4. Cevabı uygulamaya yapıştır ve önizlemeyi oku.
5. Onaylamadan kapat.

**Beklenen sonuç**

- 2'de metin kişisel veri (e-posta, ad) içermez. K3 kodları yalnızca "plansız kaynak" olarak listelenir veya hiç yer almaz.
- 4'te önizleme her satır için şunu gösterir:

| Cevaptaki satır | Beklenen işlem |
|---|---|
| K1 test 10 iki kez | Bir kez alınır |
| K2 video 5 | Alınır |
| P+1'de test 6, video 6'dan önce | Video 6 önce olacak şekilde sıralanır veya uyarı verilir |
| P+2 (kilitli) | Alınmaz, "kilitli gün" yazar |
| K3 test 1 (havuzda değil) | Alınmaz |
| P+6 (telafi) | Alınmaz veya telafi uyarısıyla onay ister |

- Hiçbir şey onaydan önce takvime yazılmaz. 5'ten sonra takvimde 1 görev vardır.
- API kullanılmaz. Ağ kapalıyken de metin kopyalanabilir ve cevap okunabilir.

**Başarısızlık koşulu:** Havuz dışı kod takvime alınır, aynı kod iki kez yazılır, kilitli güne iş konur, metinde kişisel veri vardır ya da hatalı JSON uygulamayı dondurur (hatalı JSON'da "Cevap okunamadı" benzeri bir mesaj beklenir).

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| Geçerli cevap | [ ] | [ ] | [ ] |
| Hatalı JSON | [ ] | [ ] | [ ] |

---

## 14. Gün kurtarma

**Amaç:** Yapılmayan bir günün işleri, kurallara uyarak sonraki uygun günlere taşınır.

Bu senaryo **P+3 (Perşembe)** günü yapılır. Hazırlık (elle koy ve onayla):

| Gün | Görevler | Toplam | Durum |
|---|---|---|---|
| P+2 (dün) | K1 test 10 (30), K1 test 11 (30), K2 video 5 (25), K2 test 5 (20) | 105 dk | Hepsi açık |
| P+3 (bugün) | Başka görevler | 200 dk | Açık, boş yer 40 dk |
| P+4 | — | — | **Kilitli** |
| P+5 | Başka görevler | 60 dk | Açık, boş yer 180 dk |

1. P+2 gününde "Günü kurtar"a dokun. Önizlemeyi oku.
2. Onayla. P+3 ve P+5'in toplamlarını oku.
3. Geri al. P+5'i de kilitle. Yeniden "Günü kurtar".
4. "Telafi gününü kullan" seçeneği varsa aç ve önizlemeyi oku.
5. Kilitleri kaldır, geri al.

**Beklenen sonuç**

- 1'de dört görevin hepsi taşınır, çünkü boş yer 40 + 180 = 220 dk ≥ 105 dk. Hedef günler yalnızca P+3 ve P+5'tir.
- 2'de P+3 ≤ 240 dk, P+5 ≤ 240 dk. Eklenen süre toplamı (P+3 artışı + P+5 artışı) = 105 dk. P+4'e ve Pazar'a iş gitmez. Video 5, test 5'ten önceki günde veya aynı günde üstte kalır. P+2'de açık görev kalmaz.
- 3'te yalnızca P+3'ün 40 dk boşluğu var. En fazla 40 dk taşınır, örneğin bir 30 dk'lık K1 testi ya da yalnızca video 5 (25 dk). Test 5, video 5 taşınmadan taşınamaz. Sığmayanlar "Sığmadı" listesinde görünür ve **P+2'de yerinde kalır**, silinmez.
- 4'te sığmayanlar Pazar'a (P+6) önerilir, Pazar toplamı 240 dk'yı geçmez.
- Önizleme onaylanmadan hiçbir görev taşınmaz. Geri alma 11. senaryodaki kurallara uyar.

**Başarısızlık koşulu:** Bir gün 240 dk'yı aşar, kilitli güne veya izin verilmeden Pazar'a iş konur, test videodan önce gelir, sığmayan görev silinir ya da "Günü kurtar" tamamlanmış görevleri de taşır.

| | T dikey | B dikey | B yatay |
|---|---|---|---|
| 1–2 | [ ] | [ ] | [ ] |
| 3 | [ ] | [ ] | [ ] |
| 4 | [ ] | [ ] | [ ] |

---

## 15. Sonuç özeti

Bu tablo test yapıldıkça doldurulur. Belge yazıldığında hiçbir satır çalıştırılmadı.

| Senaryo | T dikey | B dikey | B yatay | Not |
|---|---|---|---|---|
| 1. Bitiş tarihinden haftalık pay | yapılmadı | yapılmadı | yapılmadı | |
| 2. Video ve SB sırası | yapılmadı | yapılmadı | yapılmadı | |
| 3. İsteğe bağlı aşama | yapılmadı | yapılmadı | yapılmadı | |
| 4. Süre maliyeti | yapılmadı | yapılmadı | yapılmadı | |
| 5. Aynı test iki kez sayılmaz | yapılmadı | yapılmadı | yapılmadı | |
| 6. Haftanın kısmen geçmesi | yapılmadı | yapılmadı | yapılmadı | |
| 7. Telafi günü | yapılmadı | yapılmadı | yapılmadı | |
| 8. Elle yerleştirme | yapılmadı | yapılmadı | yapılmadı | |
| 9. Kilitli günler | yapılmadı | yapılmadı | yapılmadı | |
| 10. Yalnızca eksiği tamamlama | yapılmadı | yapılmadı | yapılmadı | |
| 11. Onay ve güvenli geri alma | yapılmadı | yapılmadı | yapılmadı | |
| 12. Taslaklar | yapılmadı | yapılmadı | yapılmadı | |
| 13. Yapay zekâya havuz aktarımı | yapılmadı | yapılmadı | yapılmadı | |
| 14. Gün kurtarma | yapılmadı | yapılmadı | yapılmadı | |

Kural farkları (0.4): ________

Test eden: ________ · Tarih: ________ · Geliştirme dalı ve commit: ________ · Uygulama sürümü (sw.js önbellek adı): ________
