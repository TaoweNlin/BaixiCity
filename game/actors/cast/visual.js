import * as T from 'three'
import {foundation} from './reference.js'
import {installSkinTone} from '../hero12/relay03/palette.js'

export function materials(rig){
 const source=foundation().mats
 const mats={}
 for(const id of ['paint','face','hair','trim','edge','faceInk']){
   mats[id]=source[id].clone()
 }
 installSkinTone(mats)
 mats.edge.uniforms.size.value=.671
 mats.faceInk.uniforms.size.value=.676
 mats.face.uniforms.fringeOpacity.value=.77
 const nodes=['arm-1','elbow-1','hand-1','arm1','elbow1','hand1','chest','hip','head','nape','sweep1','sweep-1']
 mats.paint.uniforms.blocks.value=nodes.map(key=>rig.map[key].pos)
 return mats
}
export function visual(rig,body=new T.Group()){
 const mats=materials(rig),draws=[],lids=[]
 body.add(rig.top)
 const group=new T.Group();group.name='Cast / surfaces';body.add(group)
 let active=-1,blinkValue=0
 function blink(x,force=false){
    const value=Math.min(1,Math.max(0,x))
    if(!force&&value===blinkValue)return
    blinkValue=value
    for(const o of lids)for(let i=0;i<3;i++)o.morphTargetInfluences[i]=Math.max(0,1-Math.abs(3*blinkValue-i-1))
 }
 function bind(batch,lod){
    if(lod===active)return
    active=lod
    group.clear();lids.length=0;draws.length=0
    for(const part of batch){
       const {type,g,bind}=part
       for(const line of [false,true]){
          if(line&&(lod===2||type==='detail'||type==='trim'))continue
          let mat=line?(type==='face'?mats.faceInk:mats.edge):mats[type]||mats.paint
          const o=new T.SkinnedMesh(g,mat)
          o.name='Cast.'+rig.spec.name+'.Q07.'+(line?'edge':type)
          o.bind(rig.skeleton,bind);o.frustumCulled=false
          // A new fitted shape gets a new mesh. The attributes of the
          // bound library shape stay immutable across blinks and poses.
          o.afFixedLayout=true
          o.userData.residentTier=lod;o.userData.part=type
          o.castShadow=!line&&type!=='trim'&&lod<2
          if(o.morphTargetInfluences?.length===6){
             lids.push(o)
          }
          draws.push(o);group.add(o)
       }
    }
    blink(blinkValue,true)
 }
 const dispose=()=>{group.removeFromParent();for(const mat of new Set(Object.values(mats)))mat.dispose();rig.skeleton.dispose()}
 return {group,draws,mats,lids,bind,blink,body,dispose}
}
