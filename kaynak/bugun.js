// Program kur. Seçilen günleri geride kalanlar, haftalık ders hedefleri ve ayrılan süreye göre doldurur.
// Aynı program bir yapay zekâ sohbetinden de gelebilir: metni kopyala, cevabı yapıştır. İkisi de onaydan sonra yazılır.
const DayBuild=(()=>{
  const BACK=14,STEP=30,CHUNK=45,MARK='MAKOÇ VERİSİ';
  const key=()=>LS+'-bugun';
  let V=null;
  const guided=()=>typeof mkEnabled==='function'&&mkEnabled('plan');
  const hasWeekPool=()=>guided()&&mkEnabled('pool')&&typeof mkWeekContext==='function';
  const prefs=()=>{const p=store().prefs;return {pair:guided()&&p.pair!==false,adapt:guided()&&p.adapt!==false,
    sharePool:p.sharePool!==false,poolOnly:!!p.poolOnly,shareRules:p.shareRules!==false}};
  const rules=()=>typeof S.mkRules==='string'?S.mkRules:'';
  const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
  const idx=r=>+String(r).split('#').pop(),sid=r=>String(r).slice(0,String(r).lastIndexOf('#'));
  const isOff=d=>wdN(d)===+(S.off??6);
  const workdays=w=>Array.from({length:7},(_,i)=>addD(w,i)).filter(d=>d>=today&&!isOff(d));
  const byDate=(a,b)=>a.date.localeCompare(b.date)||(a.order??0)-(b.order??0);
  const stays=r=>!!r.t&&r.t.date===r.to; // Zaten önerilen gününde
  const worked=()=>sum(Object.values(T),t=>StudyWeek.workedOn(t)===today?StudyWeek.work(t):0);

  /* ---------- Kayıtlı kurulumlar (geri alma) ---------- */
  let memory=null;
  function store(){if(memory)return memory;try{const v=JSON.parse(localStorage.getItem(key())||'{}');return {log:Array.isArray(v.log)?v.log:[],ui:v.ui||null,used:v.used||'',wd:v.wd||{},prefs:v.prefs||{}}}catch(e){return {log:[],ui:null,used:'',wd:{},prefs:{}}}}
  function keep(v){try{localStorage.setItem(key(),JSON.stringify(v));memory=null}catch(e){memory=v}}
  const tail=t=>String(t).trim().slice(-300); // Uygulanmış cevap panoda kaldıysa ikinci kez kendiliğinden açılmasın.
  const alive=r=>(r.end||r.day)>=today; // Programın son günü geçene kadar geri alınabilir.
  const last=()=>store().log.filter(alive).pop()||null;
  // Sıra ve eşitleme zamanı dışında görevde ne değişirse kullanıcı dokunmuş sayılır.
  const sig=t=>JSON.stringify([t.date,!!t.done,+t.pact||0,t.actual??null,t.seen||[],+t.dk||0,t.refs||[],t.title||'',t.note||'',t.res||null]);
  // Sunucu alanları farklı sırayla döndürebilir. Yalnız eşitleme zamanı önemsizdir.
  const fullSig=t=>JSON.stringify({...t,u:undefined},(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)
    ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
  const previewStamp=()=>JSON.stringify([today,S.speed,S.off,S.kit,S.pre,S.rut,S.rskip,S.pins,S.plans,S.mkTopics,S.mkRoutes,
    Object.keys(T).sort().map(k=>[k,T[k].u,T[k].order,T[k].date,T[k].done])]);

  /* ---------- Ortalama ve haftalık ihtiyaç ---------- */
  function average(days=28){
    const from=addD(today,-days),by={};let first='';
    for(const t of Object.values(T)){const d=StudyWeek.workedOn(t),m=StudyWeek.work(t);
      if(!(m>0)||!d||d>=today||d<from)continue;
      by[d]=(by[d]||0)+m;if(!first||d<first)first=d}
    const n=Object.keys(by).length,total=sum(Object.values(by),m=>m),span=first?Math.round((parse(today)-parse(first))/864e5):0;
    return {total,worked:n,span,perDay:span?total/span:0,perWorked:n?total/n:0};
  }
  function needs(start=monday(today)){
    const end=addD(start,6),base=monday(today),tasks=Object.values(T),now=StudyWeek.summary(tasks,start).by,
      prev=[-7,-14,-21,-28].map(n=>StudyWeek.summary(tasks,addD(base,n))).filter(w=>w.total>0);
    const goals=Object.keys(S.weekTargets||{}).filter(g=>StudyWeek.goal(g,start)>0),hasGoal=!!goals.length;
    const out={},row=g=>out[g]??={g,target:0,done:now[g]?.d||0,later:0,avg:prev.length?sum(prev,w=>w.by[g]?.d||0)/prev.length:0};
    uniq([...goals,...aixGroups(),...Object.keys(now)]).filter(g=>g&&g!=='Diğer').forEach(row);
    for(const t of tasks)if(!t.done&&t.date>today&&t.date>=start&&t.date<=end&&out[dkey(t)])out[dkey(t)].later+=remDk(t);
    // Hedef yoksa son haftaların ders dağılımı, günlük hedefi dolduracak kadar büyütülür.
    const avg=sum(Object.values(out),n=>n.avg),lib=aixGroups(),full=S.target*360;
    for(const n of Object.values(out))n.target=hasGoal?StudyWeek.goal(n.g,start):avg?n.avg*Math.max(1,full/avg):lib.includes(n.g)?full/lib.length:0;
    return {by:out,hasGoal};
  }

  /* ---------- Aday görevler ---------- */
  // Daha önce seçilen süre haftanın aynı günü için hatırlanır. Bugünden yapılan çalışma düşülür.
  const dayMin=d=>{const v=store().wd[wdN(d)],m=v>0?v:S.target*60;return Math.max(STEP,Math.round((d===today?m-worked():m)/STEP)*STEP)};
  const makeDays=list=>[...list].sort().map(d=>({d,min:dayMin(d)}));
  function pool(days){
    const sel=new Set(days.map(x=>x.d)),all=Object.values(T).filter(t=>!ignored(t)),first=days[0].d,end=days[days.length-1].d;
    const open=all.filter(t=>!t.done&&sel.has(t.date)).sort(byDate),live=t=>t.pp&&S.plans?.[t.pp];
    const late=all.filter(t=>!t.done&&!t.rid&&!live(t)&&t.date<today&&t.date>=addD(today,-BACK)&&!(t.seriesDays?.length&&open.some(x=>sameTaskSeries(t,x)))).sort(byDate);
    // Görevi henüz oluşmamış rutin günlerinin süresi.
    const load=parExisting({start:first},end),rut={};
    for(const {d} of days)rut[d]=Math.max(0,Math.round((load[d]||0)-sum(all.filter(t=>t.date===d),t=>t.done?+(t.actual??t.dk)||0:Math.max(+t.dk||0,(+t.pact||0)+remDk(t)))));
    return {fixed:open.filter(coachFixed),mine:open.filter(t=>!coachFixed(t)),late,rut};
  }
  // Bir kaynağın takvimde olmayan sıradakileri. Daha önceki bir öğe ileri tarihteyse veya bekliyorsa arkası önerilmez.
  function upcoming(s,st,{waiting,placed,day=today,max=12}={}){
    const out=[];
    for(const it of soloItems(s)){
      const x=st[it.k];if(x?.done||placed?.has(it.k))continue;
      if(x?.plan){if(x.plan>day||waiting?.has(it.k))break;continue}
      out.push(it);if(out.length>=max)break;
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
  const minutes=(it,speed)=>speed&&it.src.type==='video'?itemMin(it,speed):itemMinS(it);
  const itemRow=(its,why='',speed=0)=>{const s=its[0].src;return {id:its[0].k,its,speed,g:s.exam+' '+s.ders,cat:s.type,src:s.name,min:Math.max(1,Math.round(sum(its,it=>minutes(it,speed)))),
    name:s.type==='den'?its[0].ad:its[0].konu||its[0].ad,n:its.length,sub:s.type==='den'?'':range(its),why}};
  const acts=rows=>rows.flatMap(r=>r.its?r.its.map(it=>({ref:it.k,date:r.to,minutes:minutes(it,r.speed)})):[{move:r.id,date:r.to,minutes:r.min}]);
  const check=(rows,drop,passed=false)=>checkCoachPlan(acts(rows),0,{drop,limit:false,passed}).problems;
  // Kendisi takvimde olmadığı hâlde aynı kaynağın sonraki bir işi bitmiş, planlanmış veya bu programa girmiş.
  function skippedRefs(s,st,placed){
    const out=new Set(),wait=[];
    for(const it of soloItems(s)){
      if(st[it.k]?.done||st[it.k]?.plan||placed?.has(it.k))wait.splice(0).forEach(k=>out.add(k));else wait.push(it.k);
    }
    return out;
  }

  function whyTask(t,acc,miss){
    if(t.date<today)return nice(t.date)+' gününden kaldı'+(parUntouched(t)?'':' · yarım');
    if(coachFixed(t))return t.rid?'Rutin':t.pp?'Canlı plan':parUntouched(t)?'Sabit':'Yarım';
    const p=coachPriority(t,acc,miss);return p.tier===4?'Bugün planlı':p.why[0].toLocaleUpperCase('tr')+p.why.slice(1);
  }

  const whyRow=(t,to,acc,miss)=>t.date<today||t.date===today&&to===today?whyTask(t,acc,miss):t.date===to?'Zaten bu günde':nice(t.date)+' gününden taşınıyor';

  /* ---------- Makoç'un önerisi ---------- */
  function suggest(days,{late,fresh,offFresh,pair=false,adapt=false}){
    const P=pool(days),acc=accMap(),miss=missMap(),sel=new Set(days.map(x=>x.d)),one=days.length===1,rows=[],W={};
    const add=(o,g,m)=>{o[g]=(o[g]||0)+m};
    for(const w of uniq(days.map(x=>monday(x.d)))){
      const N=needs(w),x=W[w]={N,need:{},sofar:{},total:{},cum:{},cap:0},away={};
      for(const t of Object.values(T))if(!t.done&&t.date>=today&&monday(t.date)===w)add(sel.has(t.date)?x.total:away,dkey(t),remDk(t));
      for(const n of Object.values(N.by))x.need[n.g]=Math.max(0,n.target-n.done-(away[n.g]||0));
      for(const y of days)if(monday(y.d)===w){x.cap+=y.min;x.cum[y.d]=x.cap}
    }
    const tier=(t,d)=>t.rev?1:t.date<d||postponed(t)?2:coachPriority(t,acc,miss).tier,pend=late?P.late.map(t=>taskRow(t)):[];
    let lib=null;
    for(const {d,min} of days){
      const w=W[monday(d)],fix=P.fixed.filter(t=>t.date===d);fix.forEach(t=>add(w.sofar,dkey(t),remDk(t)));
      let left=min-P.rut[d]-sum(fix,remDk),old=0,reviews=sum(fix.filter(t=>t.rev),remDk);
      const recent=new Set(),since=addD(d,-1);
      const noteVideo=(g,refs)=>{if(pair)for(const k of refs)for(const j of topics(k))recent.add(g+'|'+j)};
      if(pair){
        for(const t of Object.values(T))if(t.cat==='video'&&t.done&&[since,d].includes(StudyWeek.workedOn(t)))noteVideo(dkey(t),t.refs||[]);
        for(const t of P.fixed)if(t.cat==='video'&&t.date>=since&&t.date<=d)noteVideo(dkey(t),openRefs(t));
        for(const r of rows)if(r.cat==='video'&&r.to>=since)noteVideo(r.g,r.its?r.its.map(i=>i.k):openRefs(r.t));
      }
      const follows=(g,k)=>pair&&topics(k).some(j=>recent.has(g+'|'+j));
      const weak=(g,k)=>adapt&&topics(k).some(j=>accLow(acc[g+'|'+j])||miss[g+'|'+MUF[g]?.[j]?.[0]]>0);
      pend.push(...P.mine.filter(t=>t.date===d).map(t=>taskRow(t)));
      pend.forEach(o=>{o.tier=tier(o.t,d);o.why=whyRow(o.t,d,acc,miss)});
      // Haftalık hedefi seçilen günlere yay: bugüne kadar olması gereken paydan ne kadar eksik?
      const gap=g=>w.cap?(w.need[g]||0)*w.cum[d]/w.cap-(w.sofar[g]||0):0,ratio=g=>w.need[g]?gap(g)/w.need[g]:0;
      function refreshPairs(){
        if(pair)for(const o of pend)if(o.cat==='sb'&&openRefs(o.t).some(k=>follows(o.g,k))){
          o.tier=Math.min(o.tier,1.5);o.why='Videonun ardından pekiştirme';
        }
      }
      refreshPairs();
      const take=r=>{
        if(r.cat==='video'&&pair){noteVideo(r.g,r.its?r.its.map(i=>i.k):openRefs(r.t));refreshPairs()}
        if(r.t?.rev)reviews+=r.min;
        rows.push({...r,to:d});left-=r.min;add(w.sofar,r.g,r.min);
        if(!r.t||r.t.date<today||monday(r.t.date)!==monday(d))add(w.total,r.g,r.min);
        if(r.t&&r.t.date<today)old+=r.min;
      };
      // İlk turda tekrarlar tüm günü kaplamasın. Artan süreye kalanlar da girebilir.
      const weakReview=t=>miss[t.rev.g+'|'+t.rev.k]>0||openRefs(t).some(k=>weak(dkey(t),k));
      if(adapt)pickTasks(pend,()=>left,ratio,take,o=>(one||o.t.date>=today||old+o.min<=min/2)&&
        (!o.t.rev||reviews+o.min<=min*(weakReview(o.t)?0.35:0.2)));
      // Birden çok günde geçmişten kalanlar önce günün yarısına kadar girer, yer artarsa devam eder.
      if(!one)pickTasks(pend,()=>left,ratio,take,o=>o.t.date>=today||old+o.min<=min/2);
      pickTasks(pend,()=>left,ratio,take);
      if(fresh&&(offFresh||!isOff(d)))fill({rows,pend,day:d,left:()=>left,take,follows,weak,lib:lib??=library(w.N),score:g=>gap(g)>=(one?1:10)&&(w.total[g]||0)<w.need[g]?ratio(g):0,
        why:g=>one?w.N.hasGoal?'Bu haftaki hedefe '+fmt(w.need[g]-(w.sofar[g]||0))+' var':'Son haftalardaki ders dağılımına göre':''});
      if(!one)joinDay(rows,d,pend.filter(o=>o.t.date>=today).map(o=>o.id));
    }
    return {own:true,rows,out:pend.filter(o=>o.t.date>=today),wait:pend.filter(o=>o.t.date<today),fixed:P.fixed.map(t=>taskRow(t,whyTask(t,acc,miss))),rut:P.rut,
      N:W[monday(days[days.length-1].d)].N,late,fresh,stamp:guided()?previewStamp():null,
      lack:sum(Object.values(W),w=>sum(Object.keys(w.need),g=>Math.max(0,w.need[g]-(w.total[g]||0))))}; // Hedefin karşılanamayan kısmı
  }
  function pickTasks(pend,left,ratio,take,allow=()=>true){
    for(;;){
      const ok=pend.filter(o=>o.min<=left()&&allow(o)&&!pend.some(u=>u!==o&&before(u.t,o.t)));
      if(!ok.length)break;
      ok.sort((a,b)=>a.tier-b.tier||ratio(b.g)-ratio(a.g)||a.t.date.localeCompare(b.t.date)||(a.t.order??0)-(b.t.order??0));
      pend.splice(pend.indexOf(ok[0]),1);take(ok[0]);
    }
  }
  // Derslerin kitaplıktaki kaynakları. Canlı planı olan kaynağı planın kendisi yürütür.
  function library(N){
    const used=usedSrc(),dd=doneDates(),lib={};
    for(const g of Object.keys(N.by))lib[g]=StudyWeek.library(g,SRC,used).candidates.filter(s=>isMine(s,used)&&!plansOn([s.id]).length)
      .map(s=>({s,last:s.items.map((_,i)=>dd[s.id+'#'+i]).filter(Boolean).sort().pop()||''}));
    return lib;
  }
  // Boş süreyi, puanı en yüksek dersin sıradaki video ve testleriyle doldurur.
  function fill({rows,pend,day,left,score,take,lib,why,follows,weak}){
    const st=itemStatus(null,true),waiting=new Set(pend.flatMap(o=>openRefs(o.t))),drop=pend.filter(o=>o.t.date>=today&&o.t.date<=day).map(o=>o.id),
      placed=new Set(rows.flatMap(r=>r.its?r.its.map(i=>i.k):openRefs(r.t))),dead=new Set(),count={},q={};
    for(const list of Object.values(lib))for(const o of list)q[o.s.id]=upcoming(o.s,st,{waiting,placed,day});
    const passed=Object.fromEntries(Object.values(lib).flat().map(o=>[o.s.id,skippedRefs(o.s,st,placed)]));
    let bad=check(rows,drop,true).length;
    for(let guard=0;guard<40&&left()>=5;guard++){
      const g=Object.keys(lib).filter(g=>!dead.has(g)&&score(g)>0).sort((a,b)=>score(b)-score(a))[0];
      if(!g)break;
      const priority=s=>s.type!=='sb'?0:follows(g,q[s.id][0].k)?2:weak(g,q[s.id][0].k)?1:0;
      const opts=lib[g].filter(o=>q[o.s.id].length).sort((a,b)=>priority(b.s)-priority(a.s)||!a.last-!b.last||(count[a.s.id]||0)-(count[b.s.id]||0)||(a.s.type==='video')-(b.s.type==='video')||b.last.localeCompare(a.last));
      let done=false;
      for(const o of opts){
        const its=[],old=passed[o.s.id];let m=0;
        for(const it of q[o.s.id]){const x=itemMinS(it);
          if(m+x>left()||its.length&&(it.konu!==its[0].konu||m+x>CHUNK||old.has(it.k)!==old.has(its[0].k)))break;
          its.push(it);m+=x}
        if(!its.length)continue;
        const reason=old.has(its[0].k)?'Sırada atlanmıştı. Yaptıysan Kaynaklar’da işaretle':['','Zayıf konuyu pekiştirme','Videonun ardından pekiştirme'][priority(o.s)]||why(g);
        const r={...itemRow(its,reason),to:day},now=check([...rows,r],drop,true).length;
        if(now>bad)continue;
        bad=now;take(r);q[o.s.id].splice(0,its.length);count[o.s.id]=(count[o.s.id]||0)+1;done=true;break;
      }
      if(!done)dead.add(g);
    }
  }

  // Aynı gün aynı konunun devamı olan yeni işleri tek işte toplar. Sıra bozulacaksa ayrı bırakır.
  function joinDay(rows,d,drop){
    const bad=check(rows,drop,true).length;
    for(let i=0;i<rows.length;i++){
      const a=rows[i];if(a.to!==d||!a.its||a.cat==='den')continue;
      for(let j=i+1;j<rows.length;j++){
        const b=rows[j],x=rows[i].its;
        if(!b.its||b.its[0].src!==x[0].src||b.its[0].konu!==x[0].konu||idx(b.id)!==idx(x[x.length-1].k)+1||rows[i].min+b.min>90)continue;
        const next=rows.filter((_,k)=>k!==j);next[i]={...itemRow([...x,...b.its]),to:d};
        if(check(next,drop,true).length>bad)continue;
        rows.splice(0,rows.length,...next);j=i;
      }
    }
  }
  // Sığmayan görevlere günlük hedefi aşmayan sonraki uygun günü bulur.
  function relocate(leave,first,rows,passed=false,bad=check(rows,leave.map(r=>r.id),passed).length){
    const end=addD(first,13),load=parExisting({start:first},end),limit=Math.round(S.target*60),drop=leave.map(r=>r.id),moves=[],stay=[],all=Object.values(T);
    const days=Array.from({length:14},(_,i)=>addD(first,i)).filter(d=>wdN(d)!==+(S.off??6));
    for(const r of leave){
      const rest=drop.filter(id=>id!==r.id&&!moves.some(m=>m.id===id));
      const d=days.find(d=>(load[d]||0)+r.min<=limit&&!all.some(x=>x!==r.t&&(moves.find(m=>m.id===x.id)?.to||x.date)===d&&sameTaskSeries(r.t,x))&&
        check([...rows,...moves,{...r,to:d}],rest,passed).length<=bad);
      if(d){load[d]=(load[d]||0)+r.min;moves.push({...r,to:d})}else stay.push(r);
    }
    return {moves,stay};
  }

  /* ---------- Yapay zekâ cevabı ---------- */
  const plain=t=>String(t||'').replace(/[“”„]/g,'"').replace(/\u00a0/g,' ');
  const hasList=t=>/"(gunler|isler)"/.test(plain(t));
  const codesOf=a=>uniq((Array.isArray(a)?a:[]).filter(c=>typeof c==='string').map(c=>c.trim().replace(/^kod\s*[=:]\s*/i,'')).filter(Boolean));
  // Cevaptaki son iş listesini bulur; etrafındaki açıklama ve biçimlendirme önemsizdir. Sonuç: [[gün,[kod]]]
  function readAnswer(text,days=[]){
    const src=plain(text);
    if(!src.trim())throw Error('Cevap boş.');
    if(src.includes(MARK))throw Error('Bu, senin gönderdiğin metin. Yapay zekânın cevabını kopyalayıp tekrar dene.');
    if(src.length>400000)throw Error('Metin çok uzun. Yalnızca son cevabı kopyala.');
    const at=src.lastIndexOf('"gunler"')<0?src.lastIndexOf('"isler"'):src.lastIndexOf('"gunler"'),start=at<0?-1:src.lastIndexOf('{',at);
    if(start<0)throw Error('Cevapta iş listesi bulunamadı. Cevabın tamamını, en alttaki kod kutusuyla birlikte kopyala.');
    let depth=0,quote=false,end=start,v;
    for(let i=start;i<src.length;i++){const c=src[i];
      if(quote){if(c==='\\')i++;else if(c==='"')quote=false}
      else if(c==='"')quote=true;else if(c==='{')depth++;else if(c==='}'&&!--depth){end=i+1;break}}
    try{v=JSON.parse(src.slice(start,end).replace(/,\s*([\]}])/g,'$1'))}catch(e){throw Error('İş listesi yarım kalmış görünüyor. Cevabın tamamını kopyala.')}
    const g=v.gunler,list=Array.isArray(g)?g.map(x=>[x?.gun,x?.isler]):g?Object.entries(g):[[v.gun||days[0]?.d,v.isler]];
    const out=list.filter(([d])=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')).map(([d,a])=>[d,codesOf(a)]).sort((a,b)=>a[0].localeCompare(b[0]));
    if(!out.some(([,a])=>a.length))throw Error('Yapay zekâ hiç iş önermemiş.');
    if(sum(out,([,a])=>a.length)>800)throw Error('Çok fazla iş var. Yeni bir cevap iste.');
    return out;
  }
  // Gönderilen metin ve cevap denetimi aynı haftanın aynı kod listesini kullanır.
  // Havuzda bir kaynak olması o kaynağın diğer öğelerine izin vermez.
  function aiChoices(days,preferences){
    const pl=pool(days),st=itemStatus(null,true),U=usedSrc(),weeks=new Map(),reserved=new Set(),moves=new Set();
    const share=hasWeekPool()&&preferences.sharePool!==false,only=share&&!!preferences.poolOnly;
    const own=new Set([...pl.mine,...pl.late].filter(t=>!coachFixed(t)).map(t=>t.id));
    if(share)for(const w of uniq(days.map(x=>monday(x.d)))){
      const codes=new Map(),dates=days.map(x=>x.d).filter(d=>monday(d)===w);
      const groups=mkWeekContext(w).map(group=>{
        const valid=dates.filter(d=>(!group.start||d>=group.start)&&(!group.end||d<=group.end)&&!group.locked?.includes(d)&&(!group.days?.length||group.days.includes(wdN(d))));
        const items=group.items.map(x=>{
          const ref=x.ref,it=ref&&Object.hasOwn(ITEM,ref)&&ITEM[ref];
          const code=x.move?(own.has(x.move)?x.move:''):it&&!it.src.hidden&&!st[ref]?.plan&&!st[ref]?.done?ref:'';
          if(code)reserved.add(code);
          if(!code||!valid.length)return {...x,code:''};
          if(x.move)moves.add(code);
          codes.set(code,{item:x,valid});
          return {...x,code};
        });
        return {...group,items,valid};
      });
      weeks.set(w,{groups,codes});
    }
    // Yalnız havuz seçildiyse diğer takvim görevlerini yerinde ve süre hesabında tut.
    if(only){
      pl.fixed.push(...pl.mine.filter(t=>!moves.has(t.id)));
      pl.mine=pl.mine.filter(t=>moves.has(t.id));
      pl.late=pl.late.filter(t=>moves.has(t.id));
    }
    const nextBySource=new Map();
    function next(s){
      if(!nextBySource.has(s.id)){
        const list=only||s.hidden||!isMine(s,U)||plansOn([s.id]).length?[]:
          upcoming(s,st,{day:days.at(-1).d,max:Math.min(20,4+3*days.length)}).filter(it=>!it.src.hidden&&!reserved.has(it.k));
        nextBySource.set(s.id,list);
      }
      return nextBySource.get(s.id);
    }
    return {pl,st,U,weeks,reserved,only,next};
  }
  // Kodları satıra çevirir. Aynı hızdaki ardışık testler veya videolar birleşebilir.
  function rowsOf(codes,own,fixed,to,bad,seen,choices){
    const {st,U,weeks,only,reserved,next}=choices,acc=accMap(),miss=missMap(),rows=[],week=weeks.get(monday(to));
    for(const c of codes){
      if(fixed.has(c)||seen.has(c))continue;
      const match=week?.codes.get(c);
      if((only||reserved.has(c))&&!match?.valid.includes(to)){
        bad.push({c,why:match?'dersin çalışma günü veya bitiş tarihiyle uyuşmuyor':'bu haftanın havuzunda yok',name:match?.item.title||c});continue;
      }
      if(own.has(c)){const o=own.get(c);seen.add(c);rows.push({...taskRow(o,whyRow(o,to,acc,miss)),to});continue}
      const it=Object.hasOwn(ITEM,c)?ITEM[c]:null,t=Object.hasOwn(T,c)?T[c]:null;
      if(!it||it.src.hidden){bad.push({c,why:t?(t.done?'zaten bitti':'bu programa alınamıyor'):'Makoç’ta böyle bir kod yok',name:t?.title||c});continue}
      const x=st[c];
      if(x?.done||x?.plan){bad.push({c,why:x.done?'zaten bitti':nice(x.plan)+' gününde zaten var',name:it.src.name+' · '+it.ad});continue}
      if(!match&&!isMine(it.src,U)){bad.push({c,why:'kitaplığında yok',name:it.src.name+' · '+it.ad});continue}
      if(!match&&guided()&&!next(it.src).some(o=>o.k===c)){bad.push({c,why:'önerilebilecek kodlar arasında yok',name:it.src.name+' · '+it.ad});continue}
      seen.add(c);
      const speed=it.src.type==='video'&&match?.item.speed?parVideoSpeed(match.item.speed):0;
      const why=match?'Konu Havuzu'+(speed?' · '+String(speed).replace('.',',')+'×':''):'';
      const prev=rows[rows.length-1],p=prev?.its;
      if(p&&prev.speed===speed&&prev.why===why&&p[0].src===it.src&&p[0].konu===it.konu&&idx(c)===idx(p[p.length-1].k)+1&&it.src.type!=='den'&&prev.min+minutes(it,speed)<=CHUNK+15)rows[rows.length-1]={...itemRow([...p,it],why,speed),to};
      else rows.push({...itemRow([it],why,speed),to});
    }
    return rows;
  }
  function fromAI(text,days,preferences=prefs()){
    const choices=aiChoices(days,preferences),P=choices.pl,bad=[],rows=[],seen=new Set(),acc=accMap(),miss=missMap(),sel=new Set(days.map(x=>x.d));
    const own=new Map([...P.late,...P.mine].map(t=>[t.id,t])),fixed=new Set(P.fixed.map(t=>t.id));
    for(const [d,codes] of readAnswer(text,days)){
      if(sel.has(d)&&d>=today)rows.push(...rowsOf(codes,own,fixed,d,bad,seen,choices));
      else if(codes.length)bad.push({c:d,name:nice(d),why:codes.length+' iş, seçmediğin bir gün için'});
    }
    if(guided()&&!rows.length)throw Error('Seçilen günler için kullanılabilir iş bulunamadı. '+(bad[0]?bad[0].name+' · '+bad[0].why+'. ':'')+'Görev kodlarını ve tarihleri kontrol et.');
    const ids=new Set(rows.map(r=>r.id)),rest=a=>a.filter(t=>!ids.has(t.id)).map(t=>taskRow(t));
    return {rows,bad,out:rest(P.mine),wait:rest(P.late),fixed:P.fixed.map(t=>taskRow(t,coachFixed(t)?whyTask(t,acc,miss):'Havuz dışında, kendi gününde')),rut:P.rut,stamp:guided()?previewStamp():null};
  }

  /* ---------- Son hâl: önerilen program + kullanıcının işaretleri ---------- */
  function final(plan,days,off){
    const end=days[days.length-1].d,home=plan.out.filter(r=>off.has(r.id)).map(r=>({...r,to:r.t.date,why:'Kendi gününde kalıyor'}));
    const rows=[...plan.rows.filter(r=>!off.has(r.id)),...home],leave=[...plan.rows.filter(r=>stays(r)&&off.has(r.id)),...plan.out.filter(r=>!off.has(r.id))];
    const passed=!!plan.own;
    const {moves,stay}=relocate(leave,addD(end,1),rows,passed),drop=leave.map(r=>r.id),load={},add=(d,m)=>{load[d]=(load[d]||0)+m};
    rows.forEach(r=>add(r.to,r.min));plan.fixed.forEach(r=>add(r.t.date,r.min));days.forEach(({d})=>add(d,plan.rut[d]||0));
    // Başka güne alınması istenmeyen ve yer bulunamayan görev kendi gününde kalır.
    const kept=plan.rows.filter(r=>r.t&&!stays(r)&&off.has(r.id)&&r.t.date>=today);[...kept,...stay].forEach(r=>add(r.t.date,r.min));
    // Kullanıcının kendi görevlerindeki eski eksikler değil, yalnızca bu programın getirdiği sorunlar gösterilir.
    const own=rows.filter(r=>r.t).map(r=>({...r,to:r.t.date<today?today:r.t.date})).sort((a,b)=>byDate(a.t,b.t)),had=new Set(check(own,drop,passed));
    return {rows,moves,stay,load,warn:check(rows,drop,passed).filter(m=>!had.has(m)),min:sum(days,x=>load[x.d]||0),changes:rows.filter(r=>!stays(r)).length+moves.length};
  }
  function commit(rows,moves,info){
    const st=itemStatus(null,true);
    if([...rows,...moves].some(r=>r.its?r.its.some(it=>st[it.k]?.done||st[it.k]?.plan):!T[r.id]||T[r.id].done||sig(T[r.id])!==sig(r.t)))return false;
    const back=[],made=[],save=t=>back.push({id:t.id,snap:clone(t)});
    const move=(t,d)=>{delete SPLITS[t.id];moveTo(t,d);if(SPLITS[t.id]){made.push({id:SPLITS[t.id].cid,of:t.id});delete SPLITS[t.id]}};
    const ids=new Set(rows.map(r=>r.id)),days=uniq(rows.map(r=>r.to)).sort();
    const base=Object.fromEntries(days.map(d=>[d,Math.max(-1,...dayTasks(d).filter(t=>!ids.has(t.id)).map(t=>t.order??0))+1]));
    for(const r of moves){const t=T[r.id];save(t);move(t,r.to)}
    for(const d of days){
      const list=rows.filter(r=>(r.to)===d);
      if(days.length>1&&list.every(stays))continue;
      list.forEach((r,i)=>{
        let t=T[r.id];
        if(r.its){const s=r.its[0].src;t=mkSrcTask(d,s.type,s,r.its,undefined,r.speed);made.push({id:t.id})}
        else{save(t);if(t.date!==d)move(t,d)}
        t.order=base[d]+i;put(t);
      });
    }
    const strict=guided();
    for(const x of [...back,...made])x.sig=strict?fullSig(T[x.id]):sig(T[x.id]);
    const v=store();
    v.log=[...v.log.filter(alive),{day:today,at:new Date().toTimeString().slice(0,5),...info,strict,back,made}].slice(-5);
    v.ui=null;if(info.src==='ai')v.used=tail(V?.answer||'');keep(v);
    return true;
  }
  // Tek günde yalnızca sıralama değişse bile uygulanabilir.
  const apply=(plan,f,src,days)=>(!plan.stamp||plan.stamp===previewStamp())&&commit(f.rows,f.moves,{src,n:f.rows.length,min:f.min,days:days.length,start:days[0].d,end:days[days.length-1].d});
  function undo(){
    const v=store(),r=v.log.filter(alive).pop();
    if(!r)return toast('Geri alınacak kurulum yok');
    const same=x=>T[x.id]&&(r.strict?fullSig:sig)(T[x.id])===x.sig;
    const fresh=r.made.filter(m=>!m.of),parts=r.made.filter(m=>m.of);
    // Bölünmüş görevin biten parçası düzenlendiyse iki parçayı da koru.
    const remove=fresh.filter(same),restore=r.back.filter(b=>same(b)&&parts.every(m=>m.of!==b.id||same(m)));
    const kept=fresh.length+r.back.length-remove.length-restore.length;
    if((guided()||r.strict)&&!confirm(span(r)+' programı geri alınsın mı?\n'+remove.length+' yeni görev kaldırılacak, '+restore.length+' görev eski hâline dönecek.'+
      (kept?'\nSonradan değişen veya silinen '+kept+' göreve dokunulmayacak.':'')+'\nBu kurulum geri alma geçmişinden çıkarılacak.'))return;
    for(const m of remove)del(m.id);
    for(const b of restore){
      parts.filter(p=>p.of===b.id).forEach(p=>del(p.id));
      put(b.snap);
    }
    v.log.splice(v.log.indexOf(r),1);keep(v);
    closeSheet();render();buzz(12);
    toast('Program geri alındı'+(kept?' · '+kept+' görev değiştiği için yerinde kaldı':''));
  }

  /* ---------- Yapay zekâya verilecek metin ---------- */
  function writeWeeks(weeks,WD,P){
    for(const [w,{groups}] of weeks){
      if(!groups.length)continue;
      P('');P('## Konu Havuzu · '+w+' – '+addD(w,6));
      for(const g of groups){
        P('### '+g.g+' · haftalık hedef '+fmt(g.weekly)+' · bu haftanın payı '+fmt(g.current)+(g.end?' · bitiş '+g.end:''));
        if(g.stages.length)P('Kaynak sırası '+g.stages.join(' → '));
        if(g.days.length)P('Çalışma günleri '+g.days.map(i=>WD[i]).join(', '));
        P('Seçtiğim günlerden uygun olanlar '+(g.valid.join(', ')||'yok'));
        if(g.pair)P('Videodan sonra aynı konunun testini aynı gün veya ertesi gün planlamaya çalış.');
        for(const x of g.items)P('- '+[x.code?'kod='+x.code:'Yalnızca bilgi',x.source,x.title,fmt(x.min),
          x.speed?String(x.speed).replace('.',',')+'×':'',x.move&&x.code?'takvimdeki görev':''].filter(Boolean).join(' · '));
        if(!g.items.length)P('Bu hafta için havuzda bekleyen iş yok.');
      }
    }
  }
  function text(days,note='',offFresh=false,preferences=prefs()){
    const start=days[0].d,sel=new Map(days.map(x=>[x.d,x.min])),one=days.length===1;
    const {pl,st,U,weeks,only,next}=aiChoices(days,preferences),hasPool=[...weeks.values()].some(w=>w.groups.length);
    const L=[],P=x=>L.push(x),A=average(),A7=average(7),N=needs(monday(start)),acc=accMap(),miss=missMap(),dd=doneDates(),GS=aixGroups();
    const WD=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'],yk=S.yks||YKS0,left=Math.round((parse(yk)-parse(today))/864e5),off=+(S.off??6);
    const busy=d=>sum(pl.fixed.filter(t=>t.date===d),remDk)+(pl.rut[d]||0),mine=new Set(pl.mine.map(t=>t.id)),fixed=new Set(pl.fixed.map(t=>t.id));
    const line=(t,tag,extra='')=>{const its=(t.done?(t.refs||[]):openRefs(t)).map(r=>ITEM[r]).filter(Boolean),what=its.length?its.length+' '+(t.cat==='video'?'video':t.cat==='den'?'deneme':'test')+': '+(its.length>3?its[0].ad+' … '+its[its.length-1].ad:its.map(i=>i.ad).join('; ')):'';
      return [tag,dkey(t),CATS[t.cat],t.kaynak,t.title,what,fmt(t.done?spent(t):remDk(t)),extra].filter(Boolean).join(' · ')};
    P('Sen deneyimli bir YKS koçusun. Aşağıda Makoç adlı çalışma uygulamamdan aktardığım gerçek verilerim var. Bunlara bakarak seçtiğim '+(one?'gün':days.length+' gün')+' için çalışma programı hazırla: '+days.map(x=>nice(x.d)).join(', ')+'.');
    P('');P('Kurallar:');
    const R=['Yalnızca “Haftanın programı” bölümünde PROGRAM YAPILACAK yazan günlere iş koy. Diğer günler bilgi için, onlara dokunma.',
      'Her programlanacak günün yanında sana kalan süre yazıyor. O gün seçtiğin işlerin toplamı bu süreyi geçmesin.',
      only?'Yalnızca “Konu Havuzu” bölümünde kodu verilen işleri seç. Havuz dışındaki takvim görevleri kendi günlerinde kalacak.':
        hasPool?'Önce “Konu Havuzu” bölümünde o haftaya düşen işleri seç. Boş süre kalırsa yalnızca “Kitaplığım” bölümündeki kodlu işleri ekleyebilirsin.':
          'Yeni işleri yalnızca “Kitaplığım” bölümündeki kaynaklardan seç. Orada olmayan bir kitap, video veya deneme önerme.',
      'Yalnızca kodu verilen işleri seç. Kodları harfi harfine kullan, yeni kod veya iş uydurma. Bir kodu yalnızca bir güne yaz.',
      'Her kaynakta verilen sırayı koru ve atlama yapma. Aynı kaynaktan geçmişten kalan veya daha önce planlı iş varsa önce onu koy.',
      'Bir konunun testini, o konunun videosundan önceye koyma.',
      'Haftalık ders hedeflerimin gerisinde kaldığım derslere, denemelerde çok yanlış veya boş yaptığım konulara ve sınavda çok soru çıkan konulara öncelik ver.'+(one?'':' Dersleri günlere dengeli dağıt.'),
      'Geçmişten kalan işlerin hepsini almak zorunda değilsin. Seçmediklerin sırada bekler.',
      'Programlanacak günlerde zaten planlı olan kodlu işleri de listene yaz. Yazmadıkların sonraki uygun güne taşınabilir.',
      'Süreleri verideki tahminlerden al. Benim hızıma göre ayarlılar.'];
    if(hasPool||only)R.push('Havuz işlerini yalnız kendi haftasında, dersin çalışma günleri ve bitiş tarihine uyarak planla. Kaynak sırasını ve haftanın payını gözet. “Yalnızca bilgi” satırlarını ekleme. Takvim ve havuzda aynı kod varsa tek bir iştir.');
    if(!offFresh&&days.some(x=>isOff(x.d)))R.push(WD[off]+' haftalık telafi günüm. O güne kaynaklardan yeni iş koyma, yalnızca kalan işleri ve denemeyi düşün.');
    if(guided()){
      R.push('Sırf süreyi doldurmak için gereksiz görev ekleme. Planı ben onaylayacağım. Önemli değişiklikleri gerekçelendir.');
      if(preferences.pair)R.push('Video bittikten sonra aynı konunun sıradaki testini aynı güne, sığmazsa ertesi güne koymayı dene. Gün seçili değilse veya süre yetmiyorsa bunu açıkla.');
      if(preferences.adapt)R.push('Önce zamanı gelen tekrarları ve zorlandığım konuları düşün. Tekrara yaklaşık %20, çok hata yaptığım konularda %35’e kadar zaman ayırabilirsin. Kodu olmayan tekrar üretme.');
      if(preferences.shareRules!==false&&rules().trim())R.push('Kişisel kurallarım (yukarıdaki sınırlar içinde)\n'+rules().trim());
    }
    if(note.trim())R.push('Notum: '+note.trim());
    R.forEach((x,i)=>P((i+1)+'. '+x));
    P('');P('Önce programı '+(one?'':'gün gün ')+'kısaca anlat: hangi işler, toplam süre, neden. Sonra cevabının en sonuna aşağıdaki biçimde tek bir kod kutusu koy. Kodlar çalışacağım sırayla yazılsın, SABİT görevleri yazma:');
    P('```json');P('{"makoc":"program","gunler":{'+days.slice(0,2).map((x,i)=>'"'+x.d+'":["'+(i?'üçüncü':'birinci')+' işin kodu"'+(i?'':',"ikinci işin kodu"')+']').join(',')+'}}');P('```');
    P('');P('=== '+MARK+' ===');
    P('Bugün: '+nice(today)+' '+parse(today).getFullYear()+' · YKS’ye '+left+' gün kaldı');
    P('Günlük hedefim: '+fmt(S.target*60)+' · haftalık telafi günüm: '+WD[off]+' · video hızım: '+String(S.speed).replace('.',',')+'x');
    if(A.worked){P('Son '+A.span+' günde ortalama günlük çalışmam: '+fmt(A.perDay)+' (çalıştığım '+A.worked+' günün ortalaması '+fmt(A.perWorked)+')');
      if(A7.worked&&A.span>7)P('Son 7 günde ortalama: '+fmt(A7.total/7))}
    else P('Henüz çalışma kaydım yok.');
    P('Bugün şu ana kadar çalıştığım: '+fmt(worked()));
    if(guided()&&preferences.adapt){
      const gaps=Object.entries(acc).filter(([,a])=>accLow(a)).sort((a,b)=>accR(a[1])-accR(b[1])).slice(0,6);
      if(gaps.length){
        P('');P('## Testlerde doğruluğumun %60 altında kaldığı konular (en az 10 soru)');
        for(const [key,a] of gaps){const [g,i]=key.split('|');P('- '+g+' · '+(MUF[g]?.[i]?.[0]||'Konu')+' · '+a.d+'/'+(a.d+a.y+a.b)+' doğru')}
      }
      const reviews=[...pl.late,...pl.mine].filter(t=>t.rev).sort(byDate);
      if(reviews.length)P('Sıradaki tekrarlarım (görev kodu ve mevcut günü) '+reviews.map(t=>t.id+' ('+t.date+')').join(', '));
    }

    // Seçilen günlerin haftaları, gün gün. Seçim ileriki haftadaysa içinde bulunulan hafta da gider.
    P('');P('## Haftanın programı');
    for(const w of uniq([monday(today),...days.map(x=>monday(x.d))])){
      P('');P('### '+nice(w)+' haftası'+(w===monday(today)?' (bu hafta)':''));
      for(let i=0;i<7;i++){const d=addD(w,i),ts=dayTasks(d),b=busy(d);
        P('- '+nice(d)+' ['+d+']: '+(sel.has(d)?'PROGRAM YAPILACAK · '+(d===today?'bugün kalan sürem ':'sürem ')+fmt(sel.get(d))+(b?' · sabit görev ve rutinler '+fmt(b):'')+' · sana kalan '+fmt(Math.max(0,sel.get(d)-b)):d<today?'geçti':'seçilmedi')+(ts.length?'':' · görev yok'));
        ts.forEach(t=>P('  - '+line(t,t.done?'BİTTİ':d<today?'YAPILMADI':mine.has(t.id)?'kod='+t.id:fixed.has(t.id)?'SABİT':'PLANLI',!t.done&&+t.pact>0?fmt(+t.pact)+' çalışıldı':'')))}
    }
    P('');P('## Geçmişten kalan işler');pl.late.length?pl.late.forEach(t=>P('- '+line(t,'kod='+t.id,whyTask(t,acc,miss)))):P('Yok.');
    writeWeeks(weeks,WD,P);
    if(only&&!hasPool)P('## Konu Havuzu · Bu seçimde kodlu iş yok.');

    const ahead=monday(start)>monday(today);
    P('');P('## Haftalık ders hedeflerim');
    if(!N.hasGoal)P('Haftalık ders hedefi koymadım. Son haftaların ortalamasını kullan.');else if(ahead)P('Program yeni haftada başladığı için hedeflerin tamamı geçerli.');
    Object.values(N.by).filter(n=>N.hasGoal&&n.target||n.done||n.avg).sort((a,b)=>b.target-a.target).forEach(n=>P('- '+n.g+': '+(N.hasGoal?'hedef '+(n.target?fmt(n.target):'yok')+', ':'')+(ahead?'':'bu hafta yapılan '+fmt(n.done)+', ')+'son haftaların ortalaması '+fmt(n.avg)));

    const X=Object.values(D).filter(x=>x&&x.date).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
    P('');P('## Son '+(X.length>1?X.length+' ':'')+'genel denemem');if(!X.length)P('Kayıt yok.');
    X.forEach(x=>{const G=examGroups(x),e=Object.entries(G).map(([g,o])=>[g,o,netOf(o)]).filter(z=>z[2]!=null),w={};
      Object.entries(G).forEach(([g,o])=>Object.entries(o.k||{}).forEach(([k,v])=>{const n=(+v[0]||0)+(+v[1]||0);if(n){const q=g.replace(/^(TYT-AYT|TYT|AYT) /,'')+' '+DenTopics.parent(g,k);w[q]=(w[q]||0)+n}}));
      const top=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,8);
      P('- '+nice(x.date)+' · '+(x.exam||'')+' · '+(x.ad||'Deneme')+': toplam '+nfmt(sum(e,z=>z[2]))+' net ('+e.map(([g,o,n])=>g.replace(/^(TYT-AYT|TYT|AYT) /,'')+' '+nfmt(n)).join(', ')+')'+(top.length?' · yanlış/boş konular: '+top.map(([k,n])=>k+' '+n).join(', '):''))});
    const B=Object.values(T).filter(t=>t.cat==='den'&&t.done&&t.karne&&t.karne.d!=null).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10);
    if(B.length){P('');P('## Son '+(B.length>1?B.length+' ':'')+'branş denemem');B.forEach(t=>P('- '+nice(t.date)+' · '+dkey(t)+' · '+denT(t)+': '+nfmt(net(t.karne))+' net ('+(+t.karne.d||0)+' D, '+(+t.karne.y||0)+' Y, '+(+t.karne.b||0)+' B)'))}

    if(!only){
      P('');P('## Kitaplığım: derslerim, kaynaklarım ve ilerlemem');if(GS.length&&Library.summary())P('Kitaplığımda '+Library.summary()+' var.');
      const C={st,dd,RM:resMap(),MM:miss,AC:acc,U,tag:'kod=',want:true,next:(its,s)=>next(s)};
      if(!GS.length)P('Kitaplığımda kaynak yok.');
      GS.forEach(g=>{P('');aixCourse(g,C,P);
        const f=StudyWeek.forecast(g,StudyWeek.library(g,SRC,U).selected,Object.values(T),st);
        if(f.at)P('Bu tempoyla bu dersin kaynakları yaklaşık '+nice(f.at)+' '+f.at.slice(0,4)+' tarihinde biter.')});
    }
    P('');P('=== VERİLER BİTTİ ===');
    return L.join('\n');
  }

  /* ---------- Ekran ---------- */
  const short=d=>parse(d).getDate()+' '+MN[parse(d).getMonth()].slice(0,3),dayName=d=>nice(d).split(' ').pop();
  const span=r=>{const a=r.start||r.day,b=r.end||r.day;return a===b?a===today?'Bugün':short(a):(a.slice(0,7)===b.slice(0,7)?parse(a).getDate():short(a))+(r.days===2?' ve ':'–')+short(b)};
  function card(){
    const el=$('kur');if(!el)return;
    el.hidden=mkEnabled("home")||calMode!=="plan";if(el.hidden){el.innerHTML='';return}
    const r=last();
    el.innerHTML='<button type="button" class="kurb'+(r?' on':'')+'" id="kur-open">'+Visual.icon(r?'done':'spark')+'<span><b>Program kur</b><small>'+(r?esc(span(r))+' kuruldu · Yeniden kur veya geri al':'Günleri seç, işlerini sıraya dizsin')+'</small></span></button>';
    $('kur-open').onclick=open;
  }
  function open(mode,date){
    const valid=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date);
    const single=valid&&(mode==='day'||mode==='ai-day')&&date>=today;
    const week=valid&&(mode==='ai'||mode==='week')&&monday(date)===date&&date>=monday(today);
    const ui=store().ui,saved=ui?.day===today&&Array.isArray(ui.days)?ui.days.filter(x=>x?.d>=today&&x.min>0):[];
    // Takvimden açıldığında seçili tarih öncelikli. Önceki taslağa ayrıca dönülebilir.
    const list=week?workdays(date):single?[date]:null;
    const sameDraft=saved.length&&(!list||list.length===saved.length&&list.every((d,i)=>d===saved[i].d));
    const days=sameDraft?saved:makeDays(list||[today]),first=week?date:monday(days[0].d);
    V={...prefs(),tab:mode==='ai'||mode==='ai-day'||sameDraft?'ai':'makoc',days,grid:first>addD(monday(today),7)?first:monday(today),
      otherDraft:saved.length>0&&!sameDraft,late:true,fresh:true,offFresh:!!ui?.offFresh&&!!sameDraft,note:sameDraft&&ui.note||'',off:new Set(),ai:null,plan:null,err:'',answer:'',open:new Set()};
    if(days.length)V.open.add(days[0].d);
    draw();if(sameDraft)auto();
  }
  // Kitaplıktan dönünce aynı günlerle devam et. Öneri yeni kitaplığa göre yeniden hazırlanır.
  function resume(){
    if(!V||!V.days.length||V.days.some(x=>x.d<today))return open();
    V.off.clear();V.plan=null;V.top=true;if(V.ai)load(V.answer,true);else draw();
  }
  const saveUI=()=>{
    const v=store();
    if(guided())v.prefs={pair:V.pair,adapt:V.adapt,sharePool:V.sharePool,poolOnly:V.poolOnly,shareRules:V.shareRules};
    if(V.tab==='ai'){
      v.ui={day:today,days:V.days,note:V.note,offFresh:V.offFresh};V.otherDraft=false;
      if($('kur-resume'))$('kur-resume').remove();
    }else if(!V.otherDraft)v.ui=null;
    keep(v);
  };
  function rowsHtml(list,on,extra){
    return list.map(r=>'<label class="kr" style="--dc:'+dcolor(r.g)+'"><input type="checkbox" data-k="'+esc(r.id)+'"'+(on?' checked':'')+'><span><b>'+esc(r.name)+'</b><small>'+
      esc([r.g||CATS[r.cat],r.src,r.n>3?r.n+' '+(r.cat==='video'?'video':'test'):'',r.sub].filter(Boolean).join(' · '))+'</small>'+
      ((extra?extra(r):r.why)?'<small class="kwhy">'+esc(extra?extra(r):r.why)+'</small>':'')+'</span><i class="num">'+esc(fmt(r.min))+'</i></label>').join('');
  }
  function undoHtml(){
    const r=last();if(!r)return '';
    return '<div class="kundo"><span><b>'+esc(span(r))+' kuruldu</b><small>'+esc([r.day===today?r.at:nice(r.day),r.n+' iş',r.src==='ai'?'yapay zekâ önerisi':''].filter(Boolean).join(' · '))+'</small></span><button type="button" class="btn sm" id="kur-undo">Geri al</button></div>';
  }
  function daysHtml(){
    const w=V.grid,sel=new Set(V.days.map(x=>x.d)),load={};
    for(const t of Object.values(T))if(t.date>=today)load[t.date]=(load[t.date]||0)+planMin(t);
    const cell=d=>'<button type="button" data-pick="'+d+'" aria-pressed="'+sel.has(d)+'" aria-label="'+esc(nice(d))+(load[d]?', '+esc(fmt(load[d]))+' planlı':'')+'"'+(d<today?' disabled':'')+'><b>'+parse(d).getDate()+'</b><small>'+(d<today?'':load[d]?nf1(load[d]/60)+' s':'–')+'</small></button>';
    const all=Array.from({length:14},(_,i)=>addD(w,i)),same=a=>a.length===sel.size&&a.every(d=>sel.has(d)),sets=quick();
    return '<div class="ktime"><span>Hangi günleri kuralım? · '+esc(short(w)+' – '+short(all.at(-1)))+'</span><div class="coach-actions kquick">'+sets.map(([l,a],i)=>'<button type="button" class="btn sm" data-quick="'+i+'" aria-pressed="'+same(a)+'">'+l+'</button>').join('')+'</div>'+
      '<div class="kgrid" role="group" aria-label="Günler">'+['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(x=>'<i>'+x+'</i>').join('')+all.map(cell).join('')+'</div></div>';
  }
  // Hazır seçimler telafi gününü atlar. İstenirse takvimden ayrıca eklenir.
  function quick(){
    const w=monday(today),sets=[['Bugün',[today]],['Bu hafta',workdays(w)],['Gelecek hafta',workdays(addD(w,7))]];
    if(V.grid!==w)sets.push([short(V.grid)+' haftası',workdays(V.grid)]);
    return sets.filter(([,a],i)=>a.length&&(i!==1||a.length>1));
  }
  function draw(){
    const ai=V.tab==='ai',days=V.days,A=average(),plan=!days.length?null:ai?V.ai:V.plan??=suggest(days,V),f=plan?final(plan,days,V.off):null;
    const fresh=f?.rows.filter(r=>r.its?.length)||[],desk=ai&&fresh.length&&hasWeekPool()&&typeof mkPoolImport==='function'&&monday(days[0].d)===monday(days.at(-1).d);
    const same=days.every(x=>x.min===days[0].min||x.d===today),base=(days.find(x=>x.d!==today)||days[0])?.min||0,one=days.length===1;
    const chip=(m,l)=>m>=STEP?'<button type="button" class="btn sm" data-min="'+Math.round(m/STEP)*STEP+'">'+l+'</button>':'';
    const step=x=>'<div class="kstep sm"><span>'+esc(nice(x.d))+'</span><button type="button" class="iconbtn" data-day="'+x.d+'" data-by="-1" aria-label="'+esc(nice(x.d))+' 30 dakika azalt">−</button><b class="num">'+esc(fmt(x.min))+'</b><button type="button" class="iconbtn" data-day="'+x.d+'" data-by="1" aria-label="'+esc(nice(x.d))+' 30 dakika artır">+</button></div>';
    const box=(id,on,l)=>'<label class="axchk"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'> '+l+'</label>',hasOff=days.some(x=>isOff(x.d));
    const pb=$('panel').querySelector('#kur-sheet')?.closest('.pb'),y=pb?.scrollTop||0;
    const rulesHtml=guided()&&(!ai||!plan)?
      box('kur-pair',V.pair,'Videodan sonra aynı gün veya ertesi gün teste öncelik ver')+
      box('kur-adapt',V.adapt,'Tekrarları yanlışlarıma göre dengele'):'';
    const choices=rulesHtml+(ai?'':box('kur-late',V.late,'Geçmişten kalanları da al')+box('kur-fresh',V.fresh,'Yer kalırsa kitaplığımdan yeni iş ekle'));
    const options=!choices?'':mkEnabled('home')?
      '<details id="kur-options"'+(V.optionsOpen?' open':'')+'><summary>Plan tercihleri</summary>'+choices+'</details>':
      '<div class="ktime">'+choices+'</div>';
    const other=V.otherDraft?'<button type="button" id="kur-resume" class="btn sm">Yarım kalan yapay zekâ planına dön</button>':'';
    const noDays=!workdays(monday(today)).length&&V.grid===monday(today)?
      'Bu hafta yalnızca telafi günü kaldı. Gelecek haftayı ya da takvimden bir gün seç.':'Takvimden en az bir gün seç.';
    coachSheet('Program kur','<div id="kur-sheet" class="kurs">'+undoHtml()+other+daysHtml()+(days.length?
      '<div class="ktime"><span>'+(one?days[0].d===today?'Bugün daha ne kadar çalışacaksın?':esc(nice(days[0].d))+' ne kadar çalışacaksın?':'Günde ne kadar çalışacaksın?')+'</span><div class="kstep"><button type="button" class="iconbtn" id="kur-less" aria-label="30 dakika azalt">−</button><b class="num" aria-live="polite">'+(same?esc(fmt(base)):'Güne göre')+'</b><button type="button" class="iconbtn" id="kur-more" aria-label="30 dakika artır">+</button></div>'+
      '<div class="coach-actions">'+chip(S.target*60,'Hedefim')+(A.worked>=3?chip(A.perWorked,'Ortalamam'):'')+'</div>'+
      (one?'':'<details class="kdays"'+(V.daysOpen?' open':'')+'><summary>Günleri ayrı ayarla</summary>'+days.map(step).join('')+'</details>')+'</div>'+
      '<div class="seg" role="group" aria-label="Öneri kaynağı"><button type="button" data-tab="makoc" aria-pressed="'+!ai+'">Makoç önersin</button><button type="button" data-tab="ai" aria-pressed="'+ai+'">Yapay zekâ önersin</button></div>'+
      options+
      (hasOff&&(ai?!plan:V.fresh)?box('kur-off',V.offFresh,'Telafi gününe ('+esc(dayName(days.find(x=>isOff(x.d)).d))+') de yeni iş ekle'):'')+
      (ai?(plan?'<button type="button" class="linkbtn" id="kur-again">Başka bir cevap al</button>':
        '<p class="hint">Paylaşmadan önce “Metni gör” ile içeriği inceleyebilirsin.</p>'+aiHtml(box)):V.fresh?libHtml():'')+
      (plan?'<div id="kur-list">'+listHtml(plan,f)+'</div>':'')+
      (desk?'<p class="hint">Konu Havuzu’na aktardığında yalnız seçtiğin yeni çalışmalar B taslağına gider. A ile karşılaştırabilirsin. Mevcut görevlerin tarihleri ve sırası değişmez.</p>':''):'<p class="hint">'+noDays+'</p>')+'</div>',
      plan?(desk?'<button class="btn" type="button" id="kur-desk">B taslağına al</button>':fresh.length?mkPoolButton():'')+'<button class="btn primary" id="kur-apply" '+(f.changes||one&&f.rows.length?'':' disabled')+'>Takvime uygula</button>':'');
    $('kur-sheet').closest('.pb').scrollTop=V.top?0:y;V.top=false;
    const all=(q,fn)=>$('panel').querySelectorAll(q).forEach(fn);
    // Gün veya süre değişince öneri yenilenir. Gelen yapay zekâ cevabı seçilen günlere göre yeniden okunur.
    const changed=()=>{V.off.clear();V.plan=null;saveUI();if(ai&&V.ai&&V.days.length)load(V.answer,true);else draw()};
    const clamp=m=>Math.min(960,Math.max(STEP,m)),setAll=m=>{days.forEach(x=>{x.min=clamp(x.d===today&&!one?Math.round((m-worked())/STEP)*STEP:m)});changed()};
    const choose=list=>{const old=new Map(days.map(x=>[x.d,x]));V.days=makeDays(list).map(x=>old.get(x.d)||x);if(!V.days.some(x=>V.open.has(x.d)))V.open=new Set(V.days.slice(0,1).map(x=>x.d));changed()};
    if($('kur-resume'))$('kur-resume').onclick=()=>open();
    if($('kur-options'))$('kur-options').ontoggle=e=>{if(e.target.isConnected)V.optionsOpen=e.target.open};
    if($('kur-undo'))$('kur-undo').onclick=undo;
    all('[data-pick]',b=>b.onclick=()=>{const d=b.dataset.pick,list=days.map(x=>x.d);choose(list.includes(d)?list.filter(x=>x!==d):[...list,d])});
    all('[data-quick]',b=>b.onclick=()=>{const list=quick()[b.dataset.quick][1];if(list[0]<V.grid)V.grid=monday(today);choose(list)});
    if($('kur-less')){$('kur-less').onclick=()=>setAll(base-STEP);$('kur-more').onclick=()=>setAll(base+STEP)}
    all('[data-min]',b=>b.onclick=()=>setAll(one&&days[0].d===today?Math.round((+b.dataset.min-worked())/STEP)*STEP:+b.dataset.min));
    all('[data-day]',b=>b.onclick=()=>{const x=days.find(x=>x.d===b.dataset.day);x.min=clamp(x.min+STEP*b.dataset.by);changed()});
    all('.kdays',e=>e.ontoggle=()=>{V.daysOpen=e.open});
    all('details[data-open]',e=>e.ontoggle=()=>{if(e.open)V.open.add(e.dataset.open);else V.open.delete(e.dataset.open)});
    all('[data-tab]',b=>b.onclick=()=>{if(V.tab===b.dataset.tab)return;V.tab=b.dataset.tab;V.off.clear();V.plan=null;saveUI();if(V.tab==='ai'&&V.ai)load(V.answer,true);else draw()});
    for(const [id,k] of [['kur-late','late'],['kur-fresh','fresh'],['kur-off','offFresh'],['kur-pair','pair'],['kur-adapt','adapt'],['kur-pool','sharePool'],['kur-only','poolOnly']])if($(id))$(id).onchange=e=>{V[k]=e.target.checked;changed()};
    if($('kur-list'))$('kur-list').onchange=e=>{const k=e.target.dataset.k;if(!k)return;if(V.off.has(k))V.off.delete(k);else V.off.add(k);draw()};
    if($('kur-again'))$('kur-again').onclick=()=>{V.ai=null;V.off.clear();V.err='';V.answer='';draw()};
    if($('kur-lib'))$('kur-lib').onclick=()=>{saveUI();Library.open(true)};
    if($('mk-send'))$('mk-send').onclick=()=>mkSendPlan('week',{days:fresh},{start:days[0].d});
    if($('kur-desk'))$('kur-desk').onclick=()=>{
      if(plan.stamp!==previewStamp()){load(V.answer);return toast('Takvim veya havuz değişti. Öneriyi tekrar kontrol et.')}
      mkPoolImport(monday(days[0].d),fresh.flatMap(r=>r.its.map(it=>({ref:it.k,date:r.to,speed:r.speed}))));
    };
    if($('kur-apply'))$('kur-apply').onclick=()=>{
      if(guided()){
        const over=days.filter(x=>f.load[x.d]>x.min).length;
        const risks=[over?over+' günde seçtiğin süre aşılıyor.':'',f.warn.length?f.warn.length+' sıra uyarısı var.':'',
          plan.bad?.length?plan.bad.length+' iş alınamadı.':'',f.moves.length?f.moves.length+' görev seçtiğin günlerin sonrasına taşınacak.':''].filter(Boolean);
        if(!confirm(span({start:days[0].d,end:days.at(-1).d,days:days.length})+' için '+fmt(f.min)+' süreli program takvime uygulansın mı?'+
          (risks.length?'\n'+risks.join('\n'):'')+'\nSon gün bitene kadar bu cihazdan geri alabilirsin.'))return;
      }
      if(!apply(plan,f,V.tab,days)){V.off.clear();V.plan=null;if(ai)load(V.answer);else draw();return toast('Takvim veya havuz değişti. Programı tekrar kontrol et.')}
      const v=store();days.forEach(x=>{if(x.d!==today)v.wd[wdN(x.d)]=x.min});keep(v);
      closeSheet();render();buzz(12);toast(memory?'Program kuruldu · Depolama dolu, yalnız bu oturumda geri alınabilir':'Program kuruldu',undo);
    };
    if(ai&&!plan&&days.length)wireAI();
  }
  function listHtml(plan,f){
    const days=V.days,one=days.length===1,time=sum(days,x=>x.min),byG={},N=plan.N,over=f.min-time;
    [...f.rows,...plan.fixed].forEach(r=>{const g=r.g||CATS[r.cat];byG[g]=(byG[g]||0)+r.min});
    const fixRow=r=>'<div class="kr fix" style="--dc:'+dcolor(r.g)+'"><span><b>'+esc(r.name)+'</b><small>'+esc([r.g||CATS[r.cat],r.src,r.why].filter(Boolean).join(' · '))+'</small></span><i class="num">'+esc(fmt(r.min))+'</i></div>';
    const day=({d,min})=>{
      const rows=f.rows.filter(r=>r.to===d),fix=plan.fixed.filter(r=>r.t.date===d),rut=plan.rut[d]||0,load=f.load[d]||0,long=load-min,gone=plan.rows.filter(r=>r.to===d&&!stays(r)&&V.off.has(r.id)),n=rows.length+fix.length;
      const body=fix.map(fixRow).join('')+(rut?'<p class="hint">Rutinlerine '+esc(fmt(rut))+' ayrıldı.</p>':'')+rowsHtml(rows,true)+(gone.length?rowsHtml(gone,false,()=>'Almadın'):'')+(n||rut||gone.length?'':'<p class="hint">Bu güne alınacak iş yok.'+(V.tab==='makoc'&&isOff(d)&&!V.offFresh?' Telafi gününe yeni iş koymayı açabilirsin.':'')+'</p>');
      return one?body:'<details class="kday" data-open="'+d+'"'+(V.open.has(d)?' open':'')+'><summary><span><b>'+esc(nice(d))+'</b><small>'+(n?n+' iş':'İş yok')+(long>0?' · sürenden '+esc(fmt(long))+' uzun':'')+'</small></span><i class="num'+(long>0?' over':'')+'">'+esc(fmt(load))+'</i></summary>'+body+'</details>';
    };
    const target=N?.hasGoal?sum(Object.values(N.by),n=>n.target):0;
    return '<div class="ksum"><b>'+(f.rows.length+plan.fixed.length+f.stay.length)+' iş · '+esc(fmt(f.min))+'</b><span>'+esc(fmt(time))+' süren var</span></div>'+
      '<div class="coach-meter"><i style="width:'+Math.min(100,time?100*f.min/time:0).toFixed(1)+'%"></i></div>'+
      (one&&over>0?'<p class="ppwarn">Program sürenden '+esc(fmt(over))+' uzun. Bir işin işaretini kaldırabilirsin.</p>':'')+
      (plan.bad||[]).map(b=>'<p class="ppwarn">Alınmadı: '+esc(b.name+' — '+b.why)+'</p>').join('')+f.warn.map(m=>'<p class="ppwarn">'+esc(m)+'</p>').join('')+
      (N&&plan.fresh&&time-f.min>time*.15&&!days.every(x=>isOff(x.d)&&!V.offFresh)?'<p class="hint">Süre tam dolmadı. '+(target&&plan.lack<60?'Haftalık ders hedeflerinin toplamı '+esc(fmt(target))+'. Daha dolu bir program için Hafta bölümünden hedefleri artırabilirsin.':'Kaynaklarındaki sıradaki işler ileri günlerde planlı veya bitmiş olabilir. Planlı oldukları günleri de seçersen hepsi birlikte yeniden dağıtılır.')+'</p>':'')+
      (N&&!N.hasGoal&&plan.fresh?'<p class="hint">Haftalık ders hedefin yok, program son haftalardaki ders dağılımına göre hazırlandı.</p>':'')+
      days.map(day).join('')+
      (one?'':'<details class="kday" data-open="ders"'+(V.open.has('ders')?' open':'')+'><summary><span><b>Derslere göre dağılım</b></span></summary>'+Object.entries(byG).sort((a,b)=>b[1]-a[1]).map(([g,m])=>'<div class="kr fix" style="--dc:'+dcolor(g)+'"><span><b>'+esc(g)+'</b></span><i class="num">'+esc(fmt(m))+'</i></div>').join('')+'</details>')+
      (f.moves.length?'<h3>Başka güne taşınacak</h3><p class="hint">Kendi gününde kalsın istediğini işaretle.</p>'+rowsHtml(f.moves,false,r=>(one?'':nice(r.t.date)+' → ')+nice(r.to)):'')+
      (f.stay.length?'<p class="hint">'+f.stay.length+' iş için uygun boş gün bulunamadı, kendi gününde kalacak: '+esc(f.stay.map(r=>r.name).join(', '))+'</p>':'')+
      (plan.wait.length?'<p class="hint">Geçmişten kalan '+plan.wait.length+' iş daha ('+esc(fmt(sum(plan.wait,r=>r.min)))+') sırada bekliyor.</p>':'');
  }
  function libHtml(){
    const t=Library.summary();
    return '<button type="button" class="klib" id="kur-lib">'+Visual.icon('sb')+'<span><b>Kitaplığım</b><small>'+(t?esc(t):'Henüz kaynak seçmedin')+'</small></span><i>'+(t?'Gör, değiştir':'Seç')+' ›</i></button>';
  }
  function aiHtml(box){
    const share=hasWeekPool()&&V.sharePool,only=share&&V.poolOnly;
    let choices='';
    if(hasWeekPool()){
      choices=box('kur-pool',share,'Konu Havuzu’ndan bu haftanın payını metne ekle');
      if(share){
        const n=uniq([...aiChoices(V.days,V).weeks.values()].flatMap(w=>[...w.codes.keys()])).length;
        choices+=box('kur-only',only,'Yalnızca havuzdan öner')+'<p class="hint">'+(n?
          n+' çalışma seçilebilir. '+(only?'Diğer takvim işleri kendi günlerinde kalır.':'Önce havuzdan, süre kalırsa kitaplığından seçim yapılır.'):
          'Bu günler için havuzda önerilebilecek kodlu iş yok.'+(only?' Başka günler seçebilir veya kitaplığını da kullanabilirsin.':''))+'</p>';
      }
    }
    const personal=guided()?'<details id="kur-personal"'+(V.personalOpen?' open':'')+'><summary>Kişisel kurallarım'+(rules().trim()?' · '+(V.shareRules?'metne dahil':'metne dahil değil'):'')+'</summary>'+
      '<small>Buraya yazdıkların sonraki planlar için kaydedilir. İstediğin zaman düzenleyebilir veya silebilirsin.</small>'+
      '<div class="f"><label for="kur-rules">Her programda uyulacak kurallar</label><textarea id="kur-rules" rows="3" placeholder="Ör. İki denemeyi aynı güne koyma.">'+esc(rules())+'</textarea></div>'+
      box('kur-share-rules',V.shareRules,'Kurallarımı metne ekle')+'</details>':'';
    return choices+(only?'':libHtml())+'<ol class="kai"><li><b>Program metnini hazırla</b><small>Haftalık programın, hedeflerin, çalışma sürelerin ve son denemelerin metne eklenir. Yapay zekâya kendiliğinden veri gönderilmez.</small>'+
        personal+'<div class="f"><label for="kur-note">Bu programa özel notun</label><textarea id="kur-note" rows="2" placeholder="Ör. Cumartesi sabah deneme çözeceğim.">'+esc(V.note)+'</textarea></div>'+
        '<div class="coach-actions"><button type="button" class="btn primary" id="kur-copy">Kopyala</button>'+(navigator.share?'<button type="button" class="btn" id="kur-share">Paylaş</button>':'')+'</div>'+
        '<details id="kur-see"><summary>Metni gör</summary><textarea class="axt" id="kur-text" readonly aria-label="Kopyalanacak metin"></textarea></details></li>'+
      '<li><b>Yapay zekâ sohbetine yapıştır</b><small>Gelen cevabın tamamını, sondaki kod kutusuyla birlikte kopyala.</small></li>'+
      '<li><b>Cevabı getir</b><small>Önce programı görürsün, onaylamadan takvimin değişmez.</small>'+
        '<div class="coach-actions"><button type="button" class="btn primary" id="kur-paste">Cevabı yapıştır</button></div>'+
        '<p class="ppwarn" id="kur-err" role="alert"'+(V.err?'':' hidden')+'>'+esc(V.err)+'</p>'+
        '<details'+(V.err||V.manual?' open':'')+'><summary>Elle yapıştır</summary><textarea class="axt" id="kur-answer" aria-label="Yapay zekânın cevabı">'+esc(V.answer)+'</textarea></details></li></ol>';
  }
  function load(t,quiet){
    V.answer=t;V.off.clear();
    try{V.ai=fromAI(t,V.days,V);V.err='';if(!quiet)V.show=true}catch(e){V.ai=null;V.err=e.message}
    draw();
    if(V.show&&$('kur-list')){V.show=false;$('kur-list').scrollIntoView({block:'start'})}
  }
  function wireAI(){
    const make=()=>text(V.days,V.note,V.offFresh,V);
    const refresh=()=>{if($('kur-see').open)$('kur-text').value=make()};
    if($('kur-personal')){
      $('kur-personal').ontoggle=e=>{V.personalOpen=e.target.open};
      const changed=()=>{
        $('kur-personal').querySelector('summary').textContent='Kişisel kurallarım'+(rules().trim()?' · '+(V.shareRules?'metne dahil':'metne dahil değil'):'');
        refresh();
      };
      $('kur-rules').oninput=e=>{S.mkRules=e.target.value;saveSettings();changed()};
      $('kur-share-rules').onchange=e=>{V.shareRules=e.target.checked;saveUI();changed()};
    }
    $('kur-note').oninput=e=>{V.note=e.target.value;saveUI();refresh()};
    $('kur-see').ontoggle=e=>{if(e.target.open)$('kur-text').value=make()};
    $('kur-copy').onclick=async()=>{saveUI();const t=make();let ok=false;
      try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
      if(!ok){$('kur-see').open=true;const x=$('kur-text');x.value=t;x.removeAttribute('readonly');x.select();try{ok=document.execCommand('copy')}catch(e){}x.setAttribute('readonly','')}
      buzz(10);toast(ok?'Kopyalandı · Yapay zekâ sohbetine yapıştır':'Kopyalanamadı. Metne uzun basıp kopyala')};
    if($('kur-share'))$('kur-share').onclick=()=>{saveUI();navigator.share({text:make()}).catch(()=>{})};
    $('kur-paste').onclick=async()=>{let t='';
      try{t=await navigator.clipboard.readText()}catch(e){V.manual=true;V.err='Panoya erişilemedi. Cevabı aşağıdaki kutuya uzun basıp yapıştır.';draw();$('kur-answer').focus();return}
      load(t)};
    $('kur-answer').oninput=e=>{V.answer=e.target.value;if(hasList(V.answer))load(V.answer)};
    $('kur-answer').onchange=e=>{if(e.target.value.trim()&&!V.ai)load(e.target.value)};
  }
  // Pano izni daha önce verildiyse Makoç'a dönünce cevap kendiliğinden okunur. Başka bir metin varsa dokunulmaz.
  async function auto(){
    if(guided()||!V||V.tab!=='ai'||V.ai||!$('kur-paste')||$('sheetwrap').hidden)return;
    try{
      if((await navigator.permissions.query({name:'clipboard-read'})).state!=='granted')return;
      const t=await navigator.clipboard.readText();
      if(t===V.answer||tail(t)===store().used||t.includes(MARK)||!hasList(t))return;
      if(V&&V.tab==='ai'&&!V.ai&&$('kur-paste'))load(t);
    }catch(e){}
  }
  return {card,open,openAI:week=>open('ai',week),resume,undo,canUndo:()=>!!last(),auto,suggest,final,apply,fromAI,readAnswer,makeDays,text,average,needs,pool};
})();
function mkUndoPlan(){return DayBuild.undo()}
