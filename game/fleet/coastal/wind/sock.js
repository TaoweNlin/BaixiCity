import * as T from 'three'
import {Deck,arc,pi,tau,K,ink,ice} from '../tour/kit.js'

const slices=15,around=16,chart=[]
for(let j=0;j<=around;j++){
 const a=tau*j/around
 chart.push([Math.cos(a),Math.sin(a)])
}
const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
const mouth=.263
export function socketRig(){
 const b=new Deck()
 arc(b,'z',[0,-.069,-.627],mouth,.016,K.inlay,28,6)
 for(let j=0;j<3;j++){
  const a=tau*j/3+pi*.5
  const tip=[mouth*Math.cos(a),mouth*Math.sin(a)-.069,-.627]
  b.rod([0,0,0],tip,.009,ink,5)
 }
 return b.geometry()
}
function skin(){
 const col=[],idx=[],c=new T.Color()
 for(let j=0;j<slices;j++){
  c.setHex(Math.floor(j/3)%2===0?0xf8612b:ice)
  const k=col.length/3
  for(let i=0;i<=around;i++){
   col.push(c.r,c.g,c.b,c.r,c.g,c.b)
   if(i){
    const d=k+2*i
    idx.push(d-2,d-1,d,d-1,d+1,d)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.name='风塔 / 风向袋'
 const p=new T.BufferAttribute(new Float32Array(col.length),3)
 const n=new T.BufferAttribute(new Float32Array(col.length),3)
 p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',p);g.setAttribute('normal',n)
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx)
 g.boundingSphere=new T.Sphere(new T.Vector3(0,-1,-1.67),2.331)
 g.boundingBox=new T.Box3(new T.Vector3(-.694,-2.574,-3.245),new T.Vector3(.694,.429,-.331))
 return g
}
export function streamer(anchor,shared,phase){
 const g=skin(),rig=new T.Mesh(shared.holder,shared.f.shell)
 const sock=new T.Mesh(g,shared.cloth)
 rig.name='风塔 / 转环'
 sock.name=g.name
 rig.userData.gi=sock.userData.gi=false
 sock.receiveShadow=true;rig.receiveShadow=true
 anchor.add(rig,sock)
 const p=g.attributes.position,n=g.attributes.normal
 const count=around+1
 let last=null
 function update(time,wind,tier){
  const shown=tier<2
  sock.visible=rig.visible=shown
  if(!shown||last===time)return
  if(tier===1&&last!==null&&Math.abs(time-last)<.057)return
  last=time
  const lift=smooth(wind/8.2)
  anchor.rotation.y=.117*Math.sin(1.286*time+phase)+.068*Math.sin(2.86*time+.463*phase)
  // The ring is fixed to the pole bridle. Follow a travelling curvature
  // wave with inextensible axial stations; the side seams never separate.
  let x=0,y=-.069,z=-.627
  for(let j=0;j<=slices;j++){
   const u=j/slices
   const windPhase=phase-(12.88+lift*2.124)*u+(3.418+lift*3.214)*time
   const tilt=smooth(u*3.813)*(.062+1.451*(1-lift))+.202*lift*u*Math.sin(windPhase)
   const yaw=.141*lift*u*Math.sin(windPhase*.718)
   const sp=Math.sin(tilt),cp=Math.cos(tilt),sy=Math.sin(yaw),cy=Math.cos(yaw)
   const step=j===0?0:2.36/slices
   x+=step*sy*cp;y-=step*sp;z-=step*cp*cy
   const r=mouth*(1-.572*u)
   for(let k=0;k<count;k++){
    const c=chart[k][0],s=chart[k][1]
    const a=c*cy+s*sy*sp,b=s*cp,d=c*sy-s*cy*sp
    const corrugation=1+.061*u*(2*c*c-1)*Math.sin(windPhase)
    const X=x+r*a*corrugation,Y=y+r*b*corrugation,Z=z+r*d*corrugation
    const start=2*(j*count+k)
    if(j<slices){p.setXYZ(start,X,Y,Z);n.setXYZ(start,a,b,d)}
    if(j>0){const i=start-2*count+1;p.setXYZ(i,X,Y,Z);n.setXYZ(i,a,b,d)}
   }
  }
  p.needsUpdate=true;n.needsUpdate=true
 }
 return {update,triangles:g.index.count/3+rig.geometry.index.count/3,dispose(){g.dispose()}}
}
