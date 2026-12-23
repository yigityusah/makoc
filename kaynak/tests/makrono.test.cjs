const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const test=require('node:test'),assert=require('node:assert/strict');
const code=fs.readFileSync(path.join(__dirname,'..','makrono.js'),'utf8');
const ref='bb98eb30-d283-3097-92bb-b034b71fe991',today='2026-12-16';
function setup(){
  const T={a:{id:'a',date:today,done:false,title:'Fizik',pact:10},b:{id:'b',date:today,title:'Matematik',done:true,actual:30}};
  const fields={},$=k=>fields[k]??={};
  const c={today,T,$,fmt:String,nice:String,esc:String,dkey:()=>'',clone:structuredClone,
    coachSheet:(title,body)=>{c.body=body},render(){},closeSheet(){},toast:(_,cb)=>{c.undo=cb},
    spent:t=>t.done?t.actual:t.pact,put:t=>{t.u=(t.u||0)+1;T[t.id]=t},
    openSchedule:()=>c.open=true,location:{hash:'#oncelik'},history:{replaceState(){}}};
  vm.runInNewContext(code+';this.m=Makrono',c);return c;
}
test('Makrono öncelikler ve geçerli bağlantı sınırları',()=>{
  const {m}=setup();
  assert.equal(m.read('#oncelik').priorities,true);
  for(let n=1;n<=1440;n++)assert.equal(m.read('#makrono='+n+'&ref='+ref).minutes,n);
  for(const n of ['0','-3','1.5','3x','1441','1&x'])assert.equal(m.read('#makrono='+n+'&ref='+ref),null);
  assert.equal(m.read('#makrono=35&ref=bogus'),null);
});
test('Açmak kaydetmez. Elle düzenleme, aynı aktarımın tekrarı ve geri alma',()=>{
  const c=setup(),{m,T,$}=c;
  m.receive();assert.equal(c.open,true);
  m.show({minutes:35,ref});assert.equal(T.a.pact,10);
  $('mk-task').value='0';$('mk-total').valueAsNumber=40;$('mk-apply').onclick();
  assert.equal(T.a.pact,40);assert.equal(T.a.done,false);assert.equal(T.a.makronoRef,ref);
  m.show({minutes:42,ref});assert.match(c.body,/daha önce/);
  $('mk-total').valueAsNumber=42;$('mk-apply').onclick();assert.equal(T.a.pact,42);
  c.undo();assert.equal(T.a.pact,40);
});
test('Kaydedilmiş görev süresi düzeltilebilir, eşzamanlı değişiklik ezilmez',()=>{
  const {m,T,$}=setup();m.show({minutes:50,ref});
  $('mk-task').value='1';$('mk-total').valueAsNumber=50;$('mk-apply').onclick();
  assert.equal(T.b.actual,50);assert.equal(T.b.done,true);
  m.show({minutes:60,ref});$('mk-task').value='0';$('mk-total').valueAsNumber=60;
  T.b.actual=55;$('mk-apply').onclick();assert.equal(T.b.actual,55);
});

/* ---------- program ---------- */
const zlib=require('node:zlib');
const addD=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const kitap={type:'sb',name:'Orijinal AYT Matematik SB (2027)'},fasikul={type:'sb',name:'Aydın AYT Kimya SB'},liste={type:'video',name:'Eyüp Boncuk AYT Matematik'};
const ITEM={};
['Test 5 – Türev Alma','Test 6 – Türev Alma','Test 7','Türev · Kazanım Testi 1','Türev · Kazanım Testi 2',"ÖSYM'de Çıkmış Sorular"].forEach((ad,i)=>ITEM['m#'+i]={k:'m#'+i,ad,src:kitap,soru:12});
['Test 1','Test 2','Test 3','Test 4'].forEach((ad,i)=>ITEM['k#'+i]={k:'k#'+i,ad,src:fasikul,soru:10+i});
['Ders 2 - Türev 2','Ders 3 - Türev 3','Shorts 4 - Teğet','1. Gün – Vektörler','1. Gün – Bileşke','2. Gün – Denge'].forEach((ad,i)=>ITEM['v#'+i]={k:'v#'+i,ad,src:liste});
function takvim(tasks,extra={}){
  const T={},fields={},asked=[];
  tasks.forEach((t,i)=>T[t.id]={date:today,order:i,done:false,dk:30,...t});
  const c={today,T,ITEM,asked,S:{speed:1.5},addD,monday:d=>d,esc:String,nice:String,fmt:m=>m+' dk',clone:structuredClone,
    $:id=>fields[id]??=(id==='sheetwrap'?{hidden:false}:{isConnected:true,removeAttribute(){delete this.href},dispatchEvent(e){asked.push(e.type)},insertAdjacentHTML(_,h){this.after=h}}),
    dkey:t=>t.cat==='gd'?(t.exam||'TYT')+' Deneme':t.ders?(t.exam?t.exam+' '+t.ders:t.ders):'',
    spent:t=>t.done?t.actual??t.dk:t.pact||0,viewTasks:d=>Object.values(T).filter(t=>t.date===d).sort((a,b)=>a.order-b.order),
    coachSheet:(title,body)=>{c.title=title;c.body=body},openDone:t=>{c.opened='bitir '+t.id},openVid:t=>{c.opened='video '+t.id},
    render(){c.m.changed()},scrollTo(){},closeSheet(){},toast(){},openSchedule(){},Event:class{constructor(type){this.type=type}},
    localStorage:{getItem:k=>c.saved?.[k]??null,setItem:(k,v)=>{(c.saved??={})[k]=v}},
    location:{hash:'',pathname:'/',search:''},history:{state:null,replaceState(){}},document:{addEventListener(){},removeEventListener(){}},setTimeout(){},
    Date,TextEncoder,btoa,Blob,Response,CompressionStream,...extra};
  vm.runInNewContext(code+';this.m=Makrono',c);
  c.go=hash=>{c.location.hash=hash;c.m.receive()};
  c.link=async id=>{for(let i=0;i<50&&!/program/.test(c.$(id).href||'');i++)await new Promise(r=>setTimeout(r,2));return c.$(id).href};
  return c;
}
function oku(link){
  const q=new URL(link.replace('makrono://program','http://x/')).searchParams;
  assert.equal(q.get('v'),'1');
  const raw=Buffer.from(q.get('z')||q.get('t'),'base64url'),[head,...rows]=(q.get('z')?zlib.inflateSync(raw):raw).toString('utf8').split('\n');
  const [from,to,at]=head.split('\t');
  return {from,to,at:+at,odak:q.get('odak'),rows:rows.map(r=>r.split('\t'))};
}
test('Program ve görev adreslerinin sınırları',()=>{
  const {m}=takvim([]),same=(a,b)=>assert.deepEqual(a&&{...a},b);
  same(m.read('#program'),{program:true});
  same(m.read('#gorev=kabc12'),{task:'kabc12',worked:null});
  same(m.read('#gorev=rk1d2026-12-16&bitti=0'),{task:'rk1d2026-12-16',worked:0});
  same(m.read('#gorev=k1&bitti=1440'),{task:'k1',worked:1440});
  same(m.read('#makrono=35&ref='+ref+'&gorev=k1'),{minutes:35,ref,task:'k1'});
  for(const h of ['#program=1','#gorev=','#gorev=a b','#gorev=k1&bitti=1441','#gorev=k1&bitti=-1','#gorev=k1&bitti=','#gorev='+'k'.repeat(65),'#makrono=35&ref='+ref+'&gorev=','#makrono=35&ref='+ref+'&gorev=<b>'])
    assert.equal(m.read(h),null,h);
});
test('Program gün gün, görünen sırayla ve yalnız düz yazıyla gider',async()=>{
  const c=takvim([
    {id:'dun',date:addD(today,-1),cat:'sb',exam:'AYT',ders:'Matematik',title:'Türev',kaynak:kitap.name,refs:['m#0','m#1','m#2','m#3','m#4'],soru:60,dk:75,done:true,actual:81.6},
    {id:'yarim',cat:'sb',exam:'AYT',ders:'Kimya',title:'Denge',kaynak:fasikul.name,refs:['k#0','k#1','k#2','k#3'],seen:['k#0','k#1'],soru:46,dk:60,pact:25,order:2},
    {id:'video',cat:'video',exam:'AYT',ders:'Matematik',title:'Türev',kaynak:liste.name,refs:['v#0','v#1','v#2'],speed:1.25,dk:40,order:1},
    {id:'serbest',cat:'ser',title:'Yanlışlara\tbak\n',note:'Son iki\ndeneme',order:3},
    {id:'deneme',date:addD(today,27),cat:'gd',exam:'TYT',title:'345 Genel 3',soru:120,dk:165},
    {id:'brans',date:addD(today,27),cat:'den',exam:'AYT',ders:'Fizik',title:'Deneme 5',kaynak:'Bilgi Sarmal AYT Fizik 25 x 14 Branş Denemeleri',refs:['yok#4'],soru:14,dk:20,order:9},
    {id:'uzak',date:addD(today,28),cat:'ser',title:'Sınırın dışında'},{id:'eski',date:addD(today,-8),cat:'ser',title:'Sınırın dışında'},
    {id:'kötü kimlik',cat:'ser',title:'Makrono bu kimliği okuyamaz'}]);
  c.go('#program');
  const p=oku(await c.link('mk-send'));
  assert.deepEqual([p.from,p.to,p.odak],[addD(today,-7),addD(today,27),null]);assert.ok(Math.abs(p.at-Date.now())<5000);
  assert.deepEqual(p.rows,[
    ['dun','6','sb','1','75','82','AYT Matematik','Türev','Orijinal · Test 5–7, Kazanım Testi 1–2 · 60 soru'],
    ['video','7','video','0','40','0','AYT Matematik','Türev','Eyüp Boncuk · Ders 2–3, Shorts 4 · 1,25x'],
    ['yarim','7','sb','0','60','25','AYT Kimya','Denge','Aydın · Test 3–4 · 25 soru · 2/4 test bitti'],
    ['serbest','7','ser','0','30','0','','Yanlışlara bak','Son iki deneme'],
    ['deneme','34','gd','0','165','0','TYT Deneme','345 Genel 3','TYT · 120 soru'],
    ['brans','34','den','0','20','0','AYT Fizik','Deneme 5','Bilgi Sarmal AYT Fizik 25 x 14 · 14 soru']]);
  assert.match(c.$('mk-program').innerHTML,/Bugün 3 görev, önündeki 4 haftada 5 görev/);
});
test('Aynı adlı videolar sayılır, sığmayanların sayısı yazılır, sıkıştıramayan tarayıcı düz gönderir',async()=>{
  for(let i=0;i<9;i++)ITEM['u#'+i]={k:'u#'+i,ad:'Uzun adlı bölüm '+String.fromCharCode(65+i),src:liste};
  const c=takvim([{id:'gun',cat:'video',title:'Vektörler',kaynak:'Kamp',refs:['v#3','v#4','v#5']},{id:'uzun',cat:'video',title:'Uzun',kaynak:'Kamp',refs:[0,1,2,3,4,5,6,7,8].map(i=>'u#'+i)},
    {id:'silinmis',cat:'sb',title:'Kaynağı yok',kaynak:'Eski Kitap SB',refs:['x#0','x#1'],soru:20}],{CompressionStream:undefined});
  c.go('#program');
  const link=await c.link('mk-send');assert.match(link,/^makrono:\/\/program\?v=1&t=[\w-]+$/);
  assert.deepEqual(oku(link).rows.map(r=>r[8]),['Kamp · 1–2. Gün · 3 video · 1,5x',
    'Kamp · Uzun adlı bölüm A, Uzun adlı bölüm B, Uzun adlı bölüm C +6 · 1,5x','Eski Kitap · 2 test · 20 soru']);
});
test('Sayfa açıkken gelen değişiklik bağlantıya girer, boş takvim gönderilmez',async()=>{
  const c=takvim([]);c.go('#program');
  assert.match(c.$('mk-program').innerHTML,/tarayıcıda boş/);assert.equal(c.$('mk-send').hidden,true);assert.equal(c.$('mk-send').href,undefined);
  c.T.a={id:'a',date:today,cat:'ser',title:'Eşitlemeyle geldi',dk:20,order:0};c.m.changed();
  assert.equal(oku(await c.link('mk-send')).rows.length,1);assert.equal(c.$('mk-send').hidden,false);
  const once=c.$('mk-send').href;c.m.changed();await new Promise(r=>setTimeout(r,20));assert.equal(c.$('mk-send').href,once,'değişmeyen takvim yeniden hazırlanmaz');
  delete c.T.a;c.T.b={id:'b',date:addD(today,90),cat:'ser',title:'Çok sonra'};c.m.changed();
  assert.match(c.$('mk-program').innerHTML,/4 hafta için görev yok/);assert.equal(c.$('mk-send').hidden,false,'boşalan program da gider');
  c.$('sheetwrap').hidden=true;c.T.c={id:'c',date:today,cat:'ser',title:'Kapalıyken'};c.m.changed();
  assert.match(c.$('mk-program').innerHTML,/4 hafta için görev yok/,'kapalı sayfa yenilenmez');
});
test('Odaklan bağlantısı görevi ancak Makrono okuyabiliyorsa taşır',async()=>{
  const c=takvim([{id:'a',cat:'ser',title:'Bugün'},{id:'u',cat:'ser',title:'Uzak',date:addD(today,60)}]);
  const eski=c.$('eski');eski.href='makrono://focus';c.m.focus(eski,c.T.a);
  assert.equal(c.m.knows(),false);assert.equal(eski.href,'makrono://focus');
  c.go('#program');assert.equal(c.m.knows(),true);
  c.m.focus(c.$('yeni'),c.T.a);assert.equal(oku(await c.link('yeni')).odak,'a');
  c.m.focus(c.$('uzak'),c.T.u);await new Promise(r=>setTimeout(r,20));assert.equal(c.$('uzak').href,'makrono://focus','program dışındaki görev');
  c.$('yeni').onclick();assert.equal(JSON.parse(c.saved['makoc-odak-secimi']).id,'a');
});
test('Makrono’dan açılan görev kendi gününde açılır, süre yalnızca yazılı olmayan kısımdır',()=>{
  const c=takvim([{id:'v',cat:'video',title:'Türev',refs:['v#0'],date:addD(today,2)},{id:'t',cat:'sb',title:'Denge',refs:['k#0'],pact:15},
    {id:'s',cat:'ser',title:'Serbest'},{id:'b',cat:'ser',title:'Bitmiş',done:true,actual:50}]);
  c.go('#gorev=v');assert.equal(c.opened,'video v');assert.deepEqual([c.cur,c.view],[addD(today,2),'cal']);
  c.go('#gorev=v&bitti=20');assert.equal(c.opened,'bitir v');assert.equal(c.$('dact').value,20);
  c.go('#gorev=t&bitti=40');assert.equal(c.$('dact').value,25);assert.match(c.$('dact').after,/toplam 40 dk çalıştın\. 15 dk zaten yazılı/);
  assert.deepEqual(c.asked,['input','input'],'elle girilmiş gibi korunur');
  c.$('dact').value='öneri';
  c.go('#gorev=s&bitti=0');assert.equal(c.opened,'bitir s');c.go('#gorev=b&bitti=30');assert.equal(c.opened,'bitir b');
  assert.equal(c.$('dact').value,'öneri','ölçülmeyen ya da bitmiş görevin süresine dokunulmaz');
  assert.equal(c.T.t.pact,15);assert.equal(c.T.t.done,false);
  c.opened='';c.go('#gorev=yok');assert.equal(c.opened,'');assert.equal(c.title,'Görev bulunamadı');
  c.T.yok={id:'yok',date:today,cat:'ser',title:'Eşitlemeyle geldi'};c.$('mk-retry').onclick();assert.equal(c.opened,'bitir yok');
});
test('Süre, programdaki göreve hazır seçili gelir',()=>{
  const c=takvim([{id:'a',cat:'ser',title:'Bugünkü'},{id:'n',cat:'sb',exam:'AYT',ders:'Kimya',title:'Denge',date:addD(today,3)}]);
  c.go('#makrono=35&ref='+ref+'&gorev=n');
  assert.match(c.body,/<option value="0">AYT Kimya · Denge/);assert.doesNotMatch(c.body,/Görev seç/);
  c.go('#makrono=35&ref='+ref+'&gorev=silinmis');assert.match(c.body,/Görev seç/);
});
