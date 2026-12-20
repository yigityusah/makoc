// Yerel arayüz tercihleri. Kapatmak günlük, rutin ve kitap kayıtlarına dokunmaz.
const mkFeatures={home:'Bugün ekranı ve yeni menü',pool:'Konu Havuzu',plan:'Akıllı plan önerileri',mastery:'Konu hâkimiyeti',simulation:'YKS simülasyonu',practice:'Yanlış denemesi',advice:'Haftalık koç önerileri'};
const mkPreferences=(()=>{try{return JSON.parse(localStorage.getItem('mk-features-v1'))||{}}catch{return {}}})();
function mkEnabled(k){
  return !Visual.classic && mkPreferences.enabled!==false && mkPreferences[k]!==false;
}
function mkPrefsHtml(){
  const row=(k,v)=>'<label class="mq-choice"><input type="checkbox" data-mk-setting="'+k+'" '+(mkPreferences[k]!==false?'checked':'')+'> '+v+'</label>';
  return '<div id="mk-prefs">'+row('enabled','Yeni Makoç')+
    '<p class="hint">Kapatırsan önceki menü ve takvim geri gelir. Derslerin, havuzun ve onayladığın görevler korunur. Tercihler bu cihazda saklanır.</p>'+
    '<p class="hint" id="mk-classic-note">Bu özellikler için Görünüm bölümündeki klasik düzeni kapat.</p>'+
    Object.entries(mkFeatures).map(([k,v])=>row(k,v)).join('')+
    '<button class="btn sm" id="mk-restore">Önceki düzene dön</button></div>';
}
function mkWirePrefs(){
  const host=$('mk-prefs'),toggle=host.querySelector('[data-mk-setting="enabled"]');
  function refresh(){
    $('mk-classic-note').hidden=!Visual.classic;
    for(const el of host.querySelectorAll('input'))el.disabled=Visual.classic||(el!==toggle&&!toggle.checked);
    $('mk-restore').hidden=!toggle.checked||Visual.classic;
  }
  host.onchange=e=>{
    mkPreferences[e.target.dataset.mkSetting]=e.target.checked;
    try{localStorage.setItem('mk-features-v1',JSON.stringify(mkPreferences))}catch{toast('Tercih yalnızca bu oturumda geçerli')}
    refresh();render();
  };
  $('mk-restore').onclick=()=>{if(toggle.checked)toggle.click()};
  $('mk-classic').addEventListener('change',()=>queueMicrotask(refresh));
  refresh();
}
function mkLink(action,icon,label,desc=''){
  return '<button type="button" class="mk-link" data-mk="'+action+'">'+Visual.icon(icon)+'<span><b>'+esc(label)+'</b>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'+Visual.icon('right')+'</button>';
}
function mkNav(){
  const modern=mkEnabled('home'),tab=v=>document.querySelector('#tbin [data-v="'+v+'"]');
  if(!modern&&view==='mentor')view='cal';
  $('mentorview').hidden=view!=='mentor';
  const labels=modern?['Bugün','Program','Kaynaklar','Analiz']:['Takvim','Hafta','İlerleme','Deneme'];
  const icons=modern?['cal','plan','sb','week']:['cal','week','prog','den'];
  if($('tbin').dataset.mk!==String(modern)){
    $('tbin').dataset.mk=String(modern);
    ['cal','week','prog','den','mentor'].forEach((v,i)=>{
      tab(v).innerHTML=Visual.icon(icons[i]||'spark')+'<span>'+(labels[i]||'Koçum')+'</span>';
    });
  }
  tab('mentor').hidden=!modern||view==='makonu';
  tab('makonu').hidden=!Makonu.practiceEnabled()||(modern&&view!=='makonu');
  const root=$('mk-tools'),z=[];
  if(view==='week'){
    if(mkEnabled('pool'))z.push(mkLink('pool','sb','Konu Havuzu',mkPoolSummary()||'Ders ve rutin seç, haftana dağıt'));
    if(mkEnabled('plan'))z.push(mkLink('plan','plan','Program kur','Kendin düzenle veya öneri al'));
  }
  if(view==='den'){
    if(mkEnabled('mastery'))z.push(mkLink('mastery','pie','Konu hâkimiyeti'));
    if(mkEnabled('simulation'))z.push(mkLink('simulation','prog','YKS simülasyonu'));
  }
  if(!modern&&view==='week'&&mkEnabled('advice'))z.push(mkLink('advice','spark','Haftalık öneri'));
  if(!modern&&view==='den'&&mkEnabled('practice')&&Makonu.practiceEnabled())z.push(mkLink('practice','makonu','Yanlış denemesi'));
  root.hidden=!z.length;root.innerHTML=z.join('');
}
function mkHome(ts,done,goal,count){
  const root=$('mk-home'),active=mkEnabled('home')&&cur===today&&calMode==='apply';
  $('calview').classList.toggle('mk-today',active);root.hidden=!active;
  if(!active){root.innerHTML='';return}
  const t=ts.find(t=>!t.done),pct=goal?Math.max(0,Math.min(100,Math.round(done*100/goal))):0;
  const due=Makonu.count();
  root.innerHTML=`<div class="mk-hero">
    <button class="mk-meter" data-mk="goals" aria-label="Haftalık hedefleri aç">
      <span>Bugün · ${count}/${ts.length} görev</span><b>%${pct}</b>
      <strong>${fmt(done)} <small>/ ${fmt(goal)}</small></strong>
      <span class="mk-track"><i style="width:${pct}%"></i></span>
    </button>
    <div class="mk-next">
      <small>${t?'Sıradaki çalışma':ts.length?'Tüm görevlerin tamamlandı':'Bugünün planı'}</small>
      <h2>${t?esc(t.title||t.konu||t.ders||'Çalışma'):ts.length?'Bugünlük tamam':'İlk görevini seç'}</h2>
      ${t?'<p>'+esc([t.ders&&dkey(t),t.kaynak,remDk(t)>0?fmt(remDk(t)):''].filter(Boolean).join(' · '))+'</p>':''}
      <div class="mk-pair">
        ${t?'<button class="btn primary" id="mk-start">Çalışmaya başla</button>':'<button class="btn primary" data-mk="add">Görev ekle</button>'}
        <button class="btn" data-mk="manual">Elle planla</button>
      </div>
    </div>
  </div><div class="mk-line">
    <button data-mk="plan">${Visual.icon('plan')} Program kur</button>
    ${mkEnabled('pool')?'<button data-mk="pool">'+Visual.icon('sb')+' Konu Havuzu</button>':''}
    ${Makonu.practiceEnabled()?'<button data-mk="makonu">'+Visual.icon('makonu')+' Makonu'+(due?' · '+due:'')+'</button>':''}
  </div>`;
  if(t)$('mk-start').onclick=()=>{
    const task=T[t.id];if(!task||task.done||task.date!==today)return render();
    if(task.mq&&Makonu.practiceEnabled())return Makonu.open('/soru/'+encodeURIComponent(task.mq),task.mq,task.id);
    if(task.cat==='video'&&task.refs?.length)return openVid(task);
    openDone(task);
  };
}
function mkMentor(){
  const link=mkLink,enabled=mkEnabled;
  const section=(title,items)=>items.some(Boolean)?'<section><h3>'+title+'</h3><div class="mk-group">'+items.filter(Boolean).join('')+'</div></section>':'';
  $('mentorview').innerHTML=`<div class="mk-cap"><h2>Koçum</h2><button class="btn sm" data-mk="options">Özelleştir</button></div>
   ${enabled('advice')?'<div class="mk-advice"><b>'+Visual.icon('spark')+' Bu hafta</b><p>'+mkWeeklyAdvice()+'</p><button data-mk="goals" class="btn sm">Hedefleri düzenle</button></div>':''}
   <div class="mk-groups">${section('Programım',[
      link('manual','ser','Elle planla','Takvimde ekle, düzenle, taşı'),
      enabled('pool')&&link('pool','sb','Konu Havuzu','Derslerini haftaya yerleştir'),
      link('plan','plan','Program kur','Günleri ve süreleri belirle'),
      enabled('plan')&&link('ai','spark','Yapay zekâ ile planla','Verileri kopyala, yanıtı önizle ve seç'),
      DayBuild.canUndo()&&link('undo','repeat','Son programı geri al')
    ])}${section('İlerlemem',[
      enabled('mastery')&&link('mastery','pie','Konu hâkimiyeti','Eksiklerini bul ve tekrar ekle'),
      enabled('simulation')&&link('simulation','prog','YKS simülasyonu','Saatleri değiştir, bitiş tarihlerini karşılaştır'),
      link('reviews','bell','Tekrarlar'),link('progress','week','Ders ilerlemesi')
    ])}${section('Soru defterim',[
      Makonu.practiceEnabled()&&link('makonu','makonu','Makonu',Makonu.count()+' soru tekrar bekliyor'),
      enabled('practice')&&Makonu.practiceEnabled()&&link('practice','den','Yanlış denemesi','Kayıtlı sorularından deneme oluştur'),
      link('books','pdf','PDF kitaplığı')
    ])}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#mk-home [data-mk],#mk-tools [data-mk],#mentorview [data-mk]');
  if(!b)return;
  const actions={
    add:()=>openAdd(),
    manual:()=>{view='cal';if(calMode!=='plan')setCalMode('plan');else render();scrollTo({top:0})},
    pool:()=>mkPool(view==='week'?reportStart():monday(cur)),plan:()=>DayBuild.open(),ai:()=>DayBuild.openAI(),
    undo:()=>mkUndoPlan(),goals:()=>openWeekTargets(today),reviews:()=>openNotif(),
    makonu:()=>Makonu.open('/'),books:()=>Books.open(),practice:()=>mkPractice(),
    advice:()=>coachSheet('Bu hafta',mkWeeklyAdvice()),mastery:()=>mkMastery(),simulation:()=>mkSimulation(),
    progress:()=>{pvInit();PV.src=PV.g=null;PV.tab='konu';view='prog';pvSave();render();scrollTo({top:0})},
    options:()=>{openSettings();const el=$('sec-newcoach').closest('details');el.open=true;el.scrollIntoView({block:'nearest'})}
  };
  actions[b.dataset.mk]?.();
});
