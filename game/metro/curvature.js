// Road station s stays in the original junction chord coordinates. The
// lateral section is displaced consistently for driving, city furniture,
// route guidance and rendering. Straight throats keep signals, zebra
// crossings and stop positions fixed. sin^3 gives C2 joins at both ends.
const {sin,cos,abs,hypot,max,min,PI}=Math
export function lateral(r,s){
 const b=r.bend
 if(!b||s<=b.apron||s>=r.length-b.apron)return 0
 const f=s*b.n/r.length,i=Math.floor(f)
 return b.samples[i]+(b.samples[i+1]-b.samples[i])*(f-i)
}
export function slope(r,s){
 const b=r.bend
 if(!b||s<=b.apron||s>=r.length-b.apron)return 0
 const t=(s-b.apron)*b.omega
 return b.gain*3*b.omega*sin(t)**2*cos(t)
}
export function roadAt(r,s,offset=0){
 const u=(r.b.x-r.a.x)/r.length,v=(r.b.z-r.a.z)/r.length
 const k=lateral(r,s)+offset,g=slope(r,s),d=1/Math.sqrt(1+g*g)
 return {x:r.a.x+u*s-v*k,z:r.a.z+v*s+u*k,u:(u-v*g)*d,v:(v+u*g)*d}
}
// Project adjoining oriented footprints onto the street normal. A cusp
// must never steal space from the 3.94 m pavement and building setback.
export function bendAvenues(plan){
 const bins=new Map(),key=(i,j)=>i+512*j,B=173
 for(const q of plan.sites){
    const i=Math.floor(q.x/B),j=Math.floor(q.z/B),k=key(i,j)
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push({x:q.x,z:q.z,w:q.w*.5,d:q.d*.5,c:cos(q.yaw),s:sin(q.yaw)})
 }
 let curved=0,peak=0,maxDrift=0,extra=0
 for(const [id,r]of plan.roads.entries()){
    if(r.bridge||r.link||r.pass||r.length<89)continue
    const {a,b,length:L}=r,u=(b.x-a.x)/L,v=(b.z-a.z)/L
    const n=2*Math.ceil(L/13.7),apron=Math.ceil(14.4*n/L)*L/n
    const space=[2.81,2.81]
    for(let i=Math.floor((min(a.x,b.x)-113)/B);i<=Math.floor((max(a.x,b.x)+113)/B);i++)
    for(let j=Math.floor((min(a.z,b.z)-113)/B);j<=Math.floor((max(a.z,b.z)+113)/B);j++){
       const lots=bins.get(key(i,j));if(!lots)continue
       for(const e of lots){
         const x=e.x-a.x,z=e.z-a.z,f=x*u+z*v,k=z*u-x*v
         const w=abs(u*e.c-v*e.s),h=abs(u*e.s+v*e.c),halfWidth=w*e.w+h*e.d
         if(f+halfWidth<apron||f-halfWidth>L-apron)continue
         const side=Number(k>0)
         space[side]=min(space[side],abs(k)-e.w*h-e.d*w-.5*r.w-4.08)
       }
    }
    const hash=(Math.imul(id+379,2654435761)>>>0)/4294967296
    let side=hash>.5?1:0
    if(space[side]<1.89&&space[1-side]>space[side])side=1-side
    const span=L-2*apron
    const goal=Math.tan((3.045+1.916*((hash*73.359)%1))*PI/180)
    const count=span*goal/(1.154700538*PI)>2.81||min(...space)>1.337&&hash<.272?2:1
    const omega=PI*count/span
    const gain=min(count>1?min(...space):space[side],goal/(1.154700538*omega))
    if(gain*1.154700538*omega<.052407779)continue
    const A=(side?1:-1)*gain,samples=new Float32Array(n+1)
    let arcLength=0
    for(let j=1;j<=n;j++){
       const s=L*j/n
       samples[j]=s<=apron||s>=L-apron?0:A*sin((s-apron)*omega)**3
       arcLength+=hypot(L/n,samples[j]-samples[j-1])
    }
    const degrees=Math.atan(gain*omega*1.154700538)*180/PI
    r.bend={samples,n,gain:A,omega,apron,degrees,arcLength,count}
    curved++;peak=max(peak,degrees);maxDrift=max(maxDrift,gain);extra+=arcLength-L
 }
 plan.bends={curved,peak,maxDrift,extra}
 return plan
}
