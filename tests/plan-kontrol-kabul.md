# Bitiş planı, hafta kapanışı ve cihazlar arası taslak · Telefon ve tablet kabul testleri

Bu belge Konu Havuzu'na eklenen yeni özellikler için **elle** yapılacak kabul testlerini anlatır.

> **Durum:** Bu belge yazılırken **hiçbir senaryo çalıştırılmadı.** Bütün sonuç kutuları boş bırakıldı. Testi yapan kişi sonucu kendisi işaretlemelidir. Çalıştırılmayan bir adımı `[x] geçti` olarak işaretleme.

- Kapsam:
  1. Haftalık kapasite ve aynı güne düşen dersler
  2. Ders saati ile plan içeriğinin ayrı tutulması
  3. Hafta kapatma, kalanları onayla yeni haftaya aktarma ve mükerrer önleme
  4. Kaynak verimliliği
  5. Dört haftalık salt okunur simülasyon
  6. A/B taslaklarının hesaplar arasında karışmadan eşitlenmesi ve çevrimdışı çakışma
  7. Sınav modundan dönüş
- Kapsam dışı: Makrono, Makonu'nun kendi ekranları, PDF kitaplığı, yapay zekâ ile planlama (yalnızca 6. bölümde B taslağına yazdığı için anılır).
- Sonuç yazımı: her kutuya `[x] geçti`, `[!] kaldı` veya `[-] yapılmadı` yaz. Kalan adımlar için ekran görüntüsü ve kısa bir not ekle. Bir senaryonun yalnızca bir kısmı yapıldıysa `[-]` yaz ve hangi adımda kaldığını not et.
- Düğme adları: Belgede bilinen adlar kullanıldı (**Konu Havuzu**, **Bitiş planı yap**, **Planı düzenle**, **Kilitli**, **Son yerleştirmeyi geri al**, **Önceki hafta**, **Günü kurtar**). Yeni ekranlarda adı farklı bir düğme varsa ekrandaki adı notlara yaz. Ad farkı tek başına "kaldı" sayılmaz; beklenen sonucun sağlanmaması "kaldı" sayılır.

## 0. Hazırlık

### 0.1 Cihazlar

| Kod | Cihaz | Tarayıcı | Yön |
|---|---|---|---|
| T | Android telefon (yaklaşık 360–412 px genişlik) | Chrome, uygulama olarak yüklü | Dikey |
| B | Android tablet (yaklaşık 800 px ve üstü) | Chrome, uygulama olarak yüklü | Dikey ve yatay |

Her senaryo iki cihazda da yapılır. Bölüm 6 iki cihazı **aynı anda** kullanır. Telefonda sorun yoksa tabletin yalnızca yatay hâli denenebilir. Bu durumda notlara yaz.

### 0.2 Test hesapları ve ayarlar

- Gerçek hesabını kullanma. Yalnızca test için açılmış **iki** hesap kullan:
  - **H1**: `test.ogrenci1@example.com`
  - **H2**: `test.ogrenci2@example.com`
- Kişisel veri girme.
- Test öncesi iki hesapta da **Ayarlar → Hesap ve yedek** içinden yedek al. Test bitince yedekleri ve test hesaplarını sil.
- Sabit ayarlar (iki hesapta da):

| Ayar | Değer |
|---|---|
| Günlük hedef | 4 sa (240 dk) |
| Telafi günü | Pazar |
| Video hızı | 1x (değiştirme) |

Bu ayarlarla haftalık kapasite: 6 çalışma günü × 240 dk = **1440 dk (24 sa)**. Pazar telafi günü olduğu için kapasiteye sayılmaz.

### 0.3 Tarih gösterimi

Testin yapıldığı haftanın Pazartesisi **P** ile gösterilir: P = Pazartesi, P+1 = Salı, …, P+6 = Pazar. P+7 bir sonraki haftanın Pazartesisidir.

**Sayısal beklentiler testin P günü (Pazartesi) başladığı varsayımıyla hesaplandı.** Başka bir gün başlarsan geçmiş günler sayılmaz ve haftalık paylar büyür. Bu durumda değeri aşağıdaki formülle yeniden hesapla ve notlara yaz:

```
haftalık pay = yukarı yuvarla( kalan dk × haftadaki ders günü sayısı ÷ bitişe kadar kalan ders günü sayısı )
```

### 0.4 Örnek veriler (DOLU)

H1 hesabına **Konu Havuzu → Bitiş planı yap** ile şu üç plan kurulur. "Kalan" sütunu, plan kurulduktan sonra ekranda görünen zorunlu kalan süredir. Seçtiğin kaynakların kalan süresi tutmazsa kaynak aşamalarını (konu süzgeci veya **İsteğe bağlı** işareti) değiştirerek tabloya yaklaştır ve gerçek değeri not et.

| Kod | Ders | Ders günleri | Başlangıç | Bitiş | Kalan | Ders günü sayısı | Haftalık pay |
|---|---|---|---|---|---|---|---|
| R1 | AYT Matematik | Pzt, Çar, Cum | P | P+83 (12 hafta) | 1800 dk | 12 × 3 = 36 | 1800 × 3 ÷ 36 = **150 dk** |
| R2 | AYT Fizik | Pzt, Sal, Per | P | P+41 (6 hafta) | 900 dk | 6 × 3 = 18 | 900 × 3 ÷ 18 = **150 dk** |
| R3 | TYT-AYT Geometri | Çar, Cmt | P | P+27 (4 hafta) | 480 dk | 4 × 2 = 8 | 480 × 2 ÷ 8 = **120 dk** |

Bu verilerle beklenen başlangıç değerleri:

- Haftalık ihtiyaç: 150 + 150 + 120 = **420 dk (7 sa)**. Kapasite 1440 dk. Boş kalan: **1020 dk (17 sa)**.
- Ders başına günlük pay: R1 150 ÷ 3 = 50 dk, R2 150 ÷ 3 = 50 dk, R3 120 ÷ 2 = 60 dk.
- Aynı güne düşen dersler: **Pazartesi** R1 + R2 = 100 dk, **Çarşamba** R1 + R3 = 110 dk. Diğer günlerde tek ders var.

| Not | Değer |
|---|---|
| R1 ekranda görünen kalan süre | ____ |
| R2 ekranda görünen kalan süre | ____ |
| R3 ekranda görünen kalan süre | ____ |
| Takvimdeki toplam görev sayısı (başlangıç) | ____ |

**BOŞ** durumu: yeni test hesabı, hiç görev, hedef, kaynak ve plan yok. H2 test başında BOŞ durumdadır.

### 0.5 Genel başarısızlık koşulları

Bu durumlar hangi senaryoda görülürse görülsün o senaryo **kaldı** sayılır:

- Sayfa beyaz kalır, donar veya bir düğme tepki vermez.
- Yatay kaydırma çubuğu çıkar ya da bir düğme ekranın veya alt menünün arkasında kalır.
- Android klavyesi açılınca odaklanan alan klavyenin altında kalır.
- **Onay vermeden takvime görev yazılır, görev silinir veya taşınır.**
- Sayfa yenilenince veya uygulama kapatılıp açılınca onaylanmış bir değişiklik kaybolur.
- Aynı çalışma aynı haftaya veya aynı güne iki kez yazılır.
- Bir hesabın verisi diğer hesabın ekranında görünür.

---

## 1. Haftalık kapasite ve aynı güne düşen dersler

### 1.1 Kapasite özeti doğru hesaplanır

**Amaç:** Haftalık kapasite, ders payları ve boş süre doğru gösterilir.

1. DOLU verilerle H1'de **Program → Konu Havuzu**'nu aç. P haftası seçili olsun.
2. Haftalık kapasite, toplam ihtiyaç ve boş süre alanlarını not et.
3. Her dersin haftalık payını not et.
4. Pazartesi ve Çarşamba günlerinin toplam ders yükünü not et.

**Beklenen sonuç**

- Kapasite **24 sa (1440 dk)**, ihtiyaç **7 sa**, boş **17 sa**.
- R1 **2 sa 30 dk**, R2 **2 sa 30 dk**, R3 **2 sa**.
- Pazartesi **1 sa 40 dk** (R1 50 + R2 50), Çarşamba **1 sa 50 dk** (R1 50 + R3 60). İki günde de iki ders birlikte görünür.
- Pazar günü hiçbir dersin payı yoktur.
- Takvimdeki görev sayısı değişmez.

Sonuç: T `[ ]` · B dikey `[ ]` · B yatay `[ ]`

### 1.2 Bir gün dolunca uyarı verilir

**Amaç:** İki ders aynı güne düştüğünde günlük kapasite aşılırsa uyarı çıkar, takvim değişmez.

1. Havuzda Pazartesi (P) gününün süresini (gün kapasitesi) **90 dk** yap.
2. Pazartesi'ye R1 ve R2'nin payından birer iş (50 + 50 dk) seç.
3. Uyarıyı oku. Önerilen taşıma varsa uygula.
4. Gün süresini yeniden 240 dk yap.

**Beklenen sonuç**

- 3. adımda "Pazartesi dolu · 10 dk fazla" anlamında bir uyarı çıkar.
- Önerilen hedef gün, o dersin ders günlerinden biridir (R1 için Çar veya Cum, R2 için Sal veya Per). Pazar önerilmez. **Kilitli** bir gün önerilmez.
- Taşıma yalnızca taslağı değiştirir. Takvimdeki görev sayısı değişmez.
- 4. adımdan sonra uyarı kaybolur.

Sonuç: T `[ ]` · B `[ ]`

### 1.3 Hafta tam dolu ve kapasite yetersiz

**Amaç:** İhtiyaç kapasiteye eşit olduğunda plan kabul edilir. Kapasite yetmezse eksik süre söylenir ve takvime yazılmaz.

1. R2'nin bitişini **P+13** yap (2 hafta, 6 ders günü). Beklenen haftalık pay: 900 × 3 ÷ 6 = **450 dk**.
2. Günlük hedefi **120 dk** yap. Kapasite: 6 × 120 = **720 dk**. İhtiyaç: 150 + 450 + 120 = **720 dk**.
3. Kapasite özetini oku.
4. Günlük hedefi **110 dk** yap. Kapasite: 6 × 110 = **660 dk**.
5. Kapasite özetini oku. **Takvime ekle** (onay) düğmesine bas.
6. R2'nin bitişini P+41, günlük hedefi 240 dk yap.

**Beklenen sonuç**

- 3. adımda haftalık boş süre **0 dk** görünür. Haftalık "kapasite yetmiyor" uyarısı çıkmaz.
- 3. adımda gün uyarıları ayrıca çıkar. R2'nin günlük payı 450 ÷ 3 = 150 dk olur:
  - Pazartesi R1 50 + R2 150 = **200 dk**, **80 dk fazla**.
  - Salı ve Perşembe R2 **150 dk**, her biri **30 dk fazla**.
  - Çarşamba R1 50 + R3 60 = 110 dk, uyarı yok.
- 5. adımda **60 dk eksik** (720 − 660) anlamında bir uyarı çıkar ve hangi dersin bitiş tarihine yetişemeyeceği yazar.
- Onay düğmesi ya pasiftir ya da kontrolleri gösterip tekrar onay ister. Uyarı onaylanmadan takvime görev yazılmaz.
- 6. adımdan sonra 1.1'deki değerler geri gelir.

Sonuç: T `[ ]` · B `[ ]`

---

## 2. Ders saati ile plan içeriği ayrı tutulur

**Ders saati**: günün hangi zaman diliminin hangi derse ayrıldığı (örneğin Pazartesi 18:00–19:30, AYT Matematik). **Plan içeriği**: o saate yerleşen çalışmalar (örneğin Türev videosu ve Türev testi). Biri değişince diğeri kendiliğinden değişmemelidir.

### 2.1 İçerik değişince ders saati korunur

Örnek: Pazartesi (P) 18:00–19:30 = **90 dk** AYT Matematik ders saati. İçerik: Türev video 1 (**40 dk**) + Türev test 1 (**35 dk**) = **75 dk**.

1. Ders saatini ve içeriği yukarıdaki gibi kur. Onayla.
2. Ders saatinde dolu ve boş süreyi not et.
3. İçerikten Türev test 1'i çıkar.
4. İçeriğe Türev test 2'yi (**45 dk**) ekle.
5. Sayfayı yenile.

**Beklenen sonuç**

- 2. adım: **75 dk dolu, 15 dk boş**.
- 3. adım: ders saati 18:00–19:30 olarak kalır. **40 dk dolu, 50 dk boş**. Ders saati silinmez, kısalmaz.
- 4. adım: **85 dk dolu, 5 dk boş**.
- 5. adımdan sonra değerler aynıdır.
- Çıkarılan Türev test 1 kaybolmaz, havuzda tekrar seçilebilir görünür.

Sonuç: T `[ ]` · B `[ ]`

### 2.2 Ders saati değişince içerik korunur

1. 2.1'in sonundaki duruma (40 + 45 = 85 dk içerik) bak.
2. Ders saatini 18:00–19:00 (**60 dk**) yap.
3. Ders saatini Salı'ya (P+1) taşı.
4. Ders saatini yeniden 18:00–19:30 Pazartesi yap.

**Beklenen sonuç**

- 2. adım: içerik silinmez ve sırası değişmez. **25 dk taşıyor** (85 − 60) anlamında uyarı çıkar. Uygulama içeriği kendiliğinden başka güne atmaz.
- 3. adım: Salı R1'in ders günü değildir. Ya uyarı çıkar ya da taşımaya izin verilmez. İçerik sessizce değişmez.
- 4. adım: iki çalışma aynı sırada yerindedir, **5 dk boş**.
- Hiçbir adımda takvimde aynı çalışma iki kez görünmez.

Sonuç: T `[ ]` · B `[ ]`

---

## 3. Hafta kapatma ve kalanları yeni haftaya aktarma

Hazırlık: P haftasında H1 takvimine şu 6 görev yerleşmiş olsun (DOLU planlardan veya elle):

| Kod | Gün | Görev | Ders | Süre | Durum |
|---|---|---|---|---|---|
| G1 | P | Türev video 1 | AYT Matematik | 40 dk | Tamamlandı |
| G2 | P | Vektörler test 1 | AYT Fizik | 40 dk | **Açık** |
| G3 | P+1 | Kuvvet video 1 | AYT Fizik | 50 dk | Tamamlandı |
| G4 | P+2 | Üçgenler test 3 | TYT-AYT Geometri | 30 dk | **Açık** |
| G5 | P+2 | Türev test 1 | AYT Matematik | 40 dk | **Yarım: 25 dk yapıldı** |
| G6 | P+4 | Limit video 2 | AYT Matematik | 60 dk | Tamamlandı |

Beklenen hafta özeti: 6 görev, 3 tamamlandı, 1 yarım, 2 açık. Plan 260 dk, yapılan 40 + 50 + 25 + 60 = **175 dk**. Kalan 40 + 30 + 15 = **85 dk**.

### 3.1 Kapatma ekranı kalanları gösterir ve onay ister

1. P haftasını aç ve haftayı kapat.
2. Kalanlar listesini ve toplam kalan süreyi not et.
3. **Vazgeç** de.
4. Takvimi ve P+7 haftasının taslağını kontrol et.

**Beklenen sonuç**

- Liste yalnızca G2 (40 dk), G4 (30 dk) ve G5'in kalan **15 dk**'sını gösterir. Toplam **85 dk**. Tamamlanan G1, G3, G6 listede yoktur.
- Her satırın yanında seçim kutusu vardır. Varsayılan seçim açıkça görünür.
- Vazgeç dedikten sonra takvim ve P+7 taslağı değişmemiştir. Hafta kapanmamıştır.

Sonuç: T `[ ]` · B `[ ]`

### 3.2 Seçilenler aktarılır, seçilmeyenler kalır

1. Haftayı yeniden kapat.
2. G4'ün seçimini kaldır. G2 ve G5 seçili kalsın.
3. Onayla.
4. P+7 haftasını aç. Sayfayı yenile.

**Beklenen sonuç**

- P+7 haftasında **2 iş, 55 dk** (40 + 15) görünür. G5'in süresi 40 dk değil **15 dk**'dır.
- G2 bir Fizik işidir. P+7 haftasında Fizik'in ders günlerinden birine (Pzt, Sal, Per) yerleşir veya havuzda gün bekler. Pazar'a yazılmaz.
- G4 P+7'ye taşınmaz. P haftasında açık olarak kalır veya "aktarılmadı" olarak işaretlenir. Silinmez.
- R2'nin P+7 payı G2 kadar artmış görünür ya da G2 o payın içinden sayılır. Aynı iş paya **iki kez** eklenmez.
- **Son yerleştirmeyi geri al** ile aktarma geri alınabilir. Geri alınca P+7'de 0 aktarılmış iş kalır, P haftası 3.1'deki hâline döner.

Sonuç: T `[ ]` · B `[ ]`

### 3.3 Mükerrer aktarma engellenir

1. 3.2'yi geri almadan bitir (aktarılmış hâl).
2. P haftasını yeniden kapatmayı dene.
3. P+7 haftasında havuzdan G2'yi (Vektörler test 1) tekrar seçmeyi dene.
4. Aynı hesabı B cihazında aç ve P haftasını orada kapatmayı dene.

**Beklenen sonuç**

- 2. adım: hafta kapalıdır ya da kalanlar listesinde yalnızca G4 görünür. G2 ve G5 tekrar listelenmez.
- 3. adım: G2 havuzda "Takvimde" veya benzeri bir işaretle seçilemez. Seçilse bile onayda "Aynı görev o günde zaten var." gibi bir uyarı çıkar ve ikinci kopya yazılmaz.
- 4. adım: B cihazında da G2 ve G5 ikinci kez aktarılmaz.
- P+7 haftasında Vektörler test 1 ve Türev test 1 birer kez görünür.

Sonuç: T `[ ]` · B `[ ]`

---

## 4. Kaynak verimliliği

Hazırlık: H1'de üç soru bankasına şu sonuçları gir (her test sonucu **Doğru / Yanlış / Boş** ile girilir). Uygulama başarıyı en az **10 soru** girildiğinde hesaplar.

| Kod | Ders · Kaynak | Test | Süre | Soru | Doğru | Yanlış | Boş | Başarı |
|---|---|---|---|---|---|---|---|---|
| V1 | AYT Matematik · soru bankası | 6 | 240 dk | 120 | 90 | 20 | 10 | **%75** |
| V2 | AYT Fizik · soru bankası | 4 | 200 dk | 100 | 60 | 30 | 10 | **%60** |
| V3 | TYT-AYT Geometri · soru bankası (R3'te **İsteğe bağlı** aşama) | 3 | 90 dk | 60 | 54 | 4 | 2 | **%90** |
| V4 | AYT Kimya · soru bankası | 1 | 15 dk | 8 | 6 | 2 | 0 | Hesaplanmaz |

Dakika başına doğru: V1 90 ÷ 240 = **0,38**, V2 60 ÷ 200 = **0,30**, V3 54 ÷ 90 = **0,60**.

1. Kaynak verimliliği ekranını aç.
2. Her kaynağın başarısını, süresini ve önerisini not et.
3. Konu Havuzu'nda R2 ve R3'ün sıradaki işlerine bak.
4. V2'ye 2 test daha gir: 40 soru, 32 doğru. Yeni başarı: 92 ÷ 140 = **%66**.

**Beklenen sonuç**

- V1 **%75**. Öneri yok (65 ile 85 arası).
- V2 **%60**. "Pekiştirme önerilir" anlamında öneri görünür (%65'in altı).
- V3 **%90** ve isteğe bağlı aşama. "Ek testleri atlayabilirsin" anlamında öneri görünür (%85 ve üstü).
- V4 için başarı yüzdesi gösterilmez. "Yetersiz veri" veya boş görünür. 8 soruyla öneri üretilmez.
- Sıralama dakika başına doğruya göre yapılıyorsa V3, V1, V2 sırası görülür. Başka ölçüt kullanılıyorsa ölçüt ekranda yazılıdır. Hangisi olduğunu not et.
- 4. adımdan sonra V2'nin pekiştirme önerisi kalkar.
- Bu ekran takvime veya taslağa yazmaz. Görev sayısı değişmez.

Sonuç: T `[ ]` · B `[ ]`

---

## 5. Dört haftalık salt okunur simülasyon

**Amaç:** Simülasyon P, P+7, P+14 ve P+21 haftalarını gösterir. Takvime, taslaklara ve geri alma geçmişine hiçbir şey yazmaz.

1. DOLU verilerle (bölüm 3'ün aktarmaları geri alınmış olsun) takvimdeki görev sayısını ve P haftasının A ve B taslaklarındaki seçim sayısını not et.
2. Dört haftalık simülasyonu aç.
3. Her haftanın ders yüklerini not et.
4. Bir haftaya veya bir işe dokun. Sürüklemeyi ve uzun basmayı dene.
5. Simülasyonu kapat. 1. adımdaki sayıları tekrar kontrol et. **Son yerleştirmeyi geri al** düğmesinin durumuna bak.
6. Cihazı uçak moduna al ve simülasyonu tekrar aç.

**Beklenen sonuç**

| Hafta | R1 | R2 | R3 | Toplam | Kapasite |
|---|---|---|---|---|---|
| P | 150 dk | 150 dk | 120 dk | **420 dk** | 1440 dk |
| P+7 | 150 dk | 150 dk | 120 dk | **420 dk** | 1440 dk |
| P+14 | 150 dk | 150 dk | 120 dk | **420 dk** | 1440 dk |
| P+21 | 150 dk | 150 dk | 120 dk | **420 dk** | 1440 dk |

- Dört haftanın sonunda R3 tamamlanmış görünür (480 − 4 × 120 = **0 dk** kalan). R1 **1200 dk**, R2 **300 dk** kalan görünür.
- Ekranda düzenleme, onay, kilit veya taşıma düğmesi yoktur. 4. adımda hiçbir iş yer değiştirmez.
- 5. adımda görev sayısı ve A/B seçim sayıları 1. adımla aynıdır. Geri alma geçmişine yeni bir adım eklenmemiştir.
- 6. adımda simülasyon çevrimdışı da açılır ya da "bağlantı yok" der. Hiçbir durumda veri değiştirmez.

Sonuç: T `[ ]` · B dikey `[ ]` · B yatay `[ ]`

---

## 6. A/B taslakları: hesaplar arası eşitleme ve çevrimdışı çakışma

Hazırlık: T ve B cihazlarında H1 ile giriş yap. P haftasında:

- **A taslağı:** 3 seçim. Pzt R1 Türev video 1 (40 dk), Sal R2 Kuvvet video 1 (50 dk), Çar R3 Üçgenler test 1 (30 dk). Toplam **120 dk**.
- **B taslağı:** 2 seçim. Cum R1 Limit video 1 (60 dk), Per R2 Vektörler test 1 (40 dk). Toplam **100 dk**.
- Etkin taslak: **A**. Çarşamba (P+2) **Kilitli**.
- Taslaklar takvime yazılmamıştır.

### 6.1 Aynı hesap iki cihazda aynı taslakları görür

1. Hazırlığı T'de yap. Uygulamayı kapat.
2. B'de H1 ile Konu Havuzu'nu aç ve P haftasına geç. Eşitlemenin bitmesini bekle (en fazla 1 dakika).
3. A ve B taslaklarını sırayla aç.

**Beklenen sonuç**

- B'de A **3 seçim, 120 dk**, B **2 seçim, 100 dk** görünür. Günler aynıdır.
- Çarşamba kilidi ve etkin taslak (A) aynıdır.
- Takvimdeki görev sayısı iki cihazda da 0.4'te not edilen başlangıç sayısıdır.

Sonuç: T→B `[ ]` · B→T (aynı adımları ters yönde yap) `[ ]`

### 6.2 Başka hesaba geçince taslaklar karışmaz

1. B'de H1'den çık. H2 ile giriş yap. P haftasının Konu Havuzu'nu aç.
2. H2'de A taslağına 1 seçim ekle: Pzt "Elle eklenen konu · Paragraf" (30 dk).
3. H2'den çık, H1 ile tekrar giriş yap.
4. T'de H1'in taslaklarını kontrol et.

**Beklenen sonuç**

- 1. adım: H2'de A ve B boştur. H1'in seçimleri, kilidi ve ders planları görünmez.
- 3. adım: H1'de A yine **3 seçim**, B **2 seçim**. "Paragraf" H1'de görünmez.
- 4. adım: T'de de H1 aynıdır. H2'nin seçimi T'ye gelmez.
- Tekrar H2'ye geçince H2'de **1 seçim** (Paragraf, 30 dk) durur.

Sonuç: T `[ ]` · B `[ ]`

### 6.3 Çevrimdışı çakışma veri kaybettirmez

1. 6.1'in sonundaki hâlden başla (H1, A: 3 seçim, B: 2 seçim). İki cihazda da Konu Havuzu P haftasında açık olsun.
2. T'yi uçak moduna al.
3. T'de A taslağına Cmt R3 Üçgenler test 2 (30 dk) ekle. T'de A: **4 seçim, 150 dk**.
4. B çevrimiçiyken B'de A taslağından Sal R2 Kuvvet video 1'i çıkar. B'de A: **2 seçim, 70 dk**.
5. B'de B taslağına dokunma.
6. T'nin uçak modunu kapat. Eşitlemeyi bekle.
7. İki cihazda A ve B taslaklarını oku.

**Beklenen sonuç**

- 6. adımda T veya B çakışmayı bildirir. İki sürüm de sayılarıyla görünür (**4 seçim / 150 dk** ve **2 seçim / 70 dk**).
- Kullanıcı bir sürümü seçmeden hiçbir sürüm sessizce silinmez. Seçilmeyen sürüm ya saklanır ya da silinmeden önce onay istenir.
- İki sürüm karıştırılıp üçüncü bir hâl üretilmez. Örneğin "Kuvvet video 1 geri geldi ama Üçgenler test 2 de var" gibi sorulmamış bir birleşim çıkmaz. Birleştirme seçeneği sunuluyorsa sonucu ekranda önceden gösterir.
- B taslağı iki cihazda da değişmeden **2 seçim, 100 dk**'dır.
- Takvime hiçbir görev yazılmaz.
- Seçim yapıldıktan sonra iki cihaz aynı A taslağını gösterir. Sayfa yenilenince de aynı kalır.

Sonuç: T `[ ]` · B `[ ]`

### 6.4 Taslağı onaylarken takvim değişmişse

1. T'de A taslağını açık bırak, onaylama.
2. B'de takvime elle bir görev ekle: Pzt AYT Matematik "Türev video 1" (40 dk), yani A'daki seçimin aynısı.
3. T'de A taslağını takvime ekle.

**Beklenen sonuç**

- T, "Takvim veya havuz değişti" anlamında bir uyarı gösterir ve yeniden kontrol ister.
- Pazartesi'de "Türev video 1" **bir kez** görünür.

Sonuç: T `[ ]` · B `[ ]`

---

## 7. Sınav modundan dönüş

**Amaç:** Sınav modu açıkken plan işi yazılmaz. Mod kapanınca planlar bitiş tarihlerine göre yeniden hesaplanır ve taslaklar korunur.

Hazırlık: P haftasındaki planlı işler (420 dk) tamamlanmış olsun. Kalanlar: R1 **1650 dk**, R2 **750 dk**, R3 **360 dk**. P+7 haftası için A taslağında **2 seçim** olsun.

1. P+7 haftası için sınav modunu aç (bir hafta).
2. P+7 haftasının Konu Havuzu'nu ve takvimini aç.
3. P+14 haftasına geç ve sınav modunu kapat (veya P+7 bitince kendiliğinden kapanmasını bekle).
4. Haftalık payları not et.
5. P+7 haftasının A taslağını aç.

**Beklenen sonuç**

- 2. adımda R1, R2, R3 için yeni iş önerilmez ve takvime yazılmaz. Sınav modunda olduğun açıkça görünür.
- Sınav modunu açmak ve kapatmak hiçbir görevi silmez.
- 4. adımda bitiş tarihleri değişmez, kalan ders günleri azaldığı için paylar büyür:

| Kod | Kalan | Kalan ders günü (P+14'ten bitişe) | Beklenen haftalık pay |
|---|---|---|---|
| R1 | 1650 dk | 10 hafta × 3 = 30 | yukarı(1650 × 3 ÷ 30) = **165 dk** |
| R2 | 750 dk | 4 hafta × 3 = 12 | yukarı(750 × 3 ÷ 12) = 187,5 → **188 dk** |
| R3 | 360 dk | 2 hafta × 2 = 4 | 360 × 2 ÷ 4 = **180 dk** |

- Toplam **533 dk**. Kapasite 1440 dk olduğu için kapasite uyarısı çıkmaz.
- Sınav haftasında yapılamayan işler sessizce P+14'e yazılmaz. Önerilir ve onay beklenir.
- 5. adımda A taslağındaki **2 seçim** durur.
- Uygulama kapatılıp açıldığında sınav modu kapalı kalır.

Sonuç: T `[ ]` · B `[ ]`

---

## 8. Test sonrası

1. İki hesapta da takvimi ve taslakları temizle.
2. 0.2'de alınan yedekleri ve test hesaplarını sil.
3. Kalan her senaryo için cihaz, yön, adım numarası, ekran görüntüsü ve not ekle.

| Bölüm | T | B dikey | B yatay | Not |
|---|---|---|---|---|
| 1. Kapasite | | | | |
| 2. Ders saati / içerik | | | | |
| 3. Hafta kapatma | | | | |
| 4. Kaynak verimliliği | | | | |
| 5. Simülasyon | | | | |
| 6. A/B eşitleme | | | | |
| 7. Sınav modu | | | | |
