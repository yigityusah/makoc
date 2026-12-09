const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const flow=html.slice(html.indexOf('/* Paralel planda takvim yükü'),html.indexOf('function parOut('));
const start='2026-12-12',sun='2026-12-13',mon='2026-12-14',sat2='2026-12-19',sun2='2026-12-20';
function setup(list, p={}, settings={}, tasks={}){
 const SRC=[],ITEM={},T=Object.fromEntries(Object.entries(tasks).map(([id,t])=>[id,{id,...t}])),S={target:8,speed:1,...settings},MK={g:{Dik:[0],Açı:[1]}},PP={g:'g',v:'v',sb:new Set(list.filter(x=>x[0]!=='v').map(x=>x[0])),wv:2,ws:2,days:new Set([5,6]),byDay:{},lag:0,start,...p};
 for(const [id,items] of list){const s={id,name:id,type:id==='v'?'video':'sb',items};SRC.push(s);items.forEach(([konu,min],i)=>{const k=id+'#'+i;ITEM[k]={k,konu,min,ad:k,src:s}})}
 const iso=d=>d.toISOString().slice(0,10),addD=(d,n)=>{const x=new Date(d+'T00:00Z');x.setUTCDate(x.getUTCDate()+n);return iso(x)};
 const itemStatus=()=>{const all={};for(const t of Object.values(T))for(const ref of t.refs||[]){
  const x=all[ref]||={};if(t.done||t.seen?.includes(ref))x.done=true;
  else if(t.date>=start&&(!x.plan||t.date<x.plan))x.plan=t.date;
 }return all};
 const log=[];
 const ctx=vm.createContext({SRC,ITEM,T,S,MK,PP,addD,wdN:d=>(new Date(d+'T00:00Z').getUTCDay()+6)%7,itemStatus,
    remDk:t=>Math.max(0,t.dk-(t.pact||0)),trN:s=>s.toLocaleLowerCase('tr'),itemMin:i=>i.min,itemMinS:i=>i.min,
    staleRefs:()=>new Set(Object.values(T).filter(t=>!t.done&&t.date<start).flatMap(t=>(t.refs||[]).filter(r=>!t.seen?.includes(r)))),
    del:id=>{const old=T[id];delete T[id];return old},render(){},drawPar(){},saveSettings(){},toast:m=>log.push(m)});
 vm.runInContext(flow,ctx);
 const run=()=>JSON.parse(JSON.stringify(vm.runInContext('parPlan()',ctx)));
 return {run,ctx,PP,T,S,log}
}
test('video and first book Saturday; second book Sunday, without crossing the day cap',()=>{
 const {run}=setup([['v',[['Dik',100]]],['a',[['Dik',45],['Dik',35]]],['b',[['Dik',50]]]],{byDay:{v:new Set([5]),a:new Set([5]),b:new Set([6])}},{},{mock:{date:start,dk:330}});
 const r=run();
 assert.equal(r.days[start].v.length,1);
 assert.deepEqual(r.days[start].b.a.map(x=>x.k),['a#0']);assert.equal(r.days[start].m+r.ex[start],475);
 assert.deepEqual(r.days[sat2].b.a.map(x=>x.k),['a#1']);
 assert.deepEqual(r.days[sun].b.b.map(x=>x.k),['b#0']);
});
test('finished, future scheduled and overdue video have different prerequisites',()=>{
 const {run}=setup([['v',[['Dik',30],['Açı',30]]],['a',[['Dik',20],['Açı',20]]]],{lag:1},{},{
   done:{done:true,date:'2026-12-10',actual:30,refs:['v#0']},plan:{date:sun,dk:30,refs:['v#1']}});
 const r=run();assert.equal(r.v.n,0);assert.equal(r.skip,1);
 assert.deepEqual(r.days[start].b.a.map(x=>x.k),['a#0']);
 assert.deepEqual(r.days[sat2].b.a.map(x=>x.k),['a#1']);
});
test('unknown/overdue prerequisite cannot unlock a test or let later tests jump the queue',()=>{
 const first=setup([['v',[['Dik',60]]],['a',[['Eşleşmeyen',15],['Dik',12]]]]);
 const r=first.run();assert.equal(r.b[0].n,0);assert.equal(r.b[0].waiting,2);assert.match(r.b[0].why,/Eşleşen/);
 const second=setup([['v',[['Dik',60],['Açı',60]]],['a',[['Açı',12]]]],{},{},{old:{date:'2026-12-11',dk:60,refs:['v#0']}});
 const s=second.run();assert.equal(s.v.n,0);assert.equal(s.old,1);assert.equal(s.b[0].n,0);
});
test('counts completed work and unmaterialized routines, no overflow or dates beyond deadline',()=>{
 const {run}=setup([['v',[['Dik',60]]],['a',[['Dik',100]]]],{wv:1,ws:1,days:new Set([5,6])},
   {rut:{r:{id:'r',days:[5,6],from:start,dk:30}}},{past:{date:start,done:true,actual:450,dk:410}});
 const r=run();assert.equal(r.ex[start],480);assert.equal(r.ex[sun],30);
 assert(!r.days[start]);assert(!Object.keys(r.days).some(d=>d>sun));
 assert(Object.keys(r.days).every(d=>r.days[d].m+(r.ex[d]||0)<=480));
});
test('a reserved earlier test prevents a later test from moving ahead',()=>{
 const {run}=setup([['v',[['Dik',1]]],['a',[['Dik',10],['Dik',10]]]],{},{},{
   studied:{date:'2026-12-10',done:true,dk:1,refs:['v#0']},book:{date:sat2,dk:10,refs:['a#0']}});
 const r=run();assert(!r.days[start]);assert.equal(r.days[sat2].b.a[0].k,'a#1');
});
test('persistent undo removes only untouched tasks from the last plan, preserving progress and newer goals',()=>{
 const {ctx,T,S}=setup([['v',[]],['a',[]]],{},
   {ppLast:{id:'last',goals:{v:2,a:4},prev:{v:6,a:null}},bookWeeks:{v:2,a:7,b:9}},
   {remove:{pp:'last'},done:{pp:'last',done:true},partial:{pp:'last',seen:['a#0']},time:{pp:'last',pact:3},result:{pp:'last',res:{x:{d:4}}},other:{pp:'older'}});
 vm.runInContext('parUndo()',ctx);
 assert.deepEqual(Object.keys(T).sort(),['done','other','partial','result','time']);
 assert.equal(S.ppLast,undefined);assert.deepEqual({...S.bookWeeks},{v:6,a:7,b:9});
});
