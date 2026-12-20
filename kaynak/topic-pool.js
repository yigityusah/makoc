function mkPoolButton(){
  return mkEnabled('pool')?'<button class="btn" type="button" id="mk-send" title="Takvime yazmadan kaydet">Havuza ekle</button>':'';
}
function mkSendPlan(kind,R,P){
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
  const n=PLANS().length;
  return n?n+' etkin plan · Haftalık ders hedefleri':'Haftalık hedefler, konular ve rutinler';
}
function mkPool(start=monday(today)){
  const entries=()=>Object.values(S.mkTopics||{}),tasks=()=>Object.values(T);
  const sum=a=>a.reduce((v,r)=>v+r.min,0);
  const stamp=()=>JSON.stringify([today,T,S.mkTopics,S.rut,S.rskip,S.plans,S.pre,S.target,S.speed]);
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
  function collect(){
    dates=Array.from({length:7},(_,i)=>addD(week,i));
    const st=itemStatus(null,true),all=tasks(),list=[];
    for(const e of [...entries(),...mkPoolPlans()]){
      const r={...e,key:e.id,sub:'',lock:''};
      if(e.kind==='plan'){
        const p=S.plans?.[e.pid],ts=all.filter(t=>t.pp===e.pid&&!t.done).sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
        if(!p||!ts.length)continue;
        for(const t of ts)list.push({...r,key:e.id+'_'+t.id,g:dkey(t)||e.g,t,title:uniq([t.konu,t.title].filter(Boolean)).join(" · ")||t.kaynak,min:remDk(t),sub:[e.title,t.kaynak,trDate(t.date)].filter(Boolean).join(' · '),lock:!parUntouched(t)||pinOf(t)||t.rid?'Başlanmış veya sabit':''});
        continue;
      }
      if(e.kind==='ref'){
        r.it=ITEM[e.ref];
        const s=st[e.ref];
        r.sub=r.it?.src.name||'';
        if(r.it){
          r.title=uniq([r.it.konu,r.it.ad].filter(Boolean)).join(' · ');
          r.min=Math.max(1,Math.round(e.speed?itemMin(r.it,e.speed):itemMinS(r.it)));
          if(s?.plan&&all.some(t=>S.plans?.[t.pp]&&t.refs?.includes(e.ref)))continue;
        }
        r.lock=!r.it?'Kaynak bulunamadı':s?.done?'Tamamlandı':s?.plan?'Takvimde · '+nice(s.plan):'';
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
      list.push(r);
    }
    rows=list;base=stamp();
  }
  function occupied(r,d){
    if(r.t)return r.t.date===d;
    if(r.it||(!r.repeat&&!r.routine))return false;
    const a=r.routine;
    return (a&&d>=(a.from||today)&&rutOn(a,d)&&!S.rskip?.[a.id]?.[d])||tasks().some(t=>t.date===d&&(t.poolKey===r.id||(a&&(t.rid===a.id||t.poolRut===a.id))||(!r.it&&t.title===r.title&&group(t)===r.g)));
  }
  const available=(r,d)=>d>=today&&!r.lock&&!occupied(r,d);
  const active=()=>rows.flatMap(r=>(picks.get(r.key)||[]).map(d=>({r,d})));
  function loads(){
    const v=parExisting({start:week},dates[6]);
    for(const {r,d} of active()){
      if(r.t)v[r.t.date]=Math.max(0,(v[r.t.date]||0)-r.min);
      v[d]=(v[d]||0)+r.min;
    }
    return v;
  }
  function distribute(){
    if([...picks.values()].some(ds=>ds.length)&&!confirm('Her seçim için bir gün önerilecek. Elle seçtiğin günler değişsin mi?'))return;
    const chosen=rows.filter(r=>picks.has(r.key));
    for(const r of chosen)picks.set(r.key,[]);
    const v=loads(),limit=Math.round(S.target*60),last=new Map();
    for(const r of chosen){
      const src=r.it?.src.id||r.t?.pp;
      const d=dates.filter(d=>wdN(d)!==+(S.off??6)&&available(r,d)&&(!src||!last.has(src)||d>=last.get(src))&&(v[d]||0)+r.min<=limit)
        .sort((a,b)=>(v[a]||0)-(v[b]||0))[0];
      if(!d)continue;
      if(src)last.set(src,d);
      if(r.t)v[r.t.date]=Math.max(0,(v[r.t.date]||0)-r.min);
      v[d]=(v[d]||0)+r.min;picks.set(r.key,[d]);
    }
    const missed=[...picks.values()].filter(a=>!a.length).length;
    say(missed?missed+' konuya uygun gün bulunamadı. Elle gün seç veya işareti kaldır.':'Taslak hazır. Önerilen günleri aşağıdan değiştirebilirsin.');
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
    const actions=a.filter(({r})=>r.it||r.t).map(({r,d})=>r.it?{ref:r.it.k,date:d,minutes:r.min}:{move:r.t.id,date:d,minutes:r.min});
    const problems=checkCoachPlan(actions,0,{limit:false}).problems;
    if(!a.length||[...picks.values()].some(ds=>!ds.length))problems.push('Seçtiğin her konuya gün ata.');
    if(a.some(({r,d})=>!available(r,d)))problems.push('Aynı görev o günde zaten var.');
    if(dates.some(d=>a.some(x=>x.d===d)&&(v[d]||0)>S.target*60))problems.push('Günlük hedef aşılıyor. Başka bir gün seç.');
    return {a,v,problems};
  }
  function commit(){
    if(base!==stamp()){picks.clear();collect();return say('Takvim veya havuz değişti. Seçimini yenile.')}
    const {a,problems}=review();
    if(problems.length)return say(problems.join(' '));
    const moving=a.filter(x=>x.r.t).length;
    if(!confirm((a.length-moving)+' görev eklenecek, '+moving+' görev taşınacak. Takvime uygulansın mı?'))return;
    const records=[];
    for(const {r,d} of a){
      const before=r.t?clone(r.t):null;
      let t=r.t;
      if(t)moveTo(t,d);
      else if(r.it){t=mkSrcTask(d,r.it.src.type,r.it.src,[r.it],undefined,r.speed);if(!t.title||!t.dk){t.title=t.title||r.it.ad;t.dk=t.dk||r.min;put(t)}}
      else{
        const z=r.routine;
        t={id:uid(),cat:z?.cat||'ser',date:d,order:nextOrder(d),title:r.title,konu:r.title,exam:z?.exam||r.g.split(' ')[0],ders:z?.ders||r.g.split(' ').slice(1).join(' '),soru:+z?.soru||0,refs:[],note:z?.note||'',dk:r.min,done:false,poolKey:r.id};
        if(z)t.poolRut=z.id;
        put(t);
      }
      records.push({id:t.id,before,after:sig(t)});
    }
    try{localStorage.setItem(LS+'-pool-last',JSON.stringify(records))}catch{}
    closeSheet();render();toast(a.length+' görev yerleştirildi',()=>undo(records));
  }
  function undo(records){
    const safe=records.filter(x=>T[x.id]&&sig(T[x.id])===x.after&&(!x.before||S.plans?.[x.before.pp]));
    if(!safe.length)return toast('Değişmemiş görev yok');
    if(!confirm(safe.length+' yerleştirme geri alınsın mı? Sonradan değişen veya silinen görevlere dokunulmaz.'))return;
    for(const x of safe)x.before?put(x.before):del(x.id);
    try{localStorage.removeItem(LS+'-pool-last')}catch{}
    closeSheet();render();toast('Yerleştirme geri alındı');
  }
  function previous(){
    try{const a=JSON.parse(localStorage.getItem(LS+'-pool-last'));if(Array.isArray(a)&&a.some(x=>T[x.id]&&sig(T[x.id])===x.after))return a}catch{}
    return [];
  }
  function row(r){
    const p=picks.get(r.key),i=rows.indexOf(r);
    const days=dates.filter(d=>available(r,d));
    return '<div class="mp-row"><div class="mp-flex"><label class="mp-flex mp-grow"><input type="checkbox" data-i="'+i+'" '+(p?'checked ':'')+(!days.length?'disabled':'')+'><span class="mp-grow"><b>'+esc(r.title)+'</b><small>'+esc([fmt(r.min),r.sub,r.lock||(!days.length?'Uygun gün yok':'')].filter(Boolean).join(' · '))+'</small></span></label>'+
      (r.kind==='plan'?'':'<button class="mp-cut" data-drop="'+i+'" aria-label="Havuzdan çıkar">×</button>')+'</div>'+
      (p?'<div class="mp-flex">'+days.map(d=>'<button class="btn sm '+(p.includes(d)?'primary':'')+'" data-day="'+d+'" data-r="'+i+'" aria-pressed="'+p.includes(d)+'">'+DN[wdN(d)]+' '+parse(d).getDate()+(wdN(d)===+(S.off??6)?' · Telafi':'')+'</button>').join('')+'</div>':'')+'</div>';
  }
  function matches(g){
    const q=(queries.get(g)||'').trim().toLocaleLowerCase('tr');
    const items=rows.filter(r=>r.g===g&&(!q||(r.title+' '+r.sub).toLocaleLowerCase('tr').includes(q)));
    const limit=limits.get(g)||25;
    return items.slice(0,limit).map(row).join('')+(items.length>limit?'<button class="btn sm" data-more="'+esc(g)+'">Daha fazla göster · '+(items.length-limit)+' kaldı</button>':!items.length&&q?'<small>Sonuç bulunamadı</small>':'');
  }
  function card(g,stats,a){
    const items=rows.filter(r=>r.g===g),goal=StudyWeek.goal(g,week);
    const {p=0,d=0}=stats[g]||{},here=t=>t.date>=week&&t.date<=dates[6];
    const selected=a.filter(x=>x.r.g===g),delta=sum(selected.filter(x=>!x.r.t||!here(x.r.t)).map(x=>x.r));
    const waiting=sum(items.filter(r=>picks.has(r.key)&&!picks.get(r.key).length&&(!r.t||!here(r.t))));
    const total=p+delta+waiting,gap=goal-total;
    const current=tasks().filter(t=>here(t)&&group(t)===g).sort((a,b)=>a.date.localeCompare(b.date));
    const label=t=>uniq([t.konu,t.title].filter(Boolean)).join(' · ')||t.kaynak||g;
    const topics=uniq([...current.map(label),...items.filter(r=>!r.lock).map(r=>r.title)]);
    const note=goal?(gap>0?fmt(gap)+' daha planla':gap<0?fmt(-gap)+' hedef üstü':'Plan hedefle aynı'):'Hedef belirle';
    const details=open.has(g)||filter;
    return '<article class="mp-box"><div class="mp-flex"><strong class="mp-grow">'+esc(g)+'</strong><button type="button" class="btn sm" data-goal="'+esc(g)+'">'+(goal?'Hedef '+fmt(goal):'Hedef belirle')+'</button></div>'+
      '<small>Plan '+fmt(p)+' · Çalışılan '+fmt(d)+(delta+waiting?' · Taslak +'+fmt(delta+waiting):'')+'</small>'+
      (goal?'<progress style="width:100%;height:7px;accent-color:var(--mark)" value="'+Math.min(total,goal)+'" max="'+goal+'"></progress><b style="font-size:.84rem">'+note+'</b>':'')+
      (topics.length?'<small>'+esc(topics.slice(0,3).join(' • '))+(topics.length>3?' + '+(topics.length-3):'')+'</small>':'')+
      (current.length||items.length?'<details data-group="'+esc(g)+'" '+(details?'open':'')+'><summary>Konular · '+fmt(sum(items.filter(r=>!r.lock)))+' seçilebilir</summary>'+
      current.filter(t=>!items.some(r=>r.t===t)).map(t=>'<small>'+esc(trDate(t.date)+' · '+label(t)+' · '+fmt(t.dk||0)+(t.done?' ✓':''))+'</small>').join('')+
      (details?(items.length>10?'<input type="search" data-query="'+esc(g)+'" placeholder="Konu veya kaynak ara" value="'+esc(queries.get(g)||'')+'">':'')+'<div class="mp-results">'+matches(g)+'</div>':'')+'</details>':'')+'</article>';
  }
  function editGoal(g){
    const goal=StudyWeek.goal(g,week);
    el.innerHTML='<div class="mp-box"><strong>'+esc(g)+' · Haftalık hedef</strong><small>'+esc(trDate(week))+' haftasından itibaren geçerli. Kaldırmak için 0 gir.</small><div class="mp-flex"><label class="mp-grow">Saat<input id="mp-h" type="number" min="0" max="168" value="'+Math.floor(goal/60)+'"></label><label class="mp-grow">Dakika<input id="mp-m" type="number" min="0" max="59" value="'+goal%60+'"></label></div><div class="mp-flex">'+btn('cancel','Vazgeç')+btn('setgoal','Kaydet','primary')+'</div></div>';
    foot.innerHTML='';scroll.scrollTop=0;
    el.querySelector('[data-pool=setgoal]').onclick=e=>{
      e.stopPropagation();
      const h=$('mp-h'),m=$('mp-m'),n=+h.value*60 + +m.value;
      if(!h.checkValidity()||!m.checkValidity()||n>10080||(!h.value&&!m.value))return toast('Saat ve dakikayı kontrol et');
      S.weekTargets={...S.weekTargets,[g]:{...S.weekTargets?.[g],[week]:n}};
      saveSettings();render();say('Haftalık hedef kaydedildi.');
    };
  }
  function draw(){
    const y=scroll.scrollTop;
    const {a,v,problems}=review(),summary=StudyWeek.summary(tasks(),week),stats=summary.by,
      groups=uniq([...rows.map(r=>r.g),...Object.keys(stats),...Object.keys(S.weekTargets||{}).filter(g=>StudyWeek.goal(g,week))]);
    if(!groups.includes(filter))filter='';
    const target=groups.reduce((n,g)=>n+StudyWeek.goal(g,week),0);
    const waiting=rows.filter(r=>picks.has(r.key)&&!picks.get(r.key).length),pending=waiting.length;
    const selected=sum(a.map(x=>x.r))+sum(waiting);
    const strip='<div class="mp-load">'+dates.map((d,i)=>'<div class="'+(v[d]>S.target*60?'over':'')+'">'+DN[i]+'<b>'+Math.round(v[d]||0)+'</b></div>').join('')+'</div>';
    el.innerHTML=(notice?'<div class="mp-note" role="status">'+esc(notice)+'</div>':'')+
      '<div class="mp-flex">'+btn('custom','+ Konu')+btn('ref','Kaynak')+btn('routine','Rutin')+btn('goal','Hedef')+'</div>'+
      (mode?addBox():'<div class="mp-flex">'+btn('prev','‹')+'<b class="mp-grow">'+trDate(week)+' – '+trDate(dates[6])+'</b>'+btn('next','›')+'</div>'+
      '<small>Haftalık plan '+fmt(Object.values(stats).reduce((n,r)=>n+r.p,0))+' · Çalışılan '+fmt(summary.total)+(target?' · Ders hedefleri '+fmt(target):'')+'</small>'+strip+
      '<small>Günlük toplam dakika · Hedef '+fmt(S.target*60)+'. Otomatik dağıtım telafi gününü boş bırakır.</small>'+
      (groups.length?'<label><select id="mp-filter" aria-label="Derse göre süz">'+opt('','Tüm dersler · '+fmt(sum(rows.filter(r=>!r.lock)))+' seçilebilir',!filter)+groups.map(g=>opt(g,g,filter===g)).join('')+'</select></label>'+
      groups.filter(g=>!filter||g===filter).map(g=>card(g,stats,a)).join(''):'<p class="mp-note">Etkin planların burada görünür. Kaynaklar’dan plan yapabilir veya konu ekleyebilirsin. Takvime koymak istediğin konuları işaretle ve günlerini seç.</p>')+
      (previous().length?btn('undo','Son yerleştirmeyi geri al'):''));
    foot.innerHTML=mode?'':picks.size?'<div style="width:100%"><b>'+(a.length+pending)+' görev · '+fmt(selected)+'</b><small style="display:block">'+esc(pending?pending+' konuya gün seç veya dağıt':problems[0]||'Günleri kontrol edip onayla')+'</small></div>'+btn('preview','Önizle')+btn('spread','Dağıt')+btn('commit','Onayla','primary'):'<small>Seçim yapınca haftayı önizleyebilirsin.</small>';
    if(foot.querySelector('[data-pool=commit]'))foot.querySelector('[data-pool=commit]').disabled=!!problems.length;
    el.querySelectorAll('details').forEach(x=>x.ontoggle=()=>{if(!x.isConnected)return;const g=x.dataset.group;if(x.open&&!open.has(g)){open.add(g);if(!filter)draw()}else if(!x.open)open.delete(g)});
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
      const r=rows[x.dataset.i];open.add(r.g);
      x.checked?picks.set(r.key,[]):picks.delete(r.key);
    }else return;
    draw();
  };
  el.onclick=foot.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const {pool,day,r,drop}=b.dataset;notice='';
    if(base!==stamp()&&(drop!=null||pool==='save'||pool==='spread')){
      picks.clear();collect();return say('Takvim veya havuz değişti. Yeniden kontrol et.');
    }
    if(b.dataset.more){
      const g=b.dataset.more;limits.set(g,(limits.get(g)||25)+25);b.parentElement.innerHTML=matches(g);return;
    }
    if(b.dataset.goal)return editGoal(b.dataset.goal);
    if(day){
      const item=rows[r],p=picks.get(item.key);
      picks.set(item.key,p.includes(day)?p.filter(d=>d!==day):item.repeat?[...p,day]:[day]);
    }else if(drop!=null){
      const item=rows[drop];
      if(!confirm(item.title+' havuzdan çıkarılsın mı? Takvim ve rutinler korunur.'))return;
      const m={...S.mkTopics};delete m[item.id];S.mkTopics=m;saveSettings();
      rows.filter(x=>x.id===item.id).forEach(x=>picks.delete(x.key));filter='';collect();
    }else if(pool==='prev'||pool==='next'){
      const d=addD(week,pool==='prev'?-7:7);
      if(d<monday(today))return toast('Geçmiş haftaya görev eklenemez');
      if(picks.size&&!confirm('Hafta değişince seçimler temizlenecek. Devam edilsin mi?'))return;
      week=d;picks.clear();collect();
    }else if(pool==='save')return save();
    else if(pool==='undo')return undo(previous());
    else if(pool==='spread')return distribute();
    else if(pool==='commit')return commit();
    else if(pool==='preview'){
      const a=active(),v=loads();
      const html=dates.map(d=>{
        const xs=a.filter(t=>t.d===d);
        return xs.length?'<div class="mp-row"><b>'+nice(d)+' · '+fmt(v[d])+'</b>'+xs.map(({r})=>'<small>'+esc(r.g+' · '+r.title+' · '+fmt(r.min)+(r.t?' · '+trDate(r.t.date)+' gününden taşınacak':''))+'</small>').join('')+'</div>':'';
      }).join('');
      notice='';draw();el.insertAdjacentHTML('afterbegin','<div class="mp-box"><strong>Hafta önizlemesi</strong><small>Süreler mevcut görevler dahil günlük toplamdır.</small>'+(html||'Önce gün seç veya dağıt.')+'</div>');scroll.scrollTop=0;return;
    }
    else mode=pool==='cancel'?'':pool;
    draw();
  };
  collect();draw();
}
