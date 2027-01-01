import {TAU,PI} from '../../library/kit.js'
import {Mill,white,navy,aqua,orange,bronze,pearl,satin,lit,membrane} from '../heart/form.js'
import {pipe} from '../north/loft.js'
const {sin,cos,pow,abs,sqrt}=Math
const salt=0xf5ead6,ocean=0x0062ab,ink=0x123c60,blue=0x27c8dc,lemon=0xffda38
const schemes=[[orange,navy,lemon],[blue,white,ocean],[lemon,ink,orange],[0xe93a53,white,lemon],[0x205cba,aqua,white],[0x4ed58b,ink,lemon]]
// Each shape is a sequence of sections from the tailblock through the
// widest rail to a nose with rocker. The inlaid paint uses the same sections.
export function board(m,x,y,z,h,width,style,tilt=.12){
 const [primary,stripe,tip]=schemes[style%6]
 const L=style%3,G=m.page(pearl),lod=m.lod
 const Y=(t,u)=>[x+u,t*h+y,z+tilt*h*t+.167*pow(t,5)]
 const edge=t=>width*.5*(.971+.096*sin(t*PI)-.056*cos(t*TAU))*pow(.0001+sin(t*PI),.251+.07*L)
 const sample=(t,a)=>{
    const p=Y(t,edge(t)*sin(a))
    p[2]+=cos(a)*(.076+.007*L)*pow(.0001+sin(t*PI),.272)
    return p
 }
 const n=lod===2?8:lod?14:22,sides=lod===2?10:lod?16:28
 // Cut the surface itself along the pinstripe boundaries. No staircase
 // caused by rounding a graphic to the nearest section.
 const cuts=[.163,.228,.666,.732,.759,.784,.863]
 const knots=[...new Set([...Array.from({length:n+1},(_,i)=>i/n),...cuts,.011,.032,.966,.992])].sort((a,b)=>a-b)
 const paint=(t,a)=>{
    const shift=sin(a)*[.083,-.073,.062][L]+.015*cos(2*a+style)
    const w=t<.15?t/.15:t>.863?(1-t)/.137:1
    return sample(t-shift*w,a)
 }
 for(let i=1;i<knots.length;i++){
   const t=knots[i-1],T=knots[i]
   for(let j=0;j<sides;j++){
      const a=j*TAU/sides,b=(j+1)*TAU/sides
      const s=(t+T)*.5
      const band=s>.163&&s<.228||s>.666&&s<.732||s>.759&&s<.784
      const color=abs(cos((a+b)*.5))<.248?white:s>.863?tip:band?stripe:primary
      G.quad(paint(t,a),paint(t,b),paint(T,b),paint(T,a),color)
   }
 }
 if(lod===2)return
 const thread=t=>{const p=sample(.038+t*.912,0);p[2]+=.004;return p}
 pipe(m,thread,.009,white,pearl,14,5)
 const b=m.b
 const s=sample(.514,0)
 const ring=b.at(...s)
 ring.put('ring',0,0,.011,.279,.279,.268,stripe,'coat',tilt)
 ring.put('ring',0,0,.012,.209,.209,.347,tip,'paint',tilt)
 ring.line([0,.068,.022],[.048,-.072,.014],.018,stripe,'paint')
 ring.line([0,.068,.022],[-.048,-.072,.014],.018,stripe,'paint')
 if(!lod)for(const r of [-.066,.066]){
   const q=m.page(satin),a=sample(.207,PI),c=sample(.102,PI)
   a[0]+=r;c[0]+=r
   const e=[x+r,c[1]+.039,c[2]-.19]
   q.tri(a,c,e,ink);q.tri(c,a,e,ink)
 }
}
export function storeRack(b,lod,styles=[1,0,2,3]){
 const m=new Mill(b,{name:'白浪 · 板架'},lod)
 const W=styles.length*.907+.352
 b.box(0,.149,.274,W,.132,.796,navy,'metal')
 b.box(0,.237,.274,W-.113,.062,.675,bronze,'wood')
 b.solid(0,.296,W-.022,.85,2.916,0,'board.rack')
 for(const j of [-1,1]){
    const x=j*(W*.5-.103)
    b.rod(x,1.023,0,.057,2.043,navy,'metal')
    b.rod(x,.092,0,.143,.173,salt,'stone')
    if(lod<2)b.rod(x,2.054,0,.078,.118,orange,'coat')
 }
 b.box(0,1.564,.014,W,.147,.18,navy,'metal')
 for(let i=0;i<styles.length;i++){
    const x=(i+.5-styles.length*.5)*.907
    board(m,x,.268,.411,2.675+.171*sin(i*2.5),.774+.054*cos(i),styles[i],-.103)
    if(lod!==2)for(const k of [-1,1]){
       b.box(x+.43*k,1.556,.164,.058,.075,.38,bronze,'wood')
       b.rod(x+.428*k,1.553,.368,.052,.17,navy,'rubber')
    }
 }
 m.put()
}
export function lifebuoy(b,d=1,red=orange){
 const m=new Mill(b,{name:'白浪 · 浮圈'},0),g=m.page(pearl)
 const p=(a,t)=>[d*(.404+.069*cos(t))*sin(a),d*(.404+.069*cos(t))*cos(a),d*.078*sin(t)]
 for(let j=0;j<40;j++){
   const a=j*TAU/40,A=(j+1)*TAU/40
   for(let i=0;i<9;i++){
      const t=i*TAU/9,T=(i+1)*TAU/9
      g.quad(p(a,T),p(A,T),p(A,t),p(a,t),j%10<3?white:red)
   }
 }
 pipe(m,t=>{const a=t*TAU,r=d*(.492+.031*sin(4*a))
    return [r*sin(a),r*cos(a),0]
 },.012,salt,satin,48,5)
 m.put()
}
export function sailWing(b,lod,h,w,side,ink=0xff6923){
 const m=new Mill(b,{name:'白浪 · 帆翼'},lod)
 const n=lod===2?9:20,fabric=m.page(membrane)
 const section=(t,k)=>{
    const l=.124+t*.876
    const chord=w*(1-.853*t)*(.817+.287*sin(t*PI))
    return [side*(w*.23*l*l+chord*k),h*(l+.087*k*sin(PI*t)-.048*k*t),k*.396*w*sin(PI*t)-w*.166*sin(k*PI)]
 }
 b.rod(0,h*.5,0,.058,h+.23,ink,'metal')
 b.rod(0,.187,0,.138,.419,navy,'metal',0,0,true)
 for(let j=0;j<n;j++)for(let k=0;k<6;k++){
    const u=j/n,v=(j+1)/n,a=k/6,e=(k+1)/6
    const p=section(u,a),q=section(u,e),r=section(v,e),s=section(v,a)
    const c=k===0?navy:k===5?aqua:u>.78?ink:u>.531?white:u>.449?lemon:u>.26?ink:blue
    fabric.quad(p,q,r,s,c)
    fabric.quad(s,r,q,p,c)
 }
 for(const k of [0,1])pipe(m,u=>section(u,k),.037,navy,satin,n,6)
 for(const t of [0,.263,.546,.791,1])pipe(m,k=>section(t,k),.021,white,satin,8,5)
 b.line([0,.39,0],section(.17,.879),.031,navy,'metal')
 m.put()
}
