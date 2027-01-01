import {RepeatWrapping} from 'three'
import {Build,seeded,drawOnce} from '../../library/kit.js'
import {drawing,dimension,ground} from '../plan.js'
import {Panels,bar,signs,pi,tau,white,pale,steel,deep,aqua,lemon,honey,cedar} from './envelope.js'
import {badge} from './art.js'

let foliage
// A repeat of closely overlapping tea leaves gives the mounds density at
// walking height. New growth projects past the silhouette as real sprigs.
export function teaCover(){
 if(foliage)return foliage
 foliage=drawOnce('baixi.west.tea',512,256,(g,w,h)=>{
   const rand=seeded(21753)
   const grey=n=>'rgb('+n+','+n+','+n+')'
   g.fillStyle=grey(179);g.fillRect(0,0,w,h)
   function paint(x,y,a,light,l,r){
     g.save();g.translate(x,y);g.rotate(a)
     for(const s of signs){
       g.fillStyle=grey(s===1?light:light-20)
       g.beginPath();g.moveTo(-l*.4,0)
       g.quadraticCurveTo(0,s*r,l*.6,0);g.closePath();g.fill()
     }
     if(l>13){
        g.strokeStyle=grey(light+8);g.lineWidth=.75
        g.beginPath();g.moveTo(-l*.35,0);g.lineTo(l*.463,0);g.stroke()
     }
     g.restore()
   }
   for(let i=0;i<1397;i++){
      const cx=w*rand(),cy=h*rand(),t=rand()*tau
      const illumination=Math.floor(176+47*rand()+19*i/1397)
      for(let j=0;j<4;j++){
         const a=t+j*1.514+.4*rand(),l=9+11*rand(),r=4.4+5*rand()
         const x=cx+.52*l*Math.cos(a),y=cy+.52*l*Math.sin(a)
         const tint=illumination+Math.floor(11*rand())
         for(const X of [x,x+w,x-w])if(X>=-15&&X<=w+15){
            for(const Y of [y,y+h,y-h])if(Y>=-15&&Y<=h+15)paint(X,Y,a,tint,l,r)
         }
      }
   }
 },{unlit:false,bright:1.37})
 foliage.vertexColors=true
 foliage.roughness=.86
 foliage.map.wrapS=foliage.map.wrapT=RepeatWrapping
 return foliage
}

const palette=[
 [0x245639,0x37773e,0x548d3a,0x6da43a,0x98bd3c,0xa9ca4e,0xc8db66],
 [0x134c30,0x237243,0x3f9042,0x60a63e,0x79b23e,0x91c356,0xc0d969],
 [0x34592e,0x4d7434,0x78963c,0x8fb24b,0xaec646,0xc4d355,0xdae977],
 [0x11523e,0x28764f,0x41863d,0x5a9a42,0x74ad43,0x8bbc59,0xacd76c]
]
const mix=(a,b,t)=>a+t*(b-a)
const interp=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))
const midpoint=p=>[.5*(p[0]+p[2]),.5*(p[1]+p[3])]
const across=(p,t)=>[mix(p[0],p[2],t),mix(p[1],p[3],t)]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clamp=x=>Math.max(0,Math.min(1,x))

// Pair the two survey boundaries. Rounding *both* sides at the same station
// preserves the tapered headlands and keeps the rows out of the public trail.
function contour(r){
 const m=Math.ceil(r.outline.length/2),a=r.outline.slice(0,m),b=r.outline.slice(m).reverse()
 if(b.length<m)b.splice(2,0,interp(b[1],b[2],.658))
 const raw=a.map((p,j)=>[...p,...b[j]]),path=[raw[0]]
 for(let i=1;i<raw.length-1;i++){
   const v=raw[i],u=raw[i-1],w=raw[i+1]
   const mid=midpoint(v)
   const l=interp(v,u,Math.min(.296,3.3/dist(midpoint(u),mid)))
   const c=interp(v,w,Math.min(.296,3.3/dist(midpoint(w),mid)))
   for(let j=0;j<=4;j++){
     const t=j/4
     path.push(interp(interp(l,v,t),interp(v,c,t),t))
   }
 }
 path.push(raw.at(-1))
 const s=[0]
 for(let i=1;i<path.length;i++)s.push(s[i-1]+dist(midpoint(path[i]),midpoint(path[i-1])))
 function at(d){
   let i=s.findIndex(t=>t>d)
   if(i<0)return path.at(-1)
   if(!i)return path[0]
   return interp(path[i-1],path[i],(d-s[i-1])/(s[i]-s[i-1]))
 }
 return {at,length:s.at(-1)}
}
const cutCoordinate=([x,z])=>x+.094*(z+655)
function openings(curve,row){
 const of=t=>cutCoordinate(across(curve.at(t),row))
 const edge=.81
 let start=edge
 const end=curve.length-edge,spans=[]
 for(const x of [-747.85,-716.46]){
    if(of(2.6)>x||of(end-2.56)<x)continue
    let a=start,b=end
    for(let i=0;i<13;i++){
       const m=(a+b)/2
       if(of(m)<x)a=m
       else b=m
    }
    if(a-1.11>start+1.7)spans.push([start,a-1.11])
    start=b+1.11
 }
 if(end-start>1.8)spans.push([start,end])
 return spans
}
function sprout(m,start,seed,r,lit){
 const [x,y,z]=start
 for(let j=0;j<3;j++){
   const a=seed*1.954+j*2.138,U=Math.cos(a),V=Math.sin(a)
   const h=r*(.76+.265*Math.cos(a))
   const p=(t,off,v)=>[x+r*(t*U-off*V),y+v,z+r*(V*t+off*U)]
   const c=p(.568,-.287,h*.864),q=p(1,0,h),s=p(.56,.292,h*.817)
   const C=lit[4+(j%2)],D=lit[6-j%2]
   m.face(c,start,q,null,C);m.face(q,start,s,null,D)
 }
}
function crop(g,lod,path,row,a,b,key,tints){
 const cropMesh=g.mat(teaCover())
 const m=lod===2?4:lod?6:9
 const n=Math.max(4,Math.ceil((b-a)/(lod===2?5.5:lod?2.463:.732)))
 const phase=.9614*key
 const point=(t,v)=>{
   const s=mix(a,b,t),p=path.at(s),axis=Math.cos(v*pi)
   const taper=.621+.379*clamp(Math.min(s-a,b-s)/1.11)
   const off=.113+.006*Math.sin(phase+s*.308)
   const [x,z]=across(p,row+off*axis*taper)
   const y=ground(x,z)
   const h= .776+.08*Math.sin(phase+s*.43)+.048*Math.cos(phase*3.3+s*.72)
   const fleck=lod?0:.026*Math.sin(v*49.18+s*9.72+phase)
   return [x,y+.011+h*Math.pow(Math.max(0,Math.sin(pi*v)),.63)*taper+fleck,z]
 }
 const tint=(i,j)=>{
    const v=j/m
    const grain=Math.cos(i*7.443+j*1.187+phase)*.679+Math.sin(phase+i*.731)*.376
    return tints[Math.max(0,Math.min(6,Math.round(4.54*Math.sin(v*pi)+grain)))]
 }
 cropMesh.grid(n,m,point,tint,false,(b-a)/4.18)
 for(const t of [0,1]){
    const [x,,z]=point(t,.5),base=[x,ground(x,z)+.002,z]
    for(let j=0;j<m;j++){
      const p=point(t,j/m),q=point(t,(j+1)/m)
      cropMesh.face(t?q:p,t?p:q,base,null,tints[j%3])
    }
 }
 if(lod)return
 const leaf=g.mat('green'),count=Math.floor((b-a)*4.083)
 for(let i=0;i<count;i++){
    const theta=phase*1.2571+i*2.388
    const v=.5+.244*Math.cos(theta)
    const t=(i+.425+.31*Math.sin(theta*.731))/count
    const p=point(t,v)
    p[1]-=.059
    sprout(leaf,p,key*71+i,.172+.057*Math.cos(theta*.346),tints)
 }
}

function shoulders(b,path,a,c){
 // Contacts follow short chords in XYZ. Preserve both transverse picking
 // aisles and the paths between the eight terraced fields.
 const n=Math.ceil((c-a)/5.716)
 for(let i=0;i<n;i++){
    const left=path.at(mix(a,c,i/n)),right=path.at(mix(a,c,(i+1)/n))
    const [x,z]=midpoint(left),[X,Z]=midpoint(right)
    const angle=Math.atan2(z-Z,X-x)
    const y0=ground(x,z),y1=ground(X,Z)
    const w=(p)=>Math.abs((p[2]-p[0])*Math.sin(angle)+(p[3]-p[1])*Math.cos(angle))
    const width=Math.max(1.48,Math.min(w(left),w(right))*.807)
    b.solid((x+X)/2,(z+Z)/2,Math.hypot(X-x,Z-z)+.021,width,.712+Math.abs(y0-y1),Math.min(y0,y1)-.236,'plant')
 }
}
function sprinkler(b,t,key,lod){
 const [x,z]=midpoint(t),f=b.at(x,ground(x,z),z,key*.517)
 f.rod(0,.72,0,.047,1.458,steel,'metal')
 f.rod(0,1.42,0,.089,.119,deep,'paint')
 if(lod)return
 f.box(0,1.501,0,.412,.048,.043,steel,'metal')
 for(const s of signs)bar(f,[s*.201,1.501,0],[s*.27,1.56,0],.024,lemon)
 f.rod(0,1.337,0,.072,.031,white,'metal')
}
export function field(b,lod,index,curve){
 if(curve.outline)curve=contour(curve)
 const g=new Panels(b)
 for(let i=0;i<3;i++){
    const r=(i+.5)/3,key=index*5+i,tints=palette[(i+index)%4]
    for(const [a,c]of openings(curve,r)){
       crop(g,lod,curve,r,a,c,key,tints)
       if(i===1)shoulders(b,curve,a,c)
    }
 }
 if(lod<2){
   const a=1.47
   sprinkler(b,curve.at(index%2?curve.length-a:a),index,lod)
   if(index<5)sprinkler(b,curve.at(curve.length*.331),index+1,lod)
 }
 g.close()
}

export function hillsides(town){
 const strips=drawing.spaces.filter(q=>q.k==='field'&&q.name.startsWith('茶坞等高田'))
 strips.forEach((p,index)=>{
   const {x,z,w,d}=dimension(p.outline),curve=contour(p)
   const make=lod=>{
      const b=new Build()
      field(b,lod,index,curve)
      return b.finish({name:p.name+' / '+lod})
   }
   town.store(town.cells.add({id:'terrace.tea.'+index,x,z,y:ground(x,z),radius:Math.hypot(w,d)*.514+1.5,
         high:35,mid:136,reach:630,base:2,make}))
 })
}
