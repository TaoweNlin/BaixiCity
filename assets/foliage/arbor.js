/* A roadside tree is two batches per shape: swept sapwood and a single
 * canopy surface. All levels share the growth scaffold in pipeline/botany. */
import * as T from 'three'
import {seeded,PI,TAU,drawOnce,foot} from '../street/kit.js'
import {cookTree} from './botany.js'
import {leafSurface} from './sprigs.js'
import {sapwood} from './bark.js'
import {soil} from './fallen.js'
export {scatter} from './fallen.js'
const leaves=new Map()
function flower(g,x,y,d,r){
 g.save();g.translate(x,y);g.rotate(r()*TAU)
 const scale=r()*.14+.91
 g.scale(scale,scale)
 const a=Math.floor(r()*63+185),c=Math.min(255,a+15)
 g.fillStyle='rgb('+c+','+a+','+c+')'
 for(let i=0;i<5;i++){
  g.rotate(TAU/5)
  g.beginPath();g.moveTo(0,1);g.quadraticCurveTo(-.51*d,-.68*d,-d*.152,-d*.966)
  g.lineTo(0,-d*.79);g.lineTo(.153*d,-d*.965);g.quadraticCurveTo(.55*d,-.66*d,0,1);g.fill()
 }
 g.fillStyle='#db9975';g.beginPath();g.arc(0,0,d*.177,0,TAU);g.fill()
 g.restore()
}
function blade(g,x,y,a,d,r){
 g.save();g.translate(x,y);g.rotate(a)
 const c=145+110*r()|0
 g.fillStyle='rgb('+c+','+Math.min(255,c+8)+','+Math.floor(c*.89)+')'
 g.beginPath();g.moveTo(0,0)
 g.bezierCurveTo(-d*.34,-d*.32,-d*.25,-d*.64,0,-d)
 g.bezierCurveTo(d*.33,-d*.635,d*.33,-d*.182,0,0);g.fill()
 g.fillStyle='#ffffff26';g.beginPath();g.moveTo(0,0);g.lineTo(0,-d);g.bezierCurveTo(.28*d,-.53*d,.25*d,-.222*d,0,0);g.fill()
 g.restore()
}
export function sprays(kind='elm',variant=0){
 const name=kind+'.'+variant
 if(leaves.has(name))return leaves.get(name)
 const pink=kind==='cherry'
 const m=drawOnce('spray/'+name,512,512,(g,w,h)=>{
   const r=seeded(4655+variant*144)
   function twig(x,y,t,len,rank){
    const x1=x+len*Math.sin(t),y1=y-len*Math.cos(t)
    g.strokeStyle=pink?'#965553':'#675639';g.lineWidth=Math.max(.88,rank*1.64)
    g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()
    if(rank>=2){
     for(let j=-1;j<=1;j++){
       const q=t+j*(.71+r()*.421)-t*.29+(r()-.5)*.34
       twig(x1,y1,q,len*(.569+r()*.224),rank-1)
     }
    }else{
     for(let k=0;k<(pink?18:12);k++){
      const angle=TAU*r(),d=r()**.6*(pink?51:35)
      const px=x1+Math.cos(angle)*d,py=y1+Math.sin(angle)*d
      if(pink)flower(g,px,py,9.5+10.9*r(),r)
      else blade(g,px,py,t+(r()-.5)*4.57,26+26*r(),r)
     }
    }
   }
   g.lineCap='round'
   for(const j of [-1,0,1])twig(256,431,j*.616,108,4)
   g.globalCompositeOperation='destination-in'
   const mask=g.createRadialGradient(256,247,161,256,247,254)
   mask.addColorStop(0,'#fff');mask.addColorStop(.89,'#fff');mask.addColorStop(1,'#ffffff00')
   g.fillStyle=mask;g.fillRect(0,0,512,512)
 },{unlit:false})
 m.alphaTest=.388;m.side=T.DoubleSide;m.shadowSide=T.DoubleSide;m.roughness=.91
 m.envMapIntensity=.45
 // Distinct upper and lower surfaces keep the silhouette full against the sun.
 leaves.set(name,m);return m
}

export function arbor(b,{kind='elm',seed=1,size=1,lod=0,collision=true,pit=true}={},materials){
 const k=kind==='weeping'?0:Math.abs(seed%4)|0,r=seeded(seed*589+128)
 const {bark:shaft,leaves:crown,spec}=cookTree(kind,k,lod)
 const yaw=spec.old?0:TAU*r()
 const color=spec.pink?0xd1bdaf:0xccc1ac
 const light=new T.Color(1,1,1)
 if(!spec.pink)light.setRGB(.855+.238*r(),.89+.114*r(),.848+r()*.157)
 b.put(shaft,0,0,0,size,size,size,color,materials?.bark??sapwood(spec.pink),0,yaw)
 b.put(crown,0,0,0,size,size,size,light,materials?.leaves??leafSurface(),0,yaw)
 if(!pit&&!lod&&!spec.old)soil(b,yaw,size,materials?.soil)
 if(pit)foot(b,0,0,2.5*size,2.5*size)
 const w=spec.dbh*1.27*size
 if(collision){
    b.solid(0,0,w,w,2.62*size,0,'tree')
    b.boxes.at(-1).species=kind
 }
}
