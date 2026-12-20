// Senaryonun bütün değişkenleri pencereyle birlikte silinir.
// Tarih ve çalışma kayıtları için Hafta ekranının hesaplarını kullan.
function mkWeeklyAdvice(){
  const start=monday(today),until=addD(start,7),tasks=Object.values(T);
  const now=StudyWeek.summary(tasks,start),prev=StudyWeek.summary(tasks,addD(start,-7));
  const pending=new Map();
  for(const t of tasks)if(!t.done&&t.date>=today&&t.date<until){
    const g=dkey(t)||'Diğer';
    pending.set(g,(pending.get(g)||0)+Math.max(0,remDk(t)));
  }
  const tracked=Object.keys(S.weekTargets||{}).map(g=>{
    const target=StudyWeek.goal(g,start),done=now.by[g]?.d||0,plan=pending.get(g)||0;
    return {g,target,done,plan,gap:target-done-plan};
  }).filter(x=>x.target>0).sort((a,b)=>b.gap-a.gap);
  const focus=tracked[0],label=now.approximate?'yaklaşık ':'';
  const summary=now.total?'Bu hafta '+label+fmt(now.total)+' çalıştın.':'Bu hafta henüz çalışma kaydı yok.';
  let advice;
  if(!focus){
    const last=Object.entries(prev.by).filter(([,r])=>r.d>0).sort((a,b)=>b[1].d-a[1].d)[0];
    advice=last?'Geçen hafta '+last[0]+' için '+fmt(last[1].d)+' ayırdın. Bu süreyi ilk haftalık hedefin olarak deneyebilirsin.':
      'Hafta ekranında bir derse hedef koy. Çalıştıkça planında ne kadar eksik kaldığını burada göreceksin.';
  }else if(focus.gap>0){
    const donor=tracked.filter(x=>x.gap<0&&x.plan>0).sort((a,b)=>Math.min(-b.gap,b.plan)-Math.min(-a.gap,a.plan))[0];
    const n=Math.min(60,focus.gap,donor?Math.min(-donor.gap,donor.plan):Infinity);
    advice=focus.g+' için '+fmt(focus.target)+' hedefledin. '+fmt(focus.done)+' tamamlandı, '+fmt(focus.plan)+' planlı. '+
      (wdN(today)===+(S.off??6)||today===addD(start,6)
        ?'Eksik '+fmt(focus.gap)+' için önce yarım kalanları kontrol et.'
        :donor?donor.g+' planının hedefi aşan kısmından '+fmt(n)+' kaydırmayı dene.'
        :'İlk boş aralığında '+fmt(n)+' ayırmayı dene.');
  }else{
    const active=tracked.filter(x=>x.target>x.done);
    advice=active.length?'Planın tüm ders hedeflerini karşılıyor. '+active[0].g+' için hedefe '+fmt(active[0].target-active[0].done)+' kaldı.':
      'Hedef koyduğun '+tracked.length+' dersin tamamında hedefe ulaştın. Yeni görev eklemeden önce yanlışlarına dön.';
  }
  return '<strong>'+esc(summary)+'</strong> '+esc(advice);
}

function mkSimulation(){
  const start=monday(today),tasks=Object.values(T),used=usedSrc(),status=itemStatus(null,true);
  const deadline=S.yks||YKS0,cap=Math.round((+S.target||8)*360);
  const names=new Set(SRC.filter(s=>!s.hidden&&['video','sb'].includes(s.type)).map(s=>s.exam+' '+s.ders));
  const rows=[],excluded=[];
  let finished=0,ongoing=false;
  for(const g of names){
    const {selected}=StudyWeek.library(g,SRC,used);
    if(!selected.length)continue;
    const f=StudyWeek.forecast(g,selected,tasks,status);
    if(selected.some(s=>s.expectedItems>s.items.length))ongoing=true;
    if(!f.items||f.unknown){excluded.push(g);continue}
    if(!f.count){finished++;continue}
    const goal=StudyWeek.goal(g,start);
    const initial=goal||Math.max(0,Math.round(f.average));
    rows.push({g,goal,f,initial,minutes:initial});
  }
  if(!rows.length){
    coachSheet('YKS simülasyonu','<p>'+(finished?'Seçili kaynakları bitirdiğin ders sayısı '+finished+'. ':'')+
      'Bitiş hesabı için Hafta ekranından kalan süresi bilinen bir soru bankası veya video kaynağı seç.</p>'+
      (excluded.length?'<p class="hint">Süresi eksik veya boş kaynaklar · '+esc(excluded.join(', '))+'</p>':'')+
      (ongoing?'<p class="hint">Devam eden kamp varsa yeni dersler yayımlandıkça hesap değişir.</p>':''));
    return;
  }
  rows.sort((a,b)=>b.f.left-a.f.left||a.g.localeCompare(b.g,'tr'));
  const date=d=>parse(d).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'});
  const total=rows.reduce((s,r)=>s+r.f.left,0);
  // Yarın başla, telafi gününü ve sınav gününü çalışma sayısına katma.
  const workdays=[],off=+(S.off??6);
  for(let day=1;day<=3650;day++){
    const d=addD(today,day);
    if(wdN(d)!==off)workdays.push(d);
  }
  const endAt=(left,m)=>m>0?workdays[Math.ceil(left*6/m)-1]:'';
  const available=workdays.filter(d=>d<deadline).length;
  const required=r=>available?Math.ceil(r.f.left*6/available):0;
  const draft=rows.map((r,i)=>
    '<article class="wh-course">'+
      '<div class="wh-head"><b>'+esc(r.g)+'</b><strong id="mk-hrs-'+i+'"></strong></div>'+
      '<div class="wh-detail">Kalan ≈ '+esc(fmt(Math.ceil(r.f.left)))+' · '+r.f.count+' içerik</div>'+
      '<div class="wh-values"><span>Mevcut tempo<strong>'+esc(r.f.at?date(r.f.at):r.f.rate?'10 yılı aşıyor':'Veri yetersiz')+'</strong></span>'+
      '<span>Senaryo<strong id="mk-end-'+i+'"></strong></span></div>'+
      '<div class="wh-head"><button type="button" class="btn sm" data-mk-sub="'+i+'" aria-label="'+esc(r.g)+' 15 dakika azalt">−</button>'+
      '<input style="width:100%;min-width:0;accent-color:var(--mark)" type="range" min="0" max="'+Math.max(cap,r.initial)+'" step="1" id="mk-slide-'+i+'" aria-label="'+esc(r.g)+' haftalık süre">'+
      '<button type="button" class="btn sm" data-mk-add="'+i+'" aria-label="'+esc(r.g)+' 15 dakika artır">+</button></div>'+
      '<div class="wh-detail">'+(r.goal?'Hedef ':r.initial?'Ortalama ':'Başlangıç ')+esc(fmt(r.initial))+
        (available?' · YKS öncesi bitirmek için ≈ '+esc(fmt(required(r)))+' / hafta':'')+'</div>'+
    '</article>').join('');
  coachSheet('YKS simülasyonu',
    '<div id="mk-simulation"><p class="hint">Haftalık süreleri değiştirerek tahmini bitişleri karşılaştır. Programın ve hedeflerin aynı kalır.</p>'+
    '<div class="coach-actions"><button type="button" class="btn sm" id="mk-share-time">Süreyi kalan işe göre dağıt</button>'+
    '<button type="button" class="btn sm" id="mk-reset-sim">Sıfırla</button></div>'+
    '<details class="coach-how"><summary>Hesap nasıl yapılıyor?</summary><p>Mevcut tempo son dört tam haftadaki benzersiz içerik ilerlemesini kullanır. En az iki haftalık ilerleme gerekir. Senaryo ders hedefinden, hedef yoksa çalışma ortalamandan başlar. Yarın başlayıp telafi günü dışında her güne eşit süre ayırdığını varsayar.</p>'+
    '<p>Dağıt düğmesi toplam süreyi kalan video ve test sürelerine orantılı böler. Toplam sıfırsa haftalık sınırı kullanır. Haftalık sınır günlük hedefinin altı katı. Deneme, tekrar ve diğer işlere de yer bırak. Kaynaklarını Hafta ekranından seçebilirsin.</p></details>'+
    (excluded.length?'<p class="hint">Süresi eksik veya boş olduğu için hesap dışı · '+esc(excluded.join(', '))+'</p>':'')+
    (ongoing?'<p class="hint">Kamplarda yalnızca yayımlanmış dersler hesaba katıldı.</p>':'')+draft+'</div>',
    '<div id="mk-total-sim" role="status" aria-live="polite" class="wh-detail"></div>');
  const root=$('mk-simulation');
  const sum=()=>rows.reduce((s,r)=>s+r.minutes,0);
  function refresh(){
    let latest='',idle=0,distant=0;
    rows.forEach((r,i)=>{
      const input=$('mk-slide-'+i),m=r.minutes,end=endAt(r.f.left,m);
      input.max=Math.max(cap,r.initial,m);input.value=m;
      input.setAttribute('aria-valuetext',fmt(m));
      $('mk-hrs-'+i).textContent=fmt(m);
      $('mk-end-'+i).textContent=!m?'Süre ayır':end?date(end):'10 yılı aşıyor';
      if(!m)idle++;
      else if(!end)distant++;
      else if(end>latest)latest=end;
    });
    const amount=sum(),delta=latest?coachDays(latest,deadline):0;
    const message=idle?idle+' derse süre ayırmadın.':distant?'Bitiş 10 yılı aşıyor.':
      'Son bitiş ≈ '+date(latest)+' · '+(delta===0?'YKS günü':delta>0?'YKS’den '+delta+' gün önce':'YKS’den '+(-delta)+' gün sonra');
    $('mk-total-sim').textContent=fmt(amount)+' / hafta · '+(amount>cap?'Hedefini '+fmt(amount-cap)+' aşıyor. ':'Hedefe kalan '+fmt(cap-amount)+'. ')+message;
    $('mk-share-time').textContent=amount?'Süreyi kalan işe göre dağıt':'Haftalık '+fmt(cap)+' hedefini dağıt';
  }
  root.oninput=e=>{
    if(!e.target.id.startsWith('mk-slide-'))return;
    rows[+e.target.id.slice(9)].minutes=+e.target.value;
    refresh();
  };
  root.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='mk-reset-sim')rows.forEach(r=>r.minutes=r.initial);
    else if(b.id==='mk-share-time'){
      const budget=sum()||cap;
      let used=0,work=0;
      rows.forEach(r=>{
        work+=r.f.left;
        const next=Math.round(work/total*budget);
        r.minutes=next-used;used=next;
      });
    }else{
      const r=rows[+(b.dataset.mkAdd??b.dataset.mkSub)];
      if(!r)return;
      r.minutes=Math.max(0,Math.min(10080,r.minutes+(b.dataset.mkAdd!=null?15:-15)));
    }
    refresh();
  };
  refresh();
}
