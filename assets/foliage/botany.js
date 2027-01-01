/* Tree skeletons are deterministic in metres. Building the scaffold never
 * consumes random numbers in the baker, so every LOD shares the same forks.
 * Branch origins are sampled on their parents, including on curved limbs. */
import * as T from 'three'
import {TAU,seeded} from '../street/kit.js'
import {limbBuilder,buildLimb,oldCuts} from './limbs.js'
import {crownField,solidBlade,shootCard,rosette} from './crowns.js'
const V=(...p)=>new T.Vector3(...p)
const up=V(0,1,0),east=V(1,0,0)
const radial=(a,s,h=0)=>V(s*Math.cos(a),h,s*Math.sin(a))
const range=(r,a,b)=>a+r()*(b-a)
export const species=Object.freeze({
 elm:{height:8.041,radius:1.745,dbh:.284,limbs:15,bottom:2.356,curl:.11},
 golden:{height:7.42,radius:1.5,dbh:.291,limbs:14,bottom:2.41,curl:.17},
 cherry:{height:6.314,radius:2.156,dbh:.405,limbs:13,bottom:2.22,curl:.44,pink:true},
 camphor:{height:7.395,radius:2.328,dbh:.344,limbs:17,bottom:2.56,curl:.09},
 weeping:{height:6.669,radius:2.99,dbh:.585,limbs:14,bottom:1.332,curl:.98,pink:true,old:true}
})
const skeletons=new Map(),cooked=new Map()
function curve3(points){return new T.CatmullRomCurve3(points,false,'centripetal')}
export function scaffold(id='elm',seed=1){
 const spec=species[id]||species.elm
 const key=id+'.'+seed
 if(skeletons.has(key))return skeletons.get(key)
 const r=seeded(19971+seed*91857),{height:H,radius:R,dbh,limbs,bottom,curl,pink,old}=spec
 const a=TAU*r(),lean=r()*.43-.127
 const x=lean*(pink?1.8:.68),z=r()*.325-.16
 const spine=old?[V(0,-.14,0),V(.25,.31,-.013),V(.61,.86,.178),V(.91,1.58,-.073),V(.257,2.13,-.25),V(-.381,2.811,-.421),V(-.884,3.76,-.321),V(-.652,4.563,-.641),V(-.15,H-.39,-.8)]:
   [V(0,-.107,0),V(x*.182,.284,z*.179),V(.52*x,1.318,z),V(x*.717,bottom,z*1.164),
    V(x*.533+.113,H*.49,z-.083),V(x+.031,H*.689,z+.135),V(x*1.409-.06,H*.811,z*1.267-.17),V(x*1.25,H-.555,z*2.647)]
 const stem=curve3(spine),wood=[],tips=[]
 const add=limbBuilder(wood)
 add(stem,dbh*.546,.021,0,.14)
 if(!old)wood[0].flares=[]
 for(let i=0;i<7;i++){
   const a=i*TAU/7+.24*r()
   const span=.819+.18*r()
   if(!old){
    // These anchoring roots are continuous ribs on the first trunk rings.
    // A planted street tree only has 35 cm of exposed soil around it.
    const power=.5+.5*Math.sin(a*3.791+seed*2.071)
    const curl=.5+.5*Math.sin(seed*.932+a*4.231)
    wood[0].flares.push({a,width:.119+.097*curl,haul:.076+.085*power,height:.104+.186*curl,
      twist:.238*Math.sin(a*2.842+seed),phase:seed+a*5.451})
    continue
   }
   const reach=dbh*1.56,v=radial(a,reach*span,-.019)
   const socket=.073+.064*(.5+.5*Math.sin(i*2.143+seed))
   const source=stem.getPoint(socket)
   const shank=source.clone().lerp(v,.541).add(radial(a+1.57,.046*Math.sin(a*3),.014))
   const shoulder=source.clone().lerp(v,.844).add(radial(a+1.571,.033*Math.sin(a*4.371)))
   shoulder.y=.131
   const root=add(curve3([source,shank,shoulder,v,v.clone().multiplyScalar(1.216).setY(-.128)]),
     dbh*(.187+.077*(.5+.5*Math.cos(a*3.428))),.012,4,.128,stem,socket)
   if(i%3!==2){
     const knot=root.getPoint(.394),turn=i%2?.457:-.671
     const fork=radial(a+turn,reach*.965,-.033)
     const bend=knot.clone().lerp(fork,.68);bend.y=.06
     add(curve3([knot,bend,fork]),dbh*.091,.004,4,.14,root,.394)
   }
 }
 const start=(bottom+.092)/(H-.56)
 for(let i=0;i<limbs;i++){
  const f=i/(limbs-1),u=start+(1-start)*(.016+r()*.045+f*.903)
  const stemT=stem.getUtoTmapping(Math.min(.987,u))
  const base=stem.getPoint(stemT)
  const angle=a+2.39996*i+(r()-.5)*.527
  const strength=(1-f*.66)
  const w=R*(.716+r()*.327)*Math.sqrt(1.029-f**2.49)
  const rise=.76+.53*r()+.35*(1-f)-curl*.16
  const end=base.clone().add(radial(angle,w,rise))
  if(pink)end.y-=.202*w-.34
  const sideways=(r()-.5)*.556
  const mid=base.clone().lerp(end,.46).add(radial(angle+1.571,sideways,.078+r()*.243))
  const shank=base.clone().lerp(mid,.433).add(radial(angle-.86,.041,.077))
  const outer=mid.clone().lerp(end,.647).add(radial(angle-1.571,sideways*.865,r()*.256-.046))
  const radius=dbh*(pink?.211:.193)*strength
  const main=add(curve3([base,shank,mid,outer,end]),radius,.008,1,.088,stem,stemT)
  const N=pink?7:6
  for(let j=0;j<N;j++){
   const f2=(j+.114+.786*r())/N,k=main.getPoint(.273+.727*f2)
   const flip=(j%2?1:-1)
   const az=angle+(j===N-1?(r()-.5)*.571:flip*(.571+r()*.849))
   const l=range(r,.527,.957)*(old?1.34:pink?1.08:.935)*(1.034-.23*f)
   const ascend=.334+r()*.768-curl*.623
   const tip=k.clone().add(radial(az,l,ascend))
   const kn=k.clone().lerp(tip,.612).add(radial(az+1.57,r()*.34-.197,.085+curl*.229))
   const second=add(curve3([k,kn,tip]),Math.max(.008,radius*.428*(1-.529*f2)),.0037,2,.034,main,.273+.727*f2)
   const shoots=pink?8:7
   for(let b=0;b<shoots;b++){
    const t=(b+.364+r()*.626)/shoots,pt=second.getPoint(.209+.79*t)
    const q=az+(b===shoots-1?0:(b%2?-1:1)*(.618+r()*1.06))
    const y=range(r,-.071,.547)-curl*(.107+r()*.525)
    const len=(.378+r()*.421)*(old?1.178:1)
    const target=pt.clone().add(radial(q,len,y))
    if(!old)target.y=Math.max(target.y,2.765+.136*r())
    const p1=pt.clone().lerp(target,.544).add(radial(q-1.571,r()*.135-.071,.096+r()*.153))
    const prev=tip.clone().sub(mid)
    const shot=curve3([pt,p1,target])
    tips.push({arm:i,path:shot,az:q,t:target,phase:r()*TAU,center:tip,outer:prev,
     seed:Math.floor(r()*21467799),weight:.676+.31*f+.291*t,rad:range(r,.78,1.166),f,tip})
   }
  }
 }
 // Baking crown density into each shoot is stable under camera motion.
 // Combined with the sun's shadow it distinguishes the canopy interior
 // from the protruding clusters on the sunward surface.
 for(const p of tips){
  let shade=0
  for(const t of tips){
   const hh=t.t.y-p.t.y
   if(hh<-.22||hh>2.68)continue
   const dx=t.t.x-p.t.x,dz=t.t.z-p.t.z
   const d=dx*dx+dz*dz+.28*hh*hh
   if(d<1.84)shade+=(1-d/1.84)**2
  }
  p.ambient=pink?.737+.443*Math.exp(-shade*.0482):.633+.62*Math.exp(-shade*.0514)
 }
 crownField(tips)
 const out={wood,tips,spec}
 skeletons.set(key,out)
 return out
}
export class PlantMesh{
 constructor(){this.P=[];this.N=[];this.U=[];this.C=[];this.F=[]}
 point(v,n,u,t,r,g,b){
  this.P.push(v.x,v.y,v.z);this.N.push(n.x*127,n.y*127,n.z*127)
  this.U.push(u,t);this.C.push(Math.min(255,Math.max(0,255*r)),Math.min(255,Math.max(0,g*255)),Math.min(255,Math.max(0,b*255)))
 }
 toGeo(name,foliage=false){
  const g=new T.BufferGeometry();g.name=name
  g.setAttribute('position',new T.Float32BufferAttribute(this.P,3))
  g.setAttribute('normal',new T.Int8BufferAttribute(this.N,3,true))
  const uv=foliage?new T.Uint16BufferAttribute(this.U.map(u=>u*65535+.5),2,true):new T.Float32BufferAttribute(this.U,2)
  g.setAttribute('uv',uv)
  g.setAttribute('color',new T.Uint8BufferAttribute(this.C,3,true))
  g.setIndex(this.F);g.computeBoundingSphere();g.boundingSphere.radius+=.14
  return g
 }
}
const z=V(),w=V(),uvN=V(),tubeNormal=V()
const petioleForm=Array.from({length:3},(_,i)=>[Math.cos(i*TAU/3),Math.sin(i*TAU/3)])
function petiole(dst,v,o,dir,width){
 const k=dst.P.length/3
 const crossDir=w.crossVectors(dir,Math.abs(dir.y)<.93?up:east).normalize()
 const x=uvN.crossVectors(crossDir,dir).normalize()
 // An enclosed taper keeps a twig visible from below without forcing
 // double-sided rendering of the entire bark and trunk batch.
 const tint=.834
 for(let i=0;i<3;i++){
   const [a,b]=petioleForm[i]
   tubeNormal.copy(crossDir).multiplyScalar(a).addScaledVector(x,b)
   dst.point(z.copy(v).addScaledVector(tubeNormal,width*1.541),tubeNormal,i*.016,.04,tint,tint,tint)
 }
 dst.point(z.copy(o).addScaledVector(dir,width*1.16),x,.014,.14,tint,tint,tint)
 dst.F.push(k+1,k,k+3,k+2,k+1,k+3,k,k+2,k+3)
}
const pigment={
 elm:[[.131,.308,.073],[.178,.368,.082],[.211,.383,.095],[.081,.238,.079],[.312,.457,.106],[.132,.279,.063]],
 camphor:[[.069,.294,.069],[.138,.341,.079],[.171,.356,.06],[.083,.232,.057],[.255,.423,.082]],
 golden:[[.803,.449,.049],[.649,.496,.062],[.911,.677,.149],[.877,.319,.024]],
 cherry:[[1,.668,.713],[.971,.529,.632],[1,.793,.774],[.927,.598,.748],[.898,.668,.864],[1,.718,.847]],
 shadeLeaf:[[.161,.234,.128],[.197,.249,.169],[.179,.219,.127]]
}
function dress(dst,stick,tip,spec,kind,lod){
 const {path,az,phase}=tip,{pink,old}=spec
 const r=seeded(tip.seed)
 const palette=pigment[pink?'cherry':kind]||pigment.elm
 const turn=(r()-.5)*.6
 const a=V(),d=V(),b=V(),normal=V()
 const orient=(q,rise,roll)=>{
  d.set(Math.cos(q),rise,Math.sin(q)).normalize()
  b.crossVectors(d,up).normalize().applyAxisAngle(d,roll)
  normal.crossVectors(b,d).normalize()
 }
 const tint=tip.weight*range(r,.863,1.147)*tip.ambient
 const count=lod===2?1:lod===1?4:7
 const cluster=V(),out=V(),origin=V(),visor=V(),around=V()
 const previous=lod===1?path.getPoint(0):null
 const spine=!lod?[path.getPoint(0),path.getPoint(.5),tip.t]:null
 for(let j=0;j<count;j++){
   const f=(j+.46+r()*.54)/count
   const at=.066+.934*f
   const v=spine?(at<.5?a.lerpVectors(spine[0],spine[1],at*2):a.lerpVectors(spine[1],spine[2],at*2-1)):path.getPoint(at,a)
   const sign=(j&1)?1:-1
   const q=az+turn+sign*range(r,.594,1.45)*((j===count-1)?.425:1)
   const upper=range(r,-.285,.675)-spec.curl*f*.758
   const roll=(r()-.5)*2.35+.211*Math.cos(phase+j)
   orient(q,upper,roll)
   const fade=tint*(.894+.182*f)*(.821+.241*r())
   if(lod===1&&!pink){
     // Two offset, folded leaves on a continuous taper. No dense spray
     // textures up close on the economy quality setting.
     out.subVectors(v,previous).normalize()
     petiole(stick,previous,v,out,.0061-.0039*f)
     previous.copy(v)
     for(let i=0;i<2;i++){
       const len=(.162+.089*r())*tip.rad
       orient(q+(i?1:-1)*(.273+r()*.84),upper+.614*(r()-.5),roll+(r()-.5)*1.039)
       solidBlade(dst,tip,v,d,b,normal,-.303*r(),len,len*(.516+.177*r()),r.pick(palette),fade*(.93+r()*.217),1)
     }
     continue
   }
   if(lod===1&&pink){
     // The reduced crown still has individual cupped blossoms. A five-sided
     // hull samples the same pollen and petal masks as the full geometry.
     // Roots of successive pairs double as segments of the supporting twig.
     out.subVectors(v,previous).normalize()
     petiole(stick,previous,v,out,.005-.0027*f)
     previous.copy(v)
     const reach=tip.rad*(.117+.107*r())
     cluster.copy(v).addScaledVector(d,reach).addScaledVector(normal,-.1*r())
     out.subVectors(cluster,v).normalize()
     petiole(stick,v,cluster,out,.0029)
     for(let i=0;i<2;i++){
       visor.copy(normal).multiplyScalar((i?1:-1)*(.44+.66*r()))
          .addScaledVector(d,.095+r()).addScaledVector(b,(r()-.5)*1.744)
       visor.y-=.253+.786*r()
       visor.normalize()
       const scale=(.0644+.0367*r())*tip.rad
       rosette(dst,tip,i?v:cluster,d,visor,scale,r.pick(palette),fade*(.93+.144*r()),phase+r()*TAU,r()*4|0,false,lod)
     }
     continue
   }
   if(lod){
     const size=tip.rad*(lod===2?.962:.659)
     shootCard(dst,tip,v,d,b,normal,-.17,(pink?12:8)+(r()*4|0),size,size*(.924+r()*.179),r.pick(palette),fade*1.083,lod)
     continue
   }
   const L=(.104+.072*r())*tip.rad
   const mainColor=r.pick(palette)
   if(pink){
     // Three dimensional corymbs, each with two or three separate heads.
     // An irregular outer falloff replaces the four straight edges of a
     // cluster billboard. No near flower uses an alpha-cut card.
     if(j===0||j===3&&tip.seed%3===1){
       solidBlade(dst,tip,v,d,b,normal,-.217,L*.542,L*.245,r.pick(pigment.shadeLeaf),fade*.682)
     }
     const distance=.054+.111*r()
     origin.copy(v).addScaledVector(d,distance).addScaledVector(normal,-.028-.041*r())
     out.subVectors(origin,v).normalize()
     petiole(stick,v,origin,out,.0021)
     const flowers=(j%3===1||r()>.68)?3:2
     const rot=phase+j*2.3967+.982*r(),radius=(.0384+.0212*r())*tip.rad
     for(let i=0;i<flowers;i++){
       const turn=rot+TAU*(i+.241*r())/flowers
       const inclination=range(r,-.386,.846),co=Math.cos(turn),si=Math.sin(turn)
       around.copy(b).multiplyScalar(co).addScaledVector(normal,si).addScaledVector(d,inclination).normalize()
       cluster.copy(origin).addScaledVector(around,range(r,.061,.124)).addScaledVector(d,.026+.054*r())
       cluster.y-=.024+.033*r()
       out.subVectors(cluster,origin).normalize()
       petiole(stick,origin,cluster,out,.00124)
       visor.copy(around).addScaledVector(d,.391+r()*.776).addScaledVector(b,(r()-.5)*.823)
       visor.y-=.392+r()*.76
       visor.normalize()
       const size=radius*(.836+.334*r())
       const exposed=i===0&&(j===6||j===4||j===1)
       rosette(dst,tip,cluster,d,visor,size,r.pick(palette),fade*range(r,.836,1.038),turn+r()*2.2,r()*4|0,exposed,0)
     }
     continue
   }
   // Each near leafy spur carries a pair of 3-D blades. A staggered third
   // often turns back toward the light instead of sharing the same plane.
   const stem=(.091+r()*.124)*tip.rad
   origin.copy(v).addScaledVector(d,stem)
   petiole(stick,v,origin,d,.0025)
   if(j!==2&&j!==5)solidBlade(dst,tip,v,d,b,normal,-.311*r(),L*1.124,L*(.55+.214*r()),mainColor,fade)
   for(let i=0;i<2;i++){
     orient(q+(i?1:-1)*(.321+r()*.843),upper+.691*(r()-.5),roll+1.052*(r()-.5))
     const size=L*(.947+.373*r())
     solidBlade(dst,tip,origin,d,b,normal,-.303*r(),size,size*(.483+.185*r()),r.pick(palette),fade*(.93+r()*.216))
   }
 }
}
export function cookTree(kind='elm',seed=1,lod=0){
 const id=kind==='gold'?'golden':kind==='tea'?'camphor':kind
 const tag=id+'.'+seed+'.'+lod
 if(cooked.has(tag))return cooked.get(tag)
 const {wood,tips,spec}=scaffold(id,seed)
 const stick=new PlantMesh(),blade=new PlantMesh()
 for(const item of wood){
   if((item.rank===4&&lod===2)||(item.rank===2&&lod===2))continue
   buildLimb(stick,item,lod)
 }
 if(!lod)oldCuts(stick,wood[0],seed)
 for(const [i,tip] of tips.entries()){
   if(lod===2&&i%2===1)continue
   if(!lod)buildLimb(stick,{path:tip.path,r0:.0054,r1:.00129,rank:3,swelling:0},lod)
   dress(blade,stick,tip,spec,id,lod)
 }
 const bark=stick.toGeo('branch/'+tag)
 const leaves=blade.toGeo('crown/'+tag,true)
 return registerTree(id,seed,lod,bark,leaves,tips.length)
}
function registerTree(id,seed,lod,bark,leaves,shoots,prepared){
 const tag=id+'.'+seed+'.'+lod,spec=species[id]
 for(const [g,part] of [[bark,'bark'],[leaves,'leaves']]){
  const selector={id,seed,lod,part,radius:id==='weeping'?7.48:6.428,resolve:level=>cookTree(id,seed,level)[part]}
  Object.defineProperty(g,'afGrowth',{value:selector,enumerable:false})
  // Breeze is applied in world metres. Its analytic displacement is below
  // 0.106 m, including flutter. Keep an extra margin for snapped cascades
  // and f32 plane transforms. The second sun split starts at level 1.
  if(lod<2)g.afIndexRanges={padding:.18,mask:lod===0?3:7,compactInstances:true,prepared:prepared?.[part]?.ranges}
 }
 const result={bark,leaves,spec,counts:{triangles:(bark.index.count+leaves.index.count)/3,shoots}}
 cooked.set(tag,result)
 return result
}

// Positions and compact per-vertex data move once, by transfer. Do not
// regenerate geometry or run a second bounding-volume fit on the main thread.
export function bakeTreePacket(id,seed,lod,prepareRanges){
 const {bark,leaves,counts}=cookTree(id,seed,lod),transfer=[]
 function take(g){
  const data={name:g.name,sphere:[...g.boundingSphere.center.toArray(),g.boundingSphere.radius],
    attrs:[g.attributes.position.array,g.attributes.normal.array,g.attributes.uv.array,g.attributes.color.array,g.index.array]}
  for(const a of data.attrs)transfer.push(a.buffer)
  if(prepareRanges&&g.afIndexRanges){
     data.ranges=prepareRanges(g)
     transfer.push(data.ranges.boxes.buffer)
  }
  return data
 }
 return {packet:{id,seed,lod,shoots:counts.shoots,bark:take(bark),leaves:take(leaves)},transfer}
}
export function installTree({id,seed,lod,shoots,bark,leaves}){
 const tag=id+'.'+seed+'.'+lod
 if(cooked.has(tag))return null
 function accept({attrs,sphere,name}){
  const g=new T.BufferGeometry(),[p,n,u,c,idx]=attrs
  g.name=name
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('normal',new T.BufferAttribute(n,3,true))
  g.setAttribute('uv',new T.BufferAttribute(u,2,u instanceof Uint16Array))
  g.setAttribute('color',new T.BufferAttribute(c,3,true))
  g.setIndex(new T.BufferAttribute(idx,1))
  g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(sphere),sphere[3])
  return g
 }
 return registerTree(id,seed,lod,accept(bark),accept(leaves),shoots,{bark,leaves})
}
