const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const source=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),html=source('cal.html');
const part=(a,b)=>{const i=html.indexOf(a);assert.ok(i>=0,a);const j=html.indexOf(b,i+a.length);assert.ok(j>0,b);return html.slice(i,j)};
const line=s=>part(s,'\n')+'\n';
const today='2026-12-23',g='AYT Matematik'; // çarşamba
const addD=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),wdN=d=>(new Date(d).getUTCDay()+6)%7;
function setup(){
  const src=(id,type,items,o={})=>({id,name:id,type,exam:'AYT',ders:'Matematik',items,...o});
  const SRC=[src('eyup','video',[['Polinomlar','1'],['Polinomlar','2'],['Türev','3']]),src('soner','video',[['Polinomlar','1']]),
    src('kitap','sb',[['Polinomlar','T1'],['Türev','T2']]),src('baska','sb',[['Polinomlar','T1']])];
  const ITEM={};SRC.forEach(s=>s.items.forEach((r,i)=>ITEM[s.id+'#'+i]={k:s.id+'#'+i,src:s,konu:r[0],ad:r[1],soru:s.type==='sb'?10:0}));
  const ui={},c=vm.createContext({S:{off:6,target:8},T:{},SRC,ITEM,today,cur:today,addD,wdN,ui,
    MUF:{[g]:[['Polinomlar'],['Türev']]},MK:{[g]:{Polinomlar:[0],Türev:[1]}},km:()=>({}),
    parVideoItems:s=>s.items.map((_,i)=>ITEM[s.id+'#'+i]),kwE:()=>0,KW:{},accMap:()=>({}),araOf:()=>[1,7,30],coachDays:()=>0,
    saveTogether:f=>f(),buzz(){},render(){},toast:(msg,undo)=>{ui.msg=msg;ui.undo=undo},put:t=>{c.T[t.id]=t},
    moveTo:(t,d)=>{const o=t.date;t.date=d;return o},unmove:(t,o)=>{t.date=o}});
  vm.runInContext(line('function doneDates(')+part('const topicBuckets=','function srcDone(')+line('function usedSrc(')+line('const isMine=')+
    part('const hasLib=','function prioList(')+part('function revState(','function setRev(')+line('const revLate=')+line('function rqList(')+part('function shiftDays(','function openWeekTargets(')+
    ';Object.assign(globalThis,{konuStat,progG,revState,revLate,rqList,shiftDays})',c);
  c.done=(id,refs,date=addD(today,-3))=>{c.T[id]={id,done:true,date,refs}};
  return c;
}
test('ikinci video listesi izlenmese de konu bir liste ve bir soru bankasıyla tamamlanır',()=>{
  const c=setup();c.done('v',['eyup#0','eyup#1']);
  assert.equal(c.konuStat(g)[0].v.on,true);assert.ok(!c.konuStat(g)[0].t.on);
  c.done('t',['kitap#0'],addD(today,-1));
  assert.deepEqual([c.konuStat(g)[0].t.on,c.konuStat(g)[0].t.date],[true,addD(today,-1)]);
  assert.ok(!c.konuStat(g)[1].t.on);
  const yarim=setup();yarim.done('v',['eyup#0']);yarim.done('t',['kitap#0']);
  assert.ok(!yarim.konuStat(g)[0].t.on,'yarım liste konuyu bitirmez');
});
test('ilerleme toplamları yalnız kitaplıktaki kaynakları sayar, boş kitaplıkta hepsini',()=>{
  const c=setup(),oran=()=>{const p=c.progG(g,{},{}, {});return [p.V[1],p.Q[1]]};
  assert.deepEqual(oran(),[4,20+10]);
  c.done('v',['eyup#0']);c.S.kit={kitap:1};
  assert.deepEqual(oran(),[3,20]);
});
test('günü geçen tekrar görevi programda sayılmaz',()=>{
  const c=setup(),index=t=>({reviews:new Map([[g+'|Polinomlar',t]]),misses:new Map()});
  const t={id:'r',date:addD(today,-2),done:false,rev:{g,k:'Polinomlar',s:0}};c.T.r=t;
  assert.equal(c.revState(g,'Polinomlar',addD(today,-5),index([t])).plan,null);
  assert.equal(c.revLate(g,'Polinomlar',0),t);
  t.date=today;
  assert.equal(c.revState(g,'Polinomlar',addD(today,-5),index([t])).plan,today);
  assert.equal(c.revLate(g,'Polinomlar',0),undefined);
  c.S.rq={[g]:{Türev:addD(today,-4)}};c.T.q={id:'q',date:addD(today,-1),done:false,rev:{g,k:'Türev',s:'rq'}};
  assert.equal(c.rqList()[0].plan,null);
});
test('Günleri kaydır telafi gününü atlar, rutine ve geçmişe dokunmaz, geri alınır',()=>{
  const c=setup(),add=(id,date,order,o={})=>c.T[id]={id,date,order,done:false,...o};
  add('eski',addD(today,-1),0);add('a',today,0);add('b',today,1);add('cmt','2026-12-26',0);add('rutin',today,2,{rid:'r'});add('biten',today,3,{done:true});
  const once=structuredClone(c.T);c.shiftDays(today);
  assert.deepEqual(['eski','a','b','cmt','rutin','biten'].map(i=>c.T[i].date),[addD(today,-1),'2026-12-24','2026-12-24','2026-12-28',today,today]);
  c.ui.undo();assert.deepEqual(structuredClone(c.T),once);
});
test('boş telafi günü seriyi bozmaz, başka boş gün bozar',()=>{
  const seri=works=>{const el={},c=vm.createContext({S:{off:6},today,addD,wdN,YKS0:'2027-06-19',parse:d=>new Date(d),MN:Array(12).fill('Ay'),monday:d=>addD(d,-wdN(d)),
      $:()=>el,Visual:{icon:()=>''},esc:String,nf1:String,dayWork:()=>Object.fromEntries(works.map(d=>[d,60]))});
    vm.runInContext(part('function renderHead(){','let _dprev=')+'renderHead()',c);return +el.innerHTML.match(/<b class="num">(\d+)<\/b><small>gün seri/)[1]};
  const gun=n=>addD('2026-12-23',-n); // 20 Aralık pazar
  assert.equal(seri([0,1,2,4,5].map(gun)),5);
  assert.equal(seri([0,1,2,3,4].map(gun)),5);
  assert.equal(seri([0,2,3].map(gun)),1);
});
test('silinen görevin izi öbür cihazdaki kopyayı kaldırır, sonradan kaydedileni korur',()=>{
  const c=vm.createContext({S:{},T:{},DIRTY:{p:{},d:{}},early:{},col:null,setTimer:0,clearTimeout(){},setTimeout:()=>1,pushS(){}});
  vm.runInContext(part('const GONE_MAX=','function removeTask(')+';Object.assign(globalThis,{markGone,applyGone,GONE_MAX})',c);
  c.markGone('a',100);c.markGone('b',100);c.markGone('c',100);
  c.T={a:{id:'a',u:90},b:{id:'b',u:120},c:{id:'c',u:90},d:{id:'d',u:1}};c.DIRTY.p.c=95;
  assert.equal(c.applyGone(),1);
  assert.deepEqual(Object.keys(c.T),['b','c','d'],'yeniden kaydedilen ve gönderilmeyi bekleyen görev kalır');
  for(let i=0;i<c.GONE_MAX+50;i++)c.markGone('x'+i,1000+i);
  const kept=Object.keys(c.S.gone);
  assert.equal(kept.length,c.GONE_MAX);assert.ok(!kept.includes('a')&&!kept.includes('x49')&&kept.includes('x50'),'en eski izler düşer');
});
test('Makonu menüsünün kimlikleri ana sayfadakilerle çakışmaz',()=>{
  const ids=s=>[...s.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1]),menu=source('makonu.js').match(/root\.innerHTML=`<div id="[\s\S]*?`;/)[0];
  const page=new Set(ids(part('<div class="wrap">','<script>')));
  assert.deepEqual(ids(menu).filter(i=>page.has(i)),[]);
});
