# Konu Havuzu ve takvim modları · Telefon ve tablet regresyon testleri

Bu belge Konu Havuzu, takvimdeki iki mod (Uygulama / Planlama) ve haftalık ders hedefleri için **elle** yapılacak regresyon testlerini anlatır.

> **Durum:** Bu belge yazılırken **hiçbir senaryo çalıştırılmadı.** Bütün sonuç kutuları boş bırakıldı. Testi yapan kişi sonucu kendisi işaretlemelidir. Çalıştırılmayan bir adımı `[x] geçti` olarak işaretleme.

- Kapsam: Bugün ve yarın için günlük özet, takvim kısayollarının yalnızca Planlama modunda görünmesi, etkin planların havuzda kendiliğinden görünmesi, tek kaynak ve paralel plandan **Havuza ekle**, haftalık ders hedefi (Hedef / Programda / Yapılan), havuzda seçilen süre, hafta geçişi, mükerrer kayıt ve geri alma.
- Kapsam dışı: Makrono, Makonu'nun kendi ekranları, yapay zekâ ile planlama, PDF kitaplığı.
- Sonuç yazımı: her kutuya `[x] geçti`, `[!] kaldı` veya `[-] yapılmadı` yaz. Kalan adımlar için ekran görüntüsü ve kısa bir not ekle. Bir senaryonun yalnızca bir kısmı yapıldıysa `[-]` yaz ve hangi adımda kaldığını not et.

## 0. Hazırlık

### 0.1 Cihazlar

| Kod | Cihaz | Tarayıcı | Yön |
|---|---|---|---|
| T | Android telefon (yaklaşık 360–412 px genişlik) | Chrome, uygulama olarak yüklü | Dikey |
| B | Android tablet (yaklaşık 800 px ve üstü) | Chrome, uygulama olarak yüklü | Dikey ve yatay |

Her senaryo iki cihazda da yapılır. Telefonda sorun yoksa tabletin yalnızca yatay hâli denenebilir. Bu durumda notlara yaz.

### 0.2 Test hesabı ve ayarlar

- Gerçek hesabını kullanma. Yalnızca test için açılmış bir hesap kullan, örneğin `test.ogrenci@example.com`. Kişisel veri girme.
- Test öncesi **Ayarlar → Hesap ve yedek** içinden yedek al. Test bitince yedeği ve test hesabını sil.
- **Ayarlar → Yeni görünüm** içinde yeni görünüm, Konu Havuzu, Program kur ve Makonu bağlantısı açık olmalı.
- Sabit ayarlar:

| Ayar | Değer |
|---|---|
| Günlük hedef | 4 sa (240 dk) |
| Telafi günü | Pazar |
| Okuma / izleme hızı | Varsayılan (değiştirme) |

### 0.3 Tarih gösterimi

Senaryolar takvimden bağımsız yazıldı. Testin yapıldığı haftanın Pazartesisi **P** ile gösterilir: P = Pazartesi, P+1 = Salı, …, P+6 = Pazar. **B0** testin yapıldığı gün, **B1** ertesi gündür. Testi Pazartesi ile Cuma arasında bir günde yap. Cumartesi veya Pazar günü yapılırsa havuz bir sonraki haftayı açabilir. Bu durumu 6.4'te ayrıca sına.

### 0.4 Örnek veriler (DOLU)

Testten önce aynı test hesabına şu veriler elle girilir. Değerler bilerek küçük ve kolay toplanabilir seçildi.

**Haftalık ders hedefi** (Program → Haftalık ders hedefleri → + Ders):

| Ders | Hedef |
|---|---|
| TYT Matematik | 6 sa (360 dk) |
| AYT Fizik | 2 sa (120 dk) |

**Bu haftanın görevleri** (Planlama modunda elle ekle):

| Gün | Görev | Ders | Süre | Durum |
|---|---|---|---|---|
| B0 | Sayı basamakları | TYT Matematik | 90 dk | Tamamlandı, süre 90 dk |
| B0 | Bölünebilme | TYT Matematik | 60 dk | Açık |
| B0 | Vektörler | AYT Fizik | 30 dk | Açık |
| B1 | Rasyonel sayılar | TYT Matematik | 45 dk | Açık |
| B1 | Kuvvet ve hareket | AYT Fizik | 40 dk | Açık |

Bu verilerle beklenen başlangıç değerleri:

| Ders | Hedef | Programda | Yapılan |
|---|---|---|---|
| TYT Matematik | 6 sa | 3 sa 15 dk (90 + 60 + 45) | 1 sa 30 dk |
| AYT Fizik | 2 sa | 1 sa 10 dk (30 + 40) | 0 dk |

- B0 günlük özeti: 3 görevden 1'i tamam, 1 sa 30 dk / 4 sa, %37 veya %38 (yuvarlama).
- B1 günlük özeti: 2 görev, 0 tamam, 0 dk / 4 sa, %0. Planlama modunda plan 1 sa 25 dk.

**Kaynaklar ve planlar:**

| Kod | Ne | Nasıl kurulur |
|---|---|---|
| K1 | TYT Matematik soru bankası, **tek kaynak planı** | Kaynaklar → kaynağı seç → plan kur. En az 3 açık testi olsun. |
| K2 | AYT Fizik video + soru bankası, **paralel plan** | Kaynaklar → AYT Fizik → "Video + soru bankası paralel plan". En az 2 açık görevi olsun. |
| K3 | TYT Geometri soru bankası, **plansız** | Yalnızca Kitaplığım'a ekle, plan kurma. |

Plan kurulduktan sonra K1 ve K2'nin takvime yazdığı görevleri say ve aşağıya not et. Bu sayılar sonraki senaryolarda "başlangıç sayısı" olarak kullanılır.

| | Not |
|---|---|
| K1 takvimdeki açık görev sayısı | ____ |
| K2 takvimdeki açık görev sayısı | ____ |
| Bu hafta takvimdeki toplam görev sayısı | ____ |

**BOŞ** durumu: yeni test hesabı, hiç görev, hedef, kaynak ve plan yok.

### 0.5 Genel başarısızlık koşulları

Bu durumlar hangi senaryoda görülürse görülsün o senaryo **kaldı** sayılır:

- Sayfa beyaz kalır, donar veya bir düğme tepki vermez.
- Yatay kaydırma çubuğu çıkar ya da bir düğme ekranın veya alt menünün arkasında kalır.
- Android klavyesi açılınca odaklanan alan klavyenin altında kalır.
- **Onay vermeden takvime görev yazılır, görev silinir veya taşınır.**
- Sayfa yenilenince veya uygulama kapatılıp açılınca onaylanmış bir değişiklik kaybolur.
- Aynı görev aynı güne iki kez yazılır.

---

## 1. Bugün ve yarın aynı günlük özeti kullanır

**Amaç:** Takvimde B0 ve B1 günlerinin üstünde aynı özet kartı gösterilir. Yalnızca tarih etiketi ve değerler değişir.

1. DOLU verilerle uygulamayı aç. Takvim B0 gününde, Uygulama modunda olsun.
2. Özet kartındaki başlığı, görev sayısını, yüzdeyi, "yapılan / hedef" süresini ve ilerleme çubuğunu not et.
3. Sağa kaydırarak veya ileri okuyla B1 gününe geç.
4. Aynı alanları not et.
5. Geri B0'a dön. Planlama moduna geç (halkaya iki kez dokun) ve 2–4'ü tekrarla.
6. Tableti yatay ve dikey arasında çevir.

**Beklenen sonuç**

- B0 ve B1'de aynı kart düzeni kullanılır: aynı başlık yeri, aynı sayaç, aynı yüzde ve aynı çubuk. Yalnızca gün etiketi (örneğin "Bugün" / "Yarın") ve değerler farklıdır.
- B0 Uygulama: `1/3 görev`, `1 sa 30 dk / 4 sa`, %37 veya %38.
- B1 Uygulama: `0/2 görev`, `0 dk / 4 sa`, %0.
- Planlama modunda iki gün de plan süresini gösterir: B0 `3 sa`, B1 `1 sa 25 dk`.
- Karta (halka dışına) dokunmak iki günde de aynı **Haftalık ders hedefleri** sayfasını açar.
- Yön değişince gün ve mod korunur.

**Başarısızlık koşulu:** B1'de farklı veya eski tip bir özet görünür, kart hiç görünmez, değerler başka günün verisidir ya da B0 ile B1 arasında geçişte kart bir an boş kalıp yanlış değerle dolar.

BOŞ takvimde: iki günde de `0/0 görev` veya "İlk görevini seç" benzeri boş durum aynı düzende görünmeli.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 2. Program kur, Konu Havuzu ve Makonu kısayolları yalnızca Planlama modunda

**Amaç:** Takvimdeki üç kısayol Uygulama modunda gizlidir, Planlama modunda görünür.

1. Takvim B0, **Uygulama** modunda. Özet kartının altına ve sayfanın tamamına bak.
2. **Planlama** moduna geç (halkaya iki kez dokun veya Haftalık ders hedefleri → "Planlama moduna geç").
3. Kısayolları say. Her birine sırayla dokun, açılan ekranı kapat.
4. "Bitti" ile Uygulama moduna dön.
5. B1 gününe geç ve 1–4'ü tekrarla.
6. Planlama modundayken uygulamayı kapatıp aç.

**Beklenen sonuç**

- Uygulama modunda **Program kur**, **Konu Havuzu** ve **Makonu** kısayolları takvimde görünmez. Ekran okuyucu da bu düğmeleri okumaz.
- Planlama modunda üçü de görünür. **Program kur** program kurma sayfasını, **Konu Havuzu** "Konu Havuzu" sayfasını, **Makonu** Makonu'yu açar.
- Makonu kısayolunda bekleyen soru sayısı varsa yanında yazar.
- B0 ve B1 aynı davranır.
- Mod değişimi kısayolları anında gösterir veya gizler; sayfa yenilemek gerekmez.
- Program sekmesindeki ve Koçum sekmesindeki Konu Havuzu / Program kur bağlantıları bu kuraldan etkilenmez, her iki modda da çalışır.

**Başarısızlık koşulu:** Uygulama modunda kısayollardan biri görünür veya dokunulabilir, Planlama modunda biri eksiktir, bir kısayol yanlış ekranı açar ya da mod değiştikten sonra eski moddaki kısayollar ekranda kalır.

Not: Ayarlarda Makonu bağlantısı kapalıysa yalnız Makonu kısayolu her iki modda da görünmemelidir. Bunu bir kez kapatıp dene.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU | Makonu kapalı |
|---|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] | [ ] |

---

## 3. Etkin planlar havuzda kendiliğinden görünür

**Amaç:** Kurulmuş ve bitmemiş planlar, havuzdaki "Plan" düğmesine basmadan havuzda listelenir.

1. DOLU verilerle Konu Havuzu'nu aç. **"Plan" düğmesine basma.**
2. Ders gruplarını aç ve K1 ile K2'yi ara.
3. K1'in açık görevlerini say.
4. Havuzu kapat. K1'in bir görevini Uygulama modunda tamamla.
5. Havuzu yeniden aç ve K1'i say.
6. K2 paralel planını Kaynaklar ekranından kaldır (yalnızca bu adım için; sonra yedeği geri yükle veya planı yeniden kur).
7. Havuzu yeniden aç.

**Beklenen sonuç**

- 1'de K1 "TYT Matematik", K2 "AYT Fizik" grubunda, plan adıyla görünür. Plansız K3 görünmez.
- K1'in havuzdaki satır sayısı 0.4'te not edilen açık görev sayısına eşittir. Her satırda görevin bugünkü takvim tarihi yazar.
- 5'te tamamlanan görev listeden düşer, sayı bir azalır.
- 7'de kaldırılan plan ya listeden kalkar ya da seçilemez durumda "Plan kapatıldı" yazar. Seçilebilir görünmez.
- Havuzu açmak takvimi değiştirmez. Takvimdeki toplam görev sayısı 0.4'teki değerle aynı kalır.

**Başarısızlık koşulu:** Etkin bir plan ancak "Plan" düğmesiyle eklendikten sonra görünür, aynı plan iki kez listelenir, tamamlanan görev listede seçilebilir kalır ya da kaldırılan plan seçilebilir görünür.

| | T · DOLU | B · DOLU |
|---|---|---|
| Sonuç | [ ] | [ ] |

BOŞ takvimde: havuz "Önce ders ve konu ekle ya da mevcut planını seç…" benzeri boş durum metnini gösterir, plan satırı yoktur.

| | T · BOŞ | B · BOŞ |
|---|---|---|
| Sonuç | [ ] | [ ] |

---

## 4. Tek ve paralel kaynaktan "Havuza ekle" takvime yazmaz

**Amaç:** Havuza ekleme yalnızca havuz kaydı oluşturur. Takvime görev, onaydan önce yazılmaz.

### 4.1 Tek kaynak (K3, plansız)

1. Takvimdeki bu haftanın görev sayısını ve her günün toplam dakikasını not et (havuzdaki gün şeridinden veya takvimden).
2. Konu Havuzu → **Kaynak** → Ders: TYT Geometri → K3. İlk iki testi işaretle → **Havuza ekle**.
3. Takvime dön ve bu haftanın görevlerini say. Sonraki haftaya da bak.
4. K3'ü Kaynaklar ekranında aç ve iki testin durumunu kontrol et.

### 4.2 Tek kaynak planı (K1)

1. K1'i Kaynaklar ekranında aç. Plan kartında veya testlerde **Havuza ekle** varsa ona dokun. Yoksa Konu Havuzu → Kaynak → K1'den henüz takvimde olmayan bir test seç.
2. Takvimi kontrol et.

### 4.3 Paralel plan (K2)

1. K2'yi Kaynaklar ekranında aç. Paralel plandan **Havuza ekle** ile işlem yap.
2. Takvimi kontrol et.

**Beklenen sonuç**

- Ekleme sonrası "… kayıt havuza eklendi. Takvimin değişmedi." benzeri bir bildirim çıkar.
- Takvimdeki görev sayısı ve her günün dakikası 1. adımdaki değerle **birebir aynıdır**. Hiçbir haftada yeni görev yoktur.
- Haftalık ders hedeflerinde "Programda" değerleri değişmez (TYT Matematik 3 sa 15 dk, AYT Fizik 1 sa 10 dk).
- K3 testleri kaynak ekranında "Planlı" görünmez. Havuzda "Havuzda" olarak işaretlenir ve tekrar seçilemez.
- K1 ve K2'nin zaten takvimde olan görevleri kopyalanmaz. Havuz satırında "Takvimde · <tarih>" yazar.
- Havuzdaki gün şeridi değerleri, seçim yapılmadıkça değişmez.

**Başarısızlık koşulu:** "Havuza ekle" sonrası takvimde yeni görev çıkar, bir görevin tarihi değişir, "Programda" süresi artar, paralel planın sırası bozulur ya da K1/K2 görevlerinin kopyası oluşur.

| | T · DOLU | B · DOLU |
|---|---|---|
| 4.1 Tek kaynak | [ ] | [ ] |
| 4.2 Tek kaynak planı | [ ] | [ ] |
| 4.3 Paralel plan | [ ] | [ ] |

---

## 5. Haftalık ders hedefi, planlanan, yapılan ve seçilen süre

**Amaç:** Havuzda seçilen süre doğru toplanır. Onaydan önce hedef sayfası değişmez, onaydan sonra "Programda" artar, "Yapılan" yalnızca tamamlanan işle artar.

Örnek havuz kayıtları: Konu Havuzu → **+ Konu** → Ders: TYT Matematik → Konular (her satıra bir tane): `Üçgende açı`, `Açıortay`, `Kenarortay` → Konu başına dakika: `45` → **Havuza ekle**.

1. Havuzda TYT Matematik grubunu aç. Üç konuyu işaretle.
2. Alt çubuktaki toplamı oku.
3. Her konuya gün seç: Üçgende açı → B1, Açıortay → B1, Kenarortay → P+4 (Cuma; B0 Cuma ise P+3).
4. Gün şeridinde B1 değerini oku.
5. **Önizle**'ye dokun ve günlük toplamları oku.
6. Onaylamadan havuzu kapat. Haftalık ders hedeflerini aç.
7. Havuzu yeniden aç, aynı seçimleri yap ve **Onayla** → onay penceresinde kabul et.
8. Haftalık ders hedeflerini aç.
9. B1'e geç, Uygulama modunda "Üçgende açı"yı 45 dk olarak tamamla. Hedefleri yeniden aç.
10. Gün sınırını dene: Havuzda yeni bir konu ekle (`Benzerlik`, 120 dk) ve B1'e koymaya çalış.

**Beklenen sonuç**

| Adım | Beklenen |
|---|---|
| 2 | `3 görev · 2 sa 15 dk` (3 × 45 dk). Gün seçilmeden "3 konuya gün seç veya dağıt" yazar, **Onayla** pasiftir. |
| 4 | B1 = 85 + 90 = **175** dk. |
| 5 | B1 satırı `2 sa 55 dk`, Cuma satırı mevcut süre + 45 dk. Önizleme takvime yazmaz. |
| 6 | TYT Matematik: Hedef 6 sa, Programda **3 sa 15 dk**, Yapılan 1 sa 30 dk. Değişmemiş olmalı. |
| 7 | Onay metni "3 görev eklenecek, 0 görev taşınacak". "3 görev yerleştirildi" bildirimi ve **Geri al** çıkar. |
| 8 | TYT Matematik: Programda **5 sa 30 dk** (195 + 135), "Programda 30 dk eksik", Yapılan 1 sa 30 dk, "Hedefe 4 sa 30 dk kaldı". AYT Fizik değişmez. |
| 9 | TYT Matematik Yapılan **2 sa 15 dk**, "Hedefe 3 sa 45 dk kaldı". Programda 5 sa 30 dk kalır. |
| 10 | B1 = 175 + 120 = 295 > 240. Gün şeridinde B1 uyarı renginde görünür, "Günlük hedef aşılıyor. Başka bir gün seç." yazar, **Onayla** pasif kalır. |

**Başarısızlık koşulu:** Seçilen süre yanlış toplanır, onaysız seçim "Programda" değerini değiştirir, tamamlanmamış görev "Yapılan"a eklenir, hedef aşılmasına rağmen onay verilebilir ya da hedef sayfası başka haftanın değerlerini gösterir.

BOŞ takvimde: hedef yokken hedef sayfası "Bu hafta için ders hedefi yok" der. Havuzdan 1 konu (45 dk) yerleştirince "Bu haftanın programı" altında yalnızca "Programda 45 dk" görünür.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 6. Hafta geçişi

**Amaç:** Havuzda haftalar arasında gezinmek seçimleri ve takvimi bozmaz. Geçmiş haftaya yazılmaz.

1. Konu Havuzu'nu aç. Başlıktaki tarih aralığını oku.
2. **‹** düğmesine dokun.
3. Bir konuyu işaretle ve bir gün seç. **›** düğmesine dokun.
4. Açılan onay penceresinde önce **İptal**, sonra tekrar **›** ve **Tamam** seç.
5. Sonraki haftada bir konuyu işaretle, Pazartesi'ye koy, **Onayla**.
6. Takvimde sonraki haftanın Pazartesisi'ne git. Haftalık ders hedeflerini o gün için aç.
7. Bu haftaya dön ve hedefleri tekrar aç.

**Beklenen sonuç**

- 1'de aralık P – P+6'dır.
- 2'de "Geçmiş haftaya görev eklenemez" bildirimi çıkar, hafta değişmez.
- 4'te İptal seçimi korur ve hafta değişmez. Tamam seçimi temizler ve P+7 – P+13 haftasını gösterir. Gün şeridi o haftanın mevcut yükünü gösterir.
- 5–6'da görev yalnızca P+7'ye yazılır. Sonraki haftanın hedef sayfasında TYT Matematik hedefi yine **6 sa** (hedef haftadan haftaya tekrar eder), Programda yalnızca yeni görevin süresi, Yapılan **0 dk**.
- 7'de bu haftanın değerleri 5. senaryodaki son durumla aynıdır. Yeni görev bu haftaya eklenmez.

**Başarısızlık koşulu:** Geçmiş haftaya geçilebilir veya yazılabilir, onaysız hafta değişiminde seçim sessizce silinir, görev yanlış haftaya yazılır ya da bir haftanın "Programda" / "Yapılan" değerleri diğer haftaya taşınır.

### 6.4 Hafta sonu ve gerçek hafta dönümü (isteğe bağlı)

Bu adım cihaz saatini değiştirmeyi gerektirir. Yalnızca test cihazında, eşitleme kapalıyken yap. Bitince otomatik saati geri aç.

1. Cihaz tarihini bu haftanın Pazar gününe al. Konu Havuzu'nu aç.
2. Cihaz tarihini sonraki Pazartesi'ye al. Uygulamayı kapatıp aç.

**Beklenen sonuç:** 1'de telafi günü Pazar olduğu için havuz bir sonraki haftayı açar. 2'de takvim yeni haftayı gösterir, havuz P+7 haftasıyla açılır, geçen haftanın tamamlanmamış görevleri sessizce silinmez veya kopyalanmaz.

**Başarısızlık koşulu:** Pazar günü havuz biten haftayı açar ve sadece Pazar gününe izin verir, hafta dönümünde görevler kaybolur veya ikilenir.

| | T · DOLU | B · DOLU |
|---|---|---|
| 6.1–6.3 | [ ] | [ ] |
| 6.4 (isteğe bağlı) | [ ] | [ ] |

---

## 7. Mükerrer kayıt

**Amaç:** Aynı konu, kaynak veya plan havuza ve takvime ikinci kez girmez.

1. **+ Konu** → TYT Matematik → `Üçgende açı` (zaten havuzda) → 45 dk → **Havuza ekle**.
2. Aynı pencerede `Üçgende açı` satırını iki kez yaz (iki satır aynı) ve altına yeni bir satır `Pisagor` ekle → **Havuza ekle**.
3. **Kaynak** → K3 → 4. senaryoda havuza eklenen testlere bak.
4. **Plan** → K1 ve K2'ye bak.
5. Takvime yerleştirilmiş, tekrarlanmayan bir konunun (`Üçgende açı`) gün düğmelerine bak.
6. "Aynı konuyu birkaç güne koyabilirim" işaretli yeni bir konu ekle (`Deneme analizi`, 30 dk). Bunu B1'e koy ve aynı satırda B1'e ikinci kez dokun.
7. Bir konuyu seçip güne koy. **Onayla**'ya hızlıca iki kez dokun.
8. Havuz açıkken ikinci bir sekmede veya cihazda takvime bir görev ekle. İlk ekranda **Onayla**'ya dokun.

**Beklenen sonuç**

- 1'de "Yeni bir kayıt seç" bildirimi çıkar, havuz kayıt sayısı değişmez.
- 2'de yalnızca `Pisagor` eklenir ("1 kayıt havuza eklendi").
- 3'te havuzdaki testler "Havuzda", takvimdekiler "Takvimde", bitenler "Bitti" yazar ve işaretlenemez.
- 4'te K1 ve K2 "Havuzda" yazar ve işaretlenemez (3. senaryoda kendiliğinden göründükleri için).
- 5'te `Üçgende açı` satırında "Takvimde · <gün>" yazar, seçilemez.
- 6'da ikinci dokunuş B1 seçimini kaldırır. Aynı güne iki kopya seçilemez. Takvimde zaten B1'de olan tekrarlanabilir konunun B1 düğmesi hiç görünmez.
- 7'de tek bir onay penceresi açılır ve görev bir kez yazılır.
- 8'de "Takvim veya havuz değişti. Seçimini yenile." yazar, hiçbir şey yazılmaz.

**Başarısızlık koşulu:** Aynı başlık aynı derse ikinci kez eklenir, aynı test veya plan iki kez havuza girer, aynı görev aynı güne iki kez yazılır ya da eski bir ekrandan yapılan onay yeni değişikliğin üstüne yazar.

| | T · DOLU | B · DOLU |
|---|---|---|
| Sonuç | [ ] | [ ] |

---

## 8. Geri alma

**Amaç:** Son yerleştirme güvenle geri alınır. Sonradan değişen görevlere dokunulmaz.

Hazırlık: B0'dan sonraki, B1 dışındaki bir günü **G** olarak seç (örneğin B0 Pazartesi ise P+3). Havuzda üç kayıt seç ve yerleştir:

| Kayıt | Hedef gün | Not |
|---|---|---|
| `Pisagor` (45 dk) | G | Yeni görev |
| K3'ten bir test | G | Yeni görev |
| K1'in açık bir görevi | G'den farklı bir gün | **Taşıma**. Eski tarihini not et: ____ |

1. **Onayla** → onay metninde "2 görev eklenecek, 1 görev taşınacak" yazdığını kontrol et → kabul et.
2. Çıkan bildirimdeki **Geri al**'a dokun ve onayla.
3. Takvimi ve hedef sayfasını kontrol et.
4. Aynı yerleştirmeyi tekrar yap. Bildirimi kapat. Uygulamayı kapatıp aç.
5. Konu Havuzu'nu aç, **Son yerleştirmeyi geri al** düğmesini ara.
6. Geri almadan önce G günündeki `Pisagor` görevini aç ve süresini 50 dk yap.
7. **Son yerleştirmeyi geri al** → onay penceresini oku → kabul et.
8. Havuzu kapatıp aç.

**Beklenen sonuç**

- 2–3'te iki yeni görev silinir, K1 görevi not edilen eski tarihine döner. Takvim ve "Programda" değerleri yerleştirmeden önceki hâline döner. "Yerleştirme geri alındı" yazar.
- 5'te düğme uygulama kapatılıp açıldıktan sonra da görünür.
- 7'de onay metni yalnızca değişmemiş görevleri sayar: "2 yerleştirme geri alınsın mı? Sonradan değişen veya silinen görevlere dokunulmaz." K3 testi silinir, K1 görevi eski tarihine döner, süresi 50 dk yapılan `Pisagor` yerinde kalır.
- 8'de **Son yerleştirmeyi geri al** düğmesi görünmez.
- Geri alma havuz kayıtlarını silmez. Kayıtlar havuzda yeniden seçilebilir olur.

**Başarısızlık koşulu:** Geri alma sonradan düzenlenen görevi siler veya eski hâline döndürür, taşınan görev eski gününe dönmez, iki kez geri alınabilir, yenileme sonrası geri alma kaybolur ya da başka bir yerleştirmeye ait görevleri etkiler.

Ek kontrol: K1 planı Kaynaklar ekranından kaldırıldıktan sonra geri alma denenirse K1 görevi geri getirilmez, "Değişmemiş görev yok" veya daha küçük bir sayı gösterilir.

| | T · DOLU | B · DOLU |
|---|---|---|
| 8 ana akış | [ ] | [ ] |
| Ek kontrol | [ ] | [ ] |

---

## 9. Sonuç özeti

Bu tablo test yapıldıkça doldurulur. Belge yazıldığında hiçbir satır çalıştırılmadı.

| Senaryo | T | B | Not |
|---|---|---|---|
| 1. Günlük özet (bugün / yarın) | yapılmadı | yapılmadı | |
| 2. Kısayollar yalnızca Planlama modunda | yapılmadı | yapılmadı | |
| 3. Etkin planlar havuzda | yapılmadı | yapılmadı | |
| 4. Havuza ekle takvime yazmaz | yapılmadı | yapılmadı | |
| 5. Hedef, planlanan, yapılan, seçilen süre | yapılmadı | yapılmadı | |
| 6. Hafta geçişi | yapılmadı | yapılmadı | |
| 7. Mükerrer kayıt | yapılmadı | yapılmadı | |
| 8. Geri alma | yapılmadı | yapılmadı | |

Test eden: ________ · Tarih: ________ · Uygulama sürümü (sw.js önbellek adı): ________
