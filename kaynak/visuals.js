/* Makoç • Takvim ve raporlar için çevrimdışı SVG bileşenleri */
const Visual=(()=>{
  // Dört sekmeli klasik düzen yerel bir tercihtir, görevleri ve tema ayarlarını değiştirmez.
  let classic=false;
  try{classic=localStorage.getItem('mk-classic')==='1'}catch{}
  function layout(value){
    classic=value;
    document.body.classList.toggle('classic',value);
    $('modern-layout').media=value?'not all':'all';
  }
  layout(classic);
  // Uygulama modunda çalışılan süre, Planlama modunda planlanan süre günlük hedefle karşılaştırılır.
  function dayNote(planning,shown,goal,rest){
    const gap=Math.round(goal)-Math.round(shown);
    // Telafi gününde günlük hedef aranmaz, yalnız o güne konan iş sayılır.
    if(rest)return planning||!goal?'Telafi günü':gap>0?`Telafi günü · <b>${fmt(gap)}</b> kaldı`:'Telafi günü · işler bitti';
    if(planning)return gap>0?`Planda <b>${fmt(gap)}</b> eksik`:gap<0?`Plan hedefi <b>${fmt(-gap)}</b> aşıyor`:'Plan hedefle aynı';
    return gap>0?(cur<today?`Hedefin <b>${fmt(gap)}</b> altında kaldı`:`Hedefe <b>${fmt(gap)}</b> kaldı`):gap<0?`Hedefi <b>${fmt(-gap)}</b> aştın`:'Günlük hedef tamamlandı';
  }
  function classicDay({done,plan,goal,count,total,mode,rest}){
    const planning=mode==='plan',shown=planning?plan:done;
    const scale=Math.max(1,goal,done,plan);
    return `<div class="sumtop">${gauge(goal?shown/goal:0,planning?'plan':'hedef')}
      <div class="sumt"><h2>${esc(nice(cur))}${cur===today?' <span class="tday">Bugün</span>':''}${planning?' <span class="tday tplan">Planlama</span>':''}</h2>
      <div class="sumk num"><span><small>Plan</small><b>${fmt(plan)}</b></span><span><small>Çalışılan</small><b>${fmt(done)}</b></span><span><small>Görev</small><b>${count}/${total}</b></span></div></div></div>
      <div class="bar"><i class="d" style="width:${100*done/scale}%"></i><i class="p" style="width:${100*Math.max(0,plan-done)/scale}%"></i></div>
      <div class="sline num"><span>${rest?'':`Günlük hedef <b>${fmt(goal)}</b>`}</span><span>${dayNote(planning,shown,goal,rest)}</span></div>`;
  }
function bars(vals,labels,goal,nowIdx,fmtv){
  const mx=Math.max(goal||0,...vals,1);
  return '<div class="chart" style="--n:'+vals.length+'">'+(goal?'<div class="goal" style="bottom:calc('+(goal/mx)+' * (100% - 34px) + 28px)" title="Hedef"></div>':'')+
    vals.map((v,i)=>'<div class="c'+(i===nowIdx?' now':'')+'"><small class="num">'+(v?fmtv(v):'')+'</small><i style="height:calc('+(v/mx)+' * (100% - 34px))"></i><em>'+esc(labels[i])+'</em></div>').join('')+'</div>';
}
  function classicSubjects(by){
  const mx=Math.max(1,...Object.values(by).map(o=>Math.max(o.p,o.d)));
  return '<div class="box"><h3>Ders bazında</h3>'+(Object.keys(by).length?'<div class="hgrid">'+Object.entries(by).sort((x,y)=>y[1].p-x[1].p).map(([k,o])=>'<div class="hrow"><span><span class="dsw" style="--dc:'+dcolor(k==='Diğer'?'':k)+'"></span>'+esc(k)+'</span><div class="t" title="Çalışılan / planlanan"><i style="width:'+(o.d/mx*100)+'%;background:'+dcolor(k==='Diğer'?'':k)+'"></i><i style="width:'+(Math.max(0,o.p-o.d)/mx*100)+'%;background:var(--line);filter:brightness(.85)"></i></div><span class="v num">'+esc(fmt(o.d))+' / '+esc(fmt(o.p))+'</span></div>').join('')+'</div>':'<p class="hint" style="margin:0">Bu hafta görev yok.</p>')+'</div>';
  }
  const shapes={
    makonu:['M3 8h4m-4 4h4m-4 4h4m4-8a2.4 2.4 0 1 1 4 1.8q-1.6 1-1.6 2.2m0 3h.01','M7 3h11q2 0 2 2v14q0 2-2 2H7q-2 0-2-2V5q0-2 2-2Z'],
    cal:['M3 10h18M8 2.8v4M16 2.8v4M8 14h1M12 14h1M8 17.5h1','M7 5h10q4 0 4 4v8q0 4-4 4H7q-4 0-4-4V9q0-4 4-4Z'],
    week:['M4 19V9m5 10V4m5 15v-7m5 7V7M3 21h18','M7 5h4v14H7zm10 3h4v11h-4z',true],
    prog:['M4 17l5-5 3 2 8-9m-6 0h6v6','M3 21v-4l6-5 3 2 8-9v16Z',true],
    den:['M8 3v4h8V3zM9 13l2.3 2.2L16 10.5','M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2'],
    bell:['M10 20.5q2 2 4 0M12 2v1.5','M5.7 10a6.3 6.3 0 1 1 12.6 0c0 3.8 2.5 4.7 2.2 6.2-.3 1.6-16.7 1.6-17 0C3.2 14.7 5.7 13.8 5.7 10Z'],
    settings:['M3 7h9m6 0h3M3 17h3m6 0h9','M18 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM12 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
    flag:['M5 21V4','M5 4c5-4 9 4 15 0v10c-6 4-10-4-15 0Z'],
    flame:['M12 21q-4-2 .5-7 3.8 4.3-.5 7','M8 12q4-4 2.5-10c7.7 5.7 9 9.3 9 12a7.5 7.5 0 0 1-15 0q0-3 2.5-6Z'],
    clock:['M12 6.8v5.4l3.5 2.1','M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0Z'],
    video:['M10 8.7 15 12l-5 3.3Z','M6 4.5h12q3.5 0 3.5 3.5v8q0 3.5-3.5 3.5H6q-3.5 0-3.5-3.5V8q0-3.5 3.5-3.5Z'],
    sb:['M12 6v14','M2.5 4q5-1.5 9.5 2 4.5-3.5 9.5-2v14q-5-1.5-9.5 2-4.5-3.5-9.5-2Z'],
    ser:['m14 6 4 4M13 20h8','m3 21 1-5L16.5 3.5a2.8 2.8 0 0 1 4 4L8 20Z'],
    done:['m8 12 2.6 2.8L16 9','M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 0 1 18.6 0Z'],
    plan:['M3 6l2 2 4-4m4 2h8M3 13l2 2 4-4m4 2h8M4 20h17'],
    spark:['M18 2v6m-3-3h6m-2 11v4m-2-2h4','M9.5 4.5c1 6 1.8 7 7.5 8.5-5.7 1.5-6.5 2.5-7.5 8.5C8 15.5 7 14.5 2 13c5-1.5 6-2.5 7.5-8.5Z'],
    pie:['M14 2a9 9 0 0 1 8 8h-8Z','M10 3.5a9 9 0 1 0 10.5 10H10Z'],
    steps:['m8 6 4-4 4 4M12 2v13M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6'],
    repeat:['M3 10a8.8 8.8 0 0 1 15.2-4L21 9m0-6v6h-6m6 5A8.8 8.8 0 0 1 5.8 18L3 15m0 6v-6h6'],
    pdf:['M12 6v15M2 4c4-1 7 0 10 2 3-2 6-3 10-2v15c-4-1-7 0-10 2-3-2-6-3-10-2Z'],
    circle:['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'],
    gor:['M12 3v18','M21 12a9 9 0 1 0-9 9V3a9 9 0 0 1 9 9 9 9 0 0 1-9 9'],
    search:['M16 16l5 5','M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z'],
    more:['M5 12h.01M12 12h.01M19 12h.01'],
    sort:['M4 6h16M4 12h11M4 18h6'],
    plus:['M5 12h14M12 5v14'],left:['m14.5 5-7 7 7 7'],right:['m9.5 5 7 7-7 7']
  };
  const alias={newcoach:'settings',gd:'den',rut:'repeat',tek:'bell',mak:'clock',aix:'spark',hes:'steps',ai:'spark'};
  function icon(name){
    const [line,shade,fillOnly]=shapes[alias[name]||name]||shapes.circle;
    return `<svg class="vi" aria-hidden="true" viewBox="0 0 24 24">${shade?`<path fill="currentColor" fill-opacity=".15" ${fillOnly?'stroke="none"':''} d="${shade}"/>`:''}<path d="${line}"/></svg>`;
  }
  function init(){
    document.querySelectorAll('#tbin .tb').forEach(btn=>btn.querySelector('svg').outerHTML=icon(btn.dataset.v));
    for(const [id,key] of Object.entries({bellbtn:'bell',setbtn:'settings',fab:'plus'}))$(id).querySelector('svg').outerHTML=icon(key);
    $('prev').innerHTML=icon('left');$('next').innerHTML=icon('right');
  }
  function gauge(ratio,label,start=0){
    const pct=Math.max(0,Math.min(100,ratio*100)),offset=(100-pct).toFixed(3);
    if(classic)return `<span class="pring" style="--p:${pct/100}"><span><b class="num">%${Math.round(pct)}</b><small>${esc(label)}</small></span></span>`;
    return `<span class="vgauge" style="--offset:${offset};--start:${100-start*100}">
      <svg viewBox="0 0 112 112" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="8">
        <circle opacity=".38" cx="56" cy="56" r="53" pathLength="120" stroke-dasharray=".45 3.55" stroke-width="3"/>
        <circle opacity=".17" cx="56" cy="56" r="44"/>
        ${pct?`<circle class="vfill" cx="56" cy="56" r="44" pathLength="100" transform="rotate(-90 56 56)" stroke-dasharray="100" stroke-dashoffset="${offset}" stroke-linecap="round"/>`:''}
      </svg><b>%${Math.round(pct)}</b><small>${esc(label)}</small></span>`;
  }
  // Ufuk çizgisi, gökyüzü ve dağlar tema paletini kullanır.
  const horizon=`<svg class="vhorizon" viewBox="0 0 440 130" preserveAspectRatio="none" aria-hidden="true">
    <g fill="currentColor"><circle cx="230" cy="23" r="1.3"/><circle cx="265" cy="43" r="1"/><circle cx="418" cy="22" r="1.6"/><circle cx="306" cy="19" r="1"/>
      <path d="m288 22 1.3 4.7L294 28l-4.7 1.3L288 34l-1.3-4.7L282 28l4.7-1.3Z"/>
      <path opacity=".12" d="m0 120 95-17 32 3 66-25 24 5 57-31 58 32 15-10 37 4 56-32v81H0Z"/>
      <path opacity=".16" d="m0 119 104-13 44 6 29-8 19 1 25-11 21-5 60-19 25 3 40 30 37-14 36-4v45H0Z"/>
      <path opacity=".16" d="m0 105 104 1 20 4 15-4 83 10 47-14 44-2 21-5 50-3 56-24v62H0Z"/>
    </g>
    <path fill="var(--sky)" opacity=".65" d="m0 116 60-6 134 11 28-5 34 2 30-6 25-2 15-6 24 2 54-11 36-1v36H0Z"/>
  </svg>`;
  const sea=`<svg class="vhorizon sea" viewBox="0 0 440 130" preserveAspectRatio="none" aria-hidden="true">
    <g fill="currentColor">
      <path opacity=".16" d="M0 85Q75 65 151 84T302 77T440 66V130H0Z"/>
      <path opacity=".22" d="M0 94Q62 118 146 93T305 94T440 83V130H0Z"/>
      <path fill="#006ba1" opacity=".8" d="M0 118Q78 78 195 109T360 102Q400 91 440 109V130H0Z"/>
      <path opacity=".26" d="M0 120Q48 143 137 119T300 116T440 110V130H0Z"/>
    </g>
    <path d="M120 92Q168 73 211 80M248 105Q302 124 344 109M358 117Q406 103 436 115" fill="none" stroke="currentColor" opacity=".45"/>
  </svg><svg class="sail" viewBox="0 0 64 94" aria-hidden="true">
    <circle cx="32" cy="36" r="27" fill="currentColor" opacity=".09"/>
    <circle cx="32" cy="36" r="20" fill="currentColor" opacity=".14"/>
    <path d="M3 8q4-1 6 3 2-5 7-5M14 17q3-1 5 2 1-3 5-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M32 21 12 56 32 52Z" fill="#fff"/><path d="M35 29q12 13 15 24l-15-2Z" fill="currentColor"/>
    <path d="m9 60 47-5-7 9H16Z" fill="#fff"/>
    <path d="M6 69q7-2 16 0t16 0 18-1M23 75h16M27 81h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
  </svg>`;
  function taskStatus(state){
    if(state==='done')return `<span class="task-state"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="m3 9 4 4 8-9" pathLength="1"/></svg>Tamamlandı</span>`;
    if(state==='part')return `<span class="task-state">${icon('clock')}Yarım</span>`;
    return '';
  }
  function day({done,plan,goal,count,total,previous,ocean,mode,rest}){
    if(classic)return classicDay({done,plan,goal,count,total,mode,rest});
    const planning=mode==='plan',shown=planning?plan:done,note=dayNote(planning,shown,goal,rest);
    const tasks=planning?'':ocean&&total?`<span class="sea-count${count===total?' all':''}">${icon('done')}<b>${count}/${total}</b><span class="vword"> tamamlandı</span></span>`:
      `<span>${icon('done')} Görev <b>${count}/${total}</b></span>`;
    return `<div class="vsky${planning?' vplan':''}">${ocean?sea:horizon}
      <div class="vnow"><h2>${planning?'<span class="vmode">Planlama</span>':''}${cur===today?'Bugün · '+esc(dmy(cur)):esc(nice(cur))}</h2>
        <div class="velapsed"><strong>${fmt(shown)}</strong>${rest&&(planning||!goal)?'':` <span>/ ${fmt(goal)}</span>`}</div>
        <div class="vnote">${note}</div>
      </div>${gauge(goal?shown/goal:0,planning?'plan':'hedef',previous)}
    </div><div class="vstrip">${planning?`<span>${icon('done')} Çalışılan <b>${fmt(done)}</b></span>`:`<span>${icon('clock')} Plan <b>${fmt(plan)}</b></span>`}${tasks}</div>`;
  }
  // Uygulama modunda görev eklenmez; boş gün Planlama'ya nasıl geçileceğini söyler.
  function empty(mode,simple=false,canPlan=false){
    const planning=mode==='plan';
    if(classic)return '<div class="empty">Bu gün için görev yok. '+(planning?'Sağ alttaki + ile görev ekleyebilirsin.':'Program hazırlamak için halkaya iki kez dokun.')+'</div>';
    return `<div class="vempty">
      <svg viewBox="0 0 180 98" width="152" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M23 60C5 23 66 1 108 12s60 27 47 54-115 30-132-6Z" fill="var(--mark-soft)"/>
        <g stroke="var(--mark)" stroke-width="2"><path d="m20 32 8-1m-4-4v9m121 20 11-3m-7-4 3 11M44 8l3 5" />
         <g transform="rotate(-10 87 50)">
          <rect x="52" y="17" width="67" height="68" rx="8" fill="var(--mark)"/>
          <rect x="48" y="14" width="67" height="68" rx="8" fill="var(--sheet)"/>
          <path d="M48 30h67M63 10v9m35-9v9M59 43l3 3 6-7m-9 18 3 3 6-7"/>
          <path opacity=".44" d="M77 43h25M77 57h17M59 71h24"/>
         </g>
         <path d="m99 66 26-41q3-5 8-2t3 8l-26 41-13 8Z" fill="var(--sheet)"/>
         <path d="m100 65 20-32 11 7-20 32Z" fill="var(--mark)"/>
         <path d="m106 61 15-23" stroke="var(--sheet)" opacity=".55"/>
        </g></svg>
      <b>Bu gün için görev yok</b>${simple?`<div class="mk-empty">
        <button class="btn primary" data-mk="add">${icon('plus')} Görev ekle</button>
        ${canPlan?'<button class="btn" data-mk="plan">Program kur</button>':''}
      </div>`:planning?`<button class="btn primary" id="vadd">${icon('plus')} Görev ekle</button>`:
      '<span>Program hazırlamak için halkaya iki kez dokun.</span>'}</div>`;
  }

  // Gün ve hafta grafikleri süreleri dakika olarak alır. Saat ekseni ve bilgi satırı aynı değerleri kullanır.
  function columns(id,rows,selected,goal=0){
    const daily=id==='vdaily',top=Math.max(60,goal,...rows.flatMap(r=>[r.actual,r.plan||0]));
    if(classic)return '<div class="box"><h3>'+(daily?'Günlük':'Son 8 hafta')+' (saat)</h3>'+bars(rows.map(r=>r.actual/60),rows.map(r=>r.label),goal/60,selected,nf1)+'</div>';
    const step=[15,30,60,90,120,180,240,300,360,480,600,720,900,1200,1800,2400].find(n=>n*4>=top)||Math.ceil(top/240)*60;
    const max=step*4;
    const bar=(n,k)=>`<i class="${k}" style="height:${n/max*100}%"></i>`;
    const caption=r=>`${r.title} · ${fmt(r.actual)} çalışıldı${daily?' · '+fmt(r.plan)+' planlandı':''}`;
    return `<section class="box vchart" id="${id}">
      <h3>${icon('week')}${daily?'Günlük çalışma':'Son 8 hafta'}</h3>
      <div class="vkey">${daily?'<span class="vplan">Planlanan</span>':''}<span>Çalışılan</span>
        ${goal?`<span class="vgoal">Hedef ${fmt(goal)}</span>`:''}</div>
      <div class="vplot" style="--count:${rows.length}">
        ${[0,1,2,3,4].map(i=>`<div class="vrule" style="bottom:${25*i}%"><span>${String(i*step/60).replace('.',',')} sa</span></div>`).join('')}
        ${rows.map((r,i)=>`<button type="button" aria-pressed="${i===selected}" aria-label="${esc(caption(r))}" style="--delay:${i*32}ms">
          ${daily?bar(r.plan,'vplan'):''}${bar(r.actual,'vactual')}<span>${esc(r.label)}</span></button>`).join('')}
        ${goal?`<i class="vtarget" style="bottom:${goal/max*100}%"></i>`:''}
      </div>
      <div class="vinspect" aria-live="polite">${esc(caption(rows[selected]))}</div>
    </section>`;
  }
  function wireColumns(id){
    if(classic)return;
    const root=$(id),out=root.querySelector('.vinspect'),buttons=[...root.querySelectorAll('button')];
    const select=b=>{
      if(b.matches('[aria-pressed="true"]'))return;
      buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
      out.textContent=b.getAttribute('aria-label');
    };
    buttons.forEach((b,i)=>{
      b.onfocus=b.onclick=()=>select(b);
      b.onpointerenter=e=>{if(e.pointerType==='mouse')select(b)};
      b.onkeydown=e=>{
        const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[e.key];
        if(next!=null){e.preventDefault();buttons[next]?.focus()}
      };
    });
  }
  function subjects(by){
    if(classic)return classicSubjects(by);
    const rows=Object.entries(by).sort((a,b)=>b[1].d-a[1].d||b[1].p-a[1].p);
    const total=rows.reduce((a,[,o])=>a+o.d,0);
    const color=k=>dcolor(k==='Diğer'?'':k);
    let offset=0;
    const segments=rows.map(([k,o])=>{
      if(!o.d)return '';
      const part=o.d/total*100,start=offset;offset+=part;
      return `<circle cx="60" cy="60" r="50" pathLength="100" stroke="${color(k)}" stroke-dasharray="${part} 100" stroke-dashoffset="-${start}"/>`;
    }).join('');
    return `<section class="box vsubjects"><h3>${icon('pie')} Ders bazında</h3>
      ${!rows.length?'<p class="hint">Bu hafta için planlanmış görev yok.</p>':`
      <div class="vsplit">
        <div class="vdonut"><svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke-width="13">
          <circle cx="60" cy="60" r="50" stroke="var(--line)"/>${segments}
        </svg><b>${fmt(total)}</b><span>Çalışılan</span></div>
        <div class="vdata"><div class="vrowhead"><span>Ders ve payı</span><span>Çalışılan</span><span>Plan</span></div>
        ${rows.map(([k,o])=>`<div><span><i class="dsw" style="--dc:${color(k)}"></i>${esc(k)}${total?` <small>%${nf1(o.d/total*100)}</small>`:''}</span><b>${fmt(o.d)}</b><span>${fmt(o.p)}</span></div>`).join('')}</div>
      </div>`}</section>`;
  }

  // Birbirine yakın ve eksi netleri de göster. Hareketli ortalama ilk beş deneme tamamlanınca başlar.
  function netScale(values){
    const min=Math.min(...values),max=Math.max(...values);
    const step=[.5,1,2,2.5,5,10,15,20,25,30,40,50].find(v=>v*4>=max-min)||Math.ceil((max-min)/4);
    let lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
    if(hi===lo){lo-=step;hi+=step}
    return {lo,hi,step};
  }
  function rolling(points){
    let total=0;
    return points.map(({n},i)=>{
      total+=n;
      if(i>=5)total-=points[i-5].n;
      return i<4?null:total/5;
    });
  }
  function drawNet(series,goal){
    const fig=$('nchart'),P=series?.pts;
    if(!fig||!P||P.length<2)return;
    const n=P.length,avg=rolling(P),hasGoal=Number.isFinite(goal);
    const {lo,hi,step}=netScale(P.map(p=>p.n).concat(hasGoal?[goal]:[]));
    const w=fig.clientWidth||300,h=w>620?258:213,left=37,right=w-12,top=16,base=h-27;
    const X=i=>left+(right-left)*i/(n-1),Y=v=>base-(v-lo)*(base-top)/(hi-lo);
    const xy=(i,v)=>X(i).toFixed(1)+','+Y(v).toFixed(1);
    let grid='',labels='';
    for(let v=lo;v<=hi;v+=step){
      grid+=`<path class="ngrid" d="M${left} ${Y(v)}H${right}"/><text class="nax" x="${left-7}" y="${Y(v)+4}" text-anchor="end">${nfmt(v)}</text>`;
    }
    const intervals=Math.max(1,Math.min(n-1,Math.floor((right-left)/68)));
    for(let j=0;j<=intervals;j++){
      const i=Math.round(j*(n-1)/intervals);
      labels+=`<text class="nax" x="${X(i)}" y="${h-5}" text-anchor="${j===0?'start':j===intervals?'end':'middle'}">${esc(dmy(P[i].date))}</text>`;
    }
    const path='M'+P.map((p,i)=>xy(i,p.n)).join('L');
    const trend=n>=5?'M'+avg.slice(4).map((a,i)=>xy(i+4,a)).join('L'):'';
    const dots=P.map((p,i)=>(right-left)/(n-1)>=13||i===n-1?`<circle class="ndot" cx="${X(i)}" cy="${Y(p.n)}" r="${i===n-1?5:3.8}"/>`:'').join('');
    fig.innerHTML=`<div class="vkey"><span>Net</span>${n>=5?'<span class="vmean">5 deneme ortalaması</span>':''}${hasGoal?`<span class="vgoal">Hedef ${nfmt(goal)}</span>`:''}</div>
      <svg id="nsvg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" tabindex="0" role="slider" aria-label="${esc(series.lbl)} netleri" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${n}">
        <defs><linearGradient id="vshade" x2="0" y2="1"><stop stop-color="var(--viz)" stop-opacity=".22"/><stop offset="1" stop-color="var(--viz)" stop-opacity=".01"/></linearGradient></defs>
        ${grid}${labels}
        <path class="varea" fill="url(#vshade)" d="${path}L${right} ${base}H${left}Z"/>
        ${hasGoal?`<path d="M${left} ${Y(goal)}H${right}" stroke="var(--ink)" stroke-dasharray="5 4" fill="none"/>`:''}
        <path class="nline" pathLength="1" d="${path}"/>
        ${trend?`<path d="${trend}" fill="none" stroke="var(--trend)" stroke-width="2.25" stroke-linejoin="round" stroke-dasharray="4 3"/>`:''}
        ${dots}
        <path class="ncross" id="ncross" stroke-dasharray="3 3"/>
        <circle class="nhot" id="nhot" r="5.5"/>
      </svg>
      <div id="ntip" class="vinspect" aria-live="polite"></div>`;
    const svg=$('nsvg'),tip=$('ntip'),cross=$('ncross'),hot=$('nhot');
    function show(i){
      if(i===_nsel&&tip.childElementCount)return;
      _nsel=i;
      const p=P[i];
      hot.setAttribute('cx',X(i));hot.setAttribute('cy',Y(p.n));
      cross.setAttribute('d',`M${X(i)} ${top}V${base}`);
      tip.innerHTML=`<span>${esc(dmy(p.date))} · ${esc(p.ad)}</span><b>${nfmt(p.n)} net</b><small>${esc(p.d)} D · ${esc(p.y)} Y · ${esc(p.b)} B${avg[i]==null?'':'  ·  Son 5 ort. '+nfmt(avg[i])}</small>`;
      svg.setAttribute('aria-valuenow',i+1);svg.setAttribute('aria-valuetext',tip.innerText.replaceAll('\n',', '));
    }
    const select=e=>{
      const box=svg.getBoundingClientRect(),x=(e.clientX-box.left)*w/box.width;
      show(Math.max(0,Math.min(n-1,Math.round((x-left)*(n-1)/(right-left)))));
    };
    svg.onpointermove=svg.onpointerdown=select;
    svg.onkeydown=e=>{
      const i={ArrowLeft:_nsel-1,ArrowRight:_nsel+1,ArrowUp:_nsel+1,ArrowDown:_nsel-1,Home:0,End:n-1,Escape:n-1}[e.key];
      if(i!=null){e.preventDefault();show(Math.max(0,Math.min(n-1,i)))}
    };
    show(_nsel>=0&&_nsel<n?_nsel:n-1);
  }
  return {layout,get classic(){return classic},init,icon,gauge,day,taskStatus,empty,columns,wireColumns,subjects,drawNet};
})();
Visual.init();
