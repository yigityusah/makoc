const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const source=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),html=source('cal.html');
const line=s=>{const i=html.indexOf('\n'+s)+1;assert.ok(i>0,s);return html.slice(i,html.indexOf('\n',i))+'\n'};
function setup(){
  const src=(id,type,o={})=>({id,name:id,type,exam:'TYT',ders:'Fizik',items:[['Konu','1']],...o});
  const c=vm.createContext({S:{},T:{},GORD:['TYT Fizik'],saveSettings(){},buzz(){},
    SRC:[src('kitap','sb'),src('kamp','video'),src('deneme','den'),src('gizli','video',{hidden:true}),src('benim','sb',{user:true})]});
  vm.runInContext(line('function usedSrc(')+line('const isMine=')+line('function kitSet(')+source('kitaplik.js')+';globalThis.L=Library;globalThis.set=kitSet;',c);
  c.ids=()=>Array.from(c.L.mine(),s=>s.id);
  return c;
}
test('kitaplık seçilen, görevde kullanılan ve elle eklenen kaynaklardan oluşur',()=>{
  const c=setup();assert.deepEqual(c.ids(),['benim']);
  c.set('kitap',true);c.T.a={refs:['kamp#0','gizli#0']};
  assert.deepEqual(c.ids(),['kitap','kamp','benim']);
  assert.equal(c.L.summary(),'2 soru bankası, 1 video listesi');
});
test('kullanılan veya elle eklenen kaynak da çıkarılabilir ve geri eklenebilir',()=>{
  const c=setup();c.T.a={refs:['kamp#0']};
  c.set('kamp',false);c.set('benim',false);assert.deepEqual(c.ids(),[]);assert.equal(c.L.summary(),'');
  c.set('kamp',true);c.set('benim',true);assert.deepEqual(c.ids(),['kamp','benim']);
});
