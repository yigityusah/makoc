// Haftanın anlık görünümünü değerlendirir. Hiçbir takvim kaydına yazmaz.
function mkWeekReview(week,assignments,capacities,routes,loads,locks=new Set()){
  const dates=Array.from({length:7},(_,i)=>addD(week,i)),end=dates[6],alerts=[];
  const calendar=Object.values(T),moves=new Set(assignments.map(x=>x.taskId).filter(Boolean));
  const list=calendar.filter(t=>!moves.has(t.id)&&t.date>=addD(week,-1)&&t.date<=addD(end,1)).map(t=>({
    g:dkey(t),title:t.title||t.konu||t.kaynak||'Görev',min:+t.dk||0,d:t.date,cat:t.cat,refs:t.refs||[],done:t.done
  })).concat(assignments).sort((a,b)=>a.d.localeCompare(b.d));
  const off=d=>wdN(d)===+(S.off??6),possible=(x,d)=>d>=today&&!off(d)&&!locks.has(d)&&x.d!==d&&
    (!routes[x.g]||routes[x.g].days.includes(wdN(d))&&d>=routes[x.g].start&&d<=routes[x.g].end)&&
    (loads[d]||0)+x.min<=capacities[d];
  function note(title,detail,x,preferred,level='warn'){
    const to=x?.key&&dates.filter(d=>possible(x,d)&&(!preferred||preferred(d))).sort((a,b)=>(loads[a]||0)-(loads[b]||0))[0];
    alerts.push({title,detail,level,...(to&&!locks.has(x.d)?{key:x.key,from:x.d,to}:{})});
  }
  const units=x=>uniq((x.refs||[]).map(k=>ITEM[k]).filter(Boolean).flatMap(it=>mkTopicKeys(x.g,it)));
  for(const d of dates){
    const work=list.filter(x=>x.d===d),day=nice(d);
    const candidates=work.filter(x=>x.key).sort((x,y)=>y.min-x.min);
    if(d<today)continue;
    if(loads[d]>capacities[d])note(day+' dolu',fmt(loads[d]-capacities[d])+' fazla. İş taşı veya o günün süresini düzenle.',candidates[0]);
    if(off(d)&&candidates.some(x=>!x.taskId))note('Telafi gününde yeni iş',day+' için seçtiğin işi başka güne alabilirsin.',candidates.find(x=>!x.taskId));
    const heavy=uniq(work.filter(x=>x.min>=60&&['video','sb'].includes(x.cat)).map(x=>x.g+' '+(units(x)[0]||x.title)));
    if(heavy.length>=3)note(day+' yoğun',heavy.length+' uzun konu aynı gün. Birini hafif bir güne alabilirsin.',candidates.find(x=>x.min>=60));
    if(work.some(x=>['den','gd'].includes(x.cat))&&!work.some(x=>/analiz|yanlış incele/i.test(x.title)))
      note(day+' · Deneme analizi','Analize ayrıca vakit ayırdıysan bu hatırlatmayı geçebilirsin.',null,null,'note');
  }
  for(const [g,route] of Object.entries(routes)){
    if(route.end<week||route.start>end)continue;
    const gs=list.filter(x=>x.g===g),inWeek=gs.filter(x=>x.d>=week&&x.d<=end);
    if(!inWeek.length&&route.stages?.length&&mkRouteCompute(g,route,week,locks).share.length)
      note(g+' boş kaldı','Bu haftanın payından bir konu seçebilir veya eksiği tamamlayabilirsin.');
    if(!route.pair)continue;
    const videos=gs.filter(x=>x.cat==='video'),tests=gs.filter(x=>x.cat==='sb');
    for(const v of videos.filter(x=>x.d>=week&&x.d<=end)){
      const k=units(v);if(!k.length)continue;
      if(videos.some(x=>x.d>v.d&&units(x).some(u=>k.includes(u))))continue;
      const same=tests.filter(t=>units(t).some(u=>k.includes(u)));
      if(same.some(t=>t.d>=v.d&&t.d<=addD(v.d,1)))continue;
      const test=same.find(t=>t.key);
      // Tanıtım videoları ve eşleşen testi olmayan konular için uyarı üretme.
      if(!same.length&&!route.stages.some(s=>{
        const src=SRC.find(x=>x.id===s.src&&!x.hidden);
        return !s.optional&&src?.type==='sb'&&soloItems(src).some(it=>mkStageMatch(it,s)&&mkTopicKeys(g,it).some(u=>k.includes(u)));
      }))continue;
      note(g+' · Video sonrası test',v.title+' için aynı gün veya ertesi gün eşleşen test görünmüyor.',test,d=>d>=v.d&&d<=addD(v.d,1));break;
    }
  }
  const weeks=Array.from({length:4},(_,i)=>StudyWeek.summary(calendar,addD(monday(today),-7*(i+1))).total).filter(v=>v>0);
  const total=dates.reduce((n,d)=>n+(loads[d]||0),0);
  if(weeks.length>=2){
    const avg=weeks.reduce((a,b)=>a+b,0)/weeks.length;
    if(total>avg*1.2)note('Temponun üstünde','Son '+weeks.length+' kayıtlı haftanın çalışma ortalaması '+fmt(avg)+'. Bu plan '+fmt(total-avg)+' daha uzun.');
  }
  return alerts;
}
