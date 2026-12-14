// Fixed 60 Hz. A tape stores immutable positions; a later trip can use a
// shoulder or remove a bridge without changing an earlier trip's history.
const Sim = (()=>{
  const {maps,W,H,MAX,FPS}=typeof module!=='undefined'? require('./levels.js'):window.Ydata;
  const radius=13, height=38,dt=1/FPS, speed=252;
  const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
  const clone=p=>({x:p.x,y:p.y,face:p.face,vx:p.vx,vy:p.vy,ground:p.ground,ride:p.ride});
  function hasFoot(p,pad){
    return Math.abs(p.y-pad[1])<1.6 && Math.abs(p.x-pad[0])<pad[2]/2+radius-2 && p.ground;
  }
  class Chamber{
    constructor(n=0,notify=()=>{}){
      this.index=n;this.m=maps[n];this.notify=notify;
      this.tapes=[];this.fails=0;this.win=false;this.newTrip();
    }
    newTrip(){
      this.tick=0;this.running=false;this.key=false;this.passThrough=-1;this.ignoreUntil=0;
      this.actor={x:this.m.start[0],y:this.m.start[1],face:1,vx:0,vy:0,ground:true,ride:-1};
      this.track=[clone(this.actor)];this.queue=0;this.grace=6;
      this.echoes=this.tapes.map(t=>t[0]);this.held=this.signal();
    }
    signal(){
      let mask=0;
      this.m.pads.forEach((pad,i)=>{
        if(hasFoot(this.actor,pad)||this.echoes.some(p=>hasFoot(p,pad)))mask|=1<<i;
      });
      return mask;
    }
    reset(reason='reset'){
      if(this.win)return;
      if(reason==='clear'){this.tapes=[];this.fails=0}
      if(reason==='undo'){
        if(this.tapes.length===0)reason='reset';else this.tapes.pop();
      }
      if(reason==='fall'||reason==='timeout')this.fails++;
      const from=clone(this.actor);
      this.newTrip();this.notify(reason,from);
    }
    save(auto=false){
      if(this.win)return;
      if(this.tapes.length>=this.m.slots){this.reset(auto?'timeout':'reset');return}
      if(this.tick<2){this.notify('empty');return}
      let end=clone(this.actor);
      this.tapes.push(this.track);
      this.newTrip();this.notify(auto?'auto':'save',end);
    }
    step(dir=0,jump=false,begin=false,drop=false){
      if(this.win)return;
      if(!this.running&&!(dir||jump||begin||drop))return;
      this.running=true;
      const p=this.actor,m=this.m;
      const old=this.echoes;
      this.tick++;
      this.echoes=this.tapes.map(t=>t[Math.min(t.length-1,this.tick)]);
      const before=this.held;
      this.held=this.signal();
      const walls=m.blocks.slice();
      if(!this.key)for(const [x,y,w] of m.glass)walls.push([x,y,w,19]);
      for(const [x,y,mask] of m.doors){
        // A closing gate waits until the current traveler has cleared it.
        if((this.held&mask)!==mask && !(Math.abs(p.x-x)<radius+11.999&&p.y-height<y))walls.push([x-12,-120,24,y+120]);
      }
      if(jump)this.queue=7;
      if(drop&&p.ride>=0){this.passThrough=p.ride;this.ignoreUntil=this.tick+14;p.ride=-1;p.ground=false;this.grace=0;this.queue=0}
      if(p.ground)this.grace=6;
      let jumping=this.grace>0&&this.queue>0;
      if(jumping){
        p.vy=-644;p.ground=false;p.ride=-1;
        this.queue=0;this.grace=0;this.notify('jump',p);
      }
      if(this.queue>0)this.queue--;
      if(this.grace>0)this.grace--;
      if(dir)p.face=dir;
      p.vx=dir*speed;
      const grounded=p.ground, startY=p.y, ride=p.ride;
      let dx=p.vx*dt;
      if(ride>=0){
        let drift=this.echoes[ride].x-old[ride].x;
        if(!dir||Math.sign(dir)===Math.sign(drift))dx=drift;
        // On release, settle near the center of a moving shoulder.
        if((!dir||Math.sign(dir)===Math.sign(drift))&&Math.abs(drift)>0)dx+=clamp(old[ride].x-p.x,-2.3,2.3);
      }
      for(const [x,y,w,h] of walls){
        if(p.y<=y+.001||p.y-height>=y+h-.001)continue;
        if(dx>0&&p.x+radius<=x+.001)dx=Math.min(dx,x-p.x-radius);
        if(dx<0&&p.x-radius>=x+w-.001)dx=Math.max(dx,x+w-p.x+radius);
      }
      p.x=clamp(p.x+dx,radius,W-radius);
      p.vy=Math.min(880,p.vy+1840*dt);
      let dy=p.vy*dt;
      if(ride>=0&&Math.abs(p.x-this.echoes[ride].x)<56){
        dy=this.echoes[ride].y-height-p.y;
      }
      p.ground=false;p.ride=-1;
      let fromFloor=false,hitHead=false;
      for(const [x,y,w,h] of walls){
        if(p.x+radius<=x+.001||p.x-radius>=x+w-.001)continue;
        if(dy>=0&&p.y<=y+.001&&p.y+dy>=y-.001){
          dy=y-p.y;fromFloor=true;
        }else if(dy<0&&p.y-height>=y+h-.001&&p.y-height+dy<y+h){
          dy=y+h+height-p.y;hitHead=true;
        }
      }
      if(!drop&&!jumping&&!hitHead){
        for(let i=0;i<this.echoes.length;i++){
          const head=this.echoes[i],top=head.y-height;
          if(i===this.passThrough&&this.tick<this.ignoreUntil)continue;
          const ferry=this.key&&m.glass.length&&head.ground&&Math.abs(head.x-old[i].x)>1;
          if(Math.abs(p.x-head.x)>(ferry?54:31))continue;
          const onIt=ride===i;
          // A modest edge catch forgives the last few pixels of a long jump.
          const slack=(!grounded&&p.vy>=0)?14:2;
          if(!onIt&&(p.vy<0||startY>old[i].y-height+slack))continue;
          if(startY+dy>=top-.05&&(!fromFloor||top<startY+dy-.05)){
            dy=top-startY;p.ride=i;fromFloor=false;
          }
        }
      }
      p.y+=dy;
      if(fromFloor||p.ride>=0){p.vy=0;p.ground=true}
      if(hitHead)p.vy=0;
      if(p.y<height){p.y=height;p.vy=Math.max(0,p.vy);p.ride=-1}
      if(!grounded&&p.ground)this.notify(p.ride>=0?'ride':'land',p);
      if(p.y>H+36){this.reset('fall');return}
      if(m.key&&!this.key&&Math.abs(p.x-m.key[0])<29&&Math.abs(p.y-20-m.key[1])<36){
        this.key=true;this.notify('key',p);
      }
      this.held=this.signal();
      if(this.held!==before)this.notify('switch',p);
      this.track.push(clone(p));
      if(Math.abs(p.x-m.end[0])<31&&Math.abs(p.y-m.end[1])<=55&&(!m.key||this.key)){
        this.win=true;this.running=false;this.notify('win',p);return;
      }
      if(this.tick>=MAX)this.save(true);
    }
  }
  return {Chamber,speed,height,radius,hasFoot,clamp};
})();
if(typeof module!=='undefined')module.exports=Sim;
