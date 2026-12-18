/* D/Y/B girişinden Makonu'ya. Çekim boyunca alttaki form ve cevaplar korunur. */
const QuestionPhoto=(()=>{
  const camera='<svg class="vi" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h3L9 3h6l2 3.5h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
  const button=(i,mark)=>`<button type="button" class="btn sm qp-shot" data-shot="${i}" data-mark="${mark}" aria-label="${i+1}. soru · ${mark==='y'?'Yanlış':'Boş'} fotoğrafı çek">${camera}</button>`;
  function info(ref,number){
    const it=ITEM[ref],idx=number-1;
    if(!it||!Number.isInteger(number)||number<1||number>it.soru)return null;
    const meta=it.meta||{},q=meta.q?.length===it.soru?meta.q[idx]:null;
    const topic=q?.[1]||q?.[0]||(it.src.type==='sb'?it.konu:'');
    const key=caOf(ref)[idx],locked=/^[A-E]$/.test(key);
    const answer=locked?key:S.photoCA?.[ref]?.[number];
    return {topic,answer:/^[A-E]$/.test(answer)?answer:'',locked};
  }
  function mount(host,get){
    const line=document.createElement('div');
    line.className='qp-launch';
    line.innerHTML=`<button type="button" class="btn sm">${camera} Yanlış / boş fotoğrafı</button><span>Makonu</span>`;
    host.appendChild(line);
    const capture=(i,mark,trigger)=>open({...get(),i,mark,trigger});
    line.firstChild.onclick=()=>capture(null,null,line.firstChild);
    if(host.id==='dybox')return; // Toplu girişte satır kamerası yok, kutu test seçimlerinde tekrar kullanılır.
    host.addEventListener('click',e=>{
      const b=e.target.closest('[data-shot]');
      if(b)capture(+b.dataset.shot,b.dataset.mark,b);
    });
  }
  function task(host,t,refs,answers,marks,grade){
    mount(host,()=>({id:t.id,kind:t.cat==='sb'?'banka':'deneme',refs,answers,marks:marks?.(),grade:grade?.(),minutes:document.getElementById("dact")?.value,
      exam:t.exam,subject:t.ders,source:t.kaynak||t.title,test:t.title,max:t.soru}));
  }
  function general(host,W,g,isNew){
    mount(host,()=>({id:W.id,report:W,isNew,kind:'deneme',exam:W.exam,subject:g.split(' ').slice(1).join(' '),
      test:g,source:W.ad||W.exam+' deneme',
      total:['d','y','b'].every(k=>W.g[g]?.[k]!=null&&W.g[g][k]!=='')?['d','y','b'].reduce((s,k)=>s+Number(W.g[g][k]),0):0,topics:DenTopics.all(g),counts:W.g[g]?.k}));
  }
  let cropLib;
  function loadCrop(){
    if(!cropLib){
      const css=document.createElement('link');css.rel='stylesheet';css.href='../makonu/vendor/cropper.min.css';
      document.head.append(css);
      cropLib=loadScript('../makonu/vendor/cropper.min.js').catch(()=>{cropLib=null});
    }
    return cropLib;
  }
  // Her sekme kendi yarım çekimini tutar. Fotoğraf yalnızca yerel IndexedDB'ye gider.
  const draftKey='mk-question-photo',fields=['test','num','mark','sub','ex','topic','key','mine'];
  const removeImage=id=>idbDo('readwrite',s=>s.delete(id)).catch(()=>{});
  async function resume(){
    // Uygulama içi kamera. Yüklenemezse giriş telefonun kamerasını açmaya devam eder.
    loadScript('../makonu/vendor/kamera.js').catch(()=>{});
    // Sekme kapatılırsa sessionStorage silinir. Sahipsiz kalan çekimleri de temizle.
    const cutoff=Date.now()-86400000;
    idbDo('readwrite',s=>s.delete(IDBKeyRange.bound('qp-', 'qp-'+cutoff+'-'))).catch(()=>{});
    let draft;
    try{draft=JSON.parse(sessionStorage.getItem(draftKey))}catch{}
    if(!draft||!/^qp-\d+-\w+$/.test(draft.token))return false;
    if(draft.time<cutoff){
      sessionStorage.removeItem(draftKey);removeImage(draft.token);return false;
    }
    const {ctx,values,token}=draft;
    const image=await idbDo('readonly',s=>s.get(token)).catch(()=>null);
    if(document.querySelector('#qp')||!$('sheetwrap').hidden)return false;
    if(ctx.report)openDenEdit(ctx.report,ctx.isNew);
    else if(ctx.grade&&T[ctx.id]){
      openDone({...T[ctx.id],karne:ctx.grade});
      if(ctx.minutes!=null)$('dact').value=ctx.minutes;
    }
    open(ctx,{values,token,image});
    return true;
  }
  async function prepare(f){
    // Cropper görselin kopyalarını oluşturur. Tam çözünürlükte birden çok kopya tutma.
    const img=new Image(),src=URL.createObjectURL(f);
    const canvas=document.createElement('canvas');
    try{
      img.src=src;await img.decode();
      const scale=2200/Math.max(img.naturalWidth,img.naturalHeight);
      if(scale>=1)return f;
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const c=canvas.getContext('2d');
      c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);
      c.drawImage(img,0,0,canvas.width,canvas.height);
      return await new Promise(resolve=>canvas.toBlob(b=>resolve(b||f),'image/jpeg',.94));
    }finally{
      canvas.width=canvas.height=0;img.removeAttribute('src');URL.revokeObjectURL(src);
    }
  }

  function open(ctx,restored){
    if(document.querySelector('#qp'))return;
    const refs=(ctx.refs||[]).filter(r=>ITEM[r]);
    const select=refs.length>1,known=ctx.i!=null;
    const opts=(list)=>list.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
    const dlg=document.createElement('dialog');dlg.id='qp';dlg.setAttribute('aria-labelledby','qp-title');
    dlg.innerHTML=`<div class="ph"><h2 id="qp-title" tabindex="-1" autofocus>Makonu’ya ekle</h2><button type="button" class="x" id="qp-x" aria-label="Kapat">×</button></div>
      <div class="qp-body">
        <strong>${esc(ctx.source)}</strong>
        ${select?`<div class="f"><label for="qp-test">Test</label><select id="qp-test">${refs.map((r,i)=>`<option value="${i}">${esc(ITEM[r].konu+' · '+ITEM[r].ad)}</option>`).join('')}</select></div>`:'<small id="qp-test-label"></small>'}
        <div class="qp-pair"><div class="f"><label for="qp-num">Soru no</label><input type="number" min="1" inputmode="numeric" id="qp-num" value="${known?ctx.i+1:''}" ${known?'readonly':''} required></div>
        <div class="f"><label for="qp-mark">Sonuç</label><select id="qp-mark" ${known?'disabled':''}><option value="y">Yanlış</option><option value="b">Boş</option></select></div></div>
        <div class="qp-pair"><div class="f"><label for="qp-sub">Ders</label><input id="qp-sub" list="qp-subs" maxlength="64" value="${esc(ctx.subject||'')}"><datalist id="qp-subs">${opts(['Matematik','Geometri','Türkçe','Fizik','Kimya','Biyoloji','Tarih','Coğrafya','Felsefe','İngilizce'])}</datalist></div>
        <div class="f"><label for="qp-ex">Sınav</label><select id="qp-ex">${opts(['TYT','AYT','TYT-AYT'])}</select></div></div>
        <div class="f"><label for="qp-topic">Konu</label><input id="qp-topic" list="qp-topics" placeholder="Konu seç veya yaz" maxlength="180"><datalist id="qp-topics"></datalist></div>
        <div class="qp-pair"><div class="f"><label for="qp-key">Doğru cevap</label><select id="qp-key"><option value="">Bilinmiyor</option>${opts([...CVL])}</select></div>
        <div class="f"><label for="qp-mine">İşaretlediğim</label><select id="qp-mine"><option value="">—</option>${opts([...CVL])}</select></div></div>
        <small id="qp-hint"></small>
        <input type="file" id="qp-cam" accept="image/*" capture="environment" hidden>
        <input type="file" id="qp-file" accept="image/*" hidden>
        <div class="qp-pair"><button class="btn" id="qp-take">${camera} Fotoğraf çek</button><button class="btn" id="qp-pick">Galeriden seç</button></div>
        <div id="qp-preview" hidden></div>
        <div class="coach-actions" id="qp-edit" hidden><button class="btn sm" id="qp-rotate">Döndür</button><button class="btn sm" id="qp-reset">Kırpmayı sıfırla</button></div>
        <div id="qp-error" role="alert"></div>
      </div><div class="qp-footer"><div id="qp-discard" hidden><b>Fotoğraf henüz kaydedilmedi.</b><div class="qp-pair"><button type="button" class="btn" id="qp-keep">Devam et</button><button type="button" class="btn warn" id="qp-drop">Vazgeç ve sil</button></div></div><button class="btn primary" id="qp-save" disabled>Makonu’ya kaydet</button></div>`;
    document.body.appendChild(dlg);
    const el=id=>dlg.querySelector('#qp-'+id);
    const ref=()=>refs[select?+el('test').value:0],number=()=>el('num').valueAsNumber;
    let file=null,crop=null,url='',busy=false,autoTopic='';
    const err=m=>{el('error').textContent=m;el('error').scrollIntoView({block:'nearest'})};
    const sync=(changed=true)=>{
      const r=ref(),it=ITEM[r],n=number(),m=info(r,n);
      el('num').max=it?.soru||ctx.max||999;
      if(!select)el('test-label').textContent=[it?.ad||ctx.test,it?.sayfa?'s. '+it.sayfa:''].filter(Boolean).join(' · ');
      const mine=ctx.answers?.(r)?.m?.[n-1]||'';
      if(changed){
        const result=ctx.mark||ctx.marks?.[n-1]||(ctx.answers?.(r)?.chk?(mine?'y':'b'):null);
        if(result==='y'||result==='b')el('mark').value=result;
        el('mine').value=mine;
        el('key').value=m?.answer||'';
      }
      const blank=el('mark').value==='b';
      el('mine').disabled=blank;
      if(blank)el('mine').value='';
      const topics=ctx.topics||DenTopics.all(el('ex').value+' '+el('sub').value);
      const focus=Object.entries(ctx.counts||{}).filter(([,v])=>v[blank?1:0]>0).map(([k])=>k);
      el('topics').innerHTML=opts([...new Set([...focus,...topics.map(x=>Array.isArray(x)?x[0]:x)])]);
      if(changed||el('topic').value===autoTopic){
        autoTopic=m?.topic||(it?.src.type==='sb'?it.konu:'')||(focus.length===1?focus[0]:'');
        el('topic').value=autoTopic;
      }
      el('key').disabled=!!m?.locked;
      el('hint').textContent=m?.locked?'Doğru cevap anahtardan alındı.':m?.answer?'Önceki kaydındaki şık. Gerekirse değiştirebilirsin.':r&&!n?'Soru numarasını yazınca anahtar kontrol edilir.':'Anahtar bulunamadı. Doğru şıkkı biliyorsan seçebilirsin.';
    };
    el('ex').value=ctx.exam||'TYT-AYT';sync();
    el('num').oninput=()=>sync();
    if(select)el('test').onchange=()=>{el('num').value='';sync()};
    el('mark').onchange=el('sub').onchange=el('ex').onchange=()=>sync(false);
    function clear(){
      crop?.destroy();crop=null;
      if(url)URL.revokeObjectURL(url);url='';
      el('preview').replaceChildren();el('preview').hidden=el('edit').hidden=true;
    }
    const token=restored?.token||'qp-'+Date.now()+'-'+uid();
    let processing=false,ended=false,writing=Promise.resolve();
    function remember(){
      if(ended)return;
      const {trigger,answers,...context}=ctx;
      const values=Object.fromEntries(fields.filter(id=>el(id)).map(id=>[id,el(id).value]));
      try{sessionStorage.setItem(draftKey,JSON.stringify({ctx:context,values,token,time:Date.now()}))}catch{}
    }
    function finish(){
      ended=true;
      try{sessionStorage.removeItem(draftKey)}catch{}
      writing.then(()=>removeImage(token));
      dlg.close();
    }
    function dismiss(){
      if(busy)return;
      if(file||processing){
        el('discard').hidden=false;
        el('keep').focus();
      }else finish();
    }
    function choose(id){
      if(busy||processing)return;
      el('discard').hidden=true;
      remember();
      el(id).click();
    }
    dlg.oninput=remember;
    dlg.onkeydown=e=>e.stopPropagation();
    // Kamera dönüşü bir geri/iptal olayı üretebilir. Yalnızca açık bir kullanıcı
    // işlemiyle çık; dosya seçicinin iptali fotoğraf penceresini kapatmasın.
    dlg.oncancel=e=>e.preventDefault();
    dlg.onclose=()=>{clear();file=null;dlg.remove()};
    el('x').onclick=dismiss;
    el('keep').onclick=()=>{el('discard').hidden=true;el('title').focus()};
    el('drop').onclick=()=>{if(!busy)finish()};
    el('rotate').onclick=()=>crop?.rotate(90);el('reset').onclick=()=>crop?.reset();
    el('take').onclick=()=>choose('cam');el('pick').onclick=()=>choose('file');
    el('file').onchange=el('cam').onchange=e=>{
      const f=e.target.files[0];e.target.value='';
      if(f)showImage(f);
    };
    async function showImage(f){
      processing=true;el('save').disabled=true;el('discard').hidden=true;
      el('error').textContent='';el('title').focus({preventScroll:true});
      el('save').textContent='Fotoğraf hazırlanıyor…';
      try{
        const prepared=await prepare(f);
        if(ended)return;
        const img=new Image();img.alt='Soru fotoğrafı';
        const next=URL.createObjectURL(prepared);
        img.src=next;
        try{await img.decode()}catch(e){URL.revokeObjectURL(next);throw e}
        if(ended){URL.revokeObjectURL(next);return}
        clear();file=prepared;url=next;
        remember();
        if(!restored||f!==restored.image){
          writing=writing.then(()=>idbDo('readwrite',s=>s.put(prepared,token))).catch(()=>{
            if(!ended)err('Geçici kopya oluşturulamadı. Sayfayı yenilemeden kaydet.');
          });
        }
        el('preview').hidden=false;el('preview').append(img);
        el('key').closest('.qp-pair').scrollIntoView({block:'start'});
        await Promise.race([loadCrop(),new Promise(resolve=>setTimeout(resolve,5000))]);
        if(!ended&&window.Cropper){
          crop=new Cropper(img,{viewMode:1,autoCropArea:1,background:false,movable:false,zoomOnWheel:false});
          el('edit').hidden=false;
        }else if(!ended)err('Kırpma aracı açılamadı. Fotoğrafı olduğu gibi kaydedebilirsin.');
      }catch{
        if(!ended)err('Fotoğraf hazırlanamadı. Tekrar çek veya galeriden seç.');
      }finally{
        processing=false;el('save').disabled=!file;el('save').textContent='Makonu’ya kaydet';
      }
    }

    el('save').onclick=async()=>{
      if(busy||processing||ended||!file||!el('num').reportValidity())return;
      const r=ref(),n=number(),it=ITEM[r],m=info(r,n),subject=el('sub').value.trim(),topic=el('topic').value.trim();
      if(!subject)return err('Ders adını gir.');
      const mark=el('mark').value,answer=m?.locked?m.answer:el('key').value,mine=mark==='b'?'':el('mine').value;
      if(answer&&mine===answer)return err('İşaretlediğin şık doğru cevapla aynı. Soru numarasını ve şıkkı kontrol et.');
      const data={key:JSON.stringify([ctx.kind,r||ctx.id,r?'':subject,n]),number:n,mark,subject,topic,answer,mine,
        exam:el('ex').value,kind:ctx.kind,source:it?.src.name||ctx.source,test:it?.ad||ctx.test||'',total:it?.soru||ctx.total||ctx.max||0,page:it?.sayfa||''};
      busy=true;el('save').disabled=true;el('save').textContent='Kaydediliyor…';dlg.querySelector('.qp-body').inert=true;
      try{
        const image=crop?.getCroppedCanvas({maxWidth:1800,maxHeight:1800,fillColor:'#fff',imageSmoothingQuality:'high'})||file;
        try{await Makonu.savePhoto(data,image)}
        finally{if(image.tagName==='CANVAS')image.width=image.height=0}
        if(r&&m&&!m.locked&&answer!==m.answer){
          S.photoCA={...S.photoCA,[r]:{...S.photoCA?.[r],[n]:answer}};
          saveSettings();
        }
        finish();toast(n+'. soru Makonu’ya eklendi');
        if(known&&ctx.trigger?.isConnected){ctx.trigger.classList.add('qp-sent');ctx.trigger.setAttribute('aria-label',n+'. soru Makonu’da kayıtlı')}
      }catch(error){err(error.message||'Fotoğraf kaydedilemedi. Tekrar dene.')}
      finally{busy=false;el('save').disabled=false;el('save').textContent='Makonu’ya kaydet';dlg.querySelector('.qp-body').inert=false}
    };
    dlg.showModal();
    if(restored){
      const v=restored.values;
      if(select)el('test').value=v.test;
      el('num').value=v.num;sync();
      for(const id of fields)if(el(id)&&v[id]!=null&&!el(id).disabled)el(id).value=v[id];
      sync(false);
      if(restored.image)showImage(restored.image);
      else err('Çekim yarıda kaldı. Fotoğrafı tekrar çek veya galeriden seç.');
    }else if(known)choose('cam');
    else el('num').focus();
  }
  return {task,general,info,button,resume};
})();
