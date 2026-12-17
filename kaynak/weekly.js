// Hafta ekranı. Plan takvimdeki güne, çalışma kayıtlı bitiş gününe aittir.
const StudyWeek = (() => {
  const minutes = n => Number.isFinite(+n) ? Math.max(0,+n) : 0;
  const sourceGroup = s => s.exam+' '+s.ders;
  const workedOn = t => (t.done && t.finishedOn) || (t.date>today ? today : t.date);
  const work = t => minutes(t.done ? t.actual ?? t.dk : t.pact);

  function goal(g,start) {
    const entries=S.weekTargets?.[g] || {};
    const key=Object.keys(entries).filter(d=>d<=start).sort().pop();
    return minutes(entries[key]);
  }
  function summary(tasks,start) {
    const by=Object.create(null), days=Object.create(null),end=addD(start,7);
    const inWeek=d=>d>=start&&d<end;
    let approximate=0;
    const row=t=>by[dkey(t)||'Diğer']??={p:0,d:0};
    for(const t of tasks){
      if(inWeek(t.date))row(t).p+=minutes(t.dk);
      const d=workedOn(t),m=work(t);
      if(m && inWeek(d)){
        row(t).d+=m;
        days[d]=(days[d]||0)+m;
        if(!t.done || !t.finishedOn || t.actual==null)approximate+=m;
      }
    }
    return {by,days,approximate,total:Object.values(days).reduce((a,b)=>a+b,0)};
  }

  // Takvimdeki gün özeti için: hedefi olan dersler önce, sonra o hafta programda veya çalışılmış diğer dersler.
  function targets(tasks,start) {
    const stats=summary(tasks,start),names=new Set(Object.keys(stats.by));
    for(const g of Object.keys(S.weekTargets||{}))if(goal(g,start))names.add(g);
    const rows=[...names].map(g=>({g,target:goal(g,start),p:stats.by[g]?.p||0,d:stats.by[g]?.d||0})).filter(r=>r.target||r.p||r.d);
    const order=(a,b)=>b.p-a.p||b.d-a.d||a.g.localeCompare(b.g,'tr');
    const goals=rows.filter(r=>r.target).sort((a,b)=>b.target-a.target||order(a,b)),other=rows.filter(r=>!r.target).sort(order);
    const sum=(list,k)=>list.reduce((n,r)=>n+r[k],0);
    return {goals,other,total:{target:sum(goals,'target'),p:sum(goals,'p'),d:sum(goals,'d')},approximate:stats.approximate};
  }
  // Gün özetine dokununca açılan salt okunur sayfa. Düzenleme düğmesi yok; hedefler Hafta sekmesinde değişir.
  function targetsHtml(r,range) {
    const pct=(n,mx)=>mx?Math.min(100,100*n/mx).toFixed(1):0;
    const value=(label,n)=>'<span>'+label+'<b>'+esc(fmt(n))+'</b></span>';
    const row=({g,target,p,d})=>{
      const mx=Math.max(target,p,d,1),reached=d>=target;
      const plan=p<target?'Programda '+fmt(target-p)+' eksik':p>target?'Program hedefi '+fmt(p-target)+' aşıyor':'Program hedefle aynı';
      return '<article class="wt-row'+(reached?' ok':'')+'" style="--dc:'+dcolor(g)+'">'+
        '<div class="wt-head"><b><i class="dsw"></i>'+esc(g)+'</b><span class="wt-pct">%'+(reached?100:Math.min(99,Math.floor(100*d/target)))+'</span></div>'+
        '<div class="wt-bars" style="--t:'+pct(target,mx)+'%" role="img" aria-label="'+esc(g+': hedef '+fmt(target)+', programda '+fmt(p)+', yapılan '+fmt(d))+'">'+
        '<span class="wt-bar wt-p"><i style="width:'+pct(p,mx)+'%"></i></span><span class="wt-bar wt-d"><i style="width:'+pct(d,mx)+'%"></i></span></div>'+
        '<div class="wt-vals">'+value('Hedef',target)+value('Programda',p)+value('Yapılan',d)+'</div>'+
        '<div class="wt-gap">'+esc(plan)+' · '+(reached?'Hedefe ulaştın':esc('Hedefe '+fmt(target-d)+' kaldı'))+'</div></article>';
    };
    const t=r.total;
    let h='<p class="wt-range">'+esc(range)+'</p>';
    if(r.goals.length)h+='<div class="wt-total">'+value('Hedef',t.target)+value('Programda',t.p)+value('Yapılan',t.d)+'</div>'+
      '<div class="wt-key"><span class="wt-p">Programda</span><span class="wt-d">Yapılan</span><span class="wt-t">Hedef</span></div>'+r.goals.map(row).join('');
    else h+='<p class="hint">Bu hafta için ders hedefi yok. Hedefleri Hafta sekmesindeki “Haftalık ders hedefleri” bölümünden koyabilirsin.</p>';
    if(r.other.length)h+='<h3 class="wt-sub">'+(r.goals.length?'Hedefsiz dersler':'Bu haftanın programı')+'</h3><div class="wt-other">'+
      r.other.map(({g,p,d})=>'<div style="--dc:'+dcolor(g)+'"><b><i class="dsw"></i>'+esc(g)+'</b>'+value('Programda',p)+value('Yapılan',d)+'</div>').join('')+'</div>';
    if(!r.goals.length&&!r.other.length)h+='<p class="hint">Bu haftada planlanmış ya da çalışılmış görev yok.</p>';
    if(r.approximate)h+='<p class="hint">Yapılan sürenin '+esc(fmt(r.approximate))+' kadarı yaklaşık: yarım görevler ve süresi girilmeyenler.</p>';
    return h;
  }
  // Dizi en eski tam haftadan yeniye. Son tek bir yoğun haftanın etkisini sınırla.
  function pace(values) {
    const active=values.filter(n=>n>0).sort((a,b)=>a-b);
    if(active.length<2 || !values.slice(-2).some(n=>n>0))return 0;
    const cap=2*active[Math.floor((active.length-1)/2)];
    const weights=[15,20,30,35].slice(-values.length);
    return values.reduce((sum,x,i)=>sum+Math.min(x,cap)*weights[i],0) /
      weights.reduce((a,b)=>a+b,0);
  }
  function finish(left,rate) {
    if(!(rate>0 && left>0))return '';
    const days=Math.ceil(7*left/rate);
    return days<=3650 ? addD(today,days) : '';
  }
  function library(g,sources,used) {
    const candidates=sources.filter(s=>!s.hidden && sourceGroup(s)===g && ['sb','video'].includes(s.type));
    const chosen=S.trackSources?.[g];
    return {candidates,selected:candidates.filter(s=>Array.isArray(chosen)?chosen.includes(s.id):isMine(s,used))};
  }
  function forecast(g,selected,tasks,st) {
    const start=monday(today), weeks=[-4,-3,-2,-1].map(i=>addD(start,7*i));
    const hours=weeks.map(()=>0), progress=weeks.map(()=>0), items=new Map();
    let left=0,rawLeft=0,unknown=0,first='',count=0;
    for(const s of selected)for(const it of soloItems(s)){
      if(items.has(it.k))continue;
      const raw=minutes(itemMin(it,S.speed,true));
      items.set(it.k,raw);
      if(st[it.k]?.done)continue;
      count++;
      const m=minutes(itemMinS(it));
      if(!m||!raw)unknown++;
      else {left+=m;rawLeft+=raw}
    }
    // Aynı test tekrar çözülse bile bitirme hızına yalnızca ilk tamamlanışı girer.
    const earliest=new Map();
    for(const t of tasks){
      const belongs=(dkey(t)||'Diğer')===g;
      const day=workedOn(t);
      if(belongs && day && work(t)>0 && day<start){
        if(!first || day<first)first=day;
        const i=weeks.indexOf(monday(day));
        if(i>=0)hours[i]+=work(t);
      }
      if(t.rev||t.extraRound||t.cat==='gd'||!t.done||!t.finishedOn||t.finishedOn>today)continue;
      for(const r of t.refs||[]){
        if(!items.has(r)||st[r]?.pre||Object.hasOwn(S.pre||{},r))continue;
        if(t.finishedOn<start && (!first || t.finishedOn<first))first=t.finishedOn;
        if(!earliest.has(r)||t.finishedOn<earliest.get(r))earliest.set(r,t.finishedOn);
      }
    }
    for(const [r,date] of earliest){
      const i=weeks.indexOf(monday(date));
      if(i>=0)progress[i]+=items.get(r);
    }
    const begin=first?weeks.findIndex(d=>d>=monday(first)):-1;
    const recent=begin<0?[]:hours.slice(begin);
    const rate=pace(begin<0?[]:progress.slice(begin));
    return {left,rawLeft,count,unknown,rate,items:items.size,weeks:recent.length,
      average:recent.length?recent.reduce((a,b)=>a+b,0)/recent.length:0,
      at:unknown?'':finish(rawLeft,rate),targetAt:unknown?'':finish(left,goal(g,start))};
  }
  function dateLabel(d){
    return parse(d).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'});
  }
  function draw(start,stats) {
    const tasks=Object.values(T),used=usedSrc(),st=itemStatus(null,true);
    const groups=new Set([...Object.keys(stats.by),...Object.keys(S.weekTargets||{}).filter(g=>goal(g,start)),...Object.keys(S.trackSources||{}).filter(g=>S.trackSources[g]?.length)]);
    for(const s of SRC)if(!s.hidden && isMine(s,used) && ['video','sb'].includes(s.type) && !Array.isArray(S.trackSources?.[sourceGroup(s)]))groups.add(sourceGroup(s));
    const names=[...groups].sort((a,b)=>(stats.by[b]?.p||0)-(stats.by[a]?.p||0)||goal(b,start)-goal(a,start)||a.localeCompare(b,'tr'));
    const rows=names.map((g,i)=>{
      const {p,d}=stats.by[g]||{p:0,d:0},target=goal(g,start);
      const {selected,candidates}=library(g,SRC,used);
      const v=forecast(g,selected,tasks,st);
      const status=!v.items?(candidates.length?'Bitiş için kaynak seç':''):!v.count?'Seçilen kaynaklar bitti':v.unknown?'Süresi eksik '+v.unknown+' öğe var':
        v.at?'Bu tempoyla ≈ '+dateLabel(v.at):v.rate?'Tahmin 10 yılı aşıyor':'Yakın dönemde en az iki haftalık ilerleme gerekli';
      const meter=target?'<div class="wh-track"><i style="width:'+Math.min(100,100*d/target)+'%"></i></div>'+
        '<div class="wh-gap">'+(p<target?'Planda '+fmt(target-p)+' eksik':p>target?'Plan hedefi '+fmt(p-target)+' aşıyor':'Plan hedefle aynı')+' · '+
        (d>=target?'Hedefe ulaştın':fmt(target-d)+' kaldı')+'</div>':'';
      const line=(label,value)=>'<span>'+label+'<strong>'+value+'</strong></span>';
      return '<article class="wh-course" style="--dc:'+dcolor(g)+'">'+
        '<div class="wh-head"><b><i class="dsw"></i>'+esc(g)+'</b><button type="button" class="btn sm" data-wh="'+i+'" aria-label="'+esc(g)+' ders hedefini ve kaynaklarını düzenle">'+(target?'Düzenle':'Hedef koy')+'</button></div>'+
        '<div class="wh-values">'+line('Plan',fmt(p))+line('Çalışılan',fmt(d))+line('Hedef',target?fmt(target):'—')+'</div>'+meter+
        '<div class="wh-detail">'+(v.weeks?'Son '+v.weeks+' hafta ort. '+fmt(v.average)+' / hafta':'Tam hafta kaydı yok')+
        (v.items?' · '+selected.length+' kaynak'+(v.count&&!v.unknown?' · ≈ '+fmt(Math.ceil(v.left))+' kaldı':''):'')+'</div>'+
        '<strong class="wh-date">'+status+'</strong>'+
        (v.targetAt?'<div class="wh-detail">Güncel hedefin tamamını ayırırsan ≈ '+dateLabel(v.targetAt)+'</div>':'')+
        (selected.some(s=>s.expectedItems>s.items.length)?'<div class="wh-detail">Devam eden kamp: süre ve tarihler yalnız yayımlanan dersleri kapsar.</div>':'')+'</article>';
    });
    return {names,html:'<section class="box wh-panel"><div class="wh-head"><h3>Haftalık ders hedefleri</h3><button class="btn sm" id="wh-new">+ Ders</button></div>'+
      '<p class="hint">Plan, çalışma ve hedef seçili haftaya ait. Bitiş tahminleri bugün itibarıyla seçtiğin kaynakları kapsar.</p>'+
      (rows.join('')||'<p>Bir ders seçip haftalık hedefini belirle.</p>')+
      '<details><summary>Hesaplama yöntemi</summary><p>Plan takvim tarihine, çalışma bitiş tarihine yazılır. Yarım görevler ve tarihi eksik kayıtlar görev gününde gösterilir. Süre yoksa tamamlanan görevde plan süresi kullanılır.'+
      (stats.approximate?' Bu haftada yaklaşık kayıt toplamı '+fmt(stats.approximate)+'.':'')+'</p>'+
      '<p>Ortalama, ilk çalışmandan itibaren son dört tam haftayı kapsar. Aradaki boş haftalar da sayılır. Genel denemeler ayrı tutulur.</p>'+
      '<p>Bitiş, seçilen kaynaklardaki benzersiz video ve testlerin tahmini süresine dayanır. Bitenler ve işaretlediğin bölümler düşülür. Gerçek bitiş günü olan öğelerden haftalık ilerleme hesaplanır. En yeni tam haftadan eskiye ağırlıklar %35, %30, %20 ve %15. Boş haftalar sayılır. Tek haftadaki aşırı sıçramalar sınırlandırılır. İki haftadır ilerleme yoksa tarih yerine uyarı çıkar. Hedef senaryosu, tüm hedef süreni bu kaynaklara ayırdığını varsayar.</p></details></section>'};
  }
  function edit(start,g,options){
    const target=goal(g,start),{candidates,selected}=library(g,SRC,usedSrc());
    const field=(id,label,max,value)=>'<div class="f"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="number" min="0" max="'+max+'" step="1" inputmode="numeric" value="'+value+'"></div>';
    coachSheet('Ders hedefi','<div class="f"><label for="wh-g">Ders</label><select id="wh-g">'+options.map((x,i)=>'<option value="'+i+'"'+(x===g?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div>'+
      '<p class="hint">'+esc(dateLabel(start))+' haftasından itibaren geçerli. Değiştirene kadar her hafta tekrarlanır. Kaldırmak için sıfırla.</p>'+
      '<div class="wh-inputs">'+field('wh-h','Saat',168,Math.floor(target/60))+field('wh-m','Dakika',59,target%60)+'</div>'+
      '<p class="hint" id="wh-feedback" aria-live="polite"></p><h3>Bitiş tahminine dahil et</h3>'+
      (candidates.length?'<p class="hint">Bu seçim tüm haftalarda geçerlidir. Kitaplığını değiştirmez.</p>'+candidates.map((s,i)=>
        '<label class="coach-choice"><input type="checkbox" data-wh-src="'+i+'"'+(selected.includes(s)?' checked':'')+'><span>'+esc(s.name)+'</span></label>').join(''):
        '<p class="hint">Bu ders için kaynak bulunamadı. Yine de hedef belirleyebilirsin.</p>'),
      '<button class="btn primary" id="wh-save">Kaydet</button>');
    $('wh-g').onchange=e=>edit(start,options[+e.target.value],options);
    const h=$('wh-h'),m=$('wh-m');
    function preview(){
      const n=+h.value*60 + +m.value;
      const ok=h.checkValidity()&&m.checkValidity()&&(h.value!==''||m.value!=='')&&n<=10080;
      $('wh-save').disabled=!ok;
      const sum=Object.keys(S.weekTargets||{}).filter(x=>x!==g).reduce((a,x)=>a+goal(x,start),n);
      $('wh-feedback').textContent=ok?(n?'Günde ortalama '+fmt(n/7):'Hedef kaldırılacak')+' · Tüm dersler '+fmt(sum)+' / hafta'+
        (sum>S.target*420?' · Günlük hedeflerinin toplamını aşıyor.':''):'Geçerli saat ve dakika gir. Bir hafta en fazla 168 saat.';
      return ok?n:null;
    }
    h.oninput=m.oninput=preview;preview();
    $('wh-save').onclick=()=>{
      const n=preview();if(n===null)return;
      const ids=candidates.filter((s,i)=>$('panel').querySelector('[data-wh-src="'+i+'"]').checked).map(s=>s.id);
      S.weekTargets={...S.weekTargets,[g]:{...S.weekTargets?.[g],[start]:n}};
      if(candidates.length)S.trackSources={...S.trackSources,[g]:ids};
      saveSettings();closeSheet();render();toast('Ders hedefi kaydedildi');
    };
  }
  function wire(start,names) {
    const options=[...new Set([...GORD,...names,...SRC.filter(s=>!s.hidden).map(sourceGroup)])];
    $('wh-new').onclick=()=>edit(start,options.find(g=>!goal(g,start))||options[0],options);
    $('weekview').querySelectorAll('[data-wh]').forEach(b=>b.onclick=()=>edit(start,names[+b.dataset.wh],options));
  }
  return {draw,wire,summary,targets,targetsHtml,goal,pace,forecast,workedOn,work,library};
})();
