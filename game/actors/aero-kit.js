import * as T from 'three'
import {plasma} from './pressure.js'
import {Build} from '../library/kit.js'
import {clamp,lerp,smoothstep as ramp,damp} from '@arcforge2/core'
const V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0),TAU=Math.PI*2
const ink=0x142337,steel=0x49647a,cream=0xfff5df,white=0xedf5ff,orange=0xff6329,gold=0xffb046,
 petrol=0x117885,aqua=0x26d7d1,mint=0x75fff8,carbon=0x091327
const shell=new T.MeshStandardMaterial({metalness:.22,roughness:.275})
const fabric=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.68})
const emit=new T.MeshBasicMaterial({color:0xffffff})
const flux=new T.MeshBasicMaterial({color:new T.Color(1.42,3.8,4.6)})
const pin=new T.CylinderGeometry(.5,.5,1,20),wire=new T.CylinderGeometry(1,1,1,6,1,true)
const fan=new T.TorusGeometry(1,.091,6,32),sphere=new T.SphereGeometry(.5,20,12)
const nozzle=new T.CylinderGeometry(.51,.38,1,24)
const core=new T.CylinderGeometry(.422,.064,1,14)
const cord=new T.MeshStandardMaterial({color:0x365261,roughness:.35})
const liftCable=new T.MeshBasicMaterial({color:new T.Color(.64,1.46,1.86)})
const trace=new T.MeshBasicMaterial({color:0xf9fffa})
const create=(g,m,root,x=0,y=0,z=0)=>{
 const node=new T.Mesh(g,m);node.position.set(x,y,z);root.add(node);return node
}
const attach=(root)=>{const g=new T.Group();root.add(g);return g}
const thread=(root,mat=cord)=>create(wire,mat,root)
const ax=V(),d=V()
function span(mesh,p,q,r){
 ax.subVectors(q,p);const l=ax.length()
 mesh.visible=l>.0001;if(!mesh.visible)return
 mesh.position.lerpVectors(p,q,.5)
 mesh.scale.set(r,l,r);mesh.quaternion.setFromUnitVectors(Y,ax.normalize())
}
// Profiled sections are kept in object coordinates. The same chamfer runs
// around the front, side, and aft service panels of the pack.
function casework(){
 const shape=new T.Shape(),w=.49,h=.49,r=.122
 shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.lineTo(w,-h+r)
 shape.lineTo(w,h-r);shape.lineTo(w-r,h);shape.lineTo(-w+r,h)
 shape.lineTo(-w,h-r);shape.lineTo(-w,-h+r);shape.closePath()
 const g=new T.ExtrudeGeometry(shape,{depth:.86,bevelEnabled:true,bevelSegments:3,bevelSize:.018,bevelThickness:.07,steps:1})
 return g.center()
}
const panel=casework()
function pack(){
 const b=new Build()
 b.put(panel,0,-.124,-.133,.29,.471,.111,carbon,shell)
 b.put(panel,0,-.126,-.202,.313,.424,.166,steel,shell)
 b.put(panel,0,-.121,-.248,.282,.412,.104,ink,shell)
 b.put(panel,0,-.067,-.297,.215,.311,.079,cream,shell)
 b.put(panel,0,-.071,-.341,.157,.257,.033,petrol,shell)
 b.put(panel,0,-.075,-.364,.092,.199,.021,carbon,shell)
 for(let i=0;i<4;i++)b.box(0,.001-.046*i,-.377,.066,.016,.008,i===3?gold:mint,flux)
 for(const s of [-1,1]){
   b.put(panel,s*.162,-.115,-.16,.084,.34,.122,orange,shell,0,0,-s*.124)
   b.line([s*.064,.059,-.157],[s*.124,.032,.01],.023,ink,shell)
   b.line([s*.098,-.265,-.173],[s*.143,-.297,.024],.021,steel,shell)
   b.put(pin,s*.197,-.125,-.249,.156,.172,.156,carbon,shell,0,0,Math.PI/2)
   b.put(pin,s*.19,-.125,-.249,.167,.035,.167,orange,shell,0,0,Math.PI/2)
   b.put(panel,s*.073,-.273,-.31,.099,.053,.043,orange,shell,0,0,s*.418)
   b.box(s*.074,-.273,-.333,.061,.014,.005,gold,emit,0,s*.418)
 }
 return b.finish({name:'青岚 / 涡轮背架'}).root
}
function impeller(parent,s){
 const b=new Build()
 b.put(pin,0,0,0,.187,.343,.187,ink,shell)
 b.put(nozzle,0,.123,0,.224,.156,.224,white,shell)
 b.put(pin,0,.195,0,.227,.029,.227,orange,shell)
 b.put(pin,0,.212,0,.19,.018,.19,carbon,shell)
 b.put(fan,0,.223,0,.081,.081,.081,aqua,flux,Math.PI*.5)
 b.put(sphere,0,.222,0,.072,.039,.072,steel,shell)
 for(let j=0;j<10;j++){
   const r=TAU*j/10
   b.box(.055*Math.sin(r),.223,.055*Math.cos(r),.015,.006,.044,steel,shell,r+.32)
 }
 b.put(pin,0,.039,0,.207,.022,.207,aqua,flux)
 b.put(pin,0,-.154,0,.197,.044,.197,steel,shell)
 b.put(nozzle,0,-.202,0,.214,.083,.214,carbon,shell,Math.PI)
 b.put(pin,0,-.229,0,.219,.024,.219,orange,shell)
 b.put(pin,0,-.252,0,.211,.024,.211,ink,shell)
 b.put(pin,0,-.269,0,.18,.016,.18,mint,flux)
 for(let i=0;i<9;i++){
    const r=TAU*i/9
    b.put(panel,.091*Math.sin(r),-.057,.091*Math.cos(r),.053,.141,.021,i%3===0?orange:cream,shell,0,r)
    b.box(.106*Math.sin(r),-.018,.106*Math.cos(r),.029,.012,.007,carbon,shell,r)
 }
 b.put(panel,.104*s,-.012,0,.055,.263,.134,petrol,shell,0,0,-s*.239)
 b.put(panel,.131*s,-.041,0,.023,.171,.112,orange,shell,0,0,-s*.239)
 b.put(panel,.061*s,.145,.011,.079,.163,.128,white,shell,0,0,s*.15)
 for(let i=0;i<3;i++)b.box(0,.08+.027*i,-.107,.068,.012,.009,steel,shell)
 const node=b.finish({name:'引擎 / '+s}).root
 parent.add(node);node.position.set(s*.283,-.093,-.288)
 const plume=plasma(node,s)
 const update=(power,t,bank,climb)=>{
    node.rotation.set(.135+.21*power-.12*climb,0,.146*s-.125*bank,'YXZ')
    const len=plume(power,t)
    update.exhaust=-.27-len*.644
 }
 update.source=node
 return update
}
// A closed ram-air wing. Each cell has its own upper / lower curvature,
// a sewn rib between cells, a rolled leading lip and a swept trailing edge.
const cells=22
function surface(u,v,top=1){
 const a=Math.abs(u),f=a*a
 const r=(u+1)*.5*cells,round=Math.pow(Math.abs(Math.sin(Math.PI*r)),.52)
 const arc=Math.sqrt(Math.max(.038,1-.938*f)),width=1.924*(.65+.35*arc)
 const crown=Math.sin(Math.PI*Math.pow(v,.72))
 const camber=.216*crown-.084*v
 const chord=.023+.145*crown**.68+.036*(1-v)
 const billow=.028*round*(.324+.676*crown)
 return V(3.053*u*(1-.127*f-.054*v),-1.296*(1-arc)-.095*f+camber+top*(chord+billow),(.55-v)*width-.487*f)
}
function canopy(){
 const positions=[],colors=[],indices=[],colour=new T.Color()
 function quad(a,b,c,d,t,flip=false){
   const i=positions.length/3
   colour.set(t)
   for(const p of [a,b,c,d]){positions.push(p.x,p.y,p.z);colors.push(colour.r,colour.g,colour.b)}
   if(flip)indices.push(i,i+2,i+1,i,i+3,i+2)
   else indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 // Curved bands cut across the inflated sections. The rear edge carries
 // two short registration bars and a contrasting centre chevron.
 const lanes=(u,s)=>{
   const a=Math.abs(u),f=(a*.87+.041)**1.35
   const cut=.224+.391*f
   const sky=.604+.201*f
   return [0,.014,.046,.092,.139,cut-.035,cut,cut+.043,sky-.086,sky-.041,sky,sky+.023,.904,.934,.977,1]
 }
 const stripes=[orange,gold,cream,white,cream,ink,orange,petrol,aqua,cream,ink,white,orange,orange,ink]
 for(let i=0;i<cells*5;i++){
   const p=2*i/(cells*5)-1,q=2*(i+1)/(cells*5)-1
   const a=lanes(p),b=lanes(q),id=Math.floor(i/5),idx=Math.abs(id-10.5)
   for(let k=0;k<a.length-1;k++){
     let tint=stripes[k]
     if(idx<1&&k>=4&&k<12)tint=k===6||k===10?white:k===8?gold:orange
     if(idx>7.6)tint=k<6?orange:k===8||k===11?mint:k===14?orange:ink
     if(idx>9.8&&k>3)tint=orange
     if((idx===4.5||idx===5.5)&&k===12)tint=white
     for(const sign of [1,-1]){
       const dye=colour.set(tint).multiplyScalar((i%5===0?.899:1)*(sign>0?1:1.064)).getHex()
       quad(surface(p,a[k],sign),surface(q,b[k],sign),surface(q,b[k+1],sign),surface(p,a[k+1],sign),dye,sign<0)
     }
     if(i%5===0||i===cells*5-1){
       const u=i%5?q:p,f=lanes(u)
       quad(surface(u,f[k],1),surface(u,f[k+1],1),surface(u,f[k+1],-1),surface(u,f[k],-1),idx>9.9?orange:petrol)
     }
   }
   for(const v of [0,1])quad(surface(p,v),surface(q,v),surface(q,v,-1),surface(p,v,-1),v?ink:((i%5===0)?cream:carbon),!v)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
 const mesh=new T.Mesh(geo,fabric)
 mesh.name='逐风 / 双面翼伞';mesh.castShadow=mesh.receiveShadow=true
 return mesh
}

function riser(root,wing,sign){
 const handle=create(pin,shell,root);handle.scale.set(.028,.173,.031)
 const grip=create(pin,cord,root);grip.scale.set(.032,.113,.033)
 const lower=thread(root),trunk=thread(root,trace),lines=[]
 const eye=create(sphere,emit,root);eye.scale.setScalar(.042)
 for(const u of [.168,.442,.694,.903])for(const v of [.177,.739])lines.push({mesh:thread(root),point:surface(sign*u,v,-1)})
 const middle=V(),tip=V(),out=V()
 return (hand,base,w,axis)=>{
   handle.quaternion.setFromUnitVectors(Y,axis);grip.quaternion.copy(handle.quaternion)
   handle.position.copy(hand);grip.position.copy(hand)
   middle.copy(hand).lerp(wing.position,.268)
   middle.x+=sign*.294*w;middle.z+=.07*w
   eye.position.copy(middle)
   span(lower,base,hand,.0124);span(trunk,hand,middle,.009)
   for(const {mesh,point} of lines){
     out.copy(point).multiply(wing.scale).applyQuaternion(wing.quaternion).add(wing.position)
     span(mesh,middle,out,.00471)
   }
 }
}
function buoy(root){
 const b=new Build()
 b.put(sphere,0,.11,0,.931,.783,.931,ink,shell)
 b.put(nozzle,0,.337,0,.732,.29,.732,cream,shell)
 b.put(pin,0,.482,0,.667,.075,.667,orange,shell)
 b.put(fan,0,.075,0,.593,.593,.593,mint,flux,Math.PI*.5)
 b.put(fan,0,-.028,0,.418,.418,.418,gold,flux,Math.PI*.5)
 for(let i=0;i<3;i++){
   const u=b.at(0,0,0,TAU*i/3)
   u.put(panel,0,.192,.614,.187,.17,.676,steel,shell,.087)
   u.put(panel,0,.281,.632,.134,.064,.46,cream,shell)
   u.put(pin,0,.259,.986,.392,.261,.392,orange,shell)
   u.put(fan,0,.399,.986,.166,.166,.166,white,flux,Math.PI*.5)
   u.put(pin,0,.105,.986,.365,.083,.365,ink,shell)
   u.put(core,0,-.125,.986,.237,.413,.237,aqua,flux)
 }
 const node=b.finish({name:'悬浮索锚'}).root;root.add(node)
 return node
}
export function flightKit(scene,hero,flight){
 const carrier=new T.Group();scene.add(carrier)
 carrier.name='青岚 / 空行装备';carrier.visible=false
 const harness=pack();carrier.add(harness)
 const engines=[-1,1].map(s=>impeller(harness,s))
 const mounts=[-1,1].map((s,i)=>({motor:engines[i],tip:surface(s*.956,.789,-1),edge:surface(s*.677,.287,1),root:surface(s*.391,.174,1)}))
 const location=V()
 function sample(fx){
   const add=(key,p,m)=>fx.bind(key,location.copy(p).applyMatrix4(m))
   for(const [i,mount] of mounts.entries()){
     if(harness.visible){
       const {source:node,exhaust}=mount.motor
       node.updateWorldMatrix(true,false)
       add('burner'+i,d.set(0,-.278,0),node.matrixWorld)
       add('plume'+i,d.set(0,exhaust,0),node.matrixWorld)
     }
     if(sail.visible){
       wing.updateWorldMatrix(true,false)
       for(const label of ['tip','edge','root'])add(label+i,mount[label],wing.matrixWorld)
     }
   }
   if(sling.visible){fx.bind('hook',anchor);fx.bind('clasp',wrist)}
 }
 const sail=attach(carrier),wing=canopy();sail.add(wing)
 // Live points on the leading edge, crown and trailing edge for lens fitting.
 const cuts=[]
 for(let i=-6;i<=6;i++)for(const t of [0,.389,1])cuts.push(surface(i/6,t))
 const outline=cuts.map(()=>V())
 const risers=[-1,1].map(s=>riser(sail,wing,s))
 const sling=new T.Group();scene.add(sling);sling.visible=false
 const drone=buoy(sling)
 const pinhead=create(sphere,flux,sling)
 const pull=attach(sling)
 const clasp=new Build(pull)
 clasp.put(pin,0,0,0,.031,.119,.031,carbon,shell)
 for(const s of [-1,1]){
   clasp.put(pin,0,s*.067,0,.049,.023,.049,orange,shell)
   clasp.put(pin,0,s*.081,0,.041,.009,.041,mint,flux)
 }
 clasp.finish({name:'悬索锁扣'})
 const leash=thread(sling,cord)
 const pulleys=[thread(sling,liftCable),thread(sling,trace),thread(sling,liftCable)]
 const braid=new T.MeshBasicMaterial({color:0x224567,side:T.BackSide})
 const cables=Array.from({length:11},()=>{
   const segment=thread(sling,liftCable)
   segment.rim=thread(segment,braid)
   return segment
 })
 // Preserve the strand at low render resolutions. Its diameter stays in
 // world units until the projected width falls below one filtered pixel.
 function resolveCable(cam,height=900){
   const scale=2*Math.tan(cam.fov*Math.PI/360)/Math.max(320,height)
   const compact=cam.aspect<.87||height<657
   for(const item of cables){
     const pixel=cam.position.distanceTo(item.position)*scale
     const width=Math.min(.126,Math.max(item.nominal,pixel*(compact?1.48:1.02)))
     item.scale.x=item.scale.z=width
     item.rim.visible=compact
     if(compact){
       const border=1+Math.min(.926,1.08*pixel/width)
       item.rim.scale.set(border,1,border)
     }
   }
 }
 const bolt=create(sphere,flux,sling)
 const anchor=V(),wrist=V(),front=V(),back=V(),pt=V(),foot=V()
 let w=0,jet=0,retract=0,flare=1
 function reset(){carrier.visible=sling.visible=harness.visible=sail.visible=false;w=jet=retract=0;flare=1}
 reset()
 function place(a,dt,clock){
   const active=a.status==='air'
   if(!active&&(!retract||a.status!=='free')){if(carrier.visible)reset();return}
   retract=active?1:Math.max(0,retract-dt*3.66)
   const p=hero.pose,cue=flight.cue,at=flight.socket
   carrier.visible=true
   carrier.position.copy(hero.root.position);carrier.quaternion.copy(hero.root.quaternion)
   const target=flight.status.landing?ramp(.014,.677,cue.altitude):1
   flare=target<flare?Math.max(target,flare-dt*7.4):lerp(flare,target,damp(15.6,dt))
   const launched=ramp(.013,.187,flight.time)*ramp(0,.923,retract)*(.036+.964*flare)
   w=lerp(w,active&&cue.mode==='glide'?1:0,damp(active&&cue.mode==='glide'?7.41:19,dt))
   jet=lerp(jet,active&&cue.mode==='jet'?1:0,damp(active?13:26,dt))
   harness.quaternion.copy(p.bodyQ);harness.position.copy(p.chest)
   // Fold the turbine shoulders behind the shoulder plane. Never scale
   // their longitudinal separation through the elbows on deployment.
   const unfold=ramp(.136,.359,flight.modeAge)*(.36+.64*flare)
   harness.scale.set((.523+.449*unfold)*(.123+.877*launched),
                     (.484+.464*unfold)*(.16+.84*launched),.95*(.26+.74*flare))
   harness.position.add(d.set(0,-.047*(1-unfold),-.041*(1-unfold)-.048*(1-flare)).applyQuaternion(p.bodyQ))
   harness.visible=active&&cue.mode==='jet'&&launched>.017
   const power=jet*flare*(.41+.59*unfold)*(.278+.234*cue.drive+.289*cue.boost+.246*cue.climb+.176*(cue.wind?.flash||0))
   for(const engine of engines)engine(clamp(power,0,1),clock,cue.bank,cue.climb)
   sail.visible=active&&cue.mode==='glide'&&w>.024
   if(sail.visible){
      const f=ramp(0,.978,w),lag=1-f
      wing.position.set(.353*cue.bank,1.52+1.913*w+.044*Math.sin(2.1*clock),-.34-.974*lag+.145*cue.climb)
      wing.rotation.set(.047+.183*cue.climb+.028*Math.sin(1.39*clock),-.124*cue.steer,-.27*cue.bank+.017*Math.sin(2.657*clock),'YXZ')
      wing.scale.set(.069+.931*f,.177+.823*w,.139+.861*w)
      wing.updateWorldMatrix(true,false)
      for(let j=0;j<cuts.length;j++)outline[j].copy(cuts[j]).applyMatrix4(wing.matrixWorld)
      for(let i=0;i<2;i++){
        foot.set((i?1:-1)*.137,-.279,-.022).applyQuaternion(p.bodyQ).add(p.chest)
        risers[i](p.contacts[i].centre,foot,w,p.contacts[i].axis)
      }
   }
   sling.visible=active&&cue.mode==='swing'&&!!at
   if(!sling.visible)return
   anchor.set(at.x,at.y,at.z)
   drone.visible=at.kind==='relay'
   drone.position.copy(anchor);drone.rotation.y=clock*1.15
   pinhead.position.copy(anchor)
   pinhead.scale.setScalar((drone.visible?.184:.339)+.058*Math.sin(5.2*clock))
   wrist.copy(p.contacts[cue.hand?1:0].centre).applyQuaternion(carrier.quaternion).add(carrier.position)
   pull.position.copy(wrist);pull.quaternion.copy(carrier.quaternion)
   pull.quaternion.multiply(new T.Quaternion().setFromUnitVectors(Y,p.contacts[cue.hand?1:0].axis))
   front.set(0,.083,0).applyQuaternion(pull.quaternion).add(wrist)
   wrist.set(0,-.083,0).applyQuaternion(pull.quaternion).add(pull.position)
   if(wrist.distanceToSquared(anchor)>front.distanceToSquared(anchor))wrist.copy(front)
   pt.copy(wrist).lerp(anchor,.154/Math.max(.2,anchor.distanceTo(wrist)))
   span(leash,wrist,pt,.013)
   wrist.copy(pt)
   const l=anchor.distanceTo(wrist)
   const slack=Math.max(0,flight.line-l)
   const dip=Math.min(5.36,slack*.221)+.044
   const u=flight.deploy
   back.copy(wrist)
   for(let i=0;i<cables.length;i++){
      const f=(i+1)/cables.length*u
      front.lerpVectors(wrist,anchor,f)
      front.y-=4*f*(1-f)*dip
      cables[i].nominal=.012+f*.026
      span(cables[i],back,front,cables[i].nominal)
      back.copy(front)
   }
   bolt.position.copy(front);bolt.scale.setScalar(.16);bolt.visible=u<.999
   for(let j=0;j<pulleys.length;j++){
     const t=(clock*1.15+j/3)%1*u
     pt.lerpVectors(wrist,anchor,t);pt.y-=4*t*(1-t)*dip
     const k=Math.min(u,t+.016)
     front.lerpVectors(wrist,anchor,k);front.y-=4*k*(1-k)*dip
     span(pulleys[j],pt,front,.018+k*.034)
   }
 }
 return {reset,place,resolveCable,carrier,sail,sling,wing,outline,harness,sample,engines,get thrust(){return harness.visible?jet*flare:0}}
}
