// Planting and stonework on the actual ground surface. Coordinates are
// measured in plan so every ring follows the slope, even on the return side.
import {seeded} from '../../library/kit.js'
import {leafSurface} from '../../pipeline/sprigs.js'
import {ground} from '../plan.js'
import {Panels,pi,tau,signs,honey,cedar,steel,pale,porcelain,carbon} from './envelope.js'
import {teaCover} from './plantation.js'

const shrub={
  laurel:[0x1d513d,0x3d7845,0x5b9442,0x86b94c,0xb3d683],
  reed:[0x42632c,0x6b8538,0x90b644,0xb9cf4f,0xe1e993],
  woodruff:[0x234d2d,0x3a7249,0x409664,0x69b355,0x9cd782],
  crimson:[0x325637,0x5a8b3b,0xbd424a,0xfa5556,0xff91a2],
  mallow:[0x29553b,0x498047,0xc0678e,0xff86ae,0xffc5cf],
  lilac:[0x255338,0x4b8456,0x7864a8,0xbd93e1,0xf1c8ff],
  iris:[0x20593e,0x317b5d,0x5e74c9,0x7ba5ef,0xbaceff],
  gold:[0x305935,0x487a36,0xe49238,0xfeb942,0xffeb88],
  ivory:[0x36513d,0x568144,0xdcca98,0xfff0ca,0xfffef0]
}
const grass=[0x59913a,0x90b744,0x409664,0xa4bb54]
const stone=[0x6c8080,0x8f9fa1,0xabb7a6,0xa4abad,0xb8bfac,0x869b9c]
const seededAt=(x,z,k=0)=>seeded(941831+Math.floor(x*607)+Math.round(z*359)+53*k)
const blend=(a,b,t)=>a+(b-a)*t
const habitat=(x,z,a)=>{
 const c=Math.cos(a),s=Math.sin(a)
 return (u,v,h)=>{
    const X=x+u*c+v*s,Z=z-u*s+v*c
    return [X,ground(X,Z)+h,Z]
 }
}
export function site(b,x,z,a=0){
 const c=Math.cos(a),s=Math.sin(a),y=ground(x,z)
 const f=b.at(x,y,z,a)
 const floor=(u,v)=>ground(x+u*c+v*s,z-u*s+v*c)-y
 return {f,floor}
}
function leaf(m,p,t,r,h,tilt,tint,key){
 const c=Math.cos(t),s=Math.sin(t),k=.5*r
 const at=(u,v)=>[p[0]+r*tilt*v*c-k*u*s,p[1]+h*v+.072*h*u,p[2]+r*tilt*v*s+k*u*c]
 const U=(key%4+.019)*.25,V=(3-Math.floor(key/4)+.019)*.25
 m.face(at(-1,0),at(1,0),at(1,1),at(-1,1),tint,[.241,.241,U,V])
}
function corolla(m,p,t,r,tilt,tint){
 const c=Math.cos(t),s=Math.sin(t)
 const at=(u,v)=>[p[0]+r*(v*c-u*s),p[1]+r*tilt*v,p[2]+r*(v*s+u*c)]
 m.face(at(-1,-1),at(1,-1),at(1,1),at(-1,1),tint,[.241,.241,.755,.755])
}

export class Garden extends Panels{
 constructor(b,lod){
   super(b)
   this.lod=lod
 }
 // A column of scalloped planting. A low opaque mass carries the distant
 // hue. Only the near tiers unfurl the individually tilted leaf sprays.
 bed(x,z,rx,rz,yaw,h,name='laurel'){
   const shade=shrub[name],flower=!['laurel','reed','woodruff'].includes(name)
   const at=habitat(x,z,yaw),lod=this.lod
   const stem=seededAt(x,z),phase=tau*stem(),sway=tau*stem()
   const n=lod===2?7:lod?10:Math.max(14,Math.min(28,Math.floor(4*rx+4*rz)))
   const rim=(t,r,H)=>{
     const l=r*(.972+.06*Math.sin(3*t+phase)+.104*Math.sin(2*t+sway)+.044*Math.sin(7*t))
     return at(rx*l*Math.cos(t),-rz*l*Math.sin(t),H+.063*h*Math.sin(4*t+sway)*r)
   }
   const mesh=this.mat(lod===2?'green':teaCover())
   const rings=lod===2?2:lod?3:5
   const shell=(u,v)=>{
      const t=u*tau,r=Math.cos(v*pi*.5)
      const y=h*Math.sin(v*pi*.5)-.154*(1-v)**5
      return rim(t,r,y)
   }
   mesh.grid(n,rings,shell,(i,j)=>{
      if(!j)return shade[0]
      if(j<.66*rings)return shade[1]
      return shade[i%3===1?3:2]
   },false,Math.ceil(rx+rz))
   if(lod===2)return
   const needles=this.mat(leafSurface())
   const random=seededAt(x,z,1)
   const count=Math.max(8,Math.round(Math.min(111,20+29*Math.sqrt(rx*rz))*(lod?.552:1)))
   for(let j=0;j<count;j++){
     const a=j*2.399964+phase,t=.235+.766*Math.sqrt(random())
     const [X,Y,Z]=rim(a,t,h*Math.sqrt(Math.max(0,1-t*t)))
     const r=(.521+.357*random())*Math.min(1.19,.627+h*.574)
     const col=flower?grass[j%4]:shade[(j%3)+2]
     leaf(needles,[X,Y-.109*h,Z],-.366*random()-a-yaw,r,h*.388+.256*random(),.517,col,8+(j%4))
   }
   if(!flower)return
   const buds=seededAt(x,z,2),clusters=Math.max(3,Math.round(Math.min(48,3+rx*rz*3.67)))
   for(let j=0;j<clusters;j++){
      const t=Math.sqrt((j+.5)/clusters)*.811,u=2.399964*j+sway
      const [X,Y,Z]=rim(u,t,h*Math.sqrt(1-t*t))
      const r=(.094+.089*buds())*Math.min(1.16,.601+h*.721)
      for(let k=0;k<(lod?3:10);k++){
         const angle=k*2.399964+phase,rho=Math.sqrt((k+.46)/(lod?3:10)),d=1.096*r*rho
         const bloom=[X+d*Math.cos(angle),Y+r*(1.031-.861*rho*rho),Z+d*Math.sin(angle)]
         corolla(needles,bloom,angle,r*(lod?.994:.647),-.117-rho*.935,shade[3+((k+j)%3>0?1:0)])
      }
   }
 }
 row(knots,spacing,r,h,palette,key=0){
    const rng=seeded(193612+key*75971)
    let gap=0,i=0
    for(let k=0;k<knots.length-1;k++){
       const [x,z]=knots[k],[X,Z]=knots[k+1]
       const dx=X-x,dz=Z-z,l=Math.hypot(dx,dz)
       if(l<.011)continue
       const a=Math.atan2(-dz,dx)
       while(gap<l){
          const u=gap/l,off=(rng()-.5)*.516*r
          this.bed(x+u*dx-off*dz/l,z+u*dz+off*dx/l,r*(.773+.357*rng()),r*(.51+.249*rng()),
             a+.344*(rng()-.5),h*(.74+.47*rng()),palette[i++%palette.length])
          gap+=spacing*(.861+.292*rng())
       }
       gap-=l
    }
 }
 // Boulders sit slightly into the earth, with an irregular footprint and
 // chipped crown. Solid contacts are confined to the larger stones.
 stone(x,z,rx,rz,h,yaw=0,solid=h>.491){
    const rand=seededAt(x,z,6),mesh=this.mat('stone'),n=this.lod?6:9
    const y=ground(x,z),c=Math.cos(yaw),s=Math.sin(yaw)
    const point=(t,k,H)=>{
       const u=rx*k*Math.cos(t),v=-rz*k*Math.sin(t)
       return [x+u*c+v*s,y+H,z-u*s+v*c]
    }
    const rim=[],cap=[],foot=[]
    for(let j=0;j<n;j++){
       const t=tau*j/n,r=.813+.269*rand()
       foot.push(point(t,r*.801,-.264-.13*rz))
       rim.push(point(t,r,h*(.291+.228*rand())))
       cap.push(point(t+.054,r*(.317+.389*rand()),h*(.805+.215*rand())))
    }
    const centre=[x-.06*rx,y+h*.988,z+.1*rz]
    for(let j=0;j<n;j++){
       const k=(j+1)%n
       mesh.face(foot[j],foot[k],rim[k],rim[j],stone[j%2])
       mesh.face(rim[j],rim[k],cap[k],cap[j],stone[(j%4)+1])
       mesh.face(cap[j],cap[k],centre,null,stone[j%2+3])
    }
    if(solid)this.b.solid(x,z,rx*1.34,rz*1.399,h+.233,y-.245,'boulder',yaw)
 }
 // Gravel islands and flat stepping stones drape on grade. Their maximum
 // non-colliding lip is smaller than the curb at the adjacent crossing.
 stoneMat(x,z,rx,rz,yaw,col,H=.024,regular=0){
    const at=habitat(x,z,yaw),mesh=this.mat('stone'),rand=seededAt(x,z,13)
    const n=regular||(this.lod===2?9:this.lod?13:20),phase=rand()*tau
    const point=(i,k)=>{
       const a=tau*i/n,r=regular?k:k*(.946+.11*Math.sin(3*a+phase)+.047*Math.sin(5*a-phase))
       return at(r*rx*Math.cos(a),-r*rz*Math.sin(a),H)
    }
    const centre=at(0,0,H)
    for(let j=0;j<n;j++){
       const u=point(j,1),v=point(j+1,1)
       if(rx+rz>4){
          const p=point(j,.543),q=point(j+1,.543)
          mesh.face(u,v,q,p,col)
          mesh.face(p,q,centre,null,col)
       }else mesh.face(u,v,centre,null,col)
       if(H>.057&&this.lod<2)mesh.face([u[0],u[1]-H-.031,u[2]],[v[0],v[1]-H-.031,v[2]],v,u,col)
    }
 }
 steps(line,span,radius,col,key){
    const random=seeded(key),n=line.length
    let carry=0,j=0
    for(let i=1;i<n;i++){
       const [x,z]=line[i-1],[X,Z]=line[i],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz)
       if(!L)continue
       while(carry<L){
          const x0=blend(x,X,carry/L),z0=blend(z,Z,carry/L),s=j%2?1:-1
          this.stoneMat(x0+.142*dz/L*s,z0-.142*dx/L*s,radius*.833,radius*(.984+.327*random()),
            Math.atan2(-dz,dx)+.416*(random()-.5),col[j++%col.length],.065+.013*random())
          carry+=span*(.934+.118*random())
       }
       carry-=L
    }
 }
 grass(x,z,r=.3,h=.325,number=8){
    if(this.lod===2)return
    const m=this.mat(leafSurface()),random=seededAt(x,z,11)
    for(let j=0;j<(this.lod?Math.ceil(number*.51):number);j++){
       const angle=j*2.39996+.322*random(),size=.737+.471*random()
       const X=x+r*Math.cos(angle),Z=z+r*Math.sin(angle)
       leaf(m,[X,ground(X,Z)-.026,Z],angle,h*.946,h*size,.486,grass[j%4],j%3)
    }
 }
}

export function bench(b,lod,x,z,a,width=2.513,back=true,accent=0x255567){
 const {f,floor}=site(b,x,z,a)
 f.solid(0,0,width,.629,back?1.068:.662,-.163,'bench')
 f.box(0,.409,0,width,.12,.642,honey,'wood')
 if(back)f.box(0,.771,-.301,width,.306,.084,cedar,'wood',0,0,-.129)
 for(const s of signs){
    const X=s*(width*.5-.269),lo=floor(X,0)-.11
    f.box(X,(.414+lo)*.5,0,.113,.414-lo,.487,accent,'metal')
    if(back)f.box(X,.646,-.347,.095,.581,.062,accent,'metal',0,0,-.131)
    if(!lod){
       f.box(0,.469,s*.147,width,.015,.013,cedar,'wood')
       if(back)f.box(0,.77+s*.081,-.252,width,.019,.023,honey,'wood')
    }
 }
}

export function beacon(b,lod,x,z,H=.873,col=0x274657){
 const {f}=site(b,x,z)
 f.solid(0,0,.234,.234,H,-.054,'post')
 f.box(0,H*.384,0,.181,H*.833,.177,col,'metal')
 f.box(0,H-.133,0,.24,.256,.244,0xffde96,'lit')
 f.box(0,H+.021,0,.334,.061,.326,col,'metal')
 if(lod===2)return
 f.box(0,.046,0,.312,.109,.316,carbon,'stone')
 f.box(0,H-.263,0,.266,.051,.268,porcelain,'stone')
 if(!lod)for(const s of signs){
   f.box(0,H-.136,.127*s,.042,.261,.031,col,'metal')
   f.box(.123*s,H-.136,0,.028,.264,.04,col,'metal')
 }
}
