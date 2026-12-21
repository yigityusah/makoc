const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const fn=html.slice(html.indexOf('function appendGeoLive('),html.indexOf('const SONER_LIVE_KEY'));
const prev=['Üçgen','Eski','a',2250,'abcdefghijk'];
const lesson=['Katı Cisimler','23.Hafta – Prizmalar','a',2400,'bcdefghijkl'];
function setup(){const s={id:'geo-v',items:[prev]},seen=[];
 const ctx=vm.createContext({SRC:[s],itemOf:(src,row,i)=>seen.push([row[4],i])});
 vm.runInContext(fn,ctx);return {s,seen,call:rows=>ctx.appendGeoLive({version:1,source:'geo-v',playlist:'PLXBLXrG0S1vI',rows})}}
test('sync appends once and keeps saved indices',()=>{
 const {s,seen,call}=setup();a.equal(call([prev,lesson]),1);a.equal(call([prev,lesson]),0);
 a.deepEqual(s.items,[prev,lesson]);a.deepEqual(seen,[[lesson[4],1]]);
});
test('changed prefix, duplicates or bad durations do not mutate the catalog',()=>{
 const {s,seen,call}=setup();
 for(const rows of [[lesson,prev],[prev,prev],[prev,[...lesson.slice(0,3),0,lesson[4]]]])a.equal(call(rows),0);
 a.deepEqual(s.items,[prev]);a.deepEqual(seen,[]);
});
test('Soner overlay adds its next day without affecting Kenan',()=>{
 const held=['Polinomlar','1. Gün – Polinomlar','a',4248,'nBXK1uLU2eg'];
 const next=['Polinomlar','2. Gün – Polinomlar','a',2916,'kj10RQ2hvTw'];
 const g={id:'geo-v',items:[prev]},s={id:'aytmat-soner-2027-v',expectedItems:101,items:[held]},refs=[];
 const ctx=vm.createContext({SRC:[g,s],itemOf:(src,r,i)=>refs.push(src.id+'#'+i)});
 vm.runInContext(fn,ctx);
 const payload={version:1,source:s.id,playlist:'PLVTVRAtCWOQU',rows:[held,next]};
 a.equal(ctx.appendSonerLive({...payload,playlist:'another'}),0);
 a.equal(ctx.appendSonerLive(payload),1);a.equal(ctx.appendSonerLive(payload),0);
 a.deepEqual(g.items,[prev]);a.deepEqual(s.items,[held,next]);
 a.deepEqual(refs,['aytmat-soner-2027-v#1']);
});
test('Ferrum: yeniden çekilen ders aynı kayıtta yenilenir, konu değişirse liste korunur',()=>{
 const a1=['Gazlar','Titrasyon – 1. Gün','a',900,'aaaaaaaaaaa'],a2=['Gazlar','Kinetik Teori – 1. Gün','a',900,'bbbbbbbbbbb'];
 const yeni=['Gazlar','Kinetik Teori – 1. Gün','a',1200,'ccccccccccc'],ek=['Gazlar','Gerçek Gazlar – 2. Gün','a',800,'ddddddddddd'];
 const s={id:'aytkim-v',items:[a1,a2]},g={id:'geo-v',items:[prev]},seen=[];
 const ctx=vm.createContext({SRC:[g,s],itemOf:(src,row,i)=>seen.push([row[4],i])});vm.runInContext(fn,ctx);
 const call=rows=>ctx.appendFerrumLive({version:1,source:'aytkim-v',playlist:'PLB0hn7Hw33ss5-gD7SwIcCaN8iyIEk2oK',rows});
 a.equal(call([a1,a2]),0);a.equal(call([a1]),0);
 a.equal(call([a1,['Kimyasal Denge',...yeni.slice(1)]]),0);a.equal(call([a1,a1]),0);a.deepEqual(s.items,[a1,a2]);
 a.equal(call([a1,yeni,ek]),2);a.deepEqual(s.items,[a1,yeni,ek]);a.deepEqual(seen,[['ccccccccccc',1],['ddddddddddd',2]]);
 a.equal(call([a1,yeni,ek]),0);
});
