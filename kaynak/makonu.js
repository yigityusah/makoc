/* Makonu aynı kökende çalışır. Resimler ve cevaplar yalnızca Makonu'da kalır. */
const Makonu=(()=>{
  const app='../makonu/',tab=document.querySelector('.tb[data-v="makonu"]');
  let enabled=true,questions=[],unavailable=false,frame,ready=false,pending,refreshId=0;
  try{enabled=localStorage.getItem('mk-makonu')!=='off'}catch{}
  let preferred=enabled;
  enabled=preferred&&!Visual.classic;
  tab.hidden=!enabled;
  function index(){
    const active=new Map(),past=new Map();
    for(const t of Object.values(T)){
      if(!t.mq)continue;
      if(t.done)past.set(t.mq,Math.max(t.mqDue||0,past.get(t.mq)||0));
      else active.set(t.mq,t);
    }
    return {active,past};
  }
  const due=q=>q.status==='open'&&q.due&&q.due<=today;
  const label=q=>[q.exam,q.subject,q.topic||'Soru'].filter(Boolean).join(' · ');
  const waiting=({active,past}=index())=>questions.filter(q=>due(q)&&!active.has(q.id)&&past.get(q.id)!==q.at);
  async function connect(){
    if(!window.indexedDB)throw Error('Veritabanı yok');
    if(indexedDB.databases&&!(await indexedDB.databases()).some(x=>x.name==='makonu'))return null;
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('makonu');
      req.onupgradeneeded=()=>req.transaction.abort();
      req.onerror=()=>req.error?.name==='AbortError'?resolve(null):reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
  }
  // Küçük önizlemeler için sadece ekrana gelen sorunun cihazdaki görselini aç.
  async function previewImage(img,id,physics){
    const db=await connect();
    if(!db)return;
    try{
      const blob=await new Promise((resolve,reject)=>{
        const req=db.transaction('images','readonly').objectStore('images').get(id);
        req.onsuccess=()=>resolve(req.result?.blob);req.onerror=()=>reject(req.error);
      });
      if(!img.isConnected||!(blob instanceof Blob))return;
      const url=URL.createObjectURL(physics?await PhysicsPrint.display(blob):blob);
      img.onload=()=>{URL.revokeObjectURL(url);img.hidden=false};
      img.onerror=()=>URL.revokeObjectURL(url);
      img.src=url;
    }finally{db.close()}
  }
  async function read(){
    const db=await connect();
    if(!db)return [];
    try{
      const tx=db.transaction(['questions','subjects'],'readonly');
      const [qs,ss]=await Promise.all(['questions','subjects'].map(name=>new Promise((resolve,reject)=>{
        const req=tx.objectStore(name).getAll();
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      })));
      const names=new Map(ss.filter(s=>!s.deleted).map(s=>[s.id,s.name]));
      return qs.filter(q=>!q.deleted&&typeof q.id==='string').map(q=>{
        const at=Number(q.nextReviewAt)||0;
        return {id:q.id,image:q.imageId,physics:q.makocKey?.includes('"aytfiz-or27#'),subject:names.get(q.subjectId)||'',exam:q.exam||'',topic:q.topic||'',source:q.source||'',
          status:q.status,at,due:at?iso(new Date(at)):'',created:q.createdAt||0};
      }).sort((a,b)=>Number(due(b))-Number(due(a))||(due(a)?a.at-b.at:b.created-a.created));
    }finally{db.close()}
  }
  async function refresh(){
    const id=++refreshId;
    if(!enabled)return;
    let rows;
    try{rows=await read()}catch{rows=null}
    if(id!==refreshId||!enabled)return;
    unavailable=!rows;questions=rows||[];
    revBadge();reviews();
  }
  function theme(){
    if(!frame?.contentDocument)return;
    const r=frame.contentDocument.documentElement,root=document.documentElement,styles=getComputedStyle(root);
    for(const [key,source] of Object.entries({bg:'paper',card:'sheet',raised:'sheet',text:'ink',muted:'muted',line:'line',primary:'viz','on-primary':'on',radius:'rc',rc:'r',success:'done'})){
      r.style.setProperty('--'+key,styles.getPropertyValue('--'+source));
    }
    r.dataset.theme=root.classList.contains('m-d')?'dark':'light';
    r.classList.toggle('no-motion',root.classList.contains('noanim'));
  }
  function route(path){
    $('mk-tools').querySelectorAll('[data-path]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.path===path||(b.dataset.path==='/sorular'&&path.startsWith('/soru/'))));
  }
  function run(){
    if(!ready||!pending)return;
    const {path,question,task}=pending;pending=null;
    const win=frame.contentWindow;
    if(question&&win.reviewFromMakoc)win.reviewFromMakoc(question,task);
    else win.go(path);
  }
  function attach(){
    const root=$('makonuview');
    root.innerHTML=`<div id="mk-tools" role="group" aria-label="Makonu menüsü">
      <button data-path="/" aria-label="Makonu ana sayfası">${Visual.icon('makonu')}</button>
      <button data-path="/sorular">Sorular</button>
      <button data-path="/tekrar">Tekrar</button>
      <button data-path="/ayarlar" aria-label="Makonu ayarları">${Visual.icon('settings')}</button>
      <button id="mk-plan">${Visual.icon('cal')} Planla</button>
      </div><div id="mk-loading" role="status">Makonu açılıyor…</div>`;
    $('mk-tools').querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>open(b.dataset.path));
    $('mk-plan').onclick=()=>planner();
    frame=document.createElement('iframe');frame.id='mk-frame';frame.title='Makonu soru defteri';
    frame.src=app+'#/';
    const failed=()=>{
      if(ready||!$('mk-loading'))return;
      $('mk-loading').innerHTML=`Makonu açılamadı. <button class="btn sm" id="mk-retry">Yeniden dene</button> <a href="${app}" target="_blank" rel="noopener">Makonu’yu aç</a>`;
      $('mk-retry').onclick=()=>{frame.src=app+'#/'};
    };
    frame.addEventListener('mk-data',refresh);
    frame.addEventListener('mk-finish',e=>{
      const task=T[e.detail?.task];
      if(view==='makonu'&&task&&!task.done&&task.mq===e.detail.id){jump(task.date);openDone(task)}
    });
    frame.addEventListener('mk-plan',e=>{if(view==='makonu'&&Array.isArray(e.detail))planner(e.detail)});
    frame.addEventListener('mk-route',e=>route(e.detail));
    frame.addEventListener('mk-ready',e=>{ready=true;$('mk-loading').hidden=true;theme();route(e.detail);refresh();run()});
    frame.onload=()=>{try{if(!frame.contentWindow?.go)failed()}catch{failed()}};
    root.appendChild(frame);setTimeout(failed,12000);
  }
  // Eski kayıtlarda da kaynak kimliğinden sınav ve test konumunu çöz.
  globalThis.makocSourceInfo=(ref,number)=>{
    const it=ITEM[ref];
    if(!it||!it.src||!it.soru||!(number>=1&&number<=it.soru))return null;
    const detail=it.meta?.q?.[number-1];
    return {ref,source:it.src.name,unit:it.src.type==='sb'?it.konu:'',
      test:it.ad,range:it.sayfa,total:it.soru,category:it.tur||'',
      topic:detail?.[1]||detail?.[0]||'',solutions:it.src.solutionsUrl||''};
  };
  globalThis.makocTestPages=(ref,n,p)=>Books.testPages(ref,n,p);
  async function savePhoto(data,image){
    if(!frame)attach();
    if(!ready)await new Promise((resolve,reject)=>{
      const finish=()=>{clearTimeout(timer);resolve()};
      const timer=setTimeout(()=>{
        frame.removeEventListener('mk-ready',finish);
        reject(Error('Makonu açılamadı. Bağlantını kontrol edip yeniden dene.'));
      },12000);
      frame.addEventListener('mk-ready',finish,{once:true});
    });
    const win=frame.contentWindow;
    if(!win?.saveMakocPhoto)throw Error('Makonu güncellenmeli. Sayfayı yeniledikten sonra tekrar dene.');
    const [,ref,subject]=JSON.parse(data.key);
    const origin=!subject&&globalThis.makocSourceInfo(ref,data.number);
    return win.saveMakocPhoto({...data,origin:origin||{test:data.test||'',total:data.total||0}},image);
  }
  function display(){
    const on=view==='makonu';
    $('makonuview').hidden=!on;
    document.body.classList.toggle('mk-active',on);
    $('fab').setAttribute('aria-label',on?'Soru ekle':'Görev ekle');
    if(!on)return;
    if(!frame)attach();
    if(ready)theme();
    run();
  }
  function open(path='/',question,task){
    if(!enabled){window.open(app+'#'+path,'_blank','noopener');return}
    if(!$('sheetwrap').hidden)closeSheet();
    pending={path,question,task};view='makonu';render();scrollTo({top:0});
  }
  function jump(date){
    if(!$('sheetwrap').hidden)closeSheet();
    cur=date;weekStart=monday(cur);monthCur=cur.slice(0,7);view='cal';render();scrollTo({top:0});
  }
  function reviews(){
    const root=$('mq-reviews');
    if(!root||$('sheetwrap').hidden||!enabled)return;
    const map=index(),list=waiting(map),planned=[...map.active.values()].sort((a,b)=>a.date.localeCompare(b.date));
    const title=unavailable?'Makonu arşivi açılamadı':list.length?list.length+' soru bekliyor':questions.length?'Bugün bekleyen soru yok':'Henüz bu cihazda soru yok';
    root.innerHTML=`<details class="box mq-due" ${list.length?'open':''}>
      <summary>Makonu · ${title}${planned.length?' · '+planned.length+' programda':''}</summary>
      <div class="coach-actions"><button class="btn sm" id="mq-all">Soruları aç</button>
        <button class="btn sm primary" id="mq-plan">Programa ekle</button></div>
      ${list.slice(0,5).map((q,i)=>`<div class="mq-line"><button data-question="${i}">${esc(label(q))}<small>${esc([q.source,dmy(q.due)].filter(Boolean).join(' · '))}</small></button><button class="btn sm" data-one="${i}">Planla</button></div>`).join('')}
      ${list.length>5?'Tümünü görmek için Programa ekle’ye dokun.':''}
      ${planned.length?`<details><summary>Programdaki sorular · ${planned.length}</summary>${planned.map((t,i)=>`<div class="mq-line"><button data-task="${i}">${esc(t.title)}<small>${esc(t.ders)} · ${esc(dmy(t.date))} · ${fmt(t.dk)}</small></button></div>`).join('')}</details>`:''}
    </details>`;
    $('mq-all').onclick=()=>open(list.length?'/tekrar':'/sorular');
    $('mq-plan').onclick=()=>planner(null,!!list.length);
    root.querySelectorAll('[data-question]').forEach(b=>b.onclick=()=>open('/soru/'+encodeURIComponent(list[b.dataset.question].id)));
    root.querySelectorAll('[data-one]').forEach(b=>b.onclick=()=>planner([list[b.dataset.one].id]));
    root.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>jump(planned[b.dataset.task].date));
  }
  async function planner(ids,dueOnly=false){
    const selected=new Set(ids||[]);
    openSheet(`<div class="ph"><h2>Makonu · Programa ekle</h2><button class="x" id="close" aria-label="Kapat">×</button></div><div class="pb" id="mq-choose">Sorular yükleniyor…</div><div class="pf" id="mq-foot"></div>`);
    $('close').onclick=closeSheet;
    const box=$('mq-choose');
    await refresh();
    if(box!==$('mq-choose')||$('sheetwrap').hidden||$('sheetwrap').classList.contains('closing'))return;
    if(!questions.length){
      box.innerHTML=`<p>${unavailable?'Bu tarayıcıda arşiv okunamadı.':'Bu cihazda henüz soru yok.'} Makonu’dan soru ekleyebilir veya oradaki hesabını eşitleyebilirsin.</p><div class="coach-actions"><button class="btn primary" id="mq-new">Soru ekle</button><button class="btn" id="mq-account">Makonu ayarları</button></div>`;
      $('mq-new').onclick=()=>open('/ekle');$('mq-account').onclick=()=>open('/ayarlar');return;
    }
    const map=index(),wait=new Set(waiting(map).map(q=>q.id));
    const rows=questions.slice().sort((a,b)=>Number(selected.has(b.id))-Number(selected.has(a.id)));
    const available=new Set(rows.filter(q=>!map.active.has(q.id)).map(q=>q.id));
    for(const id of selected)if(!available.has(id))selected.delete(id);
    box.innerHTML=`<p class="hint">Her soru takvime ayrı bir tekrar görevi olarak eklenir. Fotoğraflar Makonu’da kalır.</p>
      <div class="mq-fields"><div class="f"><label for="mq-start">Başlangıç</label><input type="date" id="mq-start" min="${today}" value="${cur>today?cur:today}"></div>
      <div class="f"><label for="mq-time">Dk / soru</label><input type="number" id="mq-time" value="10" min="1" max="1440"></div>
      <div class="f"><label for="mq-per">Soru / gün</label><input type="number" id="mq-per" value="5" min="1" max="100"></div></div>
      <div class="f"><input type="search" id="mq-search" placeholder="Ders, konu veya kaynak ara" aria-label="Sorularda ara"></div>
      <div class="coach-actions"><label><input id="mq-due" type="checkbox" ${dueOnly?'checked':''}> Bekleyenler (${wait.size})</label>
        <button class="btn sm" id="mq-check">Toplu seç</button><button class="btn sm" id="mq-clear">Temizle</button></div>
      <div id="mq-list"></div>`;
    $('mq-foot').innerHTML='<span class="hint" id="mq-summary" aria-live="polite"></span><button class="btn primary" id="mq-save">Programa ekle</button>';
    let filtered=[],limit=50;
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting||!target.isConnected)continue;
        observer.unobserve(target);
        const row=filtered[target.querySelector('input').dataset.i];
        if(row?.image)previewImage(target.querySelector('img'),row.image,row.physics).catch(()=>{});
      }
    });
    const preview=()=>{
      const date=$('mq-start').value,dk=+$('mq-time').value,per=+$('mq-per').value,n=selected.size;
      const valid=n>0&&n<=100&&[...box.querySelectorAll('.mq-fields input')].every(x=>x.value&&x.validity.valid);
      $('mq-save').disabled=!valid;
      $('mq-summary').textContent=valid?n+' soru · '+fmt(n*dk)+' · '+dmy(date)+(n>per?' – '+dmy(addD(date,Math.floor((n-1)/per))):''):
        (!n?'Soru seç':n>100?'Bir seferde en fazla 100 soru seç.':'Tarihi ve süreyi kontrol et.');
      return valid;
    };
    const draw=()=>{
      observer?.disconnect();
      const term=$('mq-search').value.trim().toLocaleLowerCase('tr');
      filtered=rows.filter(q=>(!$('mq-due').checked||wait.has(q.id))&&(label(q)+' '+q.source).toLocaleLowerCase('tr').includes(term));
      $('mq-list').innerHTML=filtered.slice(0,limit).map((q,i)=>{
        const active=map.active.get(q.id);
        const status=active?'Programda · '+dmy(active.date):q.status==='solved'?'Çözüldü':q.due?'Tekrar · '+dmy(q.due):'';
        return `<label class="mq-choice"><input type="checkbox" data-i="${i}" ${active?'disabled':selected.has(q.id)?'checked':''}><img alt="" hidden><span>${esc(label(q))}<small>${esc([q.source,status,q.created?'Eklenme '+dmy(iso(new Date(q.created))):''].filter(Boolean).join(' · '))}</small></span></label>`;
      }).join('')||'<p class="hint">Bu filtreye uyan soru yok.</p>';
      if(observer)$('mq-list').querySelectorAll('.mq-choice').forEach(x=>observer.observe(x));
      if(filtered.length>limit){
        $('mq-list').insertAdjacentHTML('beforeend','<button class="btn sm" id="mq-more">Daha fazla göster</button>');
        $('mq-more').onclick=()=>{limit+=50;draw()};
      }
      preview();
    };
    $('mq-list').onchange=e=>{
      const q=filtered[e.target.dataset.i];if(!q)return;
      if(e.target.checked)selected.add(q.id);else selected.delete(q.id);
      preview();
    };
    $('mq-check').onclick=()=>{for(const q of filtered){if(selected.size>=100)break;if(available.has(q.id))selected.add(q.id)}draw()};
    $('mq-clear').onclick=()=>{selected.clear();draw()};
    $('mq-search').oninput=$('mq-due').onchange=()=>{limit=50;draw()};
    box.querySelector('.mq-fields').oninput=preview;
    $('mq-save').onclick=async()=>{
      if(!preview())return;
      const start=$('mq-start').value,minutes=+$('mq-time').value,per=+$('mq-per').value,ids=[...selected];
      $('mq-save').disabled=true;
      box.inert=true;
      let fresh;
      try{fresh=await read()}catch{if(box===$('mq-choose')){box.inert=false;toast('Sorular okunamadı. Tekrar dene.');preview()}return}
      if(box!==$('mq-choose')||$('sheetwrap').hidden||$('sheetwrap').classList.contains('closing'))return;
      const byId=new Map(fresh.map(q=>[q.id,q])),current=index().active;
      const picks=ids.map(id=>byId.get(id)).filter(q=>q&&!current.has(q.id));
      if(picks.length!==ids.length){toast('Soru listesi değişti. Seçimini kontrol et.');return planner(ids)}
      const added=picks.map((q,i)=>{
        const date=addD(start,Math.floor(i/per)),id=uid();
        put({id,date,cat:'ser',title:q.topic||'Soru tekrarı',note:['Makonu',q.source].filter(Boolean).join(' · '),
          exam:q.exam,ders:q.subject,dk:minutes,done:false,refs:[],soru:1,order:nextOrder(date),mq:q.id,mqDue:q.at});
        return id;
      });
      jump(start);
      toast(added.length+' Makonu sorusu programa eklendi',()=>{for(const id of added)if(T[id])del(id);render()});
    };
    draw();
  }
  function wireTask(t){
    if(!t.mq)return;
    const path='/soru/'+encodeURIComponent(t.mq);
    const row=document.createElement('div');row.className='coach-actions';
    row.innerHTML='<button class="btn sm" id="mq-open">Soruyu aç</button><button class="btn sm primary" id="mq-study">Tekrara başla</button>';
    $('panel').querySelector('.pb').prepend(row);
    $('mq-open').onclick=()=>open(path);
    if(!enabled)$('mq-study').hidden=true;
    $('mq-study').onclick=()=>open(path,t.mq,t.id);
  }
  function settings(){
    const check=$('mq-enabled'),classic=$('mk-classic');
    function sync(){
      check.disabled=classic.checked=Visual.classic;
      check.checked=enabled=preferred&&!classic.checked;
      tab.hidden=!enabled||(mkEnabled('home')&&view!=='makonu');
    }
    sync();
    check.onchange=classic.onchange=event=>{
      if(event.target===check)preferred=check.checked;
      Visual.layout(classic.checked);sync();
      try{
        localStorage.setItem('mk-makonu',preferred?'on':'off');
        localStorage.setItem('mk-classic',classic.checked?'1':'0');
      }catch{}
      if(!enabled&&view==='makonu')view='cal';
      render();if(enabled)refresh();
    };
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  document.addEventListener('click',e=>{
    if(!enabled||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest('a[href*="/makonu/#/"]');if(!a)return;
    const u=new URL(a.href);
    if(u.origin===location.origin&&u.pathname==='/makonu/'){e.preventDefault();open(u.hash.slice(1))}
  });
  return {practiceEnabled:()=>enabled,practiceConnect:connect,practicePlanner:planner,display,refresh,savePhoto,open,wireTask,reviews,settings,count:()=>enabled&&questions.length?waiting().length:0};
})();
