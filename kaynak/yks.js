// YKS çalışma araçları. Başarı ve net ölçümleri ayrı tutulur.
const YksLab=(()=>{
  const geo='TYT-AYT Geometri', past=/*PAST_YKS*/null;
  const pct=(n,total)=>total?'%'+Math.round(100*n/total):'—';
  const hint=s=>`<p class="hint">${s}</p>`;
  const row=(a,b,c='')=>`<div class="yl-row"><div><b>${a}</b><small>${c}</small></div><strong>${b}</strong></div>`;
  const cards=items=>'<div class="coach-stats">'+items.map(([k,v])=>`<span>${k}<b>${v}</b></span>`).join('')+'</div>';
  const btn=(id,label,main=false)=>`<button type="button" class="btn ${main?'primary':'sm'}" id="yl-${id}">${label}</button>`;
  const field=(title,id,html)=>`<div class="f"><label for="yl-${id}">${title}</label>${html}</div>`;
  const input=(id,label,value='',attrs='')=>field(label,id,`<input id="yl-${id}" value="${esc(String(value))}" ${attrs}>`);
  const opt=(v,s,selected)=>`<option value="${esc(String(v))}" ${String(v)===String(selected)?'selected':''}>${esc(String(s))}</option>`;
  const choose=(id,label,items,value)=>field(label,id,`<select id="yl-${id}">${items.map(x=>Array.isArray(x)?opt(x[0],x[1],value):opt(x,x,value)).join('')}</select>`);
  const el=id=>$('yl-'+id),val=id=>el(id).value,click=(id,fn)=>{if(el(id))el(id).onclick=fn};
  const list=(sel,fn)=>$('panel').querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
  const all=()=>Object.values(T);
  const empty=()=>({d:0,y:0,b:0});
  const size=v=>(+v.d||0)+(+v.y||0)+(+v.b||0);
  const total=vs=>vs.reduce((s,v)=>{for(const k of ['d','y','b'])s[k]+=+v[k]||0;return s},empty());
  const result=v=>`${v.d} D · ${v.y} Y · ${v.b} B`;
  const score=v=>nfmt(v.d-v.y/4);
  const nonneg=n=>n!=null&&Number.isInteger(+n)&&+n>=0;
  const good=v=>v&&[v.d,v.y,v.b].every(nonneg)&&size(v)>0;
  const key=(g,k)=>g+'|'+k;
  const lab=(name,body,footer='',back)=>{
    coachSheet(name,`<section class="yl">${back?btn('back','‹ Geri'):''}${body}</section>`,footer);
    if(back)click('back',back);
  };
  const save=(obj,prop,v)=>{obj[prop]=v;saveSettings()};
  const store=(field,id,v)=>{
    const map={...S[field]};
    if(v==null)delete map[id];else map[id]=v;
    save(S,field,map);
  };
  const screens={
    analysis:['Net potansiyelim','İşlenen ve bekleyen konular',()=>analysis()],
    order:['Strateji ve yorgunluk','Sıralama, süre ve üç bölüm',()=>strategy()],
    pair:['İki günlük prova','TYT + AYT karneleri',()=>pair()],
    types:['Soru tipleri','0 bilgi ve soru arşivi',()=>archive()],
    memory:['Kalıcılık sınavı','Hatırlama ve unutma haritası',()=>memory()],
    books:['Kaynak verimi','Önceki ve sonraki denemeler',()=>efficiency()],
    sim:['Senaryo simülatörü','Süre ve bitiş tarihleri',()=>scenario()],
    past:['Çıkmış sorular','Yıl ve konu takibi',()=>pastPapers()],
    geo:['Geometri ilk hamle','Çiz, düşün, kontrol et',()=>geometry()]
  };
  const launch=(id,label)=>`<button class="btn sm" data-yks="${id}">${label||screens[id][0]}</button>`;
  // Açılır menü: sık kullanılanlar üstte ve vurgulu, her seçenek tek satır açıklamalı.
  const menus={
    false:['YKS · Çalışma araçları',[['memory','Bitirdiğin konuları ne kadar hatırladığını ölç'],['past','Konuların yıllara göre kaç soru çıktığını gör'],['types','Bilmediğin soru tiplerini sakla, sonra tekrar çöz'],['geo','Geometri sorusunda ilk adımı çizerek bul'],['books','Hangi kaynağın netini artırdığını karşılaştır'],['sim','Günlük süre değişirse bitiş tarihini dene']]],
    true:['YKS · Deneme araçları',[['analysis','Konu bitince kazanılabilecek neti hesapla'],['types','Denemede çıkan bilinmeyen soru tiplerini kaydet'],['order','Bölüm sırasını ve süre dağılımını planla'],['pair','Aynı haftanın TYT ve AYT karnelerini birlikte oku']]]
  };
  function menu(exams){
    const [title,set]=menus[!!exams];
    return `<details class="coach yl-menu"><summary><span>${title}</span><small>${set.length} araç</small></summary><div>${set.map(([id,about],i)=>`<button type="button" data-yks="${id}"${i<2?' class="yl-top"':''}><b>${screens[id][0]}</b><small>${about}</small></button>`).join('')}</div></details>`;
  }
  document.addEventListener('click',e=>{
    const id=e.target.closest('[data-yks]')?.dataset.yks;
    if(id)openShortcut(id);
  });

  // Bitirme tarihinin tekrar çözüldükçe ileri kaymasını engelle.
  function completion(){
    const first={...S.pre},dates=new Map();
    for(const t of all())for(const ref of (t.done?t.refs:t.seen)||[]){
      const d=t.finishedOn||t.date;
      if(!first[ref]||d<first[ref])first[ref]=d;
    }
    for(const g of Object.keys(MUF))for(const a of konuStat(g,first))
      if(a.t.on&&a.t.date)dates.set(key(g,a.k),a.t.date);
    return dates;
  }
  // Aynı matematik karnesindeki geometri ayrıntısı iki kez toplanmaz.
  function examData(rec,branch=false){
    const groups=branch?{[dkey(rec)]:rec.karne}:examGroups(rec),entries=[],totals=[];
    const known=Object.entries(groups).filter(([,o])=>o&&o.d!=null);
    for(const [g,o] of Object.entries(groups)){
      if(!o)continue;
      if(o.d!=null)totals.push(o);
      const qs=branch&&ITEM[rec.refs?.[0]]?.meta?.q;
      const local=new Map();
      if(qs&&qs.length===o.qs?.length&&/^[dyb]+$/.test(o.qs)){
        qs.forEach((q,i)=>{
          const k=q[1]||'Diğer';
          if(!local.has(k))local.set(k,empty());
          local.get(k)[o.qs[i]]++;
        });
      }else if(!branch){
        for(const [k,n] of Object.entries(o.q||{})){
          const [y,b]=o.k?.[k]||[0,0];
          if(nonneg(n)&&nonneg(y)&&nonneg(b)&&+n>=+y+ +b&&+n>0)local.set(k,{d:n-y-b,y:+y,b:+b});
        }
      }
      for(const [k,v] of local)entries.push({g,k,...v});
    }
    const counts=total(totals);
    if(branch&&rec.lab?.distribution?.length){
      entries.splice(0,entries.length,...rec.lab.distribution.map(x=>({...x})));
    }
    if(branch&&rec.ders==='Matematik'){
      for(const v of entries)if(!MUF[v.g]?.some(([name])=>name===v.k)&&MUF[geo].some(([name])=>name===v.k))v.g=geo;
    }
    const id=(branch?'b:':'g:')+rec.id;
    return {id,rec,branch,entries,groups,counts,date:rec.date,name:branch?denT(rec):rec.ad||rec.exam,
      complete:!!totals.length&&totals.every(good),exam:rec.exam,net:totals.length&&totals.every(v=>nonneg(v.y))?+scoreNum(counts):null,
      signature:[rec.exam,branch?'b':'g',...known.map(([g,o])=>g+' '+size(o)).sort()].join(' · ')};
  }
  const scoreNum=v=>v.d-v.y/4;
  function exams(){
    return [...Object.values(D).map(r=>examData(r)),...all().filter(t=>t.cat==='den'&&t.done&&t.karne?.d!=null).map(t=>examData(t,true))].sort((a,b)=>b.date.localeCompare(a.date));
  }
  const title=a=>a.date+' · '+a.exam+' · '+a.name;
  const current=(a)=>a&&(a.branch?T:D)[a.rec.id]===a.rec;
  function commit(a,changes){
    if(!current(a)){toast('Kayıt değişti. Denemeyi yeniden aç.');return false}
    a.rec.lab={...a.rec.lab,...changes};
    if(a.branch)put(a.rec);else saveDen(a.rec);
    render();return true;
  }
  const chooseExam=(L,id)=>L.find(a=>a.id===id)||L.find(a=>a.branch===(denKind==='b')&&(!denEx||a.exam===denEx))||L[0];
  const picker=(L,a)=>choose('exam','Deneme',L.map(x=>[x.id,title(x)]),a.id);
  function noExams(){
    lab('Deneme araçları',hint('Bir genel deneme karnesi ekle veya branş denemesi tamamla.'),btn('new','Karne ekle',true));
    click('new',()=>openDenEdit({id:uid(),date:today,ad:'',exam:'TYT',g:{},src:'el'},true));
  }
  function potential(a,dates,g=''){
    const rows=a.entries.filter(r=>(!g||r.g===g||a.branch)&&DenTopics.all(r.g).includes(r.k));
    const learned=[],pending=[];
    for(const r of rows){
      const d=dates.get(key(r.g,DenTopics.parent(r.g,r.k)));
      (d&&d<=a.date?learned:pending).push(r);
    }
    const covered=total(rows),counts=g?a.groups[g]:a.counts;
    const full=g?good(counts):a.complete;
    const exceeds=(v,limit)=>['d','y','b'].some(f=>v[f]>limit[f]);
    const bad=full&&exceeds(covered,counts)||!a.branch&&Object.entries(a.groups).some(([subject,limit])=>
      good(limit)&&exceeds(total(rows.filter(x=>x.g===subject)),limit));
    return {learned,pending,counts,full,bad,covered,unknown:full?size(counts)-size(covered):null};
  }

  function branchTopics(a){
    const g=dkey(a.rec),subjects=[g,...(a.rec.ders==='Matematik'?[geo]:[])].filter(x=>MUF[x]);
    const selected=a.rec.lab?.distribution||a.entries;
    const fields=subjects.flatMap(subject=>MUF[subject].map(([k])=>({g:subject,k})));
    for(const subject of subjects){
      const base=new Set(MUF[subject].map(([k])=>k));
      for(const k of DenTopics.all(subject))if(!base.has(k))fields.push({g:subject,k});
    }
    const form=fields.map((r,i)=>{
      const v=selected.find(o=>o.g===r.g&&o.k===r.k);
      return `<span>${esc(r.k)}</span>`+['d','y','b'].map(f=>`<input type="number" min="0" max="160" placeholder="${f.toUpperCase()}" inputmode="numeric" aria-label="${esc(r.k)} ${f}" id="yl-dist${i}${f}" value="${v?.[f]??''}">`).join('');
    }).join('');
    lab('Branş konu dağılımı',hint(esc(title(a))+' · '+result(a.counts))+
      hint('Konuya göre doğru, yanlış ve boşları yaz. Girmediğin sorular eşleşmeyen olarak kalır. Bu dağılım net potansiyeli ve kaynak verimi için kullanılır.')+
      input('find','Konu veya alt başlık ara','','type="search"')+
      '<div class="yl-past"><b>Konu</b><b>D</b><b>Y</b><b>B</b>'+form+'</div>',
      btn('undo','Otomatik dağılım')+btn('save','Kaydet',true),()=>analysis(a.id));
    el('find').oninput=()=>{
      const q=DenTopics.norm(val('find'));
      fields.forEach(({g,k},i)=>{
        const hidden=!DenTopics.norm(DenTopics.parent(g,k)+' '+k).includes(q);
        const first=el('dist'+i+'d');
        first.previousElementSibling.hidden=hidden;
        for(const f of ['d','y','b'])el('dist'+i+f).hidden=hidden;
      });
    };
    click('undo',()=>{if(commit(a,{distribution:null}))analysis(a.id)});
    click('save',()=>{
      const distribution=fields.map(({g,k},i)=>({g,k,d:+val('dist'+i+'d'),y:+val('dist'+i+'y'),b:+val('dist'+i+'b')})).filter(v=>size(v));
      if(!$('panel').querySelector('.yl-past input:invalid')&&['d','y','b'].every(f=>total(distribution)[f]<=a.counts[f])){
        if(commit(a,{distribution:distribution.length?distribution:null}))analysis(a.id);
      }else toast('Konu sonuçları deneme toplamını aşamaz.');
    });
  }

  // Sayaç, sekme arka plandayken de başlangıç zamanına göre hesaplanır.
  function sessionClock(root,d,p){
    const pretty=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
    const sessions=p.runs||{};
    const state=(k,session)=>{
      const latest={...(S.labPairs?.[d]||p),duration0:+val('duration0'),duration1:+val('duration1'),clock:val('clock'),TYT:val('TYT'),AYT:val('AYT')};
      store('labPairs',d,{...latest,runs:{...latest.runs,[k]:session}});pair(d);
    };
    const now=Date.now();
    for(const [i,ex] of ['TYT','AYT'].entries()){
      const session=sessions[ex];
      const div=document.createElement('div');
      div.className='yl-tile';
      root.appendChild(div);
      if(!session){
        div.innerHTML=btn('start'+i,ex+' sayacını başlat');
        click('start'+i,()=>{
          if(Object.values(sessions).some(v=>v&&!v.end&&v.until>Date.now()))return toast('Önce açık oturumu bitir.');
          const minutes=+val('duration'+i);
          if(!minutes||!el('duration'+i).checkValidity())return toast('Geçerli bir süre gir.');
          const start=Date.now();state(ex,{start,until:start+minutes*60000});
        });
      }else{
        const finish=session.end||session.until;
        div.innerHTML=`<b>${ex}</b> <strong id="yl-time${i}"></strong><div class="coach-actions">${finish>now?btn('stop'+i,'Oturumu bitir'):''}${btn('again'+i,'Sıfırla')}</div>`;
        const tick=()=>{
          if(!div.isConnected||$('sheetwrap').hidden)return;
          const left=finish-Date.now();
          el('time'+i).textContent=left>0?'Kalan '+pretty(left):'Çalışılan '+pretty(Math.max(0,finish-session.start));
          if(left>0)setTimeout(tick,1000);else if(el('stop'+i))el('stop'+i).hidden=true;
        };
        tick();
        click('stop'+i,()=>state(ex,{...session,end:Math.min(session.until,Date.now())}));
        click('again'+i,()=>{if(armDel(el('again'+i)))state(ex,null)});
      }
    }
    const gap=sessions.AYT?.start-(sessions.TYT?.end||sessions.TYT?.until);
    if(gap>=0)root.insertAdjacentHTML('beforeend',hint('İki oturum arasında '+fmt(Math.round(gap/60000))+' dinlendin.'));
  }

  function analysis(id,g=''){
    const L=exams(),a=chooseExam(L,id);if(!a)return noExams();
    const dates=completion(),p=potential(a,dates,g),v=total(p.learned),lost=v.y*1.25+v.b;
    const net=g?nonneg(p.counts.d)&&nonneg(p.counts.y)?score(p.counts):'—':a.net==null?'—':nfmt(a.net);
    const renderRows=(title,rs)=>rs.length?`<details><summary>${title} · ${size(total(rs))} soru</summary>${rs.map(r=>row(esc(r.k),score(r)+' net',esc(r.g)+' · '+result(r))).join('')}</details>`:'';
    lab('Net potansiyelim',picker(L,a)+(a.branch?'':choose('group','Ders',[['','Tüm dersler'],...Object.keys(a.groups)],g))+
      cards([['Karne neti',net],['Soru',p.full?size(p.counts):'—']])+
      (p.bad?hint('Konu dağılımı sonuçlarla uyuşmuyor. Karnedeki sayıları kontrol et.'):
        size(p.covered)?`<div class="yl-hero"><small>Bitirdiğin konularda</small><h2>${score(v)} / ${size(v)} net</h2>${result(v)} · ${nfmt(lost)} netlik kayıp</div>`+
          cards([['Bitmemiş konu',size(total(p.pending))+' soru'],['Eşleşmeyen',p.unknown??'—']])+
          hint('Deneme gününe kadar tamamlanan konular esas alınır. Kayıp, bu konulardaki yanlış ve boşların tümü doğru olsaydı eklenecek neti gösterir.')+
          renderRows('Bitmiş konular',p.learned)+renderRows('Bitmemiş konular',p.pending):
          hint('Soru dağılımı yok. Konu başına soru, yanlış ve boş sayısı eklersen hesaplayabilirim.'))+
      ((!p.full||p.unknown>0)&&size(p.covered)?hint('Yalnız konu dağılımı bilinen sorular hesaba katıldı.'):'')+
      (a.branch&&!MUF[dkey(a.rec)]?hint('Bu branş için konu listesi yok.'):btn('edit','Konu dağılımını düzenle'))+
      btn('classify','Soru etiketle · 0 bilgi')+btn('record','Strateji kaydet'));
    el('exam').onchange=()=>analysis(val('exam'));
    if(el('group'))el('group').onchange=()=>analysis(a.id,val('group'));
    click('edit',()=>a.branch?branchTopics(a):openDenEdit(clone(a.rec),false));
    click('classify',()=>tagQuestion(a.id));
    click('record',()=>strategy(a.id));
  }

  const stages=['İlk','Orta','Son'];
  function splitAnswers(s){
    const chunks=[];
    for(let i=0;i<3;i++){
      const v=empty();
      for(const mark of s.slice(Math.round(i*s.length/3),Math.round((i+1)*s.length/3)))v[mark]++;
      chunks.push(v);
    }
    return chunks;
  }
  const consistent=(a,parts)=>parts?.length===3&&parts.every(good)&&a.complete&&
    ['d','y','b'].every(f=>total(parts)[f]===a.counts[f]);
  const stepsOf=text=>String(text||'').split(/\s*(?:→|->|,|>|;|\n|\s+-\s+)\s*/).map(x=>x.trim()).filter(Boolean);
  function timeFields(st){
    const saved=new Map();
    // Aynı derse ikinci kez dönüldüğünde iki süreyi ayrı tut.
    function steps(text){
      const occurrences=new Map();
      return stepsOf(text).map(label=>{
        const name=trl(label),index=occurrences.get(name)||0;
        occurrences.set(name,index+1);
        return {label,key:JSON.stringify([name,index])};
      });
    }
    steps(st.order).forEach(({key},i)=>saved.set(key,st.minutes?.[i]??''));
    const root=el('minutes');
    const summary=()=>{
      const fields=[...root.querySelectorAll('input')],used=fields.filter(f=>f.value!==''&&f.validity.valid);
      const sum=used.reduce((s,f)=>s+f.valueAsNumber,0);
      el('duration').textContent=used.length?`${used.length}/${fields.length} bölüm · Toplam ${sum} dk`:'';
    };
    function draw(){
      const parts=steps(val('order'));
      root.innerHTML=parts.map(({label,key},i)=>`<label><span>${i+1}. ${esc(label)}</span>
        <input type="number" min="0" max="600" inputmode="numeric" placeholder="—" aria-label="${esc(label)} süresi (dk)" value="${esc(saved.get(key)??'')}"><small>dk</small></label>`).join('');
      root.querySelectorAll('input').forEach((input,i)=>input.oninput=()=>{saved.set(parts[i].key,input.value);summary()});
      summary();
    }
    el('order').oninput=draw;draw();
    list('[data-step]',b=>{
      const order=el('order'),next=[order.value.trim(),b.dataset.step].filter(Boolean).join(' → ');
      if(next.length>order.maxLength)return toast('Çözme sırası çok uzun.');
      order.value=next;draw();
    });
    click('reset',()=>{saved.clear();el('order').value='';draw()});
    return ()=>{
      const fields=[...root.querySelectorAll('input')];
      if(fields.some(f=>!f.reportValidity()))return null;
      return fields.map(f=>f.value===''?null:f.valueAsNumber);
    };
  }
  function timeAverages(group){
    const labels=stepsOf(group.label);
    const times=labels.map((label,i)=>{
      const vs=group.times.map(values=>values[i]).filter(x=>Number.isFinite(x)&&x>=0);
      if(!vs.length)return '';
      const mean=vs.reduce((s,v)=>s+v,0)/vs.length;
      return `<span>${esc(label)} <b>${nfmt(Math.round(mean*10)/10)} dk</b> · ${vs.length} kayıt</span>`;
    }).filter(Boolean);
    return times.length?'<div class="yl-averages">'+times.join('')+'</div>':'';
  }
  function strategyReport(a,L){
    const comparable=L.filter(b=>b.signature===a.signature&&b.complete),groups=new Map(),series=[];
    for(const b of comparable){
      const st=b.rec.lab?.strategy;
      if(!st)continue;
      if(consistent(b,st.parts))series.push(st.parts);
      if(!st.order||b.net==null)continue;
      const id=trl(st.order);
      if(!groups.has(id))groups.set(id,{label:st.order,n:0,net:0,rest:[],times:[]});
      const item=groups.get(id);item.n++;item.net+=b.net;
      if(st.rest!=null)item.rest.push(st.rest);
      if(Array.isArray(st.minutes))item.times.push(st.minutes);
    }
    let h='<h3>Çözme sırasına göre ortalamalar</h3>'+hint('Yalnız aynı sınav türü, dersler ve soru sayıları karşılaştırılır. Denemelerin zorluğu değişebilir.');
    h+=[...groups.values()].sort((x,y)=>y.net/y.n-x.net/x.n).map(v=>row(esc(v.label),nfmt(v.net/v.n)+' net',
      v.n+' deneme'+(v.rest.length?' · ort. '+nfmt(v.rest.reduce((s,n)=>s+n,0)/v.rest.length)+' dk kaldı ('+v.rest.length+' kayıt)':''))+timeAverages(v)).join('')||hint('Henüz karşılaştırılabilir bir sıralama yok.');
    h+='<h3>Yorgunluk analizi</h3>';
    if(!series.length)return h+hint('Üç bölümün sonuçlarını girince başarı değişimi görünür.');
    const values=stages.map((_,i)=>total(series.map(v=>v[i]))),rates=values.map(v=>v.d/size(v));
    const diff=Math.round(100*(rates[2]-rates[0]));
    h+=values.map((v,i)=>{
      const errors=series.map(p=>p[i].careless).filter(n=>n!=null);
      return row(stages[i]+' bölüm',pct(v.d,size(v)),result(v)+(errors.length?' · '+errors.reduce((s,n)=>s+n,0)+' dikkatsizlik ('+errors.length+' kayıt)':''));
    }).join('');
    return h+hint(series.length+' denemede ilk bölümden sona doğru başarı değişimi '+(diff>0?'+':'')+diff+' puan. Soru zorluğu ve ders sırası da etkileyebilir.');
  }
  function strategy(id){
    const L=exams(),a=chooseExam(L,id);if(!a)return noExams();
    const st=a.rec.lab?.strategy||{},N=size(a.counts),qs=a.rec.karne?.qs;
    const options=a.branch?['Kitapçık sırası','Kolaydan zora','İki tur']:a.exam==='TYT'?['Türkçe','Sosyal','Matematik','Fen']:['Matematik','Fizik','Kimya','Biyoloji'];
    const presets=[...new Set(L.filter(b=>b.signature===a.signature).map(b=>b.rec.lab?.strategy?.order).filter(Boolean))];
    lab('Strateji ve yorgunluk',picker(L,a)+strategyReport(a,L)+
      '<h3>Bu denemenin sırası</h3>'+hint('Derslere sırayla dokun veya adlarını virgülle ayırarak yaz. Her bölümün süresini ayrı girebilirsin.')+
      '<div class="coach-actions">'+options.map(x=>`<button class="btn sm" data-step="${x}">${x}</button>`).join('')+btn('reset','Sıfırla')+'</div>'+
      input('order','Çözme sırası',st.order||'','maxlength="140" list="yl-orders"')+
      '<datalist id="yl-orders">'+presets.map(x=>opt(x,x)).join('')+'</datalist>'+
      '<div id="yl-minutes"></div><strong id="yl-duration" aria-live="polite"></strong>'+
      input('rest','Kalan süre (dk)',st.rest??'','min="0" max="600" type="number" inputmode="numeric"')+
      (a.complete&&N>=3?'<h3>Çözme sırasına göre üç bölüm</h3>'+hint('İsteğe bağlı. '+result(a.counts)+' olmalı. Dikkatsizlik sütununa her bölümdeki dikkatsizlik kaynaklı yanlışları yazabilirsin.')+
        (qs?.length===N&&/^[dyb]+$/.test(qs)?btn('fill','Kitapçık sırasıyla çözdüm · doldur'):'')+
        '<div class="yl-parts"><span></span><b>D</b><b>Y</b><b>B</b><b>Dikkat</b>'+
        stages.map((s,i)=>`<span>${s}</span>`+['d','y','b','careless'].map((k,j)=>`<input type="number" min="0" max="${N}" inputmode="numeric" id="yl-p${i}${j}" aria-label="${s} ${['doğru','yanlış','boş','dikkatsizlik'][j]}" value="${st.parts?.[i]?.[k]??''}">`).join('')).join('')+
        '</div>'+btn('clear','Bölümleri temizle'):hint('Bölüm analizi için önce derslerin doğru, yanlış ve boş toplamlarını kaydet.'))+
      '<p role="alert" id="yl-error"></p>',btn('save','Kaydet',true));
    el('exam').onchange=()=>strategy(val('exam'));
    const readMinutes=timeFields(st);
    function fill(vs){
      stages.forEach((_,i)=>['d','y','b','careless'].forEach((k,j)=>el('p'+i+j).value=vs?.[i]?.[k]??''));
    }
    click('fill',()=>fill(splitAnswers(qs)));click('clear',()=>fill(null));
    click('save',()=>{
      const read=k=>val(k)===''?null:+val(k);
      let parts=el('p00')?null:st.parts||null;
      if(!el('rest').checkValidity())return el('rest').reportValidity();
      if(el('p00')&&[...$('panel').querySelectorAll('.yl-parts input')].some(n=>n.value)){
        parts=stages.map((_,i)=>({d:read('p'+i+0),y:read('p'+i+1),b:read('p'+i+2),careless:read('p'+i+3)}));
        if(!consistent(a,parts)||parts.some(v=>v.careless!=null&&(!nonneg(v.careless)||v.careless>v.y)))
          return el('error').textContent='Her bölümün D/Y/B alanlarını sıfırlar dahil doldur. Toplamlar karneyle eşleşmeli, dikkatsizlik sayısı yanlışı aşmamalı.';
      }
      const minutes=readMinutes();if(!minutes)return;
      if(commit(a,{strategy:{order:stepsOf(val('order')).join(' → '),minutes,rest:read('rest'),parts}})){
        strategy(a.id);toast('Deneme stratejisi kaydedildi');
      }
    });
  }

  // İki oturum, yalnızca eşleştirilen genel karneler üzerinden raporlanır.
  function pairReport(a,b){
    const card=x=>`<div class="yl-tile"><b>${esc(title(x))}</b>${cards([['Net',x.net==null?'—':nfmt(x.net)],['Boş',x.complete?x.counts.b:'—'],['Kalan',x.rec.lab?.strategy?.rest==null?'—':x.rec.lab.strategy.rest+' dk']])}
      ${Object.entries(x.groups).filter(([,o])=>nonneg(o.d)&&nonneg(o.y)).map(([g,o])=>row(esc(g),score(o)+' net')).join('')}</div>`;
    if(!a||!b)return hint('İki genel karneyi de ekleyip seçtiğinde ortak rapor açılır.');
    return '<h3>İki günlük prova raporu</h3>'+card(a)+card(b)+
      hint((wdN(a.date)===5&&addD(a.date,1)===b.date?'Cumartesi ve pazar art arda çözüldü.':'Karne tarihleri ardışık cumartesi ve pazar değil.')+
      ' Netler seçili derslere aittir. TYT ve AYT ayrı değerlendirilir.');
  }
  function weekends(L){
    const sat=d=>wdN(d)===5;
    const records=new Map();
    for(const a of L){
      const d=a.exam==='TYT'?a.date:addD(a.date,-1);
      if(!sat(d))continue;
      if(!records.has(d))records.set(d,{TYT:[],AYT:[]});
      records.get(d)[a.exam]?.push(a);
    }
    return records;
  }
  function pair(day){
    const L=exams().filter(a=>!a.branch),week=weekends(L),pairs=S.labPairs||{};
    const next=addD(today,(5-wdN(today)+7)%7);
    const choices=[...new Set([...week.keys(),...Object.keys(pairs),next,addD(next,7),day].filter(Boolean))].sort().reverse();
    const d=day||choices.find(x=>week.get(x)?.TYT.length&&week.get(x)?.AYT.length)||Object.keys(pairs).sort().at(-1)||next;
    const p=pairs[d]||{},date2=addD(d,1);
    const pick=exam=>{
      const same=week.get(d)?.[exam]||[];
      const linked=L.find(x=>x.exam===exam&&x.rec.tid&&x.rec.tid===p[exam+'Task']);
      return L.find(x=>x.id===p[exam])?.id||linked?.id||(same.length===1?same[0].id:'');
    };
    const clause=ex=>choose(ex,ex+' genel karnesi',[['','Karne seç'],...L.filter(a=>a.exam===ex).map(a=>[a.id,title(a)])],pick(ex));
    lab('İki günlük prova',choose('sat','Prova haftası',choices.map(x=>[x,x+' – '+addD(x,1)]),d)+
      input('date','Başka bir cumartesi',d,'type="date"')+clause('TYT')+clause('AYT')+
      '<div id="yl-report"></div>'+btn('link','Eşleştirmeyi kaydet')+
      '<details id="yl-timer"><summary>Oturum sayacı</summary><div id="yl-clocks"></div></details>'+
      '<h3>Prova takvimi</h3>'+input('clock','Her iki gün için başlangıç',p.clock||'10:15','type="time"')+
      '<div class="g2">'+['TYT','AYT'].map((ex,i)=>input('duration'+i,ex+' (dk)',p['duration'+i]||[165,180][i],'type="number" min="1" max="360"')).join('')+'</div>'+
      '<div id="yl-preview"></div>'+btn('schedule','Uygun oturumları takvime ekle',true));
    sessionClock(el('clocks'),d,p);
    if(p.runs&&Object.values(p.runs).some(Boolean))el('timer').open=true;
    el('sat').onchange=()=>pair(val('sat'));
    el('date').onchange=()=>{
      const x=val('date');if(x&&wdN(x)===5)pair(x);else{el('date').value=d;toast('Cumartesi seç')}
    };
    const get=ex=>L.find(a=>a.id===val(ex));
    let additions=[];
    function preview(){
      el('report').innerHTML=pairReport(get('TYT'),get('AYT'));
      const loads=parExisting({start:d},date2);
      additions=[];
      el('preview').innerHTML=['TYT','AYT'].map((ex,i)=>{
        const date=i?date2:d,m=+val('duration'+i),clock=val('clock'),[h,min]=clock.split(':').map(Number),finish=h*60+min+m;
        const existing=all().find(t=>t.date===date&&t.cat==='gd'&&t.exam===ex);
        const state=existing?'Takvimde':get(ex)?'Karne var':date<today?'Geçti':!clock||finish>=1440||!el('duration'+i).checkValidity()||!m?'Süreyi kontrol et':(loads[date]||0)+m>S.target*60?'Günlük hedefi aşıyor':'';
        if(!state)additions.push({date,exam:ex,dk:m,clock});
        const time=existing?.labTime||clock;
        const end=time?+time.slice(0,2)*60+ +time.slice(-2)+(existing?.dk||m):0;
        return row(ex+' · '+date,state||fmt(m),time&&end<1440?time+' – '+String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0')+' · Oturum içinde mola yok':'');
      }).join('')+hint('İki oturum arasındaki süre dinlenme için ayrılır. Mevcut görevler değiştirilmez. Telafi gününe denk gelen oturum da onayınla eklenir.');
      el('schedule').disabled=!additions.length;
    }
    ['TYT','AYT','duration0','duration1','clock'].forEach(k=>el(k).oninput=preview);preview();
    function link(add){
      const before=JSON.stringify(additions);preview();
      if(before!==JSON.stringify(additions))return toast('Takvim değişti. Önizlemeyi kontrol et.');
      const o={...p,TYT:val('TYT'),AYT:val('AYT')},made=[];
      if(add){
        Object.assign(o,{clock:val('clock'),duration0:+val('duration0'),duration1:+val('duration1')});
        for(const a of additions){
          const t={id:uid(),cat:'gd',done:false,date:a.date,dk:a.dk,exam:a.exam,title:a.exam+' provası · '+a.clock,labTime:a.clock,note:'Kesintisiz sınav provası',order:nextOrder(a.date)};
          put(t);made.push(t.id);o[a.exam+'Task']=t.id;
        }
      }
      store('labPairs',d,o);render();pair(d);
      toast(add?'Prova takvime eklendi':'Karneler eşleştirildi',()=>{made.forEach(del);store('labPairs',d,pairs[d]);render();pair(d)});
    }
    click('link',()=>link(false));click('schedule',()=>link(true));
  }

  // Soru tipi ve "0 bilgi" kayıtları. Fotoğraflar ayarlara kopyalanmaz.
  function tagged(){
    const out=Object.values(S.labTags||{}).map(q=>({...q,source:q.book}));
    const add=(rec,prefix,source)=>{
      for(const q of Object.values(rec.lab?.questions||{}))out.push({...q,origin:prefix+rec.id,source});
    };
    for(const a of Object.values(D))add(a,'g:',a.ad||a.exam);
    for(const t of all())if(t.cat==='den'&&t.done&&t.lab?.questions)add(t,'b:',denT(t));
    return out.sort((a,b)=>b.date.localeCompare(a.date));
  }
  const zeroCounts=questions=>Object.values(questions||{}).reduce((n,q)=>{if(q.zero)n[q.mark]++;return n},{y:0,b:0});
  function zeroLoss(a,questions){
    const old=a.rec.loss,rows=old?.rows?.map(r=>({...r}))||lossReasons.map(()=>({y:0,b:0}));
    const required=zeroCounts(questions),prior=zeroCounts(a.rec.lab?.questions);
    for(const k of ['y','b']){
      const delta=Math.max(0,rows[0][k]-prior[k]);
      rows[0][k]=Math.max(required[k],delta+Math.min(prior[k],required[k]));
    }
    const loss={...old,rows};
    return validLoss({...a.rec,loss},a.branch)?loss:null;
  }
  const tagLabel=q=>esc(q.source)+' · '+esc(q.g)+' · '+esc(q.k)+' · Soru '+esc(q.number);
  function tagQuestion(origin='',prev=null,zero=false){
    const L=exams(),a=L.find(v=>v.id===origin);
    if(origin&&!a)return toast('Deneme bulunamadı');
    const subjects=a?(a.branch?[dkey(a.rec),...(a.rec.ders==='Matematik'?[geo]:[])]:EXG[a.exam]):GORD;
    const gs=subjects.filter(g=>MUF[g]);
    if(!gs.length)return toast('Bu ders için konu listesi yok.');
    const suggestions=[...new Set(['Açıortay','Kenarortay','Benzerlik','Üçgende alan','Grafik yorumlama','Parçalı fonksiyon','Kök bulma',...tagged().map(t=>t.tag).filter(Boolean)])];
    const source=prev?hint(esc(prev.source)):choose('origin','Kaynak',[['','Kitap veya özel kaynak'],...L.map(x=>[x.id,title(x)])],origin);
    lab('Soru etiketle',source+(!a?input('book','Kaynak ve test adı',prev?.book||'','maxlength="100"'):'')+
      choose('lesson','Ders',gs,prev?.g||Object.keys(a?.groups||{})[0])+
      choose('topic','Konu',[])+
      '<div class="g2">'+input('num','Soru no',prev?.number||'','type="number" min="1" max="999" inputmode="numeric"')+
      choose('mark','İlk sonuç',[['d','Doğru'],['y','Yanlış'],['b','Boş']],prev?.mark||(zero?'b':'d'))+'</div>'+
      input('tag','Soru tipi',prev?.tag||'','maxlength="60" placeholder="Örn. Açıortay" list="yl-tags"')+
      '<datalist id="yl-tags">'+suggestions.map(t=>opt(t,t)).join('')+'</datalist>'+
      `<label class="chk"><input type="checkbox" id="yl-zero" ${(prev?.zero??zero)?'checked':''}> 0 bilgi · Konuyu bitirince yeniden sor</label>`+
      hint(a?'0 bilgi işaretlenen yanlış ve boşlar net kaybındaki sayılarla eşleştirilir.':'Kâğıttaki soruyu tekrar bulabilmek için test adını da yaz.')+
      '<div id="yl-counts"></div><p role="alert" id="yl-error"></p>',
      (prev?btn('delete','Sil'):'')+btn('save','Kaydet',true),()=>archive());
    if(!prev)el('origin').onchange=()=>tagQuestion(val('origin'),null,el('zero').checked);
    const fill=()=>{
      const g=val('lesson'),ks=DenTopics.all(g);
      el('topic').innerHTML=ks.map(k=>opt(k,k,prev?.k)).join('');
    };
    el('lesson').onchange=fill;fill();
    if(a){
      const z=zeroCounts(a.rec.lab?.questions),v=a.rec.loss?.rows?.[0];
      el('counts').innerHTML=hint('0 bilgi · '+z.y+'/'+(v?.y||0)+' yanlış ve '+z.b+'/'+(v?.b||0)+' boş eşleşti.');
      if(!prev&&zero&&z.b>=(v?.b||0)&&z.y<(v?.y||0))el('mark').value='y';
      el('num').onchange=()=>{
        if(!a.branch)return;
        const i=+val('num')-1,k=ITEM[a.rec.refs?.[0]]?.meta?.q?.[i]?.[1],m=a.rec.karne?.qs?.[i];
        if(m)el('mark').value=m;
        if(k&&[...el('topic').options].some(o=>o.value===k))el('topic').value=k;
      };
    }
    const err=s=>el('error').textContent=s;
    function write(remove){
      const id=prev?.id||uid();
      const q={id,g:val('lesson'),k:val('topic'),number:+val('num'),tag:val('tag').trim(),mark:val('mark'),zero:el('zero').checked,date:a?.date||prev?.date||today};
      if(!a)q.book=val('book').trim();
      if(!remove){
        if(!q.number||!el('num').checkValidity()||(!a&&!q.book))return err('Kaynak ve geçerli bir soru numarası gir.');
        if(!q.tag&&!q.zero)return err('Bir soru tipi yaz veya 0 bilgi seç.');
        if(q.zero&&q.mark==='d')return err('0 bilgi için ilk sonuç yanlış veya boş olmalı.');
        const same=tagged().some(x=>x.id!==id&&x.g===q.g&&x.number===q.number&&(a?x.origin===a.id:!x.origin&&trl(q.book)===trl(x.book)));
        if(same)return err('Bu soru zaten kayıtlı. Arşivden düzenleyebilirsin.');
        if(prev?.retry&&q.zero&&prev.k===q.k&&prev.number===q.number)q.retry=prev.retry;
      }
      if(a){
        if(!current(a))return err('Kayıt değişti. Denemeyi yeniden aç.');
        const questions={...a.rec.lab?.questions};
        if(remove)delete questions[id];else{
          if(a.branch&&a.complete&&q.number>size(a.counts))return err('Numara soru sayısını aşıyor.');
          const actual=a.rec.karne?.qs?.[q.number-1];
          if(actual&&q.mark!==actual)return err('İlk sonuç karneyle uyuşmuyor.');
          questions[id]=q;
        }
        if(prev?.zero||q.zero){
          const loss=zeroLoss(a,questions);
          if(!loss&&!remove)return err('Karnedeki yanlış, boş veya diğer nedenlerin toplamını kontrol et.');
          if(loss)a.rec.loss=loss;
        }
        if(!commit(a,{questions}))return;
      }else{store('labTags',id,remove?null:q);render()}
      archive(q.g,q.k);toast(remove?'Soru kaldırıldı':'Soru kaydedildi');
    }
    click('save',()=>write(false));click('delete',()=>{if(armDel(el('delete')))write(true)});
  }
  function retry(q,mark){
    const patch={retry:{mark,date:today}};
    if(q.origin){
      const a=exams().find(v=>v.id===q.origin),questions={...a?.rec.lab?.questions};
      if(!a||!questions[q.id])return;
      questions[q.id]={...questions[q.id],...patch};commit(a,{questions});
    }else if(S.labTags?.[q.id]){store('labTags',q.id,{...S.labTags[q.id],...patch});render()}
    archive(q.g,q.k);
  }
  function ready(q,dates){
    const d=dates.get(key(q.g,q.k));
    return q.zero&&d&&d<=today&&q.retry?.mark!=='d'&&(!q.retry||q.retry.date<today);
  }
  function archive(g='',k=''){
    const dates=completion(),Q=tagged(),L=exams(),pending=L.filter(a=>{
      const v=a.rec.loss?.rows?.[0],n=zeroCounts(a.rec.lab?.questions);
      return v&&(v.y>n.y||v.b>n.b);
    });
    const visible=Q.filter(q=>(!g||q.g===g)&&(!k||q.k===k));
    const stats=new Map();
    for(const q of visible)if(q.tag){
      const id=key(q.g,q.k)+'|'+trl(q.tag);
      if(!stats.has(id))stats.set(id,{...empty(),label:q.tag,g:q.g,k:q.k});
      stats.get(id)[q.mark]++;
    }
    const due=visible.filter(q=>ready(q,dates));
    lab('Soru tipleri ve 0 bilgi',btn('add','Soru etiketle',true)+
      (pending.length?'<h3>Numarası eksik 0 bilgi soruları</h3>'+pending.map(a=>`<button class="btn sm" data-origin="${esc(a.id)}">${esc(title(a))} · Eşleştir</button>`).join(''):'')+
      choose('lesson','Ders',[['','Tüm dersler'],...GORD],g)+
      (g?choose('topic','Konu',[['','Tüm konular'],...DenTopics.all(g)],k):'')+
      `<h3>Yeniden çöz · ${due.length}</h3>`+
      (due.map((q,i)=>`<div class="yl-tile"><b>${tagLabel(q)}</b><div class="coach-actions">${['Doğru','Yanlış','Boş'].map((s,j)=>`<button class="btn sm" data-retry="${i}" data-mark="${'dyb'[j]}">${s}</button>`).join('')}</div></div>`).join('')||hint('0 bilgi soruları, konu tamamlandığında burada görünür. Tekrar yanlış veya boş bıraktıkların ertesi gün geri gelir.'))+
      '<h3>Etiketlediğin sorularda başarı</h3>'+
      ([...stats.values()].sort((a,b)=>a.d/size(a)-b.d/size(b)).map(v=>row(esc(v.label),pct(v.d,size(v)),esc(v.g+' · '+v.k)+' · '+result(v))).join('')||hint('Doğru çözdüklerini de etiketle. Yüzdeler sadece etiketli soruların ilk sonucuna dayanır.'))+
      `<h3>Arşiv · ${visible.length}</h3>`+visible.map((q,i)=>`<button class="yl-item" data-tag="${i}"><b>${tagLabel(q)}</b><small>${esc(q.tag)} · ${q.mark.toUpperCase()} ${q.zero?' · 0 bilgi':''}${q.retry?' · Tekrar '+q.retry.mark.toUpperCase()+' '+q.retry.date:''}</small></button>`).join(''));
    click('add',()=>tagQuestion());
    el('lesson').onchange=()=>archive(val('lesson'));
    if(g)el('topic').onchange=()=>archive(g,val('topic'));
    list('[data-origin]',b=>tagQuestion(b.dataset.origin,null,true));
    list('[data-tag]',b=>{const q=visible[+b.dataset.tag];tagQuestion(q.origin,q)});
    list('[data-retry]',b=>retry(due[+b.dataset.retry],b.dataset.mark));
  }

  const intervals=()=>S.labIntervals||[14,30,60];
  const history=(g,k)=>Object.values(S.labChecks||{}).filter(x=>x.g===g&&x.k===k).sort((a,b)=>a.date.localeCompare(b.date));
  function checkpoints(dates){
    const out=[],byTopic=new Map();
    for(const x of Object.values(S.labChecks||{})){
      const id=key(x.g,x.k);
      if(!byTopic.has(id))byTopic.set(id,[]);
      byTopic.get(id).push(x);
    }
    for(const [id,fin] of dates){
      const [g,k]=id.split('|'),days=intervals(),logs=(byTopic.get(id)||[]).sort((a,b)=>a.date.localeCompare(b.date)),last=logs.at(-1);
      const next=days.find(n=>!last||last.date<addD(fin,n));
      // Gecikmiş birden fazla ölçümü aynı gün üst üste isteme.
      const date=next?addD(fin,next):null;
      out.push({g,k,fin,date,logs,due:!!date&&date<=today});
    }
    return out.sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'));
  }
  function reminders(){
    const dates=completion(),n=checkpoints(dates).filter(r=>r.due).length;
    let z=0;
    const count=items=>{for(const q of Object.values(items||{}))if(ready(q,dates))z++};
    count(S.labTags);
    for(const rec of Object.values(D))if(rec.lab?.questions)count(rec.lab.questions);
    for(const t of all())if(t.done&&t.cat==='den'&&t.lab?.questions)count(t.lab.questions);
    return {n,z,html:'<div class="coach-actions">'+launch('memory','Kalıcılık · '+n+' bekliyor')+launch('types','0 bilgi · '+z+' hazır')+'</div>'};
  }
  function baseline(g,k,fin){
    const results=[],i=MUF[g].findIndex(([name])=>name===k);
    for(const t of all()){
      if(!t.done||t.cat!=='sb'||dkey(t)!==g||(t.finishedOn||t.date)>fin)continue;
      const match=r=>MK[g]?.[ITEM[r]?.konu||t.konu]?.includes(i);
      if(t.res){for(const [r,v] of Object.entries(t.res))if(match(r)&&good(v))results.push(v)}
      else if(good(t.dy)&&(t.refs?.length?t.refs.every(match):match('')))results.push(t.dy);
    }
    return total(results);
  }
  function trend(v,base){
    if(!size(base)||!size(v))return 'Önceki ölçüm yok';
    const delta=Math.round(100*(v.d/size(v)-base.d/size(base)));
    return (delta>0?'+':'')+delta+' puan';
  }
  function memory(filter=''){
    const rows=checkpoints(completion()),shown=filter?rows.filter(r=>r.g===filter):rows;
    const tested=shown.filter(r=>r.logs.length);
    const map=tested.map(r=>{
      const last=r.logs.at(-1),base=r.logs[0].base,ref=size(base)?base:r.logs.length>1?r.logs[0]:null;
      const drop=ref?ref.d/size(ref)-last.d/size(last):null;
      return {...r,ref,last,drop};
    }).sort((a,b)=>(b.drop??-2)-(a.drop??-2));
    const card=r=>{
      const i=rows.indexOf(r),label=r.due?'Sınava başla':r.date?nice(r.date):'Tamamlandı';
      return `<button class="yl-item" data-check="${i}"><b>${esc(r.k)} · ${esc(label)}</b><small>${esc(r.g)} · Bitiş ${r.fin} · ${r.logs.length} ölçüm</small></button>`;
    };
    const tile=r=>{
      const i=rows.findIndex(v=>v.k===r.k&&v.g===r.g),base=r.logs[0].base;
      const weak=r.last.d/size(r.last)<.7||r.drop>=.15;
      const track=r.logs.map(v=>`<div class="yl-row"><small>${v.date} · ${coachDays(r.fin,v.date)}. gün · ${result(v)}</small><button class="linkbtn" data-clear="${esc(v.id)}">Sil</button></div>`).join('');
      return `<details><summary>${esc(r.k)} · ${r.ref?trend(r.last,r.ref):'Tek ölçüm'} · ${pct(r.last.d,size(r.last))}</summary>
        ${hint(esc(r.g)+' · İlk öğrenme '+pct(base.d,size(base))+' ('+size(base)+' soru)') +track}
        ${hint(weak?'Kısa arayla tekrar önerilir.':'Sonraki kalıcılık ölçümünü bekleyebilirsin.')}
        <button class="btn sm" data-again="${i}">${S.rq?.[r.g]?.[r.k]?'Tekrar listesinde':'Tekrara al'}</button></details>`;
    };
    lab('Kalıcılık ve unutma',choose('lesson','Ders',[['','Tüm dersler'],...GORD],filter)+
      '<details><summary>Ölçüm günleri · '+intervals().join(', ')+'</summary>'+
      input('intervals','Konu bitiminden kaç gün sonra?',intervals().join(', '),'inputmode="text"')+
      hint('En fazla 6 farklı gün gir. Nokta veya virgülle ayır. Normal hatırlatmalar değişmez. Geciken ölçümler tek sınavda birleşir.')+btn('apply','Günleri kaydet')+'</details>'+
      '<h3>Bekleyen sınavlar</h3>'+(shown.filter(r=>r.due).map(card).join('')||hint('Şu an bekleyen sınav yok. Tamamlanan konular otomatik izlenir.'))+
      '<h3>Unutma haritası</h3>'+hint('İlk öğrenme sonucuyla son sınavı karşılaştırır. Başlangıç verisi eksikse ilk iki ölçümden sonra fark görünür. Farklı soruların zorluğu sonucu etkileyebilir.')+
      (map.map(tile).join('')||hint('İlk kalıcılık sınavını tamamladığında sonuçlar burada görünür.'))+
      '<details><summary>Diğer ölçümler · '+shown.filter(r=>!r.due).length+'</summary>'+shown.filter(r=>!r.due).map(card).join('')+'</details>');
    el('lesson').onchange=()=>memory(val('lesson'));
    click('apply',()=>{
      const a=[...new Set(val('intervals').trim().split(/[.,\s]+/).map(Number))].sort((x,y)=>x-y);
      if(!a.length||a.length>6||a.some(n=>!Number.isInteger(n)||n<1||n>730))return toast('1 ile 730 arasında en fazla 6 gün yaz.');
      save(S,'labIntervals',a);render();memory(filter);
    });
    list('[data-check]',b=>quiz(rows[+b.dataset.check],filter));
    list('[data-again]',b=>{const {g,k}=rows[+b.dataset.again];setRQ(g,k,today);revBadge();memory(filter)});
    list('[data-clear]',b=>{if(armDel(b)){store('labChecks',b.dataset.clear,null);render();memory(filter)}});
  }
  function quizPool(r,includeOthers){
    const {g,k,logs}=r,i=MUF[g].findIndex(([name])=>name===k),st=itemStatus(null,true),used=usedSrc();
    const attempts=new Map(),recent=new Map(),out=[];
    for(const t of all())for(const [ref,v] of Object.entries(t.res||{})){
      if(!v.m)continue;
      const date=t.finishedOn||t.date;
      if(!attempts.has(ref)||date>=attempts.get(ref).date)attempts.set(ref,{date,m:v.m});
    }
    for(const v of logs)for(const answer of v.questions||[])recent.set(answer.id,answer.mark);
    for(const s of SRC){
      if(s.hidden||s.type!=='sb'||coachGroup(s)!==g||!includeOthers&&!isMine(s,used))continue;
      s.items.forEach(([topic],j)=>{
        if(!MK[g]?.[topic]?.includes(i))return;
        const ref=s.id+'#'+j,it=ITEM[ref],ans=caOf(ref),old=attempts.get(ref)?.m;
        if(!it||st[ref]?.plan)return;
        for(let p=0;p<it.soru;p++){
          const id=ref+':'+(p+1),prior=recent.get(id);
          if(prior==='d')continue;
          const missed=old&&ans&&old[p]&&old[p]!==ans[p];
          if(!missed&&!prior&&st[ref]?.done)continue;
          out.push({id,it,num:p+1,correct:ans[p]||'',priority:prior?0:missed?1:2});
        }
      });
    }
    return out.sort((a,b)=>a.priority-b.priority||a.num-b.num).slice(0,8);
  }
  function quiz(r,filter,others=false){
    const {g,k,fin,logs}=r,items=quizPool(r,others),base=logs[0]?.base||baseline(g,k,fin);
    const manual=!items.length;
    const questions=items.map(({it,num,correct},i)=>{
      const choices=correct?['A','B','C','D','E',['-','Boş']]:[['d','Doğru'],['y','Yanlış'],['b','Boş']];
      return `<div class="yl-tile"><b>${esc(it.src.name)}</b><small>${esc(it.ad)}${it.sayfa?' · s. '+esc(it.sayfa):''}</small>
      ${choose('q'+i,'Soru '+num,[['','Seç'],...choices])}<span id="yl-answer${i}"></span></div>`;
    }).join('');
    const canSave=r.due;
    lab('Kalıcılık sınavı','<h3>'+esc(k)+'</h3>'+
      hint(esc(g)+' · İlk öğrenme '+pct(base.d,size(base))+' · '+size(base)+' soru')+
      (!canSave?hint(r.date?'Ölçüm '+nice(r.date)+' günü açılacak.':'Tüm aralıklar tamamlandı.'):(
        hint('Önce yanlış ve boşlar, sonra takvimde olmayan yeni sorular seçilir. Kitabından çöz. Anahtarı olmayan sorularda sonucunu kendin seç. Asıl testin ilerlemesi değişmez.')+
        (!others?btn('more','Diğer kaynakları da tara'):'')+
        (manual?hint('Uygun soru kalmadı. Başka bir kaynaktan kısa bir test çözerek sonucunu girebilirsin.')+
          input('source','Kaynak ve test','','maxlength="100"')+
          '<div class="yl-nums">'+['Doğru','Yanlış','Boş'].map((l,i)=>input('manual'+i,l,'','type="number" min="0" max="40" inputmode="numeric"')).join('')+'</div>':questions)))+
      '<div id="yl-result" role="status"></div>',canSave?btn('grade','Sonucu kaydet',true):'',()=>memory(filter));
    click('more',()=>quiz(r,filter,true));
    click('grade',()=>{
      if(history(g,k).length!==logs.length||!completion().get(key(g,k)))return memory(filter);
      const record={id:uid(),g,k,date:today,fin,base,...empty()};
      if(manual){
        const v=['0','1','2'].map(i=>val('manual'+i));
        if(!val('source').trim()||v.some(n=>!n||!nonneg(n))||!v.some(Number)||v.reduce((s,n)=>s+ +n,0)>40)return toast('Kaynağı ve toplam 1–40 soru için tüm sonuçları gir.');
        Object.assign(record,{d:+v[0],y:+v[1],b:+v[2],source:val('source').trim()});
      }else{
        if(items.some((_,i)=>!val('q'+i)))return toast('Her soruyu işaretle.');
        record.questions=items.map(({id,correct},i)=>{
          const answer=val('q'+i),mark=!correct?answer:answer==='-'?'b':answer===correct?'d':'y';
          record[mark]++;el('q'+i).disabled=true;
          el('answer'+i).textContent=({d:'Doğru',y:'Yanlış',b:'Boş'})[mark]+(correct?' · Cevap '+correct:'');
          return {id,mark};
        });
      }
      store('labChecks',record.id,record);render();
      el('result').innerHTML=cards([['Başarı',pct(record.d,size(record))],['İlk öğrenmeye göre',trend(record,base)]])+hint(result(record));
      el('grade').textContent='Haritaya dön';el('grade').onclick=()=>memory(filter);
      el('result').scrollIntoView({block:'nearest'});
    });
  }

  // Konu dağılımı bulunmayan denemelerden tahmin üretilmez.
  function efficiency(selected='',topic=''){
    const byBook=new Map();
    for(const t of all()){
      if(!t.done||!['sb','video'].includes(t.cat))continue;
      const refs=(t.refs||[]).map(x=>ITEM[x]).filter(Boolean);
      if(!refs.length)continue;
      const s=refs[0].src;
      if(!byBook.has(s.id))byBook.set(s.id,{s,tasks:[]});
      byBook.get(s.id).tasks.push({t,refs,date:t.finishedOn||t.date});
    }
    if(!byBook.size)return lab('Kaynak verimi',hint('Kaynak seçerek bir video veya soru bankası görevi tamamladığında burada görünür.'));
    const {s,tasks}=byBook.get(selected)||byBook.values().next().value,g=coachGroup(s),topics=new Set(),L=exams();
    for(const {refs} of tasks)for(const it of refs)for(const i of MK[g]?.[it.konu]||[])topics.add(MUF[g][i][0]);
    const known=[...topics];
    function compare(k){
      const i=MUF[g].findIndex(([name])=>name===k),match=it=>MK[g]?.[it.konu]?.includes(i);
      const group=tasks.filter(x=>x.refs.some(match)),dates=group.map(x=>x.date).sort();
      const timed=group.filter(x=>x.refs.every(it=>match(it)&&MK[g]?.[it.konu]?.length===1)&&x.t.actual!=null);
      const mins=timed.reduce((n,x)=>n+ +x.t.actual,0),before=[],after=[];
      for(const a of L){
        const entries=a.entries.filter(r=>r.g===g&&r.k===k);
        if(!entries.length)continue;
        if(a.date<dates[0])before.push(...entries);
        if(a.date>dates.at(-1))after.push(...entries);
      }
      const pre=total(before.slice(0,5)),post=total(after.slice(-5));
      return `<div class="yl-tile"><b>${esc(k)}</b><small>${dates[0]} – ${dates.at(-1)} · ${group.length} görev · ${timed.length?fmt(mins):'Süre yok'}</small>
        ${cards([['Önce · '+size(pre)+' soru',pct(pre.d,size(pre))],['Sonra · '+size(post)+' soru',pct(post.d,size(post))]])}
        ${size(post)&&size(pre)?row('Başarı değişimi',trend(post,pre)):hint('İki dönemde de konu dağılımlı deneme gerekli.')}</div>`;
    }
    lab('Kaynak verimi',choose('book','Tamamlanan görevlerin kaynakları',[...byBook.values()].map(x=>[x.s.id,x.s.name]),s.id)+
      choose('topic','Konu',[['','Tüm konular'],...known],topic)+
      cards([['Kayıtlı süre',fmt(tasks.reduce((a,x)=>a+(+x.t.actual||0),0))],['Görev',tasks.length]])+
      hint('Her konunun ilk çalışmasından önceki son 5 ve son çalışmasından sonraki ilk 5 konu kaydı karşılaştırılır. Karma görev süreleri konulara bölünmez. Başka kaynaklar da sonucu etkilemiş olabilir.')+
      (known.length?(topic?[topic]:known).map(compare).join(''):hint('Bu kaynaktaki görevler müfredat konularıyla eşleşmedi.')));
    el('book').onchange=()=>efficiency(val('book'));el('topic').onchange=()=>efficiency(s.id,val('topic'));
  }

  // Görev yazmadan süreleri günlere dağıt. Mevcut işler ve rutinler sabittir.
  function simulate(pool,loads,day,off,reserve,dates){
    const result=pool.map(o=>({...o,left:o.work,date:o.work?null:o.fixed||today}));
    function spend(list,budget,d){
      let used=0;
      while(budget>.001){
        const running=list.filter(o=>o.left>.001);if(!running.length)break;
        const slice=budget/running.length;
        for(const o of running){
          const n=Math.min(slice,o.left);
          o.left-=n;budget-=n;used+=n;
          if(o.left<=.001)o.date=o.fixed>d?o.fixed:d;
        }
      }
      return used;
    }
    const geometry=result.filter(o=>o.geo),rest=result.filter(o=>!o.geo);
    for(const {date,wd} of dates){
      if(wd===off)continue;
      const free=Math.max(0,day-(loads[date]||0));
      if(reserve&&geometry.length){
        const geoUsed=spend(geometry,Math.min(free,reserve),date);
        const used=spend(rest,free-geoUsed,date);
        spend(geometry,free-used-geoUsed,date);
      }else spend(result,free,date);
    }
    return result;
  }
  function scenario(){
    const used=usedSrc(),st=itemStatus(null,true),start=today;
    const last=addD(today,729),dates=Array.from({length:730},(_,i)=>{const date=addD(today,i);return {date,wd:wdN(date)}});
    const loads=parExisting({start},last),target=Math.round(S.target*60),off=+S.off>=0?+S.off:6;
    // Yalnızca tek kaynağa bağlı, başlanmamış görevlerin sürelerini serbest bırak.
    const flex=new Map(),changeable=new Set();
    for(const t of all()){
      if(t.date<today||t.rid||t.rev||!parUntouched(t)||!t.refs?.length||!['sb','video'].includes(t.cat))continue;
      const id=ITEM[t.refs[0]]?.src.id;
      if(!id||!t.refs.every(r=>ITEM[r]?.src.id===id&&!st[r]?.done&&st[r]?.plan===t.date))continue;
      if(!flex.has(id))flex.set(id,[]);
      flex.get(id).push(t);t.refs.forEach(r=>changeable.add(r));
    }
    const L=SRC.filter(s=>!s.hidden).map(s=>{
      let work=0,fixed='',mustKeep='';
      for(const it of soloItems(s)){
        const x=st[it.k];
        if(x?.done)continue;
        if(x?.plan>=today){if(x.plan>fixed)fixed=x.plan;if(!changeable.has(it.k)&&x.plan>mustKeep)mustKeep=x.plan;continue}
        work+=itemMinS(it);
      }
      return {id:s.id,name:s.name,geo:s.ders==='Geometri',mine:isMine(s,used),work,fixed,mustKeep};
    }).filter(x=>x.work||x.fixed).sort((a,b)=>Number(b.mine)-Number(a.mine));
    const base=L.filter(x=>x.mine),orig=simulate(base,loads,target,off,0,dates);
    lab('Senaryo simülatörü',hint('Önizleme takvimi değiştirmez. Başlangıçta mevcut görevler ve rutinler sabit kalır. Seçtiğin kaynakların henüz planlanmayan kısımları kalan dakikaları paylaşır.')+
      '<div class="g2">'+input('hours','Günlük süre (sa)',S.target,'type="number" step="0.25" min="0.25" max="24"')+
      input('geo','Geometri önceliği (dk)',0,'type="number" min="0" max="1440"')+'</div>'+
      choose('off','Boş gün',[[-1,'Yok'],...['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'].map((v,i)=>[i,v])],off)+
      `<details ${base.length?'':'open'}><summary>Kaynak seç · <span id="yl-count"></span></summary>
      ${input('query','Kaynak ara','','type="search"')}<div class="yl-options">${L.map((o,i)=>`<label class="coach-choice"><input type="checkbox" data-pool="${i}" ${o.mine?'checked':''}>${esc(o.name)}</label>`).join('')}</div></details>`+
      '<label class="coach-choice"><input id="yl-flex" type="checkbox">Seçili kaynakların başlanmamış video ve testlerini de yeniden dağıtmayı dene</label>'+
      '<div id="yl-projection"></div>');
    const checks=[...$('panel').querySelectorAll('[data-pool]')];
    const summarize=v=>!v.length?'—':v.some(x=>!x.date)?'2 yıldan uzun':v.map(x=>x.date).sort().at(-1);
    const byId=new Map(orig.map(x=>[x.id,x]));
    function draw(){
      const day=Math.round(+val('hours')*60),reserve=+val('geo'),pool=L.filter((o,i)=>checks[i].checked);
      el('count').textContent=pool.length;
      if(!day||reserve>day||!el('hours').checkValidity()||!el('geo').checkValidity()){
        el('projection').innerHTML=hint('Geometri süresi günlük sürenin içinde kalmalı.');return;
      }
      const remaining={...loads};
      const proposed=pool.map(x=>{
        if(!el('flex').checked)return x;
        const tasks=flex.get(x.id)||[];
        let extra=0;
        for(const t of tasks){
          extra+=+t.dk||0;
          remaining[t.date]=Math.max(0,(remaining[t.date]||0)-(+t.dk||0));
        }
        return {...x,work:x.work+extra,fixed:x.mustKeep};
      });
      const projected=simulate(proposed,remaining,day,+val('off'),reserve,dates);
      el('projection').innerHTML=cards([['Kitaplığım',summarize(orig)],['Senaryo',summarize(projected)]])+
        projected.map(x=>{
          const before=byId.get(x.id),change=before?.date&&x.date?coachDays(before.date,x.date):null;
          return row(esc(x.name),x.date||'2 yıl üzeri',(before?'Önce '+(before.date||'2 yıl üzeri'):'Ek kaynak')+(change?' · '+Math.abs(change)+(change<0?' gün erken':' gün geç'):'')+
            (!x.date||x.date>(S.yks||YKS0)?' · YKS sonrasında':'')+(!x.work?' · takvimde sabit':''));
        }).join('')+hint('Yaklaşık tarihlerdir. Sürelerin bölünebildiği varsayılır. Yeniden dağıtımda paralel planların sırası dikkate alınmaz. Geometriye ayrılan süreden artan zaman diğer kaynaklara geçer.');
    }
    el('flex').onchange=draw;checks.forEach(c=>c.onchange=draw);['hours','geo','off'].forEach(id=>el(id).oninput=draw);
    el('query').oninput=()=>checks.forEach((v,i)=>v.parentElement.hidden=!trN(L[i].name).includes(trN(val('query'))));
    draw();
  }

  function pastPapers(ex='TYT',year=past.years[0],subject=''){
    const id=ex+year,idx=past.years.indexOf(year),subjects=Object.keys(past.topics).filter(k=>k.startsWith(ex+' '));
    const g=subjects.includes(subject)?subject:subjects[0],reserved=S.labHeld?.[id],progress=S.labPast?.[id]||{};
    const topics=Object.keys(past.topics[g]);
    const values=Object.values(progress);
    const held=Object.keys(S.labHeld||{}).filter(k=>S.labHeld[k]);
    let changed=false;
    function navigate(fn){
      if(!changed||confirm('Kaydetmediğin sonuçları bırakıp devam etmek istiyor musun?'))fn();
      else{
        el('ex').value=ex;el('year').value=year;
        if(el('subject'))el('subject').value=g;
      }
    }
    lab('Çıkmış sorular',hint('Prova için ayırdığın yılların konu dağılımı gizlenir.'+(held.length?' Ayrılanlar · '+held.map(esc).join(', '):''))+
      '<div class="g2">'+choose('ex','Sınav',['TYT','AYT'],ex)+choose('year','Yıl',past.years,year)+'</div>'+
      btn('hold',reserved?'Konu takibini aç':'Prova için ayır')+
      (reserved?hint('Bu oturum provaya ayrıldı. Önceki kayıtların saklandı.'):
        cards([['Kayıtlı soru',size(total(values))],['Net',values.length?score(total(values)):'—']])+
        choose('subject','Ders',subjects,g)+hint('Konuların yanındaki sayılar yaklaşık konu dağılımıdır (unirehberi.com). ÖSYM resmî konu sınıflaması yayımlamaz. Kitapçığına göre sayıları girebilirsin.')+
        '<div class="yl-past"><b>Konu · Soru</b><b>D</b><b>Y</b><b>B</b>'+
        topics.map((k,i)=>`<span>${esc(k)} · ${past.topics[g][k][idx]}</span>`+['d','y','b'].map(f=>
          `<input id="yl-paper${i}${f}" aria-label="${esc(k)} ${f.toUpperCase()}" type="number" inputmode="numeric" min="0" max="120" value="${progress[key(g,k)]?.[f]??''}">`).join('')).join('')+
        '</div><div id="yl-out" role="status"></div>'),reserved?'':btn('save','Sonuçları kaydet',true));
    const back=()=>pastPapers(ex,year,g);
    el('ex').onchange=()=>navigate(()=>pastPapers(val('ex'),year));
    el('year').onchange=()=>navigate(()=>pastPapers(ex,+val('year'),g));
    click('hold',()=>navigate(()=>{store('labHeld',id,reserved?null:true);back()}));
    if(reserved)return;
    el('subject').onchange=()=>navigate(()=>pastPapers(ex,year,val('subject')));
    function read(){
      const next={...progress},rows=[];
      for(const [i,k] of topics.entries()){
        const v=empty();
        for(const f of ['d','y','b']){
          const n=el('paper'+i+f);
          if(!n.checkValidity())return null;
          v[f]=+n.value;
        }
        if(size(v))next[key(g,k)]=v;else delete next[key(g,k)];
        rows.push(v);
      }
      return {next,counts:total(rows)};
    }
    function update(){
      const preview=read(),ok=preview&&size(total(Object.values(preview.next)))<=(ex==='TYT'?120:80);
      el('save').disabled=!ok;
      el('out').innerHTML=ok?row('Bu ders',score(preview.counts)+' net',result(preview.counts)):hint('Geçerli tam sayılar gir. TYT toplam 120, sayısal AYT 80 soruyu aşamaz.');
    }
    $('panel').querySelector('.yl-past').oninput=()=>{changed=true;update()};update();
    $('close').onclick=()=>navigate(closeSheet);
    click('save',()=>{const v=read();if(v){store('labPast',id,v.next);back();toast('Çıkmış soru sonuçları kaydedildi')}});
  }

  // Sadece kullanıcı istediğinde, bu kökendeki Makonu önbelleğinden salt okunur.
  async function localGeometry(load){
    if(!window.indexedDB)throw Error('Tarayıcı yerel depolamayı açamadı.');
    if(indexedDB.databases&&!(await indexedDB.databases()).some(x=>x.name==='makonu'))return [];
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('makonu');
      req.onupgradeneeded=()=>req.transaction.abort();
      req.onerror=()=>reject(Error('Bu tarayıcıda Makonu kaydı bulunamadı.'));
      req.onsuccess=()=>resolve(req.result);
    });
    const read=(table,id)=>new Promise((resolve,reject)=>{
      const store=db.transaction(table,'readonly').objectStore(table);
      const req=id?store.get(id):store.getAll();
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    try{
      if(load)return (await read('images',load))?.blob;
      const subjects=(await read('subjects')).filter(s=>!s.deleted&&trN(s.name)==='geometri');
      const ids=new Set(['default-geometri',...subjects.map(s=>s.id)]);
      return (await read('questions')).filter(q=>ids.has(q.subjectId)&&!q.deleted&&q.imageId).sort((a,b)=>b.createdAt-a.createdAt);
    }finally{db.close()}
  }
  const drawings=[
    {title:'ABC ikizkenar. AB = AC = 10 ve BC = 16. Alanı bul.',
      points:[[200,58,'A',0,-14],[40,178,'B',-14,15],[360,178,'C',14,15]],
      line:[200,58,200,178],note:'A’dan tabana yükseklik indir. İkizkenarda taban iki eşit parçaya ayrılır. Pisagor ile yükseklik 6, alan 16 × 6 / 2 = 48.'},
    {title:'B açısı 90°. AB = 6, BC = 8. AC’nin orta noktası M ise BM kaçtır?',
      points:[[80,32,'A',0,-13],[80,212,'B',-14,10],[320,212,'C',14,10]],
      extra:[[200,122,'M',13,-8]],line:[80,212,200,122],note:'B’yi hipotenüsün orta noktasına birleştir. Hipotenüs 10, dik üçgende hipotenüse çizilen kenarortay 5 olur.'},
    {title:'ABCD ikizkenar yamuk. AB = 8, DC = 14, AD = BC = 5. Alanı bul.',
      points:[[120,78,'A',-10,-14],[280,78,'B',10,-14],[340,158,'C',16,12],[60,158,'D',-16,12]],
      line:[120,78,120,158],note:'Üst köşeden tabana dik indir. Taban farkının yarısı 3 olur. 3-4-5 üçgeninden yükseklik 4, alan (8 + 14) × 4 / 2 = 44.'}
  ];
  function geometry(page=0){
    let attempts=0,ok=0;
    const localKey='makoc-geometry-practice-v1';
    try{
      const v=JSON.parse(localStorage.getItem(localKey));
      if(v&&Number.isSafeInteger(v.attempts)&&Number.isSafeInteger(v.ok)){attempts=v.attempts;ok=v.ok}
    }catch{}
    const sample=drawings[page];
    lab('Geometri · İlk hamle',cards([['Deneme',attempts],['İlk hamleyi buldum',pct(ok,attempts)]])+
      '<div class="coach-actions">'+btn('makonu','Makonu’dan seç')+btn('file','Fotoğraf aç')+btn('next','Örnek değiştir')+'</div>'+
      '<input type="file" id="yl-fileInput" accept="image/*" hidden><div id="yl-local"></div>'+
      hint('Fotoğraflar bu cihazda açılır. Çizim ve not gönderilmez. Değerlendirmeyi sen yaparsın.')+
      '<div id="yl-challenge"></div>');
    click('next',()=>geometry((page+1)%drawings.length));
    click('file',()=>el('fileInput').click());
    const panel=el('challenge');
    async function show(blob,q){
      if(!blob)return toast('Fotoğraf bu cihazda yok. Makonu’da açıp tekrar dene.');
      try{
        const img=await createImageBitmap(blob);
        if(!panel.isConnected){img.close();return}
        draw(null,img,q);img.close();
      }catch{toast('Fotoğraf açılamadı. JPG veya PNG deneyebilirsin.')}
    }
    el('fileInput').onchange=e=>show(e.target.files[0]);
    click('makonu',async()=>{
      const root=el('local');
      root.textContent='Cihazdaki geometri soruları aranıyor…';
      try{
        const qs=await localGeometry();
        if(!root.isConnected)return;
        if(!qs.length){root.textContent='Bu tarayıcıda geometri sorusu bulunamadı. Fotoğraf açabilirsin.';return}
        root.innerHTML=choose('localQ','Makonu’daki geometri soruları',qs.map((q,i)=>[i,(i+1)+'. '+[q.topic,q.source].filter(Boolean).join(' · ')]),0)+btn('open','Soruyu getir');
        click('open',async()=>{
          const q=qs[+val('localQ')];
          try{await show(await localGeometry(q.imageId),q)}catch{toast('Fotoğraf okunamadı.')}
        });
      }catch{root.textContent='Makonu’daki yerel arşiv açılamadı. Fotoğraf açabilirsin.'}
    });
    function draw(d,img,q){
      panel.innerHTML=`<h3>${d?d.title:esc(q?.topic||'İlk yardımcı çizgiyi bul')}</h3>
      <div class="yl-canvas"><canvas id="yl-base"></canvas><canvas id="yl-pen" aria-label="Şekilde yardımcı çizgi çiz"></canvas></div>`+
        btn('erase','Çizgileri sil')+input('move','İlk hamlen ne?','','maxlength="160" placeholder="Çiz veya düşündüğün teoremi yaz"')+
        btn('reveal',d?'İpucunu ve çözümü göster':'Hamlemi kontrol et',true)+'<div id="yl-solution"></div>';
      const base=el('base'),pen=el('pen'),ctx=base.getContext('2d'),ink=pen.getContext('2d');
      const scale=d?3:Math.min(1,1600/Math.max(img.width,img.height));
      pen.width=base.width=d?1200:Math.max(1,Math.round(img.width*scale));
      pen.height=base.height=d?720:Math.max(1,Math.round(img.height*scale));
      if(img)ctx.drawImage(img,0,0,base.width,base.height);
      else{
        ctx.scale(3,3);ctx.strokeStyle='#24385b';ctx.fillStyle='#24385b';ctx.lineWidth=2.5;
        ctx.beginPath();d.points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.stroke();
        ctx.textAlign='center';ctx.font='bold 15px sans-serif';
        for(const [x,y,name,dx,dy] of [...d.points,...d.extra||[]]){
          ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();ctx.fillText(name,x+dx,y+dy);
        }
      }
      let active=null,drawn=false;
      const point=e=>{const r=pen.getBoundingClientRect();return [(e.clientX-r.left)*pen.width/r.width,(e.clientY-r.top)*pen.height/r.height]};
      pen.onpointerdown=e=>{
        active=e.pointerId;pen.setPointerCapture(active);ink.strokeStyle='#de2759';ink.lineWidth=pen.width/140;
        ink.lineCap='round';ink.beginPath();ink.moveTo(...point(e));
      };
      pen.onpointermove=e=>{if(active===e.pointerId){ink.lineTo(...point(e));ink.stroke();drawn=true}};
      pen.onpointerup=pen.onpointercancel=()=>active=null;
      click('erase',()=>{ink.clearRect(0,0,pen.width,pen.height);drawn=false});
      click('reveal',()=>{
        if(!drawn&&!val('move').trim())return toast('Önce bir çizgi çiz veya hamleni yaz.');
        if(d){
          ctx.strokeStyle='#00815b';ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(...d.line.slice(0,2));ctx.lineTo(...d.line.slice(2));ctx.stroke();
        }
        el('reveal').hidden=true;
        el('solution').innerHTML=hint(d?d.note:esc(q?.solutionNote||'Çözümle karşılaştır. Yükseklik, benzerlik veya yardımcı bir paralel işine yarar mı?'))+
          (q?`<a class="btn sm" target="_blank" rel="noopener" href="https://yigityusah.github.io/makonu/#/soru/${encodeURIComponent(q.id)}">Makonu’da aç ↗</a>`:'')+
          '<div class="coach-actions">'+btn('yes','Buldum')+btn('no','Tekrar gerekli')+'</div>';
        const finish=success=>{
          try{localStorage.setItem(localKey,JSON.stringify({attempts:attempts+1,ok:ok+Number(success)}))}catch{toast('Sonuç bu cihazda saklanamadı.')}
          geometry((page+1)%drawings.length);
        };
        click('yes',()=>finish(true));click('no',()=>finish(false));
        el('solution').scrollIntoView({block:'nearest'});
      });
    }
    draw(sample);
  }
  const shortcuts=()=>Object.entries(screens).map(([id,[label,hint]])=>[id,label,hint]);
  const openShortcut=id=>{if(Object.hasOwn(screens,id))screens[id][2]()};
  return {menu,launch,shortcuts,openShortcut,reminders,zeroCounts,tagQuestion,examData,potential,splitAnswers,consistent,simulate,checkpoints,quizPool,ready,weekends};
})();
