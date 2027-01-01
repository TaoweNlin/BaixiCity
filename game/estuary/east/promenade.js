// Park displays face their nearest public path. The two-sided measuring
// station can also be read from the inland edge of the rain garden.
import {PI,turn,Pad,seq,mix,blue,steel,mist,ink,frost,sea,light,azure,sun,coral} from './skin.js'
import {tube} from './harbour-water.js'
import {badge} from './quay-signs.js'
const chalk=0xfff5d9,bronze=0xc77825,gold=0xf5b443,brass=0xffda83,slate=0x184771
const circle=(r,n)=>seq(n-1,(_,i)=>[r*Math.sin(turn*i/n),r*Math.cos(turn*i/n)])

// Closed latitude rings retain a single welded pole and a continuous
// silhouette even on the eyes, cheeks and other small convex inlays.
export function orb(pad,lod,at,r,tint,mat='coat',angle=0,wide=false){
 const [cx,cy,cz]=at,[rx,ry,rz]=r
 const n=(wide?[32,20,10]:[16,10,6])[lod],m=(wide?[18,11,6]:[9,6,4])[lod]
 const {p,uv,ix}=pad.bucket(tint,mat),base=p.length/3
 const c=Math.cos(angle),s=Math.sin(angle)
 const point=(x,y,z,u,v)=>{p.push(cx+x*c-y*s,cy+x*s+y*c,cz+z);uv.push(u,v)}
 point(0,-ry,0,.5,0)
 for(let j=1;j<m;j++){
    const a=PI*(j/m-.5),v=Math.cos(a)
    for(let i=0;i<n;i++){
       const t=turn*i/n
       point(rx*v*Math.sin(t),ry*Math.sin(a),rz*v*Math.cos(t),i/n,j/m)
       const A=base+1+(j-1)*n+i,B=base+1+(j-1)*n+(i+1)%n
       if(j===1)ix.push(base,B,A)
       else ix.push(A-n,B-n,B,A-n,B,A)
       if(j===m-1)ix.push(base+1+(m-1)*n,A,B)
    }
 }
 point(0,ry,0,.5,1)
}
export function displayBase(b,lod,r,id,trim){
 const pad=new Pad(),n=[48,32,16][lod],d=r*.748
 pad.slab(circle(r,n),.008,.069,mist,'stone')
 pad.slab(circle(d+.226,n),.074,.207,blue,'concrete')
 pad.slab(circle(d+.139,n),.267,.063,trim,'lit')
 pad.slab(circle(d+.176,n),.321,.159,chalk,'stone')
 if(lod<2){
    pad.wall(circle(d+.231,n),.174,.047,steel,'metal')
    const halo=seq(n,t=>[Math.sin(t*turn)*(r-.239),.082,Math.cos(t*turn)*(r-.239)])
    tube(pad,halo,.021,trim,'paint',5)
    for(let i=0;i<24;i++){
       const a=i*turn/24
       b.box((r-.26)*Math.sin(a),.104,(r-.26)*Math.cos(a),.083,.028,i%3?.171:.309,i%3?blue:trim,'metal',a)
    }
 }
 pad.commit(b)
 // Chord strips preserve the small walkable apron around a circular base.
 const step=2*(d+.14)/9
 for(let i=-4;i<=4;i++){
    const span=Math.sqrt((d+.14)**2-(i*step)**2)
    b.solid(0,i*step,span*2,step+.008,.489,0,'quay.base')
 }
 for(const side of [-1,1]){
    const p=b.at(0,0,0,side>0?0:PI)
    p.box(0,.721,d-.137,2.585,.542,.243,slate,'metal',0,0,-.201)
    badge(p,id,0,.744,d+.012,2.418,.424,0,-.201)
    if(!lod){
       for(const sx of [-1,1])p.rod(sx*1.237,.736,d-.009,.017,.052,brass,'metal',PI/2)
    }
 }
}

// A variable-pitch, five-blade casting. Pressure and suction faces follow
// different camber curves and meet along a machined tip and two edges.
function blade(pad,lod,phase){
 const n=[22,10,4][lod],m=[10,4,2][lod]
 const surface=side=>seq(n,t=>seq(m,k=>{
    const v=2*k-1
    const radius=.413+1.845*t-.241*v*v*t**4
    const chord=.171+.427*Math.sin(PI*t)**.81+.207*t
    const a=phase+.155+.568*t**1.62+v*chord/radius
    const camber=.254*(1-v*v)*(.973-.442*t)
    const z=.361*v*(1-.484*t)-.183*t+camber+side*(.038+.042*(1-t)+.027*(1-v*v))
    return [Math.cos(a)*radius,Math.sin(a)*radius,z]
 }))
 const front=surface(1),back=surface(-1)
 pad.grid(front,gold,'metal',{flip:true})
 pad.grid(back,bronze,'metal')
 pad.strip(front[n],back[n],brass,'metal',true)
 pad.strip(front.map(r=>r[0]),back.map(r=>r[0]),bronze,'metal',true)
 pad.strip(front.map(r=>r[m]),back.map(r=>r[m]),brass,'metal')
}
export function memorial(root,item,lod){
 const b=root.at(item.x,0,item.z,-.134)
 displayBase(b,lod,3.162,'screw',sun)
 const y=3.129,q=b.at(0,y,0),pad=new Pad()
 b.solid(0,-.606,1.858,1.127,3.014,.424,'quay.pedestal')
 b.solid(0,-.028,4.257,.95,3.442,1.359,'quay.screw')
 for(const s of [-1,1]){
    b.line([s*.971,.482,-.592],[s*.221,y-.112,-.592],.225,slate,'metal',true)
    b.box(s*.914,.623,-.574,.772,.304,.865,steel,'metal')
    if(lod<2)b.line([s*1.181,.631,-.589],[s*.473,y-.244,-.589],.066,brass,'metal',true)
 }
 for(let i=0;i<5;i++)blade(pad,lod,i*turn/5)
 // The open steel yoke sits behind the tips and ties back into the pedestal.
 const ring=seq([54,31,15][lod],t=>{
    const a=mix(.376*PI,-1.178*PI,t)
    return [2.542*Math.cos(a),2.542*Math.sin(a),-.635]
 })
 tube(pad,ring,.131,slate,'metal',lod===2?4:8,[0,0,1])
 if(lod<2){
    tube(pad,ring.map(([x,y,z])=>[x,y,z+.124]),.029,light,'lit',5,[0,0,1])
    for(const end of [ring[0],ring.at(-1)])orb(pad,lod,end,[.183,.183,.155],sun)
    for(let i=0;i<=24;i++){
       const t=mix(.376*PI,-1.178*PI,i/24)
       const length=i%4===0?.231:.111
       q.line([2.514*Math.cos(t),2.514*Math.sin(t),-.752],[(2.514+length)*Math.cos(t),(2.514+length)*Math.sin(t),-.752],.024,mist,'metal',true)
    }
 }
 q.rod(0,0,-.421,.433,1.211,steel,'metal',PI/2,0,!lod)
 q.rod(0,0,.066,.529,.876,bronze,'metal',PI/2,0,!lod)
 q.rod(0,0,.464,.571,.123,brass,'metal',PI/2,0,!lod)
 orb(pad,lod,[0,0,.538],[.386,.386,.316],gold,'metal',0,true)
 if(lod<2){
    for(let i=0;i<10;i++){
       const a=i*turn/10
       q.rod(.462*Math.cos(a),.462*Math.sin(a),.548,.041,.059,steel,'metal',PI/2)
    }
    q.rod(0,0,-1.047,.487,.116,slate,'metal',PI/2)
    q.rod(0,0,-1.124,.322,.077,sun,'paint',PI/2)
 }
 pad.commit(q)
}
function ruler(q,lod){
 q.box(0,1.685,.256,1.214,2.612,.178,slate,'metal')
 q.box(0,1.707,.365,.466,2.419,.077,ink,'glass')
 const span=2.324,height=span*3.8/6
 q.box(0,.551+height*.5,.416,.356,height,.042,sea,'paint')
 q.box(0,.551+height,.446,.69,.115,.052,sun,'lit')
 if(lod===2)return
 q.box(0,.543+height*.5,.448,.063,height,.024,light,'lit')
 for(let i=0;i<=30;i++){
    const y=.551+span*i/30,w=i%5?.162:.27
    for(const s of [-1,1])q.box(s*(.548-w*.5),y,.355,w,i%5?.022:.042,.027,i>24?sun:frost,'paint')
 }
}
function dial(b,lod,y){
 const p=b.at(0,y,0)
 p.rod(0,0,0,1.532,.594,steel,'metal',PI/2,0,true)
 p.rod(0,0,.001,1.461,.689,blue,'paint',PI/2,0,lod!==2)
 for(const s of [-1,1]){
    const q=p.at(0,0,0,s>0?0:PI)
    // The pointer and liquid column both mark the same 3.8 m reference.
    const a=turn*(-.37+.74*3.8/6)
    badge(q,'scale',0,0,.352,2.841,2.841)
    q.box(.439*Math.sin(a),.439*Math.cos(a),.407,.086,1.377,.073,coral,'paint',0,-a)
    q.rod(0,0,.411,.163,.165,blue,'metal',PI/2)
    if(lod===2)continue
    q.rod(0,0,.517,.091,.091,sun,'metal',PI/2)
    q.box(.577*Math.sin(a),.577*Math.cos(a),.451,.03,1.119,.026,0xffd277,'lit',0,-a)
    for(let j=0;j<12;j++){
       const t=j*turn/12
       q.rod(1.493*Math.sin(t),1.493*Math.cos(t),.302,.031,.063,mist,'metal',PI/2)
    }
 }
}
export function tideGauge(root,item,lod){
 const b=root.at(item.x,0,item.z,.084),pad=new Pad()
 displayBase(b,lod,3.57,'tide',light)
 b.solid(0,0,2.353,.951,3.465,.308,'quay.scale')
 b.solid(0,0,3.607,1.146,3.588,2.762,'quay.dial')
 b.box(0,1.734,0,1.434,2.65,.622,whiteMetal,'metal')
 b.box(0,.622,0,2.619,.318,1.051,blue,'metal')
 for(const s of [-1,1]){
    ruler(b.at(0,0,0,s>0?0:PI),lod)
    const side=seq(lod===2?4:lod?9:18,t=>{
       const y=.566+4.366*t
       return [s*(.878+.841*t+.441*Math.sin(PI*t)**3),y,0]
    })
    tube(pad,side,.197,whiteMetal,'paint',lod===2?4:8,[0,0,1])
    if(lod===2)continue
    for(const edge of [-1,1])tube(pad,side.map(([x,y])=>[x,y,.184*edge]),.045,s>0?sea:azure,'metal',6,[0,0,1])
    b.line([s*1.132,2.741,0],[s*.483,1.044,0],.105,steel,'metal',true)
    b.box(s*1.586,4.551,0,.668,.382,.397,steel,'metal')
    b.rod(s*1.957,4.551,0,.231,.112,sea,'paint',0,PI/2)
 }
 dial(b,lod,4.377)
 if(lod===2)b.box(0,6.043,0,.415,.647,.366,sun,'paint')
 if(lod!==2){
    b.rod(0,5.938,0,.136,.491,steel,'metal')
    orb(pad,lod,[0,6.185,0],[.325,.325,.241],sun,'lit')
    const crest=seq(lod?12:32,t=>{
       const a=mix(-.14,PI+.14,t)
       return [Math.cos(a)*1.888,4.398+Math.sin(a)*1.703,-.132]
    })
    tube(pad,crest,.046,light,'lit',5,[0,0,1])
    for(const s of [-1,1]){
       const base=b.at(s*1.484,0,0)
       base.rod(0,.681,0,.349,.315,mist,'metal')
       base.rod(0,.866,0,.294,.096,azure,'paint')
       base.rod(0,.932,0,.127,.093,light,'lit')
    }
 }
 pad.commit(b)
}
const whiteMetal=0xd6eef5
