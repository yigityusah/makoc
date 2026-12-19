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
const on={late:true,fresh:true};

test('geçmişten kalan önce gelir, süre aşılmaz, boşluk hedefin gerisindeki derslerle dolar',()=>{
  const c=setup();c.add('eski',addD(today,-1),{refs:['mv#0']});c.add('bugun',today,{refs:['mv#1']});
  const p=c.B.suggest(200,on),f=c.B.final(p,new Set());
  assert.deepEqual(ids(p.rows).slice(0,2),['eski','bugun']);
  assert.ok(f.min<=200&&f.min>180-1,String(f.min));
  const used=new Set(Array.from(p.rows,r=>r.g));assert.ok(used.has(G)&&used.has(F));
  assert.equal(f.warn.length,0);
  const refs=Array.from(p.rows).flatMap(r=>r.its?Array.from(r.its,i=>i.k):Array.from(r.t.refs));
  assert.equal(new Set(refs).size,refs.length);
});
test('sabit görev yerinde kalır; sığmayan bugünkü iş taşınır, eski iş bekler',()=>{
  const c=setup();c.add('yarim',today,{refs:['fv#0'],pact:5});c.add('a',today,{dk:50});c.add('b',today,{dk:60,order:1});c.add('eski',addD(today,-2),{dk:90});
  const p=c.B.suggest(80,{late:true,fresh:false}),f=c.B.final(p,new Set());
  assert.deepEqual(ids(p.fixed),['yarim']);assert.deepEqual(ids(p.rows),['a']);
  assert.deepEqual(ids(f.moves),['b']);assert.ok(f.moves[0].to>today&&wdN(f.moves[0].to)!==6);
  assert.deepEqual(ids(p.wait),['eski']);
});
test('aynı kaynakta önceki öğe sığmazsa sonraki de bugüne alınmaz',()=>{
  const c=setup();c.add('uzun',addD(today,-1),{refs:['mv#0'],dk:200});c.add('kisa',today,{refs:['mv#1'],dk:10});
  assert.deepEqual(ids(c.B.suggest(60,{late:true,fresh:false}).rows),[]);
});
test('uygula ve geri al takvimi aynen eski hâline döndürür, yarım görevin bölünmesi de geri gelir',()=>{
  const c=setup();c.add('yarimEski',addD(today,-1),{refs:['mv#0','mv#1'],seen:['mv#0'],pact:15});c.add('a',today,{dk:30});c.add('b',today,{dk:200,order:1});
  const before=c.look(),p=c.B.suggest(120,on),f=c.B.final(p,new Set());
  assert.equal(c.B.apply(p,f,'makoc'),true);
  assert.equal(c.T.yarimEski.date,today);assert.ok(Object.values(c.T).some(t=>t.done&&t.date===addD(today,-1)));
  assert.notEqual(c.look(),before);
  c.B.undo();assert.equal(c.look(),before);
  c.B.undo();assert.match(c.msg,/yok/);
});
test('geri alma, sonradan çalışılan görevlere dokunmaz; art arda kurulumlar sırayla geri alınır',()=>{
  const c=setup();c.add('a',addD(today,-1),{dk:30});c.add('b',addD(today,-1),{dk:30,order:1});
  const run=o=>{const p=c.B.suggest(120,o);return c.B.apply(p,c.B.final(p,new Set()),'makoc')};
  run({late:true,fresh:false});const mid=c.look();run(on);c.B.undo();assert.equal(c.look(),mid);
  c.T.a.done=true;c.T.a.actual=25;c.B.undo();
  assert.equal(c.T.a.date,today);assert.equal(c.T.a.done,true);assert.equal(c.T.b.date,addD(today,-1));assert.match(c.msg,/1 görev/);
});
test('öneri gösterildikten sonra görev değişirse uygulanmaz',()=>{
  const c=setup();c.add('a',addD(today,-1),{dk:30});
  const p=c.B.suggest(120,on),f=c.B.final(p,new Set());c.T.a={...c.T.a,done:true};
  assert.equal(c.B.apply(p,f,'makoc'),false);
});
test('yapay zekâ cevabı: düz metin, akıllı tırnak ve son kutu okunur; kendi metni ve yarım cevap reddedilir',()=>{
  const {B}=setup(),j='{"makoc":"bugun","gun":"2026-12-17","isler":["a","kod=ms#1","a",]}';
  assert.deepEqual(Array.from(B.readAnswer('Plan\n```json\n'+j+'\n```\nKolay gelsin').codes),['a','ms#1']);
  assert.deepEqual(Array.from(B.readAnswer(j.replace(/"/g,'”')).codes),['a','ms#1']);
  assert.deepEqual(Array.from(B.readAnswer('{"isler":["x"]} sonra {"isler":["y"]}').codes),['y']);
  assert.throws(()=>B.readAnswer('=== MAKOÇ GÜN VERİSİ ==='+j),/gönderdiğin metin/);
  assert.throws(()=>B.readAnswer('{"isler":["a","b'),/bulunamadı/);
  assert.throws(()=>B.readAnswer('{"isler":[]}'),/hiç iş/);
  assert.throws(()=>B.readAnswer(' '),/boş/);
});
test('yapay zekâ listesi: sıra korunur, ardışık testler birleşir, geçersiz kodlar alınmaz, seçilmeyen bugünkü iş taşınır',()=>{
  const c=setup();c.add('a',today,{dk:30});c.add('eski',addD(today,-3),{dk:30});c.add('bitti',today,{dk:30,done:true});c.add('ileri',addD(today,2),{refs:['fv#0']});
  const p=c.B.fromAI(JSON.stringify({gun:today,isler:['eski','mv#0','mv#1','yok#1','bitti','fv#0','constructor']})),f=c.B.final(p,new Set());
  assert.deepEqual(ids(p.rows),['eski','mv#0']);assert.equal(p.rows[1].its.length,2);
  assert.deepEqual(Array.from(p.bad,b=>b.c),['yok#1','bitti','fv#0','constructor']);
  assert.deepEqual(ids(f.moves),['a']);
  const atla=c.B.fromAI('{"isler":["mv#4"]}');assert.ok(c.B.final(atla,new Set()).warn.length>0);
});
