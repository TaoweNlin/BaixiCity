import * as T from 'three'
import {materials,clamp} from '../../surface.js'
import {Deck,K,both,hp,shift,tau} from './kit.js'
import {nodes,tourSpec} from './points.js'
import {hull} from './hull.js'
import {entryGate,saloon} from './saloon.js'
import {sunDeck,helm,radar} from './upper.js'
import {quay,boardingRamp} from './dock.js'
import {spray} from './splash.js'
import {followWake} from './course.js'
import {createWake} from '../wake.js'
export {tourSpec}

const assemblies=new Map()
const wheelAxis=new T.Vector3(0,.296,-.956).normalize()
const rampSpan=tourSpec.dock.tip-tourSpec.dock.edge
const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t))
const shadowSurface=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
shadowSurface.name='BX marine hull proxy'
function cabinMask(b){
 if(b.far)return
 // Baked cabin glow. The overhead strips, skylight and warm footwell pool
 // reuse a one-component vertex weight and add no sources to the tiled rig.
 b.light=new Float32Array(b.k.length)
 for(let j=0;j<b.k.length;j++){
  const x=Math.abs(b.p[j*3]),y=b.p[j*3+1],z=b.p[j*3+2]
  if(y<.974||y>8.111)continue
  const ny=b.n[3*j+1],nz=b.n[3*j+2]
  let light=0
  if(x<3.526&&y>1.305&&y<4.077&&z>-9.22&&z<7.091){
   light=(.497+.173*Math.max(-ny,0))*(x>3.172?.691:1)
   light+=.16*Math.abs(nz)
  }else if(x<1.83&&y>4.217&&y<6.791&&z>3.117&&z<7.123)light=.581
  else if(x<3.60&&y>4.119&&z<2.893&&z>-10.11)light=y>6.153?.18:.271
  else if(y<1.359)light=.089
  b.light[j]=Math.min(1,light)
 }
}
function build(pier,level){
 const b=new Deck(level),g=new Deck(level,true)
 const parts={}
 const add=(key,source,glass=false)=>{
  if(!source?.k.length)return
  const geo=source.geometry();geo.name='BX 73 / '+key+' / '+level
  parts[key]={geo,glass}
 }
 if(pier){
  quay(b,g)
  const bridge=new Deck(level)
  boardingRamp(bridge)
  add('plank',bridge)
 }else{
  hull(b);saloon(b,g);sunDeck(b,g)
  cabinMask(b)
  for(const side of both){
   const gate=new Deck(level)
   entryGate(gate,side)
   add(side>0?'port':'starboard',gate)
  }
  if(level<2){
   add('wheel',helm(level));add('radar',radar(level))
  }
 }
 add('hull',b);add('windows',g,true)
 return parts
}
function hullCaster(hull){
 // Broad opaque masses cast across the cabin. The distant windows are
 // painted into the far tier, so remove them from the shadow silhouette.
 // Compact the shadow stream as well as the indices to limit arena growth.
 const mode=hull.attributes.partKind.array,src=hull.attributes.position.array
 const norm=hull.attributes.normal.array,ix=hull.index.array
 const ids=new Int32Array(mode.length).fill(-1),pos=[],nor=[],indices=[]
 for(let i=0;i<ix.length;i+=3){
  const k=mode[ix[i]]
  if(k===14||k===10||k===11||k===12||k===13||k===61)continue
  const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
  if(Math.max(src[a+1],src[b+1],src[c+1])<-.102)continue
  for(let t=i;t<i+3;t++){
   const j=ix[t],p=j*3
   if(ids[j]===-1){
    ids[j]=pos.length/3
    pos.push(src[p],src[p+1],src[p+2])
    nor.push(norm[p],norm[p+1],norm[p+2])
   }
   indices.push(ids[j])
  }
 }
 const model=new T.BufferGeometry()
 model.name='BX 73 / hollow silhouette'
 model.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 model.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 model.setIndex(indices)
 model.computeBoundingBox();model.computeBoundingSphere()
 return model
}
function lease(pier){
 let shared=assemblies.get(pier)
 if(!shared){
  shared={refs:0,levels:[0,1,2].map(l=>build(pier,l))}
  shared.caster=hullCaster(shared.levels[2].hull.geo)
  assemblies.set(pier,shared)
 }
 shared.refs++
 return {levels:shared.levels,caster:shared.caster,drop(){
  if(--shared.refs)return
  for(const list of shared.levels)for(const part of Object.values(list))part.geo.dispose()
  shared.caster.dispose();assemblies.delete(pier)
 }}
}

function construct(pier,seed){
 const root=new T.Group(),frame=new T.Group(),lod=new T.LOD()
 root.name=pier?'逐浪号 / 岸站':'逐浪号 / 观光船'
 frame.name=pier?'Tour / landing':'Tour / sprung deck'
 root.userData.gi=false
 root.add(frame);frame.add(lod)
 const palette=[0x107a77,0x136495,0x18506b,0xaf5334]
 const f=materials(palette[(seed>>>0)%palette.length],0xff782d)
 f.shell.name='BX / marine enamel'
 const resource=lease(pier),parts=[]
 const anchors=nodes(frame,pier?tourSpec.dock.anchors:tourSpec.anchors)
 for(const [level,list] of resource.levels.entries()){
  const group=new T.Group(),set={}
  group.name=root.name+' / LOD '+level
  for(const [key,part] of Object.entries(list)){
   const o=new T.Mesh(part.geo,part.glass?f.glass:f.shell)
   o.name=part.geo.name;o.userData.gi=false
   o.castShadow=false
   o.receiveShadow=!part.glass
   group.add(o);set[key]=o
  }
  parts.push(set);group.visible=level===0
  lod.addLevel(group,(pier?[0,29,82]:[0,49,137])[level],.087)
 }
 function shadow(geometry){
  const proxy=new T.Mesh(geometry,shadowSurface)
  proxy.name='BX 73 / silhouette';proxy.castShadow=true
  proxy.userData.shadowOnly=true;proxy.userData.gi=false
  frame.add(proxy)
  return proxy
 }
 shadow(resource.caster)
 const rampShadow=pier?shadow(resource.levels[2].plank.geo):null
 let live=true
 return {root,frame,lod,anchors,parts,rampShadow,
  night(night,speed=0){
   f.data.fleetKph.value=Math.min(999,Math.round(Math.abs(speed)*3.6))
   f.data.lamps.value.set(night?1:0,0,0,0)
   f.data.glow.value=night?1.389:.397
  },
  dispose(){
   if(!live)return;live=false
   root.removeFromParent();f.release();resource.drop()
  }}
}

export function createTourBoat({seed=1}={}){
 const assembly=construct(false,seed)
 const {root,frame,lod,parts,anchors}=assembly
 const wake=createWake({kind:'catamaran'}),foam=spray(seed)
 wake.root.scale.set(1.236,1,1.266)
 root.add(wake.root,foam.film,foam.beads)
 const course=followWake(root,wake.root)
 let time=0,live=true,lastSide=1
 const api={root,frame,lod,anchors,wake,gate:0,side:1,
  update(dt=0,state={}){
   if(!live)return
   time=state.clock??(time+dt)
   const gate=api.gate=clamp(Number(state.gate)||0,0,1)
   if(state.side!==undefined)lastSide=Number(state.side)<0?-1:1
   api.side=lastSide
   const speed=Number.isFinite(state.speed)?state.speed:0
   assembly.night(state.night,speed)
   const steer=clamp(Number(state.steer)||0,-.73,.73)
   const travel=smooth(Math.abs(speed)/4.6)*(1-smooth(gate*4))
   frame.position.y=travel*(.043*Math.sin(time*1.67)+.022*Math.sin(time*2.373+.46))
   frame.rotation.x=travel*(.0041*Math.sin(time*1.114+.361)-.0037)
   frame.rotation.z=travel*(.008*Math.sin(time*.911)+steer*.056)
   // Disengage the plug latch first. The rear post must be clear of
   // the bridge's swept width before the ramp nose crosses the rubbing rail.
   const down=.171*smooth(gate/.157),slide=-2.148*smooth((gate-.157)/.681)
   for(const p of parts){
    const port=lastSide>0
    p.port.position.set(port?-down:0,0,port?slide:0)
    p.starboard.position.set(port?0:down,0,port?0:slide)
    if(p.wheel){
     p.wheel.position.fromArray(tourSpec.anchors.wheel)
     p.wheel.quaternion.setFromAxisAngle(wheelAxis,steer*3.655)
     p.radar.position.set(0,8.44,5.811)
     p.radar.rotation.y=(time*1.773)%tau
    }
   }
   wake.update(dt,{clock:time,speed});course.update(dt,speed)
   foam.update(dt,speed,state.night,lod.getCurrentLevel())
  },
  dispose(){if(!live)return;live=false;foam.dispose();course.dispose();wake.dispose();assembly.dispose()}
 }
 api.update();return api
}

export function createTourDock({seed=1}={}){
 const assembly=construct(true,seed)
 const {root,frame,lod,parts,anchors}=assembly
 const pivot=nodes(frame,{hinge:[0,tourSpec.dock.deck,tourSpec.dock.edge]}).hinge
 anchors.plankTip=nodes(pivot,{tip:[0,0,rampSpan]}).tip
 let live=true
 const api={root,frame,lod,anchors,gate:0,
  update(dt=0,state={}){
   if(!live)return
   assembly.night(state.night)
   const gate=api.gate=clamp(Number(state.gate)||0,0,1)
   // Allow the sliding gate on the ship to clear the leading edge first.
   const angle=-hp*(1-smooth((gate-.203)/.797))
   pivot.rotation.x=angle
   assembly.rampShadow.position.copy(pivot.position)
   assembly.rampShadow.rotation.x=angle
   for(const p of parts){
    p.plank.position.copy(pivot.position)
    p.plank.rotation.x=angle
   }
  },
  dispose(){if(!live)return;live=false;assembly.dispose()}
 }
 api.update();return api
}
