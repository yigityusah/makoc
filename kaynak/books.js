/* Private, device-local library. Only selected question images go to Makonu. */
const Books=(()=>{
  const shelf=new Map(),active=id=>[...shelf.values()].find(b=>b.id===id&&b.ends?.length&&b.active),
    book=r=>active(ITEM[r]?.src.id),idx=r=>r.split('#').pop(),
    clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),name=b=>ITEM[b.id+'#0']?.src.name||b.id;
  let opening,busy=false;
  function db(){
    if(!opening)opening=new Promise((ok,no)=>{
      const q=indexedDB.open('makoc-books',1);
      q.onupgradeneeded=()=>['index','pages','fix'].forEach(k=>q.result.createObjectStore(k));
      q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);
    });
    return opening;
  }
  async function read(store,key){
    const d=await db();
    return new Promise((ok,no)=>{
      const s=d.transaction(store).objectStore(store),r=key==null?s.getAll():s.get(key);
      r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
    });
  }
  async function write(list){
    const d=await db();
    return new Promise((ok,no)=>{
      const tx=d.transaction([...new Set(list.map(x=>x[0]))],'readwrite');
      tx.oncomplete=()=>ok();tx.onabort=()=>no(tx.error);
      for(const [store,k,v] of list){
        const s=tx.objectStore(store);if(v===undefined)s.delete(k);else s.put(v,k);
      }
    });
  }
  async function refresh(){
    const items=await read('index');shelf.clear();
    for(const b of items)shelf.set(b.hash,b);
  }
  const ready=refresh().catch(()=>{});
  async function commit(b,blob,activate){
    const ops=[],current=active(b.id);
    if(activate&&current&&current.hash!==b.hash)ops.push(['index',current.hash,{...current,active:false}]);
    b.active=!!activate;
    if(blob)ops.push(['pages',b.hash,blob]);
    await write([...ops,['index',b.hash,b]]);await refresh();if(busy)repaint?.();
  }
  const aligned=b=>b&&(b.baseOffset==null||b.baseOffset===b.layout[0]);
  const key=r=>{const b=book(r);return aligned(b)?b.keys?.[idx(r)]||'':''};
  function ends(lengths){
    let sum=0;
    return lengths.map(v=>{
      if(!Number.isSafeInteger(v)||v<=0||v>30000000)throw Error('Sayfa uzunluğu geçersiz.');
      return sum+=v;
    });
  }
  async function digest(blob){
    const state=window.sha256.create();
    const step=4*1024*1024;
    for(let pos=0;pos<blob.size;pos+=step)
      state.update(new Uint8Array(await blob.slice(pos,pos+step).arrayBuffer()));
    return state.hex();
  }
  async function unpack(file,status){
    if(await file.slice(0,8).text()!=='MKBOOK01')throw Error('Geçerli bir Makoç kitaplığı seç.');
    let cursor=8,added=0,skipped=0;const hashes=[];
    while(cursor<file.size){
      const size=Number(await file.slice(cursor,cursor+8).text());cursor+=8;
      if(!(size>0&&size<4000000))throw Error('Paket başlığı eksik.');
      const b=JSON.parse(await file.slice(cursor,cursor+size).text());cursor+=size;
      if(!/^[a-f0-9]{64}$/.test(b.hash)||!ITEM[b.id+'#0']||!Array.isArray(b.layout)||b.layout.length!==8||
        !b.layout.every(Number.isFinite)||!Array.isArray(b.lengths))throw Error('Kaynak tanınmadı.');
      b.ends=ends(b.lengths);delete b.lengths;
      if(b.ends.length)hashes.push(b.hash);
      const end=cursor+(b.ends.at(-1)||0);
      if(end>file.size)throw Error('Paket eksik indirilmiş.');
      if(!b.ends.length&&shelf.has(b.hash)){cursor=end;continue}
      if(shelf.get(b.hash)?.ends.length)skipped++;
      else{
        status('Ekleniyor · '+name(b));
        const blob=b.ends.length?file.slice(cursor,end):null;
        if(blob&&b.digest&&await digest(blob)!==b.digest)throw Error('Bozuk paket. Dosyayı yeniden indir.');
        await commit(b,blob,b.ends.length&&(!active(b.id)||b.preferred));if(blob)added++;
      }
      cursor=end;
    }
    return {added,skipped,hashes};
  }
  const jpeg=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Sayfa sıkıştırılamadı.')),'image/jpeg',.82));
  async function original(file,status){
    const candidates=[...shelf.values()].filter(b=>b.size===file.size||b.otherSize===file.size);
    if(!candidates.length)throw Error('Bu PDF için önce kitaplık paketini ekle.');
    status('Dosya doğrulanıyor…');
    const hash=await digest(file);
    const b=candidates.find(x=>x.hash===hash||x.aliases?.includes(hash));
    if(!b)throw Error('Dosya bu baskıyla eşleşmiyor.');
    if(b.ends.length)return {added:0,skipped:1};
    const lib=await pdfLib(),chunk=1024*1024;
    // Avoid a second full-size allocation on mobile.
    const slice=async(a,z)=>new Uint8Array(await file.slice(a,z).arrayBuffer());
    const range=new lib.PDFDataRangeTransport(file.size,await slice(0,chunk));
    let failed;
    range.requestDataRange=(a,z)=>slice(a,z).then(data=>range.onDataRange(a,data)).catch(e=>{failed=e;job.destroy()});
    const job=lib.getDocument({range,rangeChunkSize:chunk,disableStream:true,disableAutoFetch:true,isEvalSupported:false});
    const pdf=await job.promise;
    const blobs=[],canvas=document.createElement('canvas');
    try{
      for(let p=1;p<=pdf.numPages;p++){
        status(name(b)+' · '+p+' / '+pdf.numPages);
        if(failed)throw failed;
        const page=await pdf.getPage(p),v=page.getViewport({scale:1});
        const viewport=page.getViewport({scale:1480/Math.max(v.width,v.height)});
        canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
        await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
        blobs.push(await jpeg(canvas));page.cleanup();
      }
      await commit({...b,ends:ends(blobs.map(o=>o.size))},new Blob(blobs),!active(b.id));
      return {added:1,skipped:0};
    }finally{canvas.width=0;await pdf.destroy()}
  }
  async function page(b,p){
    if(!Number.isInteger(p)||p<1||p>b.ends.length)throw Error('Bu sayfa PDF’de yok. Sayfayı elle seç.');
    const file=await read('pages',b.hash);
    if(!file)throw Error('Kitap bulunamadı. Paketi yeniden seç.');
    const img=await createImageBitmap(file.slice(b.ends[p-2]||0,b.ends[p-1],'image/jpeg'));
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);img.close();return c;
  }
  function modal(title){
    const d=document.createElement('dialog');
    d.addEventListener('keydown',e=>e.stopPropagation());
    d.className='bk-modal';d.innerHTML='<div class="bk-row"><strong>'+esc(title)+'</strong><button type="button" class="btn sm">Kapat</button></div><div class="bk-main"></div>';
    d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
  }
  const get=(d,s)=>d.querySelector(s);
  // Request Drive access only from a deliberate click. Keep the Google token in memory.
  async function driveFiles(report){
    const f=await window.FB?.();
    if(!f?.user||!f.user.providerData?.some(p=>p.providerId==='google.com'))
      throw Error('Önce Makoç’a Drive’ın bağlı olduğu Google hesabıyla giriş yap veya tek paket seç.');
    const provider=new f.A.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/drive.readonly');
    if(f.user.email)provider.setCustomParameters({login_hint:f.user.email});
    const result=await f.A.reauthenticateWithPopup(f.user,provider);
    const token=f.A.GoogleAuthProvider.credentialFromResult(result)?.accessToken;
    if(!token)throw Error('Google Drive izni alınamadı.');
    const request=async path=>{
      const response=await fetch('https://www.googleapis.com/drive/v3/files'+path,{
        headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit'
      });
      if(!response.ok)throw Error(response.status===403?'Google Drive erişimi kapalı veya izin verilmedi. Tek paket seçebilirsin.':
        response.status===401?'Google izni sona erdi. Drive’dan aktar’a yeniden dokun.':'Drive dosyasına erişilemedi ('+response.status+').');
      return response;
    };
    const list=async q=>{
      const params=new URLSearchParams({q:"trashed=false and 'me' in owners and "+q,fields:'files(id,name,size,version)',pageSize:100});
      return (await (await request('?'+params)).json()).files||[];
    };
    report('Makoç Kitaplık klasörü aranıyor…');
    const folders=await list("mimeType='application/vnd.google-apps.folder' and name='Makoç Kitaplık'");
    if(folders.length!==1)throw Error(folders.length?'Aynı isimli birkaç klasör var. Paketi dosyalardan seç.':'Bu hesapta Makoç Kitaplık klasörü bulunamadı.');
    const packs=(await list("'"+folders[0].id+"' in parents and name contains 'Makoc-'"))
      .filter(x=>/^Makoc-\d{2}\.mkb$/i.test(x.name)).sort((a,b)=>a.name.localeCompare(b.name));
    if(!packs.length)throw Error('Drive’da Makoç paketleri bulunamadı.');
    return packs.map(p=>({
      name:p.name,
      async importPack(status){
        const tag=p.id+'/'+p.version;
        const previous=await read('fix','drive/'+tag);
        if(previous?.length&&previous.every(hash=>shelf.get(hash)?.ends.length))
          return {added:0,skipped:previous.length};
        status(p.name+' indiriliyor…');
        const blob=await (await request('/'+encodeURIComponent(p.id)+'?alt=media')).blob();
        if(blob.size!==Number(p.size))throw Error('Eksik indirme. Tekrar dene.');
        const summary=await unpack(blob,status);
        await write([['fix','drive/'+tag,summary.hashes]]);
        return summary;
      }
    }));
  }
  let progress='',repaint=null;
  function notify(message){
    progress=message;
    const out=$('bk-state');if(out)out.textContent=message;
  }
  async function transfer(files){
    if(busy)return;
    busy=true;let count=0,skips=0,pos=0;const errors=[];
    function update(){
      for(const id of ['bk-pick','bk-drive'])if($(id))$(id).disabled=busy;
      if($('bk-progress'))$('bk-progress').hidden=!busy;
      repaint?.();
    }
    const warn=e=>{e.preventDefault();e.returnValue=''};
    window.addEventListener('beforeunload',warn);
    notify(files?'Dosyalar kontrol ediliyor…':'Google izni bekleniyor…');update();
    const before=[...shelf.values()].filter(b=>b.ends.length).length;
    try{
      navigator.storage?.persist?.().catch(()=>{});
      const input=files?[...files].sort((a,b)=>Number(/\.pdf$/i.test(a.name))-Number(/\.pdf$/i.test(b.name))):await driveFiles(notify);
      await refresh();
      for(const file of input){
        pos++;
        const status=s=>notify(pos+' / '+input.length+' · '+s);
        try{
          const raw=/\.pdf$/i.test(file.name)||file.type==='application/pdf';
          const result=file.importPack?await file.importPack(status):await (raw?original:unpack)(file,status);
          count+=result.added;skips+=result.skipped;
        }catch(e){
          errors.push(file.name+' · '+(e.name==='QuotaExceededError'?'Cihazda alan yetersiz.':e.message));
          if(e.name==='QuotaExceededError'||!navigator.onLine&&!files)break;
        }
        update();
      }
    }catch(e){
      errors.push(e.code?.startsWith('auth/')?'Google doğrulaması tamamlanmadı. Yeniden dene veya tek paket seç.':e.message);
    }finally{
      busy=false;window.removeEventListener('beforeunload',warn);
      const added=Math.max(count,[...shelf.values()].filter(b=>b.ends.length).length-before);
      notify([added+' PDF eklendi · '+skips+' tekrar atlandı',...errors].join(' • '));update();
      if(!$('bk-state'))toast(errors.length?'Kitaplık aktarımını kontrol et':progress);
    }
  }
  async function open(files){
    openSettings();
    const sec=document.querySelector('[data-sec="pdf"]');
    if(sec){sec.open=true;requestAnimationFrame(()=>sec.scrollIntoView({block:'start'}))}
    await ready;
    if(files?.length)await transfer(files);
  }

  async function settings(){
    const box=$('pdf-books');if(!box)return;
    await ready;
    try{await refresh()}catch{box.textContent='Tarayıcı kitaplık depolamasına erişemiyor. Site verilerine izin ver ve tekrar dene.';return}
    if(!box.isConnected)return;
    box.innerHTML='<div id="bk-summary"></div>'+
      '<div class="bk-row"><button class="btn primary" id="bk-drive">Drive’dan aktar</button><button class="btn" id="bk-pick">Paket veya PDF seç</button><input type="file" multiple hidden id="bk-file"></div>'+
      '<p class="hint">Drive’dan aktar, Google’ın tüm Drive dosyalarını okuma iznini ister. Makoç yalnızca sahibi olduğun Makoç Kitaplık klasöründeki Makoc-XX.mkb paketlerini alır. İzin vermeden de cihazından paket seçebilirsin.</p>'+
      '<p id="bk-progress" class="hint" hidden>Aktarım bitene kadar uygulamayı açık tut. Kesilirse aynı düğmeyle devam edebilirsin.</p>'+
      '<p role="status" class="hint" id="bk-state"></p><label class="chk"><input type="checkbox" id="bk-auto"> Güvenilir kırpmaları önizlemeden kaydet</label>'+
      '<div id="bk-list"></div><p class="hint">Kitaplar bu tarayıcıda saklanır. Site verilerini silersen yeniden aktarabilirsin.</p>';
    const input=get(box,'#bk-file'),pick=get(box,'#bk-pick'),drive=get(box,'#bk-drive'),auto=get(box,'#bk-auto');
    auto.checked=localStorage.getItem('mk-book-auto')==='1';
    auto.onchange=()=>localStorage.setItem('mk-book-auto',auto.checked?'1':'0');
    pick.disabled=drive.disabled=busy;get(box,'#bk-progress').hidden=!busy;
    get(box,'#bk-state').textContent=progress;
    pick.onclick=()=>input.click();
    drive.onclick=()=>transfer();
    input.onchange=()=>{const files=[...input.files];input.value='';if(files.length)transfer(files)};
    repaint=draw;
    function draw(){
      const list=get(box,'#bk-list'),all=[...shelf.values()].sort((a,b)=>name(a).localeCompare(name(b),'tr'));
      const loaded=all.filter(b=>b.ends.length);
      const summary=loaded.length?'<p><b>'+loaded.length+' PDF</b> · '+Math.round(loaded.reduce((a,b)=>a+b.ends.at(-1),0)/1e6)+' MB · Bu cihaz</p>':
        '<p><b>Bu cihazda henüz kitap yok.</b> Drive’daki paketler aktarılınca burada görünür.</p>';
      get(box,'#bk-summary').innerHTML=summary;
      list.innerHTML=all.length>loaded.length?'<p class="hint">'+(all.length-loaded.length)+' baskı PDF bekliyor. Bu dosyaları “Paket veya PDF seç” ile ekle. Etkin baskı görevlerde kullanılır.</p>':'';
      for(const b of all){
        const row=document.createElement('div'),n=b.ends.length;
        row.className='bk-entry';row.innerHTML='<b>'+esc(name(b))+'</b><div class="hint">'+esc(b.label||'')+' · '+(n?n+' sayfa'+(b.active?' · Etkin':''):'PDF bekleniyor')+'</div>';
        function button(label,fn){
          const btn=document.createElement('button');btn.className='btn sm';btn.textContent=label;
          btn.onclick=async()=>{try{if(!busy)await fn()}catch(e){state.textContent=e.message}};
          row.append(btn);
        }
        if(n){
          button('Oku',()=>editor(b,[1,0,0,1000,1000]));
          if(!b.active)button('Etkinleştir',async()=>{await commit(b,null,true);draw()});
          if(!b.reader)button('Sayfa ayarı',async()=>{
            const v=prompt('PDF sayfası − basılı sayfa. Örneğin basılı 8, PDF’de 10 ise 2 yaz.',b.layout[0]);
            if(v===null||!v.trim()||+v===b.layout[0]||!Number.isInteger(+v)||Math.abs(+v)>n)return;
            const offset=+v,base=b.baseOffset??b.layout[0];
            await commit({...b,baseOffset:base,layout:[offset,...b.layout.slice(1)]},null,b.active);draw();
          });
          button('Kaldır',async()=>{
            if(!confirm('Yalnız bu cihazdaki kitap kopyası kaldırılsın mı?'))return;
            await write([['index',b.hash,{...b,ends:[],active:false}],['pages',b.hash]]);await refresh();
            const next=[...shelf.values()].find(x=>x.id===b.id&&x.ends.length);
            if(next&&!active(b.id))await commit(next,null,true);draw();
          });
        }else if(/^https:\/\/drive\.google\.com\//.test(b.url))button('Drive’da aç',()=>window.open(b.url,'_blank','noopener'));
        list.append(row);
      }
    }
    draw();
  }

  // Coordinates are in thousandths of the rendered page, independent of resolution.
  function crop(c,[,x,y,u,v]){
    const sx=c.width/1000,sy=c.height/1000,out=document.createElement('canvas');
    out.width=Math.ceil((u-x)*sx);out.height=Math.ceil((v-y)*sy);
    out.getContext('2d').drawImage(c,x*sx,y*sy,out.width,out.height,0,0,out.width,out.height);
    return out;
  }
  const marked=b=>b.id==='aytfiz-or27';
  function editor(b,box,apply){
    const d=modal(apply?'Kırpmayı düzelt':'Kitabı oku'),main=get(d,'.bk-main');
    let [p,x,y,u,v]=box,token=0,anchor;
    main.innerHTML='<div class="bk-row"><button class="btn sm">‹</button><input type="number" min="1" max="'+b.ends.length+'" aria-label="PDF sayfası"> / '+b.ends.length+'<button class="btn sm">›</button>'+
      (apply?'<button class="btn primary sm">Uygula</button>':'')+'</div><div class="hint"></div><div class="bk-page"><div></div></div>';
    const [prev,next,ok]=main.querySelectorAll('button'),field=get(main,'input'),stage=get(main,'.bk-page'),rect=get(stage,'div'),msg=get(main,'.hint');
    function paint(){rect.style.cssText='left:'+x/10+'%;top:'+y/10+'%;width:'+(u-x)/10+'%;height:'+(v-y)/10+'%'}
    async function load(n){
      const id=++token;p=clamp(Math.round(n)||1,1,b.ends.length);field.value=p;
      if(ok)ok.disabled=true;msg.textContent='Açılıyor…';
      try{
        const c=await page(b,p);if(id!==token)return;
        if(apply&&marked(b))PhysicsPrint.clean(c);
        stage.replaceChildren(c,rect);rect.hidden=!apply;paint();
        if(ok)ok.disabled=false;
        msg.textContent=apply?'Sorunun çevresine parmağınla bir dikdörtgen çiz.':'';
      }catch(e){msg.textContent=e.message}
    }
    if(apply){
      stage.style.touchAction='none';
      const point=e=>{const r=stage.getBoundingClientRect();return [Math.round(clamp((e.clientX-r.left)/r.width,0,1)*1000),Math.round(clamp((e.clientY-r.top)/r.height,0,1)*1000)]};
      stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);anchor=point(e)};
      stage.onpointermove=e=>{
        if(!anchor)return;
        const [a,h]=point(e);x=Math.min(a,anchor[0]);u=Math.max(a,anchor[0]);y=Math.min(h,anchor[1]);v=Math.max(h,anchor[1]);paint();
      };
      stage.onpointerup=stage.onpointercancel=()=>anchor=null;
      ok.onclick=async()=>{
        if(u-x<25||v-y<20){msg.textContent='Daha geniş bir alan çiz.';return}
        try{await apply([p,x,y,u,v]);d.close()}catch(e){msg.textContent=e.message}
      };
    }
    field.onchange=()=>load(+field.value);prev.onclick=()=>load(p-1);next.onclick=()=>load(p+1);load(p);
  }
  // Rank empty horizontal bands within each column. Estimates always require review.
  async function estimate(b,it){
    const [off,first,rest,baseBottom,gutter,left,right,shift]=b.layout;
    // Bazı seçenekler basılı sayfanın %91 sınırının altında kalıyor.
    const bottom=marked(b)?945:baseBottom;
    const nums=String(it.sayfa).match(/\d+/g)?.map(Number)||[1];
    const extra=b.afterFirst&&idx(it.k)!=='0'?1:0;
    const a=nums[0]+off+extra,z=nums.at(-1)+off+extra,n=it.soru,cols=[],gaps=[];
    if(a<1||z>b.ends.length||z<a)return [];
    const small=document.createElement('canvas');small.width=600;small.height=1000;
    const ctx=small.getContext('2d',{willReadFrequently:true});
    for(let p=a;p<=z;p++){
      const c=await page(b,p);ctx.drawImage(c,0,0,600,1000);c.width=0;
      const data=ctx.getImageData(0,0,600,1000).data;
      const delta=(p-off)%2?0:shift,mid=gutter+delta,top=p===a?first:rest;
      for(const [x,u] of [[Math.max(0,left+delta),mid-3],[mid+3,Math.min(1000,right+delta)]]){
        const rows=[],col={p,x,u,ys:[]};
        for(let y=top;y<bottom;y++){
          let ink=0;
          for(let i=Math.ceil(x*.6)+6;i<u*.6-6;i++){
            const k=(y*600+i)*4;
            if(data[k]+data[k+1]+data[k+2]<547&&++ink>=4)break;
          }
          if(ink>=4)rows.push(y);
        }
        if(rows.length<12)continue;
        col.start=Math.max(top,rows[0]-8);col.end=Math.min(bottom,rows.at(-1)+10);cols.push(col);
        for(let j=1;j<rows.length;j++){
          const gap=rows[j]-rows[j-1];
          if(gap>9&&rows[j-1]-col.start>34&&col.end-rows[j]>35)gaps.push({col,score:gap,y:rows[j]-Math.min(10,Math.floor(gap/2))});
        }
      }
    }
    let need=n-cols.length;
    for(const g of gaps.sort((a,b)=>b.score-a.score)){
      if(need<=0)break;
      if(g.col.ys.every(y=>Math.abs(y-g.y)>48)){g.col.ys.push(g.y);need--}
    }
    return cols.flatMap(({p,x,u,start,end,ys})=>{
      ys.sort((a,b)=>a-b);
      return [start,...ys].map((y,i)=>[p,x,y,u,ys[i]||end]);
    });
  }
  function valid(b,v){
    return Array.isArray(v)&&v.length===5&&v.every(Number.isInteger)&&v[0]>0&&v[0]<=b.ends.length&&v[1]>=0&&v[2]>=0&&v[3]<=1000&&v[4]<=1000&&v[3]>v[1]&&v[4]>v[2];
  }
  function choices(v){return ['','A','B','C','D','E'].map(x=>'<option value="'+x+'" '+(v===x?'selected':'')+'>'+(x||'—')+'</option>').join('')}
  let running=false;
  async function run(items,manual=false,sent=new Set()){
    if(!items.length||running)return;
    running=true;
    const d=modal('PDF → Makonu'),main=get(d,'.bk-main'),close=get(d,'button');
    d.addEventListener('close',()=>running=false);
    main.innerHTML='<div role="status">Sorular bulunuyor…</div><div class="bk-stack"></div><button class="btn primary" disabled>Seçilenleri Makonu’ya kaydet</button>';
    const msg=main.firstChild,list=main.children[1],send=main.lastChild,queue=[],cache=new Map();
    async function save(){
      let saved=0,skipped=0,errors=0;
      close.disabled=send.disabled=true;d.oncancel=e=>e.preventDefault();list.inert=true;
      try{
        for(const q of queue){
          if(!q.pick.checked||q.pick.disabled)continue;
          const {data,note,card}=q;
          data.answer=get(card,'.bk-key').value;data.mine=get(card,'.bk-mine')?.value||'';data.topic=get(card,'input[type=text]').value.trim();
          data.page=String(q.box[0]-q.b.layout[0]-(q.b.afterFirst&&idx(q.r)!=='0'?1:0));
          try{
            if(data.answer&&data.mine===data.answer)throw Error('İşaretin doğru cevapla aynı. Şıkları kontrol et.');
            await Makonu.savePhoto(data,get(card,'canvas'));
            saved++;note.textContent='Kaydedildi';
          }catch(e){
            if(!/kayıtlı/i.test(e.message)){note.textContent=e.message;errors++;continue}
            skipped++;note.textContent='Zaten kayıtlı';
          }
          sent.add(q.r+'/'+data.number+'/'+data.mark);q.pick.checked=false;q.pick.disabled=true;card.querySelector('button').disabled=true;
        }
      }finally{
        d.oncancel=null;list.inert=false;close.disabled=send.disabled=false;
        msg.textContent=saved+' eklendi · '+skipped+' zaten kayıtlı · '+errors+' hata';
        if(!errors&&!queue.some(q=>!q.pick.disabled)){toast(msg.textContent);d.close()}
      }
    }
    send.onclick=save;
    let allTrusted=true;
    for(const {r,n,mark,mine} of items){
      if(!d.open)return;
      const b=book(r),it=ITEM[r];if(!b)continue;
      const id=[b.hash,b.layout[0],r,n].join('/'),q=QuestionPhoto.info(r,n),kind=it.src.type==='sb'?'banka':'deneme';
      const card=document.createElement('div');card.className='bk-entry';
      card.innerHTML='<label><input type="checkbox"> '+esc(it.ad)+' · '+n+'. soru · '+(mark==='y'?'Yanlış':'Boş')+'</label><div class="bk-img"></div>'+
        '<div class="bk-row"><button class="btn sm">Düzelt</button><label>Doğru <select class="bk-key">'+choices(q?.answer)+'</select></label>'+
        (mark==='y'?'<label>İşaretim <select class="bk-mine">'+choices(mine)+'</select></label>':'')+'</div><input type="text" aria-label="Konu" placeholder="Konu"><div class="hint"></div>';
      list.append(card);get(card,'input[type=text]').value=q?.topic||it.konu||'';
      const pick=get(card,'input'),note=card.lastChild;
      const item={r,card,b,note,pick,data:{key:JSON.stringify([kind,r,'',n]),number:n,mark,subject:it.src.ders,exam:it.src.exam,kind,source:it.src.name,test:it.ad}};
      queue.push(item);
      async function show(v){
        const c=await page(b,v[0]);
        try{
          if(marked(b)){
            // Önce sayfada temizle. Kırpmanın sınırına denk gelen daire de gizlensin.
            const hits=PhysicsPrint.clean(c).filter(({x,y})=>
              x>=v[1]*c.width/1000&&x<v[3]*c.width/1000&&y>=v[2]*c.height/1000&&y<v[4]*c.height/1000);
            if(!q?.answer)get(card,'.bk-key').value=hits.length===1?hits[0].answer:'';
            if(hits.length!==1){
              allTrusted=false;
              note.textContent=hits.length?'Birden çok şık işareti bulundu. Kırpmayı kontrol et.':'Cevap işareti bulunamadı. Şıkları kontrol et.';
            }
          }
          const image=crop(c,v);
          if(marked(b))PhysicsPrint.trim(image);
          get(card,'.bk-img').replaceChildren(image);
          item.box=v;pick.disabled=false;pick.checked=true;
        }finally{c.width=0}
      }
      const fallback=[clamp((parseInt(it.sayfa)||1)+b.layout[0],1,b.ends.length),0,0,1000,1000];
      get(card,'button').onclick=()=>editor(b,item.box||fallback,async v=>{await show(v);await write([['fix',id,v]]);note.textContent='Düzeltme kaydedildi'});
      try{
        let v=await read('fix',id)||(aligned(b)&&b.cuts?.[idx(r)]?.[n-1]);
        if(!valid(b,v)){
          allTrusted=false;
          if(!cache.has(r))cache.set(r,await estimate(b,it));
          v=cache.get(r)[n-1];note.textContent='Tahmini kırpma · soru numarasını ve seçenekleri kontrol et.';
        }
        if(!valid(b,v))throw Error('Otomatik bulunamadı. Düzelt ile sayfadan seç.');
        await show(v);
      }catch(e){allTrusted=false;pick.disabled=true;note.textContent=e.message}
    }
    if(!d.open)return;
    msg.textContent=queue.length+' soru · istemediklerinin seçimini kaldır.';send.disabled=false;
    if(!manual&&queue.length&&allTrusted&&localStorage.getItem('mk-book-auto')==='1')await save();
  }

  function session(t){
    const marks={...t.pdfMarks},sent=new Set();
    let enabled=true;
    function set(r,qs){marks[r]=Array.from(qs).join('')}
    function score(r){
      const qs=marks[r];
      if(!qs||qs.length!==Number(ITEM[r]?.soru))return null;
      return {d:String(qs.split('d').length-1),y:String(qs.split('y').length-1)};
    }
    function collect(refs,answers){
      return refs.flatMap(r=>!book(r)?[]:[...(marks[r]||'')].flatMap((mark,i)=>
        (mark==='y'||mark==='b')&&i<ITEM[r].soru?[{r,n:i+1,mark,mine:answers(r)?.m?.[i]||''}]:[]));
    }
    function mount(host,refs,answers,change,grid=true){
      const available=refs.filter(book),bank=t.cat==='sb';
      if(!refs.length||(!bank&&!available.length))return;
      const root=document.createElement('div');root.className='bk-task';
      const rows=[];
      root.refresh=()=>rows.forEach(paint=>paint());
      if(grid){
        root.innerHTML='<p class="hint">1 dokunuş yanlış, 2 dokunuş boş, 3 dokunuş doğru. Diğer sorular doğru sayılır.</p>';
        const recount=()=>{
          for(const k of refs)if(!score(k))set(k,'d'.repeat(Number(ITEM[k].soru)||0));
          const all=refs.flatMap(k=>[...marks[k]]);
          change(...['d','y','b'].map(v=>all.filter(x=>x===v).length));
        };
        for(const r of refs){
          const it=ITEM[r],n=Number(it.soru)||0;
          if(!n)continue;
          const row=document.createElement('div');
          row.innerHTML='<div class="bk-row"><b>'+esc(refs.length>1?it.ad:'Sonuç')+'</b><button type="button" class="btn sm bk-full">Hepsi doğru</button></div>'+
            '<div class="qgrid num" style="--qc:'+(n%5===0&&n%6!==0?5:6)+'"></div>';
          const el=row.lastChild;
          const buttons=Array.from({length:n},(_,i)=>{
            const btn=document.createElement('button');
            btn.type='button';btn.dataset.n=i;
            btn.innerHTML='<b>'+(i+1)+'</b><small></small>';
            el.append(btn);return btn;
          });
          const paint=()=>buttons.forEach((btn,i)=>{
            const v=marks[r]?.[i]||'d',label=v==='y'?'yanlış':v==='b'?'boş':'doğru';
            btn.className='qn '+v;
            btn.lastChild.textContent=v==='d'?'':label;
            btn.setAttribute('aria-label',(i+1)+'. soru, '+label);
          });
          const apply=qs=>{set(r,qs);paint();recount();buzz(5)};
          row.querySelector('.bk-full').onclick=()=>apply('d'.repeat(n));
          el.onclick=e=>{
            const btn=e.target.closest('button');if(!btn)return;
            const qs=[...(marks[r]||'d'.repeat(n))],i=+btn.dataset.n;
            qs[i]=qs[i]==='d'?'y':qs[i]==='y'?'b':'d';apply(qs);
          };
          rows.push(paint);paint();root.append(row);
        }
      }
      host.append(root);
      if(!available.length)return;
      const bar=document.createElement('div');bar.className='bk-row';
      bar.innerHTML='<label><input type="checkbox" '+(enabled?'checked':'')+'> Bitirince PDF’den al</label><button type="button" class="btn sm">Önizle</button>';
      get(bar,'input').onchange=e=>enabled=e.target.checked;
      get(bar,'button').onclick=()=>{
        const items=collect(available,answers);
        if(items.length)run(items,true,sent);else toast('Önce yanlış veya boş soru numaralarını işaretle.');
      };
      root.append(bar);
    }
    function update(r,qs){
      if(t.cat!=='sb'&&!book(r))return;
      if(qs.length)set(r,qs);else delete marks[r];document.querySelectorAll('#panel .bk-task').forEach(x=>x.refresh?.());
    }
    function prepare(x,refs,answers){
      const items=collect(refs,answers).filter(o=>!sent.has(o.r+'/'+o.n+'/'+o.mark));
      if(t.cat==='sb'&&!refs.length)for(const r of x.refs||[])if(!x.res?.[r])delete marks[r];
      if(Object.keys(marks).length||x.pdfMarks)x.pdfMarks=Object.fromEntries(Object.entries(marks).filter(([r])=>x.refs?.includes(r)));
      return ()=>{if(enabled&&items.length)run(items)};
    }
    return {mount,update,prepare,score};
  }
  // Yalnızca seçili testin sayfalarını Makonu içinde aç.
  function testPages(ref,number,printed){
    const b=book(ref),it=ITEM[ref];
    if(!b||!it||!number||number>it.soru)return null;
    const nums=String(it.sayfa).match(/\d+/g)?.map(Number)||[];
    const offset=b.layout[0]+(b.afterFirst&&idx(ref)!=='0'?1:0);
    const exact=/^\d+$/.test(printed)?Number(printed)+offset:
      aligned(b)&&b.cuts?.[idx(ref)]?.[number-1]?.[0];
    const pages=[...new Set([nums[0]+offset,nums.at(-1)+offset,exact])]
      .filter(p=>Number.isInteger(p)&&p>0&&p<=b.ends.length);
    if(!pages.length)return null;
    return {count:pages.length,read:i=>page(b,pages[i]),
      view:()=>editor(b,[pages.includes(exact)?exact:pages[0],0,0,1000,1000])};
  }
  return {settings,session,key,book,open,testPages};
})();
