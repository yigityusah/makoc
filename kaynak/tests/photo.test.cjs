const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

const read=name=>readFileSync(join(__dirname,'..',name),'utf8');
const sources=JSON.parse(read('sources_all.json'));
const caOf=read('cal.html').match(/^const caOf=.*$/m)[0];
function setup(S={}){
  const ITEM={};
  for(const src of sources.filter(s=>['sb','den'].includes(s.type))){
    src.items.forEach(([konu,ad,sayfa,soru,,,meta],i)=>{
      ITEM[src.id+'#'+i]={src,konu,ad,sayfa,soru,meta};
    });
  }
  const api=vm.runInNewContext(caOf+'\n'+read('photo.js')+'\nQuestionPhoto',{ITEM,S});
  return {info:api.info,ITEM};
}

test('Fotoğraf için soru numarası yalnızca seçilen testin anahtarından okunur',()=>{
  const {info,ITEM}=setup();
  const ref='geo-bs-2027#0';
  assert.equal(info(ref,1).answer,'B');
  assert.equal(info(ref,2).answer,'D');
  assert.equal(info(ref,1).topic,ITEM[ref].konu);
  assert.equal(info('tytmat-den-mert-prob#0',1).topic,'Sayı ve Kesir Problemleri');
  for(const n of [0,-1,NaN,1.5,ITEM[ref].soru+1])assert.equal(info(ref,n),null);
  assert.equal(info('yok',1),null);
});

test('Tam kullanıcı anahtarı öncelikli, eksik anahtardan şık üretilmez',()=>{
  const ref='geo-bs-2027#0';
  const S={ca:{[ref]:'E'},photoCA:{[ref]:{1:'A'}}};
  const {info,ITEM}=setup(S);
  assert.equal(info(ref,1).answer,'A');
  assert.equal(info(ref,1).locked,false);
  assert.equal(info(ref,2).answer,'');
  S.ca[ref]='E'.repeat(ITEM[ref].soru);
  assert.equal(info(ref,1).answer,'E');
  assert.equal(info(ref,1).locked,true);
  delete S.ca[ref];
  assert.equal(info(ref,1).answer,'B');
});

test('Katalogdaki her anahtar doğru test ve soru sırasıyla eşleşir',()=>{
  const {info,ITEM}=setup();
  let count=0;
  for(const [ref,it] of Object.entries(ITEM)){
    if(!it.meta?.ca)continue;
    for(let i=1;i<=it.soru;i++){
      assert.equal(info(ref,i).answer,it.meta.ca[i-1],ref+' / '+i);
      count++;
    }
  }
  assert.ok(count>0);
});
