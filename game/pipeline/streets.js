// Polyline and centripetal curves share a distance parameter. A small
// spatial index serves wheel contacts, speed limits, map queries and walking.
import * as T from 'three'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const meters=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
const size=24,cell=x=>Math.floor(x/size),id=(i,j)=>j*16384+i
function frames(track){
 for(let i=0;i<track.length;i++){
   const a=track[Math.max(0,i-1)],b=track[Math.min(track.length-1,i+1)],q=track[i]
   const t=1/Math.max(.000000001,meters(a,b))
   q.tx=(b.x-a.x)*t;q.tz=(b.z-a.z)*t
   q.nx=-q.tz;q.nz=q.tx;q.yaw=Math.atan2(q.nx,q.nz)
   q.s=i?a.s+meters(a,q):0
 }
}
export class Line{
 constructor(name,nodes,options={}){
   this.name=name
   const {width=8.4,walk=4.52,spacing=2.4,lane=2,type='urban',speed=12.5,group='default',priority=1,links=true}=options
   if(nodes.length<2||nodes.some(a=>a.length<2||!a.every(Number.isFinite)))throw Error('路段坐标无效 '+name)
   this.w=width;this.walk=walk;this.lane=lane;this.type=type;this.speed=speed;this.group=group;this.priority=priority;this.links=links
   this.t=nodes.map(p=>({x:p[0],z:p[1],y:p[2]||0}))
   if(nodes.length>2){
     const spline=new T.CatmullRomCurve3(this.t.map(o=>new T.Vector3(o.x,o.y,o.z)))
     spline.arcLengthDivisions=Math.max(200,nodes.length*44)
     this.t=spline.getSpacedPoints(Math.max(nodes.length,Math.ceil(spline.getLength()/spacing))).map(p=>({x:p.x,z:p.z,y:p.y}))
     if(group==='upland'||group==='westbank'){
       // Preserve surveyed junction knots even when uniform resampling
       // lands just before them. A T-turn attaches to the same vertex.
       for(const [x,z,y=0] of nodes.slice(1,-1)){
        let best=Infinity,k=-1
        for(let i=1;i<this.t.length-1;i++){
          const d=(this.t[i].x-x)**2+(this.t[i].z-z)**2
          if(d<best){k=i;best=d}
        }
        if(k>0&&best<spacing*spacing)this.t[k]={x,z,y}
       }
     }
   }else{
     const [a,b]=this.t,n=Math.ceil(meters(a,b)/spacing)||1
     this.t=Array.from({length:n+1},(_,i)=>({x:a.x+(b.x-a.x)*(i/n),z:a.z+(b.z-a.z)*(i/n),y:a.y+(b.y-a.y)*(i/n)}))
   }
   this.junctions=[]
   frames(this.t)
   this.length=this.t.at(-1).s
   this.at=this.at.bind(this)
 }
 at(s,side=0){
   const a=this.t,n=a.length-1,k=clamp(s,0,this.length)
   let i=Math.min(n-1,Math.max(0,Math.floor(k*n/this.length)))
   while(i>0&&a[i].s>k)i--
   while(i<n-1&&a[i+1].s<k)i++
   const p=a[i],q=a[i+1],h=(k-p.s)/(q.s-p.s||1),ex=s-k
   let u=p.tx+(q.tx-p.tx)*h,v=p.tz+(q.tz-p.tz)*h
   const f=1/Math.max(.001,Math.sqrt(u*u+v*v));u*=f;v*=f
   return {s,x:p.x+(q.x-p.x)*h-v*side+u*ex,y:p.y+(q.y-p.y)*h,z:p.z+(q.z-p.z)*h+u*side+v*ex,tx:u,tz:v,nx:-v,nz:u,yaw:Math.atan2(-v,u)}
 }
 // Ranges on which it is safe to draw a continuous kerb, fence or hedge.
 intervals(margin=0,a=0,b=this.length){
   let x=a
   const out=[]
   for(const junction of this.junctions){
     const left=junction.s-junction.half-margin,right=junction.s+junction.half+margin
     if(left>x+.1&&x<b)out.push([x,Math.min(left,b)])
     x=Math.max(x,right)
   }
   if(x<b-.1)out.push([x,b])
   return out.filter(([s,e])=>e>s+.06)
 }
}
export class Roads{
 constructor(){
   this.grid=new Map()
   this.byName=new Map()
   this.roads=[];this.intersections=[]
 }
 add(name,nodes,opt={}){
   if(this.byName.has(name))throw Error('重复路段 '+name)
   const road=new Line(name,nodes,opt)
   this.roads.push(road)
   this.byName.set(name,road)
   return this.index(road)
 }
 index(road){
   const {t}=road,extent=road.w*.5+road.walk+.6
   for(let i=1;i<t.length;i++){
    const p=t[i-1],q=t[i],u=q.x-p.x,v=q.z-p.z
    const k=q.s-p.s
    if(k<.001)continue
    const seg={p,q,line:road,tx:u/k,tz:v/k,u,v,k}
    for(let x=cell(Math.min(p.x,q.x)-extent);x<=cell(Math.max(p.x,q.x)+extent);x++){
     for(let z=cell(Math.min(p.z,q.z)-extent);z<=cell(Math.max(p.z,q.z)+extent);z++){
      const key=id(x,z)
      if(!this.grid.has(key))this.grid.set(key,[])
      this.grid.get(key).push(seg)
     }
    }
   }
   return road
 }
 get(name){return this.byName.get(name)}
 hit(x,z,range=0){
   const entries=this.grid.get(id(cell(x),cell(z)))
   if(!entries)return null
   let best=Infinity,current=null,s=0,lateral=0,y=0
   for(let i=0;i<entries.length;i++){
     const v=entries[i],a=x-v.p.x,b=z-v.p.z,t=a*v.tx+b*v.tz
     if(t<-.39||t>v.k+.39)continue
     const side=b*v.tx-a*v.tz
     const r=v.line.halfAt?.(v.p.s+t)??v.line.w*.5
     const dist=Math.abs(side)
     if(dist>r+v.line.walk+range)continue
     const f=dist-r+Math.max(0,-t,t-v.k)*.831
     if(f<best){best=f;current=v;s=v.p.s+t;lateral=side;y=v.p.y+t/v.k*(v.q.y-v.p.y)}
   }
   return current?{s,lateral,line:current.line,y}:null
 }
 // Intersect with the uncut splines first. Chop the excess asphalt on the
 // far side of a T junction, preserving a short overlap for watertight joins.
 // Reindex colliders, traffic and road meshes on the same final coordinates.
 trim(limits){
   for(const r of this.roads){
     const pair=limits[r.name]??limits[r.group]
     if(!pair||!r.junctions.length)continue
     const a=r.junctions[0],b=r.junctions.at(-1)
     const from=a.s<pair[0]?Math.max(0,a.s-.274):0
     const to=r.length-b.s<pair[1]?Math.min(r.length,b.s+.274):r.length
     if(to-from<9||!(from||to<r.length))continue
     const first=r.at(from),last=r.at(to)
     r.t=[first,...r.t.filter(v=>v.s>from+.003&&v.s<to-.003),last]
     frames(r.t);r.length=r.t.at(-1).s;r.clippedStart=from
   }
   this.grid.clear()
   for(const r of this.roads)this.index(r)
   return this.connect()
 }
 connect(){
   for(const r of this.roads)r.junctions.length=0
   this.intersections.length=0
   const seen=new Set()
   for(const street of this.roads){
    if(!street.links)continue
    for(let i=1;i<street.t.length;i++){
      const p=street.t[i-1],b=street.t[i]
      const entries=this.grid.get(id(cell(p.x),cell(p.z)))
      if(!entries)continue
      for(const right of entries){
       if(right.line===street||!right.line.links)continue
       const u=b.x-p.x,v=b.z-p.z,dx=right.p.x-p.x,dz=right.p.z-p.z
       const det=u*right.v-v*right.u
       if(Math.abs(det)<.0001)continue
       const a=(dx*right.v-dz*right.u)/det,t=(dx*v-dz*u)/det
       if(a<-.000001||a>1.000001||t<-.000001||t>1.000001)continue
       const x=p.x+u*a,z=p.z+v*a,y=p.y+(b.y-p.y)*a
       if(Math.abs(y-(right.p.y+(right.q.y-right.p.y)*t))>.621)continue
       const key=[street.name,right.line.name].sort().join('|')+'.'+Math.round(x)+'.'+Math.round(z)
       if(seen.has(key))continue
       seen.add(key)
       const angle=Math.abs(det)/((b.s-p.s)*right.k)
       if(angle<.29)continue
       const factor=1/Math.max(.621,angle)
       const leftS=p.s+a*(b.s-p.s),rightS=right.p.s+t*right.k
       const joint={x,z,y,name:key,street,right:right.line,leftS,rightS}
       this.intersections.push(joint)
       street.junctions.push({s:leftS,half:(.5*right.line.w+1.952)*factor,other:right.line,joint})
       right.line.junctions.push({s:rightS,half:(.5*street.w+1.952)*factor,other:street,joint})
      }
    }
   }
   for(const r of this.roads)r.junctions.sort((a,b)=>a.s-b.s)
   return this
 }
}
