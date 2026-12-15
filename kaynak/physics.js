// Orijinal AYT Fizik 2027. Pembe ok ve çizgileri korumak için hem daireyi
// hem de içindeki beyaz harfi doğrula. Kaynak PDF'ye veya veritabanına yazma.
globalThis.PhysicsPrint=(()=>{
  // A–E için 15×15 ortalama harf örnekleri. Her basamak yeşil kanalın
  // 0..15 arası parlaklığıdır (pembe zemin ile beyaz harf ayrımı).
  const shapes=[
    '2000013676311120000026acb620010000138cdd94100000015adddb5100000026bdbcc7200000038cb8ac931000015ac968cb51000027cc857bc72000139dc979cd9410015addcbcddb620027ccbaaabcc830038ca65456ac940148a7311137a95113564100014664211221000001233',
    '2113688887653221015accbbbba7420016bdb999aca620016bc95457bb720016bc84336bb720026cda7779ca620026cedbbbcc9410026cdcaaabca620026cc96557ab830026bc732249c940016bc85446ac940016bdb989abb730015accbbbba852101367777776421211122222222112',
    '210113578875322100147abbbb974200138bba99aba630026ac96446ab840138cb621136874014ac9410012332015ac8310000110015ac8310000100015ac93100023310149ca5211257730027bb842259b9400159bb8779bb73000269bbbbbb842000125799997421210011344442112',
    '2124788876542121127bccbbba96310027cdb99abb9520028cc85458bb830028cc721259c940028cb621138cb60028cc610027cb60028cc610027cb60028cb621138cb60028cc621249ca40028cc84458bb830027cdb999bb9520027bccbbbb9631101467777764211211122222221112',
    '2124778888776321126accbbbba8420127cdb999886310027cc8544332100027cc8432221000027cda766653100028cedbbba95100028cdcaaa985100027cc9654442100027cc7322111000027cc8433332100027cdb988876310026bccbbbba852101478888877642211123333333222'
  ].map(s=>Float32Array.from(s,c=>12+236*parseInt(c,16)/15));

  function letter(data,width,cx,cy,w,h){
    const scores=shapes.map(()=>Infinity),patch=new Float32Array(225);
    // JPEG sıkıştırması ve tam piksele yuvarlama merkezi bir piksel kaydırabilir.
    for(let dy=-1;dy<=1;dy+=.5)for(let dx=-1;dx<=1;dx+=.5){
      let k=0;
      for(let j=-7;j<=7;j++){
        const y=cy+dy+j*h/22,fy=y-Math.floor(y);
        for(let i=-7;i<=7;i++){
          const x=cx+dx+i*w/22,fx=x-Math.floor(x);
          const a=(Math.floor(y)*width+Math.floor(x))*4+1,b=a+width*4;
          patch[k++]=(1-fy)*((1-fx)*data[a]+fx*data[a+4])+fy*((1-fx)*data[b]+fx*data[b+4]);
        }
      }
      shapes.forEach((pattern,i)=>{
        let error=0;
        for(let j=0;j<patch.length;j++)error+=(patch[j]-pattern[j])**2;
        scores[i]=Math.min(scores[i],error/patch.length);
      });
    }
    const [best,next]=scores.slice().sort((a,b)=>a-b);
    return best<1800&&next-best>420?'ABCDE'[scores.indexOf(best)]:'';
  }

  function find({data,width,height}){
    const mask=new Uint8Array(width*height),hits=[];
    for(let i=0,j=0;i<mask.length;i++,j+=4){
      const r=data[j],g=data[j+1],b=data[j+2];
      if(r>130&&g<112&&r-g>85&&b-g>44&&b>68)mask[i]=1;
    }
    const pending=[];
    for(let i=0;i<mask.length;i++){
      if(!mask[i])continue;
      let left=width,right=0,top=height,bottom=0,count=0;
      pending.push(i);mask[i]=0;
      while(pending.length){
        const j=pending.pop(),x=j%width,y=Math.floor(j/width);
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);count++;
        for(let v=Math.max(0,y-1);v<=Math.min(height-1,y+1);v++)
          for(let u=Math.max(0,x-1);u<=Math.min(width-1,x+1);u++){
            const k=v*width+u;
            if(mask[k]){mask[k]=0;pending.push(k)}
          }
      }
      const w=right-left+1,h=bottom-top+1;
      if(w<18||w>27||h<18||h>27||Math.abs(w-h)>3||count<w*h*.40||count>w*h*.76)continue;
      const x=(left+right)/2,y=(top+bottom)/2;
      const answer=letter(data,width,x,y,w,h);
      if(answer)hits.push({x:x+.5,y:y+.5,size:(w+h)/2,answer});
    }
    return hits;
  }
  function clean(canvas){
    const ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    const hits=find(pixels);
    if(!hits.length)return hits;
    // JPEG renk taşmasını da gider. Şık metni daireye çok yakın olabilir,
    // dış halkadaki koyu yazı ve kesir çizgilerine dokunma.
    const {width,height,data}=pixels;
    for(const {x,y,size} of hits){
      const r=size/2;
      for(let j=Math.max(0,Math.floor(y-r-6));j<Math.min(height,y+r+6);j++){
        for(let i=Math.max(0,Math.floor(x-r-6));i<Math.min(width,x+r+6);i++){
          const d=Math.hypot(i+.5-x,j+.5-y)-r,k=4*(j*width+i);
          const bright=Math.min(data[k],data[k+1],data[k+2])>211;
          const pink=data[k]>185&&data[k]-data[k+1]>5&&data[k+2]>=data[k+1]-4;
          if(d<1.1||d<5&&(bright||pink))
            data[k]=data[k+1]=data[k+2]=255;
        }
      }
    }
    ctx.putImageData(pixels,0,0);
    for(const {x,y,size,answer} of hits){
      ctx.save();
      ctx.translate(x,y);
      ctx.filter='blur(0.55px)';
      ctx.fillStyle='#222';ctx.font=(size*.67)+'px Arial,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(answer+')',0,size*.22);
      ctx.restore();
    }
    return hits;
  }
  // Sütun ayırıcısındaki küçük logoyu boşluk hesabına katma.
  function trim(canvas){
    const {width:w,height:h}=canvas;
    const ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,0,w,h);
    const edge=Math.floor(w*.05);
    for(let y=h-1;y>=0;y--){
      let count=0;
      for(let i=y*w+edge;i<(y+1)*w-edge;i++){
        if(pixels.data[i*4+1]<185&&++count>=3){
          if(h-y>65&&y>80){
            canvas.height=y+18;
            ctx.putImageData(pixels,0,0);
          }
          return;
        }
      }
    }
  }
  // Önceki aktarımları yalnız gösterirken temizle. Asıl fotoğraf saklı kalır.
  async function display(blob){
    const img=await createImageBitmap(blob);
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
    try{
      c.getContext('2d').drawImage(img,0,0);
      if(!clean(c).length)return blob;
      trim(c);
      return await new Promise(resolve=>c.toBlob(b=>resolve(b||blob),'image/png'));
    }finally{img.close();c.width=0}
  }
  return {find,clean,trim,display};
})();
