const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'..','physics.js'),'utf8');
const {find,clean,shapes}=vm.runInNewContext(code.replace('return {find,clean,trim,display}', 'return {find,clean,shapes}')+'\nPhysicsPrint');

// Sentetik baskı. Hiçbir kitap sayfasına ihtiyaç yok.
function sample(){
  const width=260,height=50,data=new Uint8ClampedArray(4*width*height).fill(255);
  const ink=(x,y,g=12)=>data.set([219,g,143,255],(y*width+x)*4);
  for(let i=0;i<6;i++)for(let x=-11;x<=11;x++)for(let y=-11;y<=11;y++){
    if(x*x+y*y>121)continue;
    const g=shapes[i]&&Math.abs(x)<=7&&Math.abs(y)<=7?shapes[i][(y+7)*15+x+7]:12;
    ink(20+i*36+x,25+y,g);
  }
  for(let x=220;x<252;x++)ink(x,25);
  for(let y=0;y<8;y++){ink(251-y,25+y);ink(251-y,25-y)}
  return {width,height,data};
}
test('Pembe fizik okunu ve harfsiz daireyi cevap olarak algılama',()=>{
  assert.equal(Array.from(find(sample()),m=>m.answer).join(''),'ABCDE');
});
test('Şıkları düz metinle yazarken şekle dokunma, ikinci geçişte tekrar değiştirme',()=>{
  const page=sample(),before=page.data.slice(),labels=[];
  const ctx={getImageData:()=>page,putImageData(){},save(){},restore(){},translate(){},fillText:l=>labels.push(l)};
  const canvas={getContext:()=>ctx,width:page.width,height:page.height};
  clean(canvas);
  assert.equal(labels.join(''),'A)B)C)D)E)');
  for(let y=0;y<page.height;y++){
    const from=(y*page.width+185)*4,end=(y+1)*page.width*4;
    assert.deepEqual(page.data.slice(from,end),before.slice(from,end));
  }
  assert.equal(clean(canvas).length,0);
});
