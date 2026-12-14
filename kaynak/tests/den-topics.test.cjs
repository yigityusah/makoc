const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('cal.html');
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const api=vm.runInNewContext([
  part('const MUF=','const GORD='),
  part('const EXG=','/*DEN_TOPICS*/'),read('den-topics.js'),
  part('const trl=s=>','async function pdfLib'),
  part('function normKarne(','const aiOK='),
  '({DenTopics,kmap,karneToDen,parseKarnePdf,normKarne,examGroups})'
].join('\n'),{uid:()=>1,isoKd:()=>'',pickDate:()=>''});

test('VDK üniteleri ve tüm alt konular aynı ders içinde eşleşir',()=>{
  const sources=JSON.parse(read('sources_all.json'));
  api.DenTopics.videos(sources);
  for(const s of sources){
    if(s.type!=='video'||s.exam!=='AYT')continue;
    const g=s.exam+' '+s.ders;
    for(const k of new Set(s.items.map(it=>it[0]))){
      if(!['Kamp Tanıtımı','Tekrar Soru Kampı','Branş Denemeleri'].includes(k))assert.ok(api.kmap(g,k),k);
    }
    const names=api.DenTopics.all(g);
    assert.equal(new Set(names).size,names.length);
    for(const k of names)assert.equal(api.kmap(g,k),k);
  }
});
test('Ayrıntılı adlar, büyük harf ve Türkçe karaktersiz yazım',()=>{
  for(const [ders,k,want] of [
    ['Matematik','İlk 10 Soru - Mantık','Mantık'],['Matematik','Önermeler','Mantık'],
    ['Fizik','Dalga Mekaniği - Doppler','Doppler Olayı'],['Kimya','Gazlar / İdeal Gaz Denklemi','İdeal Gaz Denklemi'],
    ['Biyoloji','DUYU ORGANLARI - GÖZ','Göz'],['Biyoloji','Deri','Deri'],['Biyoloji','ISITME','Kulak'],
    ['Biyoloji','Burun','Burun'],['Biyoloji','Tat alma','Dil'],['Biyoloji','Duyu Organları','Duyu Organları']
  ])assert.equal(api.kmap('AYT '+ders,k),want);
});
test('PDF sütununda EDB SOS başladığında önceki sayısal derse soru eklenmez',()=>{
  const items=[];
  const row=(y,...values)=>values.forEach((s,i)=>{if(s)items.push({s,y,x:[10,30,180,210,240][i],w:5})});
  row(500,'AYT');row(480,'No','Konu','DC','ÖC','SO');
  row(460,'AYT MATEMATİK');row(440,'1','Mantık','A','C','-');
  row(420,'EDB-SOS');row(400,'2','Edebiyat','D');
  row(380,'AYT BİYOLOJİ');row(360,'1','Göz','B','A','-');row(340,'2','Deri','D');
  const pdf=api.parseKarnePdf([{items}]);
  assert.equal(pdf.exam,'AYT');
  const {g,un}=api.karneToDen(pdf);
  assert.equal(g['AYT Matematik'].b,0);
  assert.equal(g['AYT Matematik'].y,1);
  assert.equal(g['AYT Biyoloji'].k.Göz[0],1);
  assert.equal(g['AYT Biyoloji'].k.Deri[1],1);
  assert.equal(un.length,0);
});
test('AYT aktarımı sözel satırları dışlar, TYT sosyal ve eski kayıtlar korunur',()=>{
  const dersler=[{grup:'TYT Tarih',d:0,y:0,b:5},{grup:'AYT Biyoloji',y:1,konular:[{konu:'retina',y:1}]}];
  const x=api.normKarne({sinav:'AYT',dersler});
  assert.deepEqual(Object.keys(x.g),['AYT Biyoloji']);
  assert.equal(x.g['AYT Biyoloji'].k.Göz[0],1);
  const old={exam:'AYT',g:{...x.g,'TYT Tarih':{b:5}}};
  assert.equal(Object.keys(api.examGroups(old)).length,1);
  assert.equal(old.g['TYT Tarih'].b,5);
  assert.equal(api.normKarne({sinav:'TYT',dersler:dersler.slice(0,1)}).g['TYT Tarih'].b,5);
});
test('AYT Fen testinde tam 40 soru varsa standart branş sırası kullanılır',()=>{
  const q=Array.from({length:40},(_,i)=>({sec:'Fen Bilimleri',no:i+1,konu:i<14?'Atışlar':i<27?'Gazlar':'Göz',so:'y'}));
  const {g}=api.karneToDen({exam:'AYT',dersler:{},q});
  assert.deepEqual(Object.values(g).map(o=>o.y),[14,13,13]);
});
