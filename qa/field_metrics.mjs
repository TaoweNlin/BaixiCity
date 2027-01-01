import {makeWalk,plain,replay,V,turn,Y}from'./field_harness.mjs'
import {makeSkeleton,measureHuman,envelopes}from'@arcforge2/physics'
import {readHuman}from'@arcforge2/animation'
import {mkdirSync,writeFileSync}from'node:fs'
import {Quaternion} from 'three'
const [tag='walk',hz0=60,uniform='relay']=process.argv.slice(2),hz=+hz0
const {abs,sqrt,hypot,PI,min,max}=Math
const degrees=180/PI,mm=x=>Math.round(1000*x)
const v=x=>x.toArray().map(mm)
const live=makeWalk({outfit:uniform}),{hero,a}=live
const d=measureHuman(hero.rig.skeleton,hero.profile,{headDrop:.0165,kneeRadius:.0494}),k=makeSkeleton(d),B=k.byName
const scale=(p,off=V())=>p.clone().sub(off).multiplyScalar(1000)
const q=k.zeros(),lo=k.zeros(),hi=k.zeros(),samples=[],worst={},measures={}
const last=[null,null]
let prev=null,index=0
const round=t=>Math.round(t*100)/100
function sample(action,i,n,p,input){
 const label=action+':'+i
 const st=measures[action]??={count:0,mins:{},peaks:{},steps:[0,0],slip:[],loaded:0,flight:0,air:0,violations:0}
 const record=(key,value)=>{
    st.peaks[key]=max(st.peaks[key]??-Infinity,value);st.mins[key]=min(st.mins[key]??Infinity,value)
    if(!worst[key]||value>worst[key].value)worst[key]={value:round(value),label}
 }
 const root=V(a.x,a.y,a.z),basis=turn(a.yaw)
 const world=x=>x.clone().applyQuaternion(basis).add(root)
 const clip=hero.pose
 const snap={label,action,i,g:a.grounded,v:round(a.speed),turn:round(a.turn),x:v(root),yaw:round(a.yaw),
  base:v(p.base),head:v(p.head),feet:[],arms:[],angle:[],direct:clip.articulated??false,phi:round(hero.driver.runningCycle??0)}
 readHuman(k,p,q);k.fk(q);envelopes(k,q,lo,hi)
 let violation=0
 for(const dof of k.dofs){
    const at=dof.i,err=max(0,lo[at]-q[at],q[at]-hi[at])*degrees
    if(err>.08)record('over:'+dof.name,err)
    violation=max(violation,err)
 }
 record('joint',violation);st.violations+=Number(violation>1)
 record('chestOffset',mm(B.chest.pos.distanceTo(p.chest)))
 const cache={head:world(p.head),hip:world(p.base),body:basis.clone().multiply(p.bodyQ),frames:{},feet:{},hands:{},base:p.base.clone()}
 if(prev){
    record('ribRate',prev.body.angleTo(cache.body)*hz)
    record('pelvisRate',prev.hip.distanceTo(cache.hip)*hz)
    record('headRate',prev.head.distanceTo(cache.head)*hz)
 }
 for(const [id,frame]of Object.entries(p.frames)){
    if(!frame?.isQuaternion)continue
    const q=cache.frames[id]=basis.clone().multiply(frame)
    if(prev?.frames[id])record('rate:'+id,prev.frames[id].angleTo(q)*hz)
 }
 let planted=0
 for(const [j,side]of ['R','L'].entries()){
    const leg=j?p.left:p.right
    const H=world(leg.hip),N=world(leg.knee),A=world(leg.ankle)
    const F=basis.clone().multiply(leg.q)
    const sensor={a:A,r:F,heel:Infinity,toe:Infinity}
    let ground=Infinity,point=V(),contactZ=0
    for(const l of d.sole){
      for(const x of [-1,1]){
         const test=l.clone().setX(x*d.soleWidth*.793)
         const y=test.clone().applyQuaternion(F).add(A).y
         if(l.z<.045)sensor.heel=Math.min(sensor.heel,y)
         else sensor.toe=Math.min(sensor.toe,y)
         if(y<ground){ground=y;point=test;contactZ=l.z}
      }
    }
    const loaded=a.grounded&&ground<.0038
    let slip=0
    const old=last[j]
    if(loaded){
       if(!old?.loaded)st.steps[j]++
       planted++
       if(old?.loaded){
          const from=point.clone().applyQuaternion(old.r).add(old.a)
          const to=point.clone().applyQuaternion(F).add(A)
          slip=1000*hypot(to.x-from.x,to.z-from.z)
          st.slip.push(slip);record('slip',slip)
       }
    }
    if(old)record('footRate',A.distanceTo(old.a)*hz)
    sensor.loaded=loaded;last[j]=sensor
    record('depth',-1000*ground)
    if(a.grounded)record('height',1000*ground)
    const bend=H.clone().sub(N).angleTo(N.clone().sub(A))*degrees
    const lateral=leg.ankle.clone().sub(leg.knee).applyQuaternion(p.frames['thigh'+side].clone().invert())
    const angle=abs(Math.atan2(lateral.x,-lateral.z))*degrees
    if(bend>44)record('offAxis',angle)
    record('bone',max(abs(H.distanceTo(N)-d.thigh),abs(N.distanceTo(A)-d.shin))*1000)
    record('knee',bend)
    snap.feet.push([mm(ground),mm(contactZ),round(bend),round(slip),...v(leg.ankle),round(angle)])
    const hand=p.contacts[j],upper=j?p.o:p.a
    const center=world(hand.centre)
    cache.hands[side]=center
    const e=hand.elbow||upper.elbow
    const fold=upper.sh.clone().sub(e).angleTo(e.clone().sub(hand.wrist))*degrees
    record('elbow',fold)
    if(prev)record('handRate',prev.hands[side].distanceTo(center)*hz)
    snap.arms.push([...v(hand.centre),round(fold)])
    snap.angle.push([B['thigh'+side],B['foot'+side],B['arm'+side],B['fore'+side],B['hand'+side]].map(b=>b.axes.map(t=>Math.round(q[t.i]*degrees))))
 }
 const closest=min(...snap.feet.map(f=>f[0]))
 if(a.grounded){
    if(planted===0){st.air++;st.flight=max(st.air,st.flight);record('hover',closest)}
    else{st.loaded++;st.air=0}
 }else st.air=0
 record('hipY',p.base.y*1000)
 snap.joint=round(violation);snap.held=planted
 st.count++
 prev=cache;samples.push(snap);index++
}
try{replay(live,hz,plain,sample)}finally{live.dispose()}
for(const [action,st]of Object.entries(measures)){
 const slip=st.slip.sort((a,b)=>a-b)
 st.ssum=round(slip.reduce((a,b)=>a+b,0));st.s95=round(slip[Math.floor(slip.length*.95)]??0)
 delete st.slip
 const p=st.peaks
 console.log(action,st.steps.join('/'),st.violations,st.flight,...['depth','hover','slip','joint','offAxis','handRate','footRate','knee','elbow'].map(k=>round(p[k]??0)),st.s95,st.ssum)
}
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+tag+'.json',JSON.stringify({measures,worst,samples}))
console.log(index,tag,'frames')
