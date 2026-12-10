const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../cal.html'), 'utf8');
const logic = html.slice(html.indexOf('function sameTaskSeries('), html.indexOf('function seriesShiftButton('));
const date = day => '2026-12-' + String(day).padStart(2, '0');
const task = (day, extra = {}) => ({id: String(day), date: date(day), title:'Paragraf', cat:'ser', ...extra});
function plan(tasks, id, S = {}) {
  const T = Object.fromEntries(tasks.map(t => [t.id, t]));
  const ctx = vm.createContext({T, S, id, trN: s => s.toLocaleLowerCase('tr'),
    addD: (s,n) => new Date(Date.parse(s) + n * 86400000).toISOString().slice(0,10),
    wdOf: s => (new Date(s).getUTCDay()+6)%7});
  return JSON.parse(vm.runInContext(logic+'; JSON.stringify(seriesShiftPlan(T[id]))',ctx));
}

test('elle yazılmış altı günün ortasından kaydırma, pazar tatili ve konu ayrımı', () => {
  const tasks = [7,8,9,10,11,12].map(d => task(d,{title:'Paragraf Test '+(d-6)}));
  tasks.push(task(13,{id:'other', title:'Problemler'}));
  const result = plan(tasks,'10');
  assert.deepEqual(result.days,[0,1,2,3,4,5]);
  assert.deepEqual(result.moves.map(m=>[m.id,m.to]),[['10',date(11)],['11',date(12)],['12',date(14)]]);
});

test('rutin, atlanmış gün ve erken tamamlanan görev', () => {
  const tasks = [7,9,11,16].map(d => task(d,{rid:'p',done:d===9}));
  tasks.push(task(11,{id:'other',rid:'other'}),task(11,{id:'manual'}));
  const result = plan(tasks,'7',{rut:{p:{days:[0,2,4]}},rskip:{p:{[date(14)]:1}}});
  assert.deepEqual(result.moves.map(m=>[m.id,m.to]),[['7',date(11)],['11',date(16)],['16',date(18)]]);
});

test('aynı kitapta farklı planlar ayrılır; ilk boş günden sonraki görev yerinde kalır', () => {
  const book={cat:'sb',kaynak:'Paragraf SB',pp:'plan',seriesDays:[0,1,2,3,4,5]};
  const tasks=[10,11,15].map(d=>task(d,book));
  tasks.push(task(11,{...book,id:'another',pp:'another'}));
  assert.deepEqual(plan(tasks,'10').moves.map(m=>m.id),['10','11']);
});

test('yalnızca iki ardışık günün son görevi bir sonraki iş gününe kayar', () => {
  assert.deepEqual(plan([task(10),task(11)],'10').moves.map(m=>m.to),[date(11),date(12)]);
  assert.equal(plan([task(10)],'10'),null);
});

test('önceki kaydırmayla boşalan perşembe sonraki kaydırmada doldurulur', () => {
  const days=[0,1,2,3,4,5];
  const tasks=[7,8,9].map(d=>task(d)).concat([11,12,14].map(d=>task(d,{seriesDays:days})));
  assert.deepEqual(plan(tasks,'9').moves.map(m=>m.to),[date(10)]);
});
