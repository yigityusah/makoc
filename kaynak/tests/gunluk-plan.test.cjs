const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const par=html.slice(html.indexOf('/* Paralel planda takvim yükü'),html.indexOf('function parPlan('));
const solo=html.slice(html.indexOf('/* ---------- tek kaynak günlük plan'),html.indexOf('function soloOut('));
const start='2026-12-12'; // cumartesi
function setup(type,items,p={},tasks={},settings={}){
 const s={id:'a',name:'a',type,items:items.map(()=>0)},ITEM={},T=Object.fromEntries(Object.entries(tasks).map(([id,t])=>[id,{id,...t}])),S={target:8,speed:1,...settings};
 items.forEach(([konu,min,soru],i)=>{const k='a#'+i;ITEM[k]={k,konu,min,soru,ad:k,src:s}});
 const iso=d=>d.toISOString().slice(0,10),addD=(d,n)=>{const x=new Date(d+'T00:00Z');x.setUTCDate(x.getUTCDate()+n);return iso(x)};
 const itemStatus=()=>{const all={};for(const t of Object.values(T))for(const ref of t.refs||[]){const x=all[ref]||={};if(t.done)x.done=true;else if(t.date>=start)x.plan=t.date}return all};
 const ctx=vm.createContext({SRC:[s],ITEM,T,S,MK:{},addD,today:start,SPEEDS:[1,1.25,1.5,1.75,2],wdN:d=>(new Date(d+'T00:00Z').getUTCDay()+6)%7,itemStatus,
  remDk:t=>Math.max(0,t.dk-(t.pact||0)),trN:x=>x,itemMin:(i,sp)=>i.src.type==='video'?i.min/(sp||S.speed):i.min,itemMinS:i=>i.min,
  staleRefs:()=>new Set(Object.values(T).filter(t=>!t.done&&t.date<start).flatMap(t=>t.refs||[])),drawSolo(){}});
 vm.runInContext(par+solo,ctx);
 ctx.__p={days:new Set([0,1,2,3,4,5,6]),...p};vm.runInContext('openSolo("a");Object.assign(SP,__p)',ctx);
 return ()=>JSON.parse(JSON.stringify(vm.runInContext('soloPlan()',ctx)))
}
const keys=(r,d)=>r.days[d].its.map(x=>x.k);
test('günde 2 test: sırayla dağıtır ve bitiş gününü verir',()=>{
 const r=setup('sb',[['A',20,10],['A',20,10],['B',20,10],['B',20,10],['C',20,10]],{mode:'count',amt:{count:2}})();
 assert.deepEqual(keys(r,start),['a#0','a#1']);assert.deepEqual(keys(r,'2026-12-14'),['a#4']);
 assert.equal(r.end,'2026-12-14');assert.equal(r.cnt,3);assert.equal(r.weeks,1);assert.equal(r.left,0);
});
test('seçilmeyen günler atlanır, biten ve planlı testler girmez',()=>{
 const r=setup('sb',[['A',20,10],['A',20,10],['B',20,10]],{mode:'count',amt:{count:1},days:new Set([5])},
  {d:{date:'2026-12-01',done:true,refs:['a#0']},p:{date:'2026-12-20',refs:['a#1']}})();
 assert.equal(r.skip,1);assert.deepEqual(Object.keys(r.days),[start]);assert.deepEqual(keys(r,start),['a#2']);
});
test('soru hedefi: test bölünmez, hedefi yarısından fazla aşan ertesi güne kalır',()=>{
 const r=setup('sb',[['A',30,12],['A',30,12],['A',30,30],['A',30,8]],{mode:'q',amt:{q:30}})();
 assert.deepEqual(keys(r,start),['a#0','a#1']);assert.deepEqual(keys(r,'2026-12-13'),['a#2']);assert.deepEqual(keys(r,'2026-12-14'),['a#3']);
});
test('saat hedefi video hızını kullanır',()=>{
 const run=setup('video',[['A',60],['A',60],['A',60],['A',60]],{mode:'hours',amt:{hours:60},speed:2});
 const r=run();assert.deepEqual(keys(r,start),['a#0','a#1']);assert.equal(r.end,'2026-12-13');assert.equal(r.min,120);
});
test('deneme kitabında her deneme ayrı görev sayılır; takvimle hedefi aşan gün uyarılır',()=>{
 const r=setup('den',[['D',135],['D',135],['D',135]],{mode:'count',amt:{count:2}},{busy:{date:start,dk:300}})();
 assert.equal(r.cnt,3);assert.deepEqual(r.overflow.map(x=>x.date),[start]);
});
test('geçersiz miktar ve gün seçilmemesi hata verir',()=>{
 assert.match(setup('sb',[['A',20,10]],{mode:'count',amt:{count:1.5}})().err,/tam sayı/);
 assert.match(setup('sb',[['A',20,10]],{days:new Set()})().err,/gün/);
});
