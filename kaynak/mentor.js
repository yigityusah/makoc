// Yerel arayüz tercihleri. Kapatmak günlük, rutin ve kitap kayıtlarına dokunmaz.
const mkFeatures={home:'Sade menü ve düzenleme kısayolları',pool:'Konu Havuzu',plan:'Akıllı plan önerileri',mastery:'Konu hâkimiyeti',simulation:'YKS simülasyonu',practice:'Yanlış denemesi',advice:'Haftalık koç önerileri'};
const mkPreferences=(()=>{try{return JSON.parse(localStorage.getItem('mk-features-v1'))||{}}catch{return {}}})();
function mkEnabled(k){
  return !Visual.classic && mkPreferences.enabled!==false && mkPreferences[k]!==false;
}
function mkPrefsHtml(){
  const row=(k,v)=>'<label class="mq-choice"><input type="checkbox" data-mk-setting="'+k+'" '+(mkPreferences[k]!==false?'checked':'')+'> '+v+'</label>';
  return '<div id="mk-prefs">'+row('enabled','Koç özellikleri')+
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
function mkButton(action,icon,label,cls=''){
  return '<button type="button" data-mk="'+action+'" class="btn sm '+cls+'">'+Visual.icon(icon)+esc(label)+'</button>';
}
function mkNav(){
  const modern=mkEnabled('home'),tab=v=>document.querySelector('#tbin [data-v="'+v+'"]');
  if(!modern&&view==='mentor')view='cal';
  document.body.classList.toggle('mk-simple',modern);
  $('mentorview').hidden=view!=='mentor';
  $('mk-find').hidden=!modern||view==='makonu';
  const labels=modern?['Bugün','Plan','Kaynaklar','Deneme']:['Takvim','Hafta','İlerleme','Deneme'];
  const icons=modern?['cal','plan','sb','den']:['cal','week','prog','den'];
  if($('tbin').dataset.mk!==String(modern)){
    $('tbin').dataset.mk=String(modern);
    ['cal','week','prog','den','mentor'].forEach((v,i)=>{
      tab(v).innerHTML=Visual.icon(icons[i]||'spark')+'<span>'+(labels[i]||'Koçum')+'</span>';
    });
  }
  tab('mentor').hidden=!modern||view==='makonu';
  tab('makonu').hidden=!Makonu.practiceEnabled()||(modern&&view!=='makonu');
  const root=$('mk-tools'),z=[];
  if(modern&&view==='week'){
    const past=reportStart()<monday(today);
    if(past)z.push(mkButton('manual','cal','Takvimi düzenle'));
    else{
      if(mkEnabled('plan'))z.push(mkButton('plan','plan','Program kur','primary'));
      if(mkEnabled('pool'))z.push(mkButton('pool','sb','Konu Havuzu'));
      if(!z.length)z.push(mkButton('manual','ser','Takvimi düzenle'));
    }
    z.push('<button type="button" class="btn sm" data-mk="tools" aria-label="Diğer plan araçları" title="Diğer plan araçları">'+Visual.icon('more')+'</button>');
  }else if(!modern&&view==='week'){
    if(mkEnabled('pool'))z.push(mkLink('pool','sb','Konu Havuzu',mkPoolSummary()));
    if(mkEnabled('plan'))z.push(mkLink('plan','plan','Program kur','Kendin düzenle veya öneri al'));
    if(mkEnabled('advice'))z.push(mkLink('advice','spark','Haftalık öneri'));
  }else if(!modern&&view==='den'){
    if(mkEnabled('mastery'))z.push(mkLink('mastery','pie','Konu hâkimiyeti'));
    if(mkEnabled('simulation'))z.push(mkLink('simulation','prog','YKS simülasyonu'));
    if(mkEnabled('practice')&&Makonu.practiceEnabled())z.push(mkLink('practice','makonu','Yanlış denemesi'));
  }
  root.hidden=!z.length;root.innerHTML=z.join('');
}
function mkHome(){
  const root=$('mk-home'),edit=calMode==='plan';
  root.hidden=!mkEnabled('home');
  root.innerHTML=root.hidden?'':edit?mkButton('tools','more','Araçlar')+mkButton('finish','done','Bitti','primary'):mkButton('manual','ser','Düzenle');
}
function mkMentor(){
  const exam=mkExamMode(),questions=Makonu.practiceEnabled(),n=Makonu.count();
  const section=(title,items)=>items.some(Boolean)?'<section><h3>'+title+'</h3><div class="mk-group">'+items.filter(Boolean).join('')+'</div></section>':'';
  $('mentorview').innerHTML='<div class="mk-cap"><h2>Koçum</h2><button class="btn sm" data-mk="examMode" aria-pressed="'+exam+'">'+(exam?'Sınav modundan çık':'Sınav moduna geç')+'</button></div>'+
   (exam?mkExamFocus():mkEnabled('advice')?'<div class="mk-advice"><b>'+Visual.icon('spark')+' Haftalık öneri</b><p>'+mkWeeklyAdvice()+'</p><button data-mk="goals" class="btn sm">Hedefleri düzenle</button></div>':'')+
   '<div class="mk-groups">'+section('Soru ve tekrar',[
      exam&&mkLink('examLog','den','Deneme sonuçları'),
      questions&&mkLink('makonu','makonu','Makonu',n?n+' soru tekrar bekliyor':'Soru defterini aç'),
      questions&&mkEnabled('practice')&&mkLink('practice','den','Yanlış denemesi','Kayıtlı sorularını yeniden çöz'),
      mkLink('reviews','bell','Tekrarlar')
   ])+section('Gelişimim',[
      mkEnabled('mastery')&&mkLink('mastery','pie','Konu hâkimiyeti','Eksik konuları gör ve tekrar ekle'),
      mkLink('efficiency','week','Kaynak verimliliği','Son dört haftadaki süre ve yanlışlar'),
      mkEnabled('simulation')&&mkLink('simulation','prog','YKS simülasyonu','Tahmini bitiş tarihlerini karşılaştır')
   ])+'</div>';
}
// Plan sekmesinde gösterilen haftayı, takvimde ise seçili günü esas al.
function mkWeek(){
  return view==='week'?reportStart():monday(view==='cal'?cur:today);
}
function mkPlanTools(){
  const cal=view==='cal',week=mkWeek(),now=monday(today),plan=mkEnabled('plan'),pool=mkEnabled('pool');
  const items=[
    !cal&&week>=now&&(plan||pool)&&mkLink('manual','ser','Takvimi düzenle','Görev ekle, taşı veya değiştir'),
    cal&&plan&&cur>=today&&mkLink('plan','plan','Program kur'),
    cal&&pool&&week>=now&&mkLink('pool','sb','Konu Havuzu'),
    week>=now&&plan&&mkLink('ai','spark','Yapay zekâ ile planla'),
    week===now&&plan&&(!cal||cur!==today||!viewTasks(today).some(t=>!t.done))&&mkLink('rescue','clock','Günü kurtar','Bugünün kalan süresine göre planla'),
    week===now&&mkLink('priority','flag','Bugünü önceliklendir'),
    mkLink('routines','repeat','Rutin görevler'),
    pool&&week<=now&&mkLink('closeWeek','week','Haftayı kapat','Kalanları bir sonraki haftaya aktar'),
    DayBuild.canUndo()&&mkLink('undo','repeat','Son programı geri al'),
    cal&&mkLink('shift','right','Günleri kaydır','Bitmemiş görevleri bir gün ileri taşı')
  ];
  coachSheet('Plan araçları','<div class="mk-group">'+items.filter(Boolean).join('')+'</div>'+
    (cal?'<p class="hint">Görevi kopyalamak için basılı tutup sürükle. Taşımak için iki kez dokunup sürükle.</p>':''));
}
function mkSettingsSection(id){
  openSettings();
  const el=$('sec-'+id)?.closest('details');
  if(el){el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))}
}
function mkWeekPanel(key){
  const start=mkWeek();
  view='week';navigateReport(start);
  $('week-sections')?.querySelector('[data-panel-key="'+key+'"]')?.click();
  scrollTo({top:0});
}
function mkEditDay(add){
  const week=mkWeek();
  if(view!=='cal'&&!(view==='week'&&monday(cur)===week))cur=week===monday(today)?today:week;
  weekStart=week;monthCur=cur.slice(0,7);
  const jump=view!=='cal';
  view='cal';
  if(calMode!=='plan')setCalMode('plan');else render();
  if(jump)scrollTo({top:0});
  if(add)openAdd();
}
function mkSourceTab(tab){
  pvInit();PV.src=PV.g=null;PV.tab=tab;view='prog';pvSave();render();scrollTo({top:0});
}
function mkBuild(ai){
  if(view==='week'&&mkEnabled('home'))return DayBuild.open(ai?'ai':'week',mkWeek());
  if(view==='cal'&&cur>=today)return DayBuild.open(ai?'ai-day':'day',cur);
  if(ai)DayBuild.openAI();else DayBuild.open();
}
function mkRun(action){
  const actions={
    add:()=>mkEditDay(true),manual:()=>mkEditDay(false),finish:()=>setCalMode('apply'),
    tools:mkPlanTools,shift:()=>shiftDays(cur),priority:()=>openSchedule(),
    examMode:mkExamSwitch,examLog:()=>{view='den';render();scrollTo({top:0})},
    examAdd:()=>{view='den';render();$('denview').querySelector('#dkind [data-v=g]').click();$('dman').click()},
    closeWeek:()=>mkCloseWeek(mkWeek()),efficiency:mkEfficiency,
    pool:()=>mkPool(mkWeek()),
    plan:()=>mkBuild(false),ai:()=>mkBuild(true),
    rescue:()=>mkRescue(),undo:()=>mkUndoPlan(),goals:()=>mkWeekPanel('goals'),
    report:()=>mkWeekPanel('report'),reviews:()=>openNotif(),
    makonu:()=>Makonu.open('/'),books:()=>Books.open(),practice:()=>mkPractice(),
    advice:()=>coachSheet('Bu hafta',mkWeeklyAdvice()),mastery:()=>mkMastery(),simulation:()=>mkSimulation(),
    library:()=>Library.open(false),
    progress:()=>mkSourceTab('konu'),catalog:()=>mkSourceTab('kay'),
    options:()=>mkSettingsSection('newcoach'),theme:()=>mkSettingsSection('gor'),
    timing:()=>mkSettingsSection('plan'),backup:()=>mkSettingsSection('hes'),
    focus:()=>mkSettingsSection('mak'),routines:()=>mkSettingsSection('rut'),intervals:()=>mkSettingsSection('tek')
  };
  if(!Object.hasOwn(actions,action))return;
  if(!$('sheetwrap').hidden)closeSheet();
  actions[action]();
}
function mkFind(){
  const questions=Makonu.practiceEnabled(),week=mkWeek(),now=monday(today);
  const items=[
    ['add','plus','Görev ekle','yeni iş'],
    ['manual','ser','Takvimi düzenle','taşı kopyala günleri kaydır'],
    mkEnabled('plan')&&week>=now&&['plan','plan','Program kur','plan oluştur'],
    mkEnabled('pool')&&week>=now&&['pool','sb','Konu Havuzu','haftalık plan'],
    ['examAdd','den','Deneme sonucu gir','elle karne net'],
    ['goals','flag','Haftalık ders hedefleri','ders saati hedefleri düzenle'],
    questions&&['makonu','makonu','Makonu','soru defteri yanlışlar'],
    ['tools','plan','Plan araçları','önceliklendir'],
    mkEnabled('plan')&&week>=now&&['ai','spark','Yapay zekâ ile planla','chatgpt claude program'],
    mkEnabled('plan')&&['rescue','clock','Günü kurtar','bugün kalan süre'],
    mkEnabled('pool')&&week<=now&&['closeWeek','week','Haftayı kapat','kalanlar'],
    ['report','week','Haftalık rapor','dersler analiz'],
    ['library','sb','Kitaplığım','kaynaklar kitap seç'],
    ['catalog','sb','Kaynak kataloğu','katalog kitaplar videolar'],
    ['books','pdf','PDF kitaplığı','kitap yükle'],
    ['progress','prog','Ders ilerlemesi','konular'],
    ['reviews','bell','Tekrarlar','bildirim'],
    ['examLog','den','Deneme sonuçları','analiz karne yükle'],
    questions&&mkEnabled('practice')&&['practice','den','Yanlış denemesi','soru'],
    mkEnabled('mastery')&&['mastery','pie','Konu hâkimiyeti','eksikler'],
    ['efficiency','week','Kaynak verimliliği','istatistik'],
    mkEnabled('simulation')&&['simulation','prog','YKS simülasyonu','bitiş tarihi'],
    ['routines','repeat','Rutin görevler','tekrarlı görev'],
    ['intervals','bell','Tekrar aralıkları','hatırlatıcı'],
    ['timing','clock','Plan ve süreler','ayarlar video hızı günlük hedef'],
    ['theme','gor','Görünüm','ayarlar tema karanlık aydınlık animasyon'],
    ['options','settings','Menü ve özellikler','ayarlar özelleştir eski düzen'],
    ['backup','hes','Hesap ve yedek','ayarlar google yedekle geri yükle'],
    ['focus','clock','Makrono','odak kronometre'],
    ...YksLab.shortcuts().map(([id,label,hint])=>['yks-'+id,'spark',label,hint])
  ].filter(Boolean);
  coachSheet('Menüde ara','<div class="mk-search">'+Visual.icon('search')+'<input id="mk-lookup" type="search" placeholder="Görev, geometri, yedek…" aria-label="Menüde ara" autocomplete="off"></div><div id="mk-results"></div>');
  const field=$('mk-lookup'),results=$('mk-results');
  function show(){
    const words=mkFold(field.value).split(' ');
    const matches=field.value.trim()?items.filter(([,,label,tags])=>{
      const text=mkFold(label+' '+tags);
      return words.every(w=>text.includes(w));
    }):items.slice(0,6);
    results.innerHTML=matches.length?'<div class="mk-group">'+matches.map(([id,icon,label])=>
      mkLink(id,icon,label)).join('')+'</div>':'<p class="hint" role="status">Sonuç bulunamadı. Başka bir kelime dene.</p>';
    results.parentElement.scrollTop=0;
  }
  field.oninput=show;
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('button')?.click()};
  show();field.focus({preventScroll:true});
}
$('mk-find').innerHTML=Visual.icon('search');
$('mk-find').onclick=mkFind;
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-mk]');
  if(!b)return;
  const key=b.dataset.mk;
  if(key.startsWith('yks-')){closeSheet();YksLab.openShortcut(key.slice(4));return}
  mkRun(key);
});
