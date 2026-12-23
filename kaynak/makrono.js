// Makrono bağlantısı. Süre kullanıcı onaylamadan takvime yazılmaz, program da yalnızca düğmeye basınca gider.
const Makrono = (() => {
  const key='makoc-odak-secimi',known='mk-makrono';
  /* Makrono'nun açtığı adresler:
     #oncelik                                   yapılacaklar
     #program                                   programı Makrono'ya gönder
     #makrono=dakika&ref=kayıt[&gorev=kimlik]   göreve yazılacak süre
     #gorev=kimlik[&bitti=dakika]               görevi aç, dakika varsa bitirme sayfasını */
  function read(hash){
    if(hash==='#oncelik')return {priorities:true};
    if(hash==='#program')return {program:true};
    let m=/^#gorev=([\w-]{1,64})(?:&bitti=(0|[1-9][0-9]{0,3}))?$/.exec(hash);
    if(m)return +(m[2]||0)<=1440 ? {task:m[1],worked:m[2]==null?null:+m[2]} : null;
    m=/^#makrono=([1-9][0-9]{0,3})&ref=([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})(?:&gorev=([\w-]{1,64}))?$/i.exec(hash);
    return m && +m[1]<=1440 ? {minutes:+m[1],ref:m[2].toLowerCase(),task:m[3]||null} : null;
  }
  function remember(t){
    try{localStorage.setItem(key,JSON.stringify({id:t.id,date:today}))}catch{}
  }
  function last(){
    try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.date===today)return saved.id}catch{}
    return null;
  }

  /* ---------- program ----------
     İlk satır: ilk gün, son gün, hazırlandığı an. Sonraki her satır bir görev: kimlik, ilk günden uzaklığı, tür,
     bitti mi (0/1), planlanan ve çalışılan dakika, ders, başlık, ayrıntı. Alanların arasında sekme vardır.
     Makrono bunu Program.kt içinde okur. Yeni alan yalnızca sona eklenebilir. */
  const BEFORE=7,AFTER=27;
  const word=s=>String(s??'').replace(/\s+/g,' ').trim();
  const whole=m=>Math.min(1440,Math.max(0,Math.round(+m||0)));
  /* “Orijinal AYT Matematik SB (2027)” → “Orijinal”: ders zaten ayrı yazılıyor */
  function book(t){
    const full=word(t.kaynak),ders=dkey(t);
    const s=full.replace(/ \(20\d\d([–-]20\d\d)?\)$/,'').replace(/ (SB|Soru Bankası|Branş Deneme(si|leri))$/,'');
    return (ders&&s.endsWith(' '+ders)?s.slice(0,-ders.length-1):s)||full;
  }
  function itemName(it){
    let s=word(it.ad).replace(/ \([^()]*\)$/,'');
    if(it.src.type==='sb')s=s.split(' · ').pop();
    return s.replace(/^((?:Ders|Shorts) \d+) - .*/,'$1').split(' – ')[0].replace(/ - (\d+)$/,' $1');
  }
  /* Test 5, Test 6, Test 7 → “Test 5–7”. Sığmayanların yalnızca sayısı yazılır. */
  function names(its,unit){
    const runs=[];let same=false,text='',left=its.length;
    for(const it of its){
      const s=itemName(it),m=/^(.*?)(\d+)(\D*)$/.exec(s),r=runs[runs.length-1];
      if(r&&r.last===s){r.n++;same=true}
      else if(m&&r&&r.a===m[1]&&r.z===m[3]&&+m[2]===+r.to+1){r.to=m[2];r.last=s;r.n++}
      else runs.push(m?{a:m[1],from:m[2],to:m[2],z:m[3],last:s,n:1}:{a:s,from:'',to:'',z:'',last:s,n:1});
    }
    for(const r of runs){
      const s=r.a+r.from+(r.to===r.from?'':'–'+r.to)+r.z;
      if(text&&(text+', '+s).length>70)break;
      text+=(text?', ':'')+s;left-=r.n;
    }
    return [text+(left?' +'+left:''),same?its.length+' '+unit:''].filter(Boolean).join(' · ');
  }
  function detail(t){
    if(t.cat==='gd')return [String(t.title).includes(t.exam)?'':t.exam,t.soru?t.soru+' soru':''].filter(Boolean).join(' · ');
    if(t.cat!=='sb'&&t.cat!=='video')return t.cat==='den'?[book(t),t.soru?t.soru+' soru':''].filter(Boolean).join(' · '):t.note;
    const sb=t.cat==='sb',unit=sb?'test':'video',size=(t.refs||[]).length;
    const its=(t.refs||[]).map(r=>ITEM[r]).filter(Boolean),seen=new Set(t.done?[]:t.seen||[]),open=its.filter(it=>!seen.has(it.k));
    // Yarım kalan görevde sıradakiler yazılır
    const half=open.length>0&&open.length<its.length,rest=half?open:its;
    const soru=half?rest.reduce((n,it)=>n+(it.soru||0),0):t.soru;
    return [book(t),rest.length?names(rest,unit):size?size+' '+unit:'',sb&&soru?soru+' soru':'',
      half?(its.length-open.length)+'/'+its.length+(sb?' test bitti':' izlendi'):'',
      sb?'':String(t.speed||S.speed).replace('.',',')+'x'].filter(Boolean).join(' · ');
  }
  function program(){
    const from=addD(today,-BEFORE),rows=[],ids=new Set();let now=0,ahead=0;
    for(let i=0;i<=BEFORE+AFTER;i++)for(const t of viewTasks(addD(from,i))){
      if(!/^[\w-]{1,64}$/.test(t.id))continue;
      ids.add(t.id);if(i===BEFORE)now++;if(i>=BEFORE)ahead++;
      rows.push([t.id,i,t.cat,t.done?1:0,whole(t.dk),whole(spent(t)),dkey(t),t.title,detail(t)].map(x=>word(x).slice(0,300)).join('\t'));
    }
    return {from,to:addD(today,AFTER),rows,ids,now,ahead,any:Object.keys(T).length>0};
  }
  const base64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  async function address(p,id){
    const plain=new TextEncoder().encode([[p.from,p.to,Date.now()].join('\t'),...p.rows].join('\n'));
    let data;
    try{data='z='+base64(new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()))}
    catch{data='t='+base64(plain)}
    return 'makrono://program?v=1&'+data+(id?'&odak='+id:'');
  }

  /* Tarayıcı başka uygulamayı ancak dokunulan bağlantıdan açar. Adres bu yüzden önceden hazırlanır, takvim değişince yenilenir. */
  const links=new Map();
  async function prepare(a,link,p){
    const text=[p.from,p.any,...p.rows].join('\n');
    if(link.text===text)return;
    link.text=text;
    const href=p.any&&(!link.id||p.ids.has(link.id))?await address(p,link.id):link.id?'makrono://focus':'';
    if(link.text!==text)return;
    if(href)a.href=href;else a.removeAttribute('href');
  }
  function changed(){
    if($('sheetwrap').hidden)links.clear();
    let p;
    for(const [a,link] of links){
      if(!a.isConnected){links.delete(a);continue}
      p??=program();link.draw?.(p);prepare(a,link,p);
    }
  }
  /* Programı okuyabilen sürüm, Makoç'u bu cihazda bir kez açınca bilinir */
  const knows=()=>{try{return localStorage.getItem(known)==='1'}catch{return false}};
  function focus(a,t){
    a.onclick=()=>remember(t);
    if(knows()){links.set(a,{id:t.id});changed()}
  }
  /* Ne gideceği ve gönderme bağlantısı. Gönderme sayfasında ve ayarlarda durur. */
  function offer(box,a){
    links.set(a,{draw({any,now,ahead}){
      box.innerHTML=!any?'<p>Takvimin bu tarayıcıda boş. Eşitleme sürüyorsa bitmesini bekle, sürmüyorsa Ayarlar’dan hesabına gir.</p>':
        '<p><b>'+(ahead?(now?'Bugün '+now+' görev':'Bugün görev yok')+', önündeki 4 haftada '+ahead+' görev.':'Önündeki 4 hafta için görev yok.')+'</b></p>'+
        '<p class="hint">Program Makrono’da gün gün görünür, odağı oradan başlatırsın. Plan burada kalır. Değiştirdikçe yeniden gönder.</p>';
      a.hidden=!any;
    }});
    changed();
    a.onclick=()=>{
      const left=()=>{if(document.hidden&&a.isConnected)closeSheet()};
      document.addEventListener('visibilitychange',left,{once:true});
      setTimeout(()=>{
        document.removeEventListener('visibilitychange',left);
        if(a.isConnected&&!document.hidden&&!box.querySelector('.ppwarn'))
          box.insertAdjacentHTML('beforeend','<p class="ppwarn">Makrono açılmadıysa telefonunda 2.2 veya daha yeni sürümü kurulu olmalı.</p>');
      },2500);
    };
  }
  function send(){
    coachSheet('Programı Makrono’ya gönder','<div id="mk-program"></div>','<a class="btn primary" id="mk-send">Makrono’ya gönder</a>');
    offer($('mk-program'),$('mk-send'));
  }
  function openTask({task,worked}){
    const t=T[task];
    if(!t){
      coachSheet('Görev bulunamadı','<p>Görev silinmiş ya da bu cihaza henüz gelmemiş olabilir. Eşitlemenin bitmesini bekleyip yeniden dene.</p>',
        '<button class="btn primary" id="mk-retry">Yeniden dene</button>');
      $('mk-retry').onclick=()=>openTask({task,worked});return;
    }
    cur=t.date;weekStart=monday(cur);monthCur=cur.slice(0,7);view='cal';render();scrollTo({top:0});
    if(worked==null&&!t.done&&t.cat==='video'&&(t.refs||[]).length){openVid(t);return}
    openDone(t);
    if(!worked||t.done)return;
    const input=$('dact');
    input.value=Math.max(0,worked-(+t.pact||0));
    input.dispatchEvent(new Event('input'));
    input.insertAdjacentHTML('afterend','<small class="hint">Makrono’da toplam '+fmt(worked)+' çalıştın.'+(+t.pact>0?' '+fmt(+t.pact)+' zaten yazılı.':'')+'</small>');
  }

  /* ---------- süre ---------- */
  function show(data){
    if(data.priorities){openSchedule();return}
    if(data.program){send();return}
    if(!data.ref){openTask(data);return}
    const prior=Object.values(T).find(t=>t.makronoRef===data.ref);
    const linked=data.task||last();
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
    if(data.program||data.task)try{localStorage.setItem(known,'1')}catch{}
    show(data);
  }
  return {read,show,receive,offer,focus,knows,changed};
})();
