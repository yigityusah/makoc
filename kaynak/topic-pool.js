// Havuz kayıtları ayarlarda; düzenlenen hafta onaya kadar yalnızca bellekte.
function mkPoolSummary(){
  const n=Object.keys(S.mkTopics||{}).length;
  return n?n+' kayıt · Haftaya yerleştir':'Konu, kaynak, rutin veya plan ekle';
}
function mkPool(start=monday(today)){
  const entries=()=>Object.values(S.mkTopics||{}),tasks=()=>Object.values(T);
  const sum=a=>a.reduce((v,r)=>v+r.min,0);
  const stamp=()=>JSON.stringify([today,T,S.mkTopics,S.rut,S.rskip,S.plans,S.pre,S.target,S.speed]);
  const sig=t=>JSON.stringify(t,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(i=>[i,v[i]])):v);
  const group=t=>dkey(t)||'Diğer';
  let week=monday(typeof start==='string'&&/^\d{4}-\d\d-\d\d$/.test(start)?start:today);
  if(week<monday(today))week=monday(today);
  let mode='',subject='TYT-AYT Geometri',rows=[],dates=[],filter='',notice='',base='',source='';
  if(week===monday(today)&&wdN(today)===6&&+(S.off??6)===6)week=addD(week,7);
  const picks=new Map(),open=new Set();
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
    for(const e of entries()){
      const r={...e,key:e.id,sub:'',lock:''};
      if(e.kind==='plan'){
        const p=S.plans?.[e.pid],ts=all.filter(t=>t.pp===e.pid&&!t.done).sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
        if(!p||!ts.length)list.push({...r,min:0,lock:p?'Plan tamamlandı':'Plan kapatıldı'});
        else for(const t of ts)list.push({...r,key:e.id+'_'+t.id,g:dkey(t)||e.g,t,title:t.title||t.konu||t.kaynak,min:remDk(t),sub:[e.title,t.kaynak,trDate(t.date)].filter(Boolean).join(' · '),lock:!parUntouched(t)||pinOf(t)||t.rid?'Başlanmış veya sabit':''});
        continue;
      }
      if(e.kind==='ref'){
        r.it=ITEM[e.ref];
        const s=st[e.ref];
        r.sub=r.it?.src.name||'';
        if(r.it)r.min=Math.max(1,Math.round(itemMinS(r.it)));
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
    if(mode==='routine'||mode==='plan'){
      const routine=mode==='routine',opts=routine?RUT():PLANS();
      body=(routine?g+'<small>Dersi belirtilmemiş rutini seçtiğin ders altında saklayacağız. Tekrar günleri değişmez.</small>':'<small>Başlanmamış işleri haftaya taşıyabilirsin. Planda kopya oluşturulmaz.</small>')+
        (opts.map(a=>{
          const exists=entries().some(e=>(routine?e.rid:e.pid)===a.id);
          const ts=routine?[]:tasks().filter(t=>t.pp===a.id&&!t.done);
          return '<label class="mp-flex mp-row"><input type="checkbox" value="'+esc(a.id)+'" '+(exists?'disabled':'')+'><span class="mp-grow">'+esc(routine?a.title:planName(a))+'<small>'+esc(routine?daysLblA(a.days,a.alt)+' · '+fmt(+a.dk||0):ts.length+' görev · '+fmt(ts.reduce((m,t)=>m+remDk(t),0)))+(exists?' · Havuzda':'')+'</small></span></label>';
        }).join('')||'<small>'+ (routine?'Henüz kayıtlı rutin yok. Görev eklerken tekrar günlerini seçebilirsin.':'Etkin plan yok. Kaynaklar ekranından bir plan oluşturabilirsin.')+'</small>');
    }
    return '<div class="mp-box">'+body+'<div class="mp-flex">'+btn('cancel','Vazgeç')+btn('save','Havuza ekle','primary')+'</div></div>';
  }
  function save(){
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
      }else{
        const p=S.plans?.[id];if(!p||entries().some(e=>e.pid===id))continue;
        const t=tasks().find(t=>t.pp===id);
        add({kind:mode,pid:id,g:t?group(t):p.p.g||'Diğer',title:planName(p),min:0});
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
      else if(r.it){t=mkSrcTask(d,r.it.src.type,r.it.src,[r.it]);if(!t.title||!t.dk){t.title=t.title||r.it.ad;t.dk=t.dk||r.min;put(t)}}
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
      '<button class="mp-cut" data-drop="'+i+'" aria-label="Havuzdan çıkar">×</button></div>'+
      (p?'<div class="mp-flex">'+days.map(d=>'<button class="btn sm '+(p.includes(d)?'primary':'')+'" data-day="'+d+'" data-r="'+i+'" aria-pressed="'+p.includes(d)+'">'+DN[wdN(d)]+' '+parse(d).getDate()+(wdN(d)===+(S.off??6)?' · Telafi':'')+'</button>').join('')+'</div>':'')+'</div>';
  }
  function draw(){
    const y=scroll.scrollTop;
    const {a,v,problems}=review(),groups=uniq(rows.map(r=>r.g));
    const selected=sum(a.map(x=>x.r)),pending=[...picks.values()].filter(x=>!x.length).length;
    const strip='<div class="mp-load">'+dates.map((d,i)=>'<div class="'+(v[d]>S.target*60?'over':'')+'">'+DN[i]+'<b>'+Math.round(v[d]||0)+'</b></div>').join('')+'</div>';
    el.innerHTML=(notice?'<div class="mp-note" role="status">'+esc(notice)+'</div>':'')+
      '<div class="mp-flex">'+btn('custom','+ Konu')+btn('ref','Kaynak')+btn('routine','Rutin')+btn('plan','Plan')+'</div>'+
      (mode?addBox():'<div class="mp-flex">'+btn('prev','‹')+'<b class="mp-grow">'+trDate(week)+' – '+trDate(dates[6])+'</b>'+btn('next','›')+'</div>'+strip+
      '<small>Günlük toplam dakika · Hedef '+fmt(S.target*60)+'. Otomatik dağıtım telafi gününü boş bırakır.</small>'+
      (groups.length?'<label><select id="mp-filter" aria-label="Derse göre süz">'+opt('','Tüm dersler · '+fmt(sum(rows)),!filter)+groups.map(g=>opt(g,g,filter===g)).join('')+'</select></label>'+
      groups.filter(g=>!filter||g===filter).map(g=>{
        const items=rows.filter(r=>r.g===g);
        return '<details data-group="'+esc(g)+'" '+(open.has(g)||filter?'open':'')+'><summary>'+esc(g)+' · '+fmt(sum(items))+'<small>'+items.length+' konu / görev · '+fmt(sum(items.filter(r=>!r.lock)))+' seçilebilir</small></summary>'+items.map(row).join('')+'</details>';
      }).join(''):'<p class="mp-note">Önce ders ve konu ekle ya da mevcut planını seç. Takvime koymak istediğin konuları işaretle ve günlerini seç.</p>')+
      (previous().length?btn('undo','Son yerleştirmeyi geri al'):''));
    foot.innerHTML=mode?'':picks.size?'<div style="width:100%"><b>'+a.length+' görev · '+fmt(selected)+'</b><small style="display:block">'+esc(pending?pending+' konuya gün seç veya dağıt':problems[0]||'Günleri kontrol edip onayla')+'</small></div>'+btn('preview','Önizle')+btn('spread','Dağıt')+btn('commit','Onayla','primary'):'<small>Seçim yapınca haftayı önizleyebilirsin.</small>';
    if(foot.querySelector('[data-pool=commit]'))foot.querySelector('[data-pool=commit]').disabled=!!problems.length;
    el.querySelectorAll('details').forEach(x=>x.ontoggle=()=>{if(x.isConnected)x.open?open.add(x.dataset.group):open.delete(x.dataset.group)});
    if($('mp-find'))$('mp-find').oninput=e=>el.querySelectorAll('.mp-choice label').forEach(l=>l.hidden=!l.textContent.toLocaleLowerCase('tr').includes(e.target.value.toLocaleLowerCase('tr')));
    scroll.scrollTop=y;
  }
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
    if(day){
      const item=rows[r],p=picks.get(item.key);
      picks.set(item.key,p.includes(day)?p.filter(d=>d!==day):item.repeat?[...p,day]:[day]);
    }else if(drop!=null){
      const item=rows[drop];
      if(!confirm((item.kind==='plan'?'Bu planın tamamı':item.title)+' havuzdan çıkarılsın mı? Takvim ve rutinler korunur.'))return;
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
