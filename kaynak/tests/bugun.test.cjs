const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=source('cal.html');
const fragment=(a,b)=>{const i=html.indexOf(a);assert.ok(i>=0,a);return html.slice(i,html.indexOf(b,i))};
const line=start=>{const i=html.indexOf('\n'+start)+1;assert.ok(i>0,start);return html.slice(i,html.indexOf('\n',i))+'\n'};
const today='2026-12-17',addD=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),wdN=d=>(new Date(d).getUTCDay()+6)%7;
const G='AYT Matematik',F='AYT Fizik';
function setup(){
  const S={target:4,speed:1,off:6,weekTargets:{[G]:{'2026-12-14':300},[F]:{'2026-12-14':300}}},SRC=[],ITEM={},T={},D={},mem={};let n=0;
  for(const [id,ders,type] of [['mv','Matematik','video'],['ms','Matematik','sb'],['fv','Fizik','video']])
    SRC.push({id,name:id,type,exam:'AYT',ders,items:Array.from({length:20},()=>['Konu'])});
  for(const src of SRC)src.items.forEach((_,i)=>{const k=src.id+'#'+i;ITEM[k]={src,k,konu:'Konu',ad:k,min:20,sn:1200,soru:10}});
  const ctx=vm.createContext({S,T,D,SRC,ITEM,today,cur:today,addD,wdN,monday:d=>addD(d,-wdN(d)),IGN:null,LS:'t',SPLITS:{},CATS:{sb:'SB',video:'Video',ser:'Serbest',den:'Deneme'},
    console,localStorage:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v}},parse:d=>new Date(d),iso:d=>d.toISOString().slice(0,10),nice:String,esc:String,uid:()=>'k'+(++n),
    isMine:()=>true,usedSrc:()=>new Set(['mv','ms','fv']),km:()=>({}),soloItems:s=>s.items.map((_,i)=>ITEM[s.id+'#'+i]),plansOn:()=>[],itemMinS:it=>it.min,itemMin:it=>it.min,
    MK:{[G]:{Konu:[0]},[F]:{Konu:[0]}},MUF:{[G]:[['Konu']],[F]:[['Konu']]},doneDates:()=>({}),missMap:()=>({}),accMap:()=>({}),accLow:()=>false,pinOf:()=>null,pinRank:()=>new Map(),
    aixGroups:()=>[G,F],put(t){t.u=++n;T[t.id]=t},del(id){delete T[id]},closeSheet(){},render(){},buzz(){},toast(m){ctx.msg=m},trN:String,$:()=>null});
  const code=[line('const fmt='),line('const uniq='),line('function dkey('),line('const spent='),line('const clone='),line('const parUntouched='),line('function ignored('),
    fragment('const dayTasks=','function viewTasks('),fragment('function itemStatus(','function toast('),fragment('/* Paralel planda takvim yükü','function parPlan('),fragment('function sameTaskSeries(','function inferSeriesDays('),
    fragment('function remFrac(','/* taşımadan önce sor'),line('function nextOrder('),
    'function mkSrcTask(d,cat,s,its){const t={id:uid(),date:d,cat,done:false,exam:s.exam,ders:s.ders,kaynak:s.name,title:its[0].konu,refs:its.map(i=>i.k),dk:its.reduce((a,i)=>a+i.min,0),order:nextOrder(d)};put(t);return t}',
    source('coach.js'),source('weekly.js'),source('bugun.js'),'globalThis.B=DayBuild;'].join('\n');
  vm.runInContext(code,ctx);
  ctx.add=(id,date,o={})=>{const r=o.refs?.[0],s=r&&ITEM[r].src;return T[id]={id,date,cat:s?.type||'ser',exam:'AYT',ders:s?.ders||'Matematik',kaynak:s?.name||'',title:id,dk:20*(o.refs?.length||1),done:false,order:0,u:1,...o}};
  ctx.look=()=>JSON.stringify(Object.values(T).map(({u,...t})=>t).sort((a,b)=>a.id<b.id?-1:1));
  return ctx;
}
const ids=rows=>Array.from(rows,r=>r.id);
const on={late:true,fresh:true},taskOnly={late:true,fresh:false};
const one=min=>[{d:today,min}],week=(start,m=120)=>Array.from({length:6},(_,i)=>({d:addD(start,i),min:m}));
const plan=(c,days,o=on,off=[])=>{const p=c.B.suggest(days,o);return {p,f:c.B.final(p,days,new Set(off))}};
const apply=(c,days,o=on)=>{const {p,f}=plan(c,days,o);return c.B.apply(p,f,'makoc',days)};
const refsOf=r=>r.its?Array.from(r.its,i=>i.k):Array.from(r.t.refs||[]);
const places=p=>Object.fromEntries(Array.from(p.rows,r=>[r.id,r.to]));

test('tek gün: geçmişten kalan önce gelir, süre aşılmaz, boşluk hedefin gerisindeki derslerle dolar',()=>{
  const c=setup();c.add('eski',addD(today,-1),{refs:['mv#0']});c.add('bugun',today,{refs:['mv#1']});
  const {p,f}=plan(c,one(200));
  assert.deepEqual(ids(p.rows).slice(0,2),['eski','bugun']);
  assert.ok(f.min<=200&&f.min>=180,String(f.min));
  const used=new Set(Array.from(p.rows,r=>r.g));assert.ok(used.has(G)&&used.has(F));
  assert.equal(f.warn.length,0);
  const refs=Array.from(p.rows).flatMap(refsOf);assert.equal(new Set(refs).size,refs.length);
});
test('sabit görev yerinde kalır; sığmayan bugünkü iş taşınır, eski iş bekler; işaretlenen gününde kalır',()=>{
  const c=setup();c.add('yarim',today,{refs:['fv#0'],pact:5});c.add('a',today,{dk:50});c.add('b',today,{dk:60,order:1});c.add('eski',addD(today,-2),{dk:90});
  const {p,f}=plan(c,one(80),taskOnly);
  assert.deepEqual(ids(p.fixed),['yarim']);assert.deepEqual(ids(p.rows),['a']);
  assert.deepEqual(ids(f.moves),['b']);assert.ok(f.moves[0].to>today&&wdN(f.moves[0].to)!==6);
  assert.deepEqual(ids(p.wait),['eski']);
  const g=c.B.final(p,one(80),new Set(['a','b']));assert.deepEqual(ids(g.rows),['b']);assert.deepEqual(ids(g.moves),['a']);
});
test('aynı kaynakta önceki öğe sığmazsa sonraki de alınmaz',()=>{
  const c=setup();c.add('uzun',addD(today,-1),{refs:['mv#0'],dk:200});c.add('kisa',today,{refs:['mv#1'],dk:10});
  assert.deepEqual(ids(plan(c,one(60),taskOnly).p.rows),[]);
});
test('uygula ve geri al takvimi aynen eski hâline döndürür, yarım görevin bölünmesi de geri gelir',()=>{
  const c=setup();c.add('yarimEski',addD(today,-1),{refs:['mv#0','mv#1'],seen:['mv#0'],pact:15});c.add('a',today,{dk:30});c.add('b',today,{dk:200,order:1});
  const before=c.look();assert.equal(apply(c,one(120)),true);
  assert.equal(c.T.yarimEski.date,today);assert.ok(Object.values(c.T).some(t=>t.done&&t.date===addD(today,-1)));
  assert.notEqual(c.look(),before);
  c.B.undo();assert.equal(c.look(),before);
  c.B.undo();assert.match(c.msg,/yok/);
});
test('geri alma, sonradan çalışılan görevlere dokunmaz; art arda kurulumlar sırayla geri alınır',()=>{
  const c=setup();c.add('a',addD(today,-1),{dk:30});c.add('b',addD(today,-1),{dk:30,order:1});
  apply(c,one(120),taskOnly);const mid=c.look();apply(c,one(120));c.B.undo();assert.equal(c.look(),mid);
  c.T.a.done=true;c.T.a.actual=25;c.B.undo();
  assert.equal(c.T.a.date,today);assert.equal(c.T.a.done,true);assert.equal(c.T.b.date,addD(today,-1));assert.match(c.msg,/1 görev/);
});
test('öneri gösterildikten sonra görev değişirse uygulanmaz',()=>{
  const c=setup();c.add('a',addD(today,-1),{dk:30});const {p,f}=plan(c,one(120));c.T.a={...c.T.a,done:true};
  assert.equal(c.B.apply(p,f,'makoc',one(120)),false);
});
test('çok gün: süre aşılmaz, iki derse yayılır, kaynak sırası korunur',()=>{
  const c=setup(),days=week('2026-12-21'),{f}=plan(c,days);
  for(const {d,min} of days)assert.ok((f.load[d]||0)<=min&&f.load[d]>0,d);
  const first=new Set(Array.from(f.rows).filter(r=>r.to==='2026-12-21').map(r=>r.g));assert.ok(first.has(G)&&first.has(F));
  for(const id of ['mv','ms','fv']){const k=Array.from(f.rows).flatMap(refsOf).filter(k=>k.startsWith(id+'#')).map(k=>+k.split('#')[1]);assert.deepEqual(k,k.map((_,i)=>i))}
  assert.equal(f.warn.length,0);
});
test('yalnızca seçilen günlere dokunulur; aradaki günün görevi yerinde kalır ve sıra onunla birlikte korunur',()=>{
  const c=setup();c.add('sali','2026-12-22',{refs:['mv#0']});c.add('cuma','2026-12-25',{dk:200});
  const days=[{d:'2026-12-21',min:120},{d:'2026-12-23',min:120}],{p,f}=plan(c,days);
  assert.deepEqual([...new Set(Array.from(f.rows,r=>r.to))].sort(),['2026-12-21','2026-12-23']);
  assert.ok(!ids(p.rows).includes('sali')&&!ids(f.moves).includes('cuma'));
  const mv=Array.from(f.rows).filter(r=>refsOf(r).some(k=>k.startsWith('mv#')));assert.ok(mv.length&&mv.every(r=>r.to==='2026-12-23'));
});
test('telafi gününe yeni iş konmaz, izin verilirse konur; kalan iş her durumda girer',()=>{
  const c=setup();c.add('eski',addD(today,-1),{dk:30});const days=[{d:'2026-12-20',min:120}];
  assert.deepEqual(ids(plan(c,days).p.rows),['eski']);assert.ok(plan(c,days,{...on,offFresh:true}).p.rows.length>1);
});
test('haftalık hedef küçükse günlere yayılır, ilk günlere yığılmaz',()=>{
  const c=setup();c.S.weekTargets={[G]:{'2026-12-14':180},[F]:{'2026-12-14':180}};const {f}=plan(c,week('2026-12-21',240));
  assert.ok(f.load['2026-12-26']>0);assert.ok(Object.values(f.load).every(m=>m<=120),JSON.stringify(f.load));
});
test('planlı görev gününde kalır; geçmişten kalan ilk güne girer; sığmayan sonraki seçili güne gider',()=>{
  const c=setup();c.add('eski',addD(today,-1),{dk:50});c.add('sali','2026-12-22',{dk:60});c.add('rutin','2026-12-23',{dk:30,rid:'x'});c.add('dolu','2026-12-24',{dk:100});c.add('tasan','2026-12-24',{dk:100,order:1});
  const days=week('2026-12-21'),{p}=plan(c,days,taskOnly);
  assert.deepEqual(places(p),{eski:'2026-12-21',sali:'2026-12-22',dolu:'2026-12-24',tasan:'2026-12-25'});assert.deepEqual(ids(p.fixed),['rutin']);
  assert.equal(c.B.final(p,days,new Set(['tasan'])).load['2026-12-24'],200);
});
test('çok günlük program geri alınınca takvim aynen döner; son günü geçene kadar geri alınabilir',()=>{
  const c=setup();c.add('eski',addD(today,-1),{refs:['mv#0','mv#1'],seen:['mv#0'],pact:10});c.add('sali','2026-12-22',{dk:60});
  const before=c.look(),days=week('2026-12-21');
  apply(c,days);assert.ok(Object.values(c.T).length>8);c.B.undo();assert.equal(c.look(),before);
  apply(c,days);c.today='2026-12-23';c.B.undo();assert.equal(c.look(),before);
  c.today=today;apply(c,days);c.today='2026-12-28';c.B.undo();assert.match(c.msg,/yok/);
});
test('haftalık hedef yoksa süre yine dolar',()=>{
  const c=setup();c.S.weekTargets={};assert.ok(plan(c,week('2026-12-21')).f.min>=600);assert.ok(plan(c,one(200)).f.min>=180);
});
test('yapay zekâ cevabı: düz metin, akıllı tırnak ve son kutu okunur; kendi metni ve yarım cevap reddedilir',()=>{
  const {B}=setup(),read=x=>JSON.parse(JSON.stringify(B.readAnswer(x,one(60)))),j='{"makoc":"program","gunler":{"2026-12-18":["b"],"2026-12-17":["a","kod=ms#1","a",]}}',want=[['2026-12-17',['a','ms#1']],['2026-12-18',['b']]];
  assert.deepEqual(read('Plan\n```json\n'+j+'\n```\nKolay gelsin'),want);assert.deepEqual(read(j.replace(/"/g,'”')),want);
  assert.deepEqual(read('{"gunler":{"2026-12-17":["x"]}} yerine {"gunler":{"2026-12-17":["y"]}}'),[[today,['y']]]);
  assert.deepEqual(read('{"gunler":[{"gun":"2026-12-17","isler":["a"]}]}'),[[today,['a']]]);assert.deepEqual(read('{"isler":["a"]}'),[[today,['a']]]);
  assert.throws(()=>read('=== MAKOÇ VERİSİ ==='+j),/gönderdiğin metin/);assert.throws(()=>read('{"gunler":{"2026-12-17":["a","b'),/yarım kalmış/);
  assert.throws(()=>read('Merhaba'),/bulunamadı/);assert.throws(()=>read('{"gunler":{"2026-12-17":[]}}'),/hiç iş/);assert.throws(()=>read(' '),/boş/);
});
test('yapay zekâ programı günlere yerleşir; geçersiz kod ve seçilmeyen gün alınmaz, yazılmayan planlı iş sonraki güne geçer',()=>{
  const c=setup();c.add('a',today,{dk:30});c.add('eski',addD(today,-3),{dk:30});c.add('bitti',today,{dk:30,done:true});c.add('ileri',addD(today,2),{refs:['fv#0']});
  const days=[{d:today,min:120},{d:addD(today,1),min:120}],ans={gunler:{[today]:['eski','mv#0','mv#1','yok#1','bitti','fv#0','constructor'],[addD(today,1)]:['mv#0','ms#0'],'2027-01-03':['fv#1']}};
  const p=c.B.fromAI(JSON.stringify(ans,null,1),days),f=c.B.final(p,days,new Set());
  assert.deepEqual(places(p),{eski:today,'mv#0':today,'ms#0':addD(today,1)});assert.equal(p.rows[1].its.length,2);
  assert.deepEqual(Array.from(p.bad,b=>b.c),['yok#1','bitti','fv#0','constructor','2027-01-03']);
  assert.deepEqual(ids(f.moves),['a']);assert.ok(f.moves[0].to>addD(today,1));
  const skip=c.B.fromAI('{"gunler":{"2026-12-17":["mv#4"]}}',one(60));assert.ok(c.B.final(skip,one(60),new Set()).warn.length>0);
});
test('yeni işler yalnızca kitaplıktan seçilir: Makoç önerisi ve yapay zekâ cevabı',()=>{
  const c=setup();c.isMine=s=>s.id!=='mv';c.S.trackSources={[G]:['mv']};
  const refs=Array.from(plan(c,one(240)).p.rows).flatMap(refsOf);
  assert.ok(refs.some(r=>r.startsWith('ms#'))&&!refs.some(r=>r.startsWith('mv#')),refs.join());
  c.add('eski',addD(today,-1),{refs:['mv#0']});
  const r=c.B.fromAI('{"makoc":"program","gunler":{"'+today+'":["eski","mv#1","ms#0"]}}',one(200));
  assert.deepEqual(ids(r.rows),['eski','ms#0']); // Takvimde zaten olan görev alınır.
  assert.deepEqual(Array.from(r.bad,b=>b.why),['kitaplığında yok']);
});
test('atlanan video kaynağı kilitlemez: gelecek hafta önce o gelir, sonrakiler sırayla devam eder',()=>{
  const c=setup();c.S.weekTargets={[G]:{'2026-12-21':600}};
  c.add('biten',addD(today,-1),{refs:['mv#0','mv#1'],done:true,finishedOn:addD(today,-1)});c.add('ileri',today,{refs:['mv#3','mv#4']});
  const {p,f}=plan(c,week('2026-12-21',240));
  const videos=Array.from(p.rows).filter(r=>r.cat==='video').flatMap(refsOf);
  assert.equal(videos[0],'mv#2');assert.ok(videos.includes('mv#5'));assert.deepEqual(videos,[...videos].sort((a,b)=>a.split('#')[1]-b.split('#')[1]));
  assert.match(Array.from(p.rows).find(r=>refsOf(r).includes('mv#2')).why,/atlanmıştı/);assert.equal(f.warn.length,0);
  // Bugünün programında da aynı: 3. ve 4. bugün, atlanan video onların ardından gelebilir.
  const t=plan(c,[{d:today,min:240}]);assert.ok(Array.from(t.p.rows).flatMap(refsOf).includes('mv#2'));
});
test('denetim: geçmişte bitmeden kalan test yeni haftanın videosunu engellemez, ileri tarihli test uyarır',()=>{
  const c=setup();c.add('eskiTest',addD(today,-3),{refs:['ms#0']});
  const check=()=>Array.from(c.checkCoachPlan([{ref:'mv#0',date:addD(today,4),minutes:20}],0,{limit:false}).problems);
  assert.deepEqual(check(),[]);
  c.T.eskiTest.date=addD(today,5);assert.deepEqual(check(),[]);
  const late=Array.from(c.checkCoachPlan([{ref:'mv#0',date:addD(today,6),minutes:20},{ref:'fv#0',date:today,minutes:20}],0,{limit:false}).problems);
  assert.ok(late.some(x=>/Testten önce/.test(x)));
});
