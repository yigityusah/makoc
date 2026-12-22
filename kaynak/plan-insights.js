// Aynı çalışma birden çok kayıtta görünse de yalnız bir kez sayılır.
function mkCoverage(data,week,assigned=[],calendar=Object.values(T)){
  const end=addD(week,6),inWeek=d=>d>=week&&d<=end;
  const done=new Set(),slot=new Map();
  for(const t of calendar){
    if(inWeek(t.finishedOn||t.date))for(const k of (t.done?t.refs:t.seen)||[])done.add(k);
  }
  for(const {r,d} of assigned)for(const k of r.ref?[r.ref]:r.t?.refs||[])slot.set(k,d);
  let earned=0,booked=0,selected=0;
  for(const x of data.raw){
    if(x.optional)continue;
    if(x.done){if(done.has(x.ref))earned+=x.min}
    else if(slot.has(x.ref)){if(inWeek(slot.get(x.ref)))selected+=x.min}
    else if(inWeek(x.planned)&&x.planned>=data.start&&x.planned<=data.end)booked+=x.min;
  }
  return {earned,booked,selected,total:earned+booked+selected};
}
function mkProgress(data,week,a){
  const c=mkCoverage(data,week,a),gap=Math.max(0,data.current-c.total);
  return '<div class="mi-progress"><b>Konu ilerlemesi · '+fmt(c.earned)+' / '+fmt(data.current)+'</b>'+
    '<small>Takvimde kalan '+fmt(c.booked)+' · Taslak '+fmt(c.selected)+'</small>'+
    (gap?'<small>Payı karşılamak için '+fmt(gap)+' daha planla.</small>':'')+'</div>';
}
// Her gün kümesinde yalnız o günleri kullanabilen derslerin ortak açığı.
// Yedi gün için 128 olasılık. En büyük açık toplam fazlayı da kapsar.
function mkShortage(rows,free){
  let gap=0,mask=0;
  for(let m=0;m<128;m++){
    const need=rows.reduce((s,r)=>s+((r.mask&~m)===0?r.need:0),0);
    const room=free.reduce((s,v,i)=>s+((1<<i)&m?v:0),0);
    if(need-room>gap){gap=need-room;mask=m}
  }
  return {gap,mask};
}
// Plana yeniden girmeyen iş ya geçmişte bitmeden kalmıştır ya da plan tarihlerinin dışındadır.
function lateNote(list){const n=list.filter(r=>r.planned<today).length;return n?n+' iş geçmiş günlerde bitmeden kaldı.':list.length+' iş takvimde plan tarihlerinin dışında duruyor.'}
function mkCapacity(week,dates,capacities,loads,locks,by,a,groups,stats){
  const free=dates.map(d=>d<today||locks.has(d)||wdN(d)===+(S.off??6)?0:Math.max(0,capacities[d]-(loads[d]||0)));
  const rows=groups.map(g=>{
    const data=by.get(g),target=StudyWeek.goal(g,week),c=data&&mkCoverage(data,week,a);
    const plan=(stats[g]?.p||0)+a.filter(x=>x.r.g===g&&(!x.r.t||!dates.includes(x.r.t.date))).reduce((s,x)=>s+x.r.min,0);
    const mask=dates.reduce((m,d,i)=>!data||(data.days.includes(wdN(d))&&d>=data.start&&d<=data.end)?m|(1<<i):m,0);
    const required=data?.current||0;
    const missing=data?data.free.filter(x=>x.due||x.prior).reduce((s,x)=>s+(a.some(y=>y.r.ref===x.ref)?0:x.min),0):0;
    return {g,mask,required,plan,target,need:Math.max(0,target-plan,missing),data,c};
  }).filter(r=>r.target||r.data);
  const {gap,mask}=mkShortage(rows,free);
  const days=dates.filter((_,i)=>mask&(1<<i)).map(d=>DN[wdN(d)]).join(', ');
  const excess=dates.reduce((s,d)=>s+(d>=today?Math.max(0,(loads[d]||0)-capacities[d]):0),0);
  const conflicts=rows.filter(r=>r.need&&!(r.mask&~mask)).map(r=>r.g);
  const risk=rows.filter(r=>r.data&&(r.data.overdue.length||(!r.data.availableDays&&r.data.remaining)));
  if(!rows.length)return '';
  return '<details class="mi-block"><summary>'+(gap?'Plana '+fmt(gap)+' sığmıyor':excess?fmt(excess)+' günlük taşma':risk.length?'Bitiş planını kontrol et':'Haftalık süre kontrolü')+'</summary>'+
    (by.size?'<button type="button" class="btn sm" data-pool="term">Bitiş tarihlerine yetişir miyim?</button><div class="mi-term" role="status"></div>':'')+
    (excess?'<p>Günlük sınırların toplam '+fmt(excess)+' üzerinde iş var.</p>':'')+
    (gap?'<p>'+esc(conflicts.join(' / '))+' için '+esc(days||'uygun günlerde')+' toplam '+fmt(gap)+' daha gerekli. Gün ekle veya bitiş planındaki tarihi değiştir.</p>':'<p>Toplam süre açısından ek açık görünmüyor. Tek parça işlerin sığması ve kaynak sırası ayrıca kontrol edilir.</p>')+
    rows.map(({g,required,target,plan,need,data,c})=>'<div class="mi-row"><b>'+esc(g)+(data?' · '+trDate(data.end):'')+'</b><small>Ders hedefi '+fmt(target||required)+' · Plan '+fmt(plan)+'</small>'+
      (data?'<small>Zorunlu pay '+fmt(required)+' · Karşılanan '+fmt(c.total)+'</small>':'')+
      (target&&target<required?'<small>Elle belirlediğin süre paydan '+fmt(required-target)+' düşük.</small>':'')+
      (need?'<b>Ek süre '+fmt(need)+'</b>':'')+
      (data?.overdue.length?'<small>'+lateNote(data.overdue)+'</small>':'')+
      (data&&!data.availableDays&&data.remaining?'<small>Uygun çalışma günü kalmadı.</small>':'')+'</div>').join('')+
    mkInfo('Süreler nasıl karşılaştırılıyor?','Aynı günleri paylaşan dersler birlikte değerlendirilir. Takvim, rutinler ve gün verilmiş seçimler düşülür. Kalan hedef ve sıradaki zorunlu işlerin büyük olanı kullanılır. Tekrarlar ders saatine girer. Konu ilerlemesi yalnızca bitiş planındaki tamamlanan zorunlu çalışmaları, plandaki süreyle sayar.')+'</details>';
}

// Seçili haftanın gün ve süre düzeni dört kere uygulanır. Takvim ve
// taslaklar değiştirilmez. Dolu günlerde önce takvimdeki işler korunur.
function mkProjection(week,by,capacities,locks,assigned){
  const dates=Array.from({length:28},(_,i)=>addD(week,i)),last=dates.at(-1);
  const booked=parExisting({start:week},last),when=new Map(),days=new Map();
  const startOf=d=>dates[wdN(d)];
  for(const {r,d} of assigned){
    if(r.t)booked[r.t.date]=Math.max(0,(booked[r.t.date]||0)-r.min);
    booked[d]=(booked[d]||0)+r.min;
    for(const k of r.ref?[r.ref]:r.t?.refs||[])when.set(k,d);
  }
  for(const d of dates){
    const key=startOf(d);
    days.set(d,d<today||locks.has(key)||wdN(d)===+(S.off??6)?0:Math.max(0,capacities[key]-(booked[d]||0)));
  }
  const courses=[...by].map(([g,r])=>{
    const raw=r.raw.filter(x=>!x.optional&&!x.done);
    const base=mkCoverage(r,week,assigned);
    const budget=base.total||StudyWeek.goal(g,week)||r.weekly;
    return {g,r,raw,budget,base,history:[],seen:new Set(),pos:0};
  }).sort((a,b)=>a.r.end.localeCompare(b.r.end)||a.r.days.length-b.r.days.length);
  for(let w=0;w<4;w++){
    const part=dates.slice(7*w,7*w+7);
    for(const z of courses){
      z.batch=[];z.left=z.budget-(w?0:z.base.earned);
      for(const x of z.raw){
        const d=when.get(x.ref)||x.planned;
        if(!part.includes(d))continue;
        z.left-=x.min;z.batch.push(x);z.seen.add(x.ref);
      }
    }
    for(const d of part){
      for(const z of courses){
        if(d<z.r.start||!z.r.days.includes(wdN(d)))continue;
        while(z.pos<z.raw.length){
          const x=z.raw[z.pos],fixed=when.get(x.ref)||x.planned;
          if(fixed){
            if(fixed>d||!z.seen.has(x.ref))break;
            z.pos++;continue;
          }
          if(x.min>z.left||x.min>days.get(d))break;
          z.left-=x.min;days.set(d,days.get(d)-x.min);z.pos++;
          z.batch.push(x);z.seen.add(x.ref);
        }
      }
    }
    for(const z of courses){
      const topics=uniq(z.batch.map(x=>x.it.konu||x.title));
      const mins=z.batch.reduce((s,x)=>s+x.min,0);
      z.history.push({date:part[6],topics,mins,count:z.batch.length});
    }
  }
  return courses;
}
function mkForecastView(week,by,capacities,locks,a,back){
  const projections=mkProjection(week,by,capacities,locks,a);
  coachSheet('Dört hafta sonra','<div class="mi-list"><p>'+esc(trDate(week))+' – '+esc(trDate(addD(week,27)))+' · Önizleme</p>'+
    mkInfo('Bu tahmin neye dayanıyor?','Seçili haftanın zorunlu konu süresi, yoksa ders hedefi veya haftalık pay tekrarlanır. Gün kapasiteleri ve kilitler de tekrarlanır. Takvimdeki işler ve rutinler korunur. Erken bitiş hedefli ders önce gelir. Sığmayan test bölünmez. Tarihten sonraki haftalar olası gecikmeyi gösterir. Hiçbir görev kaydedilmez.')+
    (projections.length?projections.map(z=>'<section class="mi-block"><b>'+esc(z.g)+'</b><p>Haftalık tempo '+fmt(z.budget)+' · Hedef '+trDate(z.r.end)+'</p>'+
      z.history.map((h,i)=>'<div class="mi-row"><b>'+(i+1)+'. hafta · '+fmt(h.mins)+' · '+h.count+' iş</b><small>'+esc(h.topics.join(' · ')||'Yeni konu yok')+'</small></div>').join('')+
      '<p>Dört hafta sonunda '+(z.raw.length-z.seen.size)+' zorunlu iş kalır · '+fmt(z.raw.reduce((s,x)=>s+(z.seen.has(x.ref)?0:x.min),0))+'.</p></section>').join(''):'<p>Önce Konu Havuzu’ndan bitiş planı oluştur.</p>')+'</div>','<button id="mi-return" class="btn">Havuza dön</button>');
  $('mi-return').onclick=back;
}

// Derslerden uygun günlere dakika aktar. Ortak gün doluysa ters kenarlar
// sayesinde başka güne sığabilecek bir dersin dakikalarını yeniden dağıt.
function mkFlow(needs,rooms,allowed){
  const n=needs.length,m=rooms.length,source=n+m,sink=source+1;
  const graph=Array.from({length:sink+1},()=>[]);
  function edge(u,v,left){
    const f={v,left},b={v:u,left:0};
    f.back=b;b.back=f;graph[u].push(f);graph[v].push(b);return f;
  }
  const starts=needs.map((need,i)=>edge(source,i,need));
  rooms.forEach((room,j)=>{
    if(!room)return;
    edge(n+j,sink,room);
    needs.forEach((need,i)=>{if(need&&allowed(i,j))edge(i,n+j,room)});
  });
  for(;;){
    const level=graph.map(()=>-1),queue=[source],ptr=graph.map(()=>0);
    level[source]=0;
    for(const u of queue)for(const e of graph[u])if(e.left&&level[e.v]<0){
      level[e.v]=level[u]+1;queue.push(e.v);
    }
    if(level[sink]<0)break;
    function send(u,max){
      if(u===sink)return max;
      for(;ptr[u]<graph[u].length;ptr[u]++){
        const e=graph[u][ptr[u]];
        if(!e.left||level[e.v]!==level[u]+1)continue;
        const sent=send(e.v,Math.min(max,e.left));
        if(sent){e.left-=sent;e.back.left+=sent;return sent}
      }
      return 0;
    }
    while(send(source,Infinity)>0){}
  }
  return starts.map(e=>e.left);
}
function mkTermCheck(week,by,capacities,locks,a){
  const routes=[...by].map(([g,r])=>({g,r})).filter(x=>x.r.remaining>0).sort((a,b)=>a.r.end.localeCompare(b.r.end));
  if(!routes.length)return '<p>Kontrol edilecek zorunlu çalışma yok.</p>';
  const end=routes.map(x=>x.r.end).sort().at(-1);
  if(end>addD(today,730))return '<p>Ortak süre kontrolü için en fazla iki yıllık hedefler seç.</p>';
  const horizon=addD(end>today?end:today,14),days=[],room=[],booked=parExisting({start:today},horizon),fixed=new Map();
  for(const {r,d} of a){
    if(r.t)booked[r.t.date]=Math.max(0,(booked[r.t.date]||0)-r.min);
    booked[d]=(booked[d]||0)+r.min;
    for(const k of r.ref?[r.ref]:r.t?.refs||[])fixed.set(k,d);
  }
  let draft={},blocked=new Set(),over=0;
  for(let d=today;d<=horizon;d=addD(d,1)){
    if(d===today||wdN(d)===0){
      const w=monday(d);draft=w===week?{capacities,locks:[...locks]}:mkDrafts(w).read();
      blocked=new Set(draft.locks||[]);
    }
    const cap=draft.capacities?.[d]??Math.round(S.target*60),left=cap-(booked[d]||0);
    if(d<=end)over+=Math.max(0,-left);
    if(wdN(d)===+(S.off??6)||blocked.has(d))continue;
    days.push(d);room.push(Math.max(0,left));
  }
  let outside=0;
  const needs=routes.map(({r})=>r.raw.reduce((v,x)=>{
    if(x.done||x.optional)return v;
    const d=fixed.get(x.ref)||x.planned;
    if(d&&d>=r.start&&d<=r.end)return v;
    if(d)outside++;
    return v+x.min;
  },0));
  const scenario=(extra,delay)=>{
    const limits=routes.map(x=>addD(x.r.end,delay));
    return mkFlow(needs,room.map((v,i)=>Math.max(0,Math.min(v+extra,1440-(booked[days[i]]||0)))),(i,j)=>{
      const r=routes[i].r,d=days[j];
      return d>=r.start&&d<=limits[i]&&r.days.includes(wdN(d));
    });
  };
  const sum=arr=>arr.reduce((s,x)=>s+x,0),base=scenario(0,0),gap=sum(base);
  return '<div class="mi-row"><b>'+(gap?fmt(gap)+' açık var':'Zorunlu işler süre açısından sığıyor')+'</b>'+
    routes.map(({g,r},i)=>'<small>'+esc(g)+' · '+trDate(r.end)+' · '+fmt(needs[i])+' yerleştirilecek'+(base[i]?' · '+fmt(base[i])+' açık':'')+'</small>').join('')+
    (outside?'<small>'+outside+' tarih dışı iş yeniden yerleştirilmeli.</small>':'')+
    (over?'<small>Takvimde günlük sınırı aşan '+fmt(over)+' var.</small>':'')+
    (gap?'<strong>Seçenekler</strong><small>Uygun günlere 30 dk eklenirse açık '+fmt(sum(scenario(30,0)))+'</small><small>Hedefler 7 gün ertelenirse açık '+fmt(sum(scenario(0,7)))+'</small><small>14 gün ertelenirse açık '+fmt(sum(scenario(0,14)))+'</small>':'')+
    '<small>Bugünden itibaren tüm bitiş planları birlikte hesaplanır. Gün sınırları, kilitler, rutinler, takvim ve bu taslak düşülür. Diğer haftaların kaydedilmemiş seçimleri ve isteğe bağlı işler eklenmez. Dakika hesabı testlerin bölünmeden sığacağını garanti etmez. Bu karşılaştırma planı değiştirmez.</small></div>';
}
