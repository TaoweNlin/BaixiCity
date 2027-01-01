import {seeded} from '../../../library/kit.js'

const sin=Math.sin,cos=Math.cos,tau=Math.PI*2
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const smooth=u=>(u=clamp(u),u*u*(3-2*u))
export const ramp=(a,b,x)=>smooth((x-a)/(b-a))
const mix=(a,b,w)=>a+(b-a)*w
const wrap=a=>Math.atan2(sin(a),cos(a))
const delta=(ax,az,bx,bz)=>(ax-bx)**2+(az-bz)**2
const damping=(d,k)=>1-Math.exp(-k*d)
const samples=65,interval=.068
const point={x:0,y:0,z:0,yaw:0,bank:0}
const empty={x:129,z:129,y:0}
const draft=()=>({delay:0,duration:0,start:0,r:0,circle:0,target:0,
                   sweep:0,apex:0,turn:0,exit:0,diversion:0})

// A polar curve keeps the entire flock in the reserved area. The analytic
// tangent controls orientation at the wrists, hips and feet. The final
// easing leaves a little forward velocity for the landing step.
function trajectory(q,t,o){
 const u=clamp(t/q.duration),a=u*u*(3-2*u),v=u*(1-u)
 const h=smooth(u/.283),k=ramp(.593,1,u)
 const rise=clamp(u/.283),fall=clamp((u-.593)/.407)
 const dr=(q.circle-q.r)*6*rise*(1-rise)/.283+(q.target-q.circle)*6*fall*(1-fall)/.407
 const r=q.r+h*(q.circle-q.r)+k*(q.target-q.circle)
 const adjust=q.diversion?ramp(q.diversion,1,u):0
 const psi=q.start+q.sweep*(.147*u+.853*a)+adjust*q.turn
 const c=cos(psi),s=sin(psi)
 const shifted=r+adjust*q.exit
 const turn=q.diversion?clamp((u-q.diversion)/(1-q.diversion)):0
 const speed=turn?6*turn*(1-turn)/(1-q.diversion):0
 const tangent=shifted*(q.sweep*(.147+5.118*v)+q.turn*speed)
 const radial=dr+q.exit*speed
 o.x=shifted*s;o.z=shifted*c
 o.y=q.apex*sin(Math.PI*u)*(1+.174*cos(Math.PI*u))*(1-.477*ramp(.791,1,u))
 // The direction is measured from +Z. Translation is [r sin(a),r cos(a)].
 o.yaw=Math.atan2(s*radial+c*tangent,c*radial-s*tangent)
 o.bank=-Math.sign(q.sweep)*clamp(.019*(tangent/q.duration)**2/Math.max(1,shifted),0,.47)
}
function trial(q,accepted,player,buffer,from=0,owner=null){
 let score=4
 for(let i=from;i<samples;i++){
  trajectory(q,i*interval-q.delay,point)
  const j=i*3
  buffer[j]=point.x;buffer[j+1]=point.y;buffer[j+2]=point.z
  const active=point.y>.074
  if(!owner&&point.y<1.47){
   const near=delta(player.x,player.z,point.x,point.z)
   const scale=i>samples-13?.21:.837
   if(point.y>.21||i>samples-13)score=Math.min(score,near*scale)
  }
  for(const p of accepted){
   if(p===owner)continue
   const a=p.route,dy=point.y-a[j+1]
   if(Math.abs(dy)>.712)continue
   const d=delta(point.x,point.z,a[j],a[j+2])+dy*dy*1.23
   score=Math.min(score,d*(active||a[j+1]>.074?1:2.273))
  }
 }
 return score
}
function planRoute(bird,accepted,player,r,cw,period,sweep,rng,buffer,option){
 const q=option
 const initial=Math.hypot(bird.x,bird.z)
 q.start=Math.atan2(bird.x,bird.z);q.r=initial
 q.diversion=q.turn=q.exit=0
 const range=Math.sqrt(bird.distance)
 const wait=.087+Math.min(.441,range*.126)+rng()*.073
 const target=clamp(.653+.207*sin(bird.phase*3.87)+.063*rng(),.47,.893)
 let best=-1
 for(let j=0;j<15;j++){
  const lane=(bird.id+j)%3
  const width=j?Math.min(.381,j*.041):.036
  q.circle=r*(.72+.087*lane+.069*rng())
  q.target=r*clamp(target+(rng()-.5)*width*1.442,.421,.949)
  q.sweep=cw*(sweep+(rng()-.5)*2*width)
  q.delay=wait+(j?.148*rng():0)
  q.duration=period+.112*rng()+.051*lane
  q.apex=1.639+.451*lane+.144*rng()+.094*(r-2.31)
  const score=trial(q,accepted,player,buffer)
  if(score>best){
   best=score
   Object.assign(bird.path,q);bird.route.set(buffer)
  }
  if(score>.315)break
 }
 const chosen=bird.path
 trajectory(chosen,chosen.duration,point)
 bird.goalX=point.x;bird.goalZ=point.z
 bird.elapsed=-chosen.delay
 bird.mode='crouch';bird.timer=chosen.delay
 bird.lastDelay=chosen.delay
 bird.flights++
}
function reroute(p,birds,player,r,u,buffer){
 const q=p.path
 if(q.diversion||u<.593||u>.793||delta(player.x,player.z,p.goalX,p.goalZ)>1.224)return
 // Revising only the final landing positions lets two birds choose safe
 // spots on opposite sides and collide on the way. Re-check the complete
 // descent against other reservations, then commit the winning samples.
 let best=0,turn=0,extra=0
 const start=Math.ceil((q.delay+u*q.duration)/interval)
 q.diversion=u
 for(const shift of [.127,-.127,.332,-.332,.547,-.547,0]){
  for(const level of [.949,.703,.418]){
   const a=q.start+q.sweep+shift,x=r*level*sin(a),z=r*level*cos(a)
   const shade=delta(x,z,player.x,player.z)
   if(shade<1.114)continue
   q.turn=shift;q.exit=r*level-q.target
   const clearance=trial(q,birds,player,buffer,start,p)
   if(clearance<.147)continue
   const score=Math.min(.494,clearance,shade*.238)-Math.abs(shift)*.157-Math.abs(q.exit)*.044
   if(score>best){
    best=score;turn=shift;extra=q.exit
    p.route.set(buffer.subarray(start*3),start*3)
   }
  }
 }
 q.turn=turn;q.exit=extra
 trajectory(q,q.duration,point)
 p.goalX=point.x;p.goalZ=point.z
}

export function colony(seed,count,radius){
 let hash=Math.imul((seed|0)^0x7ef1,0x21f0aaad)
 hash=Math.imul(hash^hash>>>15,0x735a2d97)
 const rnd=seeded(hash^hash>>>16)
 const r=radius-.401,spin=rnd()*tau
 const birds=[],queue=[],assigned=[],pathBuffer=new Float64Array(samples*3),option=draft()
 let time=0,lastScare=-8,waves=0,ready=true,gx=0,gz=0,wx=129,wz=129,live=0
 function pause(b,short=false){
  b.mode='watch'
  b.timer=(short?.186:.412)+rnd()*(short?.61:2.173)
  b.aim=(rnd()-.5)*2.241;b.look=.257+.531*rnd()
 }
 function peck(b){
  b.mode='feed';b.cycle=.318+rnd()*.192
  b.timer=b.cycle*(1+(rnd()*4|0))
  b.aim=(rnd()-.5)*.741
 }
 function walk(b){
  // Choose a reachable stopping spot. Reject both crowded endpoints and
  // short segments that cut through a neighbour's stance.
  for(let j=0;j<11;j++){
   const turn=b.yaw+(rnd()-.5)*(j>4?tau:2.39)
   const d=.227+.437*rnd()
   const dx=sin(turn)*d,dz=cos(turn)*d,x=b.x+dx,z=b.z+dz
   if(x*x+z*z>r*r*.909||delta(x,z,b.homeX,b.homeZ)>.784**2||x*x+z*z<.385)continue
   if(delta(x,z,wx,wz)<.81)continue
   let free=true
   for(const p of birds){
    if(p===b)continue
    const u=clamp(((p.x-b.x)*dx+(p.z-b.z)*dz)/(d*d))
    if(delta(x,z,p.goalX,p.goalZ)<.219||delta(p.x,p.z,b.x+dx*u,b.z+dz*u)<.122){free=false;break}
   }
   if(!free)continue
   b.goalX=x;b.goalZ=z;b.speed=.161+rnd()*.206;b.mode='walk';b.timer=d/b.speed+1.85
   return
  }
  pause(b,true)
 }
 for(let i=0;i<count;i++){
  const az=spin+tau*(i+.167*(rnd()-.5))/count
  const d=r*(.397+.175*(i%3)+.085*rnd())
  const x=d*sin(az),z=d*cos(az)
  const body={x,z,y:0,id:i,yaw:az+Math.PI+1.933*(rnd()-.5),mode:'watch',timer:0,
   size:.936+.146*rnd(),morph:i%8,phase:tau*rnd(),style:rnd(),distance:0,
   homeX:x,homeZ:z,goalX:x,goalZ:z,beat:0,stroke:0,speed:.21,
   gaze:0,aim:0,look:0,cycle:.41,hunger:0,walk:0,pace:rnd(),stride:.107+.025*rnd(),
   alarm:0,crouch:0,open:0,foldLegs:0,air:0,bank:0,pitch:0,fan:0,flare:0,
   elapsed:0,route:new Float64Array(samples*3),path:draft(),lastDelay:0,flights:0}
  pause(body)
  birds.push(body)
 }
 for(const b of birds)if(b.id%4===1)peck(b);else if(b.id%5===2)walk(b)
 function scatter(player){
  queue.length=assigned.length=0
  for(const b of birds)queue.push(b)
  queue.sort((a,b)=>a.distance-b.distance)
  const nearest=queue[0]
  const cross=nearest.x*player.z-nearest.z*player.x
  const cw=Math.abs(cross)<.02?(rnd()<.5?-1:1):Math.sign(cross)
  const period=2.389+.262*(radius-2.7)+.241*rnd(),sweep=4.111+.937*rnd()
  for(const b of queue){
   planRoute(b,assigned,player,r,cw,period,sweep,rnd,pathBuffer,option)
   assigned.push(b)
  }
  gx=player.x;gz=player.z;ready=false;waves++;lastScare=time;live=count
 }
 function ground(b,dt){
  b.timer-=dt
  b.look-=dt
  let speed=0,hunger=0
  if(b.mode==='walk'){
   const dx=b.goalX-b.x,dz=b.goalZ-b.z,dist=Math.hypot(dx,dz)
   const turn=wrap(Math.atan2(dx,dz)-b.yaw)
   b.yaw+=clamp(turn,-dt*3.981,dt*3.981)
   speed=b.speed*(1-ramp(.044,1.379,Math.abs(turn)))*(.316+.684*ramp(0,.097,dist))
   const d=Math.min(dist,dt*speed)
   const x=b.x+sin(b.yaw)*d,z=b.z+cos(b.yaw)*d
   let open=true
   for(const other of birds){
    if(other===b||other.y>.16)continue
    if(delta(x,z,other.x,other.z)<.103&&delta(x,z,other.x,other.z)<delta(b.x,b.z,other.x,other.z)){open=false;break}
   }
   if(dist<.008||!open||x*x+z*z>r*r*.927)b.timer=0
   else{b.x=x;b.z=z;b.pace+=d/(b.stride*b.size)}
   b.aim=clamp(turn,-.718,.718)*.214
  }else if(b.mode==='feed'){
   const u=1-(Math.max(0,b.timer)/b.cycle)%1
   hunger=ramp(.097,.418,u)*(1-ramp(.571,.892,u))
  }else if(b.look<=0){
   b.aim=(rnd()-.5)*2.257
   b.look=.334+rnd()*1.371
  }
  if(b.timer<=0){
   b.goalX=b.x;b.goalZ=b.z
   const k=rnd()
   if(k<.318)walk(b)
   else if(k<.71)peck(b)
   else pause(b)
  }
  const curious=(1-hunger)*(1-ramp(2.761,11.51,b.distance))*(.647+.331*sin(2.771*time+b.phase))
  const bearing=wrap(Math.atan2(wx-b.x,wz-b.z)-b.yaw)
  const look=clamp(bearing-.692*Math.sign(bearing),-1.062,1.062)
  b.gaze=mix(b.gaze,mix(b.aim,look,curious),damping(dt,18.4))
  b.walk=mix(b.walk,ramp(.013,.137,speed),damping(dt,19.5))
  b.hunger=hunger
  b.alarm=mix(b.alarm,curious*.809,damping(dt,4.672))
 }
 function fly(b,dt,player){
  const q=b.path
  b.elapsed+=dt
  const t=b.elapsed,u=clamp(t/q.duration)
  b.walk*=Math.exp(-dt*22.6);b.gaze*=Math.exp(-dt*11.8)
  b.hunger*=Math.exp(-dt*28.1)
  if(t<0){
   trajectory(q,.088,point)
   const f=1+t/q.delay
   const w=wrap(point.yaw-b.yaw)
   b.yaw+=clamp(w,-12.47*dt,12.47*dt)*ramp(.061,.386,f)
   b.alarm=ramp(0,.236,f);b.crouch=ramp(.27,.833,f)
   b.open=.291*ramp(-.083,0,t)
   b.beat=1.296;b.stroke=ramp(-.069,0,t)
   b.fan=b.open*.52
   return
  }
  reroute(b,birds,player,r,u,pathBuffer)
  trajectory(q,t,point)
  const remain=q.duration-t
  b.mode=remain>.37?'flight':remain>0?'flare':'settle'
  b.x=point.x;b.z=point.z;b.y=Math.max(0,point.y)
  b.yaw+=clamp(wrap(point.yaw-b.yaw),-dt*14.7,dt*14.7)
  const lift=ramp(0,.187,t)
  const glide=ramp(.316,.48,u)*(1-ramp(.671,.807,u))
  const flare=1-ramp(.041,.503,remain)
  const easing=1-ramp(.032,.282,-remain)
  b.air=lift*easing;b.flare=flare*easing
  b.crouch=1-ramp(0,.107,t)+.657*ramp(-.036,.086,-remain)*easing
  b.alarm=1-.84*b.air
  b.open=(.291+.709*lift)*easing
  b.foldLegs=ramp(.091,.421,t)*ramp(.136,.516,remain)
  b.bank=point.bank*ramp(.153,.67,t)*ramp(.315,.747,remain)
  b.pitch=(-.591+.443*ramp(.11,.79,t)+.315*ramp(.32,.791,u)-.612*flare)*ramp(0,.091,t)*easing
  b.fan=(.363+flare*.542+.141*(1-glide))*b.open
  b.beat+=tau*mix(6.081+.713*b.style,4.69,glide)*dt
  b.stroke=(1-.96*glide)*(.223+.777*ramp(.04,.26,remain))*easing
  if(remain<-.285){
   b.homeX=b.goalX=b.x;b.homeZ=b.goalZ=b.z
   b.air=b.open=b.flare=b.crouch=b.fan=b.stroke=b.pitch=b.bank=b.y=0
   pause(b,true)
  }
 }
 function step(dt,visitor){
  time+=dt
  const player=visitor&&Number.isFinite(visitor.x+visitor.z)&&Math.abs(visitor.y??0)<2.026?visitor:empty
  let min=1e6
  wx=player.x;wz=player.z
  live=0
  for(const b of birds){
   b.distance=delta(player.x,player.z,b.x,b.z)
   min=Math.min(min,b.distance)
   if(b.mode==='crouch'||b.mode==='flight'||b.mode==='flare'||b.mode==='settle')live++
  }
  if(live){gx=wx;gz=wz}
  else if(time-lastScare>1.27){
   if(!ready&&min>2.476**2)ready=true
   const encroached=time-lastScare>5.193&&min<.731**2&&delta(wx,wz,gx,gz)>.541**2
   if((ready&&(min<1.661**2||wx*wx+wz*wz<.693**2))||encroached)scatter(player)
  }
  for(const b of birds){
   if(b.mode==='watch'||b.mode==='walk'||b.mode==='feed')ground(b,dt)
   else fly(b,dt,player)
  }
 }
 return {birds,step,get time(){return time},get waves(){return waves},get flying(){return live}}
}
