// Haftayı kapat yalnız o haftanın işlerini, Konu Havuzu daha eski haftalarda kalanları da (older) alabilir.
function mkCarryable(t,source,locks,older=false){
  return t&&(older?monday(t.date)<=source:monday(t.date)===source)&&!t.done&&!t.karne&&!t.actual&&(!t.dy||t.seen?.length)&&(!Object.keys(t.res||{}).length||t.seen?.length)&&!pinOf(t)&&!locks.has(t.date)&&
    !t.rid&&!t.poolRut&&!t.seriesDays&&!t.pp&&remDk(t)>0;
}
function mkCloseWeek(week=monday(today)){
  const current=monday(today);
  if(week>current)week=current;
  const next=addD(week,7),tasks=Object.values(T),stamp=JSON.stringify([mkOwner,T,S.pins,today]);
  const ts=tasks.filter(t=>t.date>=week&&t.date<next).sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
  const done=ts.filter(t=>t.done),open=ts.filter(t=>!t.done);
  const locks=new Set(mkDrafts(week).read().locks||[]);
  const movable=open.filter(t=>mkCarryable(t,week,locks));
  const sum=arr=>arr.reduce((s,t)=>s+remDk(t),0);
  const summary=StudyWeek.summary(tasks,week);
  const title=t=>esc(uniq([t.kaynak||dkey(t),t.konu,t.title].filter(Boolean)).join(' · ')||'Görev');
  const shifted=tasks.filter(t=>postponed(t)>=2&&t.shifts.some(x=>x.from>=week&&x.from<next));
  const over=new Map();
  for(const t of done)if(t.actual!=null&&t.dk){
    const k=t.kaynak||dkey(t)||'Diğer';over.set(k,(over.get(k)||0)+t.actual-t.dk);
  }
  const late=[...over].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const list=(label,arr,text)=>arr.length?'<details class="mi-block"><summary>'+label+' · '+arr.length+'</summary>'+arr.map(x=>'<div class="mi-row">'+text(x)+'</div>').join('')+'</details>':'';
  const pressure=Object.entries(S.mkRoutes||{}).map(([g,route])=>{
    const r=mkRouteCompute(g,route,next),ids=new Set(r.raw.filter(x=>!x.done&&!x.optional).map(x=>x.ref));
    const lateRefs=new Set(open.flatMap(t=>t.refs||[]).filter(k=>ids.has(k)));
    const missed=r.raw.filter(x=>lateRefs.has(x.ref)).reduce((n,x)=>n+x.min,0);
    if(!missed)return '';
    const pace=StudyWeek.goal(g,week)||r.weekly;
    return '<div class="mi-row"><b>'+esc(g)+' · '+fmt(missed)+' kaldı</b><small>Hedef '+trDate(route.end)+(pace?' · Aynı tempoda yaklaşık '+Math.ceil(7*missed/pace)+' günlük ek yük':'')+'</small></div>';
  }).join('');
  coachSheet('Haftayı kapat','<div class="mi-list"><div class="mi-row"><b>'+trDate(week)+' – '+trDate(addD(week,6))+'</b><button class="btn sm" id="mi-period">'+(week===current?'Geçen haftaya bak':'Bu haftaya dön')+'</button></div>'+
    '<section class="mi-block"><b>'+done.length+' / '+ts.length+' tamamlandı · '+fmt(summary.total)+' çalışıldı</b><p>'+open.length+' işte '+fmt(sum(open))+' kaldı.</p>'+pressure+'</section>'+
    list('Biten çalışmalar',done,title)+list('Tekrar ertelenenler',shifted,t=>title(t)+' · '+postponed(t)+' kez')+
    list('Süresi aşan kaynaklar',late,([k,m])=>esc(k)+' · +'+fmt(m))+
    list('Yerinde kalacaklar',open.filter(t=>!movable.includes(t)),t=>title(t)+' · '+fmt(remDk(t)))+
    '<section class="mi-block"><b>'+trDate(next)+' haftasına aktar</b><p>Yarım işlerin yalnız kalan süresi aktarılır. Sabit, kilitli, rutin, seri ve canlı plan işleri korunur. Seçtiklerin taslakta gün bekler. Onayladığında mevcut kayıt taşınır.</p>'+
    (movable.length?movable.map((t,i)=>'<label class="mi-choice"><input type="checkbox" data-carry="'+i+'" checked> <span>'+title(t)+' · '+fmt(remDk(t))+'</span></label>').join(''):'<small>Aktarılacak uygun görev yok.</small>')+'</section></div>',
    movable.length?'<button class="btn primary" id="mi-pass"></button>':'');
  $('mi-period').onclick=()=>mkCloseWeek(week===current?addD(current,-7):current);
  if(!movable.length)return;
  const selected=()=>Array.from($('panel').querySelectorAll('[data-carry]:checked'),x=>movable[+x.dataset.carry]);
  function refresh(){
    const a=selected();$('mi-pass').disabled=!a.length;
    $('mi-pass').textContent=a.length+' iş · '+fmt(sum(a))+' taslağa aktar';
  }
  $('panel').querySelectorAll('[data-carry]').forEach(b=>b.onchange=refresh);refresh();
  $('mi-pass').onclick=()=>{
    const a=selected(),now=new Set(mkDrafts(week).read().locks||[]);
    if(stamp!==JSON.stringify([mkOwner,T,S.pins,today])||a.some(t=>!mkCarryable(T[t.id],week,now)))return mkCloseWeek(week);
    const dest=mkDrafts(next),v=dest.read(),p=new Map(v.picks||[]),carry=new Set(v.carry||[]);
    if(!confirm(a.length+' iş '+trDate(next)+' haftasının '+dest.store.active+' taslağına alınsın mı? Takvim henüz değişmez.'))return;
    for(const t of a){carry.add(t.id);if(!p.has('carry:'+t.id))p.set('carry:'+t.id,[])}
    const times={...v.times};
    for(const t of a)times['carry:'+t.id]=remDk(t);
    if(!dest.write({...v,picks:[...p],carry:[...carry],times}))return toast('Taslak kaydedilemedi.');
    mkPool(next);
  };
}

// İki eşit zaman aralığında soru sayısıyla ağırlıklandırılmış oranlar.
function mkSourceStats(end=today){
  const sources=new Map(),mid=addD(end,-13),start=addD(end,-27);
  for(const t of Object.values(T)){
    const d=t.finishedOn||t.date;
    if(!t.done||d<start||d>end||!['sb','den'].includes(t.cat))continue;
    const name=t.kaynak||ITEM[t.refs?.[0]]?.src?.name;
    if(!name)continue;
    const k=dkey(t)+' · '+name;
    if(!sources.has(k))sources.set(k,{k,minutes:0,estimated:false,n:0,parts:[{q:0,y:0,b:0},{q:0,y:0,b:0}]});
    const row=sources.get(k),a=row.parts[+(d>=mid)];
    row.minutes+=Number(t.actual??t.dk)||0;row.estimated||=t.actual==null;row.n++;
    const results=Object.values(t.res||{}).filter(Boolean);
    for(const v of results.length?results:[t.karne||t.dy]){
      if(v?.d==null)continue;
      a.y+=+v.y||0;a.b+=+v.b||0;a.q+=(+v.d||0)+(+v.y||0)+(+v.b||0);
    }
  }
  return Array.from(sources.values()).sort((a,b)=>b.minutes-a.minutes);
}
function mkEfficiency(){
  const rows=mkSourceStats(),pct=(v,n)=>Math.round(v*100/n);
  coachSheet('Kaynak verimliliği','<div class="mi-list"><b>Son 28 gün · Soru bankaları ve denemeler</b>'+
    mkInfo('Nasıl okunur?','İlk ve son 14 gündeki doğru yüzdeleri karşılaştırılır. İki dönemde de en az 10 kayıtlı soru gerekir. Zorluk farkları sonucu etkileyebilir. ≈ işareti eksik sürenin planla tamamlandığını gösterir.')+
    (rows.map(r=>{
      const [a,b]=r.parts,n=a.q+b.q,change=a.q&&b.q?pct(b.q-b.y-b.b,b.q)-pct(a.q-a.y-a.b,a.q):0;
      return '<section class="mi-block"><b>'+esc(r.k)+'</b><p>'+(r.estimated?'≈ ':'')+fmt(r.minutes)+' · '+r.n+' çalışma</p>'+
        (n?'<small>'+n+' soru · %'+pct(n-a.y-b.y-a.b-b.b,n)+' doğru · %'+pct(a.y+b.y,n)+' yanlış · %'+pct(a.b+b.b,n)+' boş</small>':'<small>Sonuç kaydı yok.</small>')+
        '<div class="mi-row">'+(Math.min(a.q,b.q)>=10?'Doğru oranı %'+pct(a.q-a.y-a.b,a.q)+' → %'+pct(b.q-b.y-b.b,b.q)+' · '+(change>0?'+':'')+change+' puan':'Gelişim için iki dönemde yeterli soru yok.')+'</div></section>';
    }).join('')||'<p>Son 28 günde kaynak adıyla tamamlanmış çalışma yok.</p>')+'</div>');
}
function mkExamMode(){
  try{return localStorage.getItem(LS+'-exam-focus-'+mkOwner)==='1'}catch{return false}
}
function mkExamSwitch(){
  try{localStorage.setItem(LS+'-exam-focus-'+mkOwner,mkExamMode()?'0':'1')}catch{return toast('Tercih saklanamadı.')}
  mkMentor();
}
function mkExamFocus(){
  const ts=Object.values(T),exams=ts.filter(t=>['den','gd'].includes(t.cat));
  const upcoming=exams.filter(t=>!t.done&&t.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const recent=exams.filter(t=>t.done&&(t.finishedOn||t.date)>=addD(today,-6));
  const missing=recent.filter(t=>!t.karne&&!t.dy&&!Object.keys(t.res||{}).length&&!D[t.id]);
  const weak=Object.entries(accMap()).map(([k,v])=>({k,v,n:v.d+v.y+v.b})).filter(x=>x.n>=10&&accR(x.v)<.75).sort((a,b)=>accR(a.v)-accR(b.v)).slice(0,3);
  return '<section class="mi-block"><b>Sınav dönemi · Son 7 gün</b><p>'+recent.length+' deneme tamamlandı · '+missing.length+' görevde sonuç eksik</p>'+
    (upcoming?'<p>Sıradaki · '+trDate(upcoming.date)+' · '+esc(upcoming.kaynak||upcoming.title||dkey(upcoming))+'</p>':'')+
    weak.map(x=>{const [g,i]=x.k.split('|');return '<div class="mi-row">'+esc(g+' · '+(MUF[g]?.[i]?.[0]||'Konu '+(+i+1)))+' · %'+Math.round(accR(x.v)*100)+' doğru</div>'}).join('')+
    mkInfo('Nasıl kullanılır?','Önce deneme sonucunu incele, sonra yanlışlarını çöz ve eksik konulara tekrar koy. Konu önerileri tüm soru bankası kayıtlarında en az 10 soruda %75 altında kalanlardan seçilir. Bu mod takvimini değiştirmez.')+'</section>';
}
