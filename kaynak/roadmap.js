// Taslak, yalnızca "Havuza kaydet" ile dersin kayıtlı yol haritasına dönüşür.
function mkRoadmap(g='',week=monday(today),back,seed=null){
  const off=+(S.off??6),pick=!g,used=usedSrc(),exam=addD(S.yks||YKS0,-1);
  const available=SRC.filter(s=>!s.hidden&&s.items.length&&['video','sb','den'].includes(s.type));
  const course=s=>s.exam+' '+s.ders;
  const groups=uniq([...GORD,...available.map(course),...Object.keys(S.mkRoutes||{})]);
  const option=(value,title,selected)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(title)+'</option>';
  const btn=(id,text,extra='')=>'<button type="button" class="btn sm" data-road="'+id+'" '+extra+'>'+text+'</button>';
  const field=(id,title,html)=>'<div class="f"><label for="mkr-'+id+'">'+title+'</label>'+html+'</div>';
  const fresh=()=>({src:'',match:'',label:'',optional:false});
  const dateOK=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&iso(parse(d))===d;
  const dateText=d=>parse(d).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'});
  function april(start){
    const first=dateOK(start)&&start>today?start:today;
    const y=+first.slice(0,4);
    return (first>y+'-04-30'?y+1:y)+'-04-30';
  }
  const css=`<style>
  #mkr,#mkr-list,#mkr .mkr-box,#mkr .mkr-editor{display:grid;gap:11px;min-width:0;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}
  #mkr .mkr-box{border:1px solid var(--line);border-radius:14px;padding:12px;gap:8px}
  #mkr .mkr-line,#mkr-foot .mkr-line{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
  #mkr .mkr-grow,#mkr-foot .btn{flex:1;min-width:0}
  #mkr .mkr-edit{padding:4px 0;text-align:left;font-weight:650;overflow-wrap:anywhere;border:0;background:none}
  #mkr .mkr-edit span{display:block;color:var(--mark);font-weight:550;font-size:.78rem}
  #mkr .mkr-check{display:flex;align-items:center;gap:8px;font-size:.89rem;cursor:pointer}
  #mkr input[type=checkbox]{accent-color:var(--mark);width:19px;height:19px;flex:none;margin:0}
  #mkr .f,#mkr .btn{min-width:0}
  #mkr .f :is(input,select){font-size:16px;min-height:43px;padding:8px}
  #mkr .btn.sm,#mkr .dchips button{min-height:37px}
  #mkr .mkr-box .btn.sm{min-width:36px}
  #mkr button:disabled,#mkr-foot button:disabled{opacity:.45;cursor:default}
  #mkr .dchips{margin-top:0;gap:4px}
  #mkr small,#mkr-foot small,#mkr .mw-help{display:block;color:var(--muted);line-height:1.45;font-size:.8rem}
  #mkr summary{font-weight:600;cursor:pointer}
  #mkr .mw-help p{margin:6px 0 0}
  #mkr .mkr-note{padding:10px;border-radius:10px;background:var(--paper);font-size:.85rem}
  #mkr .mkr-note small{margin-top:4px}
  #mkr .mkr-limit{margin:8px 0}
  #mkr-foot .mkr-line{flex-wrap:nowrap}
  #mkr-foot .btn{white-space:normal;padding-inline:6px}
  #mkr-foot .btn.primary{flex:1.45}
  #mkr-status{margin-bottom:9px;font-size:.86rem;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  #mkr-status .mkr-line{align-items:flex-end}
  #mkr-status .mkr-line>small{flex:1;min-width:0}
  #mkr-status b{display:block;color:var(--ink);font-size:.92rem}
  @media(max-width:370px){#mkr .mkr-dates{grid-template-columns:minmax(0,1fr)}#mkr .btn.sm{padding-inline:8px}}
  </style>`;
  coachSheet('Ders bitiş planı',css+'<div id="mkr"></div>',
    '<div id="mkr-foot"><div id="mkr-status" role="status"></div><div class="mkr-line">'+
    btn('back','Havuza dön')+'<button id="mkr-save" class="btn primary" type="button">Havuza kaydet</button></div></div>');
  const el=$('mkr'),scroll=el.parentElement,save=$('mkr-save'),status=$('mkr-status');
  let route,original,sources,active,initial;
  function load(subject){
    g=subject;
    original=JSON.stringify(S.mkRoutes?.[g]);
    const saved=seed||S.mkRoutes?.[g],start=week>today?week:today;
    sources=available.filter(s=>course(s)===g).sort((a,b)=>+isMine(b,used)-+isMine(a,used));
    route={
      start:saved?.start||start,end:saved?.end||(exam>=start?exam:april(start)),
      days:DN.map((_,i)=>i).filter(i=>i!==off&&(!saved?.days||saved.days.includes(i))),
      speed:parVideoSpeed(saved?.speed),pair:saved?.pair??true,low:saved?.low??65,high:saved?.high??85,
      stages:saved?.stages?.length?saved.stages.map(s=>({...fresh(),...s})):[fresh()]
    };
    active=saved?-1:0;
    initial=JSON.stringify(route);
    draw();scroll.scrollTop=0;
  }
  function draw(){
    el.innerHTML=pick?field('g','Ders','<select id="mkr-g">'+option('','Ders seç',!g)+
      groups.map(x=>option(x,x+(S.mkRoutes?.[x]?' · Kayıtlı':''),x===g)).join('')+'</select>'):'<strong>'+esc(g)+'</strong>';
    save.hidden=!g||!sources.length;
    status.textContent='Kaydettiğin plan havuza gider. Takvim değişmez.';
    if(!g)return;
    const remove=original?'<button class="btn danger" type="button" data-road="remove">Yol haritasını kaldır</button>':'';
    if(!sources.length){
      el.insertAdjacentHTML('beforeend','<div class="mkr-note">Bu derste kaynak bulunamadı. Kaynaklar bölümünden bir video listesi, soru bankası veya deneme ekleyebilirsin.</div>'+remove);
      return;
    }
    const date=(id,title)=>field(id,title,'<input type="date" required id="mkr-'+id+'" value="'+esc(route[id])+'">');
    const limit=(id,title)=>field(id,title,'<input type="number" inputmode="numeric" min="0" max="100" required id="mkr-'+id+'" value="'+esc(route[id])+'">');
    el.insertAdjacentHTML('beforeend',
      '<div class="g2 mkr-dates">'+date('start','Başlangıç')+date('end','Hedef bitiş')+'</div>'+
      '<div class="mkr-line">'+btn('april','','id="mkr-april"')+btn('exam','Sınavdan bir gün önce','id="mkr-exam"')+'</div>'+
      '<div class="mkr-line"><b class="mkr-grow">Ders günleri</b><small>Telafi günü · '+esc(DN[off])+'</small></div>'+
      '<div class="dchips" id="mkr-days">'+DN.map((name,i)=>'<button type="button" data-day="'+i+'" aria-pressed="'+route.days.includes(i)+'"'+
        (i===off?' disabled aria-label="'+name+' telafi günü"':'')+'>'+name+'</button>').join('')+'</div>'+
      (sources.some(s=>s.type==='video')?
        field('speed','Video hızı','<select id="mkr-speed">'+SPEEDS.map(x=>option(x,String(x).replace('.',',')+'×',route.speed===x)).join('')+'</select>')+
        '<label class="mkr-check"><input type="checkbox" id="mkr-pair" '+(route.pair?'checked':'')+'>Videodan sonra aynı konunun testine o gün veya ertesi gün öncelik ver</label>':'')+
      '<div><strong>Kaynak sırası</strong><small>Aynı kaynağı farklı filtrelerle birkaç aşamada kullanabilirsin.</small></div>'+
      '<div id="mkr-list"></div>'+btn('add','+ Aşama ekle','id="mkr-add"')+
      mkInfo('Aşamalar nasıl sıralanır?','Her kaynağın kendi sırası korunur. Ortak konularda üstteki aşama önceliklidir. Birden fazla filtreyle eşleşen çalışma yalnızca ilk aşamaya girer.')+
      '<details id="mkr-thresholds"><summary>Pekiştirme önerileri</summary><div class="g2 mkr-limit">'+
      limit('low','Alt sınır (%)')+limit('high','Üst sınır (%)')+'</div>'+
      '<small>Bir konuda en az 10 soru çözdüğünde başarı oranın alt sınırın altındaysa pekiştirme önerilir. Üst sınıra ulaşırsan isteğe bağlı testleri atlayabilirsin.</small></details>'+
      '<div id="mkr-summary" class="mkr-note"></div>'+
      mkInfo('Haftalık pay nasıl hesaplanır?','Tamamlanmamış zorunlu çalışmalar, bugünden veya seçtiğin başlangıçtan hedefe kadar kalan ders günlerine bölünür. Takvimdeki işler süreye dahildir. Telafi günü hariçtir. A/B taslaklarında kilitlediğin günler bu önizlemede hesaptan düşülmez.')+remove);
    stages();
  }
  const sourceOf=stage=>sources.find(s=>s.id===stage.src);
  function editor(stage){
    const src=sourceOf(stage);
    const choices=['video','sb','den'].map(type=>{
      const group=sources.filter(s=>s.type===type);
      return group.length?'<optgroup label="'+esc(CATS[type])+'">'+group.map(s=>option(s.id,(isMine(s,used)?'★ ':'')+s.name,s===src)).join('')+'</optgroup>':'';
    }).join('');
    const select=field('src','Kaynak','<select id="mkr-src">'+option('',stage.src&&!src?'Kaynak bulunamadı':'Kaynak seç',!src)+choices+'</select>');
    if(!src)return select;
    const items=soloItems(src);
    const types=uniq(items.map(it=>src.type==='video'?VT[it.tur]:it.tur).filter(Boolean));
    const hints=uniq([...types,...items.map(it=>it.konu)]).filter(x=>x&&x.length<=40).slice(0,4);
    return select+
      field('match','Filtre · boş bırakırsan tüm kaynak','<input id="mkr-match" type="search" maxlength="180" value="'+esc(stage.match)+'" placeholder="Örn. ÖSYM veya Polinomlar">')+
      (hints.length?'<div class="mkr-line">'+hints.map(x=>btn('hint',esc(x),'data-value="'+esc(x)+'"')).join('')+'</div>':'')+
      '<div id="mkr-matches"></div>'+
      mkInfo('Filtre ipuçları','Başlık, konu, tür, zorluk veya sayfa ara. Birkaç seçenek için araya | koy. Örneğin Polinomlar | Diziler iki konuyu da seçer.')+
      field('label','Aşama adı · isteğe bağlı','<input id="mkr-label" maxlength="100" value="'+esc(stage.label)+'" placeholder="'+esc(src.name)+'">')+
      '<label class="mkr-check"><input type="checkbox" id="mkr-optional" '+(stage.optional?'checked':'')+'>İsteğe bağlı pekiştirme</label>'+
      '<small>İsteğe bağlı çalışmaları havuzdan elle seçebilirsin. Haftalık süreye eklenmezler.</small>'+
      '<div class="mkr-note" id="mkr-impact" hidden></div>'+btn('edit','Aşamayı daralt');
  }
  function stages(){
    const list=route.stages;
    $('mkr-list').innerHTML=list.map((stage,i)=>{
      const arrow=(dir,text,verb,disabled)=>btn(dir,text,'aria-label="'+(i+1)+'. aşamayı '+verb+' taşı"'+(disabled?' disabled':''));
      return '<article class="mkr-box" data-index="'+i+'"><div class="mkr-line">'+
        '<button class="mkr-grow mkr-edit" type="button" data-road="edit" aria-expanded="'+(i===active)+'"><b id="mkr-name-'+i+'"></b><span>'+(i===active?'Daralt':'Düzenle')+'</span></button>'+
        arrow('up','↑','yukarı',i===0)+arrow('down','↓','aşağı',i===list.length-1)+
        btn('drop','Sil','aria-label="'+(i+1)+'. aşamayı sil"')+'</div>'+
        '<small id="mkr-count-'+i+'"></small>'+(i===active?'<div class="mkr-editor">'+editor(stage)+'</div>':'')+'</article>';
    }).join('');
    $('mkr-add').disabled=list.some(s=>!s.src);
    preview();
  }
  // Tam haftaları bir kerede geç, son haftada yalnızca seçili ders günlerini say.
  function finish(first,n){
    const perWeek=route.days.length,weeks=Math.floor((n-1)/perWeek);
    let left=n-weeks*perWeek;
    for(let i=0;i<7;i++){
      if(route.days.includes((wdN(first)+i)%7)&&!--left)return addD(first,7*weeks+i);
    }
  }
  function impact(before,after,optional){
    const extra=after.remaining-before.remaining;
    const title=optional?'Zorunlu yaparsan':'Bu aşamanın etkisi';
    if(!extra)return '<b>'+title+'</b><small>Ek süre yok. Çalışmalar tamamlanmış veya başka bir aşamada sayılmış olabilir.</small>';
    const goal=StudyWeek.goal(g,week),weekly=Math.max(0,after.weekly-(before.weekly||goal));
    let estimate='';
    // Dakikaya yuvarlanmış haftalık payı tekrar bölmek, uzun planlarda günü kaydırır.
    if(before.remaining||goal){
      const daily=before.remaining?before.remaining/before.availableDays:goal/route.days.length;
      const end=finish(route.start>today?route.start:today,Math.ceil(after.remaining/daily-1e-9));
      if(dateOK(end)){
        const delta=Math.round((parse(end)-parse(route.end))/864e5);
        estimate=(before.remaining?'Aynı tempoda':'Haftalık '+fmt(goal)+' ders hedefiyle')+' tahmini bitiş '+dateText(end)+
          ' · '+(delta?Math.abs(delta)+' gün '+(delta>0?'geç':'erken'):'hedef gününde');
      }
    }
    const change=weekly?'Hedefi korumak için +'+weekly+' dk/hafta':'Haftalık süreyi artırman gerekmiyor.';
    return '<b>'+title+'</b><small>Toplam +'+fmt(extra)+' · '+change+'</small>'+
      (estimate?'<small>'+esc(estimate)+'</small>':'');
  }
  function preview(){
    const r=route,stage=r.stages[active],summary=$('mkr-summary'),cost=$('mkr-impact');
    $('mkr-april').textContent='Nisan sonu · '+april(r.start).slice(0,4);
    $('mkr-exam').hidden=exam<today||exam<r.start;
    $('mkr-end').min=r.start>today?r.start:today;
    let error='';
    if(!dateOK(r.start)||!dateOK(r.end))error='Başlangıç ve hedef tarihini gir.';
    else if(r.start>r.end)error='Hedef tarihi başlangıçtan önce olamaz.';
    else if(r.end<today)error='Hedef tarihi geçti. Yeni bir tarih seç.';
    else if(!r.days.length)error='En az bir ders günü seç.';
    else if(!$('mkr-low').checkValidity()||!$('mkr-high').checkValidity()||+r.low>=+r.high)
      error='Pekiştirme sınırları 0 ile 100 arasında olmalı. Alt sınır daha küçük olmalı.';
    else if(!r.stages.length)error='Bir kaynak aşaması ekle.';
    const seen=new Set();
    r.stages.forEach((s,i)=>{
      const src=sourceOf(s),name=s.label.trim()||src?.name||(s.src?'Kaynak bulunamadı':'aşama');
      $('mkr-name-'+i).textContent=(i+1)+'. '+name;
      const all=src?soloItems(src).filter(it=>mkStageMatch(it,s)):[];
      const hits=all.filter(it=>!seen.has(it.k)),overlap=all.length-hits.length;
      hits.forEach(it=>seen.add(it.k));
      $('mkr-count-'+i).textContent=src?[s.label.trim()&&name!==src.name?src.name:'',s.match.trim(),
        hits.length+' çalışma',s.optional?'İsteğe bağlı':''].filter(Boolean).join(' · '):'';
      if(i===active&&src){
        const examples=hits.slice(0,2).map(it=>uniq([it.konu,it.ad].filter(Boolean)).join(' · '));
        $('mkr-matches').innerHTML='<b>'+all.length+' eşleşme</b>'+
          (overlap?'<small>'+overlap+' çalışma önceki aşamalarda sayıldı.</small>':'')+
          examples.map(x=>'<small>'+esc(x)+'</small>').join('');
      }
      if(!error&&!hits.length)error=(i+1)+'. aşama için '+(!src?'kaynak seç.':!all.length?'filtreyi değiştir. Eşleşme yok.':'farklı bir filtre seç. Tüm çalışmalar önceki aşamalarda.');
    });
    const compute=stages=>mkRouteCompute(g,{...r,stages},week);
    const result=!error&&compute(r.stages);
    if(result&&!result.availableDays)error='Tarih aralığında seçili ders günü yok. Günleri veya hedefi değiştir.';
    save.disabled=!!error;
    summary.hidden=!!error;
    if(cost)cost.hidden=!!error;
    if(error){status.textContent=error;return false}
    if(cost){
      const before=compute(r.stages.filter((_,i)=>i!==active));
      const after=stage.optional?compute(r.stages.map(s=>s===stage?{...s,optional:false}:s)):result;
      cost.innerHTML=impact(before,after,stage.optional);
    }
    const metric=(label,n)=>'<small>'+esc(label)+'<b>'+fmt(n)+'</b></small>';
    status.innerHTML='<div class="mkr-line">'+metric('Kalan süre',result.remaining)+metric('Haftalık tempo',result.weekly)+
      metric(trDate(week)+' haftası',result.current)+'</div>';
    const daily=Math.ceil(result.remaining/result.availableDays);
    summary.innerHTML='<b>'+result.count+' zorunlu çalışma kaldı</b>'+
      '<small>'+result.availableDays+' ders günü · Günde ortalama '+fmt(daily)+'</small>'+
      (daily>S.target*60?'<small>Bu ders tek başına günlük hedefini aşıyor. Gün ekleyebilir veya süreyi uzatabilirsin.</small>':'')+
      '<small>Havuza kaydetmek takvimine görev eklemez.</small>';
    return true;
  }
  function leave(){
    if(typeof back==='function')back(g);
    else mkPool(week);
  }
  function commit(remove){
    if(!g||(!remove&&(!sources.length||!preview())))return;
    if(JSON.stringify(S.mkRoutes?.[g])!==original||+(S.off??6)!==off)
      return toast('Plan veya telafi günü değişti. Yol haritasını yeniden aç.');
    const routes={...S.mkRoutes};
    if(remove){
      if(!confirm(g+' yol haritası havuzdan kaldırılsın mı? Takvimdeki görevler korunur.'))return;
      delete routes[g];
    }else{
      routes[g]={...route,low:+route.low,high:+route.high,stages:route.stages.map(s=>({
        src:s.src,match:s.match.trim(),label:s.label.trim()||sourceOf(s).name,optional:!!s.optional
      }))};
    }
    S.mkRoutes=routes;saveSettings();render();leave();
    toast(remove?'Yol haritası kaldırıldı. Takvim değişmedi.':'Yol haritası havuza kaydedildi. Takvim değişmedi.');
  }
  const discard=()=>JSON.stringify(route)===initial||confirm('Kaydetmediğin değişiklikler silinsin mi?');
  save.onclick=()=>commit(false);
  $('mkr-foot').querySelector('[data-road="back"]').onclick=()=>{if(discard())leave()};
  $('close').onclick=()=>{if(discard())leave()};
  el.oninput=e=>{
    const x=e.target,key=x.id.slice(4);
    if(key==='match'||key==='label')route.stages[active][key]=x.value;
    else if(['start','end','low','high'].includes(key))route[key]=x.value;
    else return;
    preview();
  };
  el.onchange=e=>{
    const x=e.target;
    if(x.id==='mkr-g'){
      if(discard())load(x.value);else x.value=g;
      return;
    }
    if(x.id==='mkr-src'){
      route.stages[active]={...fresh(),src:x.value};
      return stages();
    }
    if(x.id==='mkr-speed')route.speed=+x.value;
    else if(x.id==='mkr-pair')route.pair=x.checked;
    else if(x.id==='mkr-optional')route.stages[active].optional=x.checked;
    else return;
    preview();
  };
  el.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-day')){
      const d=+b.dataset.day;
      if(d===off)return;
      const days=new Set(route.days);
      if(days.has(d))days.delete(d);else days.add(d);
      route.days=[...days].sort();b.setAttribute('aria-pressed',days.has(d));
      return preview();
    }
    const action=b.dataset.road,list=route.stages,i=+b.closest('[data-index]')?.dataset.index;
    if(action==='remove')return commit(true);
    if(action==='april'||action==='exam'){
      $('mkr-end').value=route.end=action==='april'?april(route.start):exam;
      return preview();
    }
    if(action==='hint'){
      const s=list[active];
      $('mkr-match').value=s.match=s.match===b.dataset.value?'':b.dataset.value;
      return preview();
    }
    if(action==='add'){active=list.length;list.push(fresh())}
    else if(action==='edit')active=active===i?-1:i;
    else if(action==='drop'){
      list.splice(i,1);
      if(active===i)active=-1;else if(active>i)active--;
    }else if(action==='up'||action==='down'){
      const to=i+(action==='up'?-1:1);
      if(!list[to])return;
      [list[i],list[to]]=[list[to],list[i]];
      if(active===i)active=to;else if(active===to)active=i;
    }else return;
    stages();
    if(action==='add')return $('mkr-src').scrollIntoView({block:'center'});
    const target=action==='edit'?i:action==='up'?i-1:action==='down'?i+1:null;
    if(target!=null)$('mkr-name-'+target)?.scrollIntoView({block:'nearest'});
  };
  load(g);
}
