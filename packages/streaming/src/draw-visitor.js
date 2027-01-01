// A prepared scene visitor for a render-only consumer. Discovery of type
// traits happens once, not for every leaf and every camera. Matrices and
// visibility remain authoritative on the live Object3D. Weak keys allow a
// dropped hierarchy or a renderer replaced after device loss to be collected.
import {Object3D} from 'three'

const local = Object3D.prototype.updateMatrix
const update = Object3D.prototype.updateWorldMatrix
function classify(o){
  const kind=o.isSkinnedMesh ? 3 : o.isBone ? 2 : o.isCamera ? 4 : o.isMesh ? 1 : 0
  return {kind, lod:!!o.isLOD, m:o.matrix, world:o.matrixWorld, p:o.position, q:o.quaternion, scale:o.scale}
}
function unit(e){
  return e[0]===1&&e[5]===1&&e[10]===1&&e[15]===1&&
    e[1]===0&&e[2]===0&&e[3]===0&&e[4]===0&&e[6]===0&&e[7]===0&&
    e[8]===0&&e[9]===0&&e[11]===0&&e[12]===0&&e[13]===0&&e[14]===0
}
function compose(a,o,parent,rootUnit) {
  if(o.matrixAutoUpdate&&o.matrixWorldAutoUpdate&&o.updateWorldMatrix===update&&
     o.updateMatrix===local&&o.matrix===a.m&&o.matrixWorld===a.world&&o.parent===parent) {
    const p=a.p,q=a.q,s=a.scale
    const still=p.x===0&&p.y===0&&p.z===0&&s.x===1&&s.y===1&&s.z===1&&q.w===1&&q.x===0&&q.y===0&&q.z===0
    if(still) {
      a.m.identity()
      a.world.copy(parent.matrixWorld)
    }else{
      a.m.compose(p,q,s)
      if(rootUnit)a.world.copy(a.m)
      else a.world.multiplyMatrices(parent.matrixWorld,a.m)
    }
    o.matrixWorldNeedsUpdate=true
    return still&&rootUnit
  }
  o.updateWorldMatrix(false,false)
  return false
}
export function createDrawVisitor({
  joints='afDrawJoints', resident='afResidentPose', pose='afStreetPose',
}={}) {
  const metadata=new WeakMap()
  let lens, accept, batch, defer
  function visit(o,parent,rootUnit){
    if(!o.visible)return
    const lamp=o.userData?.headlights
    if(o.userData?.afStationary) {
      if(o.isMesh||lamp)accept(o)
      const list=o.children
      if (batch) batch(list,o)
      else for(let i=0;i<list.length;i++)if(list[i].visible)accept(list[i])
      return
    }
    let a=metadata.get(o)
    if(!a){a=classify(o);metadata.set(o,a)}
    if(a.kind>=2) {
      if(a.kind===2) {
        const arr=o[joints]
        if(arr){
          const palette=o[pose]
          if(palette){palette.prepare(o,defer);return}
          const stamp=o[resident]
          if(stamp){
            if(stamp.frame===stamp.sample&&stamp.chain===arr&&!o.matrixWorldNeedsUpdate&&
              stamp.parent.equals(o.parent.matrixWorld)&&stamp.hip.equals(o.matrixWorld))return
            stamp.parent.copy(o.parent.matrixWorld);stamp.frame=stamp.sample
            stamp.chain=arr;stamp.version++
          }
          for(let i=0;i<arr.length;i++) {
            const bone=arr[i]
            bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld,bone.matrix)
            bone.matrixWorldNeedsUpdate=false
          }
          if(stamp)stamp.hip.copy(o.matrixWorld)
          return
        }
      }else if(a.kind===3){
        const palette=o.skeleton?.[pose]
        if(palette) {
          if(palette.bind(o)){accept(o);return}
          palette.packable=false
        }
      }
      o.updateMatrixWorld(true)
      o.traverseVisible(accept)
      return
    }
    const identity=compose(a,o,parent,rootUnit)
    if(a.lod&&o.autoUpdate)o.update(lens)
    if(a.kind===1||lamp)accept(o)
    const children=o.children
    // A fitted outfit can bind every attached surface to its joint
    // palette in one pass. Only the exact prefix acknowledged by the
    // adapter is consumed. A prop, a decal with children or a different
    // skeleton falls back without a missing or double draw.
    let start=0
    if(a.kind===0&&o.afSkinBatch?.bindSet&&o.afSkinBatch===o.afSkinBatch.sk?.[pose])
      start=o.afSkinBatch.bindSet(o,accept)
    for(let i=start;i<children.length;i++)visit(children[i],o,identity)
  }
  return function drawVisitor(scene,camera,onDraw,lazy=false,onGroup){
    if(accept)throw Error('A draw visitor cannot be re-entered')
    scene.updateWorldMatrix(false,false)
    const identity=unit(scene.matrixWorld.elements)
    lens=camera;accept=onDraw;batch=onGroup;defer=lazy
    try{
      const roots=scene.children
      for(let i=0;i<roots.length;i++)visit(roots[i],scene,identity)
    }finally{accept=batch=lens=null}
  }
}
