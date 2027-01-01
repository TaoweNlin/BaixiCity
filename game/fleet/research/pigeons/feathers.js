import {sides,sin,cos,tau,pi,tint,mix} from './shape.js'

const blue=0xa5b3c3,smoke=0x77899e,ink=0x273047,ash=0x536078,black=0x202535
const primary=0x3f4b64,edge=0x8999ad,shaft=0xc2cbd2
const shoulder=126
export const wrist=shoulder*.001

// Each wing wraps the shoulder to the back and then narrows into the
// folded primaries. The two bars belong to the curved feather envelope.
export function folded(b){
 for(const d of sides){
  function point(t,a,lift=0){
   const f=Math.max(.001,sin(pi*t))
   const u=f**.593*(1.389-.83*t)
   const w=20.3*u+lift,h=45.2*u+lift
   const X=43.2-30*t*t
   return [d*(X+w*cos(a)),9+8*t+h*sin(a)-24.8*t*t,55-216*t,t,.5+a/(pi*1.14)]
  }
  const n=b.choose(18,7,4),m=b.choose(13,6,3)
  if(!b.far)b.map='mantle'
  b.grid(n,m,(u,t)=>point(t,pi*(u*2-1)),(u,t,p)=>{
   if(t>.689)return tint(ash,black,t*.546)
   return tint(smoke,blue,.75-.208*sin(tau*u))
  },d>0,true)
  if(b.far)continue
  if(b.rich){
   for(const [start,finish,n,col]of [[.45,.963,6,ash],[.268,.732,7,0x95a5b9],[.131,.548,7,blue],[.045,.352,6,blue]]){
    for(let j=0;j<n;j++){
     const centre=((j+.5)*2/n-1)*1.32
     const tone=tint(col,j%2?shaft:ash,.054+.018*(j%4))
     b.grid(2,4,(s,v)=>{
      const w=s*2-1,angle=centre+w*1.39/n-.224*(1-v)
      const end=finish-.064*(1-cos(centre))-.069*w*w
      const t=mix(start,end,v)
      const l=.842+1.092*(1-w*w)+1.591*(1-finish)+.779*v
      return point(t,angle,l)
     },(u,t)=>u<.1?tint(tone,edge,.342):t>.89?tint(tone,ink,.139):tone,d>0)
    }
   }
  }
  b.map=null
 }
}

export function tail(b){
 const n=b.choose(10,5,3)
 if(b.rich)b.map='vane'
 const rows=b.rich?[0,.272,.68,.72,.907,.94,1]:[0,.682,.921,1]
 for(let i=0;i<n;i++){
  const x=(i+.5)*2/n-1
  b.grid(b.rich?2:1,rows.length-1,(u,t,j,k)=>{
   const v=rows[k],h=u*2-1,a=x+h*1.166/n
   return [a*mix(18.1,43.1,v),2.127-6.998*v+4.72*(1-a*a)+.569*(1-h*h)+i*.035,
    -v*(135-11.6*x*x-4.612*h*h)]
  },(u,t,p,k)=>{
   const v=rows[k]
   if(v>.693&&v<.926)return black
   return u===0?edge:i%2?primary:ash
  })
 }
 b.map=null
}
const wing=(s,t)=>[s,14*sin(t*pi*.886)+7.47*sin(pi*s/317)-7*t-4*s/316,
  mix(16+17*sin(pi*s/224),-123-17*sin(pi*s/316),t)]
function joint(d,x,u,h){
 const p=wing(x,u)
 return [p[0]*d,p[1]+h,p[2]]
}
// Sweep a rounded, cambered vane between its quill and its free edge.
// Long primaries separate at their tips; the secondaries stay interlocked.
function vane(b,d,a,e,r,colour,raise,n=4){
 const dx=e[0]-a[0],dz=e[2]-a[2]
 const length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length
 const at=(u,t)=>{
   const h=2*u-1
   const t0=1-(1-t)**1.189
   const wide=r*(.627+.414*sin(t0*pi))*h
   const cap=.614*(1-Math.sqrt(Math.max(0,1-h*h)))+.147*h
   const v=t0-r/length*cap*t0**3
   return [d*(a[0]+dx*v+wide*nx),mix(a[1],e[1],t)+raise+2.285*sin(t*pi)+1.071*(1-h*h),a[2]+dz*v+wide*nz]
 }
 b.map='vane'
 b.grid(n===6?4:2,n,at,(u,t)=>u===0?tint(colour,edge,.568):t>.931?tint(colour,ink,.511):colour,d<0)
 b.map=null
}
export function arm(b,d){
 if(b.far){
  b.grid(3,2,(s,t)=>[d*289*s,18*sin(s*pi),mix(17-53*s*s,-109-18*s,t)],smoke,d<0)
  return
 }
 const len=shoulder+13
 b.map='contour'
 b.grid(b.rich?9:4,b.rich?7:3,(s,t)=>joint(d,s*len,.891*t,0),(u,t)=>{
  if(t>.704)return ash
  return tint(blue,smoke,.13+.631*u)
 },d<0)
 b.map=null
 if(!b.rich)return
 for(let i=0;i<8;i++){
   const u=(i+.5)/8,x=3+u*117
   const p=wing(x,.237)
   vane(b,d,p,[x+u*13-11,-8.14+7*u,-132-16*sin(pi*u)],11.771,i%2?0x4e5d77:ash,-.312+i*.19,5)
 }
 // Overlapping rows of coverts, with narrow charcoal bands above the shafts.
 for(let j=0;j<2;j++)for(let i=0;i<7;i++){
   const u=(i+.5)/7
   const tone=tint(blue,smoke,.163*(i%3)+j*.2)
   b.grid(2,4,(s,t)=>{
    const h=s*2-1
    const x=4+u*121+10*h+3*t
    const v=.026+t*(.594-.232*j-.071*h*h)
    return joint(d,x,v,2.931+1.229*j+.96*(1-h*h))
   },tone,d<0)
 }
 for(const x of [67,96]){
  b.grid(3,8,(s,t)=>joint(d,x+(s-.5)*14.2+t*24,.109+.475*t,6.17),ink,d<0)
 }
 b.grid(10,4,(s,t)=>joint(d,len*s,.011+.166*t,6.614-4*t),0xaab7c9,d<0)
}
export function hand(b,d){
 const x0=b.rich?-12:-10
 // The primaries separate more at the tips. The first one is slightly
 // shorter than the next, giving the broad pointed pigeon silhouette.
 const ends=[[158,-28],[176,-56],[171,-82],[159,-104],[142,-121],[123,-136],
   [99,-147],[72,-149],[43,-148],[17,-139]]
 if(!b.rich){
  b.grid(6,2,(s,t)=>{
   const v=168*s
   return [d*v,9*sin(pi*t)-8*s*s,mix(24-68*s*s,-142+85*s**3,t)]
  },(u,t)=>u>.53||t>.6?primary:smoke,d<0)
  return
 }
 for(let i=0;i<ends.length;i++){
   const u=i/(ends.length-1)
   const begin=[11-13*u,9.2-5*u,21-62*u]
   const [x,z]=ends[i]
   vane(b,d,begin,[x,-12.041+8.46*u,z],i<2?13.13:16.48,tint(primary,ash,.281*(i%3)),.326*i,6)
 }
 b.map='contour'
 b.grid(8,6,(s,t)=>{
   const x=x0+s*(97-31*t-18*t*t),y=6+8.7*sin(pi*t)-4.98*s-2.71*t
   return [d*x,y,mix(32-17*s**2,-107.733+20.49*s*s,t)]
 },(u,t)=>t>.795?primary:smoke,d<0)
 b.map=null
 for(let i=0;i<6;i++){
  const t=i/5
  const x=-5+7*t
  const y=11+9*sin(t*pi)
  const z=25-86*t
  vane(b,d,[x,y,z],[75-22*t,4+5*sin(t*pi),z-29],15.422,i%2?smoke:0x8595ad,.255*i,4)
 }
}
