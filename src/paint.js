// The test chamber is drawn from rectangles and paths. World coordinates never depend on display scale.
const Ink=(()=>{
 const paper='#f4f3eb',ink='#19272f',dark='#142128',ice='#fffdf1',orange='#ff692b',teal='#009781';
 const echo=['#05a993','#7762dd','#287ac5'],pastel=['#56dfc5','#b6a0ff','#87c3ff'];
 const circuits=['#007e71','#7156c2'],bright=['#26e0bc','#ba99ff'];
 const $=id=>document.getElementById(id),canvas=$('room'),rail=$('rail');
 const back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height;
 const main=canvas.getContext('2d',{alpha:false}),base=back.getContext('2d',{alpha:false});
 main.scale(2,2);base.scale(2,2);
 let g=main;
 const {sin,cos,PI,min,max,abs,round,floor}=Math;
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function box(x,y,w,h,c,r=4){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
 }
 function path(pts,c,w=2,dash=[]){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  if(dash.length)g.setLineDash(dash);g.stroke();if(dash.length)g.setLineDash([]);
 }
 function poly(c,...pts){
  g.fillStyle=c;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.closePath();g.fill();
 }
 function circ(x,y,r,c){g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill()}
 function word(s,x,y,size,c,align='center',bold=700,mono=false){
  g.fillStyle=c;g.font=bold+' '+size+'px '+(mono?'Consolas, monospace':'"Microsoft YaHei UI","Microsoft YaHei",sans-serif');
  g.textBaseline='middle';g.textAlign=align;g.fillText(s,x,y);
 }
 function outline(x,y,w,h,c,t=2,pattern=[]){
  g.lineWidth=t;g.strokeStyle=c;if(pattern.length)g.setLineDash(pattern);g.strokeRect(x,y,w,h);
  if(pattern.length)g.setLineDash([]);
 }
 function clip(x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip()}
 function stripes(x,y,w,h,c,unit=13,t=5,s=0){
  clip(x,y,w,h);
  for(let i=x-h-unit+s%unit;i<x+w+unit;i+=unit)path([i,y+h,i+h,y],c,t);
  g.restore();
 }
 function plus(x,y,c,k=4){rect(x-k,y-.7,k*2,1.4,c);rect(x-.7,y-k,1.4,k*2,c)}
 function chevron(x,y,c,w=3){path([x-4,y-7,x+3,y,x-4,y+7],c,w)}
 function arrow(x,y,c){
  poly(c,x-17,y-3,x+5,y-3,x+5,y-9,x+17,y,x+5,y+9,x+5,y+3,x-17,y+3);
 }
 function floorTile(b){
  const [x,y,w,h]=b;
  rect(x,y,w,h,'#222e36');
  rect(x,y,w,4,'#121e25');
  rect(x,y+5,w,4,'#41525e');
  rect(x,y+11,w,1,'#162129');
  for(let i=x+34;i<x+w-4;i+=70)rect(i,y+5,2,4,'#19252c');
  for(let i=x+14;i<x+w-8;i+=140){
    rect(i,y+21,4,4,'#3d4d57');rect(i+1,y+22,2,2,'#111e26');
  }
  if(x>0){rect(x,y+4,2,h-4,'#14232a');rect(x+2,y+7,2,h-7,'#465661')}
  if(x+w<W){rect(x+w-4,y+4,4,h-4,'#15232c')}
  if(y+h<H-2){rect(x,y+h-4,w,4,'#152129')}
  if(h>38){
    if(x>0)stripes(x+8,y+15,min(w*.25,37),7,'#4c5f69',9,3);
    if(x+w<W)stripes(x+w-42,y+15,33,7,'#4c5f69',9,3);
  }
 }
 function prep(m,idx){
  g=base;
  rect(0,0,W,H,paper);
  // Half-tone print, survey crosses and cross sections of an underground test site.
  for(let x=0;x<=W;x+=28)rect(x-.5,0,1,H,'#1e48510a');
  for(let y=0;y<H;y+=28)rect(0,y-.5,W,1,'#1e48510a');
  for(let y=28;y<H;y+=112)for(let x=28;x<W;x+=112)plus(x,y,'#47657432',3.6);
  poly('#344d5506',802,0,1120,0,1120,208,838,491,310,491);
  poly('#344d5506',184,500,684,0,711,0,211,500);
  rect(0,448,1120,52,'#dde2df');
  for(let x=0;x<W;x+=7)for(let y=5;y<220;y+=7){
    const k=(x-807)/318-y*.0029;
    if(k>0)circ(x,y,1.4*min(1,k*1.4),'#a6b7b7a1');
  }
  // Faint industrial walls and moving-height rulers make jump distances legible.
  for(const [x,y,w] of [[-8,275,50],[192,324,40],[206,303,25],[303,377,155],[506,275,51],[544,315,76],[647,318,64],[745,343,120],[807,308,68],[1048,245,79]]){
    rect(x,y,w,500-y,'#5972760b');
    rect(x,y,w,2,'#3856640e');
  }
  for(const b of m.blocks){
    const [x,y,w,h]=b;
    poly('#253b4510',x,y,x+w,y,x+w+16,y+16,x+w+16,y+h+17,x+16,y+h+17,x,y+h);
    if(x>0&&h>80&&y<350){
      rect(x-10,y+4,1,h-10,'#bcc6c5');
      for(let n=6;n<h-4;n+=12)rect(x-(n%48===6?17:13),y+n,n%48===6?8:4,1.4,'#a7b4b4');
    }
  }
  for(let i=0;i<m.blocks.length;i++)floorTile(m.blocks[i]);
  // Cutaways on stacked floors don't need a seam across their face.
  for(const [x,y,w,h] of m.blocks)if(h>45&&y+h>=H){
    for(let u=x+73;u<x+w-20;u+=177){
      for(let j=0;j<4;j++)rect(u+j*6,H-28,3,13,'#19252d');
    }
  }
  if(m.glass.length||m.target){
    for(let k=0;k<W;k+=9){
      if(!m.blocks.some(b=>k>=b[0]&&k<b[0]+b[2]&&b[1]+b[3]>=H)){
        rect(k,H-5,5,5,'#d37654');rect(k,H-17,2,2,'#e2ac97');
      }
    }
  }
  let sx=m.start[0],sy=m.start[1];
  rect(sx-25,sy-3,50,3,'#8a999a');
  for(const d of [-1,1])path([sx+10*d,sy-11,sx+20*d,sy-11,sx+20*d,sy-5],'#909d9e',2);
  g=main;
 }
 function wire(m,mask,time){
  for(let j=0;j<m.doors.length;j++){
    let [X,Y,need]=m.doors[j];
    m.pads.forEach(([x,y,w],i)=>{
      if(!(need&(1<<i)))return;
      const live=mask&(1<<i),color=circuits[i];
      let pts;
      if(y>Y+125&&abs(x-X)<65){
        pts=[x,y+6,x+w*.58,y+6,x+w*.58,Y+47,X,Y+47,X,Y+2];
      }else{
        let tail=min(484,max(y,Y)+37+14*i);
        pts=[x,y+5,x,tail,X+10*(i?1:-1),tail,X+10*(i?1:-1),Y+3];
      }
      path(pts,'#8293996a',3);
      if(live){path(pts,color,3.6);g.lineDashOffset=-time*46;path(pts,bright[i],2,[10,12]);g.lineDashOffset=0}
      else path(pts,'#a2bbc77a',1.45,[4,6]);
    });
  }
 }
 function plate(a,i,on,t){
  let [x,y,w]=a,c=circuits[i];
  const k=on?2:7;
  rect(x-w/2-5,y-2,w+10,9,dark);
  rect(x-w/2,y-k,w,k+5,on?bright[i]:c);
  rect(x-w/2,y-k,w,2,on?ice:bright[i]);
  for(let d of [-1,1]){
    let u=x+d*(w/2+5);rect(u-3,y-7,6,10,dark);
    rect(u-2,y-9,4,4,on?bright[i]:'#7a8787');
  }
  const cy=y-74;
  box(x-14,cy-14,28,28,on?c:ice,7);g.strokeStyle=c;g.lineWidth=2;g.stroke();
  word(String.fromCharCode(65+i),x,cy+.5,17,on?ice:c,'center',800,true);
  if(!on){let dy=sin(t*3)*2;path([x-5,cy+21+dy,x,cy+26+dy,x+5,cy+21+dy],c,2.4)}
 }
 function gate([x,y,need],j,game,t,open){
  let anchor=y>360?y-198:y-130;
  anchor=Math.max(anchor,34);
  let c=need===3?'#374854':need===1?circuits[0]:circuits[1],len=(y-anchor-12)*(1-open);
  // An unbroken thin rail continues up to the ceiling even when the shutter retracts.
  const y0=x<557?100:0;
  if(anchor>y0){rect(x-3,y0,6,anchor-y0,'#bac4c0');rect(x-1,y0,2,anchor-y0,'#95a7a6')}
  rect(x-1,anchor,2,y-anchor,'#25353920');
  rect(x-18,y-3,36,7,dark);rect(x-10,y-3,20,4,open>.9?bright[0]:c);
  if(len>1){
    rect(x-12,anchor+11,24,len,c);
    stripes(x-9,anchor+12,18,len-2,'#ffffff49',17,7);
    rect(x-12,anchor+12,3,len,'#18283166');
    box(x-15,anchor+8+len,30,8,dark,2);
  }
  box(x-24,anchor-17,48,34,dark,5);
  let n=need===3?2:1;
  for(let i=0;i<2;i++)if(need&(1<<i)){
    let u=x+(n===1?0:(i?11:-11)),on=game.held&(1<<i);
    word(String.fromCharCode(65+i),u,anchor-1,16,on?bright[i]:'#f6f4e8','center',800,true);
    rect(u-6,anchor+10,12,3,on?bright[i]:'#69757a');
  }
 }
 function bridge([x,y,w],gone,t){
  const color=gone?'#ad9eab':'#547481';
  rect(x,y,w,17,gone?'#535d7310':'#aacbdd80');
  path([x,y,x+w,y],color,2.5,gone?[6,6]:[]);
  path([x,y+17,x+w,y+17],color,1.3,[5,4]);
  if(!gone)for(let j=x;j<x+w-22;j+=26)path([j+1,y+14,j+10,y+4,j+16,y+4,j+7,y+14],'#7ca1b2aa',2);
  word(gone?'晶体穿透':'玻璃桥',x+w/2,y+56,13,color);
 }
 function gem(x,y,t,mini=false){
  const q=mini?.61:1;
  g.save();g.translate(x,y+sin(3*t)*(mini?1:4));g.scale(q,q);
  poly('#765219',0,-21,15,0,0,21,-15,0);poly('#ffbb32',0,-17,12,0,0,17,-12,0);
  poly('#ffdf81',0,-17,0,0,-12,0);poly('#eb8018',0,17,0,0,12,0);
  poly('#fffce7',0,-7,5,0,0,7,-5,0);
  if(!mini){plus(22,-12+5*sin(t*2),'#e3a211',4);plus(-18,12+5*cos(t*2),'#c48919',3)}
  g.restore();
 }
 function exit(m,ready,t){
  let [x,y]=m.end;
  const ac=ready?orange:'#f9be47';
  rect(x-34,y-86,68,86,'#bcc6c0');rect(x-30,y-91,60,91,dark);
  rect(x-24,y-84,48,84,'#394851');rect(x-21,y-82,42,82,'#1c2e33');
  rect(x-20,y-83,40,3,ac);rect(x-32,y-4,64,4,ac);
  if(ready){
    for(let j=-1;j<=1;j++){
      let u=x+6*sin(t*3)*.5+j*10;
      g.globalAlpha=.65+.32*cos(t*4-j*1.7);chevron(u,y-40,'#ff934a',4);g.globalAlpha=1;
    }
  }else gem(x,y-40,t,true);
  word('出口',x,y-110,15,dark);
  for(let v of [-1,1])rect(x+v*27-1,y-72,2,17,'#7d8e93');
 }
 function person(p,id,step,t,moving,ghost=false){
  const isPast=id>=0,c=isPast?echo[id]:orange;
  const walk=p.ground&&moving&&abs(p.vx)>10;
  g.save();g.translate(round(p.x),round(p.y));
  g.scale(p.face,1);
  if(ghost)g.globalAlpha=.23;
  const k=walk?floor(step/5)%4:0;
  const bob=walk?k%2:!p.ground?-1:sin(t*3)>.4?1:0;
  const a=walk?[0,3,1,-3][k]:p.ground?0:-2;
  // Boots, short overalls and a flip-up visor. The flat top is the collider.
  box(-12+a,-8,10,8,ink,1);box(3-a,-8-(p.ground?0:3),10,8,ink,1);
  g.translate(0,bob);
  box(-11,-19,22,14,dark,3);rect(-9,-17,18,10,c);
  box(-15,-19,7,11,dark,2);box(-14,-18,5,7,isPast?pastel[id]:'#9f3a1d',1);
  box(-16,-17-a,8,10,dark,2);rect(-15,-16-a,6,6,c);
  box(8,-17+a,7,9,dark,2);rect(9,-16+a,5,6,c);
  box(-16,-38,32,24,dark,5);
  box(-14,-36,28,20,c,3);rect(-11,-35,17,2,isPast?'#b8faee':'#ffb979');
  box(-8,-31,25,13,dark,3);rect(-15,-29,3,7,isPast?pastel[id]:'#b5391d');
  const blink=sin(t*2.15+id)>.994&&p.ground;
  for(let d of [1,10])rect(d,-27+(blink?3:0),3,blink?1:6,ice);
  rect(-7,-14,14,2,isPast?pastel[id]:'#fad378');
  if(isPast){rect(-17,-40,34,3,echo[id]);rect(-14,-39,28,1,ice)}
  g.restore();
 }
 function route(tape,i,tick){
  let c=echo[i],stop=tape[tape.length-1];
  g.save();g.globalAlpha=.55;
  const pts=[];
  for(let j=0;j<tape.length;j+=2)pts.push(tape[j].x,tape[j].y-19);
  path(pts,c,1.8,[3,6]);g.restore();
  if(tick+5<tape.length){
    person(stop,i,tape.length,0,false,true);
    rect(stop.x-16,stop.y-40,32,2,c);
    for(let s of [-1,1])path([stop.x+21*s,stop.y-33,stop.x+21*s,stop.y-44,stop.x+14*s,stop.y-44],c,1.6);
  }
 }
 function tag(x,y,label,bg,fg=ice){
  let width=label.length>2?label.length*13+15:34;
  x=max(width/2+3,min(W-width/2-3,x));y=max(y,14);
  box(x-width/2,y-10,width,21,bg,4);
  poly(bg,x-4,y+10,x+4,y+10,x,y+15);
  word(label,x,y+.5,12,fg);
 }
 function paint(game,t,meta){
  g=main;g.drawImage(back,0,0,W,H);
  let m=game.m,p=game.actor,tick=game.tick;
  wire(m,game.held,t);
  for(let i=0;i<m.doors.length;i++){
    const a=m.doors[i];gate(a,i,game,t,meta.gates[i]||0);
  }
  m.pads.forEach((a,i)=>plate(a,i,game.held&(1<<i),t));
  m.glass.forEach(a=>bridge(a,game.key,t));
  exit(m,!m.key||game.key,t);
  if(m.key&&!game.key)gem(m.key[0],m.key[1],t);
  const header=document.getElementById('titleblock');
  const faded=p.y<137&&p.x<500;
  if(header.classList.contains('fade')!==faded)header.classList.toggle('fade',faded);
  if(m.target&&!game.tapes.length){
    let [x,y]=m.target;
    outline(x-26,y-36,52,54,'#e2804c',2,[6,4]);plus(x,y-9,'#e2804c',6);
    word('在这里按 Enter',x,y-58,14,'#a74c21');
  }
  if(game.index===0){
    if(!game.tapes.length&&!(game.held&1)){
      g.save();g.translate(199,388);g.scale(-1,1);arrow(0,0,'#418f82');g.restore();
      word('先踩这里',132,294,14,circuits[0]);
    }else if(game.tapes.length){
      arrow(351,386,orange);
    }
    for(const [x,y] of [[380,365],[840,356]]){
      path([x-7,y+9,x+7,y-5,x+7,y+3],'#617377',2.5);rect(x-2,y-6,10,2.4,'#617377');
    }
  }
  if(game.index===1&&game.tapes.length===0){
    outline(469,374,34,38,'#7b9091',1.6,[5,4]);word('墙脚',483,353,13,'#657a7c');
  }
  if(game.index===4){
    word('上层',57,244,13,'#b5c2c4');
    word('下层',57,442,13,'#b5c2c4');
    arrow(280,338,'#8fa7a7');
  }
  for(let i=0;i<game.tapes.length;i++)route(game.tapes[i],i,tick);
  if(game.running&&game.tapes.length<m.slots){
    const line=[];
    for(let j=max(0,game.track.length-39);j<game.track.length;j+=2){
      let a=game.track[j];line.push(a.x,a.y-19);
    }
    if(line.length>=4)path(line,'#eb602552',2,[3,5]);
  }
  for(let i=0;i<game.echoes.length;i++){
    const a=game.echoes[i],tape=game.tapes[i],moving=tick<tape.length-1;
    let overlap=abs(p.x-a.x)<33&&abs(p.y-a.y)<35;
    if(overlap){rect(a.x-18,a.y-40,36,3,echo[i]);continue}
    if(game.key&&moving&&a.ground&&tick>0&&abs(tape[tick-1].x-a.x)>1){
      box(a.x-40,a.y-40,80,4,echo[i],2);
      rect(a.x-40,a.y-40,80,1,ice);
    }
    person(a,i,tick,t,game.running&&moving);
    if(abs(a.x-p.x)>45||p.y>a.y){
      const onPad=m.pads.some(s=>Sim.hasFoot(a,s));
      if(!onPad&&a.y>75){
        box(a.x-10,a.y-66,20,18,echo[i],4);word(i+1,a.x,a.y-56.5,12,ice,'center',800,true);
      }
    }
  }
  if(p.y<=H+36){
    if(p.ground&&p.ride<0)box(p.x-20,p.y-1,40,3,'#17293147',1.3);
    person(p,-1,tick,t,game.running);
    if(game.key)gem(p.x-20*p.face,p.y-37,t,true);
    if(!game.running&&!game.win&&!meta.demo){
      let txt=game.tapes.length?'现在':'你';
      tag(p.x,p.y-62+sin(t*3)*2,txt,ink);
    }else if(game.tapes.length<m.slots&&game.running&&p.y>221&&game.index!==4&&game.index<9&&m.pads.some(a=>Sim.hasFoot(p,a))){
      tag(p.x,p.y-113,'按 Enter 录制',dark);
    }else if(p.ride>=0&&game.index===1){
      tag(p.x,p.y-64,'再跳一次',ink);
    }
  }
  for(let q of meta.fx){
    g.globalAlpha=min(1,q.life*3);rect(q.x-q.size/2,q.y-q.size/2,q.size,q.size,q.col);
  }
  g.globalAlpha=1;
  if(meta.flash>0){
    rect(0,0,W,H,'rgba(255,251,218,'+meta.flash*.27+')');
    const x=W*(1-meta.flash);
    rect(x,0,3,H,'#ffffffc0');
    rect(x-20,0,20,H,'#ffffff44');
  }
  if(meta.demo&&!game.win){
    const display=meta.demoKeys||'准备';
    box(422,444,276,38,dark,4);word('演示中    '+display,560,463,16,ice);
  }
  timeline(game);
 }
 function timeline(game){
  let w=rail.clientWidth,h=rail.clientHeight;
  if(!w||!h)return;
  const d=2;
  if(rail.width!==w*d||rail.height!==h*d){rail.width=w*d;rail.height=h*d}
  g=rail.getContext('2d');g.setTransform(d,0,0,d,0,0);
  g.clearRect(0,0,w,h);let x=8,width=w-18;
  let y=h*.49,N=game.m.slots;
  for(let j=0;j<=60;j++){
    let u=x+j*width/60;
    rect(round(u),y-(j%4===0?11:5),1,j%4===0?10:5,j%4===0?'#7d8e97':'#4c5e66');
    if(j%20===0)word((j/4)+'s',u,h*.14,max(9,h*.18),'#a2b0b5','center',500,true);
  }
  const f=game.tick/MAX;
  rect(x,y,width,5,'#495862');rect(x,y,width*f,5,orange);
  let step=min(h*.183,(h*.43-1)/N);
  for(let i=0;i<N;i++){
    let v=y+9+i*step,tape=game.tapes[i];
    rect(x,v,width,3,'#354249');
    if(tape){
      const X=x+width*(tape.length-1)/MAX;
      rect(x,v,X-x,4,pastel[i]);
      path([X,v+1.5,w-11,v+1.5],pastel[i]+'7a',2,[3,6]);
      rect(X-2,v-1,4,7,pastel[i]);
    }
  }
  let now=x+width*f;
  rect(now-1,y-8,2,h-y+7,'#ff9c61');
  poly(orange,now-5,y-11,now+5,y-11,now,y-3);
  g=main;
 }
 return {paint,prep,echo,pastel};
})();
