// Süre kullanıcı tarafından onaylanmadan takvime yazılmaz.
const Makrono = (() => {
  const key='makoc-odak-secimi';
  function read(hash){
    if(hash==='#oncelik')return {priorities:true};
    const m=/^#makrono=([1-9][0-9]{0,3})&ref=([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.exec(hash);
    return m && +m[1]<=1440 ? {minutes:+m[1],ref:m[2].toLowerCase()} : null;
  }
  function remember(t){
    try{localStorage.setItem(key,JSON.stringify({id:t.id,date:today}))}catch{}
  }
  function last(){
    try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.date===today)return saved.id}catch{}
    return null;
  }
  function show(data){
    if(data.priorities){openSchedule();return}
    const prior=Object.values(T).find(t=>t.makronoRef===data.ref);
    const linked=last();
    const tasks=prior?[prior]:Object.values(T).filter(t=>t.date===today || t.id===linked || t.finishedOn===today)
      .sort((a,b)=>Number(b.id===linked)-Number(a.id===linked)||Number(a.done)-Number(b.done));
    if(!tasks.length){
      coachSheet('Makrono · '+fmt(data.minutes),'<p>Bugün için bir görev oluştur veya eşitlemenin bitmesini bekle. Ardından süreyi yeniden kontrol et.</p>',
        '<button class="btn primary" id="mk-retry">Tekrar kontrol et</button>');
      $('mk-retry').onclick=()=>show(data);return;
    }
    const label=t=>[dkey(t),t.title,t.kaynak,t.date!==today?nice(t.date):'',t.done?'Tamamlandı':''].filter(Boolean).join(' · ');
    const snapshot=tasks.map(t=>JSON.stringify(t));
    coachSheet('Makrono süresini kontrol et',
      (prior?'<p class="hint">Bu süre daha önce aktarıldı. Aynı görevi güncelleyebilirsin.</p>':'')+
      '<div class="f"><label for="mk-task">Makoç görevi</label><select id="mk-task">'+
      (!prior&&!tasks.some(t=>t.id===linked)?'<option value="">Görev seç</option>':'')+
      tasks.map((t,i)=>'<option value="'+i+'">'+esc(label(t))+'</option>').join('')+'</select></div>'+
      '<div class="f"><label for="mk-total">Görevin toplam çalışma süresi (dk)</label><input id="mk-total" type="number" inputmode="numeric" min="1" max="1440" step="1" required value="'+data.minutes+'"></div>'+
      '<p class="hint" id="mk-preview" aria-live="polite"></p><p class="hint">Önceki süreyi de dahil et. Girilen değer eski toplamın yerini alır. Görev durumu ve Makrono kaydı değişmez.</p>',
      '<button class="btn" id="mk-cancel">Vazgeç</button><button class="btn primary" id="mk-apply">Süreyi kaydet</button>');
    const select=$('mk-task'),input=$('mk-total'),apply=$('mk-apply');
    function preview(){
      const t=tasks[select.value],m=input.valueAsNumber;
      apply.disabled=!t || !Number.isInteger(m) || m<1 || m>1440;
      $('mk-preview').textContent=!t?'Süreyi kaydetmek için bir görev seç.':apply.disabled?'1 ile 1440 arasında tam dakika gir.':
        'Mevcut süre '+fmt(spent(t))+' → '+fmt(m)+(t.done?' · Tamamlandı':' · Açık kalacak');
    }
    select.onchange=input.oninput=preview;preview();
    $('mk-cancel').onclick=closeSheet;
    apply.onclick=()=>{
      preview();if(apply.disabled)return;
      const t=tasks[select.value];
      if(snapshot[select.value]!==JSON.stringify(T[t.id]) || Object.values(T).some(x=>x.id!==t.id&&x.makronoRef===data.ref)){
        show(data);return toast('Görev değişti. Tekrar kontrol et.');
      }
      const before=clone(t),next={...t,makronoRef:data.ref,[t.done?'actual':'pact']:input.valueAsNumber};
      put(next);const version=next.u;
      closeSheet();render();toast('Süre kaydedildi · '+fmt(spent(next)),()=>{
        if(T[next.id]?.u===version){put(before);render()}
      });
    };
  }
  function receive(){
    const data=read(location.hash);
    if(!data)return;
    history.replaceState(history.state,'',location.pathname+location.search);
    show(data);
  }
  return {remember,read,show,receive};
})();
