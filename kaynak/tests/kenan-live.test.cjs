const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../cal.html'),'utf8');
const fn=html.slice(html.indexOf('function appendGeoLive('),html.indexOf('try{appendGeoLive'));
const prev=['Üçgen','Eski','a',2250,'abcdefghijk'];
const lesson=['Katı Cisimler','23.Hafta – Prizmalar','a',2400,'bcdefghijkl'];
function setup(){const s={id:'geo-v',items:[prev]},seen=[];
 const ctx=vm.createContext({SRC:[s],itemOf:(src,row,i)=>seen.push([row[4],i])});
 vm.runInContext(fn,ctx);return {s,seen,call:rows=>ctx.appendGeoLive({version:1,source:'geo-v',playlist:'PLXBLXrG0S1vI',rows})}}
test('sync appends once and keeps saved indices',()=>{
 const {s,seen,call}=setup();a.equal(call([prev,lesson]),1);a.equal(call([prev,lesson]),0);
 a.deepEqual(s.items,[prev,lesson]);a.deepEqual(seen,[[lesson[4],1]]);
});
test('changed prefix, duplicates or bad durations do not mutate the catalog',()=>{
 const {s,seen,call}=setup();
 for(const rows of [[lesson,prev],[prev,prev],[prev,[...lesson.slice(0,3),0,lesson[4]]]])a.equal(call(rows),0);
 a.deepEqual(s.items,[prev]);a.deepEqual(seen,[]);
});
