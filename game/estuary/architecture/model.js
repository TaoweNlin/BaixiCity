import profiles from '../profiles.json' with {type:'json'}
import {Skin,normalize,facade} from '../shell.js'
import {dimension,pointInRing} from '../plan.js'
import {seeded} from '../../library/kit.js'
import {MeshStandardMaterial} from 'three'
function loop(flat){
 const path=[]
 for(let i=0;i<flat.length;i+=2)path.push([flat[i]*.01,flat[i+1]*.01])
 return normalize(path)
}
export function shape(ring){return {p:loop(ring[0]),holes:ring.slice(1).map(loop)}}
const cache=new Map()
export function survey(h){
 const id=h.id
 if(!cache.has(id)){
    const a=profiles[id]
    let last=0,bottom=0
    const levels=a.stages.map(([f,y,outline],j)=>{
       const q=outline?shape(outline):{p:normalize(h.outline),holes:h.holes}
       const t={...q,j,r:dimension(q.p),lo:bottom,hi:y,start:last,qty:f-last,step:(y-bottom)/(f-last)}
       last=f;bottom=y
       return t
    })
    cache.set(id,{...a,h,levels})
 }
 return cache.get(id)
}
export function inside(t,x,z){
 return pointInRing(x,z,t.p)&&!t.holes.some(g=>pointInRing(x,z,g))
}
const clear=0xf9fbff,cream=0xffeed8,lavender=0xe8eaff,turq=0x00c5c6,orange=0xff7039,blueberry=0x3361d8
const palettes={
 NW:[[clear,cream,0xb9e2ed],[0x185cba,0x0989dd,0x347ece,0x33bccc],[0xff9561,0x099ee4,0xff5a8a,0x28c8cf,0xffba31],[0x103663,0x235882,0x1e3475]],
 DY:[[clear,cream,0xffe6e9,lavender],[0x138ecf,0x317ac0,0x5694c8,0x3bb8d6],[0xf95684,orange,0xffbc2f,0x08b6ce,0xfe67ab],[0x273766,0x29356d,0x475286]],
 BF:[[cream,0xfff3ee,clear,0xffe7c7],[0x048fbd,0x2378ae,0x48b5b2],[turq,orange,0xf14c57,0x2268dd,0xfba936],[0x246576,0x344f65,0x32578a]],
 BL:[[clear,lavender,0xf7f2e4,0xd2e7e4],[0x4871d1,0x228be8,0x3097b9],[0x7b6de6,0x5eb97d,0x36b1db,0xec9d2e,0xf36c65],[0x224369,0x426477,0x554273]],
 QS:[[0xfbeacc,0xf5f1df,cream,0xffd7bf,0xe7e8ed],[0x459ca2,0x6b9ac9,0x3b928d],[0xe0654c,0x57ab78,0x5c899a,0xb35a39,0xe0a849],[0x345753,0x524345,0x424769]],
 YG:[[0xf3f1e8,0xd8e2ee,clear,0xc6dadd],[0x3262ab,0x2d9fcc,0x5ca69d],[0xfbb52b,0x08c0b8,0x4765d8,0xe66b53],[0x1a4860,0x325a80,0x263d5d]],
 JG:[[clear,0xd5e8e9,0xbccfdf,0xf8e6dc],[0x367dab,0x2389c5,0x0c69bf],[0xff8b25,0x027de3,0x26aeba,0xf7c42e,0xe64e3e],[0x1b385a,0x275973,0x335a7a]]
}
export const dark=0x1a345f,milk=0xf6faf7,green=0x54a45a,amber=0xffad54
export function colors(profile){
 const {h,k,seed}=profile
 const r=seeded(seed),[neutrals,windows,vivid,structure]=palettes[h.zone]
 const porcelain=r.pick(neutrals),glass=r.pick(windows),accent=r.pick(vivid),navy=r.pick(structure)
 const wood=r.pick([0xb56635,0xda9e67,0xd28056,0xecc694])
 const bold=k==='crystal'||k==='spinnaker'
 const clad=r()<.324&&!bold?navy:porcelain
 const roof=h.roof==='green'?r.pick([0x76a775,0x7aad6b,0x72ba8b]):r.pick([0xc8d1dc,0xb1bac5,0xdbe7f1,0x929eb8])
 return {accent,glass,navy,porcelain,clad,wood,roof,light:r()<.56?0xffedb1:0xbcefff}
}
export function page(b){
 const layers=new Map()
 const part=(c,m='coat')=>{
    const id=c+'/'+(m.id??m)
    if(!layers.has(id))layers.set(id,{s:new Skin(),c,m})
    return layers.get(id).s
 }
 const merge=(src,c,m)=>{
    const s=part(c,m),base=s.p.length/3
    for(const key of ['p','n','uv'])s[key].push(...src[key])
    for(const k of src.ix)s.ix.push(base+k)
 }
 function cap(t,y,col,mat,flip=false){part(col,mat).lid(t.p,y,t.holes,flip)}
 function solid(t,y,H,c,m){part(c,m).mass(t.p,y,H,t.holes,false,true)}
 function facing(t,y,H,c,m,space=.016){
    for(const [l,outline]of [t.p,...t.holes].entries()){
       let a=outline.at(-1)
       for(const C of outline){
          const len=Math.hypot(a[0]-C[0],a[1]-C[1])
          if(len>.0001){
             const u=(a[1]-C[1])/len*space*(l?-1:1),v=(C[0]-a[0])/len*space*(l?-1:1)
             part(c,m).panel(a[0]+u,y,a[1]+v,C[0]+u,y+H,C[1]+v,l>0)
          }
          a=C
       }
    }
 }
 function flush(){
   for(const {s,c,m}of layers.values()){
     if(s.ix.length<3)continue
     const g=s.geometry();g.computeVertexNormals()
     b.put(g,0,0,0,1,1,1,c,m)
   }
 }
 return {part,merge,cap,solid,facing,flush}
}
export function perimeter(b,t,visit,minimum=.12){
 const points=t.p
 for(let k=0;k<points.length;k++){
    const a=points[k],c=points[(k+1)%points.length],L=Math.hypot(c[0]-a[0],c[1]-a[1])
    if(L<minimum)continue
    const ux=(c[0]-a[0])/L,uz=(c[1]-a[1])/L
    visit(facade(b,a,c),L,k,a,c,ux,uz)
 }
}
export function optionalTier(h,fn){for(const q of survey(h).levels)fn(q)}
