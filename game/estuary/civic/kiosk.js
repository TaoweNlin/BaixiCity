import {PI,TAU,seeded} from '../../library/kit.js'
import {Walk,Mill,pearl,satin,bronze,stone,white,navy,blue,aqua,membrane} from '../heart/form.js'
import {waypanel} from './stationery.js'
import {bench} from './arcade.js'
import {ellipse} from './stencil.js'
const yellow=0xffc446,red=0xe9604b,tangerine=0xff8c2c,teal=0x128991,oak=0xc68f54,green=0x74ac43
const {sin,cos,min,max,abs,pow}=Math
function booth(q,h,lod){
 const left=h.id==='S147',main=left?teal:red
 const kit=new Mill(q,h,lod)
 q.solid(0,-.399,5.289,2.153,2.66,0,'kiosk')
 q.box(0,.152,-.339,5.423,.334,2.501,0x473f3e,'wood')
 q.box(0,1.447,-1.383,5.319,2.376,.141,0xfac57d,'wood')
 q.box(0,.636,.522,5.301,.831,.687,main,'paint')
 q.box(0,1.092,.517,5.391,.127,.821,oak,'wood')
 for(const s of [-1,1]){
    for(const z of [-1.274,.594])q.rod(s*2.527,1.46,z,.076,2.813,navy,'metal')
    q.box(s*2.527,.785,-.428,.116,1.064,1.919,main,'paint')
 }
 for(let i=-6;i<=6;i++){
    const p=q.at(i*.442,0,0)
    const color=i%2?main:white
    p.box(0,2.974,-.133,.441,.112,3.214,color,'canvas',0,0,.137)
    p.rod(0,2.718,1.457,.218,.146,color,'canvas',PI*.5)
    p.box(0,2.828,1.46,.434,.213,.135,color,'canvas')
 }
 for(let i=0;i<4;i++)q.box(0,.598+i*.501,-1.063,4.92,.078,.63,oak,'wood')
 q.box(0,2.338,1.332,3.198,.608,.104,navy,'coat')
 if(lod!==2)waypanel(q,left?'左岸书摊':'右岸书摊',left?'RIVER   /   RECORDS':'RIVER   /   BOOKS',3.035,.552,2.338,1.399,left?4:1,left?'L':'R')
 if(lod===0){
   const rand=seeded(left?317:2754)
   for(let r=0;r<3;r++){
      let x=-2.388
      while(x<2.283){
         const w=.054+.111*rand(),h=.261+.171*rand()
         q.box(x,.641+r*.501+h*.5,-1.08,w,h,.335,rand.pick([yellow,red,blue,white,navy,oak,teal]),'paint')
         if(rand()>.375)q.box(x,.698+r*.501,-.91,w*.942,.032,.019,white,'paint')
         x+=w+.012
      }
   }
   for(let i=-3;i<=3;i++){
      const x=i*.616
      for(let j=0;j<4;j++)q.box(x,1.175+j*.054,.502,.324,.055,.441,rand.pick([yellow,red,blue,white,navy]),'coat',rand()*.219)
      const book=q.at(x,1.612,.453)
      book.box(0,0,0,.284,.425,.049,rand.pick([yellow,red,blue,teal]),'paint',0,0,.148)
      book.box(0,.067,.061,.184,.047,.019,white,'paint',0,0,.148)
   }
 }
 q.anchor('light',0,2.424,.018,0,{fixture:'canopy',reach:4.31,power:5.78,color:0xffe8b1})
}
function kayak(q,lod,len,c,m){
 // U-shaped cross-sections taper to the bow and transom, with a recessed
 // dark cockpit, lip and a separate paddle resting against the rails.
 const N=lod===2?10:lod?16:28
 const upper=m.page(pearl),inside=m.page(satin)
 const at=(t,d,h)=>[(t-.5)*len,.171*sin(PI*t)+h+.421*(t-.519)**2,d*pow(max(0,sin(PI*t)),.589)]
 const ring=t=>[at(t,0,-.21),at(t,-.283,-.108),at(t,-.341,.042),at(t,-.263,.126),at(t,.263,.126),at(t,.341,.042),at(t,.283,-.108)]
 for(let i=0;i<N;i++){
    const t=i/N,u=(i+1)/N,A=ring(t),B=ring(u)
    for(let k=0;k<7;k++){
       const a=A[k],b=B[k],p=B[(k+1)%7],d=A[(k+1)%7]
       upper.quad(a,b,p,d,k===1||k===5?white:c);upper.quad(d,p,b,a,k===1||k===5?white:c)
    }
 }
 q.put('ball',-.192,.282,0,1.135,.177,.498,navy,'rubber')
 q.box(.84,.27,0,.587,.11,.381,c,'coat')
 if(lod===0)for(const s of [-1,1]){
    for(let i=0;i<4;i++)q.rod(s*(1.198+i*.256),.279-i*.012,0,.021,.528,navy,'rubber',PI*.5)
 }
}
function rack(q,h,lod){
 q.solid(0,0,8.977,1.806,2.276,0,'canoe')
 const idx=+h.id.slice(1)
 for(const s of [-1,1]){
   const a=q.at(s*2.662,0,0)
   a.box(0,.076,0,.216,.152,1.893,navy,'metal')
   a.rod(0,1.07,0,.079,2.161,blue,'metal')
   for(let j=0;j<3;j++)a.box(0,.314+j*.677,0,.122,.156,1.91,navy,'metal')
 }
 for(let k=0;k<3;k++)for(const s of [-1,1]){
   const b=q.at(0,.516+.677*k,s*.496,s<0?PI:0)
   const kit=new Mill(b,h,lod)
   kayak(b,lod,8.079-.261*k,[red,teal,yellow,blue,tangerine][(idx+k*2+s+1)%5],kit);kit.put()
 }
}
function sandpit(q,h,lod){
 const kit=new Mill(q,h,lod)
 const w=new Walk(ellipse(0,0,17.95,7.945,56))
 w.profile(kit.page(stone),[[0,-.09],[0,.108,0x51adc7],[-.15,.115,white],[-.167,.042,red]])
 kit.cap(w.offset(-.151),.048,0xf5d087,stone)
 for(const s of [-1,1]){
   const p=q.at(s*3.842,0,-.913,-s*.168)
   p.solid(0,0,2.413,2.127,3.134,0,'playhouse')
   p.box(0,.832,0,2.36,.183,2.171,oak,'wood')
   p.box(0,1.238,0,2.28,.834,1.752,s===1?teal:blue,'paint')
   p.box(0,1.242,.887,.963,.67,.041,navy,'paint')
   p.put('ring',0,1.237,.926,.617,.617,.822,white,'paint')
   for(const t of [-1,1]){
     p.box(t*.634,2.897,0,1.716,.165,2.752,s===1?red:yellow,'paint',0,-.61*t)
     for(const u of [-1,1])p.rod(t*.934,1.236,u*.774,.097,2.434,white,'metal')
   }
   p.rod(0,3.884,0,.048,1.163,blue,'coat')
   p.box(.366,4.19,0,.717,.388,.049,s===1?yellow:red,'canvas')
   p.box(0,.54,1.751,1.027,.113,1.817,s===1?yellow:teal,'rubber',0,0,.408)
   for(const t of [-1,1])p.box(t*.494,.632,1.751,.079,.211,1.831,white,'coat',0,0,.408)
   p.solid(0,1.778,1.003,1.706,.648,0,'slide')
 }
 for(let j=-8;j<=8;j++){
    const a=j/8
    q.box(.371*j,.683+.224*a*a,-1.392,.336,.122,1.005,j%3?0xd18843:0xf8c15e,'wood')
 }
 for(const s of [-1,1]){
    q.rod(0,1.012,-1.393+s*.446,.043,6.981,blue,'metal',0,PI*.5)
    bench(q.at(6.926*s,0,.436,-s*PI*.5),2.177,lod,red,'在沙场边休息')
 }
 q.solid(0,-1.396,5.833,1.116,1.062,0,'seat')
 kit.put()
}
function laurel(q,h,lod){
 const m=new Mill(q,h,lod)
 const outer=new Walk(h.outline.map(([x,z])=>[x-h.x,z-h.z]))
 outer.profile(m.page(stone),[[0,-.08],[0,.119,navy],[-.16,.178,white],[-.16,.438,0xf3ede2],[-.829,.438,oak],[-.892,.343,0x8a633e]])
 m.cap(outer.offset(-.771),.36,0x5f4f3e,stone)
 for(const f of outer.frames){
   const p=outer.base(q,f.s,-.414)
   p.solid(0,0,f.w+.101,.917,.426,0,'planter')
   p.box(0,.456,0,f.w,.078,.608,oak,'wood')
 }
 for(let i=0;i<26;i++){
    const p=outer.base(q,outer.L*(i+.5)/26,-1.413)
    p.put('frond',0,.672,0,1.762,.811,1.68,i%3===0?0x85bc46:0x369366,'green')
    if(lod<2)for(let k=0;k<6;k++)p.put('frond',.383*sin(i+k*2),.969+.151*sin(i+k),cos(i*.71+k)*.508,.219,.168,.201,[white,red,yellow][k%3],'paint')
    if(i%5===0)outer.base(q,outer.L*(i+.5)/26,-.326).anchor('bench',0,0,0,0,{action:'sit',seatHeight:.485,title:'坐在花池边'})
 }
 q.solid(0,0,8.193,5.188,1.066,0,'planter')
 for(let i=0;i<4;i++){
    const p=q.at(i*2.155-3,0,sin(i*5)*.53)
    p.rod(0,1.252,0,.126,2.533,oak,'wood')
    for(let s=0;s<7;s++){
       p.put('frond',.661*sin(s*2.41),2.454+.614*sin(s*.91),.617*cos(s*2.41),1.698,1.913,1.582,[0x59a548,0x87b54f,0x459c5e][s%3],'green',0,s*.429)
    }
 }
 m.put()
}
export function kiosk(b,h,lod){
 const q=b.at(h.x,h.y,h.z,h.k==='bench'?-PI*8/180:0)
 if(h.id==='S147'||h.id==='S148')booth(q,h,lod)
 else if(h.name.startsWith('短艇架'))rack(q,h,lod)
 else if(h.id==='S149')sandpit(q,h,lod)
 else if(h.id==='S019')laurel(q,h,lod)
 else return false
 return true
}
