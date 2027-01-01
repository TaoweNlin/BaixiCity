// South quay landscape kit. The hub rotates; cabinets remain plumb under gravity.
import * as T from 'three'
import {Build,PI,TAU,seeded,drawOnce,decalText as text} from './kit.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {bench,guardRail,bin} from './street.js'
import {crownTree,palm,bushes} from './grove.js'
import {sign,board,streetAd} from './signals.js'
const white=0xe1e7ee,ink=0x243954,blue=0x228582,warm=0xffaf55,coral=0xd84e32,cyan=0x47f9e4
const cabinBody=new RoundedBoxGeometry(1,1,1,2,.22),ringCache=new Map()
function ring(b,z,r,wire,tint,id){
 const key=r+'-'+wire
 if(!ringCache.has(key))ringCache.set(key,new T.TorusGeometry(r,wire,8,112))
 b.put(ringCache.get(key),0,0,z,1,1,1,tint,id)
}
function logo(){
 return drawOnce('quay/round',512,512,(g,w,h)=>{
   const r=g.createLinearGradient(0,0,w,h)
   r.addColorStop(0,'#1f315d');r.addColorStop(1,'#098889');g.fillStyle=r;g.fillRect(0,0,w,h)
   g.lineWidth=12;g.strokeStyle='#74f8de';g.beginPath();g.arc(256,256,241,0,TAU);g.stroke()
   for(let i=0;i<3;i++){
     g.beginPath();g.ellipse(256,171,143-i*29,48-i*9,-.16,i*.52,5.61);g.stroke()
   }
   text(g,'汐  轮',256,292,96,'#fff',349)
   text(g,'N E O N   /   B A Y',256,382,29,'#ffd99c',347,800,'Arial')
 },{bright:1.54})
}
export function pierWheel({radius=19.36,cabins=28,pod=null,enamel=null}={}){
 const root=new T.Group(),hub=new Build(),steel=new Build(),gondolas=new Build(),R=radius,Y=radius+3.74
 root.name='白汐湾 · 观景轮'
 // Extended hanger arms keep the truss completely below the uppermost
 // cabin. On the opposite arc there is no rotating steel in the headroom.
 const race=pod?R-3.073:R
 const rim=(i,r=race,z=0)=>pt(i,r,pod?z+Math.sign(z)*.557:z)
 const pt=(i,r=R,z=0)=>[Math.cos(i*TAU/cabins)*r,Math.sin(i*TAU/cabins)*r,z]
 for(const side of [-1,1]){
  for(const s of [-1,1]){
   steel.box(s*9.91,.487,side*4.87,3.14,1.39,3.77,ink,'concrete')
   steel.line([s*9.91,1.04,side*4.87],[0,Y,side*2.58],.664,white,'paint')
   steel.line([s*9.18,1.25,side*5.128],[0,Y,side*3.251],.103,cyan,'neon')
   steel.line([s*9.88,1.349,side*4.87],[s*1.58,Y*.72,side*3.052],.194,blue,'coat')
  }
  steel.line([-4.95,Y*.498,side*3.77],[4.95,Y*.498,side*3.77],.274,white,'paint')
  steel.rod(0,Y,side*2.88,2.259,.677,blue,'coat',PI/2,0,true)
  steel.plane(0,Y,side*3.24,4.35,4.35,0xffffff,logo(),side<0?PI:0)
  const p=steel.at(0,Y,0)
  ring(p,side*3.211,2.197,.098,cyan,'neon')
  ring(hub,side*(pod?.557:0)+side*.91,race,.172,white,'paint')
  ring(hub,side*(pod?.557:0)+side*1.02,race-.197,.054,side>0?warm:cyan,'neon')
  ring(hub,side*(pod?.557:0)+side*1.13,race-1.66,.137,white,'paint')
  ring(hub,side*(pod?.557:0)+side*1.26,race-1.776,.057,cyan,'neon')
  ring(hub,side*(pod?.557:0)+side*1.48,5,.082,cyan,'neon')
  for(let j=0;j<cabins;j++){
    const a=rim(j,race,side*.92),b=rim(j+.5,race-1.62,side*1.13),c=rim(j+1,race,side*.92)
    hub.line(a,b,.062,white,'coat');hub.line(b,c,.062,white,'coat')
    hub.line(rim(j-1,1.73,side*1.67),b,.055,white,'metal')
    hub.line(rim(j+3,1.34,side*1.66),a,.023,white,'metal')
    hub.put('globe',b[0],b[1],side*(pod?1.741:1.185),.312,.316,.313,j%2?cyan:warm,'neon')
  }
 }
 steel.rod(0,Y,0,1.76,6.6,ink,'metal',PI/2,0,true)
 if(enamel)enamel(hub,race,ring)
 for(let i=0;i<cabins;i++){
   const [x,y]=pt(i)
   const end=pod?1.653:1.23
   hub.line([x,y,-end],[x,y,end],.142,0x576474,'metal')
   if(pod)for(const side of [-1,1]){
      const axle=[x,y,side*end],theta=i*TAU/cabins
      hub.rod(x,y,side*1.664,.201,.171,0xf08129,'metal',PI*.5)
      hub.rod(x,y,side*1.761,.112,.062,0xffdc6f,'lit',PI*.5)
      for(const sign of [-1,1]){
         const fork=[x*(1-.487/R)-sign*1.097*Math.sin(theta),y*(1-.487/R)+sign*1.097*Math.cos(theta),1.648*side]
         const bearing=pt(i+.428*sign,race+.081,side*1.537)
         hub.line(axle,fork,.079,0xfd8b30,'coat')
         hub.line(fork,bearing,.078,0xe96e2a,'coat')
         hub.rod(fork[0],fork[1],fork[2],.119,.192,0xffe9b6,'metal',PI*.5)
      }
   }
   const p=gondolas.at(x,Y+y,0),t=[coral,blue,0xf1bc5b,white][i%4]
   if(pod){pod(p,i);continue}
   p.put(cabinBody,0,-1.12,0,1.787,1.96,1.636,t,'paint')
   p.put(cabinBody,0,-1.01,0,1.824,1.417,1.721,0x315275,'glass')
   for(const side of [-1,1])p.box(side*.612,-1.013,0,.086,1.526,1.761,t,'coat')
   p.box(0,-.47,0,1.798,.097,1.757,i%2?warm:cyan,'neon')
   p.put(cabinBody,0,-.176,0,1.831,.172,1.756,white,'coat')
   p.rod(0,.011,0,.13,1.924,ink,'metal',PI*.5)
   p.box(0,-1.727,0,1.828,.093,1.736,white,'coat')
   for(const edge of [-1,1]){
      const face=edge*.865
      p.rod(0,.012,edge*.989,.138,.124,warm,'brass',PI*.5)
      p.box(.012,-1.097,face,.047,1.189,.054,ink,'metal')
      p.box(0,-1.404,face,1.186,.042,.049,white,'metal')
      p.box(edge*.895,-1.019,0,.051,1.281,.071,ink,'metal')
      p.box(0,-1.981,edge*.722,.933,.049,.047,ink,'coat')
   }
 }
 const base=steel.finish({name:'塔架'}).root,rot=hub.finish({name:'轮缘'}).root,crew=gondolas.finish({name:'座舱'}).root
 rot.position.y=Y
 root.add(base,rot,crew)
 const suspensions=[]
 crew.traverse(o=>{
  if(!o.isInstancedMesh)return
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false
  // Cabins hang plumb. Rotation, scale and depth stay exactly as built.
  const rest=new Float64Array(o.count*4),dst=o.instanceMatrix.array
  for(let j=0;j<o.count;j++){
   const k=j*16+12,x=dst[k],y=dst[k+1]-Y+1.05
   const i=Math.round(Math.atan2(y,x)*cabins/TAU)
   const [px,py]=pt(i)
   rest.set([px,py,x-px,dst[k+1]-py],4*j)
  }
  suspensions.push({o,rest,slide:o.geometry.bxSlide||0})
 })
 return {root,colliders:[{x:0,y:0,z:0,w:22.7,d:12.91,h:47,id:'wheel'}],anchors:[],
  update(dt,{clock=0,angle=null,opening=0}={}){
   const a=rot.rotation.z=angle??clock*.047,co=Math.cos(a),si=Math.sin(a)
   for(const {o,rest,slide} of suspensions){
    const dst=o.instanceMatrix.array
    for(let j=0,k=12;j<rest.length;j+=4,k+=16){
     const px=rest[j],py=rest[j+1]
     const y=px*si+py*co
     const gap=opening&&slide&&y< -R+.032?opening*slide*.542:0
     dst[k]=rest[j+2]+px*co-py*si+gap;dst[k+1]=rest[j+3]+y
    }
   }
   for(const m of crew.children)m.instanceMatrix.needsUpdate=true
  },dispose(){root.removeFromParent();root.traverse(m=>{if(m.isInstancedMesh)m.dispose()})}}
}
export function pier(b){
 b.box(0,-.39,0,42,.746,32,0x7f7c71,'wood')
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
    const p=b.at(-17.5+i*7,0,15.67*s)
    p.rod(0,-1.062,0,.345,2.677,ink,'metal')
    p.box(0,.172,0,.801,.136,.773,warm,'lit')
    if(i<5)p.line([0,.47,0],[7,.47,0],.081,0xe7cd9d,'paint')
    if(s>0){
       p.box(0,1.759,-.52,.178,3.618,.178,ink,'metal')
       p.rod(0,3.565,-.52,.241,.199,blue,'coat')
       p.put('ball',0,3.814,-.52,.411,.562,.411,0xffcc7d,'lit')
       p.rod(0,4.068,-.52,.27,.096,ink,'metal')
    }
   }
  b.box(s*19,-.412,0,.58,1.011,32.323,ink,'metal')
 }
}
export function shelter(b,{id=0,seed=8}={}){
 const side=id%2===0?1:-1
 for(const j of [-1,1]){
  const x=j*3.653
  b.box(x,1.427,-.491,.142,2.854,.158,ink,'metal')
  b.box(x,2.801,.184,.16,.118,2.24,ink,'metal')
  b.line([x,2,-.455],[x,2.864,.531],.045,0x64787b)
  b.solid(x,-.491,.2,.25,2.91,0,'shelter.post')
 }
 b.box(0,2.932,.028,8.41,.227,2.68,0xc6cdd1,'paint')
 b.box(0,3.081,.028,8.48,.083,2.71,ink,'metal')
 b.box(0,2.81,1.257,8.36,.067,.082,cyan,'neon')
 b.box(0,1.344,-.606,7.18,2.41,.082,0x35435c,'glass')
 for(let i=0;i<3;i++){
  const x=side*(-2.94+1.236*i)
  b.plane(x,1.54,-.551,1.182,1.81,0xffffff,streetAd(1+(i%2)))
 }
 b.plane(side*1.886,1.921,-.526,2.929,.736,0xffffff,board(id%2?'sta':'pier'))
 for(const s of [-1,1])b.box(s*3.894,1.452,.215,.09,2.857,1.646,ink,'metal')
 for(const s of [-1,1]){
   b.plane(3.947*s,1.512,.25,1.484,2.351,0xffffff,streetAd(s===side?1:2),s*PI/2)
   b.solid(3.894*s,.215,.123,1.679,2.871,0,'shelter.side')
 }
 b.solid(0,-.618,7.4,.158,2.471,0,'shelter.back')
 b.solid(0,0,8.418,2.68,.282,2.823,'shelter.roof')
 bench(b.at(1.682*side,0,.233),{shade:seed%3})
}
export function bayCanopy(b,{seed=1}={}){
 const r=seeded(seed)
 const poles=[[-5.5,3.51,-2.26],[5.63,4.52,-2.31],[5.72,3.72,2.22],[-5.67,4.46,2.311]]
 for(const [x,y,z] of poles){
   b.rod(x,y/2,z,.076,y,white,'paint')
   b.rod(x,.371,z,.131,.736,ink,'metal')
   b.rod(x,y,z,.108,.13,0xffcf72,'neon')
   b.solid(x,z,.182,.182,y,0,'lamp')
 }
 const canvas=(a,c,d,col)=>{
  const p=[],uv=[],ix=[],n=10
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
   const u=i/n,v=j/n,t=1-u-v,k=p.length/3
   for(let axis=0;axis<3;axis++)p.push(a[axis]*u+c[axis]*v+d[axis]*t-(axis===1?.653*4*(u*v+t*v+u*t):0))
   uv.push(u,v)
   if(i+j<n){
    ix.push(k,k+1,k+n+1-i)
    if(i+j<n-1)ix.push(k+1,k+n+2-i,k+n+1-i)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({side:T.DoubleSide})
  b.put(g,0,0,0,1,1,1,col,m)
 }
 canvas(poles[0],poles[1],poles[3],0xffe9bf)
 canvas(poles[1],poles[2],poles[3],0xf59451)
 for(let i=0;i<4;i++){
   const x=i*2.58-3.81
   bench(b.at(x,0,.99),{shade:i%3})
 }
}
