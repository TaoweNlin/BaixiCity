import {PI,TAU,seeded} from '../../library/kit.js'
import {Mill,Walk,pearl,satin,stone,tube,lit,leaf,bronze,white,navy,aqua,membrane,clearPane} from '../heart/form.js'
import {door,letters,cutGlass,vitrines} from '../heart/retail.js'
import {radiusRect,ellipse} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {ports} from '../civic/sky-ports.js'
import {pipe,terrace} from './loft.js'
const {abs,cos,sin,pow,atan2}=Math
const slate=0x405f76,cream=0xfff8e9,pewter=0x8aa8b7,ice=0x8cedfe,biscuit=0xdea76d,teal=0x116d94,night=0x172b4c
const gilt=0xffc575
const spring=[0x399868,0x73b849,0x397e57,0xb0c444,0x41b964,0x54983e]
export function terraceBox(b,L,lod,seed,w=.723,high=.546,hue=0xf3ebd2){
 const r=seeded(seed)
 b.box(0,high*.5,0,L,high,w,hue,'stone')
 b.box(0,high-.091,0,L+.049,.091,w+.043,slate,'metal')
 b.box(0,high+.009,0,L-.119,.032,w-.116,0x60472a,'wood')
 const n=Math.max(3,Math.ceil(L/.324))
 for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*L/n,z=(r()-.5)*w*.477
    const R=.39+r()*.547,H=(.28+r()*.655)*w
    const color=r.pick(spring)
    b.put('frond',x,high+.172,z,R,H+.31,w*.796,color,'green',.085,r()*PI,.218*sin(j))
    const flower=r()
    if(flower>.617)b.put('frond',x,high+.224+H*.441,z-.11,.269,.164,.188,flower>.825?0xff9c39:0xfb75a4,'coat')
    if(lod<2){
       const f=b.at(x,high+H*.444,-w*.416)
       const count=lod?2:4
       for(let k=0;k<count;k++){
          const u=(k-(count-1)*.5)
          f.put('frond',u*.112,.041,.023*cos(k),.156,.377+.229*sin(x+k),.245,spring[(seed+j+k)%spring.length],'green',-.809+.232*k,u+.62,.691*u)
       }
       if(!lod&&j%3===0)b.put('frond',x,high-.021,w*.489,.383,.547,.334,0x37955e,'green',.223,.12,-.336)
    }
 }
}
function portico(m,f,h){
 const {b,lod}=m
 const [x,z]=h.entry,sign=b.at(x,0,z,atan2(h.normal[0],h.normal[1]))
 const W=f.near?13.78:12.851
 const crown=t=>4.482+.561*t*t+.218*sin(t*PI+.29)
 const point=(t,v,h=0)=>[t*W*.5,crown(t)+h-.499*sin(v*PI*.74)+.293*v,.1+v*(1.58+2.18*(1-t*t))]
 const n=lod===2?9:22,panels=m.page(membrane),metal=m.page(pearl)
 const canopy=new Mill(sign,h,lod),top=canopy.page(pearl),under=canopy.page(satin)
 for(let i=0;i<n;i++){
    const a=2*i/n-1,d=2*(i+1)/n-1
    for(let j=0;j<5;j++){
       const v=j/5,t=(j+1)/5
       top.quad(point(a,v),point(a,t),point(d,t),point(d,v),j===1?bronze:white)
       under.quad(point(a,v,-.224),point(d,v,-.224),point(d,t,-.224),point(a,t,-.224),i%4===1?biscuit:cream)
    }
    const q=point(a,1),r=point(d,1),u=point(a,1,-.224),v=point(d,1,-.224)
    top.quad(u,v,r,q,white)
    canopy.pipe(u,v,.073,ice,lit,6)
    canopy.pipe(q,r,.051,bronze,satin)
    if(!lod)canopy.pipe(point(a,.18,-.229),point(a,.965,-.225),.022,night,satin)
 }
 for(const s of [-1,1]){
    const base=[s*W*.371,.051,.684]
    canopy.pipe(base,point(s*.669,.567,-.086),.112,slate,satin,8,.083)
    canopy.pipe(base,point(s*.927,.181,-.128),.117,bronze,satin,8,.051)
    canopy.pipe(base,point(s*.638,.978,-.109),.131,cream,pearl,9,.056)
    sign.rod(base[0],.184,base[2],.248,.394,night,'stone')
    sign.box(s*3.507,1.813,.186,1.243,3.582,.287,teal,'glass')
    sign.box(s*2.846,1.892,.254,.162,3.748,.267,bronze,'brass')
    if(!lod){
       sign.box(s*3.522,.227,.347,1.171,.462,.163,pewter,'metal')
       sign.box(s*3.512,2.101,.349,1.112,.047,.037,0xffde8c,'lit')
       sign.box(s*3.48,2.353,.349,.661,.052,.026,0xfff5cc,'lit')
    }
 }
 door(sign,5.3,0,night,aqua,3.754,lod)
 sign.box(0,3.397,3.58,7.366,.674,.261,night,'metal')
 sign.box(0,3.01,3.552,7.54,.063,.366,gilt,'metal')
 for(const side of [-1,1])sign.box(side*2.436,3.912,3.409,.093,.714,.156,night,'metal')
 letters(sign,f.near?'双帆 · 北塔':'双帆 · 云庭酒店',0,3.403,3.725,5.321,.454,white,.055,lod)
 sign.box(0,.031,.976,9.538,.071,2.354,0x8daab7,'stone')
 if(!lod){
    const clock=sign.at(-3.528,.023,1.051,-.344)
    clock.box(0,.669,0,.773,1.284,.115,night,'metal')
    clock.box(0,.747,.069,.623,.88,.033,pewter,'glass')
    for(let i=0;i<5;i++)clock.box(0,.928-i*.088,.087,.492-i*.057,.043,.013,i===0?0xe9bf7a:0x93e6ff,'lit')
    clock.box(0,1.174,.087,.307,.079,.013,cream,'lit')
 }
 canopy.put()
}
export function dockBase(m,f){
 const {b,lod,h}=m,H=f.bottom
 const w=terrace(h.outline,2.188,6),entry=w.nearest(...h.entry)
 const edge=ports[f.near?4:5],lift=w.nearest(edge.x,edge.z)
 const wave=s=>.416*sin(s*TAU*2/w.L+.316)+.191*cos(s*TAU*3/w.L)
 const clear=(s,r=1)=>abs(w.delta(s,entry))>7.01+r&&abs(w.delta(s,lift))>3.632+r
 const stonework=m.page(stone),trim=m.page(satin),screen=m.page(pearl)
 w.profile(stonework,[[-.157,-.214],[-.157,.059,night],[.224,.059,pewter],[.224,.296,pewter],[0,.37,white]])
 cutGlass(m,w,.011,.345,4.233,1,3.169,f.near?0x408ab7:0x5b929f,0,w.L,289)
 w.panel(trim,.047,.76,.052,bronze)
 w.panel(trim,.047,2.781,.072,navy)
 w.panel(m.page(lit),.059,2.838,.027,cream)
 if(!lod){
    for(let j=0;j<90;j++){
       const s=(j+.5)*w.L/90
       if(!clear(s,.42))continue
       const q=w.base(b,s,.065)
       q.box(0,3.468,0,.044,1.166,.12,j%3?pewter:bronze,'metal')
       if(j%3===1)q.box(0,.668,0,.097,.729,.203,slate,'metal')
    }
 }
 w.profile(trim,[[0,4.176],[.228,4.176,night],[.283,4.288,slate],[.277,4.409,bronze],[0,4.419,night]])
 cutGlass(m,w,-.062,4.389,H-.195,2,2.529,f.near?0x42a8e7:0x34afc7,0,w.L,144)
 for(const J of [0,1]){
   const y=4.509+(H-4.505)*J*.5
   w.profile(screen,[[-.119,y-.066],[.237,y-.053,slate],[.255,y+.107,cream],[-.06,y+.146,white]])
   if(J>0)w.panel(m.page(lit),.238,y+.116,.047,aqua)
 }
 const count=Math.round(w.L/3.138)
 for(let j=0;j<count;j++){
   const s=j*w.L/count
   const pos=w.base(b,s,.134)
   if(clear(s,.08)){
      pos.box(0,2.212,0,.174,4.192,.193,slate,'metal')
      if(!lod){
         pos.rod(.021,1.937,.114,.036,3.343,bronze,'brass')
         pos.box(0,.539,0,.33,1.078,.428,pewter,'stone')
      }
   }
   const full=j%4===0
   pos.box(0,(H+4.449)*.5,.042,full?.296:.084,H-4.47,full?.646:.161,full?cream:night,'coat')
   if(full&&!lod)pos.box(.047,(H+4.449)*.5,.391,.063,H-4.544,.063,ice,'lit')
 }
 // A true continuous overhang: ceramic upper lip, copper soffit and a
 // champagne light reveal. Suppress the wing around the lift opening.
 const radius=s=>.507+Math.min(1,Math.max(0,(abs(w.delta(s,lift))-1.92)/3.361))*(.993+wave(s))
 const y=s=>H-.674+wave(s)*.521
 w.profile(screen,[[0,s=>y(s)-.27],[s=>radius(s)-.263,s=>y(s)-.116,slate],
   [radius,y,white],[radius,s=>y(s)+.531,white],[s=>radius(s)-.113,H,cream],[0,H,cream]])
 w.panel(m.page(tube),s=>radius(s)+.018,s=>y(s)+.104,.066,aqua)
 w.band(trim,s=>radius(s)-.115,H+.013,.138,H+.013,biscuit)
 w.band(trim,.084,H+.028,.016,H+.028,navy)
 m.cap(w.loop,H,0xb3c5ce,stone)
 w.panel(m.page(clearPane),.173,H,1.079,0xade2f1)
 w.panel(trim,.201,H+1.051,.073,navy)
 const r=seeded(f.near?349:658)
 for(let j=0;j<24;j++){
    const s=(j+.193)*w.L/24,k=w.base(b,s,-.358,H)
    if(lod!==2)k.rod(0,.527,.536,.042,1.071,navy,'metal')
    if(abs(w.delta(s,lift))<4.47||j%5===1)continue
    terraceBox(k,3.184,lod,199+j,.682,.478)
    if(j%3!==1)continue
    const p=w.base(b,s,-1.132,H)
    p.rod(0,.842,0,.106,1.854,0x67462d,'wood')
    for(let k=0;k<6;k++)p.put('frond',.451*cos(k*2.39),1.656+.256*r(),.455*sin(k*2.39),1.21,1.442+r()*.442,1.322,spring[k%6],'green',.237,r()*PI)
 }
 // Service spine ties the elevator to the floor diaphragm.
 const link=b.at(edge.x,0,edge.z,edge.yaw)
 link.box(0,H*.507,-1.953,1.726,H,1.852,pewter,'metal')
 link.box(0,H+.335,-1.993,2.087,.733,2.294,white,'coat')
 for(const s of [-1,1]){
    link.line([s*.69,H*.671,-1.827],[s*.849,17.16,-.987],.087,slate,'metal')
    link.box(s*1.024,H+.462,-1.674,.057,.069,1.251,aqua,'lit')
 }
 portico(m,f,h)
}
