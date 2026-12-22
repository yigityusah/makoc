// Topic-level pace is descriptive only. Mixed tasks cannot be timed per topic.
function mkTopicPace(){
  const byTopic=new Map();
  for(const t of Object.values(T)){
    if(!t.done || t.cat!=='sb' || !(+t.actual>0) || !Number.isFinite(+t.actual) || !t.refs?.length)continue;
    const g=t.exam+' '+t.ders, items=t.refs.map(k=>ITEM[k]);
    if(!items.every(it=>it && it.soru>0 && MK[g]?.[it.konu]?.length===1))continue;
    const i=MK[g][items[0].konu][0];
    if(!items.every(it=>MK[g][it.konu][0]===i))continue;
    const key=g+'|'+i, stat=byTopic.get(key)||{seconds:0,count:0};
    stat.seconds+=+t.actual*60;
    stat.count+=items.reduce((sum,it)=>sum+Number(it.soru),0);
    byTopic.set(key,stat);
  }
  return byTopic;
}

function mkMastery(){
  const state=itemStatus(),dates=doneDates(),misses=missMap(),acc=accMap(),pace=mkTopicPace();
  const levels=['Yeniden çalış','Pekiştir','İyi','Veri bekliyor'];
  const folded=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  let exam=PV?.ex==='AYT'?'AYT':'TYT',groups=[];
  coachSheet('Konu hâkimiyeti',`
  <style>
    #mk-map{display:grid;gap:10px;min-width:0}
    #mk-map .mk-filters{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:8px}
    #mk-map .f{min-width:0}
    #mk-map select{font-size:.87rem;padding:10px 6px}
    #mk-map .mk-grid{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}
    #mk-map .mk-block h3{font-size:.93rem;margin:16px 0 9px}
    #mk-map .mk-cell{display:grid;gap:7px;text-align:left;padding:11px;align-content:space-between;min-width:0;border:1px solid var(--line);border-radius:12px;color:var(--ink);background:var(--sheet);overflow-wrap:anywhere}
    #mk-map .mk-cell strong{font-size:.88rem;line-height:1.3}
    #mk-map .mk-cell small{font-size:.77rem;line-height:1.4;color:var(--muted)}
    #mk-map .mk-cell span{display:flex;gap:5px;flex-wrap:wrap;align-items:center;justify-content:space-between;font-size:.79rem}
    #mk-map .mk-cell i{display:block;height:6px;border-radius:5px;background:var(--line);overflow:hidden}
    #mk-map .mk-cell i:before{display:block;content:"";height:100%;width:var(--fill);background:var(--tone)}
    #mk-map .mk-cell[data-l="0"]{--tone:#d45a59}
    #mk-map .mk-cell[data-l="1"]{--tone:#da9b28}
    #mk-map .mk-cell[data-l="2"]{--tone:#229474}
    #mk-map .mk-cell[data-l="3"] i{border:1px dashed var(--line);background:none}
    #mk-map .mk-cell:focus-visible{outline:2px solid var(--ink)}
    #mk-map .hint{margin:0}
  </style>
  <div id="mk-map">
    <div class="mk-filters">
      <div class="f"><label for="mk-ex">Sınav</label><select id="mk-ex"><option>TYT</option><option>AYT</option></select></div>
      <div class="f"><label for="mk-g">Ders</label><select id="mk-g"></select></div>
      <div class="f"><label for="mk-level">Durum</label><select id="mk-level"><option value="">Tümü</option>${levels.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')}<option value="due">Tekrar zamanı</option></select></div>
      <div class="f"><label for="mk-q">Konu ara</label><input type="search" id="mk-q" placeholder="Örn. Hücre"></div>
    </div>
    <p class="hint" id="mk-count" aria-live="polite"></p>
    <details><summary>Puan nasıl hesaplanıyor?</summary>
      <p class="hint">En az 10 sonuçlu sorudan sonra test başarısı, deneme başarısı, video ilerlemesi ve tekrar güncelliği 5, 4, 1 ve 1 ağırlıkla birleştirilir. Eksik ölçümler dışarıda kalır. Son tekrardan sonraki denemede yanlış veya boş varsa 10 puan düşülür.</p>
      <p class="hint">60 altı yeniden çalışma, 60–79 pekiştirme, 80 ve üzeri iyi düzeyi gösterir. Soru başına süre yalnızca tek konuya ait tamamlanmış testlerden gelir ve puanı etkilemez.</p>
    </details>
    <div id="mk-list"></div>
  </div>`);
  const list=$('mk-list'),subject=$('mk-g'),level=$('mk-level'),search=$('mk-q');
  function load(){
    exam=$('mk-ex').value;
    groups=PORD[exam]().map((g,gi)=>{
      const coverage=examCoverage(g,exam),rows=progG(g,state,dates,misses,acc).rows.map(r=>{
        const score=mastery(g,r,coverage,true),a=r.acc,e=coverage.topics.get(r.k);
        const count=e.questions+(a?a.d+a.y+a.b:0);
        const rev=revState(g,r.k,r.K?.t.date,coverage.index);
        const queued=!!S.rq?.[g]?.[r.k];
        const active=!!(r.K?.t.on || rev.lastReview);
        const due=queued || (!rev.end && active && rev.eff<=today);
        const pending=coverage.index.reviews.get(g+'|'+r.k)?.find(t=>!t.done&&t.date>=today);
        if(pending)rev.plan=pending.date;
        rev.step=queued || rev.end || !active?'rq':rev.s;
        const status=score==null?3:score<60?0:score<80?1:2;
        return {r,score,count,rev,due,status};
      });
      return {g,gi,coverage,rows};
    });
    subject.innerHTML='<option value="">Tüm dersler</option>'+groups.map(({g,gi})=>'<option value="'+gi+'">'+esc(g.slice(g.indexOf(' ')+1))+'</option>').join('');
    renderList();
  }
  function renderList(){
    const q=folded(search.value.trim());
    let total=0,rated=0,dueCount=0;
    list.innerHTML=groups.map(({g,gi,rows})=>{
      if(subject.value && Number(subject.value)!==gi)return '';
      const matches=rows.filter(x=>(!level.value || (level.value==='due'?x.due:Number(level.value)===x.status)) && folded(x.r.k).includes(q));
      if(!matches.length)return '';
      matches.sort((a,b)=>Number(b.due)-Number(a.due)||(a.score??101)-(b.score??101)||b.count-a.count);
      return '<section class="mk-block"><h3>'+esc(g)+'</h3><div class="mk-grid">'+matches.map(x=>{
        total++;if(x.due)dueCount++;if(x.score!=null)rated++;
        const badge=x.score==null?x.count+'/10 soru':x.score+'/100';
        return `<button class="mk-cell" data-l="${x.status}" data-g="${gi}" data-i="${x.r.i}" aria-expanded="false">
          <strong>${esc(x.r.k)}</strong><i aria-hidden="true" style="--fill:${x.score??0}%"></i>
          <span>${levels[x.status]} <b>${badge}</b></span>
          ${x.due?'<small>Tekrar zamanı</small>':''}</button>`;
      }).join('')+'</div></section>';
    }).join('');
    $('mk-count').textContent=total?total+' konu · '+rated+' puanlandı · '+dueCount+' tekrar zamanı':'Eşleşen konu yok. Aramayı veya filtreleri değiştir.';
  }
  function detail(b){
    const {g,rows,coverage}=groups[+b.dataset.g];
    const {r,score,rev,status,count}=rows[+b.dataset.i],a=r.acc,time=pace.get(g+'|'+r.i);
    const old=$('mk-detail'),active=b.getAttribute('aria-expanded')==='true';
    if(old){old.remove();list.querySelector('[aria-expanded="true"]').setAttribute('aria-expanded','false')}
    if(active)return;
    b.setAttribute('aria-expanded','true');
    const panel=document.createElement('div');
    panel.id='mk-detail';panel.style.gridColumn='1 / -1';panel.className='coach-line';
    const form=(v,label)=>'<button class="btn sm" data-lesson="'+v+'">'+label+'</button>';
    panel.innerHTML='<b>'+esc(r.k)+' · '+(score==null?'Puan için '+(10-count)+' soru daha':levels[status]+' · '+score+'/100')+'</b>'+
      '<span>Testler · '+(a?a.d+' doğru, '+a.y+' yanlış, '+a.b+' boş':'Henüz sonuç yok')+'</span>'+
      '<span>Denemeler · '+esc(coverage.label(r.k))+'</span>'+
      (time?'<span>Kayıtlı süre · '+Math.round(time.seconds/time.count)+' sn/soru ('+time.count+' soru)</span>':'')+
      (rev.s||rev.lastReview?'<span>Son tekrar · '+esc(dmy(rev.s?rev.d:rev.lastReview))+'</span>':'')+
      (rev.plan?'<span>Planlı tekrar · '+esc(nice(rev.plan))+'</span>':'')+
      '<div class="coach-actions">'+(r.src.some(x=>x.isV)?form('video','Video planla'):'')+
      (r.src.some(x=>x.s.type==='sb')?form('sb','Test planla'):'')+form('ser','Görev ekle')+
      (!rev.plan?form('rev','Tekrar planla'):'')+'</div>'+
      (r.src.length?'<details><summary>Kaynak ilerlemesi</summary>'+r.src.map(x=>'<p class="hint">'+esc(x.s.name)+' · '+x.d+'/'+x.t+'</p>').join('')+'</details>':'');
    panel.querySelectorAll('[data-lesson]').forEach(btn=>btn.onclick=()=>{
      if(btn.dataset.lesson==='rev')openRevAdd(g,r.k,rev.step);
      else openAddFor(g,r.i,btn.dataset.lesson);
    });
    let last=b;
    while(last.nextElementSibling?.offsetTop===b.offsetTop)last=last.nextElementSibling;
    last.after(panel);
    panel.scrollIntoView({block:'nearest'});
  }
  $('mk-ex').value=exam;
  $('mk-ex').onchange=load;
  search.oninput=subject.onchange=level.onchange=renderList;
  list.onclick=e=>{const b=e.target.closest('.mk-cell');if(b)detail(b)};
  load();
}
