// Yanlış denemesi. Fotoğraf ve yanıtlar cihazdan çıkmaz. Makonu'ya yazılmaz.
async function mkPractice(){
  if(!mkEnabled('practice')||!Makonu.practiceEnabled()){
    coachSheet('Yanlış denemesi','<p>Önce ayarlardan yeni görünümü ve Makonu bağlantısını etkinleştir.</p>');
    return;
  }
  coachSheet('Yanlış denemesi',`
    <style>
      #mp-main{overflow-wrap:anywhere;min-width:0;flex:none}
      #mp-main .f{margin-bottom:12px}
      #mp-main .mp-image{overflow:auto;max-height:53dvh;border-radius:12px;background:var(--paper)}
      #mp-main img{display:block;margin:auto;width:100%;height:auto}
      #mp-main .zoom img{width:190%;max-width:none}
      #mp-main .mp-choices{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
      #mp-main .mp-choices button{padding:9px 3px;min-height:43px}
      #mp-main .mp-score{font-size:1.2rem;margin:6px 0;font-weight:700}
      #mp-main .mp-source{white-space:pre-wrap}
      #mp-main .mp-index{display:flex;gap:6px;flex-wrap:wrap}
      #mp-main .mp-index button{min-width:38px;padding:7px}
      #mp-main .mp-index [aria-current=true]{outline:2px solid var(--ink)}
    </style>
    <div id="mp-main"><p role="status">Makonu soruları yükleniyor…</p></div>`,'<div id="mp-actions" class="coach-actions"></div>');
  const main=$('mp-main'),actions=$('mp-actions');
  const active=()=>main.isConnected&&!$('sheetwrap').hidden&&!$('sheetwrap').classList.contains('closing')&&Makonu.practiceEnabled();
  function page(body,buttons){
    main.innerHTML=body;
    actions.innerHTML='';
    for(const [title,fn,primary,disabled] of buttons){
      const b=document.createElement('button');
      b.className='btn'+(primary?' primary':'');b.textContent=title;b.onclick=fn;b.disabled=!!disabled;
      actions.appendChild(b);
    }
    main.parentNode.scrollTop=0;
  }
  const request=req=>new Promise((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  async function read(names,run){
    const db=await Makonu.practiceConnect();
    if(!db)return null;
    try{return await run(db.transaction(names,'readonly'))}finally{db.close()}
  }
  // Bu aşamada yalnızca görsel kimliklerini al. Tek bir fotoğrafı, soru açıldığında oku.
  let archive;
  try{
    archive=await read(['questions','subjects','images'],tx=>Promise.all([
      request(tx.objectStore('questions').getAll()),request(tx.objectStore('subjects').getAll()),
      request(tx.objectStore('images').getAllKeys())
    ]));
  }catch{
    if(active())page('<p>Bu cihazdaki soru defteri okunamadı. Makonu’yu açıp tekrar dene.</p>',
      [['Makonu’yu aç',()=>Makonu.open()],['Tekrar dene',mkPractice,true]]);
    return;
  }
  if(!active())return;
  const [records,subjects,imageIds]=archive||[[],[],[]];
  const names=new Map(subjects.filter(s=>!s.deleted).map(s=>[s.id,s.name]));
  const available=new Set(imageIds);
  const open=records.filter(q=>!q.deleted&&q.status==='open'&&typeof q.id==='string');
  const rows=open.filter(q=>q.imageId&&available.has(q.imageId)).map(q=>({
    id:q.id,image:q.imageId,physics:q.origin?.ref?.startsWith('aytfiz-or27#')||q.makocKey?.includes('"aytfiz-or27#'),
    subject:names.get(q.subjectId)||'',exam:q.exam||'',topic:q.topic||'',source:q.source||'',
    key:/^[A-E]$/.test(q.answer)?q.answer:'',due:+q.nextReviewAt||0,wrong:+q.wrongCount||0,level:+q.difficulty||0,
    zone:q.zone??Math.min(+q.wrongCount||0,2),note:q.solutionNote||''
  }));
  if(!rows.length){
    page('<p>'+(open.length?'Açık soruların görselleri bu cihazda yok. Makonu’da soruları açıp görselleri yükle.':'Deneme hazırlamak için Makonu’ya yanlış ya da boş bıraktığın soruları ekle.')+'</p>',
      [['Eşitleme ayarları',()=>Makonu.open('/ayarlar')],open.length?['Soruları aç',()=>Makonu.open('/sorular'),true]:['Soru ekle',()=>Makonu.open('/ekle'),true]]);
    return;
  }
  const options=k=>[...new Set(rows.map(q=>q[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'))
    .map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  const due=q=>q.due>0&&iso(new Date(q.due))<=today;
  page(`<p class="hint">Makonu’daki açık sorularından bir set oluştur. Sonuçlar bu oturumda kalır. Tekrar tarihlerin değişmez.</p>
    <div class="f"><label for="mp-exam">Sınav</label><select id="mp-exam"><option value="">Tümü</option>${options('exam')}</select></div>
    <div class="f"><label for="mp-subject">Ders</label><select id="mp-subject"><option value="">Karışık</option>${options('subject')}</select></div>
    <div class="f"><label for="mp-topic">Konu veya kaynak</label><input type="search" id="mp-topic" placeholder="İsteğe bağlı"></div>
    <div class="f"><label for="mp-mode">Seçim</label><select id="mp-mode"><option value="weak">Sık yanıldıklarım önce</option><option value="due">Tekrar günü gelenler</option><option value="random">Rastgele</option></select></div>
    <div class="f"><label for="mp-size">Soru hedefi</label><input type="number" min="1" step="1" id="mp-size" value="${Math.min(10,rows.length)}"></div>
    <label class="coach-choice"><input type="checkbox" id="mp-key"> Yalnız cevap anahtarı olanlar</label>
    <p id="mp-info" class="hint" aria-live="polite"></p>
    ${rows.length<open.length?'<p class="hint">'+(open.length-rows.length)+' soru, görseli bu cihazda olmadığı için atlandı.</p>':''}`,
    [['Makonu',()=>Makonu.open('/sorular')],['Başla',start,true]]);
  const startBtn=actions.lastElementChild;
  let pool=[],count=0;
  function filter(){
    const term=$('mp-topic').value.trim().toLocaleLowerCase('tr');
    pool=rows.filter(q=>(!$('mp-exam').value||q.exam===$('mp-exam').value)&&
      (!$('mp-subject').value||q.subject===$('mp-subject').value)&&
      (q.topic+' '+q.source).toLocaleLowerCase('tr').includes(term)&&
      (!$('mp-key').checked||q.key)&&($('mp-mode').value!=='due'||due(q)));
    count=$('mp-size').checkValidity()?Math.min(pool.length,Number($('mp-size').value)):0;
    startBtn.disabled=!count;startBtn.textContent=count?count+' soruyla başla':'Başla';
    $('mp-info').textContent=pool.length?pool.length+' uygun soru · '+pool.filter(q=>q.key).length+' anahtarlı. Anahtarsız sorular nete katılmaz.':'Bu seçime uygun soru yok. Filtreleri genişlet.';
  }
  main.oninput=filter;filter();
  function start(){
    filter();if(!count)return;
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
    if($('mp-mode').value==='weak')pool.sort((a,b)=>b.zone-a.zone||b.wrong-a.wrong||Number(due(b))-Number(due(a))||b.level-a.level);
    if($('mp-mode').value==='due')pool.sort((a,b)=>a.due-b.due);
    main.oninput=null;run(pool.slice(0,count));
  }
  function run(list){
    const answers=list.map(()=>''),missing=new Set();
    function show(i){
      const q=list[i];
      const choices=()=>main.querySelectorAll('[data-pick]').forEach(b=>{
        const selected=b.dataset.pick===answers[i];
        b.classList.toggle('primary',selected);b.setAttribute('aria-pressed',String(selected));
      });
      const label=[q.exam,q.subject,q.topic,q.source].filter(Boolean).join(' · ');
      page(`<b>Soru ${i+1} / ${list.length}</b>
        <p class="hint">${esc(label)}${q.key?'':' · Anahtarsız'}</p>
        <div class="mp-image"><img hidden alt="Soru ${i+1}"></div><p id="mp-status" class="hint" role="status">Görsel yükleniyor…</p>
        <div class="mp-choices">${[...'ABCDE'].map(a=>`<button class="btn" data-pick="${a}" disabled>${a}</button>`).join('')}</div>
        <div class="coach-actions"><button class="btn sm" data-pick="" disabled>Boş bırak</button><button class="btn sm" id="mp-zoom" disabled>Büyüt</button></div>
        <div class="mp-index">${list.map((_,j)=>`<button class="btn sm ${answers[j]?'primary':''}" aria-current="${i===j}" data-page="${j}">${j+1}</button>`).join('')}</div>`,
        [['Geri',()=>show(i-1),false,i===0],['Bitir',finish,i===list.length-1],...(i<list.length-1?[['İleri',()=>show(i+1),true]]:[])]);
      const img=main.querySelector('img'),status=$('mp-status'),zoom=$('mp-zoom');
      choices();
      main.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>show(+b.dataset.page));
      main.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
        answers[i]=b.dataset.pick;choices();
        main.querySelector('[aria-current=true]').classList.toggle('primary',!!answers[i]);
      });
      zoom.onclick=()=>{zoom.textContent=img.parentNode.classList.toggle('zoom')?'Küçült':'Büyüt'};
      const finishBtn=actions.children[1];finishBtn.disabled=true;
      function loaded(ok){
        if(!active()||!img.isConnected)return;
        finishBtn.disabled=false;
        if(!ok){missing.add(i);answers[i]='';choices();status.textContent='Görsel açılamadı. Bu soru nete katılmayacak.';return}
        missing.delete(i);status.hidden=true;img.hidden=false;zoom.disabled=false;
        main.querySelectorAll('[data-pick]').forEach(b=>b.disabled=false);
      }
      (async()=>{
        const data=await read(['images'],tx=>request(tx.objectStore('images').get(q.image)));
        if(!(data?.blob instanceof Blob))return loaded(false);
        const blob=q.physics?await PhysicsPrint.display(data.blob):data.blob;
        if(!active()||!img.isConnected)return;
        const url=URL.createObjectURL(blob);
        img.onload=()=>{URL.revokeObjectURL(url);loaded(true)};
        img.onerror=()=>{URL.revokeObjectURL(url);loaded(false)};
        img.src=url;
      })().catch(()=>loaded(false));
    }
    function finish(){
      const blank=answers.filter((a,i)=>!a&&!missing.has(i)).length;
      if(blank&&!confirm(blank+' soru boş. Denemeyi bitirip cevapları görmek istiyor musun?'))return;
      const scored=list.filter((q,i)=>q.key&&!missing.has(i));
      const wrong=list.filter((q,i)=>q.key&&answers[i]&&answers[i]!==q.key&&!missing.has(i));
      const correct=list.filter((q,i)=>q.key&&answers[i]===q.key&&!missing.has(i)).length;
      const retry=list.filter((q,i)=>q.key&&answers[i]!==q.key&&!missing.has(i));
      const buttons=[['Yeni deneme',mkPractice]];
      if(retry.length)buttons.push(['Tekrar çöz',()=>run(retry)],['Programa ekle',()=>Makonu.practicePlanner(retry.map(q=>q.id)),true]);
      page(`<div class="mp-score">${scored.length?(correct-wrong.length/4).toLocaleString('tr')+' net · '+scored.length+' soru':'Puanlanabilen soru yok'}</div>
        <div class="coach-stats"><span>Doğru<b>${correct}</b></span><span>Yanlış<b>${wrong.length}</b></span><span>Boş<b>${retry.length-wrong.length}</b></span></div>
        <p class="hint">4 yanlış 1 doğruyu götürür. ${list.length-scored.length} soru puanlama dışında. ${retry.length?'Tekrar ve planlama için '+retry.length+' yanlış veya boş soru seçildi.':''}</p>
        ${list.map((q,i)=>`<div class="coach-line">
          <b>${i+1}. ${esc(q.topic||q.subject||'Soru')} · ${missing.has(i)?'Görsel yok':!q.key?'Anahtarsız':!answers[i]?'Boş':answers[i]===q.key?'Doğru':'Yanlış'}</b>
          <small>Senin yanıtın ${answers[i]||'—'} · Anahtar ${q.key||'—'}</small>
          ${q.note?`<details><summary>Çözüm notu</summary><p class="mp-source">${esc(q.note)}</p></details>`:''}
          <button class="btn sm" data-open="${i}">Makonu’da incele</button></div>`).join('')}`,buttons);
      main.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>Makonu.open('/soru/'+encodeURIComponent(list[b.dataset.open].id)));
    }
    show(0);
  }
}
