const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','cal.html'),'utf8');
const source=(first,end)=>html.slice(html.indexOf(first),html.indexOf(end,html.indexOf(first)));
const panels=source('const currentPanel=','function renderWeekView(');
const sections=[['overview','Özet','A'],['goals','Ders hedefleri','B'],['report','Rapor','C']];
function fixture(storage={}){
  const nodes={},changes=[];
  const {panelGroup,wirePanels}=vm.runInNewContext(panels+';({panelGroup,wirePanels})',
    {localStorage:storage,$:id=>nodes[id]});
  function render(id='week'){
    const markup=panelGroup(id,'Bölümler',sections);
    const buttons=[...markup.matchAll(/data-panel-key="(.*?)" aria-controls="(.*?)" aria-pressed="(.*?)"/g)].map(([,key,target,value])=>{
      assert.ok(markup.includes('id="'+target+'" aria-label='));
      nodes[target]={hidden:markup.match(new RegExp('id="'+target+'"[^>]*>'))[0].includes(' hidden')};
      const attrs={'aria-controls':target,'aria-pressed':value};
      return {dataset:{panelKey:key},focus(){this.focused=true},click(){this.onclick()},setAttribute:(k,v)=>attrs[k]=v,getAttribute:k=>attrs[k]};
    });
    nodes[id]={querySelectorAll:()=>buttons};
    wirePanels(id,key=>changes.push(key));
    return {buttons,markup,active:()=>buttons.filter(b=>{
      const visible=!nodes[b.getAttribute('aria-controls')].hidden;
      assert.equal(b.getAttribute('aria-pressed'),String(visible));
      return visible;
    }).map(b=>b.dataset.panelKey)};
  }
  return {render,changes};
}
test('Tüm bölümler bağlı, yalnızca seçili bölüm açık ve yeniden çizimde seçim korunuyor',()=>{
  const saved=new Map();
  const store={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const {render,changes}=fixture(store),week=render();
  assert.equal(week.buttons.length,3);
  assert.deepEqual(week.active(),['overview']);
  week.buttons[1].onclick();week.buttons[1].onclick();
  assert.deepEqual(week.active(),['goals']);
  assert.deepEqual(changes,['goals']);
  assert.deepEqual(render().active(),['goals']);
  assert.deepEqual(render('exam').active(),['overview']);
  assert.deepEqual(fixture(store).render().active(),['goals']);
});
test('Bilinmeyen seçim ya da kapalı depolama gezinmeyi engellemiyor',()=>{
  const fail=()=>{throw Error('blocked')};
  for(const getItem of [fail,()=>'<script>']){
    const {render}=fixture({getItem,setItem:fail}),a=render();
    assert.equal(a.markup.includes('<script>'),false);
    assert.deepEqual(a.active(),['overview']);
    a.buttons[2].onclick();
    assert.deepEqual(render().active(),['report']);
  }
});
test('İlerleme seçimleri klasik ve modern düzende birer kez yer alır',()=>{
  for(const classic of [true,false]){
    const result=vm.runInNewContext(source('function filterPair(','function wireHead(')+';progHead()',
      {PV:{tab:'kay',ex:'AYT'},Visual:{classic}});
    for(const key of ['pex','ptab'])assert.equal(result.split('id="'+key+'"').length,2);
    assert.equal(result.includes('filter-pair'),!classic);
    assert.match(result,/data-x="AYT" aria-pressed="true"/);
    assert.match(result,/data-t="kay" aria-pressed="true"/);
  }
});

test('Ok tuşları bölümü ve odağı birlikte taşır, tarayıcı kısayolları korunur',()=>{
  const {buttons,active}=fixture().render();
  const key=(i,key,altKey=false)=>buttons[i].onkeydown({key,altKey,preventDefault(){}});
  key(0,'ArrowLeft',true);
  assert.deepEqual(active(),['overview']);
  key(0,'ArrowLeft');
  assert.deepEqual(active(),['report']);
  assert.equal(buttons[2].focused,true);
  key(2,'ArrowRight');
  assert.deepEqual(active(),['overview']);
  key(0,'End');key(2,'Home');
  assert.deepEqual(active(),['overview']);
});

test('Takvime bakınca rapor haftası korunur, gün değişince yeni haftaya geçilir',()=>{
  const c={Visual:{classic:false},cur:'salı',weekStart:'bu hafta',monday:d=>'hafta-'+d,render(){}};
  vm.runInNewContext(source('let reportPosition=','function renderWeekView('),c);
  c.navigateReport('önceki');
  c.weekStart='bu hafta';
  assert.equal(c.reportStart(),'önceki');
  c.cur='cuma';
  assert.equal(c.reportStart(),'hafta-cuma');
  c.Visual.classic=true;
  assert.equal(c.reportStart(),'bu hafta');
  c.Visual.classic=false;
  c.cur='salı';
  assert.equal(c.reportStart(),'hafta-salı');
});
test('Kaynak bilgisi eksik bir görev diğer kartların çizilmesini engellemez',()=>{
  const line=vm.runInNewContext(source('function subline0(', 'const seenN=')+';subline0',{seenN:()=>0,S:{speed:1}});
  assert.equal(line({cat:'sb',kaynak:'Kitap',soru:10}),'Kitap · 10 soru');
  assert.equal(line({cat:'video',kaynak:'Ders'}),'Ders · 1x');
  assert.equal(line({cat:'sb',refs:['x','y']}),'2 test');
});
