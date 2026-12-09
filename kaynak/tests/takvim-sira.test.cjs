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
