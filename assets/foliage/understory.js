/* Landscape modules in metres. Seedlings are baked once per cultivar and
 * detail tier. They use the tree atlas, wind, shadow and native light path.
 * No coloured filler volumes or per-placement texture allocations. */
import {Vector3,Color} from 'three'
import {TAU,seeded} from '../street/kit.js'
import {PlantMesh} from './botany.js'
import {leafSurface} from './sprigs.js'
import {corymb} from './hydrangea.js'
import {loam} from './bark.js'
const V=(...v)=>new Vector3(...v),up=V(0,1,0),east=V(1,0,0)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const geo=new Map()
const green={
 sedge:[],
 hydrangea:[[.087,.233,.094],[.091,.267,.085],[.113,.296,.117],[.143,.324,.081],[.068,.217,.08]],
 hedge:[[.072,.209,.111],[.053,.189,.086],[.115,.313,.152],[.085,.257,.111],[.149,.341,.154]],
 wild:[[.162,.312,.057],[.143,.309,.068],[.215,.376,.103],[.087,.232,.073],[.078,.273,.088]]
}
const along=V(),left=V(),right=V(),q=V(),normal=V()
function stalk(dst,root,tip,width,light,lod){
 const first=dst.P.length/3
 along.subVectors(tip,root).normalize()
 left.crossVectors(along,Math.abs(along.y)>.87?east:up).normalize()
 right.crossVectors(along,left)
 const sides=lod?2:3
 for(let j=0;j<sides;j++){
   const t=TAU*j/sides
   normal.copy(left).multiplyScalar(Math.cos(t)).addScaledVector(right,Math.sin(t))
   dst.point(q.copy(root).addScaledVector(normal,width),normal,.875,.875,.076*light,.122*light,.027*light)
 }
 dst.point(tip,along,.875,.875,.136*light,.197*light,.038*light)
 dst.F.push(first,first+1,first+sides)
 if(!lod)dst.F.push(first+1,first+2,first+3,first+2,first,first+3)
}
const cuts=[
 [[0,0],[.19,.73],[.421,1.08],[.681,.967],[.891,.61],[1,0]],
 [[0,0],[.294,1.21],[.723,1.167],[1,0]]
]
const contour=V(),flank=V(),side=V(),d=V(),face=V(),world=V()
const fanScale=V(1,1.45,1),globeScale=V(2.,1.67,2.)
function blade(dst,anchor,axis,focus,angle,pitch,tilt,length,width,curve,colour,gain,tile,lod){
 const c=cuts[+!!lod],k=dst.P.length/3,hi=!lod
 d.set(Math.cos(angle),pitch,Math.sin(angle)).normalize()
 side.crossVectors(d,up).normalize().applyAxisAngle(d,tilt)
 face.crossVectors(side,d).normalize()
 contour.subVectors(anchor,focus).multiply(fanScale).normalize()
 const warp=Math.sin(13*angle)*.131
 // A folded midrib rises at the stem and drops toward the tip.
 for(let j=0;j<c.length;j++){
   const [x,r]=c[j],roll=Math.sin(x*Math.PI)
   const bend=length*(x*(1-x)*.253-curve*x*x)
   for(let col=-1;col<=1;col++){
     if((!r&&col)||(r&&!col&&!hi))continue
     const margin=width*(r*col+warp*x*x)
     const fold=width*(.213*(1.-Math.abs(col))+.094*col)*roll
     q.copy(anchor).addScaledVector(d,x*length).addScaledVector(side,margin).addScaledVector(face,bend+fold)
     q.y=Math.max(.006,q.y)
     flank.copy(face).addScaledVector(side,col*.294).addScaledVector(d,2.*curve*x-.13).normalize()
     world.copy(q).multiply(globeScale);world.y-=.346;world.normalize()
     normal.copy(world).multiplyScalar(.284).addScaledVector(contour,.241)
       .addScaledVector(axis,.163).addScaledVector(flank,.398)
     normal.y+=.174;normal.normalize()
     const light=gain*(.86+.204*x+.067*col)
     dst.point(q,normal,(tile+.5)*.25+col*.114,.759+.226*x,
       colour[0]*light,colour[1]*light,colour[2]*light)
   }
 }
 if(hi){
   dst.F.push(k,k+1,k+2,k,k+2,k+3)
   for(let j=0;j<3;j++){
     const a=k+1+j*3
     for(let i=0;i<2;i++)dst.F.push(a+i,a+i+3,a+i+1,a+i+1,a+i+3,a+i+4)
   }
   dst.F.push(k+10,k+13,k+11,k+11,k+13,k+12)
 }else dst.F.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4)
}
function shoot(dst,base,end,az,cultivar,lod,r,central=false){
 const hyd=cultivar==='hydrangea',hedge=cultivar==='hedge'
 const axis=end.clone().sub(base).normalize()
 const focus=base.clone().lerp(end,.419),from=base.clone(),at=V()
 const count=lod===2?2:lod?3:hyd?5:hedge?7:6
 const turn=r()*TAU,lean=.019+r()*.036
 const size=(hyd?.159:hedge?.102:.124)*(.843+.347*r())
 const gain=.814+.349*r(),colour=green[cultivar]
 for(let j=0;j<count;j++){
   const progress=(j+.923+.077*r())/count
   const t=j===count-1?1:progress
   const cross=Math.sin(t*Math.PI)*lean
   at.lerpVectors(base,end,t);at.x+=cross*Math.cos(az+.73);at.z+=cross*Math.sin(az+.73)
   if(lod!==2)stalk(dst,from,at,(central?.0063:.0036)*(1.-.518*t),.6+t*.396,lod)
   from.copy(at)
   if(j===0&&central)continue
   const angle=turn+j*(hyd?1.554:2.397)+.432*r()
   const len=size*(1.+.346*Math.sin(Math.PI*t)-.159*t)*(.887+.21*r())*(lod===2?1.783:lod?1.206:1)
   for(let i=0;i<(lod===2?1:2);i++){
     const a=angle+i*Math.PI+.393*(r()-.5)
     const pitch=(hyd?.029:.262)+.366*t+.62*(r()-.5)
     const tilt=(r()-.5)*(hedge?2.011:1.514)
     const width=len*(hyd?.429:hedge?.298:.263)*(.91+.171*r())
     const light=gain*(.542+.572*t)*(.866+.186*r())
     blade(dst,at,axis,focus,a,pitch,tilt,len,width,(hyd?.25:.169)+.121*r(),r.pick(colour),light,Math.floor(3*r()),lod)
   }
 }
}
function sedge(dst,lod,r){
 const blades=lod===2?8:lod===1?23:51
 const steps=lod===2?2:lod===1?4:7,cols=lod===0?3:2
 for(let k=0;k<blades;k++){
   const yaw=k*2.39996+.82*r(),fan=Math.sqrt((k+.28)/blades)
   const x=Math.cos(yaw),z=Math.sin(yaw),reach=fan*(.137+.097*r())
   const width=.0057+.0061*r(),rise=.136+.143*r(),base=.014+.028*r()
   const twist=.69*(r()-.5),start=dst.P.length/3
   const pale=r()>.65
   for(let i=0;i<=steps;i++){
     const t=i/steps,pitch=rise*(t-.958*fan*t*t),d=base+reach*t**1.73
     const span=width*(1.-.969*t**1.714)*(lod===2?2.754:lod===1?1.637:1)
     for(let j=0;j<cols;j++){
       const edge=j/(cols-1)*2-1
       const tip=span*edge
       q.set(d*x-z*tip,pitch+tip*twist+span*.214*(1.-Math.abs(edge)),d*z+x*tip)
       normal.set(x*(1.-t*1.234)-.214*z*edge,.44+.683*t,z*(1.-t*1.234)+.214*x*edge).normalize()
       const shine=(.51+.52*t)*(edge===1&&pale?1.611:edge===0?.942:1.03)
       dst.point(q,normal,.125+.036*edge,.833+.091*t,
        shine*(pale?.337:.139),shine*(pale?.402:.287),shine*(pale?.095:.073))
       if(i&&j){
         const p=start+i*cols+j
         dst.F.push(p-cols-1,p-cols,p-1,p-1,p-cols,p)
       }
     }
   }
 }
}
function seedling(dst,cultivar,variant,lod){
 if(cultivar==='sedge')return sedge(dst,lod,seeded(71727))
 const hyd=cultivar==='hydrangea',hedge=cultivar==='hedge'
 const seed=321994+variant*17891+(hyd?45283:hedge?83249:0)
 const base=V(),end=V()
 const n=hyd?18:hedge?35:33
 const start=seeded(seed)()*TAU
 for(let i=0;i<n;i++){
   if(lod===2&&i%3===2)continue
   if(lod===1&&i%4===1)continue
   const r=seeded(seed+i*735917)
   const angle=i*2.399963+start+r()*.452
   const x=Math.cos(angle),z=Math.sin(angle),u=Math.sqrt((i+.27+.682*r())/n)
   const radius=(hyd?.256:hedge?.309:.396)*u*(.885+.21*r())
   const h=(hyd?.398:hedge?.472:.513)*(1.-u*(hyd?.492:hedge?.261:.671))*(.87+.258*r())
   base.set(x*radius*.186,-.005,z*radius*.186)
   end.set(x*radius,h,z*radius)
   shoot(dst,base,end,angle,cultivar,lod,r)
 }
 if(hyd){
   const large=variant%2===0
   for(let i=0;i<3;i++){
     const r=seeded(seed+999151+i*3127)
     const angle=i*2.38+start+r()*.628,x=Math.cos(angle),z=Math.sin(angle)
     const d=i===0?.079:.172+.048*r()
     const h=[large?.529:.499,.438,.341][i]+.039*(r()-.5)
     const scale=[.128,.104,.081][i]*(.899+.17*r())
     base.set(x*d*.231,-.003,z*d*.231);end.set(x*d,h,z*d)
     const focus=end.clone()
     end.y-=.367*scale
     shoot(dst,base,end,angle,cultivar,lod,r,true)
     corymb(dst,focus,scale,angle,seeded(seed+117753+i*187751),lod,variant,stalk,end)
   }
 }
}
export function cookUnderstory(cultivar='hydrangea',variant=0,lod=0){
 if(!Object.hasOwn(green,cultivar))throw new RangeError('Unknown understory cultivar '+cultivar)
 variant=Math.abs(variant|0)%(cultivar==='hydrangea'?4:3)
 lod=clamp(lod|0,0,2)
 const key=cultivar+'.'+variant+'.'+lod
 if(geo.has(key))return geo.get(key)
 const dst=new PlantMesh()
 seedling(dst,cultivar,variant,lod)
 const g=dst.toGeo('bed/'+key,true)
 const sel={id:'understory/'+cultivar,seed:variant,lod,part:'leaves',
  bounds:[0,.326,0,.825],resolve:level=>cookUnderstory(cultivar,variant,level)}
 Object.defineProperty(g,'afGrowth',{value:sel})
 geo.set(key,g)
 return g
}

// Neighbouring plants share a high point and a sheltered low edge. The
// open seams between drifts are wide enough to expose a little mulch.
function drifts(r,n,width,margin,wild){
 let x=0
 const out=[]
 while(out.length<n){
   let left=n-out.length
   const number=Math.min(left,left<3?left:(r()<.651?2:3))
   const crest=Math.floor(number*r())
   const height=.846+.243*r()
   const tilt=(r()-.5)*.148
   for(let i=0;i<number;i++){
     if(out.length)x+=i?.561+.335*r():(wild?1.318:1.092)+.46*r()
     const top=i===crest
     out.push({x,top,h:height*(top?1.079:.688+.23*r()),shift:tilt*(1.-i)})
   }
 }
 const span=Math.max(0,width-2*margin)
 for(const p of out)p.x=x?(p.x/x-.5)*span:0
 return out
}
// Set the Build transform to the soil level. All rows follow local X.
export function plantBed(b,{kind='hydrangea',length=2.17,depth,seed=4,lod=0,size=1,mulch=false}={},materials){
 const mixed=kind==='flower',wild=mixed||kind==='wild',hedge=kind==='hedge'
 const r=seeded(seed*83641+20173)
 const w=Math.max(.25,length),d=Math.max(.15,depth??(wild?1.381*size:.707))
 const rows=wild?2:1
 const pitch=wild?.763*size:hedge?.528:.471
 const count=Math.max(1,Math.round(w/pitch))
 const mood=Math.abs(seed|0)%4,offset=r()*TAU
 const leaf=materials?.leaves??leafSurface()
 if(mulch)b.box(0,-.012,0,w,.024,d,0x9a8265,materials?.soil??loam())
 for(let j=0;j<rows;j++){
   const dist=drifts(r,count,w,Math.min(w*.31,wild?.293*size:hedge?.322:.282),wild)
   for(const [i,p] of dist.entries()){
     const fill=mixed&&(p.top||r()>.483)
     const cultivar=fill?'hydrangea':wild?'wild':kind
     const bloom=cultivar==='hydrangea'
     const variant=bloom?(!p.top&&r()<.438?(mood===0?3:mood===3?1:mood===2?0:2):mood):(r()*3|0)
     const step=w/count
     const z=((j+.5)/rows-.5)*d+(r()-.5)*d*(wild?.118:hedge?.16:.236)+p.shift
     const h=wild?size*p.h*1.034:hedge?.44+p.h*.546:Math.min(1.035,.14+p.h*.846)
     const sx=clamp(step/(bloom?.485:.542),.64,1.17)
     const sz=wild?.861*size:d/(hedge?.773:.71)
     const radius=(sx+sz)*.5*(p.top?1.073:.923+.077*r())
     const tint=new Color(.912+.176*r(),.924+.131*r(),.896+.204*r())
     b.put(cookUnderstory(cultivar,variant,lod),p.x,0,z,radius,h,radius,tint,leaf,0,offset+2.3999*i+.913*j+.69*r())
    if(i===0||wild)continue
    const prev=dist[i-1],gap=p.x-prev.x
    if(gap<.5)continue
    const middle=(p.x+prev.x)*.5,aux=seeded(52176+seed*991837+i*19338)
    const n=gap>.72?3:2
    for(let k=0;k<n;k++){
       const pos=middle+(aux()-.5)*gap*.417
       const wz=(k===1?-.13:.271)+(aux()-.5)*.073
       const w=.511+aux()*.331
       b.put(cookUnderstory('sedge',0,lod),pos,.001,wz,w,.627+.293*aux(),w,tint,leaf,0,TAU*aux())
    }
   }
 }
}
