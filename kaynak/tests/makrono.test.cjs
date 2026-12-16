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
