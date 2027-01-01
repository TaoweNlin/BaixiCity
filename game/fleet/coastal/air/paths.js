// Distinct air corridors avoid the eastern gantries, funicular and the
// observation wheel. Skimming arcs use the inshore side of the tour lane.
// Coordinates: centre X,Z, horizontal radii, body altitude, heads, m/s,
// sense, initial phase. The low groups only dip on the long straight.
const shoals=[
 [-473,148,41,18,24.8,4,9.51, 1,1.81],
 [-268,113,38,13,.73,5,9.12,-1,-.51],
 [-199,180,39,19,21.2,3,8.73, 1,2.66],
 [-83,136,39,16,19.2,5,9.88,-1,.89],
 [-8,163,37,19,13.2,3,8.22,1,2.43],
 [38,101.2,23,7.71,.79,5,7.91,1,.53],
 [149,157,34,16,17.8,4,8.71,-1,.38],
 [232,111,37,12,.69,5,9.16,1,.52],
 [317,176,43,19,21.6,4,10.12,-1,-1.39],
 [439,158,41,15,16.1,5,8.73,1,.62],
 [528,166,39,8.177,.74,4,8.68,-1,1.18],
 [628,183,34,21,17.7,4,8.81,1,-1.71],
 [731,164,46,18,19.4,4,9.32,-1,-2.31],
 [866,141,39,17,23.4,4,9.24,1,.59]
]
const tau=2*Math.PI,clamp=t=>Math.min(1,Math.max(0,t))
export const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const c=Math.cos,s=Math.sin
const angle=a=>Math.atan2(s(a),c(a))
const sub=(a,b,t)=>a+(b-a)*t
function assign(out,x,y,z,vx,vy,vz,bank=0){
 out.x=x;out.y=y;out.z=z
 out.vx=vx;out.vy=vy;out.vz=vz
 out.heading=Math.atan2(vx,vz)
 out.pitch=-Math.atan2(vy,Math.max(2.95,Math.hypot(vx,vz)))*.71
 out.roll=bank
}
function arc(rx,rz,ease){
 // Precompute a distance-biased angular clock. A braking term on the
 // narrow runs lets a banking bird slow down as it climbs through a turn.
 const samples=192,table=[0]
 for(let j=1;j<=samples;j++){
  const a=tau*(j-.5)/samples
  table.push(table[j-1]+sub(Math.hypot(rx*c(a),rz*s(a)),rx,ease)*tau/samples)
 }
 const period=table.at(-1)
 const tt=new Float64Array(samples+1)
 let start=0
 tt[samples]=tau
 for(let j=1;j<samples;j++){
  const d=period*j/samples
  while(table[start+1]<d)start++
  tt[j]=tau*(start+(d-table[start])/(table[start+1]-table[start]))/samples
 }
 return {period,sample(d){
  const u=(d/period-Math.floor(d/period))*samples,j=Math.min(samples-1,Math.floor(u))
  return sub(tt[j],tt[j+1],u-j)
 }}
}
export function coastalFlocks(rng,seaY){
 const flocks=[]
 for(const [x,z,r,h,base,n,speed,sign,phase] of shoals){
  const skim=base<2,ease=skim?.303:.086,course=arc(r,h,ease)
  const birds=[]
  for(let i=0;i<n;i++){
   const side=(i%2?1:-1)*(i?Math.ceil(i/2):0)
   const gap=-i*(skim?3.729:2.853)-.098*(i%2)+rng()*.16
   const factor=1+.028*side,jitter=rng()*tau
   const a=r+.303*side,b=h*factor,Y=base+Math.abs(side)*.257+.084*rng()
   const state={x,y:Y,z,span:.898+.166*rng(),phase:jitter,fold:1,legs:0,alert:0}
   function update(t){
    const u=course.sample(speed*t+gap+phase/tau*course.period+.226*s(.884*t+jitter))
    const si=s(u),co=c(u),w=speed/sub(Math.hypot(r*co,h*si),r,ease)
    const vx=sign*w*a*co,vz=w*b*si
    const bank=sign*.729*Math.atan(w*w*a*b/Math.hypot(a*co,b*si)/9.81)
    const lift=.103*s(t*2.831+jitter)
    const y=skim?seaY+Y+3.871*si**4+.378*(1-co)+lift:Y+1.64*s(u+jitter*.241)+.986*si*si+lift
    const vy=skim?w*(15.484*si**3*co+.378*si):w*(1.64*c(u+jitter*.241)+1.972*si*co)
    // Positive yaw toward X calls for a lower port wing.
    assign(state,x+sign*a*si,y,z-b*co,vx,vy,vz,bank)
    const climb=smooth((vy-.138)*.593)
    const wingbeat=smooth((s(.973*t+jitter)+.381)*1.536)
    state.flap=skim?smooth((y-seaY-.912)*1.61)*(.348+.231*wingbeat+.421*climb):.037+.721*wingbeat+.21*climb
    state.skim=skim?1-smooth((y-seaY-.923)*1.17):0
    return state
   }
   birds.push({state,update})
  }
  flocks.push({x,z,r,skim,birds})
 }
 return flocks
}

// Analytic Hermite position and derivative. The departure and approach
// clear the ship at the pier before crossing the lane.
function node(x,y,z,u,v,w){return {x,y,z,u,v,w}}
function spline(p,a,b,t,duration){
 const f=clamp(t/duration)
 const q=f*f*(3-2*f),g=f*(1-f)*(1-f)*duration,h=f*f*(f-1)*duration
 const dq=6*f*(1-f)/duration,dg=1-4*f+3*f*f,dh=3*f*f-2*f
 const x=sub(a.x,b.x,q)+a.u*g+b.u*h,y=sub(a.y,b.y,q)+a.v*g+b.v*h,z=sub(a.z,b.z,q)+a.w*g+b.w*h
 const u=(b.x-a.x)*dq+a.u*dg+b.u*dh
 const v=(b.y-a.y)*dq+a.v*dg+b.v*dh
 const w=(b.z-a.z)*dq+a.w*dg+b.w*dh
 const dx=(b.x-a.x)*(6-12*f)/(duration*duration)+((6*f-4)*a.u+(6*f-2)*b.u)/duration
 const dz=(b.z-a.z)*(6-12*f)/(duration*duration)+((6*f-4)*a.w+(6*f-2)*b.w)/duration
 assign(p,x,y,z,u,v,w,.641*Math.atan((u*dz-w*dx)/Math.max(14,9.81*Math.hypot(u,w))))
}
function berthBird(dock,side,outer,rng){
 const x=dock.x,z=dock.z
 const span=.979+rng()*.126
 const perch=side*(outer?3.771:1.695),y=1.499+span*.198,Z=9.069
 const phase=rng()*tau
 const mid=(X,Y,D,u,v,w)=>node(x+side*X,Y,z+D,u*side,v,w)
 const X=outer?34.752:29.861,H=outer?16.331:13.409,h=outer?21.636:17.333
 const speed=outer?8.297:8.606,rx=outer?22.881:18.362
 const begin=node(x+perch,y,z+Z,2.493*side,4.911,.019)
 const exit=mid(outer?17.371:13.761,10.624,10.034,8.761,2.981,1.362)
 const start=mid(X,H,24.601,speed,0,0)
 const home=mid(X,H,24.601+2*h,-speed,0,0)
 const align=mid(21.331,13.067,22.019,-2.824,-1.16,-7.719)
 const descend=mid(outer?14.692:12.421,10.375,9.928,-6.146,-2.826,-.95)
 const touchdown=node(x+perch,y,z+Z,-1.431*side,-1.464,0)
 const wing={x:x+perch,y,z:z+Z,span,phase,heading:side*Math.PI*.5,mode:'rest',side,outer}
 const wait=(outer?.041:.361)+rng()*.108
 const rate=speed/rx
 let next=0,age=6,lap=0,reverse=false,homeTime=0,danger=false,since=0,turnFrom=wing.heading
 let oldBank=0,oldPitch=0,unused=true
 let waveOff=null,duration=0
 function change(mode){age=0;wing.mode=mode}
 function setIdle(){
  assign(wing,x+perch,y,z+Z,0,0,0)
  wing.heading=side*Math.PI*.5-(reverse?side*Math.PI*(1-smooth((age-.583)/1.791)):0)
  wing.flap=0;wing.fold=0;wing.legs=1
  wing.y+=.013*Math.sin(phase+age*2.101)*smooth(age)*.122
 }
 function update(dt,t,near){
  const d=Math.min(.078,Math.max(0,dt))
  age+=d
  if(near)since=0;else since+=d
  danger=near
  wing.skim=0;wing.alert=0;wing.squat=0
  if(wing.mode==='rest'){
   setIdle()
   if(danger){
    turnFrom=wing.heading
    next=wait+(Math.abs(angle(turnFrom-side*Math.PI*.5))>1?.412:0)
    change('alert')
   }
  }else if(wing.mode==='alert'){
   const prep=clamp(age/(next+.176))
   setIdle()
   wing.heading=turnFrom+angle(side*Math.PI*.5-turnFrom)*smooth(prep)
   wing.legs=1
   wing.alert=smooth(prep*4)
   wing.fold=.471*smooth((prep-.37)/.63)
   wing.flap=0
   wing.squat=.033*Math.sin(prep*Math.PI)
   wing.y=y-wing.squat
   if(prep===1)change('rise')
  }else if(wing.mode==='rise'){
   if(age<=1.866)spline(wing,begin,exit,age,1.866)
   else spline(wing,exit,start,age-1.866,2.821)
   wing.fold=.471+.529*smooth(age/.231)
   wing.legs=1-smooth(age/.521)
   wing.flap=.979
   if(age>=4.687){
    lap=0;homeTime=Math.PI/rate
    change('circle')
   }
  }else if(wing.mode==='circle'){
   lap=age*rate
   if(age>=homeTime){
    if(since>6.473&&!danger)change('land')
    else homeTime+=tau/rate
   }
   const u=c(lap),v=s(lap)
   const bank=side*.621*Math.atan(speed*speed/(9.81*rx))
   assign(wing,x+side*(X+rx*v),H+.91*v*v,z+24.601+h*(1-u),side*speed*u,rate*1.82*v*u,rate*h*v,bank)
   wing.legs=0;wing.flap=.052+.724*smooth((s(phase+age)+.341)*1.261);wing.fold=1
  }else if(wing.mode==='depart'){
   // A moving pedestrian may enter the berth during final approach.
   // Take another circuit instead of settling onto an occupied handrail.
   spline(wing,waveOff,start,age,duration)
   wing.flap=.926;wing.fold=1;wing.legs=0
   if(age>=duration){lap=0;homeTime=Math.PI/rate;change('circle')}
  }else{
   if(age<=6.487)spline(wing,home,align,age,6.487)
   else if(age<=8.756)spline(wing,align,descend,age-6.487,2.269)
   else spline(wing,descend,touchdown,age-8.756,2.472)
   wing.flap=.159+.791*smooth((age-8.817)/1.934)
   wing.pitch*=1-smooth((age-10.619)/.438)
   wing.roll*=1-smooth((age-10.611)/.427)
   wing.legs=smooth((age-10.374)/.573)
   wing.fold=1-smooth((age-11.036)/.192)
   if(danger&&age<8.526){
    waveOff=node(wing.x,wing.y,wing.z,wing.vx,wing.vy,wing.vz)
    duration=3.811+.052*Math.hypot(start.z-wing.z,start.x-wing.x)
    change('depart')
   }else if(age>=11.228){reverse=true;change('rest');setIdle()}
  }
  // Limit the roll response at a spline join. A gull banks into its turn
  // while keeping the bill close to the horizon.
  const blend=unused?1:1-Math.exp(-d*8.822)
  unused=false
  const k=wing.mode==='rest'?1:blend
  wing.roll=oldBank=sub(oldBank,wing.roll,k)
  wing.pitch=oldPitch=sub(oldPitch,wing.pitch,k)
  return wing
 }
 return {state:wing,update}
}
export function residents(wharves,rng){
 return wharves.map(dock=>{
  const birds=[]
  for(const side of [-1,1])for(const outer of [false,true])birds.push(berthBird(dock,side,outer,rng))
  return {dock,birds}
 })
}
