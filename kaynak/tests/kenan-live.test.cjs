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
