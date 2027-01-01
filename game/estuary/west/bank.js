// Fit a planting ellipse to both banks of the walking route, coping and
// surveyed shop approaches. The candidates are local to each small garden.
import {drawing,pointInRing,ground} from '../plan.js'
import {seeded} from '../../library/kit.js'
import {Garden,site} from './horticulture.js'
import {leafSurface} from '../../pipeline/sprigs.js'
import {bar,tau,porcelain,cedar,honey} from './envelope.js'

const margin=.182,edges=new Map()
function boundary(ids){
 const signature=ids.join(',')
 if(edges.has(signature))return edges.get(signature)
 const limits=[]
 function trim(p,closed,pad){
    if(p.length<2)return
    const count=p.length-(closed?0:1)
    const segments=[]
    for(let j=0;j<count;j++){
       const [x,z]=p[j],[X,Z]=p[(j+1)%p.length]
       const u=X-x,v=Z-z,l=u*u+v*v
       if(l>.0001)segments.push({x,z,u,v,l})
    }
    const x=p.map(q=>q[0]),z=p.map(q=>q[1])
    limits.push({segments,pad,closed,p,xMin:Math.min(...x)-pad,xMax:Math.max(...x)+pad,zMin:Math.min(...z)-pad,zMax:Math.max(...z)+pad})
 }
 for(const w of drawing.ways)if(ids.includes(w.id))trim(w.points,false,w.w*.5+margin)
 for(const p of drawing.spaces)if(ids.includes(p.id))trim(p.outline,true,.233)
 for(const h of drawing.houses)if(ids.includes(h.id)){
    trim(h.outline,true,.242)
    trim(h.approach||[],false,.859)
 }
 for(const k of drawing.icons)if(ids.includes(k.id))trim(k.outline,true,.155)
 edges.set(signature,limits)
 return limits
}
export class Border extends Garden{
 constructor(b,lod,exclusions){
    super(b,lod)
    this.edges=boundary(exclusions)
 }
 clearance(x,z,long,short,a){
    const c=Math.cos(a),s=Math.sin(a)
    const r=Math.max(long,short)*1.13
    let ratio=1
    for(const q of this.edges){
      if(x<q.xMin-r||x>q.xMax+r||z<q.zMin-r||z>q.zMax+r)continue
      if(q.closed&&pointInRing(x,z,q.p))return 0
      for(const p of q.segments){
         const x0=x-p.x,z0=z-p.z,t=Math.max(0,Math.min(1,(x0*p.u+z0*p.v)/p.l))
         const dx=x0-t*p.u,dz=z0-t*p.v,d2=dx*dx+dz*dz
         if(d2>(r+q.pad)**2)continue
         const d=Math.sqrt(d2)
         if(d<q.pad+.093)return 0
         const extent=Math.hypot(long*(dx*c-dz*s),short*(dx*s+dz*c))/d
         ratio=Math.min(ratio,(d-q.pad)/Math.max(.001,extent*1.097))
      }
    }
    return ratio
 }
 bed(x,z,rx,rz,yaw,h,name='laurel'){
    const k=this.clearance(x,z,rx,rz,yaw)
    if(k>.372)super.bed(x,z,k*rx,k*rz,yaw,h*(.47+.53*k),name)
 }
 stone(x,z,rx,rz,h,yaw=0,solid=h>.491){
    const k=this.clearance(x,z,rx,rz,yaw)
    if(k>.561)super.stone(x,z,rx*k,rz*k,h*k,yaw,solid&&h*k>.489)
 }
 // The same plan can carry a low irregular drift on the water side,
 // while leaving slots on the steepest faces for stone and clump bamboo.
 border(id,spacing,off,width,height,palette,key){
    const r=drawing.spaces.find(s=>s.id===id)
    const p=r.outline
    const points=p.map(([x,z],i)=>{
       const prev=p[(i+p.length-1)%p.length],next=p[(i+1)%p.length]
       const dx=next[0]-prev[0],dz=next[1]-prev[1],L=Math.hypot(dx,dz)
       const sign=(x-r.x)*(-dz)+(z-r.z)*dx<0?-1:1
       const k=sign*off*(1+.221*Math.sin(i+key))/L
       return [x-dz*k,z+dx*k]
    })
    points.push(points[0])
    this.row(points,spacing,width,height,palette,key)
 }
}

// Clump bamboo on the high garden banks. Each shaft is bent a little
// differently. The internodes and the sprays are independent silhouettes.
function spray(m,p,a,size,hue,index){
 const X=Math.sin(a),Z=Math.cos(a),r=size*.316
 const end=[p[0]+size*X,p[1]+.369*size,p[2]+size*Z]
 const edge=(v,h,k)=>[v[0]+r*Z*h,v[1]+h*.059+k*size,v[2]-r*X*h]
 const U=(index%4+.021)*.25
 m.face(edge(p,-1,0),edge(p,1,0),edge(end,1,.039),edge(end,-1,-.123),hue,[.24,.24,U,.255])
}
export function bamboo(g,x,z,H,k){
 if(g.clearance(x,z,.699,.648,.087)<.77)return
 const {b,lod}=g,rng=seeded(k+31298),leaf=lod===2?null:g.mat(leafSurface())
 const stem=g.mat('green')
 const n=lod===2?3:lod?4:6
 const dark=[0x486b48,0x707f41,0x337147],light=[0x8aa853,0xb4c663,0x8bc971]
 for(let j=0;j<n;j++){
    const angle=tau*rng(),c=Math.cos(angle),s=Math.sin(angle),l=H*(.632+rng()*.438)
    const r=.127+.323*rng(),a=.157+.798*rng()
    const y=ground(x+r*c,z+r*s)
    const p=(u,off=0)=>[x+c*(r+a*u*u),y+l*u+off,z+s*(r+a*u*u)]
    const count=lod===2?2:lod?4:7,w=lod===2?.068:.057
    for(let i=0;i<count;i++){
       const u=i/count,v=(i+1)/count
       bar(b,p(u,-.054),p(v,.015),w*(1-u*.559),dark[j%3],'green')
       if(!lod)bar(b,p(v,-.034),p(v,.029),w*(1.195-u*.618),light[j%3],'green')
    }
    const sprigs=seeded(k+j*4789)
    if(leaf){
      for(let i=0;i<(lod?5:12);i++){
         const u=.454+.513*sprigs(),t=i*2.39996+angle
         spray(leaf,p(u),t,(.144+.087*sprigs())*H,i%4?light[i%3]:dark[j%3],i)
      }
    }else{
      for(let i=0;i<3;i++){
         const t=angle+2.399964*i,xx=Math.cos(t),zz=Math.sin(t)
         const q=p(.724+.119*i)
         const point=(off,v,d)=>[q[0]+H*(v*xx-off*zz),q[1]+d*H,q[2]+H*(v*zz+off*xx)]
         const C=point(.009,.253,.024)
         const A=point(-.071,.151,.089),B=point(.067,.138,.097)
         stem.face(q,A,C,B,light[i]);stem.face(B,C,A,q,dark[i])
      }
    }
 }
 g.bed(x,z,.936,.713,.231,.533,'woodruff')
}

// Brushed cedar screen. Posts follow grade independently so the open
// bottom rail does not sink into the uphill half of the screen.
export function louvres(b,lod,x,z,a,w,H=1.733,tone=0x2c5b56){
 const {f,floor}=site(b,x,z,a)
 const n=Math.ceil(w/2.8)
 for(let j=0;j<=n;j++){
    const u=(j/n-.5)*w,y=floor(u,0)
    f.box(u,y+H*.45,0,.162,H+.19,.164,tone,'paint')
    f.box(u,y+H+.034,0,.24,.071,.241,honey,'wood')
    f.box(u,y+.142,0,.229,.334,.227,porcelain,'stone')
    if(j===n)continue
    const v=u+w/n,Y=floor(v,0)
    f.solid((u+v)*.5,0,w/n,.166,H+.2+Math.abs(Y-y),Math.min(y,Y)-.074,'fence')
    for(const h of [.445,H-.227])bar(f,[u,y+h,0],[v,Y+h,0],.059,tone,'metal')
    if(lod===2){
       f.box((u+v)*.5,(y+Y+H+.117)*.5,0,w/n,H-.376,.071,cedar,'paint',0,Math.atan2(Y-y,v-u))
    }else{
       const m=Math.round(w/n/(lod?.276:.178))
       for(let i=0;i<m;i++){
          const t=(i+.5)/m,U=u+(v-u)*t
          f.box(U,floor(U,0)+H*.5+.062,.087,lod?.201:.103,H-.283,.099,(i+j)%5?honey:cedar,'wood',-.297)
       }
    }
 }
}
