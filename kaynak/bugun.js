// Bugünü kur. Geride kalanlar, haftalık ders hedefleri ve bugünkü süreden tek liste çıkarır.
// Aynı liste bir yapay zekâ sohbetinden de gelebilir: metni kopyala, cevabı yapıştır. İkisi de onaydan sonra yazılır.
const DayBuild=(()=>{
  const BACK=14,STEP=30,CHUNK=45,MARK='MAKOÇ GÜN VERİSİ';
  const key=()=>LS+'-bugun';
  let V=null;
  const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
  const idx=r=>+String(r).split('#').pop(),sid=r=>String(r).slice(0,String(r).lastIndexOf('#'));
  const isOff=()=>wdN(today)===+(S.off??6);
  const worked=()=>sum(Object.values(T),t=>StudyWeek.workedOn(t)===today?StudyWeek.work(t):0);

  /* ---------- Kayıtlı kurulumlar (geri alma) ---------- */
  function store(){try{const v=JSON.parse(localStorage.getItem(key())||'{}');return {log:Array.isArray(v.log)?v.log:[],ui:v.ui||null,used:v.used||''}}catch(e){return {log:[],ui:null,used:''}}}
  function keep(v){try{localStorage.setItem(key(),JSON.stringify(v))}catch(e){}}
  const tail=t=>String(t).trim().slice(-300); // Uygulanmış cevap panoda kaldıysa ikinci kez kendiliğinden açılmasın.
  const last=()=>store().log.filter(r=>r.day===today).pop()||null;
  // Sıra ve eşitleme zamanı dışında görevde ne değişirse kullanıcı dokunmuş sayılır.
  const sig=t=>JSON.stringify([t.date,!!t.done,+t.pact||0,t.actual??null,t.seen||[],+t.dk||0,t.refs||[],t.title||'',t.note||'',t.res||null]);

  /* ---------- Ortalama ve haftalık ihtiyaç ---------- */
  function average(days=28){
    const from=addD(today,-days),by={};let first='';
    for(const t of Object.values(T)){const d=StudyWeek.workedOn(t),m=StudyWeek.work(t);
      if(!(m>0)||!d||d>=today||d<from)continue;
      by[d]=(by[d]||0)+m;if(!first||d<first)first=d}
    const n=Object.keys(by).length,total=sum(Object.values(by),m=>m),span=first?Math.round((parse(today)-parse(first))/864e5):0;
    return {total,worked:n,span,perDay:span?total/span:0,perWorked:n?total/n:0};
  }
  function needs(){
    const start=monday(today),end=addD(start,6),tasks=Object.values(T),now=StudyWeek.summary(tasks,start).by,
      prev=[-7,-14,-21,-28].map(n=>StudyWeek.summary(tasks,addD(start,n))).filter(w=>w.total>0);
    const goals=Object.keys(S.weekTargets||{}).filter(g=>StudyWeek.goal(g,start)>0),hasGoal=!!goals.length;
    const out={},row=g=>out[g]??={g,target:0,done:now[g]?.d||0,later:0,avg:prev.length?sum(prev,w=>w.by[g]?.d||0)/prev.length:0};
    uniq([...goals,...aixGroups(),...Object.keys(now)]).filter(g=>g&&g!=='Diğer').forEach(row);
    for(const t of tasks)if(!t.done&&t.date>today&&t.date<=end&&out[dkey(t)])out[dkey(t)].later+=remDk(t);
    for(const n of Object.values(out))n.target=hasGoal?StudyWeek.goal(n.g,start):n.avg;
    return {by:out,hasGoal};
  }

  /* ---------- Aday görevler ---------- */
  function pool(){
    const now=dayTasks(today).filter(t=>!t.done),live=t=>t.pp&&S.plans?.[t.pp];
    return {
      fixed:now.filter(coachFixed),mine:now.filter(t=>!coachFixed(t)),
      late:Object.values(T).filter(t=>!t.done&&!t.rid&&!live(t)&&!ignored(t)&&t.date<today&&t.date>=addD(today,-BACK)&&
        !(t.seriesDays?.length&&Object.values(T).some(x=>x!==t&&x.date===today&&sameTaskSeries(t,x))))
        .sort((a,b)=>a.date.localeCompare(b.date)||(a.order??0)-(b.order??0))};
  }
  // Bir kaynağın takvimde olmayan sıradakileri. Daha önceki bir öğe ileri tarihteyse veya bekliyorsa arkası önerilmez.
  function upcoming(s,st,waiting){
    const out=[];
    for(const it of soloItems(s)){
      const x=st[it.k];if(x?.done)continue;
      if(x?.plan){if(x.plan>today||waiting?.has(it.k))break;continue}
      out.push(it);if(out.length>=12)break;
    }
    return out;
  }
  const topics=r=>{const it=ITEM[r];return it?(MK[it.src.exam+' '+it.src.ders]?.[it.konu]||[]):[]};
  const openRefs=t=>(t.refs||[]).filter(r=>ITEM[r]&&!t.seen?.includes(r));
  // u bitmeden t başlamasın: aynı kaynakta önceki öğe ya da aynı konunun videosu.
  function before(u,t){
    const a=openRefs(u),b=openRefs(t);if(!a.length||!b.length)return false;
    if(sid(a[0])===sid(b[0]))return Math.min(...a.map(idx))<Math.min(...b.map(idx));
    return u.cat==='video'&&t.cat==='sb'&&dkey(u)===dkey(t)&&b.some(r=>topics(r).some(j=>a.some(q=>topics(q).includes(j))));
  }
  const range=its=>its.length>1?its[0].ad+' – '+its[its.length-1].ad:its[0]?.ad||'';
  const taskRow=(t,why='')=>({id:t.id,sub:t.cat==='den'?'':range(openRefs(t).map(r=>ITEM[r])),t,g:dkey(t),cat:t.cat,min:remDk(t),name:t.title||CATS[t.cat],src:t.kaynak||'',n:openRefs(t).length,why});
  const itemRow=(its,why='')=>{const s=its[0].src;return {id:its[0].k,its,g:s.exam+' '+s.ders,cat:s.type,src:s.name,min:Math.max(1,Math.round(sum(its,itemMinS))),
    name:s.type==='den'?its[0].ad:its[0].konu||its[0].ad,n:its.length,sub:s.type==='den'?'':range(its),why}};
  const acts=rows=>rows.flatMap(r=>r.its?r.its.map(it=>({ref:it.k,date:r.to||today,minutes:itemMinS(it)})):[{move:r.id,date:r.to||today,minutes:r.min}]);
  const check=(rows,drop)=>checkCoachPlan(acts(rows),0,{drop,limit:false}).problems;

  function whyTask(t,acc,miss){
    if(t.date<today)return nice(t.date)+' gününden kaldı'+(parUntouched(t)?'':' · yarım');
    if(coachFixed(t))return t.rid?'Rutin':t.pp?'Canlı plan':parUntouched(t)?'Sabit':'Yarım';
    const p=coachPriority(t,acc,miss);return p.tier===4?'Bugün planlı':p.why[0].toLocaleUpperCase('tr')+p.why.slice(1);
  }

  /* ---------- Makoç'un önerisi ---------- */
  function suggest(min,{late,fresh}){
    const P=pool(),N=needs(),acc=accMap(),miss=missMap(),used=usedSrc(),picked={},rows=[];
    let left=min-sum(P.fixed,remDk);
    const ratio=g=>{const n=N.by[g];return n?.target?(n.target-n.done-n.later-(picked[g]||0))/n.target:0};
    P.fixed.forEach(t=>{picked[dkey(t)]=(picked[dkey(t)]||0)+remDk(t)});
    const take=r=>{rows.push(r);left-=r.min;picked[r.g]=(picked[r.g]||0)+r.min};
    const tier=t=>t.rev?1:t.date<today||postponed(t)?2:coachPriority(t,acc,miss).tier;
    const pend=[...(late?P.late:[]),...P.mine].map(t=>({...taskRow(t,whyTask(t,acc,miss)),tier:tier(t)}));
    for(;;){
      const ok=pend.filter(o=>o.min<=left&&!pend.some(u=>u!==o&&before(u.t,o.t)));
      if(!ok.length)break;
      ok.sort((a,b)=>a.tier-b.tier||ratio(b.g)-ratio(a.g)||a.t.date.localeCompare(b.t.date)||(a.t.order??0)-(b.t.order??0));
      take(ok[0]);pend.splice(pend.indexOf(ok[0]),1);
    }
    if(fresh)addFresh();
    return {rows,out:pend.filter(o=>o.t.date===today),wait:pend.filter(o=>o.t.date<today),fixed:P.fixed.map(t=>taskRow(t,whyTask(t,acc,miss)))};

    function addFresh(){
      const st=itemStatus(null,true),waiting=new Set(pend.flatMap(o=>openRefs(o.t))),drop=pend.filter(o=>o.t.date===today).map(o=>o.id),dd=doneDates();
      const lib={},dead=new Set(),count={};
      for(const g of Object.keys(N.by))lib[g]=StudyWeek.library(g,SRC,used).selected.filter(s=>!plansOn([s.id]).length).map(s=>{
        const ks=s.items.map((_,i)=>dd[s.id+'#'+i]).filter(Boolean).sort();
        return {s,q:upcoming(s,st,waiting),last:ks.pop()||''}});
      let bad=check(rows,drop).length;
      for(let guard=0;guard<40&&left>=5;guard++){
        const g=Object.keys(lib).filter(g=>!dead.has(g)&&ratio(g)>0).sort((a,b)=>ratio(b)-ratio(a))[0];
        if(!g)break;
        const opts=lib[g].filter(o=>o.q.length).sort((a,b)=>!a.last-!b.last||(count[a.s.id]||0)-(count[b.s.id]||0)||(a.s.type==='video')-(b.s.type==='video')||b.last.localeCompare(a.last));
        let done=false;
        for(const o of opts){
          const its=[];let m=0;
          for(const it of o.q){const x=itemMinS(it);
            if(m+x>left||its.length&&(it.konu!==its[0].konu||m+x>CHUNK))break;
            its.push(it);m+=x}
          if(!its.length)continue;
          const n=N.by[g],gap=n.target-n.done-n.later-(picked[g]||0);
          const r=itemRow(its,N.hasGoal?'Bu haftaki hedefe '+fmt(gap)+' var':'Son haftalardaki temponun '+fmt(gap)+' gerisindesin');
          const now=check([...rows,r],drop).length;
          if(now>bad)continue;
          bad=now;take(r);o.q.splice(0,its.length);count[o.s.id]=(count[o.s.id]||0)+1;done=true;break;
        }
        if(!done)dead.add(g);
      }
    }
  }

  /* ---------- Yapay zekâ cevabı ---------- */
  function readAnswer(text){
    const src=String(text||'').replace(/[“”„]/g,'"').replace(/\u00a0/g,' ');
    if(!src.trim())throw Error('Cevap boş.');
    if(src.includes(MARK))throw Error('Bu, senin gönderdiğin metin. Yapay zekânın cevabını kopyalayıp tekrar dene.');
    if(src.length>400000)throw Error('Metin çok uzun. Yalnızca son cevabı kopyala.');
    const hits=[...src.matchAll(/\{[^{}]*"isler"\s*:\s*\[[^\]]*\][^{}]*\}/g)];
    if(!hits.length)throw Error('Cevapta iş listesi bulunamadı. Cevabın tamamını, en alttaki kod kutusuyla birlikte kopyala.');
    let v;try{v=JSON.parse(hits.pop()[0].replace(/,\s*([\]}])/g,'$1'))}catch(e){throw Error('İş listesi yarım kalmış görünüyor. Cevabın tamamını kopyala.')}
    const codes=uniq(v.isler.filter(c=>typeof c==='string').map(c=>c.trim().replace(/^kod\s*[=:]\s*/i,'')).filter(Boolean));
    if(!codes.length)throw Error('Yapay zekâ hiç iş önermemiş.');
    if(codes.length>80)throw Error('Bir gün için çok fazla iş var. Yeni bir cevap iste.');
    return {codes,day:typeof v.gun==='string'?v.gun:''};
  }
  function fromAI(text){
    const {codes,day}=readAnswer(text),P=pool(),st=itemStatus(null,true),acc=accMap(),miss=missMap(),rows=[],bad=[];
    const own=new Map([...P.late,...P.mine].map(t=>[t.id,t])),fixed=new Set(P.fixed.map(t=>t.id));
    for(const c of codes){
      if(fixed.has(c))continue;
      if(own.has(c)){rows.push(taskRow(own.get(c),whyTask(own.get(c),acc,miss)));continue}
      const it=Object.hasOwn(ITEM,c)?ITEM[c]:null,t=Object.hasOwn(T,c)?T[c]:null;
      if(!it||it.src.hidden){bad.push({c,why:t?(t.done?'zaten bitti':'bugüne alınamıyor'):'Makoç’ta böyle bir kod yok',name:t?.title||c});continue}
      const x=st[c];
      if(x?.done||x?.plan){bad.push({c,why:x.done?'zaten bitti':nice(x.plan)+' gününde zaten var',name:it.src.name+' · '+it.ad});continue}
      const prev=rows[rows.length-1],p=prev?.its;
      if(p&&p[0].src===it.src&&p[0].konu===it.konu&&idx(c)===idx(p[p.length-1].k)+1&&it.src.type!=='den'&&prev.min+itemMinS(it)<=CHUNK+15)rows[rows.length-1]=itemRow([...p,it]);
      else rows.push(itemRow([it]));
    }
    const ids=new Set(rows.map(r=>r.id));
    return {rows,bad,day,out:P.mine.filter(t=>!ids.has(t.id)).map(t=>taskRow(t)),wait:P.late.filter(t=>!ids.has(t.id)).map(t=>taskRow(t)),fixed:P.fixed.map(t=>taskRow(t,whyTask(t,acc,miss)))};
  }

  /* ---------- Son hâl: önerilen liste + kullanıcının işaretleri ---------- */
  function final(plan,off){
    const inn=plan.rows.filter(r=>!off.has(r.id)),back=plan.out.filter(r=>off.has(r.id));
    const today_=[...inn,...back],leave=[...plan.rows.filter(r=>r.t&&r.t.date===today&&off.has(r.id)),...plan.out.filter(r=>!off.has(r.id))];
    const first=addD(today,1),end=addD(today,14),load=parExisting({start:first},end),limit=Math.round(S.target*60),drop=leave.map(r=>r.id),moves=[],stay=[];
    const all=Object.values(T);let bad=check(today_,drop);
    const days=Array.from({length:14},(_,i)=>addD(first,i)).filter(d=>wdN(d)!==+(S.off??6));
    for(const r of leave){
      const rest=drop.filter(id=>id!==r.id&&!moves.some(m=>m.id===id));
      const d=days.find(d=>(load[d]||0)+r.min<=limit&&!all.some(x=>x!==r.t&&(moves.find(m=>m.id===x.id)?.to||x.date)===d&&sameTaskSeries(r.t,x))&&
        check([...today_,...moves,{...r,to:d}],rest).length<=bad.length);
      if(d){load[d]=(load[d]||0)+r.min;moves.push({...r,to:d})}else stay.push(r);
    }
    // Kullanıcının kendi görevlerindeki eski eksikler değil, yalnızca bu listenin getirdiği sorunlar gösterilir.
    const own=today_.filter(r=>r.t).sort((a,b)=>a.t.date.localeCompare(b.t.date)||(a.t.order??0)-(b.t.order??0)),had=new Set(check(own,drop));
    return {rows:today_,moves,stay,warn:bad.filter(m=>!had.has(m)),min:sum(today_,r=>r.min)+sum(plan.fixed,r=>r.min)+sum(stay,r=>r.min)};
  }

  function apply(plan,f,src){
    const st=itemStatus(null,true);
    const stale=[...f.rows,...f.moves].some(r=>r.its?r.its.some(it=>st[it.k]?.done||st[it.k]?.plan):!T[r.id]||T[r.id].done||sig(T[r.id])!==sig(r.t));
    if(stale)return false;
    const back=[],made=[],save=t=>back.push({id:t.id,snap:clone(t)});
    const move=(t,d)=>{delete SPLITS[t.id];moveTo(t,d);if(SPLITS[t.id]){made.push({id:SPLITS[t.id].cid,of:t.id});delete SPLITS[t.id]}};
    for(const r of f.moves){const t=T[r.id];save(t);move(t,r.to)}
    const there=new Set(f.rows.map(r=>r.id));
    const base=Math.max(-1,...dayTasks(today).filter(t=>!there.has(t.id)).map(t=>t.order??0))+1;
    f.rows.forEach((r,i)=>{
      let t=T[r.id];
      if(r.its){const s=r.its[0].src;t=mkSrcTask(today,s.type,s,r.its);made.push({id:t.id})}
      else{save(t);if(t.date!==today)move(t,today)}
      t.order=base+i;put(t);
    });
    for(const x of [...back,...made])x.sig=sig(T[x.id]);
    const v=store();
    v.log=[...v.log.filter(r=>r.day===today),{day:today,at:new Date().toTimeString().slice(0,5),src,n:f.rows.length,min:f.min,back,made}].slice(-5);
    v.ui=null;if(src==='ai')v.used=tail(V.answer);keep(v);
    return true;
  }
  function undo(){
    const v=store(),r=v.log.filter(x=>x.day===today).pop();
    if(!r)return toast('Geri alınacak kurulum yok');
    v.log.splice(v.log.indexOf(r),1);keep(v);
    let kept=0;const same=x=>T[x.id]&&sig(T[x.id])===x.sig,parts=r.made.filter(m=>m.of);
    for(const m of r.made)if(!m.of){if(same(m))del(m.id);else if(T[m.id])kept++}
    for(const b of r.back){
      if(!same(b)){if(T[b.id])kept++;continue}
      parts.filter(p=>p.of===b.id&&T[p.id]).forEach(p=>del(p.id));
      put(b.snap);
    }
    closeSheet();render();buzz(12);
    toast('Kurulum geri alındı'+(kept?' · '+kept+' görev değiştiği için yerinde kaldı':''));
  }

  /* ---------- Yapay zekâya verilecek metin ---------- */
  function text(min,note=''){
    const L=[],P=x=>L.push(x),A=average(),A7=average(7),N=needs(),pl=pool(),acc=accMap(),miss=missMap(),dd=doneDates(),U=usedSrc(),st=itemStatus(null,true),GS=aixGroups();
    const WD=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'],yk=S.yks||YKS0,left=Math.round((parse(yk)-parse(today))/864e5),off=+(S.off??6);
    const fx=sum(pl.fixed,remDk),free=Math.max(0,min-fx);
    const line=(t,code)=>{const its=openRefs(t).map(r=>ITEM[r]),what=its.length?its.length+' '+(t.cat==='video'?'video':t.cat==='den'?'deneme':'test')+': '+(its.length>3?its[0].ad+' … '+its[its.length-1].ad:its.map(i=>i.ad).join('; ')):'';
      return '- '+[code?'kod='+t.id:'SABİT',dkey(t),CATS[t.cat],t.kaynak,t.title,what,fmt(remDk(t)),whyTask(t,acc,miss)].filter(Boolean).join(' · ')};
    P('Sen deneyimli bir YKS koçusun. Aşağıda Makoç adlı çalışma uygulamamdan aktardığım gerçek verilerim var. Bunlara bakarak yalnızca bugün ('+nice(today)+') için ne çalışacağımı seç ve sırala.');
    P('');P('Kurallar:');
    const R=['Bugün '+fmt(min)+' daha çalışabilirim.'+(fx?' Sabit görevlerim bunun '+fmt(fx)+' kadarını alıyor, sana '+fmt(free)+' kalıyor.':'')+' Seçtiğin işlerin toplamı '+fmt(free)+' süreyi geçmesin.',
      'Yalnızca aşağıda kodu verilen işleri seç. Kodları harfi harfine kullan, yeni kod veya iş uydurma.',
      'Her kaynakta “Sıradakiler” listesinin başından başla ve atlama yapma. Aynı kaynaktan geçmişten kalan iş varsa önce onu koy.',
      'Bir konunun testini, o konunun videosu izlenmeden koyma.',
      'Bu hafta ders hedefinin gerisinde kaldığım derslere, denemelerde çok yanlış veya boş yaptığım konulara ve sınavda çok soru çıkan konulara öncelik ver.',
      'Geçmişten kalan işlerin hepsini bugüne almak zorunda değilsin. Seçmediklerin sırada bekler.',
      '“Bugünkü görevlerim” bölümünden seçmediklerin sonraki uygun güne taşınır.',
      'Süreleri verideki tahminlerden al. Benim hızıma göre ayarlılar.'];
    if(isOff())R.push('Bugün haftalık telafi günüm. Kaynaklardan yeni iş ekleme, yalnızca kalan işleri ve denemeyi düşün.');
    if(note.trim())R.push('Bugün için notum: '+note.trim());
    R.forEach((x,i)=>P((i+1)+'. '+x));
    P('');P('Önce seçtiğin günü kısaca anlat: hangi iş, kaç dakika, neden. Sonra cevabının en sonuna aşağıdaki biçimde tek bir kod kutusu koy. Kodlar çalışacağım sırayla yazılsın, sabit görevleri yazma:');
    P('```json');P('{"makoc":"bugun","gun":"'+today+'","isler":["birinci işin kodu","ikinci işin kodu"]}');P('```');
    P('');P('=== '+MARK+' ===');
    P('Bugün: '+nice(today)+' '+parse(today).getFullYear()+' · YKS’ye '+left+' gün kaldı');
    P('Günlük hedefim: '+fmt(S.target*60)+' · haftalık telafi günüm: '+WD[off]+' · video hızım: '+String(S.speed).replace('.',',')+'x');
    if(A.worked){P('Son '+A.span+' günde ortalama günlük çalışmam: '+fmt(A.perDay)+' (çalıştığım '+A.worked+' günün ortalaması '+fmt(A.perWorked)+')');
      if(A7.worked&&A.span>7)P('Son 7 günde ortalama: '+fmt(A7.total/7))}
    else P('Henüz çalışma kaydım yok.');
    P('Bugün şu ana kadar çalıştığım: '+fmt(worked()));

    P('');P('## Bu hafta derslere ayırdığım süre');
    if(!N.hasGoal)P('Haftalık ders hedefi koymadım. Son haftaların ortalamasını kullan.');
    Object.values(N.by).filter(n=>n.target||n.done||n.avg).sort((a,b)=>b.target-a.target).forEach(n=>P('- '+n.g+': '+(N.hasGoal?'hedef '+(n.target?fmt(n.target):'yok')+', ':'')+'bu hafta yapılan '+fmt(n.done)+
      (n.later?', haftanın kalanında planlı '+fmt(n.later):'')+', son haftaların ortalaması '+fmt(n.avg)));

    const X=Object.values(D).filter(x=>x&&x.date).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
    P('');P('## Son '+(X.length>1?X.length+' ':'')+'genel denemem');if(!X.length)P('Kayıt yok.');
    X.forEach(x=>{const G=examGroups(x),e=Object.entries(G).map(([g,o])=>[g,o,netOf(o)]).filter(z=>z[2]!=null),w={};
      Object.entries(G).forEach(([g,o])=>Object.entries(o.k||{}).forEach(([k,v])=>{const n=(+v[0]||0)+(+v[1]||0);if(n){const q=g.replace(/^(TYT-AYT|TYT|AYT) /,'')+' '+DenTopics.parent(g,k);w[q]=(w[q]||0)+n}}));
      const top=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,8);
      P('- '+nice(x.date)+' · '+(x.exam||'')+' · '+(x.ad||'Deneme')+': toplam '+nfmt(sum(e,z=>z[2]))+' net ('+e.map(([g,o,n])=>g.replace(/^(TYT-AYT|TYT|AYT) /,'')+' '+nfmt(n)).join(', ')+')'+(top.length?' · yanlış/boş konular: '+top.map(([k,n])=>k+' '+n).join(', '):''))});
    const B=Object.values(T).filter(t=>t.cat==='den'&&t.done&&t.karne&&t.karne.d!=null).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
    if(B.length){P('');P('## Son '+(B.length>1?B.length+' ':'')+'branş denemem');B.forEach(t=>P('- '+nice(t.date)+' · '+dkey(t)+' · '+denT(t)+': '+nfmt(net(t.karne))+' net ('+(+t.karne.d||0)+' D, '+(+t.karne.y||0)+' Y, '+(+t.karne.b||0)+' B)'))}

    P('');P('## Bugünkü sabit görevlerim (yerinde kalacak)');pl.fixed.length?pl.fixed.forEach(t=>P(line(t))):P('Yok.');
    P('');P('## Bugünkü görevlerim');pl.mine.length?pl.mine.forEach(t=>P(line(t,1))):P('Yok.');
    P('');P('## Geçmişten kalan işler');pl.late.length?pl.late.forEach(t=>P(line(t,1))):P('Yok.');
    const soon=Object.values(T).filter(t=>!t.done&&t.date>today&&t.date<=addD(today,6)).sort((a,b)=>a.date.localeCompare(b.date)||(a.order??0)-(b.order??0));
    if(soon.length){P('');P('## Önümüzdeki 6 günde planlı olanlar (bilgi için, seçilemez)');soon.slice(0,40).forEach(t=>P('- '+[nice(t.date),dkey(t),t.kaynak,t.title,fmt(remDk(t))].filter(Boolean).join(' · ')))}

    P('');P('## Derslerim, kaynaklarım ve ilerlemem');
    const C={st,dd,RM:resMap(),MM:miss,AC:acc,U,tag:'kod=',want:true,next:(its,s)=>plansOn([s.id]).length?[]:upcoming(s,st).slice(0,6)};
    if(!GS.length)P('Kitaplığımda kaynak yok.');
    GS.forEach(g=>{P('');aixCourse(g,C,P);
      const f=StudyWeek.forecast(g,StudyWeek.library(g,SRC,U).selected,Object.values(T),st);
      if(f.at)P('Bu tempoyla bu dersin kaynakları yaklaşık '+nice(f.at)+' '+f.at.slice(0,4)+' tarihinde biter.')});
    P('');P('=== VERİLER BİTTİ ===');
    return L.join('\n');
  }

  /* ---------- Ekran ---------- */
  function card(){
    const el=$('kur');if(!el)return;
    el.hidden=cur!==today;if(el.hidden){el.innerHTML='';return}
    const r=last();
    el.innerHTML='<button type="button" class="kurb'+(r?' on':'')+'" id="kur-open">'+Visual.icon(r?'done':'spark')+'<span><b>'+(r?'Bugün kuruldu':'Bugünü kur')+'</b><small>'+
      (r?r.n+' iş · '+esc(r.at)+' · Yeniden kur veya geri al':'Sıradaki işlerini bugünkü sürene göre dizer')+'</small></span></button>';
    $('kur-open').onclick=open;
  }
  function open(){
    const ui=store().ui,again=ui?.day===today&&ui.tab==='ai',goal=Math.max(0,S.target*60-worked());
    V={tab:again?'ai':'makoc',min:again&&ui.min>0?ui.min:Math.round(goal/STEP)*STEP||STEP,late:true,fresh:!isOff(),note:again?ui.note||'':'',off:new Set(),ai:null,err:'',answer:''};
    draw();if(V.tab==='ai')auto();
  }
  const saveUI=()=>{const v=store();v.ui=V.tab==='ai'?{day:today,tab:'ai',min:V.min,note:V.note}:null;keep(v)};
  function rowsHtml(list,on,extra){
    return list.map(r=>'<label class="kr" style="--dc:'+dcolor(r.g)+'"><input type="checkbox" data-k="'+esc(r.id)+'"'+(on?' checked':'')+'><span><b>'+esc(r.name)+'</b><small>'+
      esc([r.g||CATS[r.cat],r.src,r.n>3?r.n+' '+(r.cat==='video'?'video':'test'):'',r.sub].filter(Boolean).join(' · '))+'</small>'+
      ((extra?extra(r):r.why)?'<small class="kwhy">'+esc(extra?extra(r):r.why)+'</small>':'')+'</span><i class="num">'+esc(fmt(r.min))+'</i></label>').join('');
  }
  function listHtml(plan,f){
    const over=f.min-V.min,offRows=plan.rows.filter(r=>V.off.has(r.id)&&!(r.t&&r.t.date===today));
    return '<div class="ksum"><b>'+(f.rows.length+plan.fixed.length+f.stay.length)+' iş · '+esc(fmt(f.min))+'</b><span>'+esc(fmt(V.min))+' süren var</span></div>'+
      '<div class="coach-meter"><i style="width:'+Math.min(100,V.min?100*f.min/V.min:0).toFixed(1)+'%"></i></div>'+
      (over>0?'<p class="ppwarn">Liste sürenden '+esc(fmt(over))+' uzun. Bir işin işaretini kaldırabilirsin.</p>':'')+
      (plan.bad||[]).map(b=>'<p class="ppwarn">Alınmadı: '+esc(b.name+' — '+b.why)+'</p>').join('')+
      (plan.day&&plan.day!==today?'<p class="ppwarn">Bu cevap başka bir gün için hazırlanmış. Listeyi dikkatle kontrol et.</p>':'')+
      f.warn.map(m=>'<p class="ppwarn">'+esc(m)+'</p>').join('')+
      (plan.fixed.length?'<h3>Yerinde kalanlar</h3>'+plan.fixed.map(r=>'<div class="kr fix" style="--dc:'+dcolor(r.g)+'"><span><b>'+esc(r.name)+'</b><small>'+esc([r.g||CATS[r.cat],r.why].filter(Boolean).join(' · '))+'</small></span><i class="num">'+esc(fmt(r.min))+'</i></div>').join(''):'')+
      '<h3>Bugün bu sırayla</h3>'+(f.rows.length?rowsHtml(f.rows,true):'<p class="hint">Bugüne alınacak iş yok.'+(V.tab==='makoc'&&!V.fresh?' Yeni iş eklemeyi açabilirsin.':V.tab==='makoc'?' İlerleme bölümünden kaynak ekleyebilirsin.':'')+'</p>')+
      (offRows.length?'<h3>Almadıkların</h3>'+rowsHtml(offRows,false):'')+
      (f.moves.length?'<h3>Başka güne taşınacak</h3><p class="hint">Bugünde kalsın istediğini işaretle.</p>'+rowsHtml(f.moves,false,r=>nice(r.to)+' gününe'):'')+
      (f.stay.length?'<p class="hint">'+f.stay.length+' iş için uygun boş gün bulunamadı, bugünde kalacak: '+esc(f.stay.map(r=>r.name).join(', '))+'</p>':'')+
      (plan.wait.length?'<p class="hint">Geçmişten kalan '+plan.wait.length+' iş daha ('+esc(fmt(sum(plan.wait,r=>r.min)))+') sırada bekliyor.</p>':'');
  }
  function draw(){
    const r=last(),ai=V.tab==='ai',A=average(),w=worked();
    const plan=ai?V.ai:suggest(V.min,V),f=plan?final(plan,V.off):null;
    const pb=$('panel').querySelector('#kur-sheet')?.closest('.pb'),y=pb?.scrollTop||0;
    const chip=(m,l)=>m>=STEP?'<button type="button" class="btn sm" data-min="'+Math.round(m/STEP)*STEP+'">'+l+'</button>':'';
    coachSheet('Bugünü kur','<div id="kur-sheet" class="kurs">'+
      (r?'<div class="kundo"><span><b>Bugün kuruldu</b><small>'+esc(r.at)+' · '+r.n+' iş'+(r.src==='ai'?' · yapay zekâ önerisi':'')+'</small></span><button type="button" class="btn sm" id="kur-undo">Geri al</button></div>':'')+
      '<div class="ktime"><span>Bugün daha ne kadar çalışacaksın?</span><div class="kstep"><button type="button" class="iconbtn" id="kur-less" aria-label="30 dakika azalt">−</button><b class="num" aria-live="polite">'+esc(fmt(V.min))+'</b><button type="button" class="iconbtn" id="kur-more" aria-label="30 dakika artır">+</button></div>'+
      '<div class="coach-actions">'+chip(S.target*60-w,'Hedefim')+(A.worked>=3?chip(A.perWorked-w,'Ortalamam'):'')+'</div></div>'+
      '<div class="seg" role="group" aria-label="Öneri kaynağı"><button type="button" data-tab="makoc" aria-pressed="'+!ai+'">Makoç önersin</button><button type="button" data-tab="ai" aria-pressed="'+ai+'">Yapay zekâ önersin</button></div>'+
      (ai?(plan?'<button type="button" class="linkbtn" id="kur-again">Başka bir cevap al</button>':aiHtml()):
        '<label class="axchk"><input type="checkbox" id="kur-late"'+(V.late?' checked':'')+'> Geçmişten kalanları da al</label>'+
        '<label class="axchk"><input type="checkbox" id="kur-fresh"'+(V.fresh?' checked':'')+'> Yer kalırsa kaynaklarımdan yeni iş ekle</label>'+
        (isOff()?'<p class="hint">Bugün telafi günün olduğu için yeni iş eklemek kapalı geldi.</p>':''))+
      (plan?'<div id="kur-list">'+listHtml(plan,f)+'</div>':'')+'</div>',
      plan?'<button class="btn primary" id="kur-apply"'+(f.rows.length||f.moves.length?'':' disabled')+'>Takvime uygula</button>':'');
    const box=$('kur-sheet').closest('.pb');box.scrollTop=V.top?0:y;V.top=false;
    if(r)$('kur-undo').onclick=undo;
    const set=m=>{V.min=Math.min(960,Math.max(STEP,m));if(!ai)V.off.clear();saveUI();draw()};
    $('kur-less').onclick=()=>set(V.min-STEP);$('kur-more').onclick=()=>set(V.min+STEP);
    $('panel').querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>set(+b.dataset.min));
    $('panel').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(V.tab===b.dataset.tab)return;V.tab=b.dataset.tab;V.off.clear();V.top=true;saveUI();draw()});
    if($('kur-late'))$('kur-late').onchange=e=>{V.late=e.target.checked;V.off.clear();draw()};
    if($('kur-fresh'))$('kur-fresh').onchange=e=>{V.fresh=e.target.checked;V.off.clear();draw()};
    if($('kur-list'))$('kur-list').onchange=e=>{const k=e.target.dataset.k;if(!k)return;if(V.off.has(k))V.off.delete(k);else V.off.add(k);draw()};
    if($('kur-again'))$('kur-again').onclick=()=>{V.ai=null;V.off.clear();V.err='';V.answer='';draw()};
    if($('kur-apply'))$('kur-apply').onclick=()=>{
      if(!apply(plan,f,V.tab)){V.off.clear();if(ai)load(V.answer);else draw();return toast('Takvim değişti. Listeyi tekrar kontrol et.')}
      closeSheet();render();buzz(12);toast('Bugün kuruldu',undo);
    };
    if(ai&&!plan)wireAI();
  }
  function aiHtml(){
    return '<ol class="kai"><li><b>Verilerini kopyala</b><small>Son 10 denemen, ortalama çalışma süren, hedeflerin, derslere ayırdığın süre, kaynakların ve ilerlemen tek metinde.</small>'+
        '<div class="f"><label for="kur-note">Bugün için notun (isteğe bağlı)</label><textarea id="kur-note" rows="2" placeholder="Ör. bugün sayısal ağırlıklı olsun">'+esc(V.note)+'</textarea></div>'+
        '<div class="coach-actions"><button type="button" class="btn primary" id="kur-copy">Kopyala</button>'+(navigator.share?'<button type="button" class="btn" id="kur-share">Paylaş</button>':'')+'</div>'+
        '<details id="kur-see"><summary>Metni gör</summary><textarea class="axt" id="kur-text" readonly aria-label="Kopyalanacak metin"></textarea></details></li>'+
      '<li><b>Claude’a yapıştır</b><small>ChatGPT veya Gemini de olur. Gelen cevabın tamamını kopyala.</small></li>'+
      '<li><b>Cevabı getir</b><small>Önce listeyi görürsün, onaylamadan takvimin değişmez.</small>'+
        '<div class="coach-actions"><button type="button" class="btn primary" id="kur-paste">Cevabı yapıştır</button></div>'+
        '<p class="ppwarn" id="kur-err" role="alert"'+(V.err?'':' hidden')+'>'+esc(V.err)+'</p>'+
        '<details'+(V.err||V.manual?' open':'')+'><summary>Elle yapıştır</summary><textarea class="axt" id="kur-answer" aria-label="Yapay zekânın cevabı">'+esc(V.answer)+'</textarea></details></li></ol>';
  }
  function load(t){
    V.answer=t;V.off.clear();
    try{V.ai=fromAI(t);V.err='';V.top=true}catch(e){V.ai=null;V.err=e.message}
    draw();
  }
  function wireAI(){
    const make=()=>text(V.min,V.note);
    $('kur-note').oninput=e=>{V.note=e.target.value;saveUI();if($('kur-see').open)$('kur-text').value=make()};
    $('kur-see').ontoggle=e=>{if(e.target.open)$('kur-text').value=make()};
    $('kur-copy').onclick=async()=>{saveUI();const t=make();let ok=false;
      try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
      if(!ok){$('kur-see').open=true;const x=$('kur-text');x.value=t;x.removeAttribute('readonly');x.select();try{ok=document.execCommand('copy')}catch(e){}x.setAttribute('readonly','')}
      buzz(10);toast(ok?'Kopyalandı · Claude’a yapıştır':'Kopyalanamadı. Metne uzun basıp kopyala')};
    if($('kur-share'))$('kur-share').onclick=()=>{saveUI();navigator.share({text:make()}).catch(()=>{})};
    $('kur-paste').onclick=async()=>{let t='';
      try{t=await navigator.clipboard.readText()}catch(e){V.manual=true;V.err='Panoya erişilemedi. Cevabı aşağıdaki kutuya uzun basıp yapıştır.';draw();$('kur-answer').focus();return}
      load(t)};
    $('kur-answer').oninput=e=>{V.answer=e.target.value;if(/"isler"/.test(V.answer.replace(/[“”„]/g,'"')))load(V.answer)};
    $('kur-answer').onchange=e=>{if(e.target.value.trim()&&!V.ai)load(e.target.value)};
  }
  // Pano izni daha önce verildiyse Makoç'a dönünce cevap kendiliğinden okunur. Başka bir metin varsa dokunulmaz.
  async function auto(){
    if(!V||V.tab!=='ai'||V.ai||!$('kur-paste')||$('sheetwrap').hidden)return;
    try{
      if((await navigator.permissions.query({name:'clipboard-read'})).state!=='granted')return;
      const t=await navigator.clipboard.readText();
      if(t===V.answer||tail(t)===store().used||t.includes(MARK)||!/"isler"/.test(t.replace(/[“”„]/g,'"')))return;
      if(V&&V.tab==='ai'&&!V.ai&&$('kur-paste'))load(t);
    }catch(e){}
  }
  return {card,open,undo,auto,suggest,final,apply,fromAI,readAnswer,text,average,needs,pool};
})();
