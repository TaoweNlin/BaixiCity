// Independent pose audit. All lengths use the shipping bind transforms.
// The surface probe applies active shape deltas BEFORE blending bones.
import {writeFileSync,mkdirSync} from 'node:fs'
import {Quaternion} from 'three'
import {V,step,s,equip,hero,dispose} from '../output/wallmotion/harness.mjs'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {shell as weaponHull} from '../output/wallmotion/hull.mjs'
const args=process.argv.slice(2),tag=args.shift()||'body-audit',weapon=args.find(s=>/^\d\d$/.test(s))||'02'
const hz=Number(args.find(s=>s.startsWith('@'))?.slice(1)||60),dt=1/hz
const rad=180/Math.PI,abs=Math.abs,milli=x=>x*1e3,round=n=>Math.round(1000*n)/1000
const v3=v=>v.toArray().map(x=>Math.round(x*1000)),poseAxes=(q,x=0,y=0,z=1)=>V(x,y,z).applyQuaternion(q)
const ctx={hz,weapon,tag}
const history=[],groups={},peaks={}
const up=V(0,1,0),vec=V(),raw=V(),next=V(),axis=V(),clock=V()
const measureSkin=args.includes('skin')
function delta(a,b){return a.angleTo(b)*rad}
const by=(a,b)=>a-b
function take(id,n,where,map){
 if(!Number.isFinite(n))throw Error('invalid '+id+' '+where)
 if(!map[id]||n>map[id].n)map[id]={n:round(n),at:where}
}
function angle(a,b,c){return delta(vec.subVectors(a,b),raw.subVectors(b,c))}
function segment(p,a,b){
 axis.subVectors(b,a)
 return vec.copy(a).addScaledVector(axis,Math.max(0,Math.min(1,raw.subVectors(p,a).dot(axis)/Math.max(1e-8,axis.lengthSq())))).distanceTo(p)
}
function surface(){
 const meshes=[]
 hero.root.traverseVisible(m=>{if(m.name==='relay.Q07.paint')meshes.push(m)})
 const sections=[]
 function add(mesh,name,low,high,stride){
    const g=mesh.geometry,pos=g.attributes.position,skin=g.attributes.skinIndex,weight=g.attributes.skinWeight
    const id=g.index.array,n=pos.count,active=new Set()
    const samples=[]
    for(let i=0;i<id.length;i+=3*stride){
     const a=id[i],b=id[i+1],c=id[i+2]
     if(a<low||a>=high||b<low||b>=high||c<low||c>=high)continue
     const p=V().fromBufferAttribute(pos,a),v=V().fromBufferAttribute(pos,b),w=V().fromBufferAttribute(pos,c)
     const l=v.sub(p).cross(w.sub(p)).length()
     if(l<.000003)continue
     samples.push([a,b,c,l]);active.add(a);active.add(b);active.add(c)
    }
    const world=new Map([...active].map(j=>[j,V()]))
    const values=new Float64Array(samples.length)
    const last=V()
    let ready=false
    function sample(){
     const matrices=mesh.skeleton.boneMatrices
     let min=1,mean=0,num=0,speed=0
     for(const [i,v] of world){
       last.copy(v);mesh.getVertexPosition(i,v);if(ready)speed=Math.max(speed,last.distanceTo(v)/dt)
       let a=0,b=0,c=0,d=0,e=0,f=0,h=0,j=0,k=0
       for(let g=0;g<4;g++){
          const w=weight.getComponent(i,g)
          if(!w)continue
          const bone=skin.getComponent(i,g)*16
          a+=w*matrices[bone];b+=w*matrices[bone+4];c+=w*matrices[bone+8]
          d+=w*matrices[bone+1];e+=w*matrices[bone+5];f+=w*matrices[bone+9]
          h+=w*matrices[bone+2];j+=w*matrices[bone+6];k+=w*matrices[bone+10]
       }
       const det=a*(e*k-f*j)+b*(f*h-d*k)+c*(d*j-e*h)
       min=Math.min(min,det);mean+=det;num++
     }
     let n=0,fold=0,stress=0
     for(const [a,b,c,ref] of samples){
       const ratio=vec.subVectors(world.get(b),world.get(a)).cross(raw.subVectors(world.get(c),world.get(a))).length()/ref
       values[n++]=ratio
       if(ratio<.42)fold++
       if(ratio>1.85)stress++
     }
     values.sort()
     ready=true
     return {speed:round(speed),minDet:round(min),meanDet:round(mean/num),low:round(values[Math.floor(n*.02)]),high:round(values[Math.floor(n*.98)]),stress:round(stress*100/n),fold:round(fold*100/n)}
    }
    sections.push({name,sample})
 }
 add(meshes[0],'sleeveR',10371,10371+15*44,3)
 add(meshes[0],'sleeveL',16071,16071+15*44,3)
 add(meshes[0],'waist',0,1812,5)
 add(meshes[0],'shorts',21771,25246,5)
 for(const [i,g] of meshes.slice(1).entries()){
    const p=g.geometry.attributes.position
    let lo=0,hi=0
    for(let j=0;j<p.count;j++){
      if(p.getY(j)>.644)lo=j
      if(p.getY(j)>.462)hi=j
    }
    add(g,'knee'+i,lo+1,hi,3)
 }
 return ()=>{
   hero.rig.skeleton.update()
   return Object.fromEntries(sections.map(q=>[q.name,q.sample()]))
 }
}
await equip(weapon)
const skinSample=measureSkin?surface():null
function sleeveContacts(){
 const shell=weaponHull(s.prop),arm=[],head=[]
 hero.root.traverseVisible(m=>{
   if(m.isSkinnedMesh&&m.name==='relay.Q07.paint'&&m.geometry.attributes.position.count>22000)arm.push(m)
   if(m.isSkinnedMesh&&['Q07.face','Q07.hair','Q07.trim'].includes(m.name))head.push(m)
 })
 const inv=s.prop.root.matrixWorld.clone(),v=V()
 if(!arm.length)throw Error('Missing hero garment')
 return (metric,row)=>{
   const hot=row.touch={}
   for(const m of head){
     m.skeleton.update()
     const part=m.name.slice(4)
     inv.copy(s.prop.root.matrixWorld).invert().multiply(m.matrixWorld)
     let count=0,depth=0
     const stride=part==='hair'?53:part==='trim'?23:13
     for(let j=0;j<m.geometry.attributes.position.count;j+=stride){
        m.getVertexPosition(j,v);v.applyMatrix4(inv)
        if(abs(v.x)>.09||abs(v.y)>.218||v.z<-.36||v.z>.834)continue
        const h=shell(v)
        if(h>.001)count++
        if(h>depth){hot[part]=[j,...v3(v)];depth=h}
     }
     metric('shell_'+part,depth*1000)
     metric('touch_'+part,count)
   }
   for(const m of arm){
     m.skeleton.update()
     inv.copy(s.prop.root.matrixWorld).invert().multiply(m.matrixWorld)
     for(const [start,end,part] of [[0,1812,'jacket'],[10371,16071,'sleeveR'],[16071,21771,'sleeveL']]){
        let count=0,depth=0
        for(let j=start;j<end;j+=7){
           m.getVertexPosition(j,v);v.applyMatrix4(inv)
           if(abs(v.x)>.09||abs(v.y)>.218||v.z<-.348||v.z>.834)continue
           const dep=shell(v)
           if(dep>.001)count++
           if(dep>depth)hot[part]=[j, ...v3(v)]
           depth=Math.max(depth,dep)
        }
        metric('shell_'+part,depth*1000)
        metric('touch_'+part,count)
     }
   }
 }
}
const shellSample=args.includes('shell')?sleeveContacts():null
for(const low of [true,false]){
 const kind=low?'low':'high',w=low?1.04:3.92,d=low?4.43:2.82
 const solid={id:'face',x:0,z:0,y:0,w,d,h:low?1.063:2.31,active:true,cover:true,kind}
 const arena=makeArena({},[solid],{west:-20,east:20,south:20,north:-20,y:0})
 const mirror=args.includes('flip')?-1:1
 const a={x:-w/2-(low?3.39:1.82),y:0,z:(low?.431:-.79)*mirror,yaw:Math.PI/2,mode:'idle',speed:0,vx:0,vz:0}
 const view={yaw:a.yaw,pitch:0},ctrl=makeCover({arena,a,view,s})
 Object.assign(s,{cover:null,draw:1,aim:0,fire:0,down:0,hurt:0,heading:a.yaw,actorX:a.x,actorZ:a.z,
  sighted:false,held:false,shoulder:mirror,sprint:0,grounded:true,speed:0,side:0,forward:0,reload:-1,swap:-1,turn:0})
 step({},32,dt)
 let prior=null
 function go(label,count,side=0){
   const g=kind+'-'+label
   const stats=groups[g]??={}
   const initial={fwd:0,side:side*mirror,sprint:false}
   for(let i=1;i<=Math.round(count*hz/60);i++){
      ctrl.update(dt,initial)
      const q=s.cover
      const p=step({aim:q?.peek||0,fire:s.held||s.sighted?1:0,actorX:a.x,actorZ:a.z,heading:a.yaw,
        speed:a.speed,side:-a.vz,turn:a.turn,forward:a.vx},1,dt)
      const loc=g+'/'+i
      const row={kind,label,i,side:q?.facing,state:q?.state,aim:q?.peek,blind:q?.blind},info={}
      const metric=(k,v,part='')=>{take(k,v,loc+part,stats);take(k,v,loc+part,peaks);info[k]=round(Math.max(info[k]??-1e5,v))}
      const full=q?.weight>.998
      const cross=poseAxes(p.hipsQ,1,0,0)
      const deltaX=vec.subVectors(p.left.knee,p.right.knee).dot(cross)
      const foot=raw.subVectors(p.left.ankle,p.right.ankle).dot(cross)
      const pose=[p.hipsQ,p.spineQ,p.bodyQ,p.headQ]
      metric('waist',delta(p.bodyQ,p.hipsQ))
      const bend=p.hipsQ.clone().invert().multiply(p.bodyQ)
      metric('waistTwist',2*Math.atan2(abs(bend.y),abs(bend.w))*rad)
      metric('waistLower',delta(p.spineQ,p.hipsQ))
      metric('waistUpper',delta(p.bodyQ,p.spineQ))
      metric('neck',delta(p.headQ,p.bodyQ))
      metric('kneeInvert',-milli(deltaX));metric('footInvert',-milli(foot))
      metric('headY',p.head.y)
      const dir=poseAxes(p.bodyQ);dir.y=0;dir.normalize()
      const grip=s.prop.root.position
      metric('behind',-milli(vec.subVectors(grip,p.chest).dot(dir)))
      const gunPos=pt=>pt.clone().applyQuaternion(s.prop.root.quaternion).add(grip)
      const stock=gunPos(s.prop.stock),muzzle=gunPos(s.prop.muzzle)
      metric('chestInside',milli(.131-segment(p.chest,stock,muzzle)))
      metric('faceInside',milli(.142-segment(p.head,stock,muzzle)))
      const points=[],frame=[]
      for(const [j,l] of [p.right,p.left].entries()){
        const [tag,arm]=j?['L',p.o]:['R',p.a]
        const k=p.contacts[j],t=p.frames['thigh'+tag],u=p.frames['shin'+tag],A=p.frames['arm'+tag],F=p.frames['fore'+tag]
        const flex=angle(l.hip,l.knee,l.ankle)
        metric('flex',flex,tag);metric('kneeDriverError',abs(delta(t,u)-flex),tag)
        metric('hipAngle',delta(p.hipsQ,t),tag);metric('ankleAngle',delta(u,l.q),tag)
        metric('elbow',angle(arm.sh,k.elbow,k.wrist),tag)
        metric('wristSwing',delta(k.fore,poseAxes(k.palm,0,1,0)),tag)
        const padX=poseAxes(k.palm,1,0,0)
        for(const leg of [p.right,p.left]){
          const safe=Math.min(segment(k.elbow,leg.hip,leg.knee),segment(leg.knee,arm.sh,k.elbow),
            segment(leg.knee,k.elbow,k.wrist),segment(k.elbow.clone().lerp(k.wrist,.45),leg.hip,leg.knee))
          metric('elbowLeg',milli(.143-safe),tag)
        }
        metric('shoulder',delta(p.bodyQ,A),tag)
        metric('armRaise',delta(vec.subVectors(k.elbow,arm.sh),raw.subVectors(p.chest,p.neck)),tag)
        metric('holdGap',milli(k.gap),tag)
        if(full&&j===0)metric('triggerGap',milli(k.centre.distanceTo(grip)),tag)
        const tibia=vec.subVectors(l.knee,l.ankle).applyQuaternion(l.q.clone().invert())
        metric('ankleFlex',Math.atan2(tibia.z,tibia.y)*rad,tag)
        metric('ankleSide',abs(Math.atan2(tibia.x,tibia.y))*rad,tag)
        metric('legTilt',delta(vec.subVectors(l.knee,l.ankle),poseAxes(l.q,0,1,0)),tag)
        // Compare to the measured bind pose. The old plan shortened both
        // lower legs by 2.044 mm before handing them to the animator.
        const body=hero.stride.motion.motor.rig.profile
        metric('lengths',Math.max(abs(l.hip.distanceTo(l.knee)-body.thigh),abs(l.ankle.distanceTo(l.knee)-body.shin),
         abs(k.elbow.distanceTo(arm.sh)-hero.grip.upper),abs(k.elbow.distanceTo(k.wrist)-hero.grip.lower))*1000,tag)
        points.push({knee:l.knee.clone(),ankle:l.ankle.clone(),elbow:k.elbow.clone(),wrist:k.wrist.clone(),upper:A.clone(),thigh:t.clone(),shin:u.clone(),fore:F.clone(),shoe:l.q.clone()})
        if(prior){
           const last=prior.points[j]
           for(const n of ['knee','ankle','elbow','wrist'])metric(n+'Speed',last[n].distanceTo(points[j][n])/dt,tag)
           for(const n of ['upper','thigh','shin','fore','shoe'])metric(n+'Step',delta(last[n],points[j][n])/dt/60,tag)
        }
      }
      if(prior){
         metric('spineStep',delta(prior.pose[2],pose[2])/dt/60)
         metric('pelvisStep',delta(prior.pose[0],pose[0])/dt/60)
         metric('gripSpeed',grip.distanceTo(prior.grip)/dt)
      }
      if(shellSample){
        shellSample(metric,row)
        const inverse=s.prop.root.quaternion.clone().invert()
        const toFrame=v=>v3(v.clone().sub(grip).applyQuaternion(inverse))
        row.weapon=[p.a.sh,p.contacts[0].elbow,p.contacts[0].wrist,p.o.sh,p.contacts[1].elbow,p.contacts[1].wrist,p.chest,p.head].map(toFrame)
        row.weaponQ=s.prop.root.quaternion.toArray().map(round)
        row.gaps=p.contacts.map(c=>milli(c.gap))
      }
      if(measureSkin){
        const mesh=row.skin=skinSample()
        for(const [n,v] of Object.entries(mesh)){
          const segment=n.replace(/[0-9RL]$/,'')
          if(i>1||label!=='entry')metric('vel_'+segment,v.speed,n)
          metric('loss_'+segment,1-v.minDet,n)
          metric('stress_'+segment,v.stress,n)
          metric('fold_'+segment,v.fold,n)
        }
      }
      Object.assign(row,{info,base:v3(p.base),head:v3(p.head),chest:v3(p.chest),grip:v3(grip),stock:v3(stock),muzzle:v3(muzzle),
         R:[p.a.sh,p.contacts[0].elbow,p.contacts[0].wrist].map(v3),L:[p.o.sh,p.contacts[1].elbow,p.contacts[1].wrist].map(v3),right:v3(p.right.knee),left:v3(p.left.knee),
         torso:pose.map(q=>v3(poseAxes(q))),hip:v3(cross),ankles:[v3(p.right.ankle),v3(p.left.ankle)]})
      history.push(row)
      prior={points,pose:pose.map(v=>v.clone()),grip:grip.clone()}
   }
 }
 ctrl.toggle();go('entry',78)
 go('rest',13)
 ctrl.side('guard');go('pivot',50)
 ctrl.side('guard');go('return',49)
 if(low){
   s.sighted=true;go('rise',32);s.sighted=false;go('sink',48)
   s.held=true;go('blind',26);s.held=false;go('recover',44)
   go('walk',79,1);go('stop',34)
 }
 s.sighted=true;go('aim',57)
 if(!low){ctrl.side('shoulderDown');go('confirm',22);ctrl.side('shoulderUp');go('cross',126)}
 s.sighted=false;go('close',56)
 go('reverse',54,low?-1:1);go('balance',43)
}
dispose()
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+tag+'.json',JSON.stringify({ctx,peaks,groups,history}))
for(const [k,s] of Object.entries(groups))console.log(k,Object.entries(s).filter(([n])=>['flex','kneeSpeed','ankleAngle','hipAngle','elbowSpeed','upperStep','footInvert','behind','waist','spineStep'].includes(n)).map(([n,v])=>n+'='+Math.round(v.n)).join(' '))
console.log('peaks',JSON.stringify(peaks))


if(args.includes('gate')){
 const limits={kneeInvert:0,footInvert:0,flex:151,hipAngle:148,ankleAngle:80,waistTwist:36,
   waist:45,neck:51,behind:0,kneeDriverError:.5,lengths:.02,triggerGap:.25,kneeSpeed:10,
   elbowSpeed:11,upperStep:36,spineStep:24,pelvisStep:24}
 if(measureSkin)Object.assign(limits,{loss_sleeve:.5,loss_waist:.12,loss_shorts:.75,
   loss_knee:.47,stress_sleeve:15,fold_sleeve:10,fold_waist:1,vel_sleeve:8})
 for(const [key,cap] of Object.entries(limits)){
    if(!peaks[key]||peaks[key].n>cap)throw Error(JSON.stringify({tag,key,cap,peak:peaks[key]}))
 }
 if(shellSample){
   // A loose grip or a sleeve through the receiver is easy to miss in a
   // rear camera. Inspect the actual surfaces on both concealed turns.
   for(const stage of ['high-rest','high-pivot','high-return']){
     for(const part of ['sleeveR','sleeveL','jacket']){
       const row=groups[stage]['shell_'+part]
       if(!row||row.n>1)throw Error(JSON.stringify({tag,stage,part,row}))
     }
   }
   if(peaks.shell_face.n>1)throw Error(JSON.stringify({tag,face:peaks.shell_face}))
 }
 if(history.length<hz*15)throw Error('Incomplete motion cycle')
}