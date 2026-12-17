const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>require('node:fs').readFileSync(require('node:path').join(__dirname,'..',p),'utf8');
const html=read('cal.html');
const today='2026-12-16',start='2026-12-14',g='AYT Matematik';
const addD=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const monday=d=>addD(d,-((new Date(d).getUTCDay()+6)%7));
const done=(day,r,actual)=>({exam:'AYT',ders:'Matematik',cat:'sb',refs:[r],done:true,date:day,finishedOn:day,actual});
function context(){
  const S={speed:1.5,weekTargets:{[g]:{[start]:300}}};
  const src={id:'mat',type:'sb',exam:'AYT',ders:'Matematik',items:[300,500,400,1800].map((n,i)=>({k:'r'+i,n}))};
  const c={today,S,addD,monday,T:{},SRC:[src],usedSrc:()=>new Set(),isMine:()=>true,soloItems:s=>s.items,
    itemMin:(it,speed,raw)=>raw?it.n:2*it.n,itemMinS:it=>2*it.n,fmt:String,esc:String,dcolor:()=>'red',parse:d=>new Date(d),itemStatus:()=>({})};
  vm.createContext(c);
  vm.runInContext(html.match(/function dkey\(t\)[^\n]+/)[0]+ '\n'+read('weekly.js')+';this.w=StudyWeek',c);
  return c;
}
test('Plan ve bitiş haftası ayrı, yarım iş bir kez sayılır',()=>{
  const {w}=context(),list=[{...done(start,'r',45),date:'2026-12-13',dk:30},{date:start,pact:15,dk:60},{date:start,cat:'gd',exam:'TYT',done:true,actual:20,dk:30}];
  const a=w.summary(list,start),b=w.summary(list,'2026-12-07');
  assert.equal(a.total,80);assert.equal(a.by[g].d,45);assert.equal(a.by[g].p,0);assert.equal(b.by[g].p,30);
  assert.equal(b.total,0);assert.equal(a.by['TYT Deneme'].d,20);assert.equal(a.by['Diğer'].d,15);
});
test('Haftalık hedef geçmişi korunur, değiştirilebilir ve sıfırlanabilir',()=>{
  const {w,S}=context();
  S.weekTargets[g]['2026-12-28']=0;
  assert.equal(w.goal(g,'2026-12-07'),0);assert.equal(w.goal(g,'2026-12-21'),300);
  assert.equal(w.goal(g,'2027-01-04'),0);
});
test('Tekrar, deneme ve kopya süreleri tempoyu şişirmez. Ham tempo 265, 1800 dk iş için 48 gün',()=>{
  const {w,SRC}=context(),a=[done('2026-11-16','r0',450),done('2026-11-23','r1',650),done('2026-11-30','r2',700),
    done('2026-12-08','r2',300),{...done('2026-12-10','r0',240),rev:{}},done(today,'r1',100)];
  const v=w.forecast(g,[...SRC,...SRC],a,{r0:{done:true},r1:{done:true},r2:{done:true}});
  assert.equal(v.items,4);assert.equal(v.rate,265);assert.equal(v.rawLeft,1800);assert.equal(v.at,'2027-02-02');
  assert.equal(v.average,585);assert.equal(v.left,3600);assert.equal(v.targetAt,addD(today,84));
});
test('Tek hafta, durmuş ilerleme, önceden tamamlanmış veya süresiz kaynak tarih üretmez',()=>{
  const {w,SRC,S}=context();
  assert.equal(w.pace([0,0,0,600]),0);assert.equal(w.pace([200,200,0,0]),0);
  assert.equal(w.pace([0,0,20,900]),20);
  S.pre={r1:1};const a=[done('2026-12-07','r0',50),done('2026-11-30','r1',40)];
  const v=w.forecast(g,SRC,a,{r0:{done:true},r1:{done:true}});
  assert.equal(v.at,'');assert.ok(v.targetAt);
  SRC[0].items[3].n=0;assert.equal(w.forecast(g,SRC,a,{}).targetAt,'');
});
test('Ders kartında seçilen kaynaklar ve hedef senaryosu görünür',()=>{
  const {w,S,SRC}=context();const stats=w.summary([],start);
  assert.match(w.draw(start,stats).html,/Güncel hedefin tamamını/);
  S.trackSources={[g]:[]};
  assert.match(w.draw(start,stats).html,/Bitiş için kaynak seç/);
  assert.equal(w.library(g,SRC,new Set()).selected.length,0);
});
test('Gerçek Makoç kataloğunda ham ve kişisel süreler hesaplanır',()=>{
  const c=context();
  const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
  vm.runInContext('const SRC='+read('sources_all.json')+';'+part('const DEF=','const CATS=')+
    'Object.assign(S,DEF);'+part('const ITEM={};','/* Public append-only')+
    part('const perQ=','const itemMin=')+html.match(/const itemMin=.+/)[0]+
    part('let _spd=null;','const MUF=')+html.match(/const itemMinS=.+/)[0]+
    html.match(/function soloItems\(s\).+/)[0]+part('const GEO_FALLBACK_ID=','function parExisting(')+
    'this.books=SRC.filter(s=>s.exam==="AYT"&&s.ders==="Matematik"&&s.type==="sb");',c);
  assert.ok(c.books.length>0);
  const v=c.w.forecast(g,c.books,[],{});assert.ok(v.left>0);assert.ok(v.count>0);
});
test('Hedef düzenleyici saat ve dakika kaydeder, geçersiz girdiyi reddeder',()=>{
  const c=context(),fields={},el=k=>fields[k]??={};
  const options={checked:true};
  Object.assign(c,{GORD:[g],$:el,coachSheet(){},saveSettings(){},closeSheet(){},render(){},toast(){}});
  el('weekview').querySelectorAll=()=>[];
  el('panel').querySelector=()=>options;
  for(const id of ['wh-h','wh-m'])Object.assign(el(id),{value:'0',checkValidity:()=>true});
  c.w.wire(start,[g]);el('wh-new').onclick();
  el('wh-h').value='168';el('wh-m').value='15';el('wh-h').oninput();
  assert.equal(el('wh-save').disabled,true);
  el('wh-h').value='4';el('wh-m').oninput();el('wh-save').onclick();
  assert.equal(c.w.goal(g,'2026-12-21'),255);
  assert.deepEqual([...c.S.trackSources[g]],['mat']);
});
test('Takvim haftalık hedef özeti: hedefli dersler önce, hedefsizler yalnızca programda veya çalışıldıysa',()=>{
  const {w,S}=context();
  S.weekTargets['TYT Fizik']={[start]:120};
  S.weekTargets['TYT Kimya']={[start]:0};
  const list=[{exam:'AYT',ders:'Matematik',cat:'sb',date:start,dk:90,done:true,finishedOn:start,actual:100},
    {exam:'AYT',ders:'Matematik',cat:'sb',date:addD(start,2),dk:60},
    {exam:'TYT',ders:'Türkçe',cat:'sb',date:addD(start,1),dk:40},
    {exam:'TYT',ders:'Kimya',cat:'sb',date:addD(start,9),dk:40}];
  const r=JSON.parse(JSON.stringify(w.targets(list,start)));
  assert.deepEqual(r.goals.map(x=>[x.g,x.target,x.p,x.d]),[[g,300,150,100],['TYT Fizik',120,0,0]]);
  assert.deepEqual(r.other.map(x=>[x.g,x.p,x.d]),[['TYT Türkçe',40,0]]);
  assert.deepEqual(r.total,{target:420,p:150,d:100});
  S.weekTargets={};
  assert.equal(w.targets([],start).goals.length+w.targets([],start).other.length,0);
});
test('Haftalık hedef sayfası salt okunur: düzenleme düğmesi yok, değerler ve boşluklar doğru',()=>{
  const {w,S}=context();
  S.weekTargets['TYT Fizik']={[start]:120};
  const list=[{exam:'AYT',ders:'Matematik',cat:'sb',date:start,dk:90,done:true,finishedOn:start,actual:100},
    {exam:'AYT',ders:'Matematik',cat:'sb',date:addD(start,2),dk:60},
    {exam:'TYT',ders:'Türkçe',cat:'sb',date:addD(start,1),dk:40,pact:10},
    {exam:'TYT',ders:'Fizik',cat:'sb',date:start,dk:150,done:true,finishedOn:start,actual:130}];
  const html=w.targetsHtml(w.targets(list,start),'14 Ara – 20 Ara');
  assert.doesNotMatch(html,/<button|<input|data-wh/);
  assert.match(html,/14 Ara – 20 Ara/);
  assert.match(html,/Programda 150 eksik · Hedefe 200 kaldı/);
  assert.match(html,/Program hedefi 30 aşıyor · Hedefe ulaştın/);
  assert.match(html,/class="wt-row ok"/);
  assert.match(html,/Hedefsiz dersler[\s\S]*TYT Türkçe/);
  assert.match(html,/yaklaşık/);
  S.weekTargets={};
  const none=w.targetsHtml(w.targets(list.slice(2,3),start),'');
  assert.match(none,/ders hedefi yok/);
  assert.match(none,/Bu haftanın programı/);
  assert.match(w.targetsHtml(w.targets([],start),''),/planlanmış ya da çalışılmış görev yok/);
});
test('Hedefe ulaşılmadan yüzde 100 gösterilmez',()=>{
  const {w}=context();
  const html=w.targetsHtml(w.targets([{exam:'AYT',ders:'Matematik',cat:'sb',date:start,dk:300,done:true,finishedOn:start,actual:299}],start),'');
  assert.match(html,/wt-pct">%99</);
  assert.doesNotMatch(html,/wt-row ok/);
  const full=w.targetsHtml(w.targets([{exam:'AYT',ders:'Matematik',cat:'sb',date:start,dk:300,done:true,finishedOn:start,actual:300}],start),'');
  assert.match(full,/wt-row ok[\s\S]*%100/);
});
