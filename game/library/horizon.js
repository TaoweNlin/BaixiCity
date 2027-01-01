import * as T from 'three'
import {PI} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {glowTube,channelLetters} from './letters.js'
import {buildPodium,podiumKinds} from '../shops/research/podium/index.js'
import {condenser} from './architecture.js'
const frost=0xe8e4d7,navy=0x213341,steel=0x5d6978,bronze=0xbc8154
const palette=[
 [0x478395,0xb9ced4,0x172f43,0x55f1ff],
 [0x5c6278,0xcf9569,0x372d42,0xffb066],
 [0x3f6389,0xc3d3e5,0x253357,0xc5e1ff],
 [0x4d7079,0x4d987f,0x293c3f,0x85ffbd],
 [0x626f91,0xd7d9be,0x272d44,0xff826a],
 [0x64899d,0xd6b77d,0x403d49,0xf8dfaa]
]
// All tower types share the same metre-based portal and the same shader.
// Upper profiles are parametrised independently from their street frontage.
export const towerSpecs={
 slip:{name:'云帆双塔',w:29,d:30,h:99},
 loop:{name:'海潮金融',w:34,d:28,h:84},
 step:{name:'青木台',w:38,d:29,h:62},
 arch:{name:'白汐航运',w:32,d:32,h:103}
}
const profile={
 slip:[[.0,1,1,0,0],[.495,.94,1,0,0],[.53,.871,.9,.034,.033],[.955,.67,.82,.104,.075],[1,.653,.78,.094,.074]],
 loop:[[0,.926,1,0,0],[.294,.935,.97,0,.013],[.785,.882,.947,-.059,.081],[1,.783,.858,-.113,.079]],
 step:[[0,1,1,0,0],[.359,1,1,0,0],[.3591,.817,.781,-.073,-.093],[.683,.817,.781,-.073,-.093],[.6831,.543,.593,-.177,-.145],[.972,.543,.593,-.177,-.145],[1,.497,.534,-.177,-.145]],
 arch:[[0,.995,.99,0,0],[.492,.932,.894,0,0],[.852,.883,.836,0,0],[1,.818,.794,0,0]]
}
const bodyCache=new Map()
function edge(i,n,r){
 const count=n+1,k=Math.floor(i/count)%4,a=i%count
 const half=.5-r
 const phi=PI*.5*(1-k-a/n)
 return [half*(k===0||k===1?1:-1)+Math.cos(phi)*r,half*(k===0||k===3?1:-1)+Math.sin(phi)*r]
}
function xform(p,section,kind,phase=0){
 const [y,w,d,x,z]=section
 const turn=(kind==='loop'?.548:kind==='slip'?-.079:0)*y
 const c=Math.cos(turn),s=Math.sin(turn)
 return [p[0]*w*c+p[1]*d*s+x,y+phase,p[1]*d*c-p[0]*w*s+z]
}
function profilePoint(kind,y){
 const a=profile[kind]
 let lo=a[0],hi=a[1]
 for(let i=1;i<a.length;i++){
    hi=a[i];if(hi[0]>=y)break;lo=a[i]
 }
 const u=Math.max(0,Math.min(1,(y-lo[0])/Math.max(1e-6,hi[0]-lo[0])))
 return lo.map((v,i)=>v+(hi[i]-v)*u)
}
function skin(kind,lod,floors,band=false){
 const key=[kind,lod,floors,band].join('/')
 if(bodyCache.has(key))return bodyCache.get(key)
 const g=new T.BufferGeometry(),pos=[],ix=[],uv=[]
 const rad={slip:.108,arch:.18,loop:.352,step:.053}[kind],n=lod===2?4:lod===1?6:9,N=4*(n+1)
 const outline=Array.from({length:N+1},(_,i)=>edge(i,n,rad))
 const u=[0]
 for(let j=1;j<=N;j++)u.push(u[j-1]+Math.hypot(outline[j][0]-outline[j-1][0],outline[j][1]-outline[j-1][1]))
 const columns=kind==='step'?64:kind==='loop'?48:56
 function ring(section,join=false,expand=1){
   const start=pos.length/3
   for(let i=0;i<=N;i++){
     const p=outline[i].map(q=>q*expand)
     const hy=kind==='arch'?.091*Math.pow(Math.max(0,section[0]),6)*p[0]:0
     const p3=xform(p,section,kind,hy)
     pos.push(...p3)
     uv.push(u[i]/u[N]*columns/8,section[0]*floors/5)
     if(i&&join){
       const end=start+i
       ix.push(end-N-2,end-N-1,end,end-N-2,end,end-1)
     }
   }
 }
 if(band){
    const spacing=kind==='loop'?3:kind==='slip'?4:kind==='arch'?6:5
    const stops=new Set([0,1])
    for(let j=spacing;j<floors;j+=spacing)stops.add(j/floors)
    for(const row of profile[kind])if(row[0]>.1&&(kind==='step'||row[0]>.49))stops.add(row[0])
    let last=-1
    for(const f of [...stops].sort((a,b)=>a-b)){
      if(f-last<.09/floors)continue
      last=f
      const a=profilePoint(kind,f),b=a.slice(),c=a.slice()
      b[0]-=.123/floors;c[0]+=.079/floors
      ring(b,false,.984);ring(b,true,1.018);ring(c,true,1.018);ring(c,true,.99)
    }
 }else{
    const frames=kind==='loop'?Array.from({length:12},(_,i)=>profilePoint(kind,i/11)):profile[kind]
    for(const [k,section] of frames.entries())ring(section,k!==0)
    const end=pos.length/3-N-1
    for(let j=1;j<N-1;j++)ix.push(end,end+j,end+j+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 g.name=(band?'浮梁 / ':'幕墙 / ')+key
 bodyCache.set(key,g);return g
}
let glass
function highRise(){
 if(glass)return glass
 // The office pass builds blinds and lit rooms from the facade grid.
 glass=new T.MeshStandardMaterial({roughness:.264,metalness:.299,side:T.DoubleSide})
 glass.name='白汐 / 玻璃幕墙 · 深度窗格';glass.userData.curtain=true
 return glass
}
function podium(t,style,w,d,lod,seed,kind){
 const [glaze,rim,frame,neon]=style
 t.box(0,4.532,0,w-.36,9.063,d-.36,frame,'ribs')
 t.box(0,2.192,0,w+.08,4.769,d+.08,rim,'stone')
 t.solid(0,0,w+.092,d+.092,10.1,0,'tower')
 let retailIndex=0
 for(let side=0;side<4;side++){
   const W=side%2?d:w,D=side%2?w:d
   const a=t.at(0,0,0,side*PI*.5).at(0,0,D*.5)
   // The lobby remains a double-height registration point. Retail wings
   // replace the original curtain wall all the way into the window reveal.
   const key=(seed+kind.length*3)%7
   if(W>19.2&&((side===0&&key!==1&&key!==5)||side===2&&key>1||side===1&&key%2===1||side===3&&key%2===0)){
     const tenant=podiumKinds[(kind.length+seed+retailIndex++)%podiumKinds.length]
     buildPodium(a,{kind:tenant,w:W-.122,h:9.404,lod,seed:seed+side,lights:side===0||side===2})
     continue
   }
   a.box(0,5.689,0,W-.106,6.991,.316,glaze,highRise())
   a.box(0,.337,0,W+.082,.732,.363,frame,'concrete')
   a.box(0,9.232,-.044,W+.742,.532,.771,rim,'metal')
   a.box(0,4.495,.064,W+.287,.751,.527,rim,'ceramic')
   if(lod===2)continue
   a.box(0,4.197,.223,W,.114,.411,neon,glowTube())
   const n=Math.max(3,Math.round(W/4.417))
   for(let i=0;i<=n;i++){
     const x=(i/n-.5)*(W-.344)
     a.box(x,4.623,.155,.383,8.857,.411,rim,finish('facade'))
     if(!lod){
       a.box(x-.116,4.611,.381,.067,8.73,.074,frame,'metal')
       a.box(x,.587,.23,.452,1.209,.46,frame,'stone')
     }
     if(i===n)continue
     const mid=x+(W-.344)*.5/n
     a.box(mid,2.308,.175,(W-.352)/n-.449,3.439,.136,glaze,'glass')
     a.box(mid,2.285,.275,.079,3.561,.117,frame,'metal')
     if(!lod){
       a.box(mid,3.463,.291,W/n-.391,.091,.168,frame,'metal')
       for(const k of [-1,1])a.box(mid+k*.08,1.403,.412,.031,.72,.057,bronze,'brass')
     }
   }
   if(side===0){
     const w0=Math.min(.69*W,12.993)
     a.box(0,4.553,1.478,w0,.319,3.483,frame,'ribs')
     a.box(0,4.499,3.21,w0+.391,.442,.177,rim,'metal')
     a.box(0,4.287,3.316,w0+.129,.039,.101,neon,glowTube())
     const title=towerSpecs[kind].name
     if(!lod)channelLetters(a,title,0,5.916,.77,6.845,1.028,.15,frost)
     for(const s of [-1,1]){
      const x=(w0*.5-.642)*s
      a.rod(x,2.247,2.627,.144,4.499,frame,'metal',0,0,true)
      a.rod(x,.47,2.627,.255,.942,rim,'stone')
      a.rod(x,4.177,2.627,.18,.191,neon,glowTube())
      a.solid(x,2.627,.331,.343,4.53,0,'pillar')
      a.anchor('light',x*.8,4.119,2.716,0,{power:22.617,reach:7.968,color:neon,fixture:'canopy'})
     }
   }
 }
}
// Give the curtain wall depth with real vertical fins and continuous bands.
// Removing the fine set does not alter the main glass silhouette at distance.
export function highTower(b,{kind='arch',lod=0,seed=1,w,d,h}={}){
 const spec=towerSpecs[kind]
 w=w??spec.w;d=d??spec.d;h=h??spec.h
 const style=palette[Math.abs(seed|0)%palette.length]
 const [glassTint,accent,carbon,signal]=style
 const floors=Math.max(6,Math.round((h-9.31)/3.392))
 podium(b,style,w,d,lod,seed,kind)
 const upper=b.at(0,9.111,0)
 const sh=h-9.111
 upper.put(skin(kind,lod,floors),0,0,0,w,sh,d,glassTint,highRise())
 upper.put(skin(kind,lod,floors,true),0,0,0,w,sh,d,accent,'coat')
 // A fin occupies the same interpolated skin as the glass at every tier.
 // Use the real section vertices for twisted round corners and setbacks.
 const feature=kind==='loop'?Array.from({length:12},(_,i)=>profilePoint(kind,i/11)):profile[kind]
 const point=(q,[px,pz],scale=1)=>{
    const tilt=kind==='arch'?.091*Math.pow(q[0],6)*px:0
    const [x,y,z]=xform([px*scale,pz*scale],q,kind,tilt)
    return [x*w,y*sh,z*d]
 }
 const r={slip:.108,arch:.18,loop:.352,step:.053}[kind]
 const inner=lod===2?2:4
 for(let i=0;i<4;i++){
    // Straight span from the tangent point on one corner to the next.
    const a=edge(i*5+4,4,r),v=edge((i+1)*5,4,r)
    const count=kind==='loop'?2:kind==='step'?inner+1:inner
    const set=[]
    for(let j=0;j<=count;j++)set.push([a[0]+(v[0]-a[0])*j/count,a[1]+(v[1]-a[1])*j/count])
    if(r>.16)set.push(edge(i*5+2,4,r))
    for(const [k,p] of set.entries()){
       const corner=!k||k===count,wide=corner||kind==='step'&&k===1
       const colour=corner?accent:k===count+1?steel:carbon
       for(let j=1;j<feature.length;j++){
          const u=feature[j-1],v=feature[j]
          if(v[0]-u[0]<.001)continue
          const width=wide?.204:.115
          upper.line(point(u,p,1.006),point(v,p,1.006),width,colour,'solid',!lod)
          if(!lod&&corner&&i===0&&k){
             upper.line(point(u,p,1.022),point(v,p,1.022),.036,signal,glowTube(),true)
          }
       }
    }
 }
 const top=profile[kind].at(-1)
 const crown=upper.at(top[3]*w,sh,top[4]*d,kind==='loop'?.548:kind==='slip'?-.079:0)
 const span=w*top[1],depth=d*top[2]
 const slope=kind==='arch'?.091*sh/span:0
 const face=Math.atan(slope),scale=Math.hypot(1,slope)
 const onRoof=(x,y,z,W,H,D,t,mat='solid')=>crown.box(x,y+slope*x,z,W*scale,H,D,t,mat,0,face)
 const louvres=kind==='step'||kind==='loop'
 const fixed=kind==='loop'?.83:1
 const cw=span*.608*fixed,cd=depth*.569*fixed
 // The waterproof membrane, louvers, HVAC intakes, and lighting supports
 // all inherit the actual gradient and twist of this particular tower.
 onRoof(0,.794,0,cw,1.991,cd,carbon,'ribs')
 onRoof(0,1.794,0,cw+.464,.163,cd+.534,0x617485)
 for(const k of [-1,1]){
    const z=k*cd*.502
    onRoof(0,.956,z,cw*.871,1.293,.141,navy)
    for(let i=0;i<4;i++)onRoof(0,.534+i*.284,z+k*.067,cw*.887,.105,.187,steel)
 }
 if(!louvres){
    const sign=seed%2===0?1:-1
    const mast=kind==='arch'?13.784:7.913
    for(const k of [-1,1]){
       const x=.17*span*sign,z=.192*depth*k,u=x-.35*span*sign,v=x+.064*span*sign
       const base=1.798+x*slope
       crown.rod(x,base+mast*.492,z,.143,mast,steel,'metal')
       crown.rod(x,base+mast,z,.196,.533,0xff512a,'neon')
       crown.line([x,base+mast*.821,z],[u,1.863+u*slope,z],.052,accent,'metal')
       crown.line([x,base+mast*.261,z],[v,1.854+v*slope,z],.13,carbon,'metal')
       onRoof(u,1.964,z,.725,.297,.892,steel)
       onRoof(x,2.104,z,1.024,.596,1.151,steel)
       for(let j=0;j<3;j++)crown.box(x,base+mast*(.501+j*.099),z,1.91-j*.362,.13,.288,steel,'solid')
    }
    for(let i=0;i<6;i++)onRoof((i-2.5)*cw*.134,1.942,0,cw*.104,.193,.387*cd,0x293f58)
 }else{
    const unit=cw*.206
    for(let i=0;i<4;i++){
       const x=(i-1.5)*cw*.247
       crown.box(x,2.751,0,unit,1.883,cd*.751,seed%2?frost:steel,'ribs')
       for(const k of [-1,1]){
          crown.rod(x,3.742,k*cd*.184,Math.min(unit*.39,cd*.151),.19,0x172634,'solid')
          crown.rod(x,3.868,k*cd*.184,Math.min(unit*.11,cd*.049),.163,accent,'solid')
          crown.box(x,2.804,k*cd*.379,unit*.89,.991,.189,navy,'solid')
       }
    }
 }
 if(!lod)for(let j=0;j<5;j++){
    const x=(j-2)*span*.117
    condenser(crown,x,.527+x*slope,depth*.322,.81)
 }
}
