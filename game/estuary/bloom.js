import {avenues} from './avenues.js'
import {pine} from './joining/cedar.js'
import {trees as fringeTrees} from './joining/lots.js'
import {curbGrade} from './periphery.js'
import {fruiting} from './west/orchard.js'
import {treeOnLine} from './rail.js'
import {Color} from 'three'
import {drawCrown} from '../actors/research/canopy/index.js'
import {Build,seeded,TAU,PI,foot} from '../library/kit.js'
import {palm} from '../library/grove.js'
import {species,cookTree} from '../pipeline/botany.js'
import {leafSurface} from '../pipeline/sprigs.js'
import {sapwood} from '../actors/research/foliage/bark.js'
import {drawing,ground,avenue,overInlet} from './plan.js'
function framePit(b,p){
 const {x,y,z,yaw,size}=p
 if(y>.1||z<-491||p.t==='pine')return
 const q=b.at(x,y,z,0),r=Math.max(.432,Math.min(.781,size*.621))
 q.box(0,.015,0,2*r,.053,2*r,0x677371,'metal')
 q.box(0,.041,0,1.735*r,.03,1.735*r,0x655641,'stucco')
 for(const i of [-1,1]){
   q.box(0,.061,i*r,r*2.123,.091,.114,0xe1ded4,'stone')
   q.box(i*r,.061,0,.114,.091,2*r,0xe1ded4,'stone')
 }
 for(let i=-3;i<=3;i++){
    const j=Math.abs(i)<2
    for(const k of [-1,1])q.box(i*r*.223,.069,k*(j?.604:.44)*r,.039,.038,(j?.434:.828)*r,0x363749,'metal')
 }
 if(y<.04&&p.flag%3===0){
   const r=seeded(p.flag*53+23)
   for(let i=0;i<9;i++){
     const a=i*2.397,b=.526+r()*.13
     q.put('frond',Math.cos(a)*b,.166,Math.sin(a)*b,.63,.182+r()*.22,.498,r.pick([0x589555,0x609c34,0xabc956]),'green',0,a,.06)
     if(i%3)q.put('globe',Math.cos(a)*b,.335,Math.sin(a)*b,.116,.091,.118,r.pick([0xff885e,0xff426d,0xffd143,0xffffff]),'lit')
   }
 }
 foot(q,0,0,r*3.65,r*3.65,1,.046)
}
function tree(b,p,lod){
 if(fruiting(b,p,lod))return
 const {x,y,z,kind,seed,size,yaw,tint,t}=p
 if(p.small){
   const q=b.at(x,y,z)
   q.rod(0,.202,0,.602,.394,0xf6e4d6,'stone',0,0,true)
   q.rod(0,.408,0,.616,.091,0xdb9554,'coat',0,0,true)
   for(let i=0;i<8;i++){
     const u=q.at(0,.472,0,i*.7854)
     u.put('frond',0,.129,.39,.531,.48,.397,i%2?0x5ea542:0x459057,'green',0,.133,-.161)
     if(lod<2)u.put('frond',0,.341,.418,.192,.191,.208,i%3?0xff6496:0xffc768,'paint')
   }
   return
 }
 if(t==='palm'){
   palm(b.at(x,y,z),{size,seed:p.flag,height:7.962*size,lean:.088,blocking:false,contact:false})
 }else if(t==='pine')pine(b,p,lod)
 else if(lod===2)drawCrown(b,p)
 else{
   const {bark,leaves,spec}=cookTree(kind,seed,lod?2:0)
   b.put(bark,x,y,z,size,size,size,spec.pink?0xc19a8a:0xd1b697,sapwood(spec.pink),0,yaw)
   b.put(leaves,x,y,z,size,size,size,tint,leafSurface(),0,yaw)
 }
 if(p.avenue&&lod<2)avenues.treeBase(b,p,lod)
 else if(!lod&&!p.lawn)framePit(b,p)
}
export function* avenueTrees(town){
 const map=new Map(),L=47
 let i=0,j=0
 town.inletTrees=[]
 for(const [X,Z,r,t]of drawing.trees.concat(fringeTrees)){
    const z=X===1119.17&&Z===-59.7?-58.95:X===99.14&&Z===-83.1?-80.17:X===532&&Z===11?4.93:X===-631.77&&Z===-226.94?-231.84:X===-641.86&&Z===-229.23?-230.77:Z
    const x=X===1119.17&&Z===-59.7?1116.2:X===-686.54&&Z===-187.97?-682.94:X===71.25&&z===-63.79?63.13:X===532&&Z===11?533.51:X
    i++
    if(treeOnLine(x,z,r)||overInlet(x,z,1.423)||avenue(x,z,.34)||Math.hypot(x-400.21,z+63.09)<.3||Math.hypot(x-384.79,z-26.14)<.3)continue
    const rand=seeded(9121+i*271)
    const kind=t==='pink'?'cherry':t==='pine'?'pine':t==='palm'?'palm':rand()<.537?'elm':rand()<.926?'camphor':'golden'
    const base=species[kind]
    const seed=kind==='elm'||kind==='camphor'?(i%5<2?1:0):0
    const size=Math.max(.713,Math.min(kind==='palm'?1.37:1.644,r/(base?.radius??2.45)*(.865+.161*rand())))
    const lawn=i>drawing.trees.length,y=lawn?curbGrade(x,z)-.019:ground(x,z)-.009
    const tint=kind==='cherry'?new Color().setRGB(1.28,.279+.414*rand(),.733+.35*rand()):new Color().setRGB(.97+.243*rand(),1.078+.28*rand(),.808+.249*rand())
    const p={x,y,z,kind,t,lawn,small:X===532&&Z===-6,seed,size,tint,yaw:rand()*TAU,flag:i}
    avenues.trees(p)
    const w=p.small?.81:(base?.dbh||.348)*1.18*p.size
    town.contacts.push({x,y,z,id:'tree',species:kind,yaw:0,w,d:w,h:p.small?.68:size*3.561})
    town.inletTrees.push(p)
    const a=Math.floor(x/L),c=Math.floor(z/L),key=a+c*1024
    if(!map.has(key))map.set(key,{x:(a+.5)*L,z:(c+.5)*L,trees:[]})
    map.get(key).trees.push(p)
 }
 for(const {x,z,trees}of map.values()){
    const id='两岸 · 行道林 '+x+'/'+z
    const make=lod=>{
       const b=new Build()
       for(const p of trees)tree(b,p,lod)
       const a=b.finish({name:id})
       if(lod===2)a.root.traverse(o=>{if(o.isMesh)o.userData.skipTide=true})
       return a
    }
    town.cells.add({id,x,z,y:curbGrade(x,z)+4.8,radius:L*.776+4.97,base:2,
       high:33,mid:132,reach:641,make})
    if(++j%152===0)yield [60,'种下街树和花林']
 }
}
