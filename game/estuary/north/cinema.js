import {roofFace} from './upper-skin.js'
import {PI,TAU,seeded} from '../../library/kit.js'
import {Mill,Walk,bronze,white,navy,aqua,pearl,satin,stone,membrane,lit,tube,clearPane} from '../heart/form.js'
import {letters,door,cutGlass} from '../heart/retail.js'
import {waypanel} from '../civic/stationery.js'
import {ellipse,radiusRect} from '../civic/stencil.js'
import {terraceBox} from './podium.js'
import {projection} from './trailer.js'
const {sin,cos,abs}=Math
const dark=0x191d39,ink=0x202f57,blue=0x2c488e,ruby=0xd84546,brass=0xe39949,
    cherry=0xe32158,coral=0xff6c33,salmon=0xff9972,amber=0xffc849,cream=0xfff3c9
function crown(m,w){
 const {h,b,lod}=m
 const Y=18.692
 const bronzeMask=m.page(satin),stucco=m.page(pearl)
 const loop=new Walk(ellipse(h.x,h.z,34.642,34.91,64))
 const y=s=>Y+2.584+.693*sin(s*TAU*2/loop.L)
 w.profile(stucco,[[-.1,Y-.631],[.711,Y-.635,dark],[.923,Y-.12,white],[.827,Y,cream],[-.14,Y,cream]])
 m.cap(w.loop,Y,0x8f9bad,stone)
 w.panel(m.page(tube),.862,Y-.243,.087,coral)
 w.panel(bronzeMask,.715,Y+.037,.107,brass)
 const roof=m.page(pearl),contact=roofFace(h.id,lod)
 loop.profile(roof,[[0,Y],[0,s=>y(s)-.169,ink],[.313,s=>y(s)-.041,bronze],[.347,y,white],[.191,s=>y(s)+.303,white],[-.167,s=>y(s)+.303,white]])
 loop.panel(m.page(tube),.36,y,.126,amber)
 const n=lod===2?14:24
 for(let i=0;i<n;i++){
    const a=loop.L*i/n,u=loop.L*(i+.85)/n
    loop.panel(bronzeMask,.081,Y+.381,1.081,i%4===0?ruby:blue,a,u)
    if(lod<2)for(const k of [0,1])loop.panel(bronzeMask,.11,Y+.638+k*.347,.083,white,a,u)
 }
 const o=[h.x,Y+3.841,h.z],N=loop.frames.length
 for(let k=0;k<N;k++){
    const t=k*loop.L/N,u=(k+1)*loop.L/N
    const p=loop.pos(t,.003,y(t)+.247),q=loop.pos(u,.003,y(u)+.247)
    const inner=(a,s)=>[h.x+(a[0]-h.x)*s,o[1]+.033*(1-s)+s*(a[1]-o[1]),h.z+(a[2]-h.z)*s]
    const U=inner(p,.504),V=inner(q,.504)
    roof.quad(p,q,V,U,k%4===1?0x87bddc:0xebede8)
    bronzeMask.tri(U,V,o,0x3d617f)
    contact(p,q,V,U);contact(U,V,o)
    if(k%4===0||!lod)m.pipe(p,U,.061,bronze)
    m.pipe(U,V,.126,ink)
    if(k%4===2)m.pipe(U,o,.078,0xb5d4de)
 }
 for(let j=0;j<18;j++){
    const p=w.base(b,j*w.L/18,-.616,Y)
    terraceBox(p,4.874,lod,j+48,.739,.379)
 }
}
function ticket(b,lod){
 b.box(0,1.451,.224,4.314,2.934,.504,ink,'metal')
 b.box(0,.477,.622,4.227,.912,.728,coral,'coat')
 b.box(0,.986,.737,4.349,.099,.797,white,'stone')
 b.box(0,2.93,.53,4.738,.692,.815,dark,'metal')
 b.box(0,2.538,.709,4.744,.083,1.114,amber,'lit')
 if(lod>1)return
 waypanel(b,'自助取票','PICK UP   /   TICKETS',3.68,.587,2.936,.956,1,'02')
 for(let j=-1;j<2;j++){
    const q=b.at(1.318*j,1.113,.487)
    q.box(0,.788,.104,1.136,1.351,.216,0xdadddc,'coat')
    q.box(0,.908,.236,.836,.787,.073,dark,'metal')
    q.box(0,.966,.281,.733,.582,.045,0x35b5cc,'glass')
    q.box(0,.265,.217,.947,.177,.081,dark,'rubber')
    q.box(0,.265,.259,.577,.056,.043,0x80ffe9,'lit')
    if(lod===0){
       for(let i=0;i<6;i++)q.box(-.139,1.061-i*.051,.313,.322-i*.016,.022,.021,white,'paint')
       q.put('ring',.172,.965,.32,.228,.228,.434,amber,'lit')
    }
 }
}
export function cinema(b,h,lod){
 const m=new Mill(b,h,lod),w=new Walk(h.outline),q=b.at(...[h.entry[0],0,h.entry[1],PI*.5])
 const frame=m.page(satin),tile=m.page(stone),glow=m.page(lit)
 const entry=w.nearest(...h.entry)
 w.panel(tile,-.085,-.319,.705,ink)
 cutGlass(m,w,.01,.358,5.612,1,2.618,0x466895,0,w.L,192)
 w.profile(frame,[[-.088,5.32],[.078,5.419,ink],[.207,5.514,amber],[.23,6.96,dark],[.094,7.007,ink]])
 w.panel(frame,.012,6.981,11.604,dark)
 // Developed film surface runs continuously over the two corner returns.
 const a=75.74,n=50.327
 w.panel(m.page(projection()),.712,6.57,11.329,white,a,a+n,{smooth:true,uv:(s,r)=>[(s-a)/n,r]})
 for(const [y,s]of [[6.413,0],[17.922,1]]){
    w.profile(frame,[[.002,y],[.839,y,ruby],[.849,y+.176,navy],[.085,y+.186,navy]],a-.285,a+n+.286)
    w.panel(glow,.867,y-.039,.071,s?amber:salmon,a-.384,a+n+.337)
 }
 for(const side of [a,a+n]){
    const p=w.base(b,side,.553)
    p.box(0,12.293,0,.263,11.677,.877,blue,'metal')
    p.box(0,12.316,.416,.086,11.814,.164,amber,'lit')
 }
 // Perforations wrap the remaining run in a strip of exposed film.
 const len=w.L-n,slots=lod===2?19:41
 for(let j=0;j<slots;j++){
    const s=a+n+(j+.5)*len/slots
    const p=w.base(b,s,.213)
    const color=(j+2)%3===1?0x315997:0x283964
    p.box(0,12.162,.089,len/slots*.967,11.727,.353,color,'metal')
    p.box(len/slots*.451,12.173,.358,.101,11.814,.173,j%3?slate:coral,'coat')
    if(j%5===1||lod===0)p.box(-len/slots*.44,12.154,.278,.059,10.611,.127,salmon,'lit')
    if(lod<2){
       for(const k of [7.531,16.789])p.box(0,k,.288,.921,.576,.165,cream,'lit')
       for(let i=0;i<4;i++)p.box(0,9.164+i*2.02,.312,.117,1.532,.147,blue,'coat',0,-.372)
    }
 }
 for(let j=0;j<53;j++){
    const s=w.L*j/53
    if(abs(w.delta(s,entry))<6.655)continue
    const p=w.base(b,s,.089)
    p.box(0,2.94,0,.113,5.88,.173,blue,'metal')
    if(j%4===0){
       p.box(0,3.058,.161,.213,6.108,.343,white,'coat')
       p.box(0,3.017,.351,.071,5.883,.091,coral,'lit')
    }
 }
 w.profile(tile,[[0,4.382],[1.592,4.39,dark],[1.713,4.655,cream],[1.712,4.839,cream],[0,4.868,white]])
 w.panel(glow,1.733,4.482,.074,amber)
 w.panel(frame,.237,5.27,.64,ruby)
 for(let i=0;i<76;i++){
   const p=w.base(b,w.L*(i+.5)/76,.317)
   p.box(0,5.645,0,1.418,.123,.116,cream,'lit')
 }
 const count=3
 for(let j=-1;j<=1;j++)door(q.at(j*3.61,0,0),3.29,0,dark,coral,3.644,lod)
 q.box(0,.033,1.202,12.248,.079,2.779,0xacaba5,'tile')
 q.box(0,4.163,1.87,12.825,1.027,1.231,dark,'metal')
 q.box(0,4.779,1.657,13.019,.236,1.86,ruby,'paint')
 q.box(0,3.583,1.923,12.781,.175,1.232,cream,'lit')
 letters(q,'帆 下 影 城',0,4.132,2.54,6.178,.757,0xfff6c4,.093,lod)
 for(let i=0;i<18;i++){
   const x=(i-8.5)*.676
   q.rod(x,4.795,2.631,.042,.082,i%2?cream:amber,'lit',PI*.5)
 }
 for(const s of [-1,1]){
    const p=q.at(s*5.797,0,2.313)
    p.rod(0,1.891,0,.107,3.77,ink,'metal')
    p.rod(0,.284,0,.217,.554,ruby,'coat')
    p.rod(0,2.134,0,.128,.674,amber,'lit')
    p.rod(0,3.477,0,.281,.218,milk,'coat')
    if(!lod)for(let i=0;i<3;i++)p.rod(0,.753+i*.242,0,.128,.088,bronze,'brass')
    const v=q.at(s*3.854,4.121,2.501)
    v.put('ring',0,0,0,.719,.719,.737,cream,'lit')
    for(let j=0;j<5;j++){
       const t=j*TAU/5
       v.rod(cos(t)*.207,sin(t)*.207,0,.074,.056,coral,'lit',PI*.5)
    }
 }
 const desk=b.at(352.91,0,-455,0)
 ticket(desk,lod)
 const banner=b.at(360.711,0,-455)
 banner.box(0,2.283,.224,7.213,3.517,.298,dark,'metal')
 banner.box(0,2.286,.362,6.956,3.223,.085,cream,'paint')
 if(lod!==2){
   for(let j=-1;j<=1;j++){
      const p=banner.at(j*2.245,2.273,.405)
      p.box(0,0,0,2.153,3.126,.074,[blue,ruby,teal][j+1],'paint')
      p.put('ring',0,.568,.041,1.641,1.638,1.02,white,'lit')
      p.box(0,-.238,.042,1.928,.084,.076,amber,'lit')
      p.box(0,-.947,.056,2.104,.707,.088,ink,'metal')
      waypanel(p,['弧光影院','逆风海岸','海市剧场'][j+1],['ULTRA   HALL','SCREEN   07','SCREEN   11'][j+1],1.975,.586,-.94,.118,j+2,'0'+(j+3))
      for(let k=0;k<5;k++)p.box(.256*cos(k*TAU/5),.558+.266*sin(k*TAU/5),.099,.196,.907,.098,k%2?cream:amber,'coat',0,k*TAU/5)
   }
 }
 crown(m,w)
 m.put()
}
const slate=0x407da4,milk=0xfff0dc,teal=0x008e9d
export function cinemaContacts(t,h){
 t.contacts.push({id:'ticket',x:352.91,y:0,z:-454.4,yaw:0,w:4.34,d:1.236,h:2.953},
  {id:'poster',x:360.711,y:0,z:-454.775,yaw:0,w:7.22,d:.62,h:4.42})
 for(const side of [-1,1]){
   t.contacts.push({id:'column',x:375.313,y:0,z:h.entry[1]+side*5.797,w:.315,d:.306,h:3.776,yaw:0})
   t.anchors.push({name:'light',x:375.618,z:h.entry[1]+side*3.55,y:3.28,power:11.83,reach:5.12,color:0xffc77e,fixture:'canopy'})
 }
}
