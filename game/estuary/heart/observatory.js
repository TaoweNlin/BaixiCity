// An enclosed winter garden behind a circular curtain wall. The interior
// has a recessed slab, planting troughs and a ceiling hung from the reveal.
// The eccentric inner circle leaves a crescent of solid white on its west.
import {sin,cos,plus,oval,pearl,satin,stone,tube,white,clearPane,curtain} from './form.js'
import {at,local,sea,centre,hubY,outer,theta,divisions,champagne,celadon,ink} from './lune-shape.js'
import {foliage,terracePalm} from './sail.js'
import {garden as bouquet,parlourPalm} from './bouquet.js'

const dx=.627,dy=.307,X=centre+dx,Y=hubY+dy,R=7.235
const front=5.796,rear=-2.833,level=Y-3.601
const chord=x=>Math.sqrt(Math.max(0,R*R-x*x))

function loungeChair(m,k){
 const x=X+k*1.493,z=2.286
 const chair=local(m.b,x,level,z)
 const leather=k<0?0xff8756:0x27999d
 chair.rod(0,.158,0,.412,.316,0x896341,'metal')
 chair.rod(0,.397,0,.683,.337,leather,'coat',0,0,true)
 const g=m.page()
 const cross=t=>{
    const a=(t-.5)*4.132
    const p=(r,y)=>at(x+sin(a+k*.584)*r,level+y,z-cos(a+k*.584)*r)
    const y=.877+.373*cos(a)
    return [p(.644,.277),p(.746,y),p(.672,y+.073),p(.554,y+.035),p(.516,.522)]
 }
 let a=cross(0)
 for(let j=1;j<=14;j++){
    const c=cross(j/14)
    for(let i=0;i<4;i++)g.quad(c[i],a[i],a[i+1],c[i+1],i===3?leather:white)
    if(j===1||j===14){
       const p=j===1?a:c
       for(let i=1;i<4;i++){
          if(j===1)g.tri(p[0],p[i+1],p[i],white)
          else g.tri(p[0],p[i],p[i+1],white)
       }
    }
    a=c
 }
}
function garden(m){
 const {b,lod}=m,q=local(b,X,level,0)
 const half=chord(level-Y)
 const edge=front-.069
 const floor=m.page(stone)
 const A=at(X-half,level,rear),B=at(X-half,level,edge)
 const C=at(X+half,level,edge),D=at(X+half,level,rear)
 floor.quad(A,B,C,D,0xdeb887)
 const under=level-.344,halfBase=chord(under-Y)
 const l=at(X-halfBase,under,rear),r=at(X+halfBase,under,rear)
 const p=at(X-halfBase,under,edge),v=at(X+halfBase,under,edge)
 m.page().quad(p,v,C,B,white)
 floor.quad(p,l,r,v,0x92b2c8)
 floor.quad(l,p,B,A,white)
 floor.quad(v,r,D,C,white)
 m.pipe(plus(B,[0,-.119,0]),plus(C,[0,-.119,0]),.057,champagne,tube,5)
 for(const k of [-1,1]){
   const x=4.198*k
   q.box(x,.316,4.481,3.672,.627,1.142,0xf0ecda,'stone')
   q.box(x,.635,4.481,3.428,.066,.987,0x46724f,'stone')
   const n=lod?2:3
   for(let j=0;j<n;j++){
      const u=x+3.327*((j+.5)/n-.5)
      const root=at(X+u,level+.604,4.529),size=.954+.183*cos(j*2.62)
      if(lod)foliage(m,...root,1.984,size,j+3)
      else bouquet(m,...root,.756,size,31+j+k*7,k<0?1:0)
   }
   const p=at(X+k*3.745,level,1.149)
   m.pipe(p,plus(p,[0,.654,0]),.743,white,pearl,lod?6:10,.961,true)
   if(lod)terracePalm(m,...plus(p,[0,.636,0]),k<0?5.503:4.629,2.372*k)
   else{
      parlourPalm(m,plus(p,[0,.636,0]),k<0?5.503:4.629,2.372*k)
      q.box(x,.343,5.073,3.37,.063,.064,champagne,'metal')
      loungeChair(m,k)
   }
 }
 if(!lod){
    const carpet=oval(X,2.471,2.701,1.733,22).map(([x,z])=>{
       const p=at(x,level,z)
       return [p[0],p[2]]
    })
    m.cap(carpet,level+.021,0x45868b,stone)
    q.rod(0,.415,2.445,.129,.789,0xe4ad5b,'brass')
    q.rod(0,.808,2.445,.659,.113,0xeeeee2,'stone',0,0,true)
    for(let j=0;j<7;j++)q.box(0,.003,rear+.841+j*1.166,half*2,.006,.016,0xa67b51,'coat')
    for(let j=-4;j<=4;j++){
       const u=1.331*j
       const from=at(X+u,Y-chord(u)+.052,1.036)
       const to=at(X+u*.725,level-.209,4.675)
       m.pipe(from,to,.096,0x80aec6,satin,5,.063)
    }
 }
 for(let j=-2;j<=2;j++){
    const x=1.143*j,h=Y+1.325+.463*cos(1.717*j+.68),z=1.627+1.404*sin(j*1.37)
    const top=at(X+x,Y+chord(x),z),lamp=at(X+x,h,z),r=j===0?.654:.421
    m.pipe(top,lamp,.026,champagne,satin,4)
    b.put(lod?'globe':'ball',...lamp,r,r,r,j%2?0x99faf1:0xffd892,'neon')
    if(!lod){
       q.rod(x,h-level+r*.46,z,r*.238,r*.259,champagne,'metal')
       q.rod(x,h-level+r*.283,z,r*.511,r*.058,0xbb8243,'metal',0,0,true)
    }
 }
 if(!lod)q.anchor('light',0,5.11,2.46,0,{fixture:'canopy',color:0xffd186,power:3.853,reach:8.484})
}
function window(m,n){
 const {lod}=m
 const curtainWall=m.page(curtain,0x2468ad)
 const glass=lod<2?m.page(clearPane):null
 const centre=at(X,Y,rear),p=at(X,Y,front)
 const ray=u=>[R*cos(u),R*sin(u)]
 const uv=([x,y])=>[(x+R)/1.832,(y+R)/3.703]
 const windowPoint=([x,y],d)=>at(X+x,Y+y,d)
 for(let i=0;i<n;i++){
    const a=ray(theta(i,n)),c=ray(theta(i+1,n))
    curtainWall.tri(centre,windowPoint(a,rear),windowPoint(c,rear),
      white,[uv([0,0]),uv(a),uv(c)])
    if(glass)glass.tri(p,windowPoint(a,front),windowPoint(c,front),0x82d4e9)
 }
 if(lod===2)return
 const number=lod?4:8
 for(let j=0;j<number;j++){
   const u=(j+.5)/number,x=R*(2*u-1)
   const h=chord(x)
   m.pipe(at(X+x,Y-h,front+.016),at(X+x,Y+h,front+.016),.049,0xa9c7cc,satin,5)
 }
 for(const h of [level-Y-.142,3.426]){
   const d=chord(h)
   m.pipe(at(X-d,Y+h,front+.018),at(X+d,Y+h,front+.018),.077,white,pearl,5)
 }
 garden(m)
}
export function conservatory(m){
 const {lod}=m,n=divisions[lod]
 const metal=m.page(satin),light=m.page(tube),enamel=m.page()
 const strip=(r,amount,z,wall=true)=>Array.from({length:n},(_,j)=>{
    const t=theta(j,n)
    const x=centre+amount*dx+r*cos(t),y=hubY+amount*dy+r*sin(t)
    return at(x,y,wall?sea(x,y)+z:z)
 })
 const sweep=(a,b,g,c)=>{
    for(let i=0;i<n;i++){
       const j=(i+1)%n
       g.quad(a[i],a[j],b[j],b[i],c)
    }
 }
 const back=strip(outer+.067,0,-.081)
 const top=strip(outer-.284,0,.934)
 const hinge=strip(R+.376,1,1.004)
 const lip=strip(R,1,.314)
 const frame=strip(R,1,front,false),wall=strip(R,1,rear,false)
 if(lod===2){
    sweep(back,top,enamel,white)
    sweep(top,hinge,enamel,white)
    sweep(hinge,lip,light,champagne)
    sweep(lip,wall,metal,0x3b7687)
 }else{
    const a=strip(outer-.041,0,.547)
    const b=strip(outer-.126,0,.72)
    const high=strip(R+.699,.679,1.198)
    const c=strip(R+.219,1,.891)
    const d=strip(R+.113,1,.642)
    sweep(back,a,metal,0x4c89a6)
    sweep(a,b,metal,champagne)
    sweep(b,top,enamel,white)
    sweep(top,high,enamel,white)
    sweep(high,hinge,enamel,white)
    sweep(hinge,c,light,0xffd27d)
    sweep(c,d,metal,0xe4a75b)
    sweep(d,lip,metal,0x936535)
    sweep(lip,frame,enamel,0xb2d9e2)
    sweep(frame,wall,metal,ink)
    if(!lod){
       const band=strip(R,1,front+.037,false)
       const trace=strip(R+.094,1,.63)
       for(let j=0;j<n;j++){
          const k=(j+1)%n
          m.pipe(band[j],band[k],.068,champagne,satin,5)
          m.pipe(trace[j],trace[k],.029,celadon,tube,4)
          if(j%2===0)m.pipe(frame[j],wall[j],.084,0x71b8cd,satin,4)
          if(j%7===0)m.pipe(top[j],high[j],.023,0xabc3cf,satin,4)
       }
    }
 }
 window(m,n)
}
