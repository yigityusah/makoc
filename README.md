# Makoç

YKS çalışma takvimi: görevler, soru bankası/video verileri, ilerleme, tekrar bildirimleri ve deneme analizi.
Telefona uygulama gibi kurulur (Chrome → "Uygulamayı yükle"), internetsiz de açılır.

- Yayındaki uygulama: kök dizindeki `index.html` (GitHub Pages).
- Kaynak: `kaynak/` klasörü. `cal.html` ana arayüz ve takvim mantığı, `coach.js` ve `coach.css` planlama ve analiz özellikleri, `sources_all.json` kitap/video verisi, `shim.js` Firebase + yapay zekâ bağlantısı.
- Yeniden derlemek için: `cd kaynak && python3 build.py fbconfig.json`, sonra `kaynak/dist/` içeriğini köke kopyala.
- Firestore kuralları: `kaynak/firestore.rules`.

## Kenan Kara 2027 canlı kataloğu

`.github/workflows/sync-kenan-2027.yml`, kanalın açık YouTube beslemesini yaklaşık 6 saatte bir kontrol eder. Yalnızca 2027 TYT–AYT geometri başlığını taşıyan dersleri alır; kanal, konu ve süre doğrulandıktan sonra `geo-v` sonuna ekler. Tanınmayan veya süresi doğrulanmayan videolar bekler. Ağ hatasında mevcut liste korunur.

Yerelde çalıştırmak için `python3 kaynak/sync_kenan_kara.py`. Kayıtlı ilerlemeyi korumak için `geo-v` listesini yeniden sıralamayın veya mevcut kimlikleri değiştirmeyin. Normal Makoç sitesi, sonradan eşitlenen dersleri `live-kenan-2027.json` üzerinden okur; bu nedenle otomatik katalog güncellemeleri ayrı bir Pages derlemesine ihtiyaç duymaz.

Paralel Plan, 2027 kampının henüz hiç başlamadığı Katı Cisimler için Kenan Kara'nın 2026 listesindeki 43–50. gün derslerini görünmeyen bir tamamlayıcı kaynak olarak kullanır. 2027 kampı aynı konuya başladığında yeni planlar yalnızca 2027 derslerini önerir; önceden kaydedilen eski derslerin kimlikleri geçerli kalır.

## Planlama ve analiz

- Takvimde bugünkü açık işler için kalan süreyi girip taşıma önerilerini inceleyebilirsin. Haftalık rapor ilk plan tarihini ve sonradan yapılan ertelemeleri kullanır. Eski kayıtlara bitiş tarihi tahmin edilmez.
- İlerleme ekranında ders açarak konu puanlarını ve kaynak karşılaştırmasını görebilirsin. AYT Matematik ve Geometri için bir konu seçildiğinde sıradaki çalışma da önerilir.
- Denemelerde yanlış ve boş nedenlerini her deneme için ayrı kaydet. Net kaybı, işaretlenen soruların tamamını doğru çözseydin kazanabileceğin teorik farktır. Hedefler genel ve branş serileri için ayrı tutulur.
- Makonu bağlantısı, seçilen konu adıyla arama veya soru ekleme sayfasını açar. Fotoğraf ve yanlış kayıtları Makoç'a kopyalanmaz.

Testler için depo kökünde `node --test kaynak/tests/*.test.cjs` ve `python3 -m unittest discover -s kaynak/tests` çalıştırılır.

## Program kur

Takvimde bugün açıkken görev listesinin üstündeki **Program kur** düğmesi `kaynak/bugun.js` ile çalışır. Bu haftadan ve gelecek haftadan istenen günler tek tek seçilir. Bugün, Bu hafta ve Gelecek hafta hazır seçimlerdir ve telafi gününü atlar.

- Günlük süre hepsi için birden veya gün gün ayarlanır, haftanın aynı günü için hatırlanır. Seçilmeyen günlerdeki görevlere dokunulmaz.
- **Makoç önersin:** Sabit, rutin, yarım ve canlı plan görevleri yerinde kalır. Önce tekrarı gelenler, son 14 günden kalanlar ve o günün görevleri girer. Yer kalırsa haftalık ders hedefinin en gerisindeki derslerin sıradaki video ve testleri eklenir. Hedef seçilen günlere yayılır. Haftalık hedef yoksa son haftaların ders dağılımı kullanılır. Telafi gününe yeni iş ancak izin verilirse konur.
- **Yapay zekâ önersin:** Seçilen günlerin haftası gün gün (biten, yapılmayan, planlı), son 10 genel ve branş denemesi, ortalama çalışma süresi, hedefler, kaynaklar, ilerleme ve seçilebilecek işlerin kodları tek metin olarak kopyalanır. Cevaptaki `{"makoc":"program","gunler":{"YYYY-MM-DD":["kod"]}}` kutusu okunup önizlenir. API kullanılmaz. Pano izni verilmişse cevap uygulamaya dönünce kendiliğinden açılır.
- Yeni işler iki yolda da yalnızca **Kitaplığım** listesinden seçilir. Cevapta kitaplıkta olmayan bir kaynağın kodu varsa alınmaz. Takvimde zaten duran görevler etkilenmez.
- İki yol da onaydan önce takvime yazmaz. Seçilen günlere sığmayan görevler, programdan sonraki günlük hedefi aşmayan ilk uygun güne taşınır. Geçmişten kalanlar yerinde bekler.
- **Geri al** aynı cihazda, programın son günü geçene kadar çalışır. Son 5 kurulum `localStorage` içinde tutulur. Kurulumdan sonra çalışılan veya değiştirilen görevler yerinde kalır.

## Kitaplığım

**İlerleme → Kitaplığım** (`kaynak/kitaplik.js`) seçilen soru bankası, video listesi ve deneme kitaplarını derslere göre gösterir. Program kur içindeki **Kitaplığım** satırı da aynı ekranı açar. Seçim `S.kit` içinde tutulur ve eşitlenir: `1` eklendi, `0` çıkarıldı. Görevde kullanılan ve kullanıcının eklediği kaynaklar, çıkarılmadıkça kendiliğinden listededir. Kaynağı çıkarmak görevleri ve ilerlemeyi silmez. Hafta bölümündeki “Bitiş tahminine dahil et” seçimi yalnızca tahmini etkiler.

## YKS araçları

`kaynak/yks.js` ve `kaynak/yks.css` derlemede uygulamaya gömülür. Çıkmış soruların yaklaşık konu dağılımı `kaynak/agirlik/build_kw.py` içindeki 2018–2026 tablosundan üretilen `past.json` dosyasındadır. ÖSYM kitapçıklarının metni ve cevapları bu dosyada yer almaz.

- **Denemeler → YKS · Deneme araçları** menüsünde net potansiyeli, çözme sırası, yorgunluk, iki günlük prova ve soru etiketleri bulunur. Net potansiyeli deneme tarihine kadar tamamladığın konuları dikkate alır. Karne toplamları yeterli değilse soru dağılımını elle girebilirsin. Yorgunluk için soruları çözdüğün sıraya göre üç bölümün sonuçlarını gir.
- **İlerleme → Konular → YKS · Çalışma araçları** menüsünden kalıcılık, kaynak verimi, senaryo, çıkmış sorular, ilk hamle ve soru arşivi açılır. Simülasyonun sonuçları yaklaşık değerlerdir ve takvime yazılmaz.
- Kalıcılık sınavları varsayılan olarak konu bitişinden 14, 30 ve 60 gün sonradır. Soruları kitaptan çöz. Cevap anahtarı olan sorular otomatik kontrol edilir. Diğerleri için sonucu sen işaretlersin. Çan simgesi bekleyen sınavları ve tamamlanan konulara ait 0 bilgi sorularını da gösterir.
- 0 bilgi sayılarını belirli bir soruyla eşleştirmek için **Denemeler → Net kaybı → 0 bilgi · Soru eşleştir** düğmesini kullan.
- İlk hamle antrenmanı aynı tarayıcı profilinde, aynı site kökeninde Makonu’nun sakladığı geometri görsellerini seçtiğinde salt okunur açar. Makonu'nun bulutuna bağlanmaz. Örnek çizimler ve cihazdan seçtiğin fotoğraflar da kullanılabilir. Antrenman sayacı bu cihazda tutulur.

## v59 • Makonu ve görünüm

- Sağdaki Makonu sekmesi aynı kökendeki `../makonu/` uygulamasını ilk kullanımda açar. Kütüphane, soru ekleme, PDF, tekrar ve Makonu ayarları buradan kullanılabilir. İki sayfanın aynı tarayıcı profilinde ve aynı site kökeninde çalışması gerekir.
- Soru ayrıntısında veya çoklu seçimde **Makoç’ta planla** düğmesine bas. **Makonu → Planla** da konu, ders ve kaynak aramasını açar. Başlangıç gününü, soru başına dakikayı ve günlük soru sayısını seç. Bir seferde 100 soruya kadar planlayabilirsin. Zil menüsü bekleyen ve planlanmış soruları gösterir.
- Makoç görevinde **Tekrara başla** ile Makonu’nun çalışma akışı açılır. Sonucu Makonu işler. Çalışma süresini **Makoç’ta görevi tamamla** ile kaydet. Görevi silmek veya eklemeyi geri almak orijinal soruyu silmez.
- `makonu.js` IndexedDB’den yerel arşivin soru bilgilerini ve görünür satırların önizlemelerini okur. Firestore’a eşitlenen görev, soru kimliği, tekrar tarihi, ders, konu, kaynak ve süre gibi kısa bilgiler içerir. Soru görseli ve çözüm Makonu’da kalır. Makonu’nun mevcut Supabase eşitlemesi kendi ayarlarına bağlıdır.
- **Ayarlar → Hesap ve yedek** içindeki sayaç (`meter.js`) bu tarayıcıdaki başarılı Firestore işlemlerini tahmin eder. Bu değerler proje genelini veya faturalandırma durumunu göstermez. [Ücretsiz sınırlar](https://firebase.google.com/docs/firestore/quotas) Pasifik saatine göre hesaplanır. Sayaç için sunucu sorgusu gerekmez.
- **Ayarlar → Görünüm** içinde Okyanus ve Gün Batımı temaları, Makonu sekmesini gizleme ve **Klasik düzene dön** seçenekleri yer alır. Klasik düzen günlük paneli, hafta grafiklerini ve dört sekmeyi geri getirir. Düzen tercihi cihaza özeldir. Yeni tema seçimi eski temalar gibi eşitlenir.
- Bu güncellemenin öncesi Makoç için `9fc5d1d`, Makonu için `1cfa5cd` sürümüdür. Kod değişiklikleri iki depoda ayrı tutulur. Geri alma için önce Makoç, ardından Makonu güncellemesi `git revert` ile geri çevrilebilir. Kullanıcı verileri için önce iki uygulamanın ayrı yedeklerini al.

## Ferrum AYT Kimya canlı kataloğu

`.github/workflows/sync-ferrum-ayt.yml`, Ferrum'un “46 Günde AYT Kimya Kampı” oynatma listesini ve kanalın son yüklemelerini yaklaşık 6 saatte bir kontrol eder. Yeni ders, adaşının ya da kamp gününün konusuyla `live-ferrum-ayt.json` sonuna eklenir. Bir ders yeniden çekilip eski videosu listeden kalkarsa aynı kayıt yeni videoya bağlanır, ilerleme değişmez. Listenin tamamı okunamazsa hiçbir video değiştirilmez. Tanıtım videoları eklenmez. Uzun süre yeni ders gelmezse GitHub zamanlamayı durdurmasın diye dosyanın tarihi ayda bir yenilenir.

## Haftalık planda sıra ve denge

- Atlanan bir video veya test kaynağı kilitlemez. Öne konamıyorsa ilk uygun güne gelir, sonrakiler onun ardından sıralanır.
- Geçmişte bitmeden kalan test yeni haftanın onayını engellemez.
- Hafta bütün paylara yetmezse Konu Havuzu her dersi aynı oranda doldurur.
- Onayda aynı günün aynı kaynak ve konudaki ardışık işleri en fazla 90 dakikalık tek görevde birleşir.
- Günlük yedek sıkıştırılarak saklanır ve kullanıcının eklediği kaynakları da içerir. Alınamazsa uygulama haber verir. Eski yedekler okunmaya devam eder.

## Soner Akıncı 2027 AYT Matematik canlı kataloğu

`.github/workflows/sync-soner-2027.yml`, yayınevinin Soner Akıncı 2027 oynatma listesi ve resmî kanalın son yüklemelerini yaklaşık 6 saatte bir kontrol eder. Dersin serisi, günü, konusu ve süresi doğrulanınca `live-soner-2027.json` sonuna eklenir. Var olan kimlikler, ilerleme ve takvim görevleri değişmez. Video listesi ve bitiş tahminleri yalnızca yayımlanan dersleri kapsar; PDF, soru metinleri ve kişisel dosya bağlantıları depoya eklenmez.

## v84 • Son rötuşlar

- Konu, bir video listesi ile bir soru bankası bitince tamamlanır. Aynı dersin ikinci video listesi konuyu açık tutmaz.
- Konu Havuzu önceki haftalardan kalan işleri ayrı bir kutuda gösterir. Taslağa alınanlar **Haftayı öner** ile haftanın ilk uygun günlerine konur, sığmayan eski gününde kalır. Gelecek hafta yalnız pazar değil, haftanın her günü kurulabilir.
- Günü geçen ve yapılmayan tekrar zil menüsünde yeniden hatırlatılır. **Bugüne al** aynı görevi bugüne taşır, ikincisini açmaz.
- Planlama modundaki **Günleri kaydır**, seçili günden itibaren bitmemiş görevleri birer gün ileri alır. Telafi günü atlanır, rutinler yerinde kalır.
- Boş geçen telafi günü çalışma serisini bozmaz.
- Video ve soru toplamları yalnızca **Kitaplığım** listesindeki kaynakları sayar. Liste boşsa bütün kaynaklar sayılır.
- Silinen görevlerin izi `S.gone` içinde (en çok 400 kayıt) ayarlarla eşitlenir. Öbür cihaz uygulamaya dönünce o görevi kaldırır. Silindikten sonra yeniden kaydedilen görev kalır.

## v86 • Program Makrono'da

Takvimdeki görevler Android'deki odak uygulaması Makrono'da (2.2 ve sonrası) gün gün görünür. Bağlantı `kaynak/makrono.js` içindedir.

- **Gönderme:** Makrono'daki **Yenile** Makoç'u `#program` adresiyle açar, **Makrono'ya gönder** programı geri taşır. Aynı düğme **Ayarlar → Makrono** içinde de durur. Önceki 7 gün ile bugünden başlayan 28 gün gider. Program yalnızca telefondaki iki uygulama arasında, `makrono://program` bağlantısının içinde taşınır, bir sunucuya yazılmaz.
- **Odaklanma:** Görevdeki **Makrono'da odaklan** aynı bağlantıyla görevi Makrono'da seçili açar. Programı okuyamayan eski sürümlerde yalnızca uygulamayı açar.
- **Geri dönüş:** `#gorev=kimlik` görevi kendi gününde açar. `&bitti=dakika` eklenirse bitirme sayfası açılır ve Makrono'da ölçülen süreden henüz yazılmamış kısım önerilir. `#makrono=dakika&ref=…&gorev=kimlik` süreyi o göreve hazırlar. Hiçbiri onaysız takvime yazmaz.
- Bağlantının biçimi `makrono.js` içinde anlatılır. Makrono'da karşılığı `Program.kt` dosyasıdır. Alanlar değişirse ikisi birlikte güncellenir, yeni alan yalnızca sona eklenir.

## v87 • Sürükleyerek taşıma

- Planlama modunda sürüklenen kart parmağı izler. Bir günün üstüne gelince küçülüp parmağın altına iner, hedef gün açıkta kalır.
- Parmak gün şeridinin üstündeyken sayfa kaymaz.
- Dokunuşu sistem keserse görev yerinde kalır.

Tarayıcı denemeleri `kaynak/dist` içindeki derlemeyi açar, Playwright ve Google Chrome gerektirir. Önce derle, sonra `node tests/week-desk.cjs`, `node tests/plan-insights.cjs`, `node tests/makrono.cjs` ve `node tests/surukle.cjs` çalıştır.

## v88 • Sade menüler

- **Bugün** ekranında **Düzenle** ile görevleri yönet, **Bitti** ile süre girişine dön. Boş günlerde doğrudan görev ekleyebilir veya o güne program kurabilirsin. Halkanın çift dokunma kısayolu da çalışır.
- **Plan** sekmesinde açık haftaya program kurabilir, **Konu Havuzu**’na geçebilir veya üç noktadan diğer plan araçlarını açabilirsin. Telafi günü hazır hafta seçimine kendiliğinden eklenmez.
- **Kaynaklar** kitaplığını açar. Katalog, ilerleme ve PDF kitaplığı da bu ekrandadır.
- **Deneme** sekmesinde karne yükleme ve elle sonuç girişi üstte yer alır. **Koçum** içinde Makonu, yanlış denemesi, tekrarlar ve gelişim araçları bulunur.
- Üstteki büyüteçle menülerde ara. Örneğin “geometri” ile İlk hamle çalışmasını, “yedek” ile hesap ayarlarını açabilirsin.
- **Ayarlar → Menü ve özellikler** bölümünden sade menüyü kapatabilir veya araçları ayrı ayrı seçebilirsin. Seçimler bu cihazda saklanır.

Derlemeyi köke kopyaladıktan sonra `node tests/menu.cjs` ile menüleri, `node tests/tabbar.cjs` ile alt çubuğu doğrula.
