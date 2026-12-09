const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const flow=html.slice(html.indexOf('/* Paralel planda takvim yükü'),html.indexOf('function parOut('));
const start='2026-12-12',sun='2026-12-13',mon='2026-12-14',sat2='2026-12-19',sun2='2026-12-20';
function setup(list, p={}, settings={}, tasks={}){
 const SRC=[],ITEM={},T=Object.fromEntries(Object.entries(tasks).map(([id,t])=>[id,{id,...t}])),S={target:8,speed:1,...settings},MK={g:{Dik:[0],Açı:[1]}},PP={g:'g',v:'v',sb:new Set(list.filter(x=>x[0]!=='v').map(x=>x[0])),wv:2,ws:2,days:new Set([5,6]),byDay:{},lag:0,start,...p};
 for(const [id,items] of list){const s={id,name:id,type:['v','geo-v','geo-kenan-fallback-2026'].includes(id)?'video':'sb',hidden:id==='geo-kenan-fallback-2026',items};SRC.push(s);items.forEach(([konu,min],i)=>{const k=id+'#'+i;ITEM[k]={k,konu,min,ad:k,src:s}})}
 const iso=d=>d.toISOString().slice(0,10),addD=(d,n)=>{const x=new Date(d+'T00:00Z');x.setUTCDate(x.getUTCDate()+n);return iso(x)};
 const itemStatus=()=>{const all={};for(const t of Object.values(T))for(const ref of t.refs||[]){
  const x=all[ref]||={};if(t.done||t.seen?.includes(ref))x.done=true;
  else if(t.date>=start&&(!x.plan||t.date<x.plan))x.plan=t.date;
 }return all};
 const log=[];
 const ctx=vm.createContext({SRC,ITEM,T,S,MK,PP,addD,today:start,shortSrc:s=>s.name,SPEEDS:[1,1.25,1.5,1.75,2],wdN:d=>(new Date(d+'T00:00Z').getUTCDay()+6)%7,itemStatus,
    remDk:t=>Math.max(0,t.dk-(t.pact||0)),trN:s=>s.toLocaleLowerCase('tr'),itemMin:(i,sp)=>i.src.type==='video'?i.min/(sp||S.speed):i.min,itemMinS:i=>i.min,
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
test('review uses the last matching primary test and waits the chosen calendar days',()=>{
 const {run}=setup([['v',[['Dik',60]]],['b',[['Dik',40]]],['a',[['Dik',45],['Dik',45]]]],
  {byDay:{v:new Set([5]),a:new Set([5]),b:new Set([6])},follow:{b:{from:'a',days:7}},ws:4},
  {},{busy:{date:start,dk:310}});
 const r=run();
 // The last primary test falls on the third Saturday at this pace; review follows a week later.
 assert.deepEqual(r.days[start].b.a.map(x=>x.k),['a#0']);
 assert.deepEqual(r.days['2026-12-26'].b.a.map(x=>x.k),['a#1']);
 assert(!r.days[sun2]?.b.b);
 assert.deepEqual(r.days['2027-01-03'].b.b.map(x=>x.k),['b#0']);
});
test('a matching completed primary test starts the countdown on its recorded date',()=>{
 const {run}=setup([['v',[['Dik',30]]],['a',[['Dik',30]]],['b',[['Dik',20]]]],{follow:{b:{from:'a',days:7}}},
  {},{doneV:{done:true,date:'2026-12-10',refs:['v#0']},doneB:{done:true,date:'2026-12-11',refs:['a#0']}});
 const r=run();assert(!r.days[start]);assert.equal(r.days[sat2].b.b[0].k,'b#0');
});
test('zero delay runs dependent book after its parent even if selected first',()=>{
 const {run}=setup([['v',[['Dik',1]]],['b',[['Dik',10]]],['a',[['Dik',10]]]],{wv:1,ws:1,follow:{b:{from:'a',days:0}}});
 const r=run();assert.deepEqual(Object.keys(r.days[start].b),['a','b']);
});
test('missing matching primary topic stays in the preview; cycles fail safely',()=>{
 const list=[['v',[['Dik',10],['Açı',10]]],['a',[['Açı',10]]],['b',[['Dik',10]]]];
 const {run}=setup(list,{follow:{b:{from:'a',days:0}}});const r=run();
 assert.equal(r.b.find(x=>x.s.id==='b').n,0);
 assert.match(r.b.find(x=>x.s.id==='b').why,/eşleşen/);
 assert.match(setup(list,{follow:{a:{from:'b',days:2},b:{from:'a',days:2}}}).run().err,/birbirini/);
});
test('warning mode keeps oversized days in the plan and reports dated totals; capped mode remains available',()=>{
 const sources=[['v',[['Dik',100]]],['a',[['Dik',50]]]];
 const {run,PP}=setup(sources,{wv:1,ws:1,days:new Set([5]),soft:true,bookOrder:'video'},{},{mock:{date:start,dk:400}});
 let r=run();
 assert.equal(r.cnt,2);assert.deepEqual(r.overflow,[{date:start,total:550,over:70}]);
 PP.soft=false;r=run();assert.equal(r.cnt,0);assert.deepEqual(r.overflow,[]);
});
test('a mixed test with no matching video does not block the book in video order',()=>{
 const {run,PP}=setup([['v',[['Dik',60],['Açı',60]]],['a',[['Açı',15],['Sarmal Testler',15],['Dik',12],['Dik',11]]]],
  {wv:1,ws:1,days:new Set([5]),soft:true,bookOrder:'video'});
 let r=run();assert.deepEqual(r.days[start].b.a.map(x=>x.k),['a#2','a#3','a#0']);
 assert.deepEqual(r.b[0].unmatched.map(x=>x.name),['a#1']);assert.equal(r.b[0].waiting,0);
 PP.bookOrder='book';r=run();assert.deepEqual(r.days[start].b.a.map(x=>x.k),['a#0']);assert.equal(r.b[0].waiting,3);
});
test('the actual Kenan Kara + Bilgi Sarmal + Orijinal catalog keeps tests scheduled in early February',()=>{
 const all=JSON.parse(fs.readFileSync(path.join(__dirname,'../sources_all.json'),'utf8'));
 const ids={v:'geo-v',a:'geo-bs-2027',b:'geo-or-2027'};
 const list=Object.entries(ids).map(([id,key])=>[id,all.find(s=>s.id===key).items.map(row=>[row[0],id==='v'?row[3]/60:row[3]*1.4])]);
 const done=Object.fromEntries(Array.from({length:10},(_,i)=>['done'+i,{date:'2026-12-10',done:true,dk:1,refs:['v#'+i]}]));
 const {run,ctx,PP}=setup(list,{wv:16,ws:16,bookOrder:'book',soft:false},{},{...done,mock:{date:start,dk:165}});
 const map=vm.runInNewContext(html.slice(html.indexOf('const MUF='),html.indexOf('const GORD='))+';MUF["TYT-AYT Geometri"]');
 ctx.MK.g={};map.forEach(([name,aliases],i)=>[name,...(aliases||[])].forEach(n=>(ctx.MK.g[n]||=[]).push(i)));
 const keys=['2027-02-06','2027-02-07','2027-02-13','2027-02-14'];
 const count=(r,k)=>Object.values(r.days[k]?.b||{}).flat().length;
 const old=run();
 PP.bookOrder='video';PP.soft=true;const r=run();
 assert(r.b.every(x=>x.n>100));assert(r.b.some(x=>x.unmatched.some(y=>y.topic==='Sarmal Testler')));
 assert(count(r,keys[0])+count(r,keys[1])>0 && count(r,keys[2])+count(r,keys[3])>0,keys.map(k=>[k,count(r,k)]));
 assert(keys.reduce((sum,k)=>sum+count(r,k),0)>keys.reduce((sum,k)=>sum+count(old,k),0));
 assert(r.overflow.every(x=>x.total>480));
});
test('hours mode calculates finish from selected days and hours, not the entered week count',()=>{
 const topics=Array.from({length:8},(_,i)=>['Konu '+i,60]);
 const {run,PP}=setup([['v',topics],['a',topics]],{wv:1,ws:1,mode:'hours',hourMin:120,hourGoal:120,hourMax:120,soft:true,bookOrder:'video'});
 let r=run();assert.equal(r.hours.weeks,4);assert.equal(r.hours.date,'2027-01-03');assert(r.hours.full);
 for(const d of Object.keys(r.days))assert.equal(r.days[d].m,120);
 Object.assign(PP,{hourMin:240,hourGoal:240,hourMax:240});r=run();
 assert.equal(r.hours.weeks,2);assert.equal(r.hours.date,'2026-12-20');
 PP.days=new Set([5]);r=run();assert.equal(r.hours.weeks,4);assert.equal(r.hours.date,'2027-01-02');
});
test('flex accepts a whole item when at risk of a short day, but counts existing work and never exceeds flex max',()=>{
 const {run}=setup([['v',[['Dik',375]]],['a',[['Dik',20]]]],
  {mode:'hours',hourMin:240,hourGoal:360,hourMax:390,soft:true,bookOrder:'video'},{},{tyt:{date:start,dk:40}});
 const r=run();assert(!r.days[start]);assert.equal(r.days[sun].m,375);
 assert.equal(r.hours.extra[0].date,sun);assert.equal(r.hours.low[0].date,sat2);
 assert(r.hours.full);for(const d of Object.keys(r.days))assert(r.days[d].m+(r.ex[d]||0)<=390);
});
test('calendar forecast is explicitly incomplete when topics have no matching video',()=>{
 const {run}=setup([['v',[['Dik',60]]],['a',[['Dik',30],['Farklı konu',10]]]],
  {mode:'hours',hourMin:240,hourGoal:360,hourMax:390,soft:true,bookOrder:'video'});
 const r=run();assert.equal(r.hours.date,start);assert.equal(r.hours.full,false);assert.equal(r.b[0].unmatched.length,1);
});
test('hidden 2026 lessons fill only topics not started in the selected live campaign',()=>{
 const list=[['geo-v',[['Dik',10]]],['geo-kenan-fallback-2026',[['Dik',11],['Katı Cisimler',40],['Katı Cisimler',45]]],['a',[['Katı Cisimler',15]]]];
 const cfg={v:'geo-v',sb:new Set(['a']),days:new Set([5]),wv:1,ws:1,bookOrder:'video',soft:true};
 let {run}=setup(list,cfg);let r=run();
 assert.equal(r.fallback,2);
 assert.deepEqual(r.days[start].v.map(it=>it.k),['geo-v#0','geo-kenan-fallback-2026#1','geo-kenan-fallback-2026#2']);
 assert.deepEqual(r.days[start].b.a.map(it=>it.k),['a#0']);
 const started=[['geo-v',[['Dik',10],['Katı Cisimler',30]]],...list.slice(1)];
 ({run}=setup(started,cfg));r=run();
 assert.equal(r.fallback,0);assert.deepEqual(r.days[start].v.map(it=>it.k),['geo-v#0','geo-v#1']);
 const ordinary=[['v',[['Dik',10]]],...list.slice(1)];
 ({run}=setup(ordinary,{...cfg,v:'v'}));r=run();
 assert.equal(r.fallback,0);assert.equal(r.b[0].unmatched.length,1);
});
test('the completed playlist archive contains only the 16 missing solids lessons and is hidden',()=>{
 const all=JSON.parse(fs.readFileSync(path.join(__dirname,'../sources_all.json'),'utf8'));
 const main=all.find(s=>s.id==='geo-v'),old=all.find(s=>s.id==='geo-kenan-fallback-2026');
 assert(old.hidden);assert.equal(old.playlist,'PLHOH0vOSZTZPP_GPOcAPdjSL0Z4PoRstw');
 assert.equal(old.items.length,16);
 assert(old.items.every(r=>r[0]==='Katı Cisimler'&&r[3]>0&&!main.items.some(x=>x[4]===r[4])));
});
test('new-plan scope adds five hours even with a full existing day while total-day scope preserves old behavior',()=>{
 const list=[['v',Array.from({length:5},()=>['Dik',75])],['a',[['Dik',30]]]];
 const {run,PP}=setup(list,{start:sun,days:new Set([6]),mode:'hours',hourScope:'added',hourMin:300,hourGoal:300,hourMax:300,soft:false,bookOrder:'video'},
  {},{already:{date:sun,dk:285}});
 let r=run();
 assert.equal(r.hours.scope,'added');assert.equal(r.days[sun].m,300);
 assert.deepEqual(r.overflow[0],{date:sun,total:585,over:105});
 PP.hourScope='total';Object.assign(PP,{hourMin:360,hourGoal:360,hourMax:360});r=run();
 assert.equal(r.hours.scope,'total');assert.equal(r.days[sun].m,75);assert.equal(r.overflow.length,0);
 PP.hourScope='added';r=run();
 assert(r.days[sun].m<=360);assert(r.days[sun].m>75);
});
test('per-plan speed changes only video duration and expected finish, not existing tasks or global speed',()=>{
 const {run,PP,S}=setup([['v',[['Dik',180]]],['a',[['Dik',60]]]],{days:new Set([5]),mode:'hours',hourScope:'added',hourMin:180,hourGoal:180,hourMax:180,soft:true,bookOrder:'video',speed:1});
 let r=run();assert.equal(r.v.min,180);assert.equal(r.b[0].min,60);assert.equal(r.hours.weeks,2);
 PP.speed=1.5;r=run();assert.equal(r.speed,1.5);assert.equal(r.v.min,120);assert.equal(r.b[0].min,60);assert.equal(r.hours.weeks,1);assert.equal(S.speed,1);
});
test('saving a video task keeps its chosen speed without updating the default',()=>{
 const {ctx,S}=setup([['v',[['Dik',90]]],['a',[['Dik',20]]]]);
 Object.assign(ctx,{uniq:a=>[...new Set(a)],uid:()=> 'test',nextOrder:()=>0,put(){}});
 vm.runInContext(html.slice(html.indexOf('function mkSrcTask('),html.indexOf('function examCoverage(')),ctx);
 const r=vm.runInContext("mkSrcTask('2026-12-12','video',SRC[0],[ITEM['v#0']],'pp-id',1.5)",ctx);
 assert.equal(r.dk,60);assert.equal(r.est,60);assert.equal(r.speed,1.5);assert.equal(S.speed,1);
 const normal=vm.runInContext("mkSrcTask('2026-12-12','video',SRC[0],[ITEM['v#0']])",ctx);
 assert.equal(normal.dk,90);assert.equal(normal.speed,1);
});
