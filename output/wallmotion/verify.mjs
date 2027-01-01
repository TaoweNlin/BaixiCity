import {V,a,s,hero,props,step,log,equip,dispose} from './harness.mjs'
import {measure,modes,base} from './mesh.mjs'
import {shell} from './hull.mjs'
const {min,max,abs,round,sin,cos,PI}=Math
const mm=v=>Math.round(v*1000)
const vec=p=>p.toArray().map(mm).join('/')
const argv=process.argv.slice(2)
const ids=argv.filter(x=>/^\d\d$/.test(x)), rates=argv.filter(x=>x.startsWith('@')).map(x=>+x.slice(1))
// Calibrate independently of both the legacy gait plan and the motor.
// The original gait planner used a shortened shank. The fitted skeleton
// uses the actual distance between its knee and ankle landmarks.
const bindShins=['Right','Left'].map(side=>{
 const {bones,boneInverses}=hero.rig.skeleton
 const at=id=>V().setFromMatrixPosition(boneInverses[bones.findIndex(b=>b.name===side+id)].clone().invert())
 const length=at('LowerLeg').distanceTo(at('Foot'))
 if(!Number.isFinite(length)||length<=0)throw Error('Invalid bind length')
 return length
})
const stride=+argv.find(x=>/^s\d+/.test(x))?.slice(1)||0
const phases=argv.find(x=>x.startsWith('only='))?.slice(5).split(',')
const summary={},sums={},sample=[]
let errors=0
for(const id of ids.length?ids:['02','08','09','36','41']){
  await equip(id)
  const contact=stride?shell(s.prop):null
  for(const hz of rates.length?rates:[30,60,120]){
    const dt=1/hz
    let phase='',frame=0,prior=null
    const peak={},at={}
    const set=(key,value,extra='')=>{
      if(!Number.isFinite(value))throw Error([phase,frame,key,value,extra].join(' '))
      if(value>(peak[key]??.00000001)){peak[key]=value;at[key]=phase+'/'+frame+extra}
    }
    const reset=(mode={})=>{
      const cover=mode?{...base,dist:mode.low===false?.462:.515,edge:mode.low===false?.032:1.2,...mode}:null
      step({cover,down:0,hurt:0,hurtSide:0,speed:0,side:0,forward:0,sprint:0,pitch:0,yaw:0,draw:1,aim:cover?.peek||0,fire:cover?.blind||cover?.peek||0,reload:-1,kick:0},Math.ceil(.325*hz),dt)
      prior=null
    }
    const span=(name,duration,callback,filter=true)=>{
      if(filter&&phases&&!phases.some(k=>name.startsWith(k)))return
      phase=name;const n=Math.ceil(duration*hz)
      for(frame=0;frame<=n;frame++){
        callback(frame/n,frame*dt)
        const p=step({},1,dt)
        const alive=s.down===0
        const pose={knee:p.right.knee,kneeL:p.left.knee,ankle:p.right.ankle,ankleL:p.left.ankle,elbow:p.a.elbow,elbowL:p.o.elbow,head:p.head,barrel:s.prop.muzzle.clone().applyQuaternion(s.prop.root.quaternion).add(s.prop.root.position)}
        if(prior&&frame>0){
          for(const [k,v] of Object.entries(pose)){
            const va=v.distanceTo(prior[k])*hz
            set(k.replace(/L$/,''),va)
          }
        }
        prior=pose
        for(const [i,arm] of [p.a,p.o].entries()){
           const hand=p.contacts[i],leg=i?p.left:p.right
           set('upper',abs(arm.sh.distanceTo(hand.elbow)-hero.grip.upper))
           set('lower',abs(hand.wrist.distanceTo(hand.elbow)-hero.grip.lower))
           set('thigh',abs(leg.hip.distanceTo(leg.knee)-hero.profile.thigh))
           set('shin',abs(leg.ankle.distanceTo(leg.knee)-bindShins[i]))
           if(alive&&s.draw>.992&&s.reload<0){
            if(!i){
              if(s.cover?.weight>.999)set('trigger',hand.centre.distanceTo(s.prop.root.position))
            }else if(s.cover?.blind<.01)set('support',hand.gap)
           }
        }
        set('twist',p.bodyQ.angleTo(p.hipsQ))
        if(!alive)set('rest',Math.max(0,.08-min(p.right.ankle.y,p.left.ankle.y)))
        const q=s.cover
        if(q&&max(q.peek,q.blind)>.958&&!s.coverBreach){
          const ln=s.coverLine
          if(!ln)throw Error('missing line '+phase)
          const aim=V(0,0,1).applyQuaternion(s.prop.root.quaternion)
          const want=V(sin(s.yaw)*cos(s.pitch),sin(s.pitch),cos(s.yaw)*cos(s.pitch))
          set('aimError',aim.angleTo(want))
          set('blocked',q.low?q.height-ln.muzzle.y:q.edge+q.side*ln.muzzle.x)
        }
        if(stride&&(hz===60||rates.length===1)){
          const d=measure({stride,contact,edge:q?.edge})
          for(const [k,v] of Object.entries(d.floor))set('floor',-v,'/'+k)
          if(q&&q.weight>.86)for(const [k,v] of Object.entries(d.front))set('wall',v,'/'+k)
          for(const [k,v] of Object.entries(d.bump))if(!/Radius|Hand|Digit|Forearm/.test(k))set('gunBody',v/1000,'/'+k)
          if(q?.low&&q.weight>.999&&q.peek===0&&q.slide===0&&alive){
            for(const [k,v] of Object.entries(d.top))if(/Hair|Head|Fringe/.test(k))set('top',v-q.height,'/'+k)
          }
        }
      }
    }
    modes.C={side:-1}
    for(const k of ['L','R','M','C']){
      const low=k==='L'||k==='C',side=k==='M'||k==='C'?-1:1
      reset({...modes[k],weight:0,edge:.381,dist:.94})
      span(k+'enter',.325,t=>{
        const q=s.cover;q.weight=t;q.dist=(low?.515:.462)+.43*(1-t)
        s.speed=s.forward=1.21*(1-t)
      })
      reset({...modes[k],edge:.381})
      span(k+'move',1.04,(t,h)=>{
        const q=s.cover;q.slide=(low?1.385:1.87)*sin(2*PI*t)
        s.side=-q.slide;s.speed=abs(q.slide)
        if(t>.45&&!q.low)q.side=-side
      })
      reset({...modes[k],edge:.381})
      span(k+'reload',.71,t=>{s.reload=t})
      reset({...modes[k],edge:.381})
      span(k+'leave',.218,t=>{s.cover.weight=1-t; s.cover.dist=(low?.515:.462)+.25*t})
      reset({...modes[k],edge:.381})
      span(k+'swap',.76,t=>{s.draw=abs(t*2-1)})
      for(const role of ['peek','blind']){
       const label=k+role[0]
       reset({...modes[k],edge:.032})
       span(label+'up',low?.247:.211,t=>{s.cover[role]=t;s.aim=s.cover.peek;s.fire=s.cover.blind})
       reset({...modes[k],[role]:1,edge:.032})
       span(label+'shot',.66,(t,h)=>{
         s.kick=max(0,sin(h*63));s.hurt=max(0,sin(PI*2*t));s.hurtSide=side
       })
       span(label+'yaw',.65,t=>{
         s.yaw=.96*sin(2*PI*t);s.pitch=.28*sin(4*PI*t);s.hurt=s.kick=0
       })
       span(label+'pitch',.65,t=>{s.pitch=.63*sin(2*PI*t);s.yaw=.25*sin(4*PI*t)})
       reset({...modes[k],[role]:1,edge:.032})
       span(label+'down',.208,t=>{s.cover[role]=1-t;s.cover.edge=low?.032:.032+.349*t;s.aim=s.cover.peek;s.fire=s.cover.blind})
       reset({...modes[k],[role]:1,edge:.032})
       span(label+'shift',.21,t=>{
         const q=s.cover;q[role]=1-t;q[role==='blind'?'peek':'blind']=t
         s.aim=q.peek;s.fire=q.blind
       })
      }
    }
    for(const k of ['D','L','P','A','Y']){
      reset(modes[k])
      span('die'+k,.88,t=>{s.down=t;s.hurt=1-t;s.hurtSide=k==='D'||k==='A'?1:-1;s.cover=null})
    }
    summary[id+'-'+hz]={peak,at}
    const row=Object.entries(peak).map(([k,v])=>k+'='+Number(v.toFixed(4))+'@'+at[k]).join(' ')
    console.log(id,hz,row)
    for(const [k,v] of Object.entries(peak))if(v>(sums[k]?.v||0))sums[k]={id,hz,v,at:at[k]}
    for(const k of ['upper','lower','thigh','shin','trigger','aimError','blocked'])if(peak[k]>.00001){errors++;console.log('FAILED',id,hz,k,peak[k],at[k])}
  }
}
console.log('PEAKS',JSON.stringify(sums))
dispose()
process.exitCode=errors?1:0