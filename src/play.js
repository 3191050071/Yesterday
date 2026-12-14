const app=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),clamp=Sim.clamp;
 const stored=(k,d)=>{try{return JSON.parse(localStorage.getItem('yesterday2.'+k))??d}catch{return d}};
 function save(k,v){try{localStorage.setItem('yesterday2.'+k,JSON.stringify(v))}catch{}}
 let best=stored('best',{}),sound=stored('audio',true),ac=null;
 let mode='',game,held=new Set(),jump=false,showHelp=0,delay=0,wonDelay=0,idle=0,clock=0,reveal=0;
 const anim={gates:[],fx:[],flash:0,demo:null,demoKeys:''};
 function audio(){
  if(!sound)return;
  try{if(!ac)ac=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}
 }
 function beep(k){
  if(!ac||!sound||ac.state!=='running')return;
  const data={
   jump:[[330,515,.105,.028]],ride:[[592,692,.11,.029],[890,930,.12,.014,.042]],
   land:[[112,62,.067,.029]],save:[[520,206,.19,.033],[770,410,.25,.022,.045]],
   reset:[[342,254,.1,.019]],fall:[[204,69,.22,.027]],switch:[[414,536,.053,.022]],
   undo:[[400,278,.17,.026]],key:[[740,740,.16,.025],[1108,1108,.21,.018,.09]],
   win:[[392,392,.21,.031],[523,523,.23,.031,.074],[659,659,.28,.028,.15],[784,784,.44,.025,.226]]
  }[k];
  if(!data)return;
  for(const [f,F,d,v,shift=0]of data){
   const t=ac.currentTime+shift,src=ac.createOscillator(),g=ac.createGain();
   src.type=k==='jump'||k==='land'?'triangle':'sine';
   src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(F,t+d);
   g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.00001,t+d);
   src.connect(g);g.connect(ac.destination);src.start(t);src.stop(t+d+.015);
  }
 }
 function setSpeaker(){
  $('sound').classList.toggle('muted',!sound);$('sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');
 }
 function speaker(){sound=!sound;setSpeaker();save('audio',sound);if(sound){audio();beep('key')}}
 function burst(x,y,col,n=9,force=1){
  for(let i=0;i<n;i++){
   anim.fx.push({x,y,col,vx:(Math.random()-.5)*140*force,vy:-(48+Math.random()*88)*force,life:.15+Math.random()*.27,size:2+Math.random()*4});
  }
 }
 function notify(text='',duration=1.36){
  $('notice').textContent=text;$('notice').classList.toggle('on',!!text);reveal=duration;
 }
 function removeKeys(){
  held.clear();jump=false;document.querySelectorAll('.active[data-key]').forEach(b=>b.classList.remove('active'));
 }
 function info(){
  const i=game.index,m=game.m,n=game.tapes.length;
  $('no').textContent=String(i+1).padStart(2,'0');$('title').textContent=m.name;
  let msg=m.goal;
  if(i===0)msg=n?'现在向右走，跳上台阶。回声会替你打开 A 门。':'向左踩住 A，按 Enter 留下回声。再向右走到出口。';
  if(i===1&&n)msg='跳到回声头上，落稳后再跳，就能翻过高墙。';
  if(i===2&&n)msg='在崖边让回声先跳半拍，再跟上去踩它的头。';
  if(i===3&&n===1)msg='穿过 A 门，跳上 B 踏板，再按一次 Enter。';
  if(i===3&&n===2)msg='等两个回声踩好踏板，从右侧出去。';
  if(i===4&&n)msg='留意两道门开启的时机。';
  if(i===5&&n)msg='取走晶体，再回到左岸。';
  if(i===6&&n)msg='回声仍然走原来的路线，哪怕玻璃已经消失。';
  $('objective').textContent=msg;
  $('count').textContent=n+' / '+m.slots;
  $('slots').innerHTML=Array.from({length:m.slots},(_,i)=>'<i'+(i<n?' style="background:'+Ink.pastel[i]+';border-color:transparent"':'')+'></i>').join('');
  $('rlabel').textContent=n>=m.slots?'回声已满':'录下回声';
  $('record').disabled=n>=m.slots;
  $('undo').disabled=!n;
  $('stopDemo').hidden=!anim.demo;
  $('hint').disabled=!!anim.demo;
  $('bar').style.visibility=anim.demo?'hidden':'visible';
  hud();
 }
 function hud(){
  let left=(MAX-game.tick)/FPS,desc=game.win?'已抵达':mode?'已暂停':!game.running?'移动后开始':held.has('ShiftLeft')?'慢放中':game.tapes.length>=game.m.slots?'最后一轮':'正在录制';
  $('time').textContent=left.toFixed(2).padStart(5,'0');
  if($('state').textContent!==desc)$('state').textContent=desc;
  $('timebox').classList.toggle('live',game.running&&!mode);
  $('timebox').classList.toggle('urgent',left<3.001);
 }
 function newLevel(i){
  i=clamp(i,0,maps.length-1);game=new Sim.Chamber(i,event);
  anim.demo=null;anim.demoKeys='';anim.gates=game.m.doors.map(()=>0);
  anim.fx=[];anim.flash=0;delay=0;wonDelay=0;showHelp=0;idle=0;
  close();notify();info();Ink.prep(game.m,i);save('level',i);
 }
 function event(type,p){
  if(type==='empty'){notify('先移动或跳跃，再按 Enter 录下路线');return}
  if(type==='jump'||type==='land'||type==='ride'||type==='key'||type==='switch'){
    beep(type);
    if(type!=='switch'){
      burst(p.x,p.y,type==='ride'?'#13b49c':type==='key'?'#ffc042':'#75878c',type==='key'?15:5,type==='key'?1.4:.52);
    }
    if(type==='key'&&!anim.demo&&game.index===5)notify('拿到晶体了，脚下的玻璃会失效',1.4);
    return;
  }
  if(type==='win'){
    burst(p.x,p.y-10,'#ff7027',44,1.82);beep('win');removeKeys();notify();
    wonDelay=.55;
    if(!anim.demo){
      let score={frames:game.tapes.reduce((a,t)=>a+t.length-1,game.tick),echoes:game.tapes.length};
      const prev=best[game.index];
      if(!prev||score.echoes<prev.echoes||score.echoes===prev.echoes&&score.frames<prev.frames){
        best[game.index]=score;save('best',best);
      }
    }
    return;
  }
  removeKeys();idle=0;anim.flash=1;anim.fx=[];anim.gates.fill(0);info();
  let n=game.tapes.length;
  beep(type==='auto'?'save':type==='clear'?'reset':type);
  if(anim.demo)return;
  let text={fall:'跌落了 · 本轮重试，回声保留',timeout:'时间到 · 重新开始本轮',clear:'已重置本关',reset:'重试本轮',undo:'撤销了最近一段回声',auto:'15 秒已到 · 自动留下回声',save:'回声 '+n+' 已留下 · 移动后开始下一轮'}[type];
  if(type==='fall'&&(game.index===6||game.index===8)&&n===game.m.slots)text='和回声同时往右，起跳后保持方向，落稳再松开';
  if(type==='save'){
    const foot=game.m.pads.some(a=>Sim.hasFoot(p,a));
    if(game.index===0&&!foot)text='终点没踩住 A，按 Z 可以重录';
    if(game.index===1&&p.x<448)text='要靠近墙脚才好借力，按 Z 可重录';
    if(game.index===2&&p.y<341)text='回声可能太高。按 Z 重录，晚一点再按 Enter';
    if(game.index===2&&p.y>418)text='回声可能太低。按 Z 重录，早点按 Enter';
    if(game.index===5&&Math.abs(p.x-520)>110)text='回声可能离得太远，按 Z 可以重录';
    if(game.index===6&&p.x<820)text='渡船没到对岸。按 Z 后一路走到右岸再录制';
  }
  notify(text,1.55);
 }
 const secs=f=>(f/FPS).toFixed(2)+' s';
 function btn(key,title,primary=false){
  return '<button '+(primary?'class="prim" ':'')+'data-do="'+key+'">'+title+'</button>';
 }
 function dialog(which,code,heading,inner,buttons='',exit=true){
  mode=which;removeKeys();hud();$('overlay').hidden=false;
  const a=$('dialog');a.className=which;
  a.innerHTML=(exit?'<button data-do="back" class="close" aria-label="返回">×</button>':'')+
    '<div class="eyebrow">'+code+'</div><h2 id="modalTitle">'+heading+'</h2>'+inner+
    (buttons?'<div class="buttons">'+buttons+'</div>':'');
 }
 function close(){
  mode='';removeKeys();$('overlay').hidden=true;$('dialog').innerHTML='';delay=0;
  if(game)hud();
 }
 function choose(){
  const score=Object.keys(best).length;
  let html='<div class="levels">';
  for(let [i,m] of maps.entries()){
    html+='<button class="level '+(i===game.index?'current':'')+'" data-do="level'+i+'"><b>'+
      String(i+1).padStart(2,'0')+'</b><strong>'+m.name+'</strong><small>'+(best[i]?best[i].echoes+' 回声 · '+secs(best[i].frames):m.tag)+'</small>'+(best[i]?'<i>✓</i>':'')+'</button>';
  }
  dialog('choose','已完成 '+score+' / '+maps.length,'选择关卡',html+'</div>');
 }
 function help(review=false){
  if(anim.demo||game.win)return;
  const list=game.m.tips;
  showHelp=Math.min(list.length-1,Math.max(showHelp,review?0:game.tapes.length));
  const final=showHelp===list.length-1;
  dialog('hint','提示 '+(showHelp+1)+' / '+list.length,game.m.name,'<p>'+list[showHelp]+'</p>',
    (showHelp>0?btn('prevTip','上一条'):'')+(final?btn('demo','观看演示'):btn('more','下一条'))+btn('back','继续游戏',true));
 }
 function paused(){
  if(mode==='pause'){close();return}
  if(mode||game.win)return;
  dialog('pause',anim.demo?'演示暂停':'第 '+(game.index+1)+' 关　/　'+game.m.name,'时间暂停',
   '<p>移动或跳跃开始计时。按 Enter 封存这一轮，回声会从头重走，再停在终点。<br>也可以用 A、D 移动，W 跳跃，S 从肩上落下。按住 Shift 可以慢放。</p>',
   (anim.demo?btn('stop','退出演示'):btn('retry','重试本轮')+btn('clear','重置本关'))+btn('back','继续',true));
 }
 function victory(){
  const n=game.index+1, demo=!!anim.demo, final=n===maps.length;
  if(demo){
    dialog('film','演示结束',game.m.name,'<p>演示不会写入成绩。返回后，你之前留下的回声和本轮进度都还在。</p>',
      btn('repeat','再看一遍')+btn('stop','自己试试',true),false);return;
  }
  const total=game.tapes.reduce((a,t)=>a+t.length-1,game.tick);
  const count=Object.keys(best).length;
  let head=final?(count===maps.length?'十二关，全部通过。':'抵达最后一关。'):game.m.name+' · 通过';
  let result='<div class="result"><div><b>'+game.tapes.length+'</b>使用回声</div><div><b>'+secs(total)+'</b>有效总时长</div><div><b>'+count+' / '+maps.length+'</b>已完成</div></div>';
  dialog('won','ROOM '+String(n).padStart(2,'0')+'   /   '+maps.length,head,result,
   btn('again','再玩本关')+(final?btn('choose','选择关卡',true):btn('next','下一关　↵',true)),false);
 }
 function startDemo(){
  const previous=anim.demo?anim.demo.real:game;
  game=new Sim.Chamber(previous.index,event);
  anim.demo={real:previous,tape:0,segment:0,frame:0,delay:53,record:0};
  anim.demoKeys='第 1 轮';anim.gates.fill(0);wonDelay=0;anim.fx=[];anim.flash=0;
  close();notify();info();
 }
 function endDemo(){
  if(!anim.demo)return;
  game=anim.demo.real;anim.demo=null;anim.fx=[];anim.flash=0;wonDelay=0;close();info();
 }
 function demoStep(){
  const d=anim.demo;
  if(d.delay>0){d.delay--;return}
  const row=routes[game.index][d.tape],a=row[d.segment];
  if(!a){
    if(d.record++===0)anim.demoKeys='Enter  留下回声';
    if(d.record===16){
      game.save();d.tape++;d.frame=0;d.segment=0;d.delay=43;d.record=0;anim.demoKeys='第 '+(d.tape+1)+' 轮';
    }
    return;
  }
  const [dir,dur,jump]=a;
  anim.demoKeys=(dir===1?'向右 →':dir===-1?'向左 ←':'停下')+(jump&&d.frame<23?'  + 跳跃':'');
  game.step(dir,!!jump&&d.frame===0);
  if(++d.frame>=dur){d.frame=0;d.segment++}
 }
 function action(id){
  audio();
  if(id.startsWith('level')){newLevel(Number(id.slice(5)));return}
  switch(id){
   case 'back':if(game.win&&wonDelay<=0)victory();else close();break;
   case 'again':newLevel(game.index);break;
   case 'next':newLevel(game.index+1);break;
   case 'more':showHelp++;help();break;
   case 'prevTip':showHelp--;help(true);break;
   case 'retry':close();game.reset();break;
   case 'clear':close();game.reset('clear');break;
   case 'choose':choose();break;
   case 'repeat':case 'demo':startDemo();break;
   case 'stop':endDemo();break;
  }
 }
 $('overlay').onclick=e=>{
  const b=e.target.closest('[data-do]');if(b)action(b.dataset.do);else if(e.target===$('overlay')&&mode!=='won'&&mode!=='film')action('back');
 };
 $('pause').onclick=paused;$('select').onclick=()=>mode==='choose'?action('back'):choose();
 $('hint').onclick=()=>mode==='hint'?action('back'):help();$('sound').onclick=speaker;
 $('stopDemo').onclick=endDemo;
 let keymap={NumpadEnter:'Enter',ShiftRight:'ShiftLeft',KeyA:'ArrowLeft',KeyD:'ArrowRight',ArrowUp:'Space',KeyW:'Space',KeyS:'ArrowDown'};
 const supported=['ArrowLeft','ArrowRight','ArrowDown','Space','KeyZ','KeyQ','KeyT','KeyM','KeyH','Escape','Enter','KeyP','ShiftLeft'];
 function press(k){
  audio();
  if(k==='KeyM'){speaker();return}
  if(k==='Escape'||k==='KeyP'){
    if(mode==='won'||mode==='film'){if(mode==='film')endDemo();return}
    if(mode)action('back');else if(anim.demo)endDemo();else paused();
    return;
  }
  if(mode){
    if(k==='Enter'||k==='Space'){
      if(mode==='won')action(game.index===maps.length-1?'choose':'next');
      else if(mode==='film')endDemo();else if(mode!=='choose')action('back');
    }else if(k==='KeyH'&&mode==='hint')close();
    return;
  }
  if(anim.demo||game.win)return;
  if(k==='KeyH'){help();return}
  if(k==='KeyQ'){game.reset();return}
  if(k==='KeyT'){game.reset('clear');showHelp=0;return}
  if(k==='KeyZ'){if(!game.tapes.length){notify('还没有录下回声');return}game.reset('undo');showHelp=0;return}
  if(k==='Enter'){if(game.tapes.length>=game.m.slots){notify('回声已满 · 按 Z 撤销最近一段，按 Q 重试本轮');return}game.save();return}
  if(k==='Space')jump=true;
  if(k==='ArrowLeft'||k==='ArrowRight'||k==='Space'||k==='ArrowDown'||k==='ShiftLeft'){
    held.add(k);const b=document.querySelector('[data-key="'+k+'"]');if(b)b.classList.add('active');
  }
 }
 function release(k){
  held.delete(k);const b=document.querySelector('[data-key="'+k+'"]');if(b)b.classList.remove('active');
 }
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  let k=keymap[e.code]||e.code;
  if(!supported.includes(k))return;
  if(e.target.matches('button:focus-visible')&&mode&&(k==='Enter'||k==='Space'))return;
  e.preventDefault();if(!e.repeat)press(k);
 });
 window.addEventListener('keyup',e=>release(keymap[e.code]||e.code));
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  audio();const b=e.target.closest('[data-key]');
  if(!b||b.disabled||mode)return;
  e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key);
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{
  const b=e.target.closest?.('[data-key]');if(b)release(b.dataset.key);
 });
 window.addEventListener('blur',()=>{removeKeys();if(game&&game.running&&!mode)paused()});
 function advance(){
  if(mode)return;
  if(game.win){
    if(wonDelay>0){wonDelay-=1/FPS;if(wonDelay<=0)victory()}
  }else if(anim.demo)demoStep();
  else {
    const dir=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
    game.step(dir,jump,false,held.has('ArrowDown'));jump=false;
  }
  for(let i=0;i<game.m.doors.length;i++){
    const mask=game.m.doors[i][2],v=game.held&mask;
    const next=v===mask?1:0;
    anim.gates[i]+=clamp(next-anim.gates[i],-.12,.16);
  }
  anim.flash=Math.max(0,anim.flash-.075);
  for(const p of anim.fx){p.x+=p.vx/FPS;p.y+=p.vy/FPS;p.vy+=410/FPS;p.life-=1/FPS}
  anim.fx=anim.fx.filter(p=>p.life>0);
  if(reveal>0){reveal-=1/FPS;if(reveal<=0)notify('',0)}
 }
 let prev=performance.now(),acc=0;
 function frame(now){
  let delta=Math.min(.12,(now-prev)/1000);prev=now;
  if(held.has('ShiftLeft')&&!anim.demo)delta*=.42;
  if(!mode)clock+=delta;
  acc+=delta;
  while(acc>=1/FPS){advance();acc-=1/FPS}
  if(!mode||idle===0){hud();Ink.paint(game,clock,anim)}
  idle=mode?idle+1:0;
  requestAnimationFrame(frame);
 }
 window.addEventListener('resize',()=>{idle=0});
 setSpeaker();newLevel(Number(stored('level',0))||0);requestAnimationFrame(frame);
 return {status:()=>({level:game.index+1,position:[game.actor.x,game.actor.y],ride:game.actor.ride,
   running:game.running,tick:game.tick,tapes:game.tapes.length,key:game.key,mask:game.held,
   win:game.win,screen:mode,demo:!!anim.demo})};
})();
