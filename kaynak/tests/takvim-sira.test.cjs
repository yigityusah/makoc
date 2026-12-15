const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const code=html.slice(html.indexOf('/* hep üstte:'),html.indexOf('const PIN='));
function setup(tasks,S={}){const T={};tasks.forEach(([id,title,dk,o,x={}])=>T[id]={id,title,dk,order:o,date:'d',cat:'ser',...x});
 const ctx=vm.createContext({T,S,CATS:{ser:1,video:1,sb:1},planMin:t=>t.dk});vm.runInContext(code,ctx);return ctx}
const ids=(ctx,f)=>vm.runInContext(f,ctx).map(t=>t.id).join('');
test('sabitlenen kaynak her sıralamada en üstte, kalanlar seçilen ölçüte göre',()=>{
 const ctx=setup([['a','A',50,0],['b','B',10,1],['c','Paragraf',40,2,{kaynak:'Limit',exam:'TYT',ders:'Türkçe'}],['d','D',30,3]]);
 assert.equal(ids(ctx,"dayTasks('d')"),'abcd');
 ctx.__t=ctx.T.c;vm.runInContext("S.pins={[pinId(__t)]:{k:pinKey(__t),at:1}}",ctx);
 assert.equal(ids(ctx,"dayTasks('d')"),'cabd');
 ctx.S.csort='kisa';assert.equal(ids(ctx,"viewTasks('d')"),'cbda');
 ctx.S.csort='uzun';assert.equal(ids(ctx,"viewTasks('d')"),'cadb');
});

const groupCode=html.slice(html.indexOf('function taskGroups('),html.indexOf('function taskSet('));
function groups(tasks,mode='m'){
  const context={tasks,mode,ITEM:{p:{konu:'Polinomlar'},t:{konu:'Türev'}},pinOf:t=>t.pin};
  const list=vm.runInNewContext(groupCode+';taskGroups(tasks,mode)',context);
  return Array.from(list,g=>g.map(t=>t.id).join('')).join('|');
}
const den=(id,props={})=>({id,date:'d',exam:'TYT',ders:'Kimya',cat:'den',...props});
const sb=(id,props={})=>({id,date:'d',exam:'AYT',ders:'Matematik',cat:'sb',konu:'Polinomlar',kaynak:id,refs:['p'],...props});

test('Günlük branş kartı ders, sınav ve günü ayırır, sonuçları değiştirmez',()=>{
  const tasks=[den('a',{done:true}),den('b',{ders:'Fizik'}),den('c'),den('d',{exam:'AYT'}),den('e',{date:'yarın'})];
  const snapshot=JSON.stringify(tasks);
  assert.equal(groups(tasks),'ac|b|d|e');
  assert.equal(groups(tasks,'bit'),'a|b|c|d|e');
  assert.equal(JSON.stringify(tasks),snapshot);
});
test('Aynı konunun videosu ve farklı soru bankaları bir kartta, karma görevler ayrı',()=>{
  const tasks=[sb('v',{cat:'video'}),sb('a'),sb('b',{konu:' POLİNOMLAR '}),sb('c',{refs:['p','t']}),sb('d',{rev:{}}),sb('e',{exam:'TYT'})];
  assert.equal(groups(tasks),'vab|c|d|e');
  assert.equal(groups(tasks,'kat'),'v|ab|c|d|e');
});
test('Sabitlenen kaynak ve süre sıralaması korunur',()=>{
  const tasks=[den('a',{pin:{k:'kaynak'}}),den('b'),sb('c'),den('d')];
  assert.equal(groups(tasks),'a|bd|c');
  assert.equal(groups(tasks,'kisa'),'a|b|c|d');
});
