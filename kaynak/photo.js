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
  function task(host,t,refs,answers,marks){
    mount(host,()=>({id:t.id,kind:t.cat==='sb'?'banka':'deneme',refs,answers,marks:marks?.(),
      exam:t.exam,subject:t.ders,source:t.kaynak||t.title,test:t.title,max:t.soru}));
  }
  function general(host,W,g){
    mount(host,()=>({id:W.id,kind:'deneme',exam:W.exam,subject:g.split(' ').slice(1).join(' '),
      source:W.ad||W.exam+' deneme',topics:(MUF[g]||[]).map(x=>x[0]),counts:W.g[g]?.k}));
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
  function open(ctx){
    if(document.querySelector('#qp'))return;
    const refs=(ctx.refs||[]).filter(r=>ITEM[r]);
    const select=refs.length>1,known=ctx.i!=null;
    const opts=(list)=>list.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
    const dlg=document.createElement('dialog');dlg.id='qp';dlg.setAttribute('aria-labelledby','qp-title');
    dlg.innerHTML=`<div class="ph"><h2 id="qp-title">Makonu’ya ekle</h2><button type="button" class="x" id="qp-x" aria-label="Kapat">×</button></div>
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
      </div><div class="qp-footer"><button class="btn primary" id="qp-save" disabled>Makonu’ya kaydet</button></div>`;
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
      const topics=ctx.topics||MUF[el('ex').value+' '+el('sub').value]||[];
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
    dlg.onkeydown=e=>e.stopPropagation();
    dlg.oncancel=e=>{if(busy)e.preventDefault()};
    dlg.onclose=()=>{clear();dlg.remove()};
    el('x').onclick=()=>{if(!busy)dlg.close()};
    el('rotate').onclick=()=>crop?.rotate(90);el('reset').onclick=()=>crop?.reset();
    el('take').onclick=()=>el('cam').click();el('pick').onclick=()=>el('file').click();
    el('file').onchange=el('cam').onchange=async e=>{
      const f=e.target.files[0];e.target.value='';if(!f)return;
      clear();file=f;el('save').disabled=true;el('error').textContent='';
      const img=new Image();img.alt='Soru fotoğrafı';img.src=url=URL.createObjectURL(f);
      try{await img.decode()}catch{if(file===f)err('Fotoğraf okunamadı. Farklı bir görsel seç.');return}
      if(!dlg.open||file!==f)return;
      el('preview').hidden=false;el('preview').append(img);
      el('preview').scrollIntoView({block:'nearest'});
      el('save').disabled=false;
      await loadCrop();
      if(dlg.open&&window.Cropper&&file===f&&!busy){
        crop=new Cropper(img,{viewMode:1,autoCropArea:1,background:false,movable:false,zoomOnWheel:false});
        el('edit').hidden=false;
      }
    };
    el('save').onclick=async()=>{
      if(busy||!file||!el('num').reportValidity())return;
      const r=ref(),n=number(),it=ITEM[r],m=info(r,n),subject=el('sub').value.trim(),topic=el('topic').value.trim();
      if(!subject)return err('Ders adını gir.');
      const mark=el('mark').value,answer=m?.locked?m.answer:el('key').value,mine=mark==='b'?'':el('mine').value;
      if(answer&&mine===answer)return err('İşaretlediğin şık doğru cevapla aynı. Soru numarasını ve şıkkı kontrol et.');
      const data={key:JSON.stringify([ctx.kind,r||ctx.id,r?'':subject,n]),number:n,mark,subject,topic,answer,mine,
        exam:el('ex').value,kind:ctx.kind,source:it?.src.name||ctx.source,test:it?.ad||'',page:it?.sayfa||''};
      busy=true;el('save').disabled=true;el('save').textContent='Kaydediliyor…';dlg.querySelector('.qp-body').inert=true;
      try{
        const image=crop?.getCroppedCanvas({maxWidth:3200,maxHeight:3200,fillColor:'#fff',imageSmoothingQuality:'high'})||file;
        await Makonu.savePhoto(data,image);
        if(r&&m&&!m.locked&&answer!==m.answer){
          S.photoCA={...S.photoCA,[r]:{...S.photoCA?.[r],[n]:answer}};
          saveSettings();
        }
        dlg.close();toast(n+'. soru Makonu’ya eklendi');
        if(known&&ctx.trigger.isConnected){ctx.trigger.classList.add('qp-sent');ctx.trigger.setAttribute('aria-label',n+'. soru Makonu’da kayıtlı')}
      }catch(error){err(error.message||'Fotoğraf kaydedilemedi. Tekrar dene.')}
      finally{busy=false;el('save').disabled=false;el('save').textContent='Makonu’ya kaydet';dlg.querySelector('.qp-body').inert=false}
    };
    dlg.showModal();
    if(known)el('cam').click();
    else el('num').focus();
  }
  return {task,general,info,button};
})();
