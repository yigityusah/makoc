// A ve B taslakları cihazda saklanır. Kullanıcı isterse hesabıyla eşitler.
let mkOwner='local';
function mkDrafts(week){
  const key=LS+'-week3-'+mkOwner+'-'+week;
  let store={active:'A',A:{},B:{}};
  try{const x=JSON.parse(localStorage.getItem(key));if(x&&['A','B'].includes(x.active)&&x.A&&x.B)store=x}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(store));return true}catch{return false}};
  const read=()=>store[store.active];
  return {read,save,store,write(value){store[store.active]=value;return save()}};
}
function mkPoolImport(week,assignments){
  const data=mkDrafts(week),st=itemStatus(null,true),unique=new Map();
  for(const x of assignments){
    const it=ITEM[x.ref];if(!it||it.src.hidden||x.date<today||monday(x.date)!==week||st[x.ref]?.plan||st[x.ref]?.done)continue;
    unique.set(x.ref,{ref:x.ref,date:x.date,speed:it.src.type==='video'?parVideoSpeed(x.speed):0});
  }
  if(!unique.size)return toast('Havuza aktarılabilecek yeni çalışma yok.');
  const old=data.store.B;
  if(old.picks?.length&&!confirm('B taslağındaki seçimler yapay zekâ önerisiyle değişsin mi? A taslağın ve takvimin korunur.'))return;
  data.store.active='B';
  if(!data.write({ai:[...unique.values()],picks:[...unique.values()].map(x=>['ref:'+x.ref,[x.date]])}))return toast('Taslak kaydedilemedi. Cihazın boş alanını kontrol et.');
  mkPool(week);
}

// İki cihaz değişiklik yaptıysa iki kopya da açık bir tercih yapılana kadar korunur.
// Dizi içindeki diziler nedeniyle Firestore belgesinde JSON metni saklanır.
function mkValidDrafts(s,week){
  const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&monday(d)===week;
  const key=k=>typeof k==='string'&&k.length<512&&!['__proto__','constructor','prototype'].includes(k);
  const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const valid=v=>record(v)&&Array.isArray(v.picks||[])&&(v.picks||[]).every(x=>
    Array.isArray(x)&&key(x[0])&&Array.isArray(x[1])&&x[1].length<=7&&new Set(x[1]).size===x[1].length&&x[1].every(date))&&
    (v.locks||[]).every(date)&&(v.carry||[]).every(key)&&(v.ai||[]).every(x=>key(x.ref)&&Number.isFinite(x.speed))&&
    Object.entries(v.capacities||{}).every(([d,m])=>date(d)&&Number.isInteger(m)&&m>=0&&m<=1440)&&
    Object.entries(v.times||{}).every(([k,m])=>key(k)&&Number.isFinite(m)&&m>=0);
  try{return ['A','B'].includes(s.active)&&valid(s.A)&&valid(s.B)}catch{return false}
}
async function mkSyncWeek(week,direction,ask=confirm){
  const owner=mkOwner,local=mkDrafts(week),raw=JSON.stringify(local.store);
  const f=await window.FB?.();
  const same=()=>owner!=='local'&&mkOwner===owner&&f?.auth?.currentUser?.uid===owner;
  if(!same())throw Error('Taslak eşitlemek için aynı Google hesabıyla giriş yap.');
  const ref=f.F.doc(f.db,'users',owner,'haftalar',week);
  const snap=await Meter.read(f.F.getDocFromServer(ref));
  const remote=snap.exists()?snap.data():null;
  if(!same())throw Error('Hesap değişti. Havuzu yeniden aç.');
  const current=()=>raw===JSON.stringify(mkDrafts(week).store)&&same();
  const retry='Taslak değişti. Yeniden eşitle.';
  if(!current())throw Error(retry);
  if(remote?.payload===raw)return 'İki taslak da güncel.';
  const received=remote?JSON.parse(remote.payload):null;
  if(remote&&!mkValidDrafts(received,week))throw Error('Hesaptaki taslak biçimi uyumsuz.');
  const info=s=>['A','B'].map(k=>{
    const p=s[k].picks||[];
    return k+' · '+p.length+' seçim, '+fmt(p.reduce((n,[id,ds])=>n+(s[k].times?.[id]||0)*Math.max(1,ds.length),0));
  }).join(' / ');
  const tag=trDate(week)+'\nCihaz · '+info(local.store)+(received?'\nHesap · '+info(received):'')+'\n\nA ve B taslakları, gün kilitleri ve süreler';
  if(direction==='pull'){
    if(!remote)throw Error('Hesabında bu hafta için kayıtlı taslak yok.');
    if(!ask(tag+' bu cihazdaki kopyaların yerine alınsın mı?'))return '';
    if(!current())throw Error(retry);
    Object.assign(local.store,{active:received.active,A:received.A,B:received.B});
    if(!local.save())throw Error('Cihaza kaydedilemedi.');
    return 'Taslaklar hesaptan alındı.';
  }
  if(direction!=='push'||!mkValidDrafts(local.store,week)||new TextEncoder().encode(raw).length>900000)throw Error('Taslak boyutunu ve günleri kontrol et.');
  if(!ask(tag+(remote?' hesabındaki diğer kopyaların üzerine yazılsın mı?':' hesabına kaydedilsin mi?')))return '';
  await Meter.write(f.F.runTransaction(f.db,async tx=>{
    const latest=await Meter.read(tx.get(ref));
    if(!current()||latest.exists()!==!!remote||(remote&&latest.data().payload!==remote.payload))throw Error(retry);
    tx.set(ref,{payload:raw,updated:f.F.serverTimestamp()});
  }));
  return 'İki taslak da hesabına kaydedildi.';
}
