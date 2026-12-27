// Kitaplığım ekranı. Seçim S.kit içinde durur; Program kur ve yapay zekâya giden metin aynı listeyi kullanır.
const Library=(()=>{
  const KINDS=[['sb','Soru bankası','soru bankası'],['video','Video','video listesi'],['den','Deneme','deneme kitabı']];
  const group=s=>s.exam+' '+s.ders,rank=g=>{const i=GORD.indexOf(g);return i<0?99:i};
  const all=()=>SRC.filter(s=>!s.hidden&&s.items.length);
  const mine=()=>{const U=usedSrc();return all().filter(s=>isMine(s,U))};
  const groups=L=>[...L.reduce((m,s)=>m.set(group(s),[...(m.get(group(s))||[]),s]),new Map())].sort((a,b)=>rank(a[0])-rank(b[0])||a[0].localeCompare(b[0],'tr'));
  const summary=(L=mine())=>KINDS.map(([k,,word])=>[L.filter(s=>s.type===k).length,word]).filter(x=>x[0]).map(x=>x.join(' ')).join(', ');
  const chips=(id,L,on)=>'<div class="pft" id="'+id+'" role="group" aria-label="Kaynak türü">'+[['all','Tümü'],...KINDS].map(([k,l])=>'<button type="button" data-f="'+k+'" aria-pressed="'+(on===k)+'">'+l+' <span class="num">'+(k==='all'?L.length:L.filter(s=>s.type===k).length)+'</span></button>').join('')+'</div>';
  let ft='all',back=false,P=null;

  /* ---------- Ekran: İlerleme → Kitaplığım ---------- */
  function open(fromProgram){
    closeSheet();pvInit();back=!!fromProgram;ft='all';
    view='prog';PV.tab='kit';PV.src=PV.g=null;pvSave();render();scrollTo({top:0});
  }
  const leave=()=>{back=false};
  function row(o){
    const s=o.s,done=o.n&&o.nd>=o.n&&!campaignOpen(s);
    return '<div class="ktr" style="--dc:'+dcolor(group(s))+'">'+kstBtn(s,true)+'<button type="button" class="ktb" data-src="'+esc(s.id)+'"><span class="ktn"><b>'+esc(s.name)+'</b><span class="m">'+
      esc(TYPEL[s.type]+' · '+(done?'bitti':o.nd?o.nd+'/'+o.n+' '+o.unit:o.n+' '+o.unit+(o.np?' · '+o.np+' planlı':' · başlanmadı')))+'</span>'+(o.nd||o.np?sbar(o.p,o.pp):'')+'</span><span class="m num">'+(o.nd?'%'+Math.round(o.p*100):'')+'</span><span class="chev" aria-hidden="true">›</span></button></div>';
  }
  function draw(st,dd){
    const L=mine(),RM=resMap(),order={video:0,sb:1,den:2};
    if(ft!=='all'&&!L.some(s=>s.type===ft))ft='all';
    const G=groups(L.filter(s=>ft==='all'||s.type===ft));
    $('progview').innerHTML='<div class="pv">'+progHead()+
      (back?'<div class="ktback"><span>Seçimin bitince programa devam et.</span><button type="button" class="btn sm primary" id="kt-back">Program kur’a dön</button></div>':'')+
      (mkEnabled('home')?'<div class="mk-library"><button type="button" class="btn sm primary" id="kt-add">'+Visual.icon('plus')+' Kaynak seç</button>'+mkButton('books','pdf','PDF kitaplığı')+'</div>':
      '<div class="src-actions"><h3 class="psec">Kitaplığım <span class="m num">'+L.length+'</span></h3><button type="button" class="btn sm" id="kt-add">+ Kaynak seç</button></div>')+
      (L.length?'<p class="hint ktinfo">Programın bu kaynaklarla hazırlanır. Listeden çıkarmak için yıldıza dokun.</p>'+chips('kt-ft',L,ft)+
        G.map(([g,a])=>'<section class="box ktg"><h3><i class="dsw" style="--dc:'+dcolor(g)+'"></i>'+esc(g)+' <span class="m num">'+a.length+'</span></h3>'+
          a.map(s=>srcStat(s,st,dd,RM)).sort((x,y)=>(x.nd>=x.n)-(y.nd>=y.n)||order[x.s.type]-order[y.s.type]||(y.last>x.last?1:y.last<x.last?-1:0)).map(row).join('')+'</section>').join('')
        :'<div class="empty"><b>Kitaplığın boş</b><br>Kullandığın kitapları ve video listelerini seç. Program yalnızca onlardan hazırlanır.</div>')+
      '</div>';
    wireHead();
    $('kt-add').onclick=pick;
    if($('kt-back'))$('kt-back').onclick=()=>{back=false;view='cal';cur=today;weekStart=monday(today);render();scrollTo({top:0});DayBuild.resume()};
    if($('kt-ft'))$('kt-ft').onclick=e=>{const b=e.target.closest('button');if(b){ft=b.dataset.f;renderProg()}};
    $('progview').querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{PV.src=b.dataset.src;render();scrollTo({top:0})});
    $('progview').querySelectorAll('.kst').forEach(b=>b.onclick=()=>{
      const old=S.kit,s=SRC.find(x=>x.id===b.dataset.kit),y=scrollY;
      kitSet(s.id,false);renderProg();scrollTo({top:y});
      toast('Kitaplığından çıkarıldı',()=>{S.kit=old;saveSettings();render()});
    });
  }

  /* ---------- Kaynak seçme ---------- */
  function pick(){
    P={q:'',ft,open:new Set()};
    coachSheet('Kitaplığına kaynak seç','<div class="ktp"><div class="srch" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="kt-q" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Kitap, yayın ya da ders ara" aria-label="Kaynak ara"></div>'+
      chips('kt-pf',all(),P.ft)+'<div id="kt-list"></div><button type="button" class="kpmore" id="kt-new">Listede yok, yeni kaynak ekle</button></div>','<button type="button" class="btn primary" id="kt-ok">Tamam</button>');
    $('kt-q').oninput=e=>{P.q=e.target.value;list()};
    $('kt-q').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
    $('kt-pf').onclick=e=>{const b=e.target.closest('button');if(!b)return;P.ft=b.dataset.f;$('kt-pf').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));list()};
    $('kt-new').onclick=()=>openSrcWiz({type:P.ft==='all'?'sb':P.ft,g:null,name:P.q.trim()});
    $('kt-ok').onclick=closeSheet;
    list();
  }
  function list(){
    const U=usedSrc(),qs=trN(P.q).split(' ').filter(Boolean),L=all().filter(s=>(P.ft==='all'||s.type===P.ft)&&(!qs.length||(h=>qs.every(w=>h.includes(w)))(srcHay(s))));
    const count=a=>a.filter(s=>isMine(s,U)).length,tag=a=>(n=>n?n+' seçili · '+a.length:String(a.length))(count(a));
    $('kt-list').innerHTML=groups(L).map(([g,a])=>'<details class="ktd" data-g="'+esc(g)+'"'+(qs.length||P.open.has(g)?' open':'')+'><summary><i class="dsw" style="--dc:'+dcolor(g)+'"></i><b>'+esc(g)+'</b><span class="m num">'+tag(a)+'</span></summary>'+
      a.map(s=>'<button type="button" class="ktc" data-id="'+esc(s.id)+'" aria-pressed="'+isMine(s,U)+'"><span class="kst" aria-hidden="true">'+STAR+'</span><span class="ktn"><b>'+esc(s.name)+'</b><span class="m">'+esc(TYPEL[s.type]+' · '+s.items.length+' '+({video:'video',den:'deneme'}[s.type]||'test'))+'</span></span></button>').join('')+'</details>').join('')||
      '<p class="hint">“'+esc(P.q.trim())+'” için kaynak bulunamadı.</p>';
    $('kt-list').querySelectorAll('.ktd').forEach(d=>d.ontoggle=()=>{if(trN(P.q))return;if(d.open)P.open.add(d.dataset.g);else P.open.delete(d.dataset.g)});
    $('kt-list').querySelectorAll('.ktc').forEach(b=>b.onclick=()=>{
      const on=b.getAttribute('aria-pressed')!=='true',d=b.closest('.ktd');
      kitSet(b.dataset.id,on);b.setAttribute('aria-pressed',on);
      const n=d.querySelectorAll('.ktc[aria-pressed=true]').length,total=d.querySelectorAll('.ktc').length;
      d.querySelector('summary .m').textContent=n?n+' seçili · '+total:String(total);
      renderProg();
    });
  }
  return {open,leave,draw,mine,summary};
})();
