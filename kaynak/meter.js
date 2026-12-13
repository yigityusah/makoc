/* SDK isteklerinin cihazdaki tahmini. Sayaç için sunucuya istek gönderilmez. */
const Meter=window.Meter=(()=>{
  const fields=[['read','Okuma',50000],['write','Yazma',20000],['remove','Silme',20000]];
  const key='mk-firestore-'+(cfg?.projectId||'local');
  const pacific=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
  let timer,cache;
  function current(){
    const day=pacific.format(new Date());
    let state=cache;
    try{state=JSON.parse(localStorage.getItem(key))||cache}catch{}
    return state?.day===day?state:{day,read:0,write:0,remove:0};
  }
  function display(){
    const root=document.getElementById('mk-quota');
    if(!root||!cfg)return;
    const counts=current(),fmt=n=>Number(n).toLocaleString('tr-TR');
    root.innerHTML=`<section class="box"><h3>Firebase · Firestore kotası</h3>
      <p class="hint">Bu tarayıcıda bugün yapılan tahmini işlemler ve ücretsiz günlük sınırlar</p>
      ${fields.map(([k,name,limit])=>{
        const n=Math.max(0,Number(counts[k])||0);
        return `<label class="${n>=limit*.8?'high':''}"><span>${name} <b>${fmt(n)} / ${fmt(limit)}</b></span><progress max="${limit}" value="${Math.min(n,limit)}"></progress></label>`;
      }).join('')}
      ${fields.some(([k,,limit])=>counts[k]>=limit*.8)?'<strong>Ücretsiz sınırın %80’ine ulaşıldı. Eşitleme durumunu kontrol et.</strong>':''}
      <p class="hint">Gün Pasifik saatine göre gece yarısında yenilenir. Sayaç güncellemeden itibaren bu tarayıcıda görülen işlemleri sayar. Diğer cihazlar, bağlantı tekrarları ve sunucu sayımı nedeniyle toplam değişebilir.</p>
      <p class="hint">Proje için ücretsiz depolama 1 GiB, aylık veri çıkışı 10 GiB. Makonu fotoğrafları Firebase’e yüklenmez.</p>
      <a href="https://console.firebase.google.com/project/${encodeURIComponent(cfg.projectId)}/firestore/usage" target="_blank" rel="noopener noreferrer">Firebase’de proje kullanımını aç</a>
    </section>`;
  }
  function record(k,n){
    if(!cfg)return;
    const state=current();state[k]=(+state[k]||0)+n;cache=state;
    try{localStorage.setItem(key,JSON.stringify(state))}catch{}
    if(document.getElementById('mk-quota')){clearTimeout(timer);timer=setTimeout(display,150)}
  }
  // Önbellekten dönen sorgular hariç. Boş sorgu da bir okuma sayılır.
  async function read(request){
    const snap=await request;
    if(!snap.metadata?.fromCache)record('read',Math.max(1,snap.size||1));
    return snap;
  }
  async function write(request,kind='write'){
    const result=await request;record(kind,1);return result;
  }
  return {read,write,display};
})();
