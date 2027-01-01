// Hand-authored waterfront furnishings. All sections are metre-based.
import * as T from 'three'
import {PI,TAU,seeded,drawOnce,decalText as text,foot} from './kit.js'
import {glowTube,channelLetters} from './letters.js'
import {finish} from '../pipeline/finish.js'
const linen=0xffeed4,brass=0xe89e43,navy=0x223745,steel=0x57707d,concrete=0xc8c3b0,teak=0xbd7443
const parasolCloth=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.828,metalness:.014})
parasolCloth.name='绗缝伞布'
const vault=new Map()
const stitch=[0x217d78,0xcf492e,0xe69226,0x246598,0x9678c5]
const sectors=10,delta=TAU/sectors,radius=1.469
const clothNode=(i,u,h)=>{
 const x=i*delta,a=Math.sin(x),b=Math.cos(x)
 const span=Math.sin(u*PI)
 const R=radius*h*(1-.013*span)
 const X=(a*(1-u)+Math.sin(x+delta)*u)*R
 const Z=(b*(1-u)+Math.cos(x+delta)*u)*R
 const Y=2.973-.431*Math.pow(h,1.39)-.062*h*span
 return [X,Y,Z]
}
function canopy(code,lod){
 const key=code+'-'+lod
 if(vault.has(key))return vault.get(key)
 const geom=new T.BufferGeometry(),p=[],c=[],uvs=[],idx=[]
 const vert=(x,y,z,u,v,tone,k)=>{
   p.push(x,y,z);c.push(tone.r*k,tone.g*k,tone.b*k);uvs.push(u,v)
 }
 const m=lod?5:12,n=lod?3:9
 for(let i=0;i<sectors;i++){
   const shade=new T.Color(i%2?stitch[code]:linen)
   const trim=new T.Color(i%2?linen:stitch[code])
   for(let j=0;j<=n+3;j++){
    const v=j<=n?.024+.976*j/n:1
    for(let k=0;k<=m;k++){
     const u=k/m,[x,y,z]=clothNode(i,u,v)
     const drop=.135+.058*Math.sin(u*PI)
     const cut=j<=n?0:j===n+1?.013:j===n+2?drop-.024:drop
     const edgeShade=k===0||k===m?.832:1
     // Individual panels pull against the rib. Hem tapes retain contrast
     // when the fine seam geometry is culled on the medium mesh.
     const a=1+cut*.154
     vert(x*a,y-cut,z*a,u,v+cut*.1,j===n+3?trim:shade,edgeShade*(j>n?.829:.746+.254*v))
     if(j&&k){
       const t=p.length/3-1
       idx.push(t-m-2,t,t-m-1,t-m-2,t-1,t)
     }
    }
   }
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geom.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geom.setIndex(idx);geom.computeVertexNormals()
 geom.name='压边遮阳篷 / '+key;vault.set(key,geom)
 return geom
}
export function parasol(b,{seed=1,lod=0}={}){
 const code=Math.abs(seed|0)%stitch.length
 b.put(canopy(code,lod),0,0,0,1,1,1,0xffffff,parasolCloth)
 b.rod(0,1.497,0,.028,2.994,teak,'wood',0,0,true)
 for(const [y,r,h,c] of [[.024,.285,.044,steel],[.085,.066,.092,navy],[2.194,.048,.218,brass],[2.923,.106,.092,navy],[2.978,.074,.047,brass],[3.023,.036,.061,navy]]){
   b.rod(0,y,0,r,h,c,'coat',0,0,true)
 }
 for(let i=0;i<sectors;i++){
   let from=[0,2.942,0]
   for(let j=1;j<=(lod?1:4);j++){
     const end=clothNode(i,0,j/(lod?1:4));end[1]-=.014
     b.line(from,end,.012,navy,'coat');from=end
   }
   if(!lod){
     const eye=clothNode(i,0,.426);eye[1]-=.021
     b.line([0,2.269,0],eye,.0087,brass,'metal')
     b.put('ball',...from,.045,.056,.045,brass,'coat')
   }
 }
 b.solid(0,0,.14,.14,2.3,0,'lamp')
}
export function wickerChair(b,{seed=2,lod=0,interact=false}={}){
 const shade=seed%2?0x437169:0x884a36
 for(const s of [-1,1]){
   for(const j of [-1,1]){
     b.line([s*.235,.018,j*.232],[s*.169,.425,j*.185],.016,navy,'coat')
     if(!lod)b.rod(s*.235,.021,j*.232,.02,.035,steel,'coat')
   }
   b.box(s*.166,.402,0,.043,.049,.396,navy,'coat')
   b.line([s*.169,.42,-.185],[s*.221,.855,-.237],.018,navy,'coat')
 }
 const m=lod?3:7,span=.457/m
 for(let i=0;i<m;i++){
    const x=(i-(m-1)*.5)*span
    b.box(x,.444+.012*(x/.228)**2,0,span*.933,.041,.428,i%2?teak:0xd18a57,'wood')
    b.box(x,.749,-.241+.809*x*x,span*.951,.254,.032,shade,'paint',1.574*x,0,-.13)
    if(!lod)b.rod(x,.663,-.217+.809*x*x,.006,.007,0xffcf8b,'coat',PI*.5)
    if(i){
     const x0=x-span
     b.line([x0,.889,-.269+.809*x0*x0],[x,.889,-.269+.809*x*x],.017,teak,'wood')
    }
 }
 b.solid(0,0,.49,.493,.916,0,'seat')
 if(interact)b.anchor('bench',0,0,-.005,0,{seatHeight:.462,title:'坐下吹吹海风',action:'sit'})
 if(!lod)foot(b,0,0,.887,.749)
}
function setting(t,seed){
 const plate=seed%2?0xf5e6d0:0x164254
 t.rod(0,.009,0,.109,.017,plate,'ceramic',0,0,true)
 t.rod(0,.016,0,.087,.006,0xf5cf98,'ceramic',0,0,true)
 if(seed%3!==1){
   t.rod(0,.072,0,.049,.107,plate,'ceramic',0,0,true)
   t.rod(0,.126,0,.0456,.003,0x54251e,'solid',0,0,true)
   t.rod(0,.127,0,.041,.003,0xc08455,'solid',0,0,true)
   t.put('ring',.047,.071,0,.054,.066,.089,plate,'ceramic')
   for(let j=-1;j<=1;j++)t.put('ball',0,.1292,j*.012,.036-Math.abs(j)*.011,.002,.012,linen,'solid',0,.437*j)
   t.line([-.084,.024,.063],[-.056,.022,-.043],.004,0xa9bac4,'metal')
   t.put('ball',-.054,.021,-.054,.023,.008,.031,steel,'metal')
 }else{
   for(let i=-3;i<=3;i++){
     t.put('ball',i*.022,.045+.004*(3-Math.abs(i)),.0051*i*i,.047,.071-.006*Math.abs(i),.097-.014*Math.abs(i),i%2?0xd47924:0xad511e,'solid',0,-.24*i)
   }
 }
}
export function patioTable(b,{seed=0,lod=0,shade=true,chairs=3,occupied=true}={}){
 b.rod(0,.04,0,.284,.071,navy,'coat',0,0,true)
 b.rod(0,.42,0,.062,.738,navy,'coat')
 b.rod(0,.72,0,.186,.061,brass,'metal',0,0,true)
 b.rod(0,.753,0,.467,.078,0xa8532a,'wood',0,0,true)
 b.rod(0,.777,0,.471,.013,brass,'metal',0,0,true)
 b.rod(0,.791,0,.449,.016,0xd7975f,'wood',0,0,true)
 b.solid(0,0,.825,.825,.811,0,'cafe.table')
 if(shade)parasol(b,{seed,lod})
 if(!lod){
   b.rod(0,.81,0,.063,.014,navy,'coat')
   foot(b,0,0,1.692,1.473)
   if(occupied){
    setting(b.at(-.239,.798,.017,.128),seed)
    setting(b.at(.225,.798,-.091,2.977),seed+1)
    const q=b.at(.086,.8,.083,.261)
    q.box(0,.044,0,.107,.083,.076,0xb0784f,'wood')
    for(let i=0;i<7;i++)q.box(.002*Math.cos(2*i),.079,(-3+i)*.008,.082,.055+.014*Math.sin(i),.007,linen,'solid',0,0,.049*(i-3))
   }
 }
 for(let j=0;j<chairs;j++){
   const t=PI*.5+j*TAU/chairs+.117*Math.sin(seed+j)
   const d=.853+.039*Math.sin(4.57*j+seed)
   const place=b.at(d*Math.sin(t),0,d*Math.cos(t),t+PI+.176*Math.sin(j*22+seed))
   wickerChair(place,{seed,lod})
   if(occupied&&j===0)place.anchor('guest',0,0,-.031,0,{seatHeight:.462})
 }
}
const torus=new T.TorusGeometry(.286,.078,11,49)
const stripes=new T.TorusGeometry(.286,.082,11,5,.286)
const grip=new T.TorusGeometry(.409,.012,7,42)
export function lifebelt(b,{seed=0,lod=0}={}){
 const pole=seed%2?steel:0x33796c
 b.rod(-.065,.609,0,.052,1.22,pole,'coat')
 b.box(-.065,.049,0,.271,.076,.312,navy,'metal')
 const p=b.at(0,.814,.113)
 p.put(torus,0,0,0,1,1,1,0xea451e,'coat')
 p.put(grip,0,0,-.017,1,1,1,linen,'solid')
 for(let i=0;i<4;i++){
  const a=(i+.5)*PI*.5
  p.put(stripes,0,0,0,1,1,1,linen,'coat',0,0,a-.143)
  const x=Math.cos(a),y=Math.sin(a)
  p.line([x*.364,y*.364,0],[x*.409,y*.409,-.014],.017,linen,'solid')
 }
 b.box(-.065,1.398,.038,.615,.284,.095,navy,'metal')
 b.plane(-.065,1.398,.087,.568,.244,0xffffff,drawOnce('白汐湾/水上救援',384,154,(g,w,h)=>{
   g.fillStyle='#f95a24';g.fillRect(0,0,w,h)
   text(g,'救 生 圈',192,55,83,'white',334)
   text(g,'L I F E B U O Y',192,122,31,'#fff1cc',311,800,'Arial')
 },{unlit:false}))
 for(let j=0;j<2;j++)if(!lod){
   const x=-.191+j*.25
   b.box(x,.925,.036,.037,.355,.094,steel,'metal')
   b.box(x,.751,.12,.037,.037,.164,steel,'metal')
 }
 b.solid(0,.06,.71,.341,1.55,0,'bollard')
}
const flaggeo=new Map(),sail=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.959,metalness:.014})
sail.name='海风 · 三角旗'
function pennant(variant){
 if(flaggeo.has(variant))return flaggeo.get(variant)
 const positions=[],uv=[],indices=[]
 for(let j=0;j<=6;j++)for(let i=0;i<=4;i++){
   const y=j/6,u=i/4
   const x=(u-.5)*(.328-.32*y)
   const z=.074*Math.sin(5.61*y+variant+4*u)*y+.073*y
   positions.push(x+.062*y,-.469*y,z);uv.push(u,y)
   if(j&&i){
    const n=j*5+i
    indices.push(n-6,n-1,n,n-6,n,n-5)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
 g.computeVertexNormals();flaggeo.set(variant,g);return g
}
export function garland(b,{width=9,seed=1,start=3.91,end=4.17,sag=.736,flags=true,lod=0}={}){
 const n=Math.ceil(width/(flags?.546:.765)),r=seeded(seed)
 const at=t=>[width*(t-.5),start*(1-t)+end*t-4*t*(1-t)*sag,.197*Math.sin(PI*t)]
 const flag=[0x315b65,0xf8a12c,0xffeed1,0xe45536,0x1d9688]
 for(let i=0;i<n;i++){
    const a=at(i/n),z=at((i+1)/n)
    b.line(a,z,.01,navy,'coat')
    const [x,y,w]=at((i+.5)/n)
    if(flags){
       const tilt=Math.atan2(z[1]-a[1],z[0]-a[0])
       b.put(pennant(i%4),x,y,w,1,.851+.19*r(),1,flag[(i+seed)%flag.length],sail,-.23+.25*r(),0,tilt)
    }else{
       const h=.113+r()*.079
       b.rod(x,y-h*.5,w,.013,h,navy,'coat')
       b.rod(x,y-h,w,.039,.062,navy,'coat')
       b.put('ball',x,y-h-.081,w,.115,.137,.115,0xffda96,glowTube())
    }
 }
 if(!flags)for(const x of [-width*.26,width*.26]){
   b.anchor('light',x,Math.min(start,end)-sag-.263,.11,0,{power:7.94,reach:4.963,color:0xffc17a,fixture:'canopy'})
 }
}

