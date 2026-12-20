// İki alternatif ve günlük kilitler bu cihazda, hesaba ve haftaya özel saklanır.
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
