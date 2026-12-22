// Takvimdeki kaydı değiştirmeden, kaynaklardaki kalan işleri haftalara ayırır.
function mkInfo(title,text){
  return '<details class="mw-help"><summary><span aria-hidden="true">i</span> '+esc(title)+'</summary><p>'+esc(text)+'</p></details>';
}
function mkFold(s){return String(s??'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim()}
function mkStageMatch(it,stage){
  const s=mkFold([it.konu,it.ad,it.tur,it.lv,it.sayfa,it.src.type==='video'?VT[it.tur]:''].filter(Boolean).join(' '));
  return !stage.match?.trim()||stage.match.split('|').some(p=>mkFold(p)&&s.includes(mkFold(p)));
}
// Bir SB üst başlığı birden fazla alt konuyu kapsayabilir (örneğin Elektrik).
function mkTopicKeys(g,it){
  const ids=MK[g]?.[it.konu];
  return ids?.length?ids.map(i=>'u'+i):[mkFold(it.konu||it.ad)];
}
function mkPriorStage(x,r){
  return x.stage<r.stage&&!x.done&&!x.optional&&x.it.src.id!==r.it.src.id&&x.topics.some(k=>r.topics.includes(k));
}
function mkCourseDays(start,end,days){
  if(end<start)return 0;
  const n=Math.round((parse(end)-parse(start))/86400000)+1;
  if(!Number.isFinite(n))return 0;
  let cnt=Math.floor(n/7)*days.length;
  for(let i=0;i<n%7;i++)if(days.includes((wdN(start)+i)%7))cnt++;
  return cnt;
}
function mkRouteCompute(g,route,week,locked=new Set(),status=itemStatus(null,true),accuracy=accMap()){
  const days=uniq((route.days||[]).filter(i=>i!==+(S.off??6)&&i>=0&&i<=6));
  const start=route.start>today?route.start:today,end=route.end||S.yks||YKS0,last=addD(week,6);
  const countDays=d=>Math.max(0,mkCourseDays(start,d<end?d:end,days)-[...locked].filter(k=>k>=start&&k<=d&&k<=end&&days.includes(wdN(k))).length);
  const availableDays=countDays(end),before=countDays(addD(week,-1)),through=countDays(last);
  const speed=parVideoSpeed(route.speed),taken=new Set(),sources=new Map(),order=new Map(),firstStage=new Map(),raw=[];
  // Her kaynağın kendi sırası korunur. Ortak konularda önce seçilen aşama gelir.
  for(const [j,stage] of (route.stages||[]).entries()){
    const s=SRC.find(x=>x.id===stage.src&&!x.hidden&&x.exam+' '+x.ders===g);
    if(!s)continue;
    const list=soloItems(s);
    for(let i=0;i<list.length;i++){
      const it=list[i];if(taken.has(it.k)||!mkStageMatch(it,stage))continue;
      taken.add(it.k);
      const topics=mkTopicKeys(g,it),topic=topics[0],a=accuracy[g+'|'+MK[g]?.[it.konu]?.[0]];
      for(const k of topics)if(!order.has(k)){order.set(k,order.size);firstStage.set(k,j)}
      const min=Math.max(1,Math.round(s.type==='video'?itemMin(it,speed):itemMinS(it))||1);
      const rec={g,it,ref:it.k,topic,topics,i,stage:j,label:stage.label||s.name,optional:!!stage.optional,sub:s.name,
        min,speed:s.type==='video'?speed:0,planned:status[it.k]?.plan||'',done:!!status[it.k]?.done,
        title:uniq([it.konu,it.ad].filter(Boolean)).join(' · ')||s.name};
      if(a&&a.d+a.y+a.b>=10){
        const pct=Math.round(accR(a)*100);
        if(pct<(route.low??65))rec.tip='%'+pct+' başarı · Pekiştirme önerilir';
        else if(pct>=(route.high??85)&&stage.optional)rec.tip='%'+pct+' başarı · Ek testleri atlayabilirsin';
      }
      if(!sources.has(s.id))sources.set(s.id,[]);
      sources.get(s.id).push(rec);
    }
  }
  // Kitaptaki ara başlık yalnız o kitapta varsa sıradaki ortak konunun
  // hemen önüne al. Örneğin iki ek test bütün kitabı kamp sonuna itmesin.
  for(const list of sources.values()){
    list.sort((a,b)=>a.i-b.i);
    let nextShared=null;
    for(let i=list.length-1;i>=0;i--){
      const r=list[i];
      const shared=r.topics.filter(k=>firstStage.get(k)<r.stage);
      r.rank=shared.length?Math.max(...shared.map(k=>order.get(k))):order.get(r.topic);
      if(shared.length)nextShared=r.rank;
      else if(r.stage>0&&nextShared!=null)r.rank=Math.min(r.rank,nextShared-0.5);
    }
  }
  const queues=[...sources.values()].map(list=>({list,n:0}));
  for(;;){
    let next=null;
    for(const q of queues){
      const r=q.list[q.n];if(!r)continue;
      const best=next?.list[next.n];
      if(!best||r.rank<best.rank||(r.rank===best.rank&&r.stage<best.stage))next=q;
    }
    if(!next)break;
    raw.push(next.list[next.n++]);
  }
  const needed=raw.filter(r=>!r.done&&!r.optional),free=needed.filter(r=>!r.planned);
  const sum=a=>a.reduce((n,x)=>n+x.min,0),remaining=sum(needed);
  // Bugün biten bir işin yerini aynı gün yeniden doldurma. Hedefi, bu
  // hafta kayıtlardaki ilk çalışma gününden itibaren ölç.
  const completed=new Map();
  for(const t of Object.values(T)){
    const d=t.finishedOn||t.date;
    if(d<monday(today)||d>today||d<route.start)continue;
    for(const k of t.done?t.refs||[]:t.seen||[])completed.set(k,d);
  }
  const credit=raw.filter(x=>x.done&&!x.optional&&completed.has(x.ref));
  const creditMin=sum(credit),earliest=credit.reduce((d,x)=>completed.get(x.ref)<d?completed.get(x.ref):d,start);
  const elapsed=mkCourseDays(earliest,addD(start,-1),days);
  const earned=d=>availableDays?Math.ceil((remaining+creditMin)*(elapsed+countDays(d))/(elapsed+availableDays)):0;
  const booked=needed.filter(r=>r.planned&&r.planned>=start&&r.planned<=end);
  const overdue=needed.filter(r=>r.planned&&(r.planned<start||r.planned>end));
  const expired=end<today;
  const weekly=availableDays?Math.ceil(remaining*days.length/availableDays):remaining;
  // Sabitlenmiş işlerin kümülatif süresini çıkar. Boş haftalar arasında kesir kaybetme.
  const threshold=d=>{
    if(!availableDays)return 0;
    const reserved=sum(booked.filter(r=>r.planned<=d));
    return Math.max(0,earned(d)-creditMin-reserved);
  };
  const weeks=[];
  // İleriki haftada yüklü bir canlı plan varsa önceki haftaya düşen öğeleri tekrar seçme.
  const first=monday(start),until=week<first?first:week;
  let cumulative=0;
  for(let d=first;d<=until&&d<=end;d=addD(d,7)){
    const n=countDays(addD(d,6))-countDays(addD(d,-1));
    if(n)cumulative=Math.max(cumulative,threshold(addD(d,6)));
    weeks.push({d,limit:cumulative});
  }
  let spent=0,pos=0;
  for(const r of free){
    while(pos<weeks.length&&weeks[pos].limit<=spent)pos++;
    r.due=weeks[pos]?.d===week;
    r.prior=!!weeks[pos]&&weeks[pos].d<week;
    spent+=r.min;
  }
  const scheduled=sum(booked.filter(r=>r.planned>=week&&r.planned<=last));
  const current=availableDays&&through>before?earned(last)-(before?earned(addD(week,-1)):week>monday(today)?creditMin:0):0;
  return {g,start,end,speed,days,availableDays,expired,remaining,weekly,current,count:needed.length,scheduled,
    raw,free,overdue,share:free.filter(r=>r.due),quota:Math.max(0,current-scheduled),weekDays:through-before};
}
function mkWeekContext(week){
  const locked=mkDrafts(week).read().locks||[];
  const st=itemStatus(null,true),acc=accMap(),by=new Map(),seen=new Set();
  const course=g=>{
    if(!by.has(g))by.set(g,{g,locked,end:'',current:StudyWeek.goal(g,week),weekly:StudyWeek.goal(g,week),days:[],stages:[],pair:false,items:[]});
    return by.get(g);
  };
  for(const [g,route] of Object.entries(S.mkRoutes||{})){
    const a=mkRouteCompute(g,route,week,new Set(locked),st,acc),z=course(g);
    Object.assign(z,{start:a.start,end:a.end,weekly:a.weekly,current:a.current,days:a.days,pair:!!route.pair,
      stages:route.stages.map(s=>[s.label||SRC.find(x=>x.id===s.src)?.name,s.match,s.optional?'İsteğe bağlı':''].filter(Boolean).join(' · '))});
    for(const r of a.raw)seen.add(r.ref);
    for(const r of a.free.filter(r=>r.due||r.prior))z.items.push({ref:r.ref,title:r.title,min:r.min,source:r.sub,speed:r.speed});
  }
  for(const e of Object.values(S.mkTopics||{})){
    if(e.ref){
      const it=ITEM[e.ref];if(!it||it.src.hidden||seen.has(e.ref)||st[e.ref]?.plan||st[e.ref]?.done)continue;
      course(e.g).items.push({ref:e.ref,title:it.ad,min:Math.max(1,Math.round(e.speed?itemMin(it,e.speed):itemMinS(it))),source:it.src.name,speed:e.speed||0});
      seen.add(e.ref);
    }else if(e.kind==='custom'&&(e.repeat||!Object.values(T).some(t=>t.poolKey===e.id))){
      course(e.g).items.push({title:e.title,min:e.min,source:'Elle eklenen konu'});
    }
  }
  for(const t of Object.values(T))if(!t.done&&t.pp&&S.plans?.[t.pp]&&t.date>=week&&t.date<=addD(week,6)){
    course(dkey(t)).items.push({move:t.id,title:t.title||t.konu,min:remDk(t),source:t.kaynak,speed:t.speed||0});
  }
  return [...by.values()];
}
