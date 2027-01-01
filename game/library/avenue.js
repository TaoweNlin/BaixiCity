import * as T from 'three'
import {Build,PI,seeded,drawOnce,decalText as text} from './kit.js'
import {loopConnections,curbSpans,mouthIn,mouthOut} from './interchange.js'
import {L,H,Q,A,B,R,road,level,deckHalf,junctions,isJunction} from './alignment.js'
import {surface,propMaterial} from './surfaces.js'
import {sign} from './signals.js'
import {finish} from '../pipeline/finish.js'
import {lampTrack} from './road-beams.js'
const white=0xe5e8dc,gold=0xffcb5d,cap=0xaeb3b6,ink=0x213047
const mats=new Map()
// Tiled in metres, independent of how many knots an alignment contains.
function ribbonMaterial(type){
 if(mats.has(type))return mats.get(type)
 const sea=type==='strand'
 if(type==='paver'||type==='rampGuide'){
   const m=finish(type==='paver'?'bricks':'guide',{projection:'world',vertexColors:true})
   mats.set(type,m);return m
 }
 const m=type==='stripe'?new T.MeshStandardMaterial({roughness:.62,polygonOffset:true,polygonOffsetFactor:-.62,polygonOffsetUnits:-1}):
   type==='light'?new T.MeshBasicMaterial({color:new T.Color().setScalar(1.77)}):
   surface(sea?'asphalt':type,0xffffff,{roughness:type==='asphalt'?.699:undefined}).clone()
 m.vertexColors=true;m.name='road / '+type
 if(sea)m.userData.seaside=true
 if(type==='asphalt'||sea)m.normalScale.set(.736,.736)
 mats.set(type,m);return m
}
// Horizontal or vertical profile edges span a tangent-continuous curve.
// Matching edge samples prevent cracks on the ramp and around angular joins.
export class RoadMesh{
 constructor(sample=road){this.arrays={};this.sample=sample}
 band(s,e,d0,d1,h0,h1,color,mat='concrete',gap=1.88,flip=false){
   const n=Math.max(1,Math.ceil((e-s)/gap))
   const group=this.arrays[mat]??={p:[],c:[],t:[],i:[]}
   const n0=group.p.length/3,swatch=new T.Color(color)
   if(mat==='asphalt'||mat==='stripe'||mat==='strand')group.weights??=[]
   for(let i=0;i<=n;i++){
    const v=s+(e-s)*(i/n),p=this.sample(v)
    for(const [d,h] of [[d0,h0],[d1,h1]]){
     const x=p.x+d*p.nx,z=p.z+d*p.nz
     const y=this.elevation?this.elevation(x,z):p.y
     group.p.push(x,y+h,z)
     if(group.weights){
       if(this.lamps)this.lamps(group.weights,v)
       else group.weights.push(0,0,0,0)
     }
     group.t.push(Math.abs(d1-d0)>.024?d*.5:h*.5,v*.5)
     group.c.push(swatch.r,swatch.g,swatch.b)
    }
    const k=n0+i*2
    if(i!==n){
     if(flip)group.i.push(k,k+2,k+1,k+1,k+2,k+3)
     else group.i.push(k,k+1,k+2,k+1,k+3,k+2)
    }
   }
 }
 plane(s,e,d0,d1,y,c,mat='stripe',gap){
  if(e<=s+.001)return
  this.band(s,e,Math.min(d0,d1),Math.max(d0,d1),y,y,c,mat,gap)
 }
 wall(s,e,d0,d1,y,h,c,type='concrete',gap){
   let l=Math.min(d0,d1),r=Math.max(d0,d1)
   this.plane(s,e,l,r,y+h,c,type,gap)
   this.band(s,e,l,l,y,y+h,c,type,gap,false)
   this.band(s,e,r,r,y,y+h,c,type,gap,true)
   this.band(s,e,l,r,y,y,c,type,gap,true)
 }
 finish(name){
   const root=new T.Group();root.name=name
   for(const [k,a] of Object.entries(this.arrays)){
     const g=new T.BufferGeometry()
     for(const [key,data,count] of [['position',a.p,3],['uv',a.t,2],['color',a.c,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,count))
     if(a.weights)g.setAttribute('finish',new T.Float32BufferAttribute(a.weights,4))
     g.setIndex(a.i);g.computeVertexNormals();g.computeBoundingSphere()
     const m=new T.Mesh(g,ribbonMaterial(k));m.name=name+'/'+k;m.receiveShadow=true;m.castShadow=k==='concrete'||k==='metal'
     root.add(m)
   }
   return root
 }
}
const path=(b,s,offset,y=0,angle=0)=>{
 const p=road(s,offset)
 return b.at(p.x,p.y+y,p.z,p.yaw+angle)
}
const baseline=.025
function railBlock(b,s,e,d,height=.887,kind='guard.rail'){
 const start=road(s,d),finish=road(e,d)
 const u=(start.x+finish.x)/2,v=(start.z+finish.z)/2
 const yaw=Math.atan2(finish.x-start.x,finish.z-start.z)
 b.solid(u,v,.365,.11+Math.hypot(start.x-finish.x,start.z-finish.z),height+Math.abs(start.y-finish.y),Math.min(start.y,finish.y)-.08,kind,yaw)
}
function guard(b,s,e,d,height,id){
 const n=Math.ceil((e-s)/3.25)
 for(let i=0;i<n;i++)railBlock(b,s+(e-s)*i/n,s+(e-s)*(i+1)/n,d,height,id)
}
function gantryWord(name,id,right){
 return drawOnce('guide/'+name,1024,288,(g,w,h)=>{
  g.fillStyle='#076d73';g.fillRect(0,0,w,h);g.strokeStyle='#f6ffe4';g.lineWidth=6
  g.beginPath();g.roundRect(8,8,w-16,h-16,20);g.stroke()
  g.fillStyle='#f9ffe9';g.fillRect(37,54,195,181)
  text(g,id,134,144,101,'#07656b',163,900,'Arial')
  text(g,name,528,111,103,'#fff',493)
  const english={东屿高架:'EAST COAST',花见大道:'SAKURA AVE',松岬公路:'PINE CAPE',滨海大道:'BAY AVENUE',霓湾西环:'NEON BAY',云渡大桥:'CLOUD BRIDGE'}
  text(g,english[name]||'RING ROAD',528,218,39,'#e1ffff',471,800,'Arial')
  g.save();g.translate(875,141);g.rotate(right?.59:0)
  g.beginPath();g.moveTo(0,71);g.lineTo(0,-68);g.moveTo(-59,-9);g.lineTo(0,-68);g.lineTo(59,-9);g.lineWidth=23;g.stroke();g.restore()
 },{bright:1.076})
}
export function gantry(b,{text='东屿高架',number='01',across=24.2}={}){
 for(const s of [-1,1]){
  const x=s*across/2
  b.rod(x,3.7,0,.144,7.4,0x516377,'metal')
  b.rod(x,.44,0,.25,.88,0x727d84,'concrete')
  b.line([x,5.19,0],[x-1.66*s,7.23,0],.074,0x536572,'coat')
  b.solid(x,0,.39,.39,7.5,0,'gantry')
 }
 for(let j=0;j<2;j++)b.box(0,7.245+j*.556,0,across+.38,.19,.288,0x667587,'metal')
 for(let j=0;j<25;j++)b.line([(j/25-.5)*across,7.254+(j%2)*.56,0],[((j+1)/25-.5)*across,7.254+((j+1)%2)*.56,0],.037,0x536572)
 for(const side of [-1,1]){
   const x=side*5.681
   b.box(x,6.999,.16,6.484,1.875,.21,ink,'metal')
   b.plane(x,6.999,.277,6.38,1.804,0xffffff,gantryWord(text,number))
   b.plane(x,6.999,.047,6.38,1.804,0xffffff,gantryWord(text,number),PI)
   for(const dx of [-2.31,0,2.31]){
    b.box(x+dx,6.028,.327,.17,.153,.864,0x6f7e8a,'coat')
    b.box(x+dx,6.11,.755,.655,.076,.12,0xdfefff,'lit')
   }
 }
}
export function avenueLight(b,{height=8.12,dual=false}={}){
 const h=height
 b.rod(0,.348,0,.189,.696,ink,'coat')
 b.rod(0,h*.477,0,.089,h*.962,0x687b87,'metal')
 for(const s of dual?[-1,1]:[1]){
  let x=0,y=h*.949
  for(let i=1;i<=5;i++){
   const angle=i*PI*.1,X=s*1.097*(1-Math.cos(angle)),Y=h*.949+1.097*Math.sin(angle)
   b.line([x,y,0],[X,Y,0],.067,0x72858c,'metal');x=X;y=Y
  }
  b.box(x+s*.61,y,0,1.293,.12,.379,ink,'coat')
  b.box(x+s*.665,y-.076,0,1.106,.041,.29,0xffecd8,'neon')
  b.anchor('light',x+s*.665,y-.182,0,s*PI*.5,{power:17,reach:y*1.745,color:dual?0xffdda4:0xffe1b8,fixture:'arterial',tilt:dual?.288:.229})
 }
 b.solid(0,0,.24,.24,h,0,'lamp')
}
function arrow(b){
 const hdr=drawOnce('lane-ahead',128,256,(g,w,h)=>{
  g.fillStyle='#f5f7e5';g.beginPath();g.moveTo(64,5);g.lineTo(124,96);g.lineTo(78,72);g.lineTo(78,252)
  g.lineTo(50,252);g.lineTo(50,72);g.lineTo(4,96);g.fill()
 },{unlit:false,transparent:true})
 b.plane(0,.058,0,1.208,3.48,white,hdr,PI,-PI/2)
}
// The ramp starts as a walled embankment and becomes a bridge once
// pedestrians fit under it. The underside has its own camera-only volume.
function abutment(b,m,s,e){
 const count=Math.ceil((e-s)/1.267),du=(e-s)/count
 for(let i=0;i<count;i++){
   const u=s+i*du,v=u+du,g=road(u+.5*du)
   if(g.y<.109)continue
   if(g.y>1.15){
      b.solid(g.x,g.z,23.66,du*1.31,1.28,g.y-1.332,'viaduct.slab',g.yaw)
      b.boxes.at(-1).mask=2
   }
   if(g.y>3.832)continue
   for(const side of [-1,1]){
      const p=path(b,u+.5*du,11.629*side)
      p.solid(0,0,.381,du+.104,g.y+.221,-g.y-.164,'wingwall')
      m.wall(u,v,side*11.522,side*11.793,-4.51,4.029,0x7c898c,'concrete',du+.01)
      if(i%3===0&&g.y>1.018){
        p.box(.172*side,-.334-.5*g.y,0,.077,g.y,.062,0x586872,'metal')
      }
   }
   if((level(u)<=3.832)!==(level(v)<=3.832)){
     const q=path(b,u+.5*du,0,-g.y)
     q.box(0,1.547,0,23.369,3.331,.543,0x6c797f,'concrete')
     q.box(0,1.211,0,23.536,.207,.621,0xe69d2c,'paint')
     q.solid(0,0,23.269,.581,3.18,-.033,'retaining.wall')
   }
 }
}
function asphalt(b,s,e,ports,m){
 const step=1.05
 const coast=s<270||s>=L-99
 const y=baseline
 const waterfront=s<320||s>=L-82
 const paving=waterfront?'strand':'asphalt'
 const concrete=0x8a919b,asphalt=waterfront?0x716f6b:s>735&&s<934?0x595961:0x4f5462
 // Top surface shared with the driving height field.
 m.plane(s,e,-11.82,11.82,y,asphalt,paving,step)
 for(const side of [-1,1]){
  for(const [a,b] of (side<0?[[s,e]]:curbSpans(s,e,ports))){
    if(coast||s>735&&s<953)m.plane(a,b,side*8.19,side*11.564,y+.004,coast?0xb46954:0x985456,paving,step)
    m.plane(a,b,side*11.186,side*11.317,y+.016,white,'stripe',step)
  }
  m.plane(s,e,side*1.23,side*1.335,y+.013,gold,'stripe',step)
  for(let i=0;i<2;i++){
   const d0=4.757+i*3.405
   for(let k=s;k<e;k+=7){
    if(isJunction(k,1))continue
    m.plane(k,Math.min(k+3.2,e),side*d0,side*(d0+.129),y+.022,white,'stripe',.84)
   }
  }
 }
 const viaduct=s>=267&&e<=736
 if(viaduct){
  abutment(b,m,s,e)
  m.wall(s,e,-11.8,11.8,-.865,.849,0x7a858d,'concrete',step)
  m.wall(s,e,-10.8,10.8,-1.33,.516,0x50606b,'concrete',step)
  for(const j of [-1,1]){
   m.wall(s,e,j*11.455,j*11.83,.025,.86,0xa5afb3,'concrete',step)
   m.wall(s,e,j*11.39,j*11.876,.855,.088,0x344b55,'metal',step)
   m.wall(s,e,j*11.78,j*11.87,-.634,.074,0x5cdae5,'light',step)
   guard(b,s,e,j*11.63,1.73,'ramp.rail')
  }
  if(s>338&&s<667){
   for(let k=s;k<e;k+=3.25){
    for(const side of [-1,1]){
     const q=path(b,k,side*11.681)
     q.box(0,1.533,0,.107,1.745,.089,ink,'metal')
    }
   }
   for(const side of [-1,1]){
    m.wall(s,e,11.65*side,11.74*side,2.336,.081,ink,'metal',step)
    for(let k=0;k<3;k++)m.wall(s,e,11.662*side,11.698*side,1.24+k*.368,.027,0x73848e,'metal',step)
   }
  }
 }else if(!isJunction((s+e)/2))for(const side of [-1,1]){
   for(const [a,b] of (side<0?[[s,e]]:curbSpans(s,e,ports))){
     m.plane(a,b,side*11.653,side*15.09,.064,waterfront?0xf2ebe1:0x9ba1a8,waterfront?'paver':'stone',step)
     if(waterfront){
       m.plane(a,b,side*14.48,side*14.8,.071,0xffe5b4,'rampGuide',step)
       m.plane(a,b,side*12.047,side*12.182,.071,0x707a75,'stone',step)
     }
     m.wall(a,b,side*11.594,side*11.901,-.045,.137,cap,'concrete',step)
   }
   // Short asphalt apron. Open the raised pavement at the actual
   // connections instead of burying the lip beneath a perpendicular strip.
   if(side>0)for(const [a,b] of curbSpans(s,e,ports,true)){
     m.band(a,b,mouthIn,mouthOut,y+.0001,-.041,asphalt,'asphalt',.555)
     for(let i=a+.22;i<b-.51;i+=1.618)m.plane(i,i+.596,11.178,11.289,y+.016,white,'stripe',.411)
   }
 }
 if(!isJunction((s+e)/2)){
  const centre=viaduct?.76:1.037
  m.wall(s,e,-centre,centre,.021,viaduct?.72:.314,concrete,'concrete',step)
  if(!viaduct)m.plane(s,e,-.861,.861,.347,0x614832,'concrete',step)
  else m.wall(s,e,-.77,.77,.721,.052,0x455566,'metal',step)
  // Perpendicular gaps allow streets, pedestrians and turning vehicles through.
  const n=Math.ceil((e-s)/3)
  for(let i=0;i<n;i++){
   const a=road(s+(e-s)*(i+.5)/n)
   b.solid(a.x,a.z,2*centre,.025+(e-s)/n,viaduct?1.27:.384,a.y-.03,'divider',a.yaw)
  }
 }
}

function junction(b,s){
 const p=path(b,s,0,0,-PI/2)
 for(const j of [-1,1]){
   for(let i=-12;i<=12;i++)p.plane(j*5.761,.064,i*.902,2.626,.467,white,'paint',0,-PI/2)
   for(let i=0;i<3;i++)arrow(path(b,s-14.15*j,j*(2.97+i*3.41),0,j>0?0:PI))
   p.box(j*7.8,.042,-j*6.155,.239,.016,10.66,white,'paint')
   p.box(j*7.281,.139,0,.31,.251,2.12,0xdfc481,'paint')
   p.rod(j*7.391,.88,0,.079,1.55,ink)
   p.rod(j*7.391,1.36,0,.088,.205,gold,'lit')
   // Suspended signals over the actual turn lanes.
   const a=p.at(j*5.91,0,-j*12.358,j>0?0:PI)
   a.rod(0,2.97,0,.094,6.07,ink,'metal')
   a.line([0,5.76,0],[0,5.76,9.611],.073,0x374958,'metal')
   a.line([0,4.732,0],[0,5.76,3.36],.05,0x536778,'metal')
   for(const z of [2.88,8.91]){
     a.box(0,5.7,z,.284,.506,1.399,ink,'metal')
     for(let i=0;i<3;i++){
      a.rod(-.182,5.704,z-.406+i*.407,.173,.116,ink,'coat',0,PI/2,true)
      a.rod(-.241,5.704,z-.406+i*.407,.133,.034,0xffffff,bulb(i),0,PI/2,true)
     }
   }
   a.solid(0,0,.223,.223,6.07,0,'lamp')
 }
}
function throat(b,p){
 const r=p.line,q=r.at(p.stop),t=b.at(q.x,0,q.z,q.yaw+(p.reverse?PI:0))
 const half=r.w*.5,count=Math.floor((r.w-.46)/.758)
 for(let i=0;i<count;i++)t.box(0,-.033,(i-(count-1)*.5)*.758,2.174,.005,.39,white,'paint')
 t.box(1.876,-.033,-half*.5,.245,.005,half-.412,white,'paint')
 for(const sign of [-1,1])t.box(0,.004,sign*(half+.697),2.484,.006,.733,white,'paint')
}
export function buildAvenue(root,network){
 const ports=loopConnections(network)
 // Crossings still own their exact cuts. Keep the roadbed and the viaduct
 // together in curved sectors so the lamps never outlive their road.
 const pieces=[],colliders=[],anchors=[]
 const cuts=[0,...junctions.flatMap(i=>[i-7.12,i+7.12]),267,320,378,443,505,572,641,697,736,801,865,930,990,1054,1116,1178,L]
 function attach(p){root.add(p);pieces.push(p);return p}
 const stations=[]
 for(let s=7;s<L;s+=26){
   if(isJunction(s,2.4))continue
   if(s>=267&&s<736)stations.push({s,side:0})
   else{
      stations.push({s,side:-1})
      if(!curbSpans(s-.17,s+.17,ports,true,1.183).length)stations.push({s,side:1})
   }
 }
 const lamps=lampTrack(L,11.82,stations,true)
 let bed=new RoadMesh(),viaduct=new Build(),start=0
 for(let i=1;i<cuts.length;i++){
   const s=cuts[i-1],e=cuts[i]
   bed.lamps=lamps
   asphalt(viaduct,s,e,ports,bed)
   if(e>265&&s<736){
    for(let k=Math.ceil(s/24)*24;k<e;k+=24){
     // Keep each underpass clear at street level (z 0, -52 and -106.8).
     const abscissa=k>=384&&k<=528?k+(k===504?15:11):k
     const a=road(abscissa,0),h=a.y-1.29;if(h<1.71)continue
     const p=viaduct.at(a.x,0,a.z,a.yaw)
     for(const off of [-6.64,6.64]){
      p.box(off,h*.492,0,1.32,h,1.59,0x8598a5,'concrete')
      p.box(off,h-.38,0,8.36,.79,1.97,0x687681,'concrete')
      p.box(off,.53,0,1.62,1.035,1.884,0x4b596e,'concrete')
      for(const j of [-1,1])p.line([off,h*.56,0],[off+j*3.178,h-.46,0],.41,0x95a2a7,'concrete',true)
      p.solid(off,0,1.69,1.904,h,0,'support')
     }
    }
   }
   if(i===cuts.length-1||e-start>=178){
     const strip=attach(bed.finish('环路 '+start.toFixed(0)))
     const props=viaduct.finish({shadows:true,name:'高架支撑'})
     attach(props.root);colliders.push(...props.colliders)
     const mid=road((e+start)*.5)
     for(const p of [strip,props.root])p.userData.chunk={x:mid.x,z:mid.z,range:(e-start)*.5+6780}
     if(i<cuts.length-1){start=e;bed=new RoadMesh();viaduct=new Build()}
   }
 }
 const b=new Build()
 for(const i of junctions)junction(b,i)
 for(const p of ports)throat(b,p)
 for(const {s,side} of stations){
   if(!side)avenueLight(path(b,s,0,.73,PI),{dual:true})
   else avenueLight(path(b,s,side*12.371,.07,side>0?0:PI),{height:6.93})
 }
 for(const [s,label,id] of [[71,'滨海大道','B1'],[278,'东屿高架','E7'],[426,'云渡大桥','C3'],[600,'花见大道','N4'],[852,'松岬公路','W2'],[1160,'霓湾西环','A1']]){
  gantry(path(b,s,0),{text:label,number:id})
  for(const j of [-1,1])for(let k=0;k<3;k++){
   const m=path(b,s-19-j*2,k*3.416+3.044,.022)
   if(j>0&&Math.abs(road(s-21).slope)<.0035)arrow(m)
  }
 }
 const stops=b.finish({name:'环城路 · 导视'})
 root.add(stops.root);colliders.push(...stops.colliders);anchors.push(...stops.anchors)
 return {pieces,colliders,anchors,update(x,z,scale=1){
  for(const p of pieces){
    const c=p.userData.chunk
    p.visible=(c.x-x)**2+(c.z-z)**2<(c.range*scale)**2
  }
 }}
}

const lamps={}
function bulb(key){
 if(!lamps[key]){
   lamps[key]=new T.MeshBasicMaterial({color:0x172639})
   lamps[key].userData.dynamicColor=true
 }
 return lamps[key]
}
export function arterialLights(state){
 for(const [i,color] of ['red','yellow','green'].entries()){
  bulb(i).color.set(color===state?[0xff3417,0xffb532,0x13ffad][i]:0x242c3e).multiplyScalar(color===state?3.31:.74)
 }
}
