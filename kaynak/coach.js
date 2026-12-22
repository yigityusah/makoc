// Ortak bütçe. Mevcut görevler ve sanal rutinler parExisting tarafından bir kez sayılır.
function examCalc(L,P=XP,deadline){
  const yk=S.yks||YKS0,exDate=P.ex==='AYT'?addD(yk,1):yk,dead=deadline||addD(exDate,-7*P.buf-1);
  if(!deadline)fixAnchor(P);
  const day=Math.round(P.hrs*60),loads=parExisting(P,dead),dates=[],st=itemStatus(null,true);
  let avail=0,need=0,blocked=0,late=0;
  for(let d=P.start;d<=dead;d=addD(d,1)){
    if(!P.days.has(wdN(d))||!altOk(P,d))continue;
    const free=Math.max(0,day-(loads[d]||0));
    dates.push({d,free});avail+=free;
  }
  const sel=[],protectedPlans=new Set();
  for(const o of L){
    if(!P.sel.has(o.s.id))continue;
    const live=plansOn([o.s.id]);
    if(live.length){live.forEach(p=>protectedPlans.add(p));continue}
    const items=[];
    for(const it of soloItems(o.s)){
      const x=st[it.k];
      if(x?.done)continue;
      if(x?.plan){if(x.plan<P.start||x.plan>dead)late++;continue}
      const m=Math.max(1,Math.ceil(P.speed&&it.src.type==='video'?itemMin(it,P.speed):itemMinS(it)));
      items.push({it,m});need+=m;if(m>day)blocked++;
    }
    if(items.length)sel.push({...o,items,i:0,days:{}});
  }
  // En az ilerleyen kaynaktan başla. Bir test veya video güne bölünmeden sığmalı.
  let left=need,pool=avail;
  for(const {d,free} of dates){
    const quota=pool?Math.ceil(left*free/pool):0;
    pool-=free;
    let used=0;
    while(used<quota){
      let q=null;
      for(const a of sel){
        const next=a.items[a.i];
        if(next&&used+next.m<=free&&(!q||a.i/a.items.length<q.i/q.items.length))q=a;
      }
      if(!q)break;
      const {it,m}=q.items[q.i++];
      (q.days[d]??={its:[]}).its.push(it);used+=m;left-=m;
    }
    loads[d]=(loads[d]||0)+used;
  }
  const wd=dates.length;
  return {exDate,dead,wd,sel,need,avail,day,late,blocked,left,loads,protectedPlans:[...protectedPlans],
    ok:!left&&wd>0,perDay:wd?need/wd:0};
}
function reflowExam(P,hrs){
  const C=examCalc([{s:P.s}],{...P,hrs,sel:new Set([P.s.id])},P.goal);
  const a=C.sel[0];
  if(!a||!C.ok)return {err:'Mevcut süreye sığmıyor. Eski plan korundu. Hedefi veya çalışma günlerini düzenle.'};
  return {days:a.days,cnt:a.i,speed:P.speed};
}
function examPreview(C){
  const dates=[...new Set(C.sel.flatMap(a=>Object.keys(a.days)))].sort();
  return '<p class="hint">Net kapasite <b>'+fmt(C.avail)+'</b> · takvim ve rutinler için ayrılan '+fmt(C.day*C.wd-C.avail)+'</p>'+
    (C.protectedPlans.length?'<p class="hint">Korunan planlar · '+C.protectedPlans.map(p=>esc(planName(p))+' ('+esc(p.end||'—')+')').join(', ')+'. Bu planların bitişi ayrı değerlendirilir.</p>':'')+
    (C.late?'<p class="ppwarn">'+C.late+' öğe geçmişte veya hedef sonrasında zaten planlı. Ayrı taşımalısın.</p>':'')+
    (C.left?'<p class="ppwarn">Dağıtılamayan '+fmt(C.left)+(C.blocked?' · '+C.blocked+' öğe tek başına günlük sınırdan uzun':'')+'</p>':'')+
    (dates.length?'<details class="coach"><summary>Günlük dağılım · '+dates.length+' gün</summary>'+dates.map(d=>'<div class="coach-line"><b>'+esc(nice(d))+' · '+fmt(C.loads[d])+'</b><small>'+C.sel.filter(a=>a.days[d]).map(a=>esc(shortSrc(a.s))+' × '+a.days[d].its.length).join(' · ')+'</small></div>').join('')+'</details>':'');
}
function examSignature(C){
  return JSON.stringify([C.dead,C.loads,C.sel.map(a=>[a.s.id,Object.entries(a.days).map(([d,v])=>[d,v.its.map(it=>it.k)])])]);
}
function approveReplace(ids){
  const plans=plansOn(ids);
  if(!plans.length)return true;
  const rows=plans.map(p=>{
    const ts=Object.values(T).filter(t=>t.pp===p.id&&parUntouched(t));
    const names=planSrcs(p).filter(Boolean).map(s=>s.name);
    return planName(p)+' — '+names.join(' + ')+' · '+ts.length+' görev, '+fmt(ts.reduce((a,t)=>a+t.dk,0));
  });
  return confirm(rows.join('\n')+'\nBu planlar sona erecek. Başlanmamış görevler kaldırılacak. Yalnızca yeni seçimlerin planlanacak. Devam edilsin mi?');
}

// Takvime yazmadan önce seçilen satırları mevcut takvimle birleştir.
// drop: takvimde yokmuş gibi sayılacak görevler. limit:false günlük hedef uyarısını kapatır (Bugünü kur kendi süresini sorar).
// from: planlanan ilk gün. passed: atlanıp geçilmiş bir öğe, takvimde zaten önüne geçmiş işlerden sonraya konabilir.
function checkCoachPlan(actions,unchanged=0,{drop=[],limit=true,routeData=null,from='',passed=false}={}){
  const loads={},problems=new Set(),moved=new Set([...actions.map(a=>a.move).filter(Boolean),...drop]);
  if(!actions.length)return {actions,unchanged,loads,problems:[]};
  const days=actions.map(a=>a.date).sort(),first=from||days[0],base=parExisting({start:days[0]},days.at(-1));
  const timeline=new Map(),used=usedSrc(),touched=new Set(),newRefs=new Set(actions.map(a=>a.ref));
  // Önceki haftadan aktarılan işler. Kullanıcı bunları daha önce planlamıştı, sıralarını yeniden sorgulama.
  const carried=new Set(actions.filter(a=>a.carried).flatMap(a=>T[a.move]?.refs||[])),loose=k=>newRefs.has(k)||carried.has(k);
  const add=(ref,date,order,changed)=>{
    const it=ITEM[ref];if(!it)return;
    if(changed)touched.add(it.src.id);
    const x={it,date,order,changed};
    if(!timeline.has(ref)||changed)timeline.set(ref,x);
  };
  for(const t of Object.values(T)){
    if(moved.has(t.id)){
      base[t.date]=Math.max(0,(base[t.date]||0)-Math.max(remDk(t),t.dk-spent(t)));
      continue;
    }
    if(!t.done)for(const r of t.refs||[])if(!t.seen?.includes(r))add(r,t.date,t.order||0,false);
  }
  actions.forEach((a,i)=>{
    loads[a.date]=(loads[a.date]??base[a.date]??0)+a.minutes;
    const t=a.move?T[a.move]:null;
    for(const r of a.ref?[a.ref]:t.refs||[])if(!t?.seen?.includes(r))add(r,a.date,1e12+i,true);
  });
  if(limit)for(const [d,m] of Object.entries(loads))if(m>Math.round(S.target*60))problems.add(nice(d)+' · Günlük hedef aşılıyor ('+fmt(m)+' / '+fmt(S.target*60)+').');
  const after=(a,b)=>a.date>b.date||(a.date===b.date&&a.order>b.order);
  const st=itemStatus(null,true),videos=new Map();
  for(const s of SRC){
    if(!touched.has(s.id)&&!(s.type==='video'&&!s.hidden&&isMine(s,used)))continue;
    const routeRefs=routeData?.get(s.exam+' '+s.ders)?.raw.filter(r=>r.it.src.id===s.id);
    const mandatory=routeRefs?.length?new Set(routeRefs.filter(r=>!r.optional).map(r=>r.ref)):null;
    let last=null,gap=false;
    const g=s.exam+' '+s.ders;
    s.items.forEach((row,i)=>{
      const ref=s.id+'#'+i,x=timeline.get(ref);
      if(s.type==='video')for(const j of MK[g]?.[row[0]]||[]){
        const key=g+'|'+j;
        if(!videos.has(key))videos.set(key,[]);
        videos.get(key).push({done:st[ref]?.done,x});
      }
      if(st[ref]?.done)return;
      if(!x){if(!mandatory||mandatory.has(ref))gap=true;return}
      // Kullanıcı bu öğeyi daha önce atlamış, sonrakini takvime koymuş. Atlanan iş artık öne alınamaz.
      // Kaynağı kilitleme, sonraki yeni işleri yine atlanan işe göre sırala.
      // Geçmiş günde bitmeden duran sonraki iş de taşınan işi engellemez.
      const skipped=last&&(carried.has(ref)||!loose(ref)&&(loose(last.it.k)&&(passed||x.date<first)||last.changed&&x.date<first));
      if((gap&&x.changed&&newRefs.has(ref))||(last&&!skipped&&(x.changed||last.changed)&&after(last,x)))
        problems.add(s.name+' · Kaynak sırası bozuluyor. Önceki öğeyi kontrol et.');
      if(!skipped)last=x;
    });
  }
  for(const x of timeline.values()){
    const s=x.it.src;if(s.type!=='sb')continue;
    // Geçmişte bitmeden kalan test bu planla değişmez, yeni haftayı engellemesin.
    if(!x.changed&&x.date<first||carried.has(x.it.k))continue;
    const g=s.exam+' '+s.ders;
    for(const j of MK[g]?.[x.it.konu]||[]){
      const topic=MUF[g][j][0],v=videos.get(g+'|'+j),manual=km(g,topic);
      if(!v||manual.v||manual.t)continue;
      const ready=v.some(a=>a.done||a.x&&!after(a.x,x));
      if(!ready&&(x.changed||v.some(a=>a.x?.changed&&!carried.has(a.x.it.k))))problems.add(topic+' · Testten önce bu konunun videosunu planla.');
    }
  }
  return {actions,unchanged,loads,problems:[...problems]};
}

function coachIndex(){
  const reviews=new Map(),misses=new Map();
  function missGroup(g,topics,date){
    // Bir denemede aynı üst konunun tüm yanlış ve boşlarını topla.
    // Aynı gün çözülen farklı denemelerin her biri ayrı sayılır.
    const totals=new Map();
    for(const [k,v] of Object.entries(topics||{})){
      const n=Array.isArray(v)?(+v[0]||0)+(+v[1]||0):+v;
      if(!n)continue;
      const key=g+'|'+DenTopics.parent(g,k);
      totals.set(key,(totals.get(key)||0)+n);
    }
    for(const [key,n] of totals){
      const o=misses.get(key)||{last:'',n:0,dates:[]};
      if(date>o.last)o.last=date;
      o.n+=n;o.dates.push(date);misses.set(key,o);
    }
  }
  for(const x of Object.values(D))for(const [g,o] of Object.entries(examGroups(x)))
    missGroup(g,o.k,x.date);
  for(const t of Object.values(T)){
    if(t.rev){
      const key=t.rev.g+'|'+t.rev.k;
      if(!reviews.has(key))reviews.set(key,[]);
      reviews.get(key).push(t);
    }
    if(t.done&&t.cat==='den')missGroup(dkey(t),t.karne?.konu,t.date);
  }
  return {reviews,misses};
}
function coachSheet(title,body,footer=''){
  $('toast').hidden=true;
  openSheet('<div class="ph"><h2>'+esc(title)+'</h2><button class="x" id="close" aria-label="Kapat">×</button></div><div class="pb">'+body+'</div>'+(footer?'<div class="pf">'+footer+'</div>':''));
  $('close').onclick=closeSheet;
}
function gradeReview(g,k,s,task){
  const old=revState(g,k,today),streak=old.streak||0;
  const days=[1,3,7+Math.min(14,streak*3),15+Math.min(30,streak*5)];
  coachSheet('Nasıl hatırladın?', '<h3>'+esc(k)+'</h3><p class="hint">Sonraki tekrarı cevabına göre ayarla. Sonraki denemede yanlış veya boş çıkarsa tekrar öne alınır.</p>'+
    ['Hatırlayamadım','Zorlandım','İyi hatırladım','Çok kolaydı'].map((v,i)=>'<button class="btn coach-grade" data-grade="'+i+'">'+v+' · '+days[i]+' gün</button>').join('')+
    '<button class="btn coach-grade" data-grade="-1">Standart aralığı kullan</button>');
  $('panel').querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{
    const n=+b.dataset.grade,grade={gap:days[n]||0,streak:n>=2?streak+1:0,grade:n};
    if(task&&s!=='rq'){
      if(!T[task.id]?.done)return closeSheet();
      task.grade=grade;put(task);
    }else setRev(g,k,{...grade,s:s==='rq'?old.s:s+1,d:today,z:null,lastReview:today});
    closeSheet();render();if(!task)openNotif();
  });
}
function reviewPick(g,i){
  const used=usedSrc(),st=itemStatus(null,true),m=resMap().m;
  let pick=null;
  for(const src of SRC){
    if(src.hidden||src.type!=='sb'||src.exam+' '+src.ders!==g)continue;
    const mine=isMine(src,used);
    src.items.forEach(([konu],j)=>{
      if(!MK[g][konu]?.includes(i))return;
      const ref=src.id+'#'+j;
      if(st[ref]?.plan)return;
      const wrong=(m[ref]?.y||0)+(m[ref]?.b||0);
      const score=(mine?5:0)+(wrong?3:!st[ref]?.done?2:1);
      if(!pick||score>pick.score)pick={src,konu,ref,score};
    });
  }
  return pick;
}

const coachDays=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const coachGroup=s=>s.exam+' '+s.ders;
const makonuLinks=k=>'<div class="coach-actions">'+(k?'<a class="btn sm" target="_blank" rel="noopener" href="https://yigityusah.github.io/makonu/#/sorular?ara='+encodeURIComponent(k)+'">Makonu · yanlışlarım ↗</a>':'')+
  '<a class="btn sm" target="_blank" rel="noopener" href="https://yigityusah.github.io/makonu/#/ekle">Makonu · soru ekle ↗</a></div>';
function mastery(g,r,coverage,numeric=false){
  const a=r.acc,e=coverage.topics.get(r.k),q=a?a.d+a.y+a.b:0,n=q+e.questions;
  if(n<10)return numeric?null:'Veri yetersiz · '+n+'/10';
  const factors=[];
  if(q)factors.push([a.d/q,5]);
  if(e.questions)factors.push([e.correct/e.questions,4]);
  const K=r.K;
  if(K&&!K.v.na)factors.push([K.v.on?1:Math.max(0,...r.src.filter(x=>x.isV).map(x=>x.d/x.t)),1]);
  const rev=revState(g,r.k,K?.t.date||today,coverage.index);
  const last=rev.s?rev.d:rev.lastReview;
  if(last)factors.push([Math.max(0,1-coachDays(last,today)/60),1]);
  const mistakes=coverage.index.misses.get(g+'|'+r.k);
  const penalty=last&&mistakes?.last>last?10:0;
  const score=Math.max(0,Math.round(100*factors.reduce((v,[x,w])=>v+x*w,0)/factors.reduce((v,[,w])=>v+w,0))-penalty);
  if(numeric)return score;
  return (score>=80?'İyi':score>=60?'Pekiştir':'Yeniden çalış')+' · '+score+'/100';
}
function comparison(g,i){
  const groups=new Map();
  for(const t of Object.values(T)){
    if(!t.done||t.cat!=='sb'||dkey(t)!==g)continue;
    const items=(t.refs||[]).map(r=>ITEM[r]).filter(Boolean);
    const part=items.filter(it=>i<0||MK[g]?.[it.konu]?.includes(i));
    if(!part.length)continue;
    const key=part[0].src.id;
    const a=groups.get(key)||{name:part[0].src.name,q:0,d:0,y:0,b:0,minutes:0,timed:0,levels:new Set()};
    const q=part.reduce((n,it)=>n+(it.soru||0),0);
    a.q+=q;
    part.forEach(it=>a.levels.add(it.lv||it.tur||'Belirtilmemiş'));
    const full=items.length===part.length;
    if(full&&t.actual>0){a.minutes+=+t.actual;a.timed+=q}
    const results=t.res?part.map(it=>t.res[it.k]):full?[t.dy]:[];
    for(const v of results)if(v)for(const k of ['d','y','b'])a[k]+=+v[k]||0;
    groups.set(key,a);
  }
  return [...groups.values()].map(a=>'<div class="coach-line"><b>'+esc(a.name)+'</b><span>'+a.q+' soru · '+(accR(a)==null?'Sonuç yok':'%'+Math.round(100*accR(a))+' başarı · '+a.d+'D '+a.y+'Y '+a.b+'B')+'</span><small>'+
    (a.timed?Math.round(a.minutes*60/a.timed)+' sn/soru ('+a.timed+' soru)':'Süre yok')+' · '+esc([...a.levels].join(', '))+'</small></div>').join('')||'<p class="hint">Karşılaştırma için bu bölümde soru bankası testi tamamla.</p>';
}
function stagePlan(g,r,threshold){
  const used=usedSrc(),st=itemStatus(null,true),pool=SRC.filter(s=>!s.hidden&&coachGroup(s)===g);
  const steps=['Konu videosu','Kazanım','ÖSYM tipi','İleri test','Branş denemesi'].map(label=>({label,items:[]}));
  const preferred=g==='AYT Matematik'?['aytmat-v','aytmat-bs','aytmat-3d','aytmat-or27']:['geo-v','geo-bs-2027','geo-or-2027'];
  for(const type of ['video','sb','den']){
    const sources=pool.filter(s=>s.type===type);
    const own=sources.filter(s=>isMine(s,used));
    const selected=own.length?own:type==='den'?sources.slice(0,1):sources.filter(s=>preferred.includes(s.id)&&s.id!=='aytmat-3d');
    for(const s of selected)s.items.forEach((row,j)=>{
      const it=ITEM[s.id+'#'+j];
      if(type!=='den'&&!MK[g]?.[it.konu]?.includes(r.i))return;
      const rank=type==='video'?0:type==='den'?4:s.name.toLocaleLowerCase('tr').includes('orijinal')||s.id.includes('-or')?3:/Kazanım|Düzey|Gelişiyorum/.test(it.tur)?1:/ÖSYM/.test(it.tur)?2:3;
      steps[rank].items.push(it);
    });
  }
  const rows=steps.filter(a=>a.items.length);
  for(const a of rows){
    a.pending=a.items.filter(it=>!st[it.k]?.done);
    if(a===steps[0]&&r.K?.v.on)a.pending=[];
  }
  const next=rows.find(a=>a.pending.length);
  const low=next&&steps.indexOf(next)>1&&accR(r.acc)!=null&&100*accR(r.acc)<threshold;
  const pick=low?reviewPick(g,r.i):null;
  const it=pick?ITEM[pick.ref]:next?.pending[0];
  const date=it&&st[it.k]?.plan;
  return {it,date,html:'<div class="coach-steps">'+rows.map(a=>'<span class="'+(!a.pending.length?'passed':a===next?'active':'')+'">'+a.label+' · '+(a.items.length-a.pending.length)+'/'+a.items.length+'</span>').join('')+'</div>'+
    (low?'<p class="ppwarn">Test başarısı %'+Math.round(accR(r.acc)*100)+'. Bir pekiştirme testi öneriyorum.</p>':'')+
    (it?'<div class="coach-line"><b>'+esc(it.src.name)+'</b>'+esc(it.ad)+' · '+fmt(itemMinS(it))+
    (date?'<small>Takvimde · '+esc(nice(date))+'</small>':'<button class="btn sm" id="coach-step">Öneriyi takvime ekle</button>')+'</div>':'<p class="hint">Eşleşen aşamalarda bekleyen görev yok.</p>')};
}
function topicGuide(x,coverage){
  const g=x.g,stage=['AYT Matematik','TYT-AYT Geometri'].includes(g);
  const root=$('coach-topic');
  root.innerHTML='<summary>'+(stage?'Aşamalı çalışma · ':'')+'Kaynak karşılaştır</summary><div class="f"><label for="coach-k">Konu</label><select id="coach-k"><option value="-1">Tüm ders</option>'+
     x.rows.map(r=>'<option value="'+r.i+'">'+esc(r.k)+'</option>').join('')+'</select></div>'+
     (stage?'<div class="f"><label for="coach-limit">Pekiştirme eşiği (%)</label><input type="number" min="1" max="100" id="coach-limit" value="'+(+S.coachLimit||75)+'"></div>':'')+'<div id="coach-detail"></div>';
  function draw(){
    const i=+$('coach-k').value,r=x.rows[i],p=stage&&r&&stagePlan(g,r,+S.coachLimit||75);
    $('coach-detail').innerHTML=(r?'<h3>'+esc(mastery(g,r,coverage))+'</h3>':'')+
      (p?p.html:stage?'<p class="hint">Aşamaları görmek için konu seç. Kitaplığın boşsa örnek kaynaklar önerilir.</p>':'')+
      comparison(g,i)+'<p class="hint">Puan 10 sorudan sonra gösterilir. Test, deneme, video ve tekrarın ağırlığı sırasıyla 5, 4, 1 ve 1. Eksik ölçümler hesaba katılmaz. Tekrardan sonra denemede kaçan soru 10 puan düşürür. Karma görev süresi konulara bölünmez.</p>'+makonuLinks(r?.k);
    if($('coach-step'))$('coach-step').onclick=()=>{
      const it=p.it,s=it.src;
      if(itemStatus(null,true)[it.k]?.plan){draw();return}
      F={date:cur>=today?cur:today,cat:s.type,refs:[it.k],manual:false,note:'',speed:S.speed,exam:s.exam,ders:s.ders,kaynak:s.name,konu:it.konu};
      drawForm();
    };
  }
  $('coach-k').onchange=draw;
  if($('coach-limit'))$('coach-limit').onchange=e=>{
    if(!e.target.value||!e.target.checkValidity()){e.target.value=S.coachLimit||75;return}
    S.coachLimit=+e.target.value;saveSettings();draw();
  };
  root.ontoggle=()=>{if(root.open)draw()};
}

const lossReasons=['0 bilgi','Bilgi eksikliği','İşlem hatası','Dikkatsizlik','Süre yetmemesi'];
function lossLimits(x,branch){
  const rows=branch?[x.karne]:Object.values(examGroups(x));
  let y=0;
  for(const o of rows){
    if(!branch&&o===x.g['TYT-AYT Geometri']&&o.y==null&&x.g[x.exam+' Matematik']?.y!=null)continue;
    y+=o.y==null?Object.values(o.k||{}).reduce((n,v)=>n+(+v[0]||0),0):+o.y;
  }
  return [y,roundGroups(x,branch).reduce((n,a)=>n+a.blanks,0)];
}
function validLoss(record,branch){
  const rows=record.loss?.rows;
  if(!Array.isArray(rows)||rows.length!==lossReasons.length)return false;
  const limits=lossLimits(record,branch);
  return ['y','b'].every((k,i)=>rows.every(r=>Number.isInteger(r[k])&&r[k]>=0)&&rows.reduce((n,r)=>n+r[k],0)<=limits[i]);
}
function lossSummary(dens){
  if(!dens.length)return '';
  const totals=lossReasons.map(()=>[0,0]);
  let graded=0,recovered=0;
  for(const {x,t} of dens){
    const record=x||t,rows=record.loss?.rows;
    if(rows&&validLoss(record,!!t)){
      graded++;
      rows.forEach(({y,b},i)=>{if(totals[i]){totals[i][0]+=y;totals[i][1]+=b}});
    }
    for(const v of record.extraRound?.results||[])recovered+=v.d;
  }
  const values=totals.map(([y,b])=>1.25*y+b),sum=values.reduce((n,v)=>n+v,0);
  return '<div class="box coach"><h3>Net kaybı · '+nfmt(sum)+' net</h3><p class="hint">'+graded+'/'+dens.length+' deneme sınıflandırıldı. Her yanlış doğruya dönerse +1,25, her boş doğruya dönerse +1 net.</p>'+
    totals.map(([y,b],i)=>'<div class="coach-line"><span>'+lossReasons[i]+' · '+y+' Y / '+b+' B · <b>'+nfmt(values[i])+'</b></span><div class="coach-meter"><i style="width:'+100*values[i]/(sum||1)+'%"></i></div></div>').join('')+
    '<p class="hint">İkinci turda doğru çözülen '+recovered+' boş var. Bu sonuç ilk turun teorik kaybına eklenmez.</p>'+
    '<div class="f"><label for="loss-exam">Deneme seç</label><select id="loss-exam">'+dens.map(({x,t,date},i)=>'<option value="'+i+'">'+esc(date+' · '+(t?denT(t):x.ad))+((x||t).loss?validLoss(x||t,!!t)?' ✓':' · yeniden sınıflandır':'')+'</option>').join('')+'</select></div><div class="coach-actions"><button id="loss-edit" class="btn sm">Nedenleri gir / düzenle</button><button id="loss-zero" class="btn sm">0 bilgi · Soru eşleştir</button></div></div>';
}
function editLoss({x,t}){
  const record=x||t,limits=lossLimits(record,!!t);
  coachSheet('Net kaybı', '<h3>'+esc(t?denT(t):x.ad)+'</h3><p class="hint">0 bilgi, hiç çalışmadığın konular içindir. Bir soruya tek neden yaz. Emin olmadıklarını boş bırakabilirsin.</p>'+
    '<div class="f"><label for="coach-pub">Yayın</label><input maxlength="80" id="coach-pub" value="'+esc(record.loss?.pub||t?.kaynak||'')+'"></div>'+
    '<div class="loss-grid"><b>Neden</b><b>Yanlış</b><b>Boş</b>'+
    lossReasons.map((label,i)=>'<span>'+label+'</span>'+limits.map((max,j)=>'<input aria-label="'+label+(j?' boş':' yanlış')+'" id="loss-'+i+'-'+j+'" value="'+(+record.loss?.rows?.[i]?.[j?'b':'y']||0)+'" type="number" inputmode="numeric" min="0" max="'+max+'">').join('')).join('')+'</div><p id="loss-left" aria-live="polite"></p>'+makonuLinks(),
    '<button id="loss-save" class="btn primary">Kaydet</button>');
  function read(){
    const rows=lossReasons.map((_,i)=>limits.map((_,j)=>Number($('loss-'+i+'-'+j).value)));
    const left=limits.map((n,j)=>rows.reduce((a,v)=>a-v[j],n));
    const ok=left.every(n=>n>=0)&&rows.flat().every(n=>Number.isInteger(n)&&n>=0);
    $('loss-save').disabled=!ok;$('loss-left').textContent=ok?'Kalan '+left[0]+' yanlış · '+left[1]+' boş':'Toplamı aşmadan tam sayı gir. Sınır '+limits[0]+' yanlış ve '+limits[1]+' boş.';
    return ok&&rows;
  }
  $('panel').querySelectorAll('.loss-grid input').forEach(el=>el.oninput=read);read();
  $('loss-save').onclick=()=>{
    const rows=read();if(!rows)return;
    if((t?T:D)[record.id]!==record)return toast('Deneme değişti. Yeniden aç.');
    const tagged=YksLab.zeroCounts(record.lab?.questions);
    if(rows[0][0]<tagged.y||rows[0][1]<tagged.b)return toast('Önce arşivde eşleştirilen 0 bilgi sorularını düzenle.');
    record.loss={rows:rows.map(([y,b])=>({y,b})),pub:$('coach-pub').value.trim()};
    if(t)put(record);else saveDen(record);
    closeSheet();renderDen();
  };
}
function stability(series){
  const pts=series.pts,key=denKind+'|'+series.k,goal=S.netGoals?.[key];
  const avg=a=>a.reduce((n,p)=>n+p.n,0)/a.length;
  const sample=pts.slice(-10),mean=avg(sample),sd=Math.sqrt(sample.reduce((a,p)=>a+(p.n-mean)**2,0)/sample.length);
  const publishers=new Map(),misses=new Map();
  for(const p of pts){
    const record=p.br?T[p.id]:D[p.id],pub=record.loss?.pub||record.kaynak;
    if(pub){if(!publishers.has(pub))publishers.set(pub,[]);publishers.get(pub).push(p)}
    const count=k=>misses.set(k,(misses.get(k)||0)+1);
    if(p.br){for(const [k,n] of Object.entries(record.karne.konu||{}))if(+n)count(k)}
    else for(const [g,o] of Object.entries(examGroups(record)))if(g===series.k||series.k.startsWith('Σ'))
      for(const [k,v] of Object.entries(o.k||{}))if(+v[0]||+v[1])count(g+' · '+k);
  }
  const top=[...misses].filter(([,v])=>v>1).sort((a,b)=>b[1]-a[1]).slice(0,4);
  return '<details class="coach" open><summary>Net istikrarı · '+esc(series.lbl)+'</summary>'+
    '<div class="coach-stats">'+[5,10].map(n=>'<span>Son '+n+' ort.<b>'+(pts.length>=n?nfmt(avg(pts.slice(-n))):pts.length+'/'+n)+'</b></span>').join('')+
    '<span>Std. sapma<b>'+(sample.length>=3?nfmt(sd):'—')+'</b></span></div>'+
    '<p class="hint">'+(sample.length<3?'En az 3 deneme gerekli.':'Son '+sample.length+' kayıtta '+(sd<=1?'istikrarlı':sd<=2.5?'orta dalgalı':'dalgalı')+' · 1 ve 2,5 net eşikleri kullanılır.')+'</p>'+
    '<div class="f"><label for="net-goal">Net hedefi'+(goal!=null?' · sonuca göre '+(goal>pts.at(-1).n?nfmt(goal-pts.at(-1).n)+' net kaldı':'hedefe ulaştın'):'')+'</label>'+
    '<input id="net-goal" data-key="'+esc(key)+'" type="number" step="0.25" min="0" max="120" value="'+(goal??'')+'"></div>'+
    (top.length?'<p class="hint">Tekrarlayan yanlış / boş · '+top.map(([k,n])=>esc(k)+' ('+n+' deneme)').join(', ')+'</p>':'')+
    [...publishers].map(([name,a])=>'<div class="coach-line">'+esc(name)+' · '+a.length+' deneme · ort. '+nfmt(avg(a))+'</div>').join('')+'</details>';
}
function wireScores(dens){
  if($('loss-zero'))$('loss-zero').onclick=()=>{
    const {t,x}=dens[+$('loss-exam').value];YksLab.tagQuestion((t?'b:':'g:')+(t||x).id,null,true);
  };
  if($('loss-edit'))$('loss-edit').onclick=()=>editLoss(dens[+$('loss-exam').value]);
  if($('net-goal'))$('net-goal').onchange=e=>{
    const a=e.target;
    if(!a.checkValidity()){a.reportValidity();return}
    const map={...S.netGoals};
    if(a.value==='')delete map[a.dataset.key];else map[a.dataset.key]=+a.value;
    S.netGoals=map;saveSettings();renderDen();
  };
}

function transferHistory(previous,made){
  const byRef=new Map();
  for(const t of previous)for(const ref of t.refs||[])byRef.set(ref,t);
  for(const t of made){
    const old=byRef.get(t.refs?.[0]);
    if(!old)continue;
    if(old.shifts?.length){t.shifts=old.shifts;t.originalDate=old.originalDate||old.date}
    trackShift(t,old.date,t.date);
    if(t.shifts?.length)put(t);
  }
}
function trackShift(t,from,to){
  if(from===to)return;
  t.originalDate??=from;
  t.shifts=[...(t.shifts||[]),{from,to,at:today}];
}
const postponed=t=>(t.shifts||[]).filter(a=>a.to>a.from).length;
function weeklyCoach(start,end,ts,plan,done){
  const tasks=Object.values(T),prev=addD(start,-7);
  const before=StudyWeek.summary(tasks,prev).total;
  const original=tasks.filter(t=>(t.originalDate||t.date)>=start&&(t.originalDate||t.date)<=end);
  const shifted=original.filter(t=>postponed(t)>0);
  const known=original.filter(t=>t.finishedOn);
  const punctual=known.filter(t=>t.finishedOn<=(t.originalDate||t.date)).length;
  const rank=fn=>{
    const m=new Map();
    for(const t of shifted){const k=fn(t);if(k)m.set(k,(m.get(k)||0)+postponed(t))}
    return [...m].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>esc(k)+' × '+n).join(', ')||'—';
  };
  const issues=[...coachIndex().misses].map(([key,m])=>{
    const [g,k]=key.split('|'),hits=m.dates.filter(d=>d>=start&&d<=end).length;
    return {g,k,hits,repeats:m.dates.filter(d=>d<=end).length};
  }).filter(o=>o.hits).sort((a,b)=>b.repeats-a.repeats).slice(0,3);
  const st=itemStatus(),behind=PLANS().map(p=>[p,planStat(p,st).behind]).filter(([,n])=>n);
  const html='<div class="box coach"><h3>Haftalık koç raporu</h3><div class="coach-stats"><span>Plan<b>'+fmt(plan)+'</b></span><span>Çalışılan<b>'+fmt(done)+'</b></span><span>Önceki hafta<b>'+fmt(before)+'</b></span></div>'+
    '<p class="hint">'+(done>=before?'+':'−')+fmt(Math.abs(done-before))+' değişim · İlk günü bu hafta olan '+original.length+' görevden '+shifted.length+' tanesi ertelendi. '+(known.length?punctual+'/'+known.length+' kayıtlı bitiş zamanında.':'Bitiş geçmişi yeni tamamlamalarla oluşur.')+'</p>'+
    '<details><summary>Plan sadakati ve gecikmeler</summary><p>Ders · '+rank(dkey)+'<br>Kaynak · '+rank(t=>t.kaynak)+'</p>'+
    original.filter(t=>t.finishedOn||t.shifts?.length).map(t=>{
      const first=t.originalDate||t.date,delay=Math.max(0,coachDays(first,t.finishedOn||today));
      return '<div class="coach-line"><b>'+esc(t.title||t.kaynak||CATS[t.cat])+'</b><small>İlk plan '+first+' · '+postponed(t)+' erteleme · '+(t.finishedOn?'bitiş '+t.finishedOn:t.done?'bitiş bilinmiyor':'plan '+t.date)+(delay&&(!t.done||t.finishedOn)?' · '+delay+' gün gecikme':'')+'</small></div>';
    }).join('')+'</details>'+
    (issues.length?'<p>Tekrar önerisi · '+issues.map(a=>esc(a.k)+' ('+a.repeats+' denemede hata)').join(', ')+'</p>':'')+
    (behind.length?'<p>Şu anda geride · '+behind.map(([p,n])=>esc(planName(p))+' ('+n+' öğe)').join(', ')+' · Bitirme planından yeniden dağıtabilirsin.</p>':'')+
    '<button class="btn sm" id="coach-week">Sonraki haftayı önizle</button></div>';
  return {html,issues};
}
function coachFixed(t){
  return !!(t.rid||t.pp||pinOf(t)||t.seriesDays?.length||!parUntouched(t));
}
// Önceliklendirme sırası. Puan yerine sıralı basamaklar: her görev ilk uyduğu basamakta durur,
// aynı basamakta önce daha çok ertelenen, sonra konu anlatımı (video), sonra kendi sıran gelir.
const COACH_TIERS=['Korunuyor','Tekrar günü','Ertelenmiş','Zayıf konu','Planlı sıra'];
function coachPriority(t,acc,miss){
  const g=dkey(t),i=MK[g]?.[t.konu]?.[0],key=g+'|'+MUF[g]?.[i]?.[0],n=postponed(t),wrong=miss[key]||0,low=accLow(acc[g+'|'+i]);
  if(coachFixed(t))return {tier:0,n,why:'rutin, sabit, seri ya da başlanmış'};
  if(t.rev)return {tier:1,n,why:'tekrar zamanı geldi'};
  if(n)return {tier:2,n,why:n+' kez ertelendi'};
  if(low||wrong)return {tier:3,n,why:wrong?'denemelerde '+wrong+' yanlış/boş':'testlerde doğruluk düşük'};
  return {tier:4,n,why:t.cat==='video'?'konu anlatımı':'senin sıran'};
}
function suggestSchedule(start,end,issues,budget){
  const daily=budget!=null,tasks=Object.values(T),limit=Math.round(S.target*60);
  const first=daily?addD(today,1):addD(end,1),last=addD(first,daily?13:6);
  const load=parExisting({start:first},last),moves=[],kept=[],stuck=[],acc=accMap(),miss=missMap();
  const list=tasks.filter(t=>!t.done&&t.date>=start&&t.date<=end&&(daily||t.date<=today));
  const pr=new Map(list.map(t=>[t.id,coachPriority(t,acc,miss)]));
  const before=(a,b)=>{const x=pr.get(a.id),y=pr.get(b.id);
    return x.tier-y.tier||y.n-x.n||(b.cat==='video')-(a.cat==='video')||(a.order||0)-(b.order||0)};
  const slots=Array.from({length:daily?14:7},(_,i)=>addD(first,i)).filter(d=>d>=today&&wdN(d)!==+(S.off??6));
  const dates=new Map();
  function place(a,t){
    const d=slots.find(d=>{
      if((load[d]||0)+a.minutes>limit)return false;
      if(!t)return true;
      if(tasks.some(x=>x!==t&&(dates.get(x.id)||x.date)===d&&sameTaskSeries(t,x)))return false;
      return true;
    });
    if(!d)return false;
    if(t)dates.set(t.id,d);
    load[d]=(load[d]||0)+a.minutes;moves.push({...a,date:d,total:load[d]});return true;
  }
  let remaining=budget||0;
  // Bugün: süre bitene kadar sırayla al; sığmayan atlanır, sonraki daha kısa iş yine sığabilir.
  for(const t of list.sort(before)){
    const p=pr.get(t.id);
    const a={move:t.id,from:t.date,label:[t.kaynak,t.title].filter(Boolean).join(' · ')||CATS[t.cat],minutes:remDk(t),updated:t.u||0,tier:p.tier,why:p.why};
    if(coachFixed(t)||daily&&a.minutes<=remaining){
      if(daily){remaining-=a.minutes;kept.push({...a,fixed:coachFixed(t),order:t.order??0})}
      continue;
    }
    if(!place(a,t))stuck.push(a);
  }
  for(const {g,k} of issues){
    if(tasks.some(t=>!t.done&&t.rev?.g===g&&t.rev.k===k))continue;
    const a={label:k+' · yanlışları tekrar çöz',minutes:20,g,k,why:'haftalık raporda sorunlu konu'};
    if(!place(a))stuck.push(a);
  }
  const problems=checkCoachPlan(moves.filter(a=>a.move)).problems;
  const reorder=kept.some((a,i)=>i>0&&a.order<kept[i-1].order)&&kept.every(a=>!a.fixed)&&(!S.csort||S.csort==='m');
  return {moves,kept,stuck,problems,remaining,first,last,reorder};
}
function openSchedule(week){
  const daily=!week,used=dayTasks(today).reduce((n,t)=>n+spent(t),0);
  coachSheet(daily?'Bugün için önceliklendir':'Sonraki hafta',
    (daily?'<div class="f"><label for="coach-time">Bugün kalan süre (dk)</label><input id="coach-time" type="number" min="0" max="1440" value="'+Math.max(0,Math.round(60*S.target-used))+'"></div>':'')+
    '<details class="coach-how"><summary>Nasıl sıralanıyor?</summary><ol>'+
      '<li><b>Korunanlar</b> yerinde kalır: rutin, sabitlenen, seri, başlanmış işler ve canlı planlar.</li>'+
      '<li><b>Tekrarı gelenler</b>, sonra <b>ertelenenler</b> (en çok ertelenen önce), sonra <b>zayıf konular</b> (denemede yanlış ya da testlerde düşük doğruluk), en son <b>kendi sıran</b>.</li>'+
      '<li>'+(daily?'Bu sırayla kalan süre dolana kadar bugüne alınır. Sığmayanlar,':'Görevler,')+' günlük hedefi aşmayan ilk boş güne taşınır; telafi günü kullanılmaz.</li></ol></details><div id="coach-list"></div>',
    '<button class="btn primary" id="coach-apply">Önerileri uygula</button>');
  const get=()=>suggestSchedule(week?.start||today,week?.end||today,week?.issues||[],daily?+$('coach-time').value:null);
  let snapshot;
  function draw(){
    const v=get();
    const rows=(a,i)=>'<div class="coach-line"><b>'+(i!=null?(i+1)+'. ':'')+esc(a.label)+'</b><small>'+fmt(a.minutes)+(a.why?' · '+esc(a.why):'')+(a.date?' → '+esc(nice(a.date)):'')+'</small></div>';
    const usedMin=v.kept.reduce((n,a)=>n+a.minutes,0),total=daily?+$('coach-time').value||0:0;
    $('coach-list').innerHTML=(daily?'<p class="coach-sum"><b>Bugün '+v.kept.length+' iş · '+fmt(usedMin)+'</b> / '+fmt(total)+' süre'+(v.moves.length?' · '+v.moves.length+' iş başka güne':'')+'</p>':'')+
      (v.kept.length?'<h3>Bugün bu sırayla</h3>'+(v.reorder?'<p class="hint">Bugünkü görev sırası da buna göre güncellenecek.</p>':'')+v.kept.map((a,i)=>rows(a,i)).join(''):'')+
      (v.remaining<0?'<p class="ppwarn">Korunan işler süreyi '+fmt(-v.remaining)+' aşıyor.</p>':'')+
      (v.moves.length?'<h3>Başka güne ('+esc(nice(v.first))+' – '+esc(nice(v.last))+')</h3>'+v.moves.map(a=>rows(a)).join(''):daily?'':'<p>Uygulanacak öneri yok.</p>')+
      (v.stuck.length?'<p class="ppwarn">Yer bulunamadı. Bunlar değişmeyecek.</p>'+v.stuck.map(a=>rows(a)).join(''):'')+
      v.problems.map(p=>'<p class="ppwarn">'+esc(p)+'</p>').join('');
    snapshot=JSON.stringify(v);
    $('coach-apply').disabled=(!v.moves.length&&!v.reorder)||!!v.problems.length||daily&&(!$('coach-time').checkValidity()||!$('coach-time').value);
  }
  if(daily)$('coach-time').oninput=draw;draw();
  $('coach-apply').onclick=()=>{
    const v=get();if(JSON.stringify(v)!==snapshot||v.problems.length){draw();return toast('Takvim değişti. Kontrol et.')}
    const back=[],created=[];
    if(v.reorder)v.kept.forEach((a,i)=>{const t=T[a.move];back.push(clone(t));t.order=i;put(t)});
    for(const a of v.moves){
      if(a.move){const t=a.move?T[a.move]:null;back.push(clone(t));moveTo(t,a.date)}
      else{
        const t={id:uid(),date:a.date,dk:a.minutes,done:false,title:a.label,ders:a.g,cat:'ser',order:nextOrder(a.date),rev:{g:a.g,k:a.k,s:'rq'}};
        put(t);created.push(t.id);
      }
    }
    closeSheet();render();toast((v.moves.length+Number(v.reorder))+' öneri uygulandı',()=>{back.forEach(t=>put(t));created.forEach(del);render()});
  };
}

// Konu sıcakken. Yalnız bu oturumda tamamlanan videolar öneri üretir.
// Takvimi görüntülemek veya buluttan eski kayıtları almak öneri başlatmaz.
const warmVideos=new Set();
function rememberWarmVideo(t){
  if(t.cat==='video'&&t.done&&t.refs?.length)warmVideos.add(t.id);
}

function warmTest(video){
  if(!video?.done||video.cat!=='video'||video.finishedOn!==today)return null;
  const g=dkey(video),tomorrow=addD(today,1),tasks=Object.values(T);
  // Tek anlamlı müfredat eşleşmesi varsa eş adları da yakala.
  const key=name=>{
    const ids=MK[g]?.[name];
    return ids?.length===1?'#'+ids[0]:trN(name);
  };
  const refs=(video.refs||[]).map(r=>ITEM[r]).filter(it=>it?.konu&&coachGroup(it.src)===g);
  const topics=new Set(refs.map(it=>key(it.konu)).filter(Boolean));
  if(!g||!topics.size)return null;
  const matching=t=>t.cat==='sb'&&dkey(t)===g&&t.date&&
    t.refs?.some(r=>topics.has(key(ITEM[r]?.konu)));
  const tests=tasks.filter(matching).sort((a,b)=>a.date.localeCompare(b.date)||(a.order||0)-(b.order||0));
  const st=itemStatus(null,true);
  for(const topic of topics){
    const same=r=>ITEM[r]&&coachGroup(ITEM[r].src)===g&&key(ITEM[r].konu)===topic;
    // Bir kaynakta birden çok anlatım varsa sonunu bekle. Kısa videolar
    // ve ek soru çözümleri sırf katalogda var diye testi geciktirmesin.
    const lesson=refs.find(it=>same(it.k));
    if(lesson.src.items.some(([name,,type],i)=>type==='a'&&key(name)===topic&&!st[lesson.src.id+'#'+i]?.done))continue;
    if(tasks.some(t=>t.cat==='video'&&dkey(t)===g&&!t.done&&
       t.refs?.some(r=>same(r)&&!st[r]?.done)))continue;
    const first=tests.find(t=>(!t.done||t.finishedOn===today)&&t.refs.some(same));
    // Birden fazla konuyu içeren görevi parçalama, sonraki teste atlama.
    if(!first||first.done||first.date<=tomorrow||!first.refs.every(same)||
       first.refs.some(r=>st[r]?.done||st[r]?.plan!==first.date))continue;
    if(tests.some(t=>t!==first&&t.refs.some(r=>first.refs.includes(r))))continue;
    const minutes=remDk(first);
    if(!minutes)continue;
    const a={video:video.id,id:first.id,from:first.date,updated:first.u||0,
      label:[g,lesson.konu,first.kaynak,first.refs.length>1?first.refs.length+' test':ITEM[first.refs[0]].ad].filter(Boolean).join(' · '),
      minutes,choices:[],reason:''};
    if(coachFixed(first)){
      a.reason='Sabit, başlanmış veya plana bağlı görev korunuyor.';
      return a;
    }
    const lag=S.plans?.[video.pp]?.p?.lag;
    for(const date of [today,tomorrow]){
      if((lag&&date===today)||wdN(date)===+(S.off??6))continue;
      if(tasks.some(t=>t.date===date&&sameTaskSeries(t,first)))continue;
      const check=checkCoachPlan([{move:first.id,date,minutes}]);
      // Başka günün videosu bugün tamamlanmış olabilir.
      const extra=tasks.reduce((n,t)=>n+(t.done&&t.finishedOn===date&&t.date!==date?spent(t):0),0);
      if(!check.problems.length&&check.loads[date]+extra<=Math.round(S.target*60))a.choices.push(date);
    }
    if(!a.choices.length)a.reason='Bugün veya yarın için süreye ve kaynak sırasına uyan yer yok.';
    return a;
  }
  return null;
}

function renderWarmTests(){
  for(const id of warmVideos){
    const video=T[id];
    if(!video?.done||video.finishedOn!==today){warmVideos.delete(id);continue}
    if(cur!==today&&cur!==video.date)continue;
    const a=warmTest(video);
    if(!a){warmVideos.delete(id);continue}
    const buttons=a.choices.map((date,i)=>'<button class="btn sm" id="warm-'+i+'">'+
      (date===today?'Bugüne taşı':'Yarına taşı')+'</button>').join('');
    $('sum').insertAdjacentHTML('beforeend','<section class="coach-line" aria-label="Konu sıcakken">'+
      '<b>Konu sıcakken</b><span>'+esc(a.label)+'</span><small>'+esc(nice(a.from))+' · '+fmt(a.minutes)+
      (a.reason?' · '+a.reason:'')+'</small><div class="coach-actions">'+buttons+
      '<button class="btn sm" id="warm-keep">Planı koru</button></div></section>');
    $('warm-keep').onclick=()=>{warmVideos.delete(id);render()};
    a.choices.forEach((date,i)=>{
      $('warm-'+i).onclick=()=>{
        if(!warmVideos.has(id)||JSON.stringify(warmTest(T[id]))!==JSON.stringify(a)){
          render();return toast('Takvim değişti. Öneriyi tekrar kontrol et.');
        }
        const task=T[a.id],back=clone(task);
        warmVideos.delete(id);moveTo(task,date);
        const version=task.u;
        render();toast('Test '+(date===today?'bugüne':'yarına')+' taşındı',()=>{
          if(!T[a.id]||T[a.id].u!==version||T[a.id].date!==date)return;
          put(back);render();
        });
      };
    });
    break;
  }
}
