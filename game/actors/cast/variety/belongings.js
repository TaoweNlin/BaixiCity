// Street accessories reuse the game's prop profiles and grip choreography.
// A rigid item follows the final retargeted wrist, including clearance.
import * as T from 'three'
import {Pattern} from '../../weave.js'
import {accessories} from '../../city-life.js'
import {handProp} from '../../residents/props.js'
import {RainHold,rainAmount} from '../../residents/rain-hold.js'
import {Bouquet,bouquetKind} from '../../residents/bouquet.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const V=(...x)=>new T.Vector3(...x),Q=()=>new T.Quaternion()
const phoneG=new Map()
function mobile(p){
 const key=p.seed%3
 let g=phoneG.get(key)
 if(!g){
   const b=new Pattern({...p,detail:true},{phone:{i:0},cup:{i:1}})
   accessories(b)
   g=b.geometry()
   const ix=g.index.array,keep=[]
   for(let i=0;i<ix.length;i+=3){
      if(!g.attributes.skinIndex.getX(ix[i]))keep.push(ix[i],ix[i+1],ix[i+2])
   }
   g.setIndex(keep)
   for(const name of ['skinIndex','skinWeight','weave'])g.deleteAttribute(name)
   phoneG.set(key,g)
 }
 const obj=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.404}))
 obj.name='随身 · 手机'
 return obj
}
const caps=new Map()
function pack(role){
 const courier=role==='courier'
 if(caps.has(role))return caps.get(role)
 const g=new T.Group()
 function box(x,y,z,w,h,d,r,color){
    const item=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),new T.MeshStandardMaterial({color,roughness:.69}))
    item.position.set(x,y,z);item.castShadow=true;g.add(item);return item
 }
 if(courier){
   box(0,0,-.115,.352,.389,.22,.037,0x27334a)
   box(0,.004,-.133,.341,.345,.203,.028,0xf6a331)
   box(0,.146,-.121,.367,.087,.238,.021,0x32384e)
   box(0,.154,-.135,.361,.046,.224,.012,0xfac33b)
   box(0,-.111,-.235,.318,.022,.006,.001,0xffedc6)
   for(let i=-1;i<=1;i++)box(.043*i,.015,-.236,.025,.073-.013*Math.abs(i),.012,.004,0x27334a).rotation.z=-.411
   for(const s of [-1,1]){
      box(s*.114,.072,-.026,.038,.271,.071,.009,0x243047)
      box(s*.114,.169,.006,.041,.066,.128,.008,0x353d56)
   }
 }else{
    box(0,0,0,.075,.036,.006,.003,0x21334d)
    box(-.022,0,.004,.018,.019,.004,.002,0xffbb4d)
    box(.009,.004,.004,.028,.004,.003,.001,0xf6f7fd)
    box(.002,-.006,.004,.015,.002,.003,.001,0xb3cad8)
 }
 caps.set(role,g)
 return g
}
export function belongings(root,rig,mo,fit,role){
 const {driver,profile}=mo,life=driver.life,pieces=new Map()
 const clip=role==='courier'||role==='clerk'?pack(role).clone():null
 if(clip){root.add(clip);clip.name=role==='courier'?'配送箱':'店员工牌'}
 const hands={}
 const sref=mo.source.bones
 for(const s of [-1,1]){
    const hand=rig.map['hand'+s]
    const unbind=Q().setFromUnitVectors(V(0,-1,0),hand.offset.clone().normalize())
    hands['hand'+s]={pos:hand.pos,q:Q(),unbind}
 }
 function before(dt,s,lod){
    const wet=s.umbrella>0?rainAmount(s,profile):0
    const bunch=!wet&&s.bouquet?bouquetKind(s):0
    if(life.bouquet&&!bunch){life.bouquet.dispose();life.bouquet=null}
    if(wet){
        const rain=life.rain??=new RainHold(root,profile,null,lod,false)
        rain.progress=wet
    }else{
        if(life.rain){life.rain.dispose();life.rain=null}
        if(bunch){
            const b=life.bouquet??=new Bouquet(root,bunch,profile,lod,false)
            b.replace(bunch);b.advance(dt,s)
        }
    }
 }
 const scale=V(),offset=V(),inv=Q(),rot=Q()
 function after(s,lod,shadow){
    if(clip){
       const chest=rig.map.chest
       clip.quaternion.copy(chest.q)
       clip.scale.setScalar(fit.t)
       const courier=role==='courier'
       const z=courier?-.147*fit.spec.unit/fit.source.unit:.152
       const p=offset.set(courier?0:-.079,courier?-.029:-.009,z)
       clip.position.copy(p.multiplyScalar(fit.t).applyQuaternion(chest.q)).add(chest.pos)
       clip.visible=lod<2||courier
    }
    for(const mesh of pieces.values())mesh.visible=false
    // Only a displayed grip can read the auxiliary source matrices. A
    // disappearing item has already been hidden above, including at a cut.
    if(!life.rain&&!life.bouquet&&
       (lod===2||!life.phone&&!life.drink&&!life.hands[0]?.prop&&!life.hands[1]?.prop))return
    const night=s.night??0
    for(const k in hands)hands[k].q.copy(rig.map[k].q).multiply(hands[k].unbind)
    if(life.rain)life.rain.follow(hands['hand'+life.rain.sign],lod,night,shadow)
    if(life.bouquet)life.bouquet.follow(hands,lod,night,shadow)
    if(lod===2)return
    for(const key of ['phone','cup','rag','ticket','mug']){
       const b=sref[key]
       if(!b)continue
       scale.setFromMatrixScale(b.matrix)
       if(!(scale.x>.014))continue
       let item=pieces.get(key)
       if(!item){
          item=key==='phone'?mobile(profile):handProp(key)
          pieces.set(key,item);root.add(item)
       }
       const grip=life.hands.find(h=>h?.prop===key)
       const side=grip?.s??(key==='phone'?life.phone?.side:life.drink?.side)??life.sign
       const palm=sref['hand'+side],here=hands['hand'+side]
       inv.copy(palm.q).invert()
       offset.copy(b.pos).sub(palm.pos).applyQuaternion(inv).multiplyScalar(fit.t)
       item.position.copy(here.pos).add(offset.applyQuaternion(here.q))
       rot.copy(here.q).multiply(inv).multiply(b.q)
       item.quaternion.copy(rot)
       item.scale.copy(scale).multiplyScalar(fit.t)
       item.castShadow=shadow;item.visible=true
    }
 }
 function dispose(){
   for(const [key,item] of pieces){
      if(key!=='phone')item.geometry.dispose()
      item.material.dispose();item.removeFromParent()
   }
   pieces.clear();life.rain?.dispose();life.bouquet?.dispose()
   life.rain=life.bouquet=null
 }
 return {before,after,dispose}
}
