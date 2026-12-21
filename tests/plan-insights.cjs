// Kullanıcı hesabına erişmez. İkinci cihaz temiz bir depoyla, ağdaki belge bellekte taklit edilir.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../kaynak/dist/index.html'),'utf8')
.replace('function render0(){mkNav();','function render0(){window.qa={S,T,today,addD,mkPool,mkCoverage,mkFlow,mkShortage,mkEfficiency,mkSourceStats,mkCloseWeek,mkSyncWeek,mkDrafts,mkTermCheck,mkExamMode,owner:x=>mkOwner=x,mentor:()=>{view="mentor";render()}};mkNav();');
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:800},timezoneId:'Europe/Istanbul',serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 page.setDefaultTimeout(4000);
 await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
 await page.clock.setFixedTime(new Date('2026-12-21T09:00:00Z'));
 await page.goto('http://localhost/');
 const click=s=>page.locator(s).first().click(),act=k=>click('[data-pool="'+k+'"]');
 const fits=async()=>assert(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.pb')].every(x=>x.scrollWidth<=x.clientWidth+1)));
 const data=await page.evaluate(()=>{
   const {mkShortage,mkFlow,mkCoverage,today,T,S,addD}=qa;
   S.target=8;S.off=6;
   S.mkRoutes={'AYT Matematik':{start:today,end:'2027-04-30',days:[0,1,2,3,4],speed:1.5,stages:[{src:'aytmat-v'}]}};
   const work=(id,extra={})=>T[id]={id,title:'Test '+id,cat:'sb',date:today,exam:'AYT',ders:'Matematik',kaynak:'Kitap',refs:[],order:1,dk:40,done:false,...extra};
   work('a',{pact:25});work('b');work('c',{seriesDays:[0]});
   work('d',{done:true,actual:50,dy:{d:8,y:1,b:1},finishedOn:today});
   work('e',{done:true,actual:45,dy:{d:6,y:3,b:1},date:addD(today,-16),finishedOn:addD(today,-16)});
   qa.mkPool();
   return [mkShortage([{mask:3,need:180},{mask:3,need:80}],[60,100,450,450,450,0,0]).gap,
     mkFlow([60,60],[60,60],(i,j)=>!i||!j),mkFlow([90,90],[60,60],()=>true),
     mkCoverage({raw:[{done:true,ref:'a',min:60},{done:true,ref:'o',optional:true,min:30}]},today,[],[{date:today,done:true,refs:['a','a','o']},{date:today,done:true,refs:['repeat']}]).earned];
 });
 assert.deepEqual(data,[100,[0,0],[0,60],60]);
 await click('summary:has-text("Haftalık süre kontrolü"),.mi-block summary');await act('term');
 assert((await page.innerText('.mi-term')).includes('yerleştirilecek'));await fits();
 const snapshot=()=>page.evaluate(()=>JSON.stringify([qa.T,qa.S,qa.mkDrafts(qa.today).store]));
 const before=await snapshot();
 await act('tools');await act('forecast');await fits();
 assert((await page.innerText('#panel')).includes('4. hafta'));assert.equal(await snapshot(),before);
 await click('#mi-return');await act('tools');await act('wrap');await fits();
 assert.equal(await page.locator('[data-carry]').count(),2);
 await click('#mi-pass');assert.equal(await page.locator('input[data-i]:checked').count(),2);
 await page.evaluate(()=>qa.mkCloseWeek());await click('#mi-pass');
 assert.equal(await page.locator('input[data-i]:checked').count(),2);
 assert.equal(await page.evaluate(()=>Object.keys(qa.T).length),5);
 await act('spread');await act('commit');
 assert.deepEqual(await page.evaluate(()=>[qa.T.a.dk,qa.T.a.date,qa.T.c.date,Object.keys(qa.T).length]),[15,'2026-12-28','2026-12-21',6]);
 await page.evaluate(()=>qa.mkPool());await act('undo');
 assert.deepEqual(await page.evaluate(()=>[qa.T.a.pact,qa.T.a.date,Object.keys(qa.T).length]),[25,'2026-12-21',5]);
 await page.evaluate(()=>qa.mentor());await click('[data-mk=examMode]');
 assert(await page.evaluate(()=>qa.mkExamMode()));await fits();
 await click('[data-mk=examMode]');await click('[data-mk=efficiency]');await fits();
 assert((await page.innerText('#panel')).includes('+20 puan'));
 const sync=await page.evaluate(async()=>{
   const {today,mkDrafts,mkSyncWeek,owner}=qa;
   let state=null,fail=false;
   const snap=()=>({exists:()=>!!state,data:()=>state});
   window.FB=async()=>({auth:{currentUser:{uid:'one'}},F:{
     doc:(_db,...args)=>args.join('/'),getDocFromServer:async()=>snap(),serverTimestamp:()=>1,
     runTransaction:(_db,fn)=>fn({get:async()=>{if(fail)state={payload:'other'};return snap()},set:(ref,v)=>{if(ref!=='users/one/haftalar/'+today)throw Error('path');state=v}})
   }});
   owner('one');const draft=mkDrafts(today);draft.store.B={locks:[today]};draft.write({picks:[['id',[today]]]});
   await mkSyncWeek(today,'push',()=>true);
   localStorage.clear();
   await mkSyncWeek(today,'pull',()=>false);const canceled=!mkDrafts(today).store.B.locks;
   await mkSyncWeek(today,'pull',()=>true);const pulled=mkDrafts(today).store;
   mkDrafts(today).write({});fail=true;
   const blocked=await mkSyncWeek(today,'push',()=>true).then(()=>false,()=>true);
   owner('two');const isolated=await mkSyncWeek(today,'pull',()=>true).then(()=>false,()=>true);
   return [canceled,pulled.A.picks.length,pulled.B.locks[0],blocked,isolated];
 });
 assert.deepEqual(sync,[true,1,'2026-12-21',true,true]);
 assert.deepEqual(errors,[]);console.log(width+' px geçti');await page.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{for(const w of [320,375,1024])await run(b,w)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
