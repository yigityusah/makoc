(function(){
window.PWA=true;
/* ---- test modu: ?test ile açılan sekme gerçek takvime dokunmaz ----
   Veriler "mkt:" önekiyle ayrı tutulur, eşitleme (Firebase) kapalıdır. İlk girişte gerçek verilerin bir kopyasıyla başlar. */
const TEST=(()=>{let on=false;try{on=/[?&]test(=|&|$)/.test(location.search);if(on)sessionStorage.setItem('mk-test','1');else on=sessionStorage.getItem('mk-test')==='1'}catch(e){}return on})();
window.TEST_MODE=TEST;
if(TEST){const R=window.localStorage,P='mkt:',skip=k=>k==='fb-config'||k.startsWith(P);
  const own=()=>{const a=[];for(let i=0;i<R.length;i++){const k=R.key(i);if(k&&k.startsWith(P))a.push(k.slice(P.length))}return a};
  const copy=()=>{own().forEach(k=>R.removeItem(P+k));const ks=[];for(let i=0;i<R.length;i++){const k=R.key(i);if(k&&!skip(k))ks.push(k)}
    let ok=true;ks.forEach(k=>{try{R.setItem(P+k,R.getItem(k))}catch(e){ok=false}});R.setItem(P+'__mkt','1');return ok};
  let copied=true;try{if(R.getItem(P+'__mkt')!=='1')copied=copy()}catch(e){copied=false}
  const store={getItem:k=>R.getItem(P+k),setItem:(k,v)=>R.setItem(P+k,String(v)),removeItem:k=>R.removeItem(P+k),
    clear:()=>own().forEach(k=>R.removeItem(P+k)),key:i=>own()[i]??null,get length(){return own().length}};
  try{Object.defineProperty(window,'localStorage',{value:store,configurable:true})}catch(e){}
  /* Kitaplık ve paylaşım kutusu da ayrı veritabanına yazsın */
  if(window.indexedDB){const open=indexedDB.open.bind(indexedDB);try{indexedDB.open=(n,v)=>open(n==='makoc-books'||n==='makoc'?'mkt-'+n:n,v)}catch(e){}}
  window.TEST_RESET=()=>{try{copy()}catch(e){}location.reload()};
  window.TEST_EXIT=()=>{try{sessionStorage.removeItem('mk-test')}catch(e){}location.href=location.pathname};
  const bar=()=>{if(document.getElementById('testbar'))return;const d=document.createElement('div');d.id='testbar';
    d.innerHTML='<b>Test modu</b><span>Gerçek takvimin etkilenmez'+(copied?'':' · kopya alınamadı, boş başladı')+'</span><button type="button" id="tbr">Sıfırla</button><button type="button" id="tbx">Çık</button>';
    d.style.cssText='position:relative;margin:8px 12px 0;z-index:5;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:12px;background:#ffd84d;color:#000;font:600 13px/1.3 system-ui,sans-serif;';
    d.querySelector('span').style.cssText='flex:1;font-weight:400;min-width:120px';
    d.querySelectorAll('button').forEach(b=>b.style.cssText='border:1px solid #000;background:#fff;color:#000;border-radius:8px;padding:5px 9px;font:600 12px system-ui,sans-serif');
    document.body.prepend(d);
    d.querySelector('#tbr').onclick=()=>{if(confirm('Test verileri silinip gerçek takviminin güncel kopyasıyla yeniden başlansın mı?'))TEST_RESET()};
    d.querySelector('#tbx').onclick=()=>TEST_EXIT()};
  if(document.body)bar();else document.addEventListener('DOMContentLoaded',bar);
  document.title='Makoç · Test'}
const FB_EMBED=/*FBCFG*/null;
/* test modunda eşitleme yok */
let cfg=TEST?null:FB_EMBED;try{cfg=TEST?null:cfg||JSON.parse(localStorage.getItem('fb-config')||'null')}catch(e){}
/*METER*/
let fbP=null;
function fb(){if(!cfg)return Promise.resolve(null);if(fbP)return fbP;
  fbP=(async()=>{const B='https://www.gstatic.com/firebasejs/10.12.2/';
    const [AP,A,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
    const app=AP.initializeApp(cfg),auth=A.getAuth(app);let db;
    try{db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}catch(e){db=F.getFirestore(app)}
    const user=await new Promise(r=>{const un=A.onAuthStateChanged(auth,u=>{un();r(u)})});
    return {A,F,auth,db,user}})().catch(e=>{console.warn('firebase',e);return null});
  return fbP}
window.FB=fb;window.FBCFG=()=>cfg;
/* ---- uygulama olarak yükleme (Chrome, Samsung Internet, Edge) ---- */
let BIP=null;const SA=()=>{try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true}catch(e){return false}};
const IUI=()=>{try{window.INSTALL_UI&&INSTALL_UI()}catch(e){}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e;IUI()});
window.addEventListener('appinstalled',()=>{BIP=null;IUI();try{toast('Makoç yüklendi; ana ekrandan açabilirsin')}catch(x){}});
window.IS_APP=SA;window.CAN_INSTALL=()=>!!BIP&&!SA();
window.DO_INSTALL=async()=>{if(!BIP)return false;const e=BIP;try{await e.prompt();const c=await e.userChoice;if(c&&c.outcome==='accepted')BIP=null;return !!(c&&c.outcome==='accepted')}catch(x){BIP=null;return false}finally{IUI()}};
window.PWA_INST_FILL=()=>{const el=document.getElementById('instin');if(!el)return;
  el.innerHTML=SA()?'<p class="hint" style="margin:0">Makoç şu an yüklü uygulama olarak açık.</p>'
    :BIP?'<p class="hint" style="margin:0">Bu tarayıcı Makoç\'u uygulama olarak yükleyebilir. Ana ekrana simgesi gelir, tam ekran ve internetsiz de açılır.</p><button class="btn primary" id="instgo">Uygulamayı yükle</button>'
    :'<p class="hint" style="margin:0">Bu tarayıcı şu an yükleme düğmesi vermiyor. Önce ana ekrandaki eski Makoç simgesini kaldır, sonra:<br>• <b>Samsung Internet:</b> alttaki ≡ → <b>Sayfa ekle</b> → <b>Ana ekran</b><br>• <b>Chrome:</b> sağ üstteki ⋮ → <b>Uygulamayı yükle</b><br>Gizli moddaysan normal sekmede aç.</p>';
  const b=document.getElementById('instgo');if(b)b.onclick=()=>DO_INSTALL()};
window.FBSET=c=>{if(TEST){try{toast('Test modunda eşitleme ayarı değiştirilemez')}catch(e){}return}try{if(c)localStorage.setItem('fb-config',JSON.stringify(c));else localStorage.removeItem('fb-config')}catch(e){}location.reload()};
window.FBLOGIN=async()=>{const f=await fb();if(!f)throw new Error('Firebase ayarı yok');const p=new f.A.GoogleAuthProvider();
  try{await f.A.signInWithPopup(f.auth,p)}catch(e){if(/popup-blocked|operation-not-supported/.test(e.code||''))return f.A.signInWithRedirect(f.auth,p);throw e}location.reload()};
window.FBLOGOUT=async()=>{const f=await fb();if(f)await f.A.signOut(f.auth);location.reload()};
/* ---- yapay zeka zinciri ---- */
const KEYS='ai-keys';
const getKeys=()=>{try{return JSON.parse(localStorage.getItem(KEYS)||'{}')||{}}catch(e){return {}}};
/* anahtarlar hesapla da eşitlenir (users/{uid}/gizli/ai): Google ile giriş yapılan her cihaza gelir */
const KT='ai-keys-t',keysT=()=>{try{return +(localStorage.getItem(KT)||0)}catch(e){return 0}};
const setLocal=(k,t)=>{try{localStorage.setItem(KEYS,JSON.stringify(k));localStorage.setItem(KT,String(t))}catch(e){}};
async function keyDoc(){const f=await (window.FB||fb)();if(!f||!f.user)return null;return {f,ref:f.F.doc(f.db,'users',f.user.uid,'gizli','ai')}}
async function pushKeys(){try{const d=await keyDoc();if(!d)return false;await Meter.write(d.f.F.setDoc(d.ref,{k:getKeys(),t:keysT()||Date.now()}));return true}catch(e){console.warn('ai-keys push',e);return false}}
const full=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v));
async function pullKeys(){try{const d=await keyDoc();if(!d)return;const s=await Meter.read(d.f.F.getDoc(d.ref)),L=getKeys(),lt=keysT(),R=s.exists()?(s.data()||{}):null,rt=R?+R.t||0:0;
    let next=null;
    if(!R){if(Object.keys(full(L)).length){if(!lt)setLocal(L,Date.now());await pushKeys()}return}
    if(!lt){next={...full(R.k),...Object.fromEntries(Object.entries(full(L)).filter(([p])=>!(R.k||{})[p]))}}
    else if(rt>lt)next=R.k||{};
    else if(lt>rt){await pushKeys();return}
    if(next&&JSON.stringify(next)!==JSON.stringify(L)){const t=!lt&&JSON.stringify(next)!==JSON.stringify(R.k||{})?Date.now():rt;setLocal(next,t);if(t!==rt)await pushKeys();
      try{window.AI&&AI.limits&&AI.limits().then(l=>{window.SLIM_SET&&SLIM_SET(l)}).catch(()=>{})}catch(e){}}
    else if(next&&!lt)setLocal(L,rt)}catch(e){console.warn('ai-keys pull',e)}}
window.AIKEYS=getKeys;window.AISET=k=>{setLocal(k,Date.now());pushKeys()};window.AIPULL=pullKeys;
setTimeout(()=>{pullKeys()},1200);
const PROV=[['gemini','Gemini'],['groq','Groq'],['openrouter','OpenRouter'],['openai','OpenAI']];window.AIPROV=PROV;
const b64=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.onerror=j;f.readAsDataURL(b)});
const parseJ=t=>{t=String(t||'').replace(/^\s*```(?:json)?/i,'').replace(/```\s*$/,'');const a=t.indexOf('{'),z=t.lastIndexOf('}');if(a<0||z<a)throw new Error('JSON yok');return JSON.parse(t.slice(a,z+1))};
class HErr extends Error{constructor(s,m){super(m);this.status=s}}
/* her istekte zaman sınırı; kullanıcı durdurursa 'cancelled' */
async function req(url,opt,signal,ms){const c=new AbortController(),tm=setTimeout(()=>c.abort(),ms||110000),on=()=>c.abort();if(signal){if(signal.aborted)c.abort();else signal.addEventListener('abort',on,{once:true})}
  const end=()=>{clearTimeout(tm);if(signal)signal.removeEventListener('abort',on)};let r,t;
  try{r=await fetch(url,{...opt,signal:c.signal});t=await r.text()}catch(e){end();if(signal&&signal.aborted)throw {code:'cancelled'};throw new HErr(0,c.signal.aborted?'zaman aşımı (yanıt gelmedi)':'bağlantı hatası')}
  end();if(!r.ok){const m=(t.match(/"message"\s*:\s*"([^"]{0,200})/)||[])[1]||('HTTP '+r.status);
    throw new HErr(r.status,(r.status===429?'kota/limit doldu (429) ':r.status===401||r.status===403?'anahtar geçersiz ya da izin yok ('+r.status+') ':r.status===404?'model yok (404) ':'('+r.status+') ')+m)}
  try{return JSON.parse(t)}catch(e){return t}}
const cache=(k,ms,fn)=>async()=>{try{const c=JSON.parse(localStorage.getItem('aim-'+k)||'null');if(c&&Date.now()-c.t<ms&&c.v.length)return c.v}catch(e){}const v=await fn();try{localStorage.setItem('aim-'+k,JSON.stringify({t:Date.now(),v}))}catch(e){}return v};
const ver=n=>{const m=n.match(/(\d+(?:\.\d+)?)/);return m?+m[1]:0};
/* Gemini: ücretsiz planda Flash modeller var, Pro modellerin ücretsiz kotası yok -> önce Flash */
const gRank=n=>/flash-lite/.test(n)?1:/flash/.test(n)?0:2,gVer=n=>/^gemini-(pro|flash)/.test(n)?99:ver(n);
function gemModels(key){return cache('gemini2',864e5,async()=>{const r=await req('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key='+encodeURIComponent(key),{},null,20000);
  return (r.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/','')).filter(n=>/^gemini-(\d+(\.\d+)?-)?(pro|flash|flash-lite)(-preview(-[\w-]+)?|-latest|-\d{3})?$/.test(n))
    .sort((a,b)=>gRank(a)-gRank(b)||gVer(b)-gVer(a)||(/preview/.test(a)-/preview/.test(b)))})()}
/* OpenRouter ve Groq: tüm model listesi saklanır; görsel için resim alanlar, metin için en iyi metin modelleri */
function orAll(){return cache('openrouter2',864e5,async()=>{const r=await req('https://openrouter.ai/api/v1/models',{},null,20000);
  return (r.data||[]).filter(m=>m.pricing&&+m.pricing.prompt===0&&+m.pricing.completion===0).map(m=>({id:m.id,c:m.context_length||0,img:!!((m.architecture&&(m.architecture.input_modalities||[]).includes('image'))||/vl|vision/i.test(m.id))}))})()}
const orPref=id=>/gpt-oss-120b/.test(id)?0:/deepseek|qwen3|llama-3\.3-70b|gemini/.test(id)?1:/gemma|mistral|llama/.test(id)?2:3;
async function orModels(vis){const L=await orAll();return (vis?L.filter(m=>m.img).sort((a,b)=>b.c-a.c):L.slice().sort((a,b)=>orPref(a.id)-orPref(b.id)||b.c-a.c)).map(m=>m.id)}
function groqAll(key){return cache('groq2',864e5,async()=>{const r=await req('https://api.groq.com/openai/v1/models',{headers:{Authorization:'Bearer '+key}},null,20000);return (r.data||[]).filter(m=>m.active!==false).map(m=>m.id)})()}
const gqPref=id=>/gpt-oss-120b/.test(id)?0:/qwen3|kimi/.test(id)?1:/gpt-oss-20b/.test(id)?2:/llama-3\.3-70b/.test(id)?3:5;
async function groqModels(key,vis){const L=await groqAll(key);
  return vis?L.filter(id=>/llama-4|vision|scout|maverick|-vl\b|vl-|qwen3\.\d+-\d+b|qwen.*vl|muse|gemma-3/i.test(id)):L.filter(id=>!/whisper|tts|guard|orpheus|playai|distil|compound|safeguard|embed/i.test(id)).sort((a,b)=>gqPref(a)-gqPref(b))}
async function oaChat(url,key,model,prompt,imgs,signal,extra){const content=imgs.length?[{type:'text',text:prompt},...imgs.map(u=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+u}}))]:prompt;
  const go=rf=>req(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,...(extra||{})},body:JSON.stringify({model,temperature:0,messages:[{role:'user',content}],...(rf?{response_format:{type:'json_object'}}:{})})},signal);
  let r;try{r=await go(true)}catch(e){if(e&&e.status===400&&/response_format|json/i.test(e.message||''))r=await go(false);else throw e}
  return parseJ(r.choices&&r.choices[0]&&r.choices[0].message&&r.choices[0].message.content)}
async function runProv(p,key,prompt,imgs,signal,log){
  const vis=imgs.length>0;
  if(p==='gemini'){const ms=(getKeys().geminiModel?[getKeys().geminiModel]:await gemModels(key)).slice(0,5);if(!ms.length)throw new HErr(0,'uygun model yok');
    for(const m of ms){try{const r=await req('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({contents:[{parts:[{text:prompt},...imgs.map(d=>({inline_data:{mime_type:'image/jpeg',data:d}}))]}],generationConfig:{temperature:0,responseMimeType:'application/json'}})},signal);
        const t=(r.candidates&&r.candidates[0]&&r.candidates[0].content&&r.candidates[0].content.parts||[]).map(x=>x.text||'').join('');return {v:parseJ(t),m}}
      catch(e){if(e&&e.code==='cancelled')throw e;log.push('Gemini '+m+': '+e.message);if((e.status===400&&/API key/i.test(e.message))||e.status===401||e.status===403)throw new HErr(e.status,'anahtar kabul edilmedi')}}
    throw new HErr(0,'Gemini modelleri olmadı')}
  if(p==='groq'){const ms=(getKeys().groqModel?[getKeys().groqModel]:await groqModels(key,vis)).slice(0,2);if(!ms.length)throw new HErr(0,vis?'Groq\'da şu an görsel okuyan model yok':'uygun model yok');
    for(const m of ms){try{return {v:await oaChat('https://api.groq.com/openai/v1/chat/completions',key,m,prompt,imgs.slice(0,3),signal),m}}catch(e){if(e&&e.code==='cancelled')throw e;log.push('Groq '+m+': '+e.message);if(e.status===401)break}}throw new HErr(0,'Groq olmadı')}
  if(p==='openrouter'){const ms=(getKeys().openrouterModel?[getKeys().openrouterModel]:await orModels(vis)).slice(0,3);if(!ms.length)throw new HErr(0,vis?'ücretsiz görsel model yok':'ücretsiz model yok');
    for(const m of ms){try{return {v:await oaChat('https://openrouter.ai/api/v1/chat/completions',key,m,prompt,imgs,signal,{'X-Title':'Makoc'}),m}}catch(e){if(e&&e.code==='cancelled')throw e;
      log.push('OpenRouter '+m+': '+e.message+(/data policy|privacy/i.test(e.message)?' — OpenRouter ayarlarında (Privacy) ücretsiz modellere izin ver':''));if(e.status===401)break}}throw new HErr(0,'OpenRouter olmadı')}
  if(p==='openai'){const m=getKeys().openaiModel||'gpt-4.1-mini';return {v:await oaChat('https://api.openai.com/v1/chat/completions',key,m,prompt,imgs,signal),m}}}
const AI={
  limits:async()=>{const k=getKeys();return PROV.some(([p])=>k[p])?{images:{maxCount:5,maxInputBytes:4e6,mediaTypes:['image/jpeg','image/png','image/webp']},modelTiers:['default','complex']}:{}},
  json:async(prompt,o)=>{o=o||{};const k=getKeys(),imgs=[];for(const b of [].concat(o.images||[]))imgs.push(await b64(b));const log=[];
    for(const [p,name] of PROV){if(!k[p])continue;try{const r=await runProv(p,k[p],prompt,imgs,o.signal,log);if(r.v&&typeof r.v==='object'){r.v.__by=name+' ('+r.m+')';return r.v}}
      catch(e){if(e&&e.code==='cancelled')throw e;log.push(name+': '+(e&&e.message||e))}}
    const err=new Error(log.join(' · '));err.code='all_failed';throw err},
  test:async p=>{const k=getKeys()[p];if(!k)return 'anahtar yok';try{const ms=p==='gemini'?await gemModels(k):p==='groq'?await groqModels(k,false):p==='openrouter'?await orModels(false):null;
    if(p==='openrouter'){await req('https://openrouter.ai/api/v1/key',{headers:{Authorization:'Bearer '+k}})}
    if(p==='openai'){await req('https://api.openai.com/v1/models',{headers:{Authorization:'Bearer '+k}});return 'anahtar geçerli'}
    if(p==='gemini')return ms&&ms.length?'hazır · '+ms.slice(0,2).join(', '):'anahtar geçerli ama uygun model bulunamadı';
    const vs=p==='groq'?await groqModels(k,true):await orModels(true);
    return ms&&ms.length?'hazır · '+ms[0]+(vs.length?' · görsel: '+vs[0]:' · fotoğraf okuyan model yok (PDF karneler yine okunur)'):'anahtar geçerli ama uygun model bulunamadı'}catch(e){return 'hata: '+e.message}}};
window.AI=AI;window.AIT={gemModels,groqModels,orModels,req};
window.claude={use:async n=>{
  if(n==='user'){const f=await fb();return f&&f.user?{id:async()=>f.user.uid}:null}
  if(n==='db'){const f=await fb();if(!f||!f.user)return null;const {F,db}=f;
    return {collection:p=>{const pr=p.split('/'),uid=pr[2],sub=pr[3]==='_y'?'yedek':pr[3]==='_d'?'deneme':pr[3]==='_k'?'kaynak':'gorevler',c=F.collection(db,'users',uid,sub);
      const wrap=s=>({docs:s.docs.map(d=>({id:d.id,data:()=>d.data()}))});
      return {get:async()=>wrap(await Meter.read(F.getDocs(c))),
        /* yalnızca belirli bir zamandan sonra değişen görevler (uygulamaya geri dönünce hafif yenileme) */
        since:async u=>wrap(await Meter.read(F.getDocs(F.query(c,F.where('u','>',u))))),
        doc:id=>{const r=F.doc(c,id);return {set:v=>Meter.write(F.setDoc(r,v)),delete:()=>Meter.write(F.deleteDoc(r),'remove'),
          /* sunucudan oku (çevrimdışıysa hata verir; böylece eski önbellekle karar verilmez) */
          get:async()=>{const x=await Meter.read(F.getDocFromServer(r));return {exists:x.exists(),data:()=>x.data()}}}}}}}}
  if(n==='downloads')return {save:async({filename,data})=>{const b=data instanceof Blob?data:new Blob([data],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}}
  if(n==='sample')return AI;
  return null}};
/* ---- ayarlar kutuları ---- */
window.PWA_BOXES=()=>{const k=getKeys();return '<div class="box" id="instbox"><h3>Uygulama olarak yükle</h3><div id="instin"></div></div><div class="box" id="acbox"><h3>Hesap ve eşitleme</h3><p class="hint" style="margin:0" id="acst">Kontrol ediliyor…</p><div class="row" id="acbtns"></div>'+
  '<details><summary class="hint">Firebase ayarı</summary><p class="hint">Firebase konsolundaki firebaseConfig kodunu yapıştır.</p><textarea id="fbcfg" rows="5" style="width:100%;font:inherit;font-size:.8rem;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--ink)">'+(cfg?JSON.stringify(cfg,null,1).replace(/</g,'&lt;'):'')+'</textarea><div class="row"><button class="btn sm" id="fbsave">Kaydet</button>'+(cfg&&!FB_EMBED?'<button class="btn sm" id="fbclear">Kaldır</button>':'')+'</div></details></div>'+
  '<div class="box" id="aibox"><h3>Yapay zekâ</h3><p class="hint" style="margin:0">Karne ve kitap içindekileri okumak için kullanılır. Anahtarlar bu cihazda ve Google ile giriş yaptıysan hesabında saklanır; böylece giriş yaptığın her cihaza kendiliğinden gelir. Sırayla denenir: biri kotasını doldurursa ya da hata verirse sıradakine geçilir.</p>'+
  PROV.map(([p,n],i)=>'<label class="aik"><span>'+(i+1)+'. '+n+(p==='openai'?' <small>(ücretli)</small>':'')+'</span><input type="password" autocomplete="off" data-aik="'+p+'" value="'+(k[p]||'').replace(/"/g,'&quot;')+'" placeholder="API anahtarı"><button class="btn sm" data-ait="'+p+'">Test</button><small class="hint" data-aires="'+p+'"></small></label>').join('')+
  '<details><summary class="hint">Model seçimi (isteğe bağlı)</summary><p class="hint">Boş bırakırsan en iyi ücretsiz model otomatik seçilir.</p>'+PROV.map(([p,n])=>'<label class="aik"><span>'+n+' modeli</span><input type="text" data-aim="'+p+'Model" value="'+(k[p+'Model']||'').replace(/"/g,'&quot;')+'" placeholder="otomatik"></label>').join('')+'</details></div>'};
window.PWA_WIRE=()=>{PWA_INST_FILL();
  const st=$('acst'),bt=$('acbtns');
  if(!cfg){st.textContent='Eşitleme kapalı: veriler sadece bu cihazda. Açmak için aşağıya Firebase ayarını yapıştır.'}
  else fb().then(f=>{if(!f){st.textContent='Firebase\'e bağlanılamadı (internet yok ya da ayar hatalı). Veriler bu cihazda saklanıyor.';return}
    if(f.user){st.textContent='Giriş yapıldı: '+(f.user.email||'')+' · tablet ve telefon eşitleniyor.';bt.innerHTML='<button class="btn sm" id="fbout">Çıkış yap</button>';$('fbout').onclick=()=>FBLOGOUT()}
    else{st.textContent='Eşitleme için Google hesabınla giriş yap (iki cihazda da aynı hesap).';bt.innerHTML='<button class="btn sm primary" id="fbin">Google ile giriş yap</button>';$('fbin').onclick=()=>FBLOGIN().catch(e=>toast('Giriş olmadı: '+(e.code||e.message)))}});
  $('fbsave').onclick=()=>{let t=$('fbcfg').value.trim();if(!t)return;try{t=t.replace(/^[^{]*/,'').replace(/;?\s*$/,'');const o=Function('return ('+t+')')();if(!o.apiKey||!o.projectId)throw 0;FBSET(o)}catch(e){toast('Bu bir firebaseConfig değil')}};
  if($('fbclear'))$('fbclear').onclick=()=>FBSET(null);
  document.querySelectorAll('[data-aik],[data-aim]').forEach(i=>i.onchange=()=>{const k=getKeys();k[i.dataset.aik||i.dataset.aim]=i.value.trim();AISET(k);AI.limits().then(l=>{window.SLIM_SET&&SLIM_SET(l)});toast('Kaydedildi')});
  document.querySelectorAll('[data-ait]').forEach(b=>b.onclick=async()=>{const p=b.dataset.ait,o=document.querySelector('[data-aires="'+p+'"]');o.textContent='deneniyor…';o.textContent=await AI.test(p)});
};
})();
