function mkPoolButton(){
  return mkEnabled('pool')?'<button class="btn" type="button" id="mk-send" title="Takvime yazmadan kaydet">Havuza ekle</button>':'';
}
function mkSendPlan(kind,R,P){
  // Mevcut bitirme planının günlerini, hızını ve kaynaklarını koruyarak
  // onaylanabilir haftalık planı aç. Karma seçimlerde eski ekleme yolu korunur.
  if((kind==='sp'||kind==='pp')&&R.cnt){
    const ids=kind==='sp'?[P.s.id]:[P.v,...P.sb],src=SRC.find(s=>s.id===ids[0]);
    const g=src&&src.exam+' '+src.ders,prior=S.mkRoutes?.[g];
    const extra=ids.filter(id=>!prior?.stages?.some(s=>s.src===id));
    const end=kind==='sp'&&P.fix==='date'?P.goal:planLast(R);
    if(g&&end&&extra.length){
      const stages=[...(prior?.stages||[]),...extra.map(id=>({src:id,label:'',match:'',optional:false}))];
      const seed={start:P.start,end,days:[...P.days],speed:R.speed||P.speed,pair:true,...prior,stages};
      return mkRoadmap(g,monday(P.start),()=>mkPool(monday(P.start)),seed);
    }
    if(prior&&!extra.length)return mkPool(monday(P.start));
  }
  const refs=new Set(),st=itemStatus(null,true);
  function take(days){
    for(const d of Object.keys(days||{}).sort()){
      const o=days[d];
      for(const it of o.its||[...(o.v||[]),...Object.values(o.b||{}).flat()])if(it?.k)refs.add(it.k);
    }
  }
  if(kind==='x')for(const o of R.sel)for(const {it} of o.items)refs.add(it.k);
  else take(R.days);
  if(!refs.size)return toast(R.err||'Yeni konu yok. Etkin planlar zaten havuzda görünür.');
  const m={...S.mkTopics},known=new Set(Object.values(m).map(x=>x.ref));
  let n=0;
  for(const ref of refs){
    if(known.has(ref)||st[ref]?.done||st[ref]?.plan||!ITEM[ref])continue;
    const it=ITEM[ref],id=uid(),g=it.src.exam+' '+it.src.ders;
    m[id]={id,kind:'ref',g,ref,speed:it.src.type==='video'?parVideoSpeed(R.speed||P.speed):0};
    n++;
  }
  if(n){
    if(new TextEncoder().encode(JSON.stringify({...S,mkTopics:m})).length>950000)return toast('Ayar depolama sınırına ulaşıldı. Önce biten konuları çıkar.');
    S.mkTopics=m;saveSettings();
  }
  closeSheet();render();
  mkPool(monday(P.start||today));
  toast(n?n+' çalışma havuza eklendi. Takvim değişmedi.':'Bu çalışmalar zaten havuzda veya takvimde.');
}
function mkPoolPlans(){
  const linked=new Set(Object.values(S.mkTopics||{}).map(e=>e.pid));
  return PLANS().filter(p=>!linked.has(p.id)).map(p=>({id:'auto-'+p.id,pid:p.id,kind:'plan',auto:true,title:planName(p),g:p.p.g||'Diğer'}));
}
function mkPoolSummary(){
  const n=PLANS().length+Object.keys(S.mkRoutes||{}).length;
  return n?n+' etkin plan · Haftalık ders hedefleri':'Bitiş tarihini seç, haftanın konularını yerleştir';
}
function mkPool(start=monday(today)){
  const entries=()=>Object.values(S.mkTopics||{}),tasks=()=>Object.values(T);
  const sum=a=>a.reduce((v,r)=>v+r.min,0);
  const stamp=()=>JSON.stringify([today,T,S.mkTopics,S.rut,S.rskip,S.plans,S.pre,S.target,S.speed,S.mkRoutes,S.pins,S.off,S.weekTargets,mkOwner]);
  const sig=t=>JSON.stringify(t,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(i=>[i,v[i]])):v);
  const group=t=>dkey(t)||'Diğer';
  let week=monday(typeof start==='string'&&/^\d{4}-\d\d-\d\d$/.test(start)?start:today);
  if(week<monday(today))week=monday(today);
  if(week===monday(today)&&wdN(today)===6&&+(S.off??6)===6)week=addD(week,7);
  let mode='',subject='TYT-AYT Geometri',rows=[],dates=[],filter='',notice='',base='',source='';
  const picks=new Map(),open=new Set(),queries=new Map(),limits=new Map();
  const opt=(v,title,on)=>'<option value="'+esc(v)+'"'+(on?' selected':'')+'>'+esc(title)+'</option>';
  const btn=(a,label,cls='')=>'<button type="button" class="btn sm '+cls+'" data-pool="'+a+'">'+label+'</button>';
  const css=`<style>
  #mkp{display:grid;gap:12px;overflow-wrap:anywhere}
  #mkp :is(select,input:not([type=checkbox]),textarea){box-sizing:border-box;width:100%;min-width:0;border:1px solid var(--line);border-radius:10px;background:var(--paper);color:var(--ink);padding:10px;font:inherit}
  #mkp :is(label,summary){cursor:pointer}
  #mkp input[type=checkbox]{accent-color:var(--mark);width:18px;height:18px;flex:none}
  #mkp .mp-flex,#mp-foot{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
  #mkp .mp-grow,#mp-foot .btn{flex:1;min-width:0}
  #mkp .mp-box{padding:12px;border:1px solid var(--line);border-radius:14px;min-width:0;display:grid;gap:9px}
  #mkp summary{padding:12px 0;font-weight:700}
  #mkp small{display:block;line-height:1.45;font-weight:450;font-size:.8rem;color:var(--muted)}
  #mkp .mp-row{border-top:1px solid var(--line);padding:10px 1px;font-size:.91rem;line-height:1.4}
  #mkp .mp-load{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;text-align:center;font-size:.75rem}
  #mkp .mp-load div{background:var(--paper);border-radius:8px;padding:7px 0}
  #mkp .mp-load b{display:block;margin-top:3px;font-size:.75rem}
  #mkp .mp-load .over{color:#b84a27;background:#fff1d8}
  #mkp .mp-cut{border:0;color:var(--muted);background:none;font-size:1.1rem;padding:7px}
  #mkp .mp-choice{max-height:34vh;overflow:auto}
  #mkp .mp-note{background:color-mix(in srgb,var(--mark) 9%,var(--paper));padding:10px;border-radius:10px;font-size:.86rem}
  #mp-foot .btn{white-space:normal}
  </style>`;
  coachSheet('Konu Havuzu',css+'<div id="mkp"></div>','<div id="mp-foot"></div>');
  const el=$('mkp'),foot=$('mp-foot'),scroll=el.parentElement;
  const say=msg=>{notice=msg;draw();scroll.scrollTop=0};
  let batchGroup='',drafts,locks,capacities,routes,routeData,overview=false,showAll=false,ai=[],carry=[],pinPanel='',saveFailed=false;
  
  const validDay=d=>dates.includes(d)&&d>=today;
  const routeOf=g=>routeData.get(g);
  const isOff=d=>wdN(d)===+(S.off??6);
  const assign=a=>a.map(({r,d})=>({key:r.key,g:r.g,d,min:r.min,title:r.title,cat:r.it?.src.type||r.t?.cat||r.routine?.cat||'ser',refs:r.it?[r.ref]:(r.t?.refs||[]),taskId:r.t?.id}));
  function persist(){
    const times=Object.fromEntries(rows.filter(r=>picks.has(r.key)).map(r=>[r.key,r.min]));
    saveFailed=!drafts.write({picks:[...picks],locks:[...locks],capacities,ai,times,carry});
  }
  function restore(){
    const data=drafts.read();
    locks=new Set((data.locks||[]).filter(d=>d>=today&&monday(d)===week));
    ai=data.ai||[];carry=data.carry||[];
    capacities=Object.fromEntries(Array.from({length:7},(_,i)=>{const d=addD(week,i);return [d,data.capacities?.[d]??Math.round(S.target*60)]}));
    picks.clear();collect();
    for(const row of rows)if(row.kind==='carry')open.add(row.g);
    const keys=new Map(rows.map(r=>[r.key,r]));
    let missed=0;
    for(const [k,ds] of data.picks||[]){
      const item=keys.get(k);if(!item||item.lock){missed++;continue}
      const valid=ds.filter(d=>validDay(d)&&!occupied(item,d)).slice(0,item.repeat?7:1);
      if(ds.length!==valid.length)missed++;
      picks.set(k,valid);
    }
    if(missed)notice=missed+' seçim artık uygun değil. Takvimi tekrar kontrol et.';
    overview=false;pinPanel='';
  }
  function loadWeek(){
    drafts=mkDrafts(week);notice='';batchGroup='';open.clear();filter='';queries.clear();restore();
  }
  function collect(){
    dates=Array.from({length:7},(_,i)=>addD(week,i));
    const st=itemStatus(null,true),all=tasks(),list=[],acc=accMap(),seen=new Set();
    routes=S.mkRoutes||{};routeData=new Map();
    const byRef=new Map(entries().filter(e=>e.ref).map(e=>[e.ref,e]));
    for(const [g,route] of Object.entries(routes)){
      const data=mkRouteCompute(g,route,week,locks,st,acc);
      routeData.set(g,data);
      for(const x of data.raw){
        if(seen.has(x.ref))continue;
        seen.add(x.ref);
        if(x.done||x.planned)continue;
        const z=byRef.get(x.ref);
        // Önceki haftanın payından takvime girmemiş iş de sırada bekler. Atlanırsa kaynağın sonraki işleri onaylanamaz.
        list.push({...x,due:x.due||x.prior,id:z?.id||'',key:'ref:'+x.ref,kind:'route',lock:'',
          sub:uniq([x.sub,x.label,x.tip].filter(Boolean)).join(' · ')});
      }
    }
    for(const a of ai){
      const it=ITEM[a.ref];if(!it||it.src.hidden||st[a.ref]?.done||st[a.ref]?.plan||seen.has(a.ref))continue;
      seen.add(a.ref);list.push({id:'',key:'ref:'+a.ref,ref:a.ref,kind:'route',it,g:it.src.exam+' '+it.src.ders,
        due:true,title:it.ad,sub:it.src.name+' · Yapay zekâ',speed:a.speed,min:Math.max(1,Math.round(a.speed?itemMin(it,a.speed):itemMinS(it)))});
    }
    for(const e of [...entries(),...mkPoolPlans()]){
      const r={...e,key:e.id,sub:'',lock:'',due:true};
      if(e.kind==='plan'){
        const p=S.plans?.[e.pid],ts=all.filter(t=>t.pp===e.pid&&!t.done).sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
        if(!p||!ts.length)continue;
        for(const t of ts)list.push({...r,key:'task:'+t.id,g:dkey(t)||e.g,t,due:t.date<=dates[6],
          title:uniq([t.konu,t.title].filter(Boolean)).join(' · ')||t.kaynak,min:remDk(t),
          sub:[e.title,t.kaynak,t.date<week?'Önceki hafta':null,trDate(t.date)].filter(Boolean).join(' · '),
          lock:!parUntouched(t)||pinOf(t)||t.rid?'Başlanmış veya sabit':''});
        continue;
      }
      if(e.kind==='ref'){
        if(seen.has(e.ref))continue;seen.add(e.ref);r.key='ref:'+e.ref;
        const it=r.it=ITEM[e.ref],s=st[e.ref];
        if(s?.plan&&all.some(t=>S.plans?.[t.pp]&&t.refs?.includes(e.ref)))continue;
        if(it){
          r.title=uniq([it.konu,it.ad].filter(Boolean)).join(' · ');r.sub=it.src.name;
          r.min=Math.max(1,Math.round(e.speed?itemMin(it,e.speed):itemMinS(it)));
        }
        r.lock=!it?'Kaynak bulunamadı':s?.done?'Tamamlandı':s?.plan?'Takvimde · '+nice(s.plan):'';
      }else if(e.kind==='routine'){
        const a=r.routine=S.rut?.[e.rid];
        if(!a)r.lock='Rutin kaldırıldı';
        else{
          r.title=a.title;r.min=+a.dk||e.min;
          r.sub='Rutin · '+daysLblA(a.days,a.alt)+' · Ek gün seç';
          if(!r.min)r.lock='Rutine süre girilmeli';
          if(a.kaynak&&a.cat==='den')r.lock='Sıralı deneme · Rutin günlerinden yönet';
        }
      }else if(!e.repeat){
        const t=all.find(t=>t.poolKey===e.id);
        if(t)r.lock=t.done?'Tamamlandı':'Takvimde · '+nice(t.date);
      }else r.sub='Tekrarlanabilir';
      if(r.lock)r.due=false;
      list.push(r);
    }
    const source=addD(week,-7),blocked=new Set(mkDrafts(source).read().locks||[]),carried=[];
    for(const id of uniq(carry)){
      const t=T[id];
      if(!mkCarryable(t,source,blocked,true))continue;
      carried.push({kind:'carry',key:'carry:'+id,t,g:group(t),min:remDk(t),due:true,lock:'',
        title:t.title||t.konu||t.kaynak||'Görev',sub:trDate(t.date)+' · Önceki haftadan'});
    }
    // Önceki haftadan kalan iş kaynağında daha önde durur, takvime de önce yazılır.
    carried.sort((a,b)=>a.t.date.localeCompare(b.t.date)||(a.t.order||0)-(b.t.order||0));
    rows=[...inOrder(carried),...list];base=stamp();
  }
  function occupied(r,d){
    if(r.t)return r.t.date===d;
    if(r.it||(!r.repeat&&!r.routine))return false;
    const a=r.routine;
    return (a&&d>=(a.from||today)&&rutOn(a,d)&&!S.rskip?.[a.id]?.[d])||tasks().some(t=>t.date===d&&(t.poolKey===r.id||(a&&(t.rid===a.id||t.poolRut===a.id))||(!r.it&&t.title===r.title&&group(t)===r.g)));
  }
  const lockedItem=r=>!!(r.t&&locks.has(r.t.date))||(picks.get(r.key)||[]).some(d=>locks.has(d));
  const available=(r,d)=>validDay(d)&&!r.lock&&!occupied(r,d)&&!locks.has(d)&&!(r.t&&locks.has(r.t.date));
  // Aynı kaynağın işlerini, listede kapladıkları yerleri değiştirmeden kendi aralarında kaynak sırasına sokar.
  function inOrder(list,row=x=>x,group=()=>''){
    const out=list.slice(),by=new Map();
    list.forEach((x,i)=>{
      const r=row(x),k=r.ref||(r.t?.refs||[]).find(k=>ITEM[k]);if(!ITEM[k])return;
      const id=ITEM[k].src.id+group(x);if(!by.has(id))by.set(id,[]);
      by.get(id).push({x,i,n:+k.slice(k.lastIndexOf('#')+1)});
    });
    for(const a of by.values()){
      const slots=a.map(v=>v.i);
      a.sort((p,q)=>p.n-q.n).forEach((v,j)=>{out[slots[j]]=v.x});
    }
    return out;
  }
  const active=()=>inOrder(rows.flatMap(r=>(picks.get(r.key)||[]).map(d=>({r,d}))),x=>x.r,x=>x.d);
  function loads(){
    const v=parExisting({start:week},dates[6]);
    for(const {r,d} of active()){
      if(r.t)v[r.t.date]=Math.max(0,(v[r.t.date]||0)-r.min);
      v[d]=(v[d]||0)+r.min;
    }
    return v;
  }
  function distribute(kind){
    const whole=kind==='whole',fill=kind==='fill',manual=!whole&&!fill;
    const inFilter=r=>!filter||r.g===filter,moved=r=>r.kind==='carry'&&picks.has(r.key);
    const replaced=rows.some(r=>picks.has(r.key)&&!lockedItem(r)&&inFilter(r)&&!moved(r));
    if(whole&&replaced&&!confirm('Kilitli günler ve önceki haftadan aktardıkların korunur. Diğer taslak seçimlerinin yerine yeni öneri hazırlansın mı?'))return;
    // Önceki haftadan aktarılan iş seçili kalır, yalnız günü yeniden belirlenir.
    if(whole)for(const r of rows)if(!lockedItem(r)&&inFilter(r)){if(moved(r))picks.set(r.key,[]);else picks.delete(r.key)}
    const v=loads(),placed=new Map(),spent={},stop=new Set(),examined=new Map();
    const stats=StudyWeek.summary(tasks(),week).by;
    const assigned=active(),coverage=new Map();
    for(const [g,data] of routeData)coverage.set(g,mkCoverage(data,week,assigned).total);
    const offset=g=>(StudyWeek.goal(g,week)||!routeOf(g))?(stats[g]?.p||0)+(spent[g]||0):coverage.get(g);
    const refsOf=r=>r.ref?[r.ref]:r.t?.refs||[];
    for(const {r,d} of active()){
      for(const k of refsOf(r))placed.set(k,d);
      if(!r.t||!dates.includes(r.t.date))spent[r.g]=(spent[r.g]||0)+r.min;
    }
    const st=itemStatus(null,true),automatic=whole||fill;
    const goalOf=g=>StudyWeek.goal(g,week)||routeOf(g)?.current||0;
    let added=0,missed=0;
    // Payı uygun günlerin kalan dakikalarına orantılı böl. Her işin süre
    // ortası hangi dilime düşüyorsa oraya yerleştir, kaynak sırasını koru.
    const ideal=new Map(),batches=new Map(),shares=[];
    // Önce aktarılanlar yerleşir, yeni işler kalan boşluğa göre dağılır.
    const waiting=()=>rows.filter(r=>moved(r)&&!picks.get(r.key).length&&!lockedItem(r)&&inFilter(r));
    const oldRefs=new Set(rows.filter(moved).flatMap(refsOf));
    waiting().forEach(place);
    for(const x of rows){
      if(x.kind==='carry'||x.lock||lockedItem(x)||picks.get(x.key)?.length||(!picks.has(x.key)&&(manual||x.t||!x.due||x.optional||x.routine)))continue;
      if(!batches.has(x.g))batches.set(x.g,[]);
      batches.get(x.g).push(x);
    }
    for(const [g,batch] of batches){
      const data=routeOf(g),target=StudyWeek.goal(g,week)||data?.current||0;
      const ordered=batch.filter(x=>x.it);
      let total=sum(ordered);
      if(!manual&&target)total=Math.min(total,Math.max(0,target-offset(g)));
      const days=dates.filter(d=>validDay(d)&&!locks.has(d)&&!isOff(d)&&(!data||data.days.includes(wdN(d))&&d>=data.start&&d<=data.end));
      const free=days.map(d=>Math.max(0,capacities[d]-(v[d]||0))),room=free.reduce((x,y)=>x+y,0);
      if(!room||!total)continue;
      shares.push({ordered,total,days,free,room});
    }
    // Haftaya sığmıyorsa her dersin payı aynı oranda kısalır.
    const space=dates.reduce((n,d)=>n+(validDay(d)&&!locks.has(d)&&!isOff(d)?Math.max(0,capacities[d]-(v[d]||0)):0),0);
    const scale=Math.min(1,space/Math.max(1,shares.reduce((n,x)=>n+x.total,0)));
    for(const {ordered,total,days,free,room} of shares){
      let m=0,index=0,bound=free[0];
      for(const r of ordered){
        while(index+1<days.length&&bound*total*scale<(m+r.min/2)*room)bound+=free[++index];
        ideal.set(r.key,days[index]);m+=r.min;
      }
    }
    function place(r){
      const data=routeOf(r.g),goal=goalOf(r.g);
      const remaining=goal-offset(r.g);
      const chosen=picks.has(r.key);
      if(lockedItem(r)||r.lock||picks.get(r.key)?.length||(!chosen&&manual))return;
      if(!chosen&&automatic&&(!r.due||r.optional||r.t||r.routine||(!r.it&&!goal)||(fill&&!goal)))return;
      if(filter&&r.g!==filter&&!chosen)return;
      if(!chosen&&r.kind!=='route'&&!goal)return;
      const src=r.it?.src.id||r.t?.pp;
      if(!chosen&&src&&stop.has(src))return;
      if(!chosen&&goal&&!(r.kind==='route'&&!StudyWeek.goal(r.g,week))&&(remaining<=0||r.min>remaining)){
        if(src)stop.add(src);return;
      }
      let from=week,to=dates[6],match='',late='';
      const old=r.kind==='carry',parts=r.it?[r.it]:old?refsOf(r).map(k=>ITEM[k]).filter(it=>it&&it.src.type!=='den'):[];
      if(parts.length){
        const s=parts[0].src,all=examined.get(s.id)||soloItems(s);examined.set(s.id,all);
        const own=new Set(parts.map(it=>it.k)),at=parts.map(it=>all.indexOf(it)).filter(i=>i>=0),k=it=>placed.get(it.k)||st[it.k]?.plan;
        const head=at.length?Math.min(...at):0,tail=at.length?Math.max(...at)+1:all.length;
        for(const it of all.slice(0,head))if(k(it)>from)from=k(it);
        // Takvimde önüne geçilmiş işten önce yer yoksa atlanan iş sonraki uygun güne konur.
        for(const it of all.slice(tail)){
          // Aktarılan iş, ondan önce atlanmış işi haftanın dışında bırakmasın. Mümkünse önüne, yoksa sonrasına konur.
          if(placed.has(it.k)&&oldRefs.has(it.k)){if(!late||placed.get(it.k)<late)late=placed.get(it.k)}
          else if(placed.has(it.k)){if(placed.get(it.k)<to)to=placed.get(it.k)}
          else if(st[it.k]?.plan&&!st[it.k].done&&(!late||st[it.k].plan<late))late=st[it.k].plan;
        }
        if(data){
          const mine=old?data.raw.filter(x=>own.has(x.ref)):[r];
          const related=data.raw.filter(x=>!own.has(x.ref)&&mine.some(y=>mkPriorStage(x,y)));
          // Aktarılan iş zaten bir kez planlanmıştı, videosu henüz planda yok diye bekletilmez.
          if(!old&&related.some(x=>!k(x.it))){missed++;stop.add(src);return}
          for(const x of related){if(k(x.it)>from)from=k(x.it);if(x.it.src.type==='video')match=k(x.it)}
        }
      }
      const idealDay=ideal.get(r.key);
      // Aktarılan iş haftanın yer olan ilk gününe konur, aynı kaynağın yeni işlerini bekletmez.
      const score=d=>old?dates.indexOf(d):(idealDay?Math.abs(dates.indexOf(d)-dates.indexOf(idealDay))*.7:0)+
        (match&&routes[r.g]?.pair&&(d===match||d===addD(match,1))?-.38:0)+(v[d]||0)/Math.max(1,capacities[d]);
      const choices=dates.filter(d=>!isOff(d)&&available(r,d)&&d>=from&&d<=to&&(!data||data.days.includes(wdN(d))&&d>=data.start&&d<=data.end)&&(v[d]||0)+r.min<=capacities[d])
        .sort((a,b)=>score(a)-score(b));
      const d=late&&choices.find(d=>d<=late)||choices[0];
      if(!d){if(!old){missed++;if(src)stop.add(src)}return}
      picks.set(r.key,[d]);if(!old)added++;
      if((r.kind==='route'&&!r.optional||old)&&coverage.has(r.g))coverage.set(r.g,coverage.get(r.g)+r.min);
      for(const k of refsOf(r))placed.set(k,d);
      if(!r.t||!dates.includes(r.t.date))spent[r.g]=(spent[r.g]||0)+r.min;
      if(r.t)v[r.t.date]=Math.max(0,(v[r.t.date]||0)-r.min);
      v[d]=(v[d]||0)+r.min;
    }
    // Sıradaki işi hep payının en gerisindeki dersten al. Böylece baştaki ders bütün haftayı doldurmaz.
    const queues=new Map();
    for(const r of rows)if(r.kind!=='carry'){if(!queues.has(r.g))queues.set(r.g,[]);queues.get(r.g).push(r)}
    const lines=[...queues].map(([g,list])=>({g,list,i:0}));
    const filled=g=>goalOf(g)?offset(g)/goalOf(g):-1;
    for(;;){
      let next=null,low=Infinity;
      for(const q of lines)if(q.i<q.list.length){const f=filled(q.g);if(f<low){low=f;next=q}}
      if(!next)break;
      place(next.list[next.i++]);
    }
    // Sığmayan aktarılmış iş kendi gününde kalır, onayı kapatmaz.
    const out=waiting(),kept=rows.filter(r=>moved(r)&&inFilter(r)).length-out.length;
    if(automatic)out.forEach(r=>picks.delete(r.key));
    overview=true;pinPanel='';
    say((added?added+' iş taslağa yerleştirildi.':kept?'':'Uygun yeni iş bulunamadı.')+(kept?(added?' ':'')+'Önceki haftadan aktardığın '+kept+' iş'+(added?' de':'')+' günlere kondu.':'')+
      (out.length?' Aktardığın '+out.length+' iş '+(automatic?'haftaya sığmadı, eski gününde kaldı.':'için uygun gün yok.'):'')+(missed?' '+missed+(automatic?' kaynakta sıradaki iş haftaya sığmadı.':' iş için uygun gün bulunamadı.'):'')+(scale<1&&automatic?' Süre bütün paylara yetmiyor. Dersler aynı oranda dolduruldu.':'')+' Takvim değişmedi.');
  }
  function addBox(){
    const glist=GORD.map(g=>opt(g,g,subject===g)).join('');
    const g='<label>Ders<select id="mp-g">'+glist+'</select></label>';
    let body='';
    if(mode==='goal')body=g;
    if(mode==='custom')body=g+'<label>Konular · her satıra bir konu<textarea rows="4" id="mp-title" maxlength="3000" placeholder="Üçgende açı&#10;Açıortay"></textarea></label><label>Konu başına dakika<input type="number" min="1" max="1440" id="mp-min" value="45"></label><label class="mp-flex"><input type="checkbox" id="mp-repeat">Aynı konuyu birkaç güne koyabilirim</label>';
    if(mode==='ref'){
      const sources=SRC.filter(s=>!s.hidden&&s.items.length&&s.exam+' '+s.ders===subject);
      const s=sources.find(s=>s.id===source)||sources[0];
      source=s?.id||'';
      const st=itemStatus(null,true);
      body=g+(s?'<label>Kaynak<select id="mp-src">'+sources.map(x=>opt(x.id,CATS[x.type]+' · '+x.name,x===s)).join('')+'</select></label><input id="mp-find" type="search" aria-label="Konu ara" placeholder="Konu veya test ara"><div class="mp-choice">'+s.items.map((_,i)=>{
        const k=s.id+'#'+i,it=ITEM[k],o=st[k],why=o?.done?'Bitti':o?.plan?'Takvimde':entries().some(e=>e.ref===k)?'Havuzda':'';
        return '<label class="mp-flex mp-row"><input type="checkbox" value="'+esc(k)+'" '+(why?'disabled':'')+'><span class="mp-grow">'+esc(it.konu||it.ad)+'<small>'+esc(it.ad)+' · '+fmt(itemMinS(it))+' '+esc(why)+'</small></span></label>';
      }).join('')+'</div>':'Bu derste kaynak bulunamadı.');
    }
    if(mode==='routine'){
      body=g+'<small>Dersi belirtilmemiş rutinler seçtiğin derse eklenir. Tekrar günleri değişmez.</small>'+
        (RUT().map(a=>{
          const exists=entries().some(e=>e.rid===a.id);
          return '<label class="mp-flex mp-row"><input type="checkbox" value="'+esc(a.id)+'" '+(exists?'disabled':'')+'><span class="mp-grow">'+esc(a.title)+'<small>'+esc(daysLblA(a.days,a.alt)+' · '+fmt(+a.dk||0))+(exists?' · Havuzda':'')+'</small></span></label>';
        }).join('')||'<small>Henüz kayıtlı rutin yok. Görev eklerken tekrar günlerini seçebilirsin.</small>');
    }
    return '<div class="mp-box">'+body+'<div class="mp-flex">'+btn('cancel','Vazgeç')+btn('save',mode==='goal'?'Hedef belirle':'Havuza ekle','primary')+'</div></div>';
  }
  function save(){
    if(mode==='goal'){mode='';return editGoal(subject)}
    const m={...S.mkTopics},add=e=>{const id=uid();m[id]={id,...e};open.add(e.g)};
    const list=[...el.querySelectorAll('.mp-box input[type=checkbox]:checked')].map(x=>x.value);
    if(mode==='custom'){
      const min=Number($('mp-min').value);
      const titles=uniq($('mp-title').value.split('\n').map(x=>x.trim()).filter(Boolean));
      if(!titles.length||!Number.isInteger(min)||min<1||min>1440)return toast('Konu ve geçerli süre gir');
      for(const title of titles)if(!Object.values(m).some(e=>e.kind==='custom'&&e.g===subject&&e.title===title))
        add({kind:mode,g:subject,title,min,repeat:$('mp-repeat').checked});
    }else for(const id of list){
      if(mode==='ref'){
        const it=ITEM[id];if(!it||entries().some(e=>e.ref===id))continue;
        add({kind:mode,g:subject,ref:id,title:uniq([it.konu,it.ad].filter(Boolean)).join(' · '),min:Math.max(1,Math.round(itemMinS(it)))});
      }else if(mode==='routine'){
        const a=S.rut?.[id];if(!a||entries().some(e=>e.rid===id))continue;
        add({kind:mode,rid:id,g:a.ders?(a.exam?dkey(a):GORD.find(g=>g.endsWith(' '+a.ders))||subject):subject,title:a.title,min:+a.dk||0,repeat:true});
      }
    }
    const count=Object.keys(m).length-entries().length;
    if(!count)return toast('Yeni bir kayıt seç');
    S.mkTopics=m;saveSettings();mode='';filter='';collect();say(count+' kayıt havuza eklendi. Takvimin değişmedi.');
  }
  function review(){
    const a=active(),v=loads();
    const actions=a.filter(({r})=>r.it||r.t).map(({r,d})=>r.it?{ref:r.it.k,date:d,minutes:r.min}:{move:r.t.id,date:d,minutes:r.min,carried:r.kind==='carry'});
    const problems=checkCoachPlan(actions,0,{limit:false,routeData,from:week>today?week:today,passed:true}).problems;
    const placed=new Map(a.flatMap(({r,d})=>(r.ref?[r.ref]:r.t?.refs||[]).map(k=>[k,d])));
    for(const {r,d} of a)if(r.kind==='carry'){
      if(!mkCarryable(r.t,addD(week,-7),new Set(mkDrafts(addD(week,-7)).read().locks||[]),true))problems.push('Aktarılan iş değişti. Havuzu yeniden aç.');
      const data=routeOf(r.g);
      if(!data)continue;
      for(const x of data.raw.filter(x=>r.t.refs?.includes(x.ref))){
        if(!data.days.includes(wdN(d))||d<data.start||d>data.end)problems.push('Aktarım bitiş planının günlerine uymuyor.');
      }
    }
    for(const {r,d} of a)if(r.kind==='route'&&routeOf(r.g)){
      const data=routeOf(r.g);
      const missing=data.raw.find(x=>mkPriorStage(x,r)&&(!placed.has(x.ref)&&!x.planned||(placed.get(x.ref)||x.planned)>d));
      if(!data.days.includes(wdN(d))||d<data.start||d>data.end){problems.push(r.g+' için ders günü veya tarih aralığı dışında. Bitiş planını kontrol et.');break}
      if(missing){problems.push('Önce '+missing.title+' çalışmasını yerleştir.');break}
    }
    if(!a.length||[...picks.values()].some(ds=>!ds.length))problems.push('Seçtiğin her konuya gün ata.');
    if(a.some(({r,d})=>!validDay(d)||r.lock||occupied(r,d)))problems.push('Aynı görev o günde zaten var.');
    if(dates.some(d=>a.some(x=>x.d===d)&&(v[d]||0)>capacities[d]))problems.push('Günlük hedef aşılıyor. Başka bir gün seç.');
    return {a,v,problems};
  }
  // Aynı gün aynı kaynağın ve konunun ardışık işlerini en fazla 90 dakikalık tek görevde topla.
  // Video görevi ilk, test görevi son parçasının yerinde durur. Böylece test, konunun videosundan önceye geçmez.
  function bundle(a){
    const out=[],pos=new Map();
    const at=it=>{
      const s=it.src;
      if(!pos.has(s.id))pos.set(s.id,new Map(soloItems(s).map((x,i)=>[x.k,i])));
      return pos.get(s.id).get(it.k);
    };
    a.forEach((x,i)=>{
      const {r,d}=x,it=!r.t&&r.it;
      const b=it&&it.src.type!=='den'&&out.find(b=>b.d===d&&b.its&&b.its[0].src===it.src&&b.its[0].konu===it.konu&&b.r.speed===r.speed&&at(b.its.at(-1))+1===at(it)&&b.min+r.min<=90);
      if(b){b.its.push(it);b.min+=r.min;if(it.src.type==='sb')b.rank=i}
      else out.push({r,d,its:it?[it]:null,min:r.min,rank:i});
    });
    return out.sort((a,b)=>a.rank-b.rank);
  }
  function commit(){
    if(base!==stamp()){picks.clear();collect();return say('Takvim veya havuz değişti. Seçimini yenile.')}
    const {a,problems}=review();
    if(problems.length)return say(problems.join(' '));
    if(!overview){overview=true;pinPanel='';return say('Kontrolleri incele. Takvime eklemek için tekrar onayla.')}
    const packs=bundle(a),moving=a.filter(x=>x.r.t).length;
    const adding=packs.length-moving;
    if(!confirm([adding&&adding+' görev eklenecek',moving&&moving+' görev taşınacak'].filter(Boolean).join(', ')+'. Takvime uygulansın mı?'))return;
    const records=[];
    saveTogether(()=>{for(const {r,d,its,min} of packs){
      const before=r.t?clone(r.t):null;
      let t=r.t;
      if(t)moveTo(t,d);
      else if(its){t=mkSrcTask(d,r.it.src.type,r.it.src,its,undefined,r.speed);if(!t.title||!t.dk){t.title=t.title||r.it.ad;t.dk=t.dk||min;put(t)}}
      else{
        const z=r.routine;
        t={id:uid(),cat:z?.cat||'ser',date:d,order:nextOrder(d),title:r.title,konu:r.title,exam:z?.exam||r.g.split(' ')[0],ders:z?.ders||r.g.split(' ').slice(1).join(' '),soru:+z?.soru||0,refs:[],note:z?.note||'',dk:r.min,done:false,poolKey:r.id};
        if(z)t.poolRut=z.id;
        put(t);
      }
      const part=before&&(before.pact||before.seen?.length)&&T[SPLITS[t.id]?.cid];
      records.push({id:t.id,before,after:sig(t),part:part?{id:part.id,after:sig(part)}:null});
    }});
    try{localStorage.setItem(LS+'-pool-last-'+mkOwner,JSON.stringify(records))}catch{}
    picks.clear();ai=[];carry=[];persist();
    closeSheet();render();toast(packs.length+' görev yerleştirildi',()=>undo(records));
  }
  function undo(records){
    const safe=records.filter(x=>T[x.id]&&sig(T[x.id])===x.after&&(!x.part||sig(T[x.part.id])===x.part.after)&&(!x.before?.pp||S.plans?.[x.before.pp]));
    if(!safe.length)return toast('Değişmemiş görev yok');
    if(!confirm(safe.length+' yerleştirme geri alınsın mı? Sonradan değişen veya silinen görevlere dokunulmaz.'))return;
    saveTogether(()=>{for(const x of safe){
      if(x.part){del(x.part.id);delete SPLITS[x.id]}
      x.before?put(x.before):del(x.id);
    }});
    try{localStorage.removeItem(LS+'-pool-last-'+mkOwner)}catch{}
    closeSheet();render();toast('Yerleştirme geri alındı');
  }
  function previous(){
    try{const a=JSON.parse(localStorage.getItem(LS+'-pool-last-'+mkOwner));if(Array.isArray(a)&&a.some(x=>T[x.id]&&sig(T[x.id])===x.after))return a}catch{}
    return [];
  }
  function row(r){
    const p=picks.get(r.key),i=rows.indexOf(r),disabled=lockedItem(r)||!dates.some(d=>available(r,d));
    const details=[r.sub,r.speed?r.speed+'×':'',r.lock||(lockedItem(r)?'Kilitli':r.optional?'İsteğe bağlı':r.prior?'Önceki haftanın payı':''),r.planned?trDate(r.planned):''];
    const ar=r.it?.src.type==='video'?'Video':r.it?.src.type==='sb'?'SB':r.it?.src.type==='den'?'Deneme':'';
    return '<div class="mp-row'+(p?' mw-picked':'')+'"><div class="mp-flex"><label class="mp-flex mp-grow"><input type="checkbox" data-i="'+i+'" '+(p?'checked ':'')+(disabled?'disabled':'')+'><span class="mp-grow"><b>'+esc(r.title)+'</b><small>'+esc([ar,...details].filter(Boolean).join(' · '))+'</small></span></label><strong>'+fmt(r.min)+'</strong>'+
      (r.kind==='plan'||r.kind==='carry'||r.kind==='route'?'':'<button class="mp-cut" data-drop="'+i+'" aria-label="Havuzdan çıkar">×</button>')+'</div>'+
      (p?'<div class="mw-days">'+dates.map(d=>'<button type="button" '+(!available(r,d)||lockedItem(r)?'disabled':'')+' data-day="'+d+'" data-r="'+i+'" aria-pressed="'+p.includes(d)+'" aria-label="'+esc(nice(d)+(isOff(d)?' telafi':''))+'">'+DN[wdN(d)]+'<b>'+parse(d).getDate()+'</b></button>').join('')+'</div>':'')+'</div>';
  }
  const visible=r=>showAll||r.due||picks.has(r.key);
  function matches(g){
    const q=mkFold(queries.get(g)||'');
    const items=rows.filter(r=>r.g===g&&(q?mkFold(r.title+' '+r.sub).includes(q):visible(r)));
    const limit=limits.get(g)||20;
    return items.slice(0,limit).map(row).join('')+(items.length>limit?'<button class="btn sm" data-more="'+esc(g)+'">Daha fazla göster · '+(items.length-limit)+' kaldı</button>':!items.length&&q?'<small>Sonuç bulunamadı.</small>':'');
  }
  // Aynı konu ve kaynağın ilk n çalışmasını tek bir güne, sırayı atlamadan yerleştir.
  function batchRows(g){
    const list=rows.filter(r=>r.g===g&&r.kind==='route'&&r.due&&!r.optional&&!r.lock&&!picks.has(r.key));
    const head=list[0],end=list.findIndex(r=>r.topic!==head.topic||r.it.src.id!==head.it.src.id);
    return end<0?list:list.slice(0,end);
  }
  function batchPicker(g){
    const data=routeOf(g),list=batchRows(g);
    if(!data||list.length<2)return '';
    if(batchGroup!==g)return '<button type="button" class="btn sm" data-batch="'+esc(g)+'">Sıradakileri birlikte yerleştir</button>';
    const r=list[0],start=rows.indexOf(r);
    let m=0;
    const options=list.map((x,i)=>{
      m+=x.min;
      return opt(i+1,'İlk '+(i+1)+' iş · '+fmt(m)+' · '+(x.it.ad||x.title),i===1);
    }).join('');
    return '<div class="mw-focus mw-batch"><div class="mp-flex"><b class="mp-grow">'+esc(r.it.konu||g)+'</b><button type="button" class="btn sm" data-batch="">Kapat</button></div>'+
      '<small>'+esc(r.it.src.name)+' · Kaç işi aynı güne koymak istiyorsun?</small>'+
      '<select aria-label="Sıradan kaç iş seçilsin">'+options+'</select>'+
      '<div class="mw-days">'+dates.map(d=>'<button type="button" data-start="'+start+'" data-putday="'+d+'" '+(!available(r,d)||!data.days.includes(wdN(d))||d<data.start||d>data.end?'disabled':'')+'>'+DN[wdN(d)]+'<b>'+parse(d).getDate()+'</b></button>').join('')+'</div></div>';
  }
  // Önceki haftalarda bitmeden kalan ve henüz taslağa alınmamış işler: [geçen hafta, daha eski]
  function leftovers(){
    const source=addD(week,-7),blocked=new Set(mkDrafts(source).read().locks||[]);
    const a=tasks().filter(t=>t.date<today&&!carry.includes(t.id)&&mkCarryable(t,source,blocked,true));
    return [a.filter(t=>monday(t.date)===source),a.filter(t=>monday(t.date)<source)];
  }
  function leftNote(){
    const [near,old]=leftovers(),all=[...near,...old];
    if(!all.length)return '';
    const take=(a,i,label)=>a.length?'<button type="button" class="btn sm" data-pool="left" data-old="'+i+'">'+label+' '+a.length+' işi al</button>':'';
    return '<div class="mp-note"><b>Önceki haftalardan '+all.length+' iş kaldı · '+fmt(all.reduce((n,t)=>n+remDk(t),0))+'</b><small>Taslağa almazsan öneriye girmez, eski gününde bekler.</small>'+
      '<div class="mp-flex mw-left">'+take(near,0,week===monday(today)?'Geçen haftadan':'Bu haftadan')+take(old,1,'Daha eski')+'</div></div>';
  }
  function card(g,stats,a){
    const data=routeOf(g),all=rows.filter(r=>r.g===g),items=all.filter(visible);
    const {p=0,d=0}=stats[g]||{},here=t=>dates.includes(t.date);
    const goal=StudyWeek.goal(g,week)||data?.current||0;
    const extra=sum(a.filter(x=>x.r.g===g&&(!x.r.t||!here(x.r.t))).map(x=>x.r))+
      sum(items.filter(r=>picks.has(r.key)&&!picks.get(r.key).length&&(!r.t||!here(r.t))));
    const total=p+extra,gap=goal-total;
    const current=tasks().filter(t=>here(t)&&group(t)===g).sort((a,b)=>a.date.localeCompare(b.date));
    const label=t=>uniq([t.konu,t.title].filter(Boolean)).join(' · ')||t.kaynak||g;
    const topics=uniq([...items.filter(r=>!r.lock).map(r=>r.it?.konu||r.title),...current.map(label)]);
    const status=goal?(gap>0?fmt(gap)+' eksik':gap<0?fmt(-gap)+' fazla':'Ders saati planlandı'):'Hedef belirle';
    const progress=goal?Math.min(100,Math.round(total*100/goal)):0;
    const details=open.has(g)||filter===g;
    const grouped=new Map(),share=data?data.free.filter(x=>x.due||x.prior):[];
    for(const x of share){
      const key=x.it.src.id;
      if(!grouped.has(key))grouped.set(key,{src:x.it.src,min:0,n:0});
      const m=grouped.get(key);m.min+=x.min;m.n++;
    }
    const taken=new Set(rows.filter(r=>r.kind==='carry'&&picks.has(r.key)).flatMap(r=>r.t.refs||[]));
    const waits=data?data.overdue.filter(r=>!taken.has(r.ref)):[];
    const note=!data?'':!data.remaining?'Zorunlu aşamalar tamamlandı.':data.expired?'Hedef tarihi geçti. Yeni bir tarih seç.':!data.availableDays?'Kalan sürede uygun gün yok.':waits.length?lateNote(waits):data.current&&!share.length?'Ek çalışma gerekmiyor.':'';
    const focus=data?'<div class="mw-focus"><b>'+esc(trDate(data.end))+' hedefi</b> · Haftalık pay '+fmt(data.current)+' · Kalan '+fmt(data.remaining)+
      (share.length?'<small>'+share.length+' yeni iş · '+fmt(sum(share))+' yerleştirilecek</small>':'')+
      (note?'<small>'+esc(note)+'</small>':'')+'</div>':'';
    const sources=[...grouped.values()].map(x=>'<div class="mw-source"><span>'+esc((x.src.type==='sb'?'SB':x.src.type==='video'?'Video':'Deneme')+' · '+x.src.name)+'</span><b>'+x.n+' iş · '+fmt(x.min)+'</b></div>').join('');
    return '<article class="mp-box"><div class="mp-flex"><strong class="mp-grow">'+esc(g)+'</strong><button type="button" class="mw-target" data-goal="'+esc(g)+'">'+status+'</button></div>'+
      '<div class="mw-metrics">'+[['Ders hedefi',goal],['Takvim',p],['Seçim',extra],['Çalışılan',d]].map(([k,m])=>'<span><small>'+k+'</small><b>'+fmt(m)+'</b></span>').join('')+'</div>'+
      (goal?'<div class="mw-track"><i style="width:'+progress+'%"></i></div>':'')+focus+(data?mkProgress(data,week,a):'')+
      (topics.length?'<b class="mw-topic">'+esc(topics.slice(0,3).join(' • '))+(topics.length>3?' + '+(topics.length-3):'')+'</b>':'')+
      sources+'<div class="mp-flex"><button class="btn sm mp-grow" data-route="'+esc(g)+'">'+(data?'Planı düzenle':'Bitiş planı yap')+'</button>'+
      '<button class="btn sm mp-grow" data-toggle="'+esc(g)+'" aria-expanded="'+!!details+'">'+(details?'Kapat':'Konuları seç')+'</button></div>'+
      (details?'<div class="mw-list">'+batchPicker(g)+current.filter(t=>!items.some(r=>r.t===t)).map(t=>'<small>'+esc(trDate(t.date)+' · '+label(t)+' · '+fmt(t.dk||0)+(t.done?' ✓':''))+'</small>').join('')+
        (all.length>10?'<input type="search" data-query="'+esc(g)+'" placeholder="Tüm konularda ara" value="'+esc(queries.get(g)||'')+'">':'')+
        '<div class="mp-results">'+matches(g)+'</div>'+(!showAll&&items.length<all.length?btn('all','Tümünü göster · '+all.length):'')+'</div>':'')+'</article>';
  }
  function config(v){
    const other=drafts.store.active==='A'?'B':'A';
    const snapshot=x=>{const by={};for(const [k,ds] of x.picks||[])for(const d of ds)by[d]=(by[d]||0)+(x.times?.[k]||rows.find(r=>r.key===k)?.min||0);return by};
    const A=snapshot(drafts.store.A),B=snapshot(drafts.store.B);
    if(pinPanel==='tools')return '<div class="mp-box"><strong>Çalışma ekle</strong><div class="mp-flex">'+btn('custom','Konu')+btn('ref','Kaynak')+btn('routine','Rutin')+btn('goal','Hedef')+'</div>'+
      '<strong>Program araçları</strong><div class="mp-flex">'+btn('ai','Yapay zekâ ile planla')+btn('rescue','Günü kurtar')+btn('forecast','Dört hafta sonra')+btn('wrap','Haftayı kapat')+(previous().length?btn('undo','Son yerleştirmeyi geri al'):'')+'</div>'+
      mkInfo('Hangi aracı kullanayım?','Bitiş planı, her haftaya düşen kaynakları hesaplar. Konu ve Rutin tek tek çalışma ekler. Yapay zekâ için metni kendin paylaşırsın. Günü kurtar, bugünkü takvimine göre erteleme önerir.')+'</div>';
    if(pinPanel==='drafts')return '<div class="mp-box"><strong>Taslakları karşılaştır</strong><small>A ve B cihazda saklanır. Diğer cihazda devam etmek için önce hesabına kaydet, sonra o cihazda hesaptan al. Tabloda yalnız taslak seçimlerinin süresi görünür. Ortak takvim değişmez.</small>'+
      '<div class="mw-compare"><b>Gün</b><b>A</b><b>B</b><b>Birleştir</b>'+dates.map(d=>'<span>'+DN[wdN(d)]+'</span><span>'+fmt(A[d]||0)+'</span><span>'+fmt(B[d]||0)+'</span><button class="btn sm" data-copyday="'+d+'" '+(locks.has(d)||!validDay(d)?'disabled':'')+'>'+other+'’den al</button>').join('')+'</div>'+
      '<div class="mp-flex">'+btn('switch',other+' taslağına geç')+btn('clone','Bu taslağı '+other+'’ye kopyala')+btn('reset','Seçimleri temizle')+btn('push','Hesaba kaydet')+btn('pull','Hesaptan al')+'</div></div>';
    if(!dates.includes(pinPanel))return '';
    const d=pinPanel;
    return '<div class="mp-box"><div class="mp-flex"><b class="mp-grow">'+nice(d)+'</b>'+btn('closecfg','Kapat')+'</div><small>Toplam '+fmt(v[d]||0)+(isOff(d)?' · Telafi günü':'')+'</small>'+
      '<div class="mp-flex"><label class="mp-grow">Saat<input type="number" id="mw-cap-h" min="0" max="24" value="'+Math.floor(capacities[d]/60)+'"></label><label class="mp-grow">Dakika<input type="number" id="mw-cap-m" min="0" max="59" value="'+capacities[d]%60+'"></label>'+btn('cap','Kaydet')+'</div>'+
      btn('lock',locks.has(d)?'Kilidi aç':'Bu günü kilitle')+'<small>Kilit bu taslağın seçimlerini ve o günün görevlerini korur. Kapasite yalnız bu taslak için değişir.</small></div>';
  }
  function preview(a,v){
    const issues=mkWeekReview(week,assign(a),capacities,routes,v,locks);
    return '<div class="mp-box"><div class="mp-flex"><strong class="mp-grow">Program kontrolü</strong>'+btn('back','Düzenle')+'</div>'+
      (issues.length?issues.map(x=>'<div class="mp-note"><b>'+esc(x.title)+'</b><small>'+esc(x.detail)+'</small>'+
        (x.to?'<button class="btn sm" data-fix="'+esc(x.key)+'" data-from="'+x.from+'" data-to="'+x.to+'">'+esc(rows.find(r=>r.key===x.key)?.title||'Görev')+' → '+trDate(x.to)+'</button>':'')+'</div>').join(''):'<small>Ek uyarı yok.</small>')+
      dates.map(d=>{
        const xs=a.filter(t=>t.d===d);
        const old=tasks().filter(t=>t.date===d&&!a.some(x=>x.r.t===t));
        return '<div class="mp-row"><b>'+nice(d)+' · '+fmt(v[d]||0)+'</b>'+
        old.map(t=>'<small>'+esc((t.done?'✓ ':'')+(t.title||t.konu||t.ders||'Görev')+' · '+fmt(t.dk||0))+'</small>').join('')+
        xs.map(({r})=>'<div class="mp-flex"><span class="mp-grow">'+esc(r.g+' · '+r.title+' · '+fmt(r.min)+(r.t?' · '+trDate(r.t.date)+' gününden taşınacak':''))+'</span>'+(locks.has(d)?'Kilitli':'<button class="btn sm" data-remove="'+esc(r.key)+'" data-from="'+d+'">Çıkar</button>')+'</div>').join('')+'</div>';
      }).join('')+'</div>';
  }
  function editGoal(g){
    const goal=StudyWeek.goal(g,week);
    el.innerHTML='<div class="mp-box"><strong>'+esc(g)+' · Haftalık hedef</strong><small>'+esc(trDate(week))+' haftasından itibaren geçerli. Elle girdiğin hedefi kaldırıp varsa bitiş planının haftalık payını kullanmak için 0 gir.</small><div class="mp-flex"><label class="mp-grow">Saat<input id="mp-h" type="number" min="0" max="168" value="'+Math.floor(goal/60)+'"></label><label class="mp-grow">Dakika<input id="mp-m" type="number" min="0" max="59" value="'+goal%60+'"></label></div><div class="mp-flex">'+btn('cancel','Vazgeç')+btn('setgoal','Kaydet','primary')+'</div></div>';
    foot.innerHTML='';scroll.scrollTop=0;
    el.querySelector('[data-pool=setgoal]').onclick=e=>{
      e.stopPropagation();
      const h=$('mp-h'),m=$('mp-m'),n=+h.value*60 + +m.value;
      if(!h.checkValidity()||!m.checkValidity()||n>10080||(!h.value&&!m.value))return toast('Saat ve dakikayı kontrol et');
      S.weekTargets={...S.weekTargets,[g]:{...S.weekTargets?.[g],[week]:n}};
      saveSettings();render();base=stamp();say('Haftalık hedef kaydedildi.');
    };
  }
  function draw(){
    const y=scroll.scrollTop;
    persist();
    const {a,v,problems}=review(),summary=StudyWeek.summary(tasks(),week),stats=summary.by;
    const groups=uniq([...routeData.keys(),...rows.map(r=>r.g),...Object.keys(stats),...Object.keys(S.weekTargets||{}).filter(g=>StudyWeek.goal(g,week))]);
    if(!groups.includes(filter))filter='';
    const waiting=rows.filter(r=>picks.has(r.key)&&!picks.get(r.key).length),pending=waiting.length;
    const selected=sum(a.map(x=>x.r))+sum(waiting);
    const strip='<div class="mw-days mw-strip">'+dates.map(d=>{
      const m=v[d]||0,c=capacities[d];
      return '<button type="button" aria-label="'+esc(nice(d)+' · '+fmt(m)+' / '+fmt(c)+(locks.has(d)?' kilitli':''))+'" data-cap="'+d+'" class="'+(m>c?'mw-over ':isOff(d)?'mw-off ':'')+'" '+(d<today?'disabled':'')+'><span>'+DN[wdN(d)]+'</span> '+parse(d).getDate()+'<b>'+Math.floor(m/60)+':'+pad(m%60)+'</b><i style="--w:'+Math.min(1,m/Math.max(1,c)).toFixed(3)+'"></i>'+(locks.has(d)?'Kilit':'')+'</button>';
    }).join('')+'</div>';
    const total=dates.reduce((n,d)=>n+(v[d]||0),0);
    const required=groups.reduce((n,g)=>n+(StudyWeek.goal(g,week)||routeOf(g)?.current||0),0);
    const room=dates.reduce((n,d)=>n+(validDay(d)&&!isOff(d)&&!locks.has(d)?Math.max(0,capacities[d]-(v[d]||0)):0),0);
    const heading='<div class="mw-head"><div class="mp-flex">'+btn('prev','‹')+'<strong class="mp-grow">'+trDate(week)+' – '+trDate(dates[6])+'</strong>'+btn('next','›')+'</div>'+strip+
      '<small>Plan '+fmt(total)+' · Boş '+fmt(room)+' · Çalışılan '+fmt(summary.total)+'</small></div>';
    const message=saveFailed?'Cihazda taslak saklanamadı. Depolama alanını kontrol et.':notice;
    const toolbar='<div class="mp-flex">'+btn('route','+ Bitiş planı','primary')+btn('tools','Araçlar')+btn('drafts','Taslak '+drafts.store.active)+'</div>';
    const how=(required?'<div class="mw-goals">Ders hedefleri <b>'+fmt(required)+'</b> · Takvime eklenen <b>'+fmt(Object.values(stats).reduce((n,x)=>n+x.p,0))+'</b></div>':'')+mkInfo('Süreler nasıl hesaplanıyor?','Günlere dokunarak süreyi değiştirebilir veya gün kilitleyebilirsin. Her ders için bitiş tarihi, günler ve çalışma sırası seç. Kalan zorunlu video ve testler çalışma günlerine bölünür. Telafi ve bu taslakta kilitli günler dışarıda kalır. Takvime koyduğun içerikler tekrar eklenmez. Test bölünmediği için dakika payı ile önerilen işlerin toplamı farklı olabilir. Bir konuyu işaretle ve istediğin günü seç. Aynı kaynaktaki ardışık işleri birlikte yerleştirebilirsin. Önceden elle ayarladığın haftalık hedef önceliklidir. Hesaplanan payı kullanmak için elle girdiğin hedefi 0 yap. Eksikleri tamamla, seçtiklerini korur. Haftayı öner kilitsiz seçimlerin yerine öneri hazırlar, önceki haftadan aldığın işleri haftanın ilk uygun günlerine koyar. Takvim ancak onayladığında değişir.');
    const list=(groups.length?'<div class="mp-flex"><label class="mp-grow"><select id="mp-filter" aria-label="Derse göre süz">'+opt('','Tüm dersler',!filter)+groups.map(g=>opt(g,g,filter===g)).join('')+'</select></label>'+btn('all',showAll?'Yalnız hafta':'Tüm konular')+'</div>'+
      '<div class="mw-courses">'+groups.filter(g=>!filter||g===filter).map(g=>card(g,stats,a)).join('')+'</div>':'<div class="mw-empty"><b>İlk dersini seç</b><p>Örneğin AYT Fizik için 30 Nisan’ı ve kaynaklarını seç. Bu haftaya düşen video ve testler burada görünsün.</p>'+btn('route','Bitiş planı yap','primary')+'</div>');
    el.innerHTML=(mode?addBox():heading)+(message?'<div class="mp-note" role="status">'+esc(message)+'</div>':'')+
      (mode?'':toolbar+config(v)+(overview?preview(a,v):how+leftNote()+mkCapacity(week,dates,capacities,v,locks,routeData,a,groups,stats)+
        (groups.length?'<div class="mp-flex mw-strategy">'+btn('fill','Eksikleri tamamla')+btn('whole','Haftayı öner')+'</div>':'')+list))+
      (!mode&&previous().length?btn('undo','Son yerleştirmeyi geri al'):'');
    const msg=pending?pending+' iş için gün seç':problems[0]||'Günleri kontrol et';
    foot.innerHTML=mode?'':picks.size?'<div class="mw-bar"><b>'+(a.length+pending)+' iş · '+fmt(selected)+(overview&&bundle(a).length<a.length?' · '+bundle(a).length+' görev':'')+'</b><small role="status">'+esc(msg)+'</small></div>'+
      (overview?btn('back','Düzenle'):btn('preview','Kontrol et'))+btn('spread','Dağıt')+btn('commit','Onayla','primary'):
      '<small>'+(overview?'Taslak boş.':showAll?'Tüm konular · Önce kaynak sırasını kontrol et.':'Seçimlerin bu cihazda taslak olarak saklanır.')+'</small>'+(!overview?btn('preview','Kontrol et'):'');
    if(foot.querySelector('[data-pool=commit]'))foot.querySelector('[data-pool=commit]').disabled=!!problems.length;
    if($('mp-find'))$('mp-find').oninput=e=>el.querySelectorAll('.mp-choice label').forEach(l=>l.hidden=!l.textContent.toLocaleLowerCase('tr').includes(e.target.value.toLocaleLowerCase('tr')));
    scroll.scrollTop=y;
  }
  el.oninput=e=>{
    const g=e.target.dataset.query;
    if(!g)return;
    queries.set(g,e.target.value);limits.delete(g);
    e.target.nextElementSibling.innerHTML=matches(g);
  };
  el.onchange=e=>{
    const x=e.target;
    notice='';
    if(x.id==='mp-g'){subject=x.value;if(mode!=='ref')return;source=''}
    else if(x.id==='mp-src')source=x.value;
    else if(x.id==='mp-filter')filter=x.value;
    else if(x.hasAttribute('data-i')){
      const r=rows[x.dataset.i];if(lockedItem(r))return;open.add(r.g);
      x.checked?picks.set(r.key,[]):picks.delete(r.key);
    }else return;
    draw();
  };
  el.onclick=foot.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const {pool,day,r,drop}=b.dataset;notice='';
    if(base!==stamp()&&pool!=='undo'){
      picks.clear();collect();return say('Takvim veya havuz değişti. Yeniden kontrol et.');
    }
    if(b.hasAttribute('data-batch')){batchGroup=b.dataset.batch;return draw()}
    if(b.dataset.putday){
      const g=rows[b.dataset.start].g,d=b.dataset.putday;
      const count=+b.closest('.mw-batch').querySelector('select').value;
      const pack=batchRows(g).slice(0,count);
      const room=Math.max(0,capacities[d]-(loads()[d]||0));
      if(sum(pack)>room)return toast('O gün '+fmt(room)+' boş. Daha az iş veya başka bir gün seç.');
      for(const x of pack)picks.set(x.key,[d]);
      draw();return toast(nice(d)+' · '+count+' iş taslağa eklendi.');
    }
    if(b.dataset.toggle){
      const g=b.dataset.toggle;if(open.has(g)||filter===g){open.delete(g);if(filter===g)filter=''}else open.add(g);
      draw();return;
    }
    if(b.hasAttribute('data-route')||pool==='route'){
      persist();return mkRoadmap(b.dataset.route||'',week,()=>mkPool(week));
    }
    if(pool==='term'){
      b.parentNode.querySelector('.mi-term').innerHTML=mkTermCheck(week,routeData,capacities,locks,active());
      b.hidden=true;return;
    }
    if(pool==='forecast')return mkForecastView(week,routeData,capacities,locks,active(),()=>mkPool(week));
    if(pool==='wrap')return mkCloseWeek(week);
    if(pool==='push'||pool==='pull'){
      if(saveFailed)return say('Önce cihazda depolama alanı aç.');
      const target=week; b.disabled=true;b.textContent='Bağlanıyor…';
      mkSyncWeek(target,pool).then(msg=>{
        if(!el.isConnected||week!==target)return;
        if(msg&&pool==='pull'){loadWeek();pinPanel='drafts';msg+=' '+notice}
        say(msg);
      }).catch(e=>{
        if(el.isConnected&&week===target)say(e.code||e instanceof SyntaxError?'Eşitleme tamamlanamadı. Bağlantını ve hesap kaydını kontrol et.':e.message);
      });
      return;
    }
    if(pool==='ai'){persist();return DayBuild.openAI(week)}
    if(pool==='rescue'){persist();return mkRescue()}
    if(pool==='left'){
      const a=leftovers()[+b.dataset.old];
      for(const t of a){carry.push(t.id);picks.set('carry:'+t.id,[])}
      collect();return say(a.length+' iş taslağa alındı. Haftayı öner bunları ilk uygun günlere koyar.');
    }
    if(pool==='tools'||pool==='drafts'||b.dataset.cap||pool==='closecfg'){
      const k=b.dataset.cap||pool;pinPanel=k==='closecfg'||pinPanel===k?'':k;return say('');
    }
    if(pool==='cap'){
      const h=$('mw-cap-h'),m=$('mw-cap-m'),n=+h.value*60 + +m.value;
      if(!h.checkValidity()||!m.checkValidity()||n>1440||(!h.value&&!m.value))return toast('0 ile 24 saat arasında geçerli bir süre gir.');
      capacities[pinPanel]=n;pinPanel='';return say('Günlük süre bu taslak için kaydedildi.');
    }
    if(pool==='lock'){
      const k=pinPanel;locks.has(k)?locks.delete(k):locks.add(k);
      pinPanel='';collect();return say(locks.has(k)?'Gün kilitlendi.':'Kilit açıldı.');
    }
    if(pool==='all'){showAll=!showAll;return draw()}
    const other=drafts.store.active==='A'?'B':'A';
    if(pool==='switch'){drafts.store.active=other;restore();return say(other+' taslağı açıldı.')}
    if(pool==='clone'){
      if(!confirm(other+' taslağındaki seçimler bu kopyayla değişsin mi?'))return;
      drafts.store[other]=clone(drafts.read());return say('Taslak '+other+' alanına kopyalandı.');
    }
    if(pool==='reset'){
      if(!confirm('Bu taslağın kilitsiz seçimleri temizlensin mi?'))return;
      for(const r of rows)if(!lockedItem(r))picks.delete(r.key);
      return say('Kilitli seçimler korundu.');
    }
    if(b.dataset.copyday){
      const d=b.dataset.copyday;if(!validDay(d)||locks.has(d))return;
      if(!confirm(nice(d)+' seçimleri '+other+' taslağından alınsın mı? Aynı konu iki güne eklenmez.'))return;
      const peer=drafts.store[other],keys=new Set(peer.picks?.filter(([,ds])=>ds.includes(d)).map(([k])=>k)||[]);
      for(const x of peer.ai||[])if(keys.has('ref:'+x.ref)&&!ai.some(y=>y.ref===x.ref))ai.push(x);
      collect();let n=0;
      for(const x of rows){
        if(lockedItem(x))continue;
        const prev=picks.get(x.key)||[],rest=prev.filter(k=>k!==d);
        if(keys.has(x.key)&&available(x,d)){picks.set(x.key,x.repeat?[...rest,d]:[d]);n++}
        else if(prev.includes(d)){if(rest.length)picks.set(x.key,rest);else picks.delete(x.key)}
      }
      return say(n+' iş alındı.'+(n<keys.size?' Kilitli veya uygun olmayan seçimler atlandı.':''));
    }
    if(b.dataset.fix||b.dataset.remove){
      const k=b.dataset.fix||b.dataset.remove,x=rows.find(r=>r.key===k);
      if(!x||lockedItem(x))return;
      const ds=(picks.get(k)||[]).filter(d=>d!==b.dataset.from);
      if(b.dataset.to&&available(x,b.dataset.to)&&!ds.includes(b.dataset.to))ds.push(b.dataset.to);
      if(ds.length)picks.set(k,ds);else picks.delete(k);
      return draw();
    }
    if(pool==='whole'||pool==='fill')return distribute(pool);
    if(pool==='back'||pool==='preview'){pinPanel='';overview=pool==='preview';return say('')}
    if(b.dataset.more){
      const g=b.dataset.more;limits.set(g,(limits.get(g)||25)+25);b.parentElement.innerHTML=matches(g);return;
    }
    if(b.dataset.goal)return editGoal(b.dataset.goal);
    if(day){
      const item=rows[r],p=picks.get(item.key);
      picks.set(item.key,p.includes(day)?p.filter(d=>d!==day):item.repeat?[...p,day]:[day]);
    }else if(drop!=null){
      const item=rows[drop];
      if(lockedItem(item))return toast('Önce gün kilidini aç.');
      if(!confirm(item.title+' havuzdan çıkarılsın mı? Takvim ve rutinler korunur.'))return;
      const m={...S.mkTopics};delete m[item.id];S.mkTopics=m;saveSettings();
      rows.filter(x=>x.id===item.id).forEach(x=>picks.delete(x.key));filter='';collect();
    }else if(pool==='prev'||pool==='next'){
      const d=addD(week,pool==='prev'?-7:7);
      if(d<monday(today))return toast('Geçmiş haftaya görev eklenemez');
      week=d;showAll=false;loadWeek();return say(notice);
    }else if(pool==='save')return save();
    else if(pool==='undo')return undo(previous());
    else if(pool==='spread')return distribute();
    else if(pool==='commit')return commit();
    else {mode=pool==='cancel'?'':pool;pinPanel='';scroll.scrollTop=0}
    draw();
  };
  loadWeek();draw();
}
