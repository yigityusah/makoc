// Gün kurtarma. Önizleme yalnızca öneri üretir, takvimi kullanıcı onayı değiştirir.
const mkRescue=(()=>{
  let undoRecord=null;
  const title=t=>[t.kaynak||dkey(t),t.title||t.konu||CATS[t.cat]].filter(Boolean).join(' · ')||'Görev';
  const used=()=>Object.values(T).reduce((n,t)=>n+(StudyWeek.workedOn(t)===today?StudyWeek.work(t):0),0);
  const stamp=()=>JSON.stringify([today,T,S.target,S.off,S.pins,S.pre,S.km,S.rut,S.rskip,S.plans,S.mkRoutes,...[0,7,14].map(i=>mkDrafts(monday(addD(today,i))).read().locks)]);
  const sum=ts=>ts.reduce((n,t)=>n+remDk(t),0);
  const locked=d=>typeof mkDrafts==='function'&&(mkDrafts(monday(d)).read().locks||[]).includes(d);
  const off=d=>wdN(d)===+(S.off??6);

  // Mevcut sırada önce gelen kaynakları, video → test ve kişisel aşama bağlarını koru.
  function links(tasks){
    const prior=new Map(),next=new Map(),source=new Map(),videos=new Map(),stages=new Map();
    const edge=(a,b)=>{
      if(!a||a===b)return;
      if(!prior.has(b))prior.set(b,new Set());
      if(!next.has(a))next.set(a,new Set());
      prior.get(b).add(a);next.get(a).add(b);
    };
    for(const t of tasks){
      const g=dkey(t),refs=(t.refs||[]).filter(r=>!t.seen?.includes(r)).map(r=>ITEM[r]).filter(Boolean);
      const keys=topic=>(MK[g]?.[topic]?.length?MK[g][topic]:[topic]).map(j=>g+'|'+j);
      for(const k of new Set([t.konu,...refs.map(it=>it.konu)].filter(Boolean).flatMap(keys))){
        if(t.cat==='sb')edge(videos.get(k),t);
        if(t.cat==='video')videos.set(k,t);
      }
      for(const it of refs){
        const id=it.src.id;
        edge(source.get(id),t);source.set(id,t);
        if(typeof mkStageMatch!=='function')continue;
        const n=(S.mkRoutes?.[g]?.stages||[]).findIndex(s=>s.src===id&&mkStageMatch(it,s));
        if(n<0||!it.konu)continue;
        for(const k of keys(it.konu)){
          if(!stages.has(k))stages.set(k,new Map());
          const steps=stages.get(k);
          for(const [order,other] of steps)if(order<n)edge(other,t);
          steps.set(n,t);
        }
      }
    }
    return {prior,next};
  }
  function plan(budget,choices){
    const first=addD(today,1),end=addD(today,14),nextWeek=addD(monday(today),7);
    const all=Object.values(T),tasks=all.filter(t=>!t.done&&today<=t.date&&t.date<=end)
      .sort((a,b)=>a.date.localeCompare(b.date)||(a.order||0)-(b.order||0));
    const {prior,next}=links(tasks),now=tasks.filter(t=>t.date===today);
    const acc=accMap(),miss=missMap(),scores=new Map(now.map(t=>[t,coachPriority(t,acc,miss)]));
    const blocked=new Set(Array.from({length:15},(_,i)=>addD(today,i)).filter(locked));
    const choice=t=>coachFixed(t)||blocked.has(t.date)?'keep':choices.get(t.id)||'auto';
    const lock=t=>choice(t)==='keep';
    const required=new Set(tasks.filter(lock)),kept=new Set(),problems=new Set();
    // Sabit bir ardıl için ön koşullar o tarihten ileriye gidemez.
    const latest=new Map();
    for(const t of [...tasks].reverse()){
      if(required.has(t))latest.set(t,t.date);
      for(const a of prior.get(t)||[]){
        if(t.date===today&&required.has(t))required.add(a);
        const bound=latest.get(t);
        if(bound&&(!latest.has(a)||latest.get(a)>bound))latest.set(a,bound);
      }
    }
    for(const t of now)if(required.has(t)){
      kept.add(t);
      if(!lock(t)&&choice(t)!=='auto')problems.add(title(t)+' önce yapılmalı. Bugün kalacak bağlı bir görevi var.');
    }
    const ranked=[...now].sort((a,b)=>{
      const x=scores.get(a),y=scores.get(b);
      return x.tier-y.tier||y.n-x.n||(b.cat==='video')-(a.cat==='video')||(a.order||0)-(b.order||0);
    });
    for(const t of ranked){
      if(kept.has(t)||choice(t)!=='auto')continue;
      const group=new Set([t]);
      for(const x of group)for(const a of prior.get(x)||[])if(!kept.has(a))group.add(a);
      if([...group].every(x=>choice(x)==='auto')&&sum([...kept,...group])<=budget)
        for(const x of group)kept.add(x);
    }
    const loads=parExisting({start:first},end),cap=Math.round(S.target*60);
    const moves=[],dest=new Map(),shift=new Set(now.filter(t=>!kept.has(t)));
    const days=Array.from({length:14},(_,i)=>addD(first,i));
    const own=t=>t.date===today?choice(t):'auto';
    const label=t=>coachFixed(t)?'Korunuyor':choice(t)==='keep'?'Sen seçtin':required.has(t)?'Bağlı iş önce bunu gerektiriyor':scores.get(t)?.why||'Bağlı görev';
    for(const t of tasks){
      if(!shift.has(t))continue;
      const why=own(t),min=remDk(t);
      const earliest=[...(prior.get(t)||[])].reduce((d,a)=>dest.get(a)>d?dest.get(a):d,first);
      // Bağlı bir işin eski günü dolu olabilir. Onu yalnızca yeni sıra gerektiriyorsa kaydır.
      let to,followers;
      for(const d of days){
        if(blocked.has(d)||d<t.date||d<earliest||d===t.date||d>=latest.get(t))continue;
        if(why==='off'?!off(d):off(d))continue;
        if(why==='later'&&d<nextWeek)continue;
        const children=[...(next.get(t)||[])].filter(x=>!shift.has(x)&&x.date<=d);
        if(children.some(lock))continue;
        const freed=sum(children.filter(x=>x.date===d));
        if((loads[d]||0)-freed+min>cap)continue;
        if(all.some(x=>x!==t&&!children.includes(x)&&(dest.get(x)||x.date)===d&&sameTaskSeries(t,x)))continue;
        to=d;followers=children;break;
      }
      if(!to){
        problems.add(title(t)+' için '+(why==='off'?'telafi gününde ':'')+'uygun yer yok. Gün seçimini veya süreyi değiştir.');
        continue;
      }
      for(const x of followers){
        shift.add(x);
        loads[x.date]=Math.max(0,(loads[x.date]||0)-remDk(x));
      }
      dest.set(t,to);loads[to]=(loads[to]||0)+min;
      moves.push({move:t.id,date:to,minutes:min});
    }
    if(moves.length)for(const p of checkCoachPlan(moves).problems)problems.add(p);
    return {now,kept,minutes:sum([...kept]),moves,dest,loads,label,problems:[...problems]};
  }
  function undo(){
    const r=undoRecord;
    if(!r||r.stamp!==stamp())return toast('Takvim değişti. Sonraki kayıtları korumak için geri alma durduruldu.');
    if(!confirm(r.back.length+' görev önceki gününe dönsün mü?'))return;
    undoRecord=null;r.back.forEach(t=>put(clone(t)));closeSheet();render();toast('Gün kurtarma geri alındı.');
  }
  return function mkRescue(){
    const choices=new Map(),initial=Math.min(1440,Math.max(0,Math.round(60*S.target-used())));
    coachSheet('Günü kurtar',
      '<p class="hint">Bugün ne kadar vaktin var? Çalıştığın süre <b id="mr-used"></b>.</p>'+
      '<div class="g2"><div class="f"><label for="mr-kind">Süre türü</label><select id="mr-kind"><option value="left">Kalan süre</option><option value="all">Gün toplamı</option></select></div>'+
      '<div class="f"><label for="mr-hours">Saat</label><input id="mr-hours" type="number" inputmode="decimal" value="'+(initial/60).toFixed(2).replace(/\.?0+$/,'')+'" step="any" min="0" max="24" required></div></div>'+
      '<details class="coach-how"><summary>ⓘ Hangi görevler taşınır?</summary><ol>'+
      '<li>Kilitli günler, sabit, başlanmış, rutin, seri ve canlı plan görevleri taşınmaz. Önce tekrarlar, ertelenmiş işler ve zayıf konular korunur.</li>'+
      '<li>Öneriler önümüzdeki 14 günün doluluğunu, kaynak sırasını ve bağlı testleri dikkate alır. Telafi gününe yalnızca sen seçersen taşınır.</li>'+
      '<li>İstersen her görev için seçimi değiştir. Onayına kadar takvim aynı kalır. Son işlemi bu oturumda, takvim değişmeden geri alabilirsin.</li></ol></details>'+
      (undoRecord&&stamp()===undoRecord.stamp?'<button class="btn sm" id="mr-undo">Son taşımayı geri al</button>':'')+
      '<div id="mr-rows"></div><div id="mr-warnings" role="status"></div>',
      '<div role="status" id="mr-summary" class="coach-sum"></div><button class="btn primary" id="mr-ok">Taşımaları onayla</button>');
    const hours=$('mr-hours'),kind=$('mr-kind'),ok=$('mr-ok');
    let snapshot,preview,budget;
    const options=[['auto','Öneriye bırak'],['keep','Bugün kalsın'],['next','İlk uygun gün'],['off','Telafi günü'],['later','Gelecek haftaya bırak']];
    function draw(){
      $('mr-used').textContent=fmt(used());
      snapshot=stamp();
      const valid=hours.checkValidity()&&Number.isFinite(hours.valueAsNumber);
      const mins=Math.round(hours.valueAsNumber*60);
      budget=valid?Math.max(0,mins-(kind.value==='all'?used():0)):0;
      preview=plan(budget,choices);
      const {now,kept,minutes,moves,dest,loads,label,problems}=preview;
      const option=t=>'<div class="f"><select data-mr="'+esc(t.id)+'" aria-label="'+esc(title(t))+' için gün seç">'+options.map(([k,v])=>'<option value="'+k+'"'+((choices.get(t.id)||'auto')===k?' selected':'')+'>'+v+'</option>').join('')+'</select></div>';
      const line=t=>'<div class="coach-line"><b>'+esc(title(t))+' · '+fmt(remDk(t))+'</b><small>'+
        (dest.has(t)?esc((t.date!==today?trDate(t.date)+' → ':off(dest.get(t))?'Telafi · ':dest.get(t)>addD(monday(today),6)?'Sonraki hafta · ':'')+nice(dest.get(t))+' · Gün toplamı '+fmt(loads[dest.get(t)])):
          kept.has(t)?esc(label(t)):'Yer bulunamadı')+'</small>'+
        (t.date===today&&!coachFixed(t)&&!locked(today)?option(t):'')+'</div>';
      const group=(heading,list)=>list.length?'<h3>'+heading+' · '+fmt(sum(list))+'</h3>'+list.map(line).join(''):'';
      const shifted=moves.map(x=>T[x.move]).filter(t=>t.date!==today);
      $('mr-rows').innerHTML=now.length?
        group('Bugün kalacaklar',now.filter(t=>kept.has(t)))+
        group('Ertelenebilir',now.filter(t=>!kept.has(t)))+
        group('Bağlantılı görevler',shifted):'<p class="hint">Bugün için kalan görev yok.</p>';
      $('mr-warnings').innerHTML=problems.map(p=>'<p class="ppwarn">'+esc(p)+'</p>').join('');
      $('mr-summary').textContent=!valid?'0 ile 24 arasında saat gir.':('Bugün '+fmt(minutes)+' / '+fmt(budget)+' · '+moves.length+' taşıma'+(minutes>budget?' · Korunan işler '+fmt(minutes-budget)+' fazla':''));
      ok.disabled=!valid||!moves.length||!!problems.length;
    }
    if($('mr-undo'))$('mr-undo').onclick=undo;
    hours.oninput=kind.onchange=draw;
    $('mr-rows').onchange=e=>{
      const id=e.target.dataset.mr;if(!id)return;
      choices.set(id,e.target.value);draw();
      [...$('mr-rows').querySelectorAll('select')].find(x=>x.dataset.mr===id)?.focus();
    };
    ok.onclick=()=>{
      if(ok.disabled)return;
      if(snapshot!==stamp()){draw();return toast('Takvim değişti. Yeni öneriyi kontrol et.')}
      const {minutes,moves}=preview;
      if(!confirm(moves.length+' görev gösterilen tarihlere taşınsın mı?'+(minutes>budget?' Korunan işler kalan süreyi '+fmt(minutes-budget)+' aşıyor.':'')))return;
      const back=moves.map(a=>clone(T[a.move]));
      for(const a of moves)moveTo(T[a.move],a.date);
      closeSheet();render();undoRecord={back,stamp:stamp()};toast(moves.length+' görev taşındı.',undo);
    };
    draw();
  };
})();
