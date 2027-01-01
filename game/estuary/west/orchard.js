// Only the trees inside the orchard use this profile. The city tree pass
// retains its original cell, trunk contact and distance thresholds.
import {seeded} from '../../library/kit.js'
import {leafSurface} from '../../pipeline/sprigs.js'
import {drawing,pointInRing} from '../plan.js'
import {Panels,pi,tau} from './envelope.js'
import {teaCover} from './plantation.js'

const plot=drawing.spaces.find(q=>q.name==='林檎园')
const foliage=[0x2f7048,0x4e9236,0x689d42,0x86bb34,0xa1c43b,0x9bd452]
const red=[0xca2032,0xe12c36,0xf24931,0xff6c2c,0xfda225,0xffc72c]
const templates=new Map()
const plus=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]]
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)}
function branch(mesh,a,b,r,R,n,hue){
 const along=unit(b.map((v,k)=>v-a[k]))
 const side=unit(cross(along,Math.abs(along[0])>.881?[0,0,1]:[1,0,0]))
 const normal=cross(along,side)
 const point=(p,h,i)=>{
    const c=h*Math.cos(tau*i/n),s=h*Math.sin(tau*i/n)
    return p.map((v,k)=>v+c*side[k]+s*normal[k])
 }
 for(let j=0;j<n;j++){
   mesh.face(point(a,r,j),point(a,r,j+1),point(b,R,j+1),point(b,R,j),hue)
 }
}

function fruit(sheet,c,rad,tone,lod){
 const n=lod?5:8
 const u=(i,r,h)=>plus(c,rad*r*Math.cos(tau*i/n),rad*h,-rad*r*Math.sin(tau*i/n))
 const rings=lod?[[.275,-.765],[.967,0],[.538,.793]]:[[.248,-.855],[.78,-.568],[.973,.137],[.902,.68],[.538,.886]]
 for(let j=0;j<n;j++){
    for(let i=1;i<rings.length;i++){
       const a=k=>u(k,...rings[i-1]),b=k=>u(k,...rings[i])
       const k=Math.min(red.length-1,tone+(i>2?1:0))
       sheet.face(a(j),a(j+1),b(j+1),b(j),red[k])
    }
    const v=i=>u(i,...rings.at(-1)),p=i=>u(i,...rings[0])
    sheet.face(v(j),v(j+1),u(0,0,.661),null,red[tone])
    sheet.face(p(j+1),p(j),u(0,0,-.804),null,red[tone])
 }
}

function canopy(sheet,p,w,h,base,n){
 // Unequal, interlocked cushions leave the fruit visible through the
 // forks. A broad upper shoulder avoids exposed triangular fan peaks.
 const phase=p[0]*3.17-p[2]*2.41
 const rows=n===4?3:5
 const at=(u,v)=>{
   const a=tau*u,t=pi*(v-.5),r=w*Math.cos(t)*(.963+.102*Math.sin(a*3+phase)+.051*Math.sin(a*5))
   return plus(p,r*Math.cos(a)+.084*Math.sin(t),h*Math.sin(t)+.106*r*Math.sin(a*2+phase),-r*Math.sin(a)-.079*Math.sin(t))
 }
 sheet.grid(n,rows,at,(i,j)=>foliage[Math.min(4,base+Math.floor((j+.2)*2.76/rows))])
}

function leaves(sheet,p,a,w,h,tilt,col,key){
 const u=Math.cos(a),v=Math.sin(a),r=w*.537
 const c=plus(p,u*w*.73,h,v*w*.73)
 const edge=(P,s,t)=>plus(P,-v*s*r,tilt*t+tilt*s*.44,u*s*r)
 const U=(key%4+.016)*.25,V=.253
 sheet.face(edge(p,-1,0),edge(p,1,0),edge(c,.922,1),edge(c,-.922,1),col,[.243,.243,U,V])
}

// A shared open-centre scaffold with low lateral boughs carries both
// fruit and leaves. The main forks remain in the same place at all tiers.
function nursery(seed,lod){
 const key=seed*3+lod
 if(templates.has(key))return templates.get(key)
 const batch=[],g=new Panels({put(geo,x,y,z,w,h,d,c,mat){batch.push([geo,mat])}})
 const bark=g.mat('wood'),cluster=g.mat(teaCover())
 const leavesMesh=lod===2?null:g.mat(leafSurface())
 const crop=g.mat('coat'),rand=seeded(481124+seed*1938)
 const spine=[[0,-.161,0],[.021,.662,-.043],[-.096,1.483,.066],[.066,2.19,.084],[.122,3.034,-.181],[.172,3.81,-.058]]
 for(let j=0;j<5;j++){
   const a=spine[j],c=spine[j+1]
   branch(bark,plus(a,0,-.091,0),plus(c,0,.103,0),.162-.021*j,.146-.023*j,lod===2?4:lod?6:9,0x70513d)
 }
 const n=8
 for(let i=0;i<n;i++){
    const t=i/(n-1),a=tau*rand()*.106+i*2.39996,span=1.894+.306*rand()-.343*t
    const h=2.713+1.461*t+rand()*.154
    const start=spine[i<3?2:i<6?3:4]
    const joint=[.523*span*Math.cos(a-.163),h-.553,.487*span*Math.sin(a-.163)]
    const end=[span*Math.cos(a),h,span*Math.sin(a)]
    branch(bark,start,joint,.082,.059,lod?4:6,0x835843)
    branch(bark,joint,end,.059,.031,lod?4:5,0x866242)
    for(let j=0;j<(lod===2?2:3);j++){
       const az=a+(j-1)*1.196
       const p=plus(end,.59*Math.cos(az),.114+.072*Math.sin(i*5.4+j),.59*Math.sin(az))
       const at=plus(p,-.166*Math.cos(a),.104,-.166*Math.sin(a))
       const w=lod===2?1.091:lod?.719:.617
       canopy(cluster,at,w,(lod===2?.624:.461)+.122*t,(i+j+seed)%2,lod===2?4:lod?6:8)
       if(!lod)branch(bark,end,p,.034,.011,4,0x856549)
       const detail=seeded(i*1999+j*377+seed*1141+497)
       if(leavesMesh){
         const count=lod?14:47
         for(let k=0;k<count;k++){
           const b=az+2.399963*k+.353*detail(),u=.08+.571*detail()
           const top=detail()
           const root=plus(at,u*Math.cos(b),top*.751-.375,u*Math.sin(b))
           const colour=foliage[Math.min(5,Math.floor(1.69+.955*detail()+top*2.667))]
           leaves(leavesMesh,root,b,.613+.328*detail(),top*.851-.354,.077+.234*detail(),colour,k%4)
         }
       }
       if(j===1&&i%2!==0||lod===2&&(i%2!==0||j!==1)||lod===1&&j!==0)continue
       const R=.11+.033*detail()
       const e=plus(p,.217*Math.cos(az),-.468-.154*detail(),.217*Math.sin(az))
       if(lod<2){
          branch(bark,p,e,.027,.016,4,0x725339)
          leaves(leavesMesh,plus(e,0,R*.88,0),az+.623,.379,.115,.084,foliage[2],i%4)
       }
       fruit(crop,e,R,(seed+i+j)%6===3?4:(seed+j+i)%3,lod)
    }
 }
 canopy(cluster,[.093,4.117,-.082],.993,.765,1,lod===2?4:7)
 if(leavesMesh)for(let i=0;i<(lod?33:92);i++){
    const a=2.399964*i,t=rand(),r=Math.sqrt(1-t*t)*.817
    leaves(leavesMesh,[r*Math.cos(a),4.067+t*.733,r*Math.sin(a)],a,.79,.335+t*.116,.18,foliage[i%3+2],i%4)
 }
 g.close()
 templates.set(key,batch)
 return batch
}

export function fruiting(b,p,lod){
 const {x,y,z}=p
 if(p.t!=='pine'||x< -553||x> -504||z< -694||z> -647||!plot||!pointInRing(x,z,plot.outline))return false
 const flag=p.flag??0,shape=flag%3
 const scale=.914+.061*Math.sin(flag*.75)+.083*(p.size??1)
 for(const [geo,mat]of nursery(shape,lod))b.put(geo,x,y,z,scale,scale,scale,0xffffff,mat,0,p.yaw||0)
 return true
}
