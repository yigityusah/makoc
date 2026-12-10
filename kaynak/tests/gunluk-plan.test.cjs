const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const par=html.slice(html.indexOf('/* Paralel planda takvim yükü'),html.indexOf('function parPlan('));
const solo=html.slice(html.indexOf('/* ---------- bitirme planı (tek kaynak)'),html.indexOf('/* ---------- canlı planlar'));
const live=html.slice(html.indexOf('/* ---------- canlı planlar'),html.indexOf('/* Planı bugünden'));
const start='2026-12-12'; // cumartesi
function setup(type,items,p={},tasks={},settings={}){
 const s={id:'a',name:'a',type,exam:'TYT',ders:'Mat',items:items.map(()=>0)},ITEM={},T=Object.fromEntries(Object.entries(tasks).map(([id,t])=>[id,{id,...t}])),S={target:8,speed:1,...settings};
 items.forEach(([konu,min,soru],i)=>{const k='a#'+i;ITEM[k]={k,konu,min,soru,ad:k,src:s}});
 const iso=d=>d.toISOString().slice(0,10),addD=(d,n)=>{const x=new Date(d+'T00:00Z');x.setUTCDate(x.getUTCDate()+n);return iso(x)};
 const wd=d=>(new Date(d+'T00:00Z').getUTCDay()+6)%7,monday=d=>addD(d,-wd(d));
 const itemStatus=()=>{const all={};for(const t of Object.values(T))for(const ref of t.refs||[]){const x=all[ref]||={};if(t.done||(t.seen||[]).includes(ref))x.done=true;else if(t.date>=start)x.plan=t.date}return all};
 const ctx=vm.createContext({SRC:[s],ITEM,T,S,MK:{},addD,monday,today:start,SPEEDS:[1,1.25,1.5,1.75,2],wdN:wd,itemStatus,daysLbl:d=>d.join(),DN:['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],
  remDk:t=>Math.max(0,t.dk-(t.pact||0)),trN:x=>x,itemMin:(i,sp)=>i.src.type==='video'?i.min/(sp||S.speed):i.min,itemMinS:i=>i.min,fmt:m=>m+' dk',trDate:d=>d,shortSrc:s=>s.name,
  staleRefs:()=>new Set(Object.values(T).filter(t=>!t.done&&t.date<start).flatMap(t=>t.refs||[])),clone:x=>JSON.parse(JSON.stringify(x))});
 vm.runInContext(par+solo+live,ctx);
 ctx.__p={s,mode:'count',amt:{hours:120,count:2,q:40},days:new Set([0,1,2,3,4,5,6]),alt:new Set(),anchor:'',start,speed:1,fix:'amt',goal:'',...p};
 vm.runInContext('SP=__p',ctx);
 return {run:()=>JSON.parse(JSON.stringify(vm.runInContext('soloPlan(SP)',ctx))),ctx,T,S}
}
const keys=(r,d)=>r.days[d].its.map(x=>x.k);
test('günde 2 test: sırayla dağıtır ve bitiş gününü verir',()=>{
 const r=setup('sb',[['A',20,10],['A',20,10],['B',20,10],['B',20,10],['C',20,10]],{mode:'count',amt:{count:2}}).run();
 assert.deepEqual(keys(r,start),['a#0','a#1']);assert.deepEqual(keys(r,'2026-12-14'),['a#4']);
 assert.equal(r.end,'2026-12-14');assert.equal(r.cnt,3);assert.equal(r.weeks,1);assert.equal(r.left,0);
});
test('seçilmeyen günler atlanır, biten ve planlı testler girmez',()=>{
 const r=setup('sb',[['A',20,10],['A',20,10],['B',20,10]],{mode:'count',amt:{count:1},days:new Set([5])},
  {d:{date:'2026-12-01',done:true,refs:['a#0']},p:{date:'2026-12-20',refs:['a#1']}}).run();
 assert.equal(r.skip,1);assert.deepEqual(Object.keys(r.days),[start]);assert.deepEqual(keys(r,start),['a#2']);
});
test('soru hedefi: test bölünmez, hedefi yarısından fazla aşan ertesi güne kalır',()=>{
 const r=setup('sb',[['A',30,12],['A',30,12],['A',30,30],['A',30,8]],{mode:'q',amt:{q:30}}).run();
 assert.deepEqual(keys(r,start),['a#0','a#1']);assert.deepEqual(keys(r,'2026-12-13'),['a#2']);assert.deepEqual(keys(r,'2026-12-14'),['a#3']);
});
test('saat hedefi video hızını kullanır',()=>{
 const r=setup('video',[['A',60],['A',60],['A',60],['A',60]],{mode:'hours',amt:{hours:60},speed:2}).run();
 assert.deepEqual(keys(r,start),['a#0','a#1']);assert.equal(r.end,'2026-12-13');assert.equal(r.min,120);
});
test('deneme kitabında her deneme ayrı görev sayılır; takvimle hedefi aşan gün uyarılır',()=>{
 const r=setup('den',[['D',135],['D',135],['D',135]],{mode:'count',amt:{count:2}},{busy:{date:start,dk:300}}).run();
 assert.equal(r.cnt,3);assert.deepEqual(r.overflow.map(x=>x.date),[start]);
});
test('geçersiz miktar ve gün seçilmemesi hata verir',()=>{
 assert.match(setup('sb',[['A',20,10]],{mode:'count',amt:{count:1.5}}).run().err,/tam sayı/);
 assert.match(setup('sb',[['A',20,10]],{days:new Set()}).run().err,/gün/);
});
test('iki haftada bir: pazar bir hafta var, bir hafta yok',()=>{
 const its=Array.from({length:4},()=>['A',20,10]);
 const r=setup('sb',its,{mode:'count',amt:{count:1},days:new Set([6]),alt:new Set([6]),anchor:monday(start)}).run();
 assert.deepEqual(Object.keys(r.days),['2026-12-13','2026-12-27','2027-01-10','2027-01-24']);
 const r2=setup('sb',its.slice(0,2),{mode:'count',amt:{count:1},days:new Set([5,6]),alt:new Set([6]),anchor:'2026-12-14'}).run();
 assert.deepEqual(Object.keys(r2.days),[start,'2026-12-19','2026-12-20'].slice(0,2));
});
function monday(d){const x=new Date(d+'T00:00Z'),w=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-w);return x.toISOString().slice(0,10)}
test('bitiş günü sabit: kalan iş bitiş gününe kadar eşit yayılır',()=>{
 const its=Array.from({length:10},()=>['A',20,10]);
 const r=setup('sb',its,{mode:'count',fix:'date',goal:'2026-12-15'}).run(); // 4 gün → günde 2,5 test
 assert.equal(r.need,2.5);assert.equal(r.end,'2026-12-15');assert.equal(r.left,0);assert.deepEqual(Object.values(r.days).map(o=>o.its.length),[3,2,3,2]);
 const den=setup('den',[['D',135],['D',135]],{mode:'hours',fix:'date',goal:'2026-12-21'}).run(); // 10 gün, 2 deneme → araya boş gün girer
 assert.deepEqual(Object.keys(den.days),['2026-12-14','2026-12-19']);
 assert.match(setup('sb',its,{mode:'count',fix:'date',goal:'2026-12-14',days:new Set([4])}).run().err,/çalışma günü yok/);
});
test('plan durumu: kaçan gün geride, başka yerde biten planlı öğe önde sayılır',()=>{
 const {ctx}=setup('sb',[['A',20,10],['A',20,10],['A',20,10],['A',20,10]],{},{
  m:{date:'2026-12-10',pp:'P',refs:['a#0','a#1'],seen:['a#0']},
  f:{date:'2026-12-14',pp:'P',refs:['a#2']},
  x:{date:start,done:true,refs:['a#2']},
  g:{date:'2026-12-15',pp:'P',refs:['a#3']}});
 const st=JSON.parse(JSON.stringify(vm.runInContext("planStat({id:'P'})",ctx)));
 assert.equal(st.behind,1);assert.equal(st.half,1);assert.equal(st.ahead,1);assert.equal(st.left,1);assert.equal(st.end,'2026-12-15');
});
