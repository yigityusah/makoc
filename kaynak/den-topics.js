/* Deneme alt başlıkları ayrı tutulur. MUF sırası geçmiş YKS ağırlıkları için sabittir.
   Her satırda üst konu, ardından alt konular ve = ile ayrılmış karne adları var. */
const DenTopics=(()=>{
  const lessons={
'AYT Matematik':[
'İlk 10 Soru=ilk on soru=ilk 10|Temel Kavramlar|Sayı Kümeleri=gerçek sayılar=doğal sayılar=tam sayılar|Tek ve Çift Sayılar|Ardışık Sayılar|Asal Sayılar|Sayı Basamakları|Bölme ve Bölünebilme=bölünebilme|EBOB ve EKOK=ebob=ekok|Rasyonel Sayılar|Basit Eşitsizlikler|Mutlak Değer|Üslü Sayılar=üslü ifadeler|Köklü Sayılar=köklü ifadeler|Çarpanlara Ayırma|Oran ve Orantı=oran orantı|Denklem Çözme|Problemler|Kümeler|Kartezyen Çarpım|Mantık=önermeler=önerme=niceleyiciler=koşullu önerme=ancak ve ancak=doğruluk tablosu|Modüler Aritmetik|Veri ve İstatistik',
'Polinomlar|Polinomlarda Bölme|Kalan Teoremi|Çarpan Teoremi',
'2. Dereceden Denklemler|Diskriminant=delta|Kökler ve Katsayılar=kökler toplamı=kökler çarpımı',
'Karmaşık Sayılar|Eşlenik|Sanal Birim',
'Parabol|Tepe Noktası|Parabol ve Doğru',
'Eşitsizlikler|İkinci Dereceden Eşitsizlikler|İşaret Tablosu',
'Fonksiyonlar|Bileşke Fonksiyon=bileşke|Ters Fonksiyon|Artan ve Azalan Fonksiyon=artan azalan fonksiyon|Fonksiyonlarda Öteleme=fonksiyon uygulamaları öteleme|Fonksiyonlarda Simetri=fonksiyon uygulamaları simetri|Fonksiyon Grafikleri',
'Trigonometri|Yönlü Açı|Birim Çember|Trigonometrik Oranlar|İndirgeme Formülleri=indirgeme|Trigonometrik İfadelerde Sıralama|Periyot Bulma ve Grafik=periyot bulma|Trigonometrik Özdeşlikler|Trigonometrik Fonksiyonların İşaretleri|Sinüs Teoremi|Kosinüs Teoremi|Toplam ve Fark Formülleri=toplam fark|Yarım Açı Formülleri=yarım açı|Trigonometrik Denklemler|Ters Trigonometrik Fonksiyonlar|Trigonometrik Grafikler=trigonometrik fonksiyonların grafikleri',
'Logaritma|Üstel Fonksiyon|Logaritma Özellikleri|Logaritma Grafikleri|Logaritmik Denklemler|Logaritmik Eşitsizlikler',
'Diziler|Genel Terim|Aritmetik Dizi|Geometrik Dizi',
'Limit ve Süreklilik=limit|Limit Tanımı|Limit Özellikleri|Parçalı Fonksiyonların Limiti|Mutlak Değer Fonksiyonunun Limiti|Limitte Belirsizlik=belirsizlik|Süreklilik=limitte süreklilik',
'Türev|Türev Tanımı|Türev Alma Kuralları|Parametrik Türev|Türevli Olma Şartı|Parçalı Fonksiyonların Türevi|Ortalama Değer Teoremi|Türevin Fiziksel Yorumu|Türevin Geometrik Yorumu|Polinom Grafikleri|Teğet ve Normal|Artan ve Azalanlık=artan azalanlık|Ekstremum Noktaları=ekstremum|Maksimum ve Minimum Problemleri=maksimum minimum|Türev Grafikleri',
'İntegral|Diferansiyel|İntegral Alma Kuralları|Değişken Değiştirme|Belirli İntegral|Belirsiz İntegral|Riemann Toplamı=riemann|İntegralde Alan=integral ile alan',
'Permütasyon ve Kombinasyon|Sayma|Permütasyon|Kombinasyon',
'Olasılık|Koşullu Olasılık=koşuluk olasılık|Bağımsız Olaylar'],
'AYT Biyoloji':[
'Sinir Sistemi|Nöron|İmpuls Oluşumu ve İletimi=impuls=sinaps|Beyin=merkezi sinir sistemi|Omurilik|Çevresel Sinir Sistemi|Sinir Sistemi Hastalıkları',
'Endokrin Sistem|Hipotalamus|Hipofiz Bezi=hipofiz|Tiroit Bezi=tiroit=tiroid|Paratiroit Bezi=paratiroit|Böbrek Üstü Bezi=böbreküstü|Pankreas|Eşeysel Bezler|Timus|Epifiz',
'Duyu Organları|Göz=görme=gözün=retina=miyop=hipermetrop=astigmat|Kulak=işitme=kulağın=koklea|Burun=koku=burnun|Dil=tat alma=dilin|Deri=dokunma=cilt=derinin',
'Destek ve Hareket Sistemi|Kemik Doku=kemik|Kıkırdak Doku=kıkırdak|Eklemler|Kas Doku=kaslar|Kas Kasılması=kasılma',
'Sindirim Sistemi|Sindirim Kanalı|Sindirime Yardımcı Organlar|Kimyasal Sindirim|Emilim',
'Dolaşım Sistemi|Kalp|Damarlar|Starling Hipotezi|Kan Doku|Lenf Dolaşımı|Kan Dolaşımı',
'Bağışıklık Sistemi|Aktif Bağışıklık|Pasif Bağışıklık',
'Solunum Sistemi|Soluk Alıp Verme|Solunum Gazlarının Taşınması',
'Boşaltım Sistemi|Üriner Sistemin Yapısı=böbrek=nefron|İdrar Oluşumu',
'Üreme Sistemi ve Embriyonik Gelişim|Erkek Üreme Sistemi|Spermatogenez|Dişi Üreme Sistemi|Oogenez|Menstrual Döngü=menstrüasyon|Embriyonik Gelişim',
'Komünite ve Popülasyon Ekolojisi|Komünite Ekolojisi=komünite|Popülasyon Ekolojisi=popülasyon',
'Genden Proteine|Nükleik Asitler|DNA ve RNA|DNA Replikasyonu=replikasyon|Genetik Şifre|Protein Sentezi=transkripsiyon=translasyon|Genetik Mühendisliği|Biyoteknoloji',
'Canlılarda Enerji Dönüşümleri|ATP ve Fosforilasyon=atp=fosforilasyon|Fotosentez|Fotosentez Hızı|Kemosentez|Oksijenli Solunum|Oksijensiz Solunum|Fermantasyon',
'Bitki Biyolojisi|Bitkisel Dokular|Bitkisel Organlar|Bitkisel Hormonlar|Bitkilerde Hareket|Fotoperiyodizm=fotoperyodizm|Bitkilerde Madde Taşınması|Bitkilerde Eşeyli Üreme',
'Canlılar ve Çevre|Adaptasyon|Varyasyon'],

'AYT Fizik':[
'Vektörler|Vektörlerin Bileşenleri|Bileşke Vektör',
"Newton'ın Hareket Yasaları|Net Kuvvet|Makaralı Sistemler|Eğik Düzlemde İvmeli Hareket|Eylemsizlik|Asansör",
'Bir Boyutta Sabit İvmeli Hareket|Hareket Grafikleri',
'Atışlar|Serbest Düşme|Limit Hız|Düşey Atış|Yatay Atış|Eğik Atış',
'Enerji ve Hareket|İş ve Enerji|Kinetik Enerji|Yer Çekimi Potansiyel Enerjisi|Esneklik Potansiyel Enerjisi|Mekanik Enerjinin Korunumu|Sürtünmeli Yüzeylerde Mekanik Enerji',
'İtme ve Çizgisel Momentum|Kuvvet Zaman Grafiği|Momentumun Korunumu|Esnek Çarpışmalar|Esnek Olmayan Çarpışmalar',
'Tork ve Denge|Tork|Denge',
'Basit Makineler|Kuvvet Kazancı ve Verim|Kaldıraçlar|Makaralar|Palangalar|Eğik Düzlem|Çıkrık|Dişli Çarklar|Kasnaklar|Vida',
'Düzgün Çembersel Hareket|Merkezcil Kuvvet ve İvme=merkezcil kuvvet|Yatay Çembersel Hareket|Düşey Çembersel Hareket|Konik Sarkaç|Virajlar=viraj',
'Dönerek Öteleme ve Açısal Momentum|Dönerek Öteleme|Eylemsizlik Momenti|Dönme Kinetik Enerjisi|Açısal İvme|Açısal Momentum|Açısal Momentumun Korunumu',
'Kütle Çekim ve Kepler Yasaları|Kütle Çekim Kuvveti|Kütle Çekim Potansiyel Enerjisi|Kepler Kanunları=kepler',
'Basit Harmonik Hareket|Yay Sarkacı|Basit Sarkaç|Harmonik Hareket Grafikleri',
'Dalga Mekaniği|Su Dalgalarında Kırınım|Su Dalgalarında Girişim|Çift Yarıkta Girişim=çift yarık|Tek Yarıkta Kırınım=tek yarık|Doppler Olayı=doppler',
'Elektriksel Kuvvet ve Alan|Coulomb Kuvveti=coulomb|Elektrik Alan',
'Elektriksel Potansiyel|Elektriksel Potansiyel Enerji|Potansiyel Fark',
'Düzgün Elektrik Alan ve Sığaçlar|Düzgün Elektrik Alan|Yüklü Taneciklerin Hareketi|Sığaçlar=sığa=kondansatör',
'Manyetik Alan ve Manyetik Kuvvet|Düz Telin Manyetik Alanı|Halkanın Manyetik Alanı|Bobinin Manyetik Alanı|Manyetik Kuvvet',
'İndüksiyon|Manyetik Akı|Faraday ve Lenz Yasaları=faraday=lenz|Öz İndüksiyon|Lorentz Kuvveti|Girdap Akımları',
'Alternatif Akım ve Transformatörler|Alternatif Akım|Empedans|Rezonans|Transformatörler=transformatör',
'Elektromanyetik Dalgalar|Elektromanyetik Spektrum',
'Siyah Cisim Işıması|Planck Hipotezi',
'Atom Modelleri|Dalton ve Thomson|Millikan Deneyi|Rutherford|Bohr Atom Modeli=bohr|Modern Atom Teorisi',
'Büyük Patlama ve Atom Altı Parçacıklar|Büyük Patlama|Temel Parçacıklar|Higgs Bozonu|Antimadde|Temel Kuvvetler',
'Radyoaktivite|Alfa Beta Gama Işımaları|Fisyon|Füzyon|Yarı Ömür',
'Özel Görelilik|Michelson Morley Deneyi|Göreli Zaman|Göreli Uzunluk|Kütle Enerji Eşdeğerliği',
'Fotoelektrik Olayı|Hertz Deneyi|Foton|Fotoelektrik Denklemi|Fotoelektrik Akımı|Kesme Gerilimi',
'Compton Saçılması ve De Broglie|Compton Saçılması=compton|De Broglie Dalga Boyu=de broglie',
'Modern Fiziğin Teknolojideki Uygulamaları|Görüntüleme Teknolojileri|Yarı İletkenler|Süper İletkenler'],
'AYT Kimya':[
'Modern Atom Teorisi|Atom Modelleri|Kuantum Sayıları|Orbital Türleri=orbital|Elektron Dizilimi=elektron dizilimleri|Uyarılmış Hal|Küresel Simetri|Periyodik Özellikler|Yükseltgenme Basamakları',
'Gazlar|Gaz Basıncı|İdeal Gaz Denklemi|Gaz Yasaları|Genel Gaz Denklemi|Gazlarda Kinetik Teori|Difüzyon|Gaz Karışımları|Kısmi Basınç|Gerçek Gazlar',
'Sıvı Çözeltiler ve Çözünürlük|Çözücü Çözünen Etkileşimleri|Kütlece Yüzde Derişim|Hacimce Yüzde Derişim|ppm|Molarite|Molalite|Mol Kesri|Buhar Basıncı Düşmesi|Kaynama Noktası Yükselmesi|Donma Noktası Alçalması|Ozmotik Basınç|Çözünürlük Grafikleri',
'Kimyasal Tepkimelerde Enerji|Entalpi|Oluşum Entalpisi|Bağ Enerjisi|Hess Yasası=hess',
'Kimyasal Tepkimelerde Hız|Çarpışma Teorisi|Ortalama Hız|Hız İfadesi|Hız Sabiti|Tepkime Derecesi|Tepkime Hızına Etki Eden Faktörler|Katalizör',
'Kimyasal Denge|Denge Sabiti=kc=kp|Dengeye Etki Eden Faktörler=le chatelier|Derişimin Dengeye Etkisi|Basınç ve Hacmin Dengeye Etkisi|Sıcaklığın Dengeye Etkisi',
'Asit-Baz Dengesi|Suyun Otoiyonizasyonu|pH ve pOH Hesabı=ph=poh|Konjuge Asit Baz|Asit ve Bazların Kuvveti|İyonlaşma Dengesi|Tampon Çözeltiler|Titrasyon|Hidroliz',
'Çözünürlük Dengesi|Çözünürlük Çarpımı=kçç|Ortak İyon Etkisi',
'Kimya ve Elektrik|Redoks Tepkimeleri=redoks|Aktiflik|Elektrokimyasal Piller=galvanik pil|Pil Potansiyeli|Derişim Pilleri|Elektroliz|Korozyon',
'Karbon Kimyasına Giriş|Organik ve Anorganik Bileşikler|Basit ve Molekül Formülü|Doğada Karbon|Lewis Gösterimi=lewis|Sigma ve Pi Bağları|Hibritleşme|Molekül Geometrisi=vsepr',
'Hidrokarbonlar|Alkanlar=alkan|Sikloalkanlar|İzomeri|Alkenler=alken|Alkinler=alkin|Aromatik Bileşikler=benzen|IUPAC Adlandırması',
'Fonksiyonel Gruplar|Alkoller=alkol|Eterler=eter|Aldehitler=aldehit|Ketonlar=keton|Karboksilik Asitler=karboksilik asit|Esterler=ester',
'Enerji Kaynakları ve Bilimsel Gelişmeler|Fosil Yakıtlar|Yenilenebilir Enerji']
  };
  const norm=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/ı/g,'i').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const index={};
  for(const [g,lines] of Object.entries(lessons)){
    const parents=new Map(),names=new Map(),children=new Map();
    function add(entry,parent){
      const [key,...aliases]=entry.split('=');
      if(parent)parents.set(key,parent);
      for(const word of [key,...aliases])names.set(norm(word),key);
      return key;
    }
    const base=(MUF[g]||[]).map(([k])=>add(k));
    if(g==='AYT Matematik')base.unshift('İlk 10 Soru');
    for(const line of lines){
      const [head,...sub]=line.split('|'),p=add(head);
      children.set(p,sub.map(k=>add(k,p)));
    }
    const all=base.flatMap(k=>[k,...(children.get(k)||[])]);
    const terms=[...names].sort((a,b)=>Number(parents.has(b[1]))-Number(parents.has(a[1]))||b[0].length-a[0].length);
    index[g]={parents,names,children,all,terms};
  }
  function match(g,s){
    const data=index[g],t=norm(s);
    if(!data||!t)return null;
    if(data.names.has(t))return data.names.get(t);
    const words=' '+t+' ';
    // Ayrıntı içeren başlıklarda üst konu tek başına öncelik almasın.
    if(g==='AYT Matematik'&&t.startsWith('ilk 10 soru '))return match(g,t.slice('ilk 10 soru '.length))||'İlk 10 Soru';
    return data.terms.find(([term])=>words.includes(' '+term+' '))?.[1]||null;
  }
  // Kamp başlıklarının ders/gün numarasız yazımlarını da karne sözlüğüne ekle.
  function videos(sources){
    for(const src of sources){
      const g=src.exam+' '+src.ders,dict=index[g];
      if(!dict||src.type!=='video')continue;
      for(const [unit,title] of src.items){
        const main=match(g,unit);
        if(!main||/shorts|deneme|soru çözümü|kamp tanıtımı|youg.is|başlıyoruz/i.test(title))continue;
        const label=title.replace(/^(?:Ders \d+ - |\d+\. Gün – |\d+\. )/,'').split(/ – |: /)[0].replace(/(?: -)? \d+$/,'');
        const name=norm(label);
        if(name.length<4||dict.names.has(name))continue;
        const detail=match(g,label);
        dict.names.set(name,detail&&parent(g,detail)===parent(g,main)?detail:main);
      }
    }
  }
  const parent=(g,k)=>index[g]?.parents.get(k)||k;
  const all=g=>index[g]?.all||MUF[g]?.map(([k])=>k)||[];
  return {all,match,parent,norm,videos,children:(g,k)=>index[g]?.children.get(k)||[],has:g=>!!index[g]};
})();
function examGroups(x){
  if(x.exam!=='AYT')return x.g||{};
  return Object.fromEntries(Object.entries(x.g||{}).filter(([g])=>EXG.AYT.includes(g)));
}


function wireDenTopics(section,g){
  if(!DenTopics.has(g))return;
  const list=section.querySelector('.kin'),rows=new Map();
  for(const row of [...list.children].slice(1)){
    const k=row.querySelector('input').dataset.k;
    rows.set(k,row);
  }
  const search=document.createElement('input');
  search.className='den-search';search.type='search';search.placeholder='Konu veya alt başlık ara';
  search.setAttribute('aria-label',g+' konu ara');
  list.before(search);
  const opened=new Set(),buttons=new Map();
  for(const [k,row] of rows){
    const p=DenTopics.parent(g,k);
    if(p!==k){
      row.classList.add('den-child');
      if(!rows.has(p))row.firstElementChild.textContent=p+' › '+k;
      if([...row.querySelectorAll('input')].some(i=>i.value))opened.add(p);
    }
    const n=DenTopics.children(g,k).filter(x=>rows.has(x)).length;
    if(!n)continue;
    const btn=document.createElement('button');
    btn.type='button';btn.className='den-expand';btn.textContent=k+' ('+n+')';
    btn.onclick=()=>{search.value='';if(opened.has(k))opened.delete(k);else opened.add(k);filter()};
    row.firstElementChild.replaceChildren(btn);buttons.set(k,btn);
  }
  function filter(){
    const q=DenTopics.norm(search.value),match=q&&DenTopics.match(g,q);
    const found=new Set();
    for(const k of rows.keys()){
      const p=DenTopics.parent(g,k);
      if(q?(k===match||DenTopics.norm(p+' '+k).includes(q)):(k===p||!rows.has(p)||opened.has(p))){
        found.add(k);found.add(p);
      }
    }
    for(const [k,row] of rows)row.hidden=!found.has(k);
    for(const [k,b] of buttons)b.setAttribute('aria-expanded',DenTopics.children(g,k).some(x=>found.has(x)));
  }
  search.oninput=filter;filter();
}
