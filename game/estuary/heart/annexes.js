// Small public buildings around the performance complex. Their upper
// silhouettes reveal actual uses: north lights, an open reading garden
// and the long low fascia of the record shop.
import {Walk,P,T,cos,sin,lerp,scale,plus,pearl,satin,stone,white,navy,bronze,aqua,tube} from './form.js'
import {lobby,entrance,glassrail} from './concourse.js'
import {cutGlass,letters,door} from './retail.js'
import {display} from './collective.js'
import {poster} from './programme.js'
import {foliage} from './sail.js'

const lemon=0xffc359,blue=0x105282,cream=0xffefd4,orange=0xff7438
function roofLip(m,w,y,color,reach=.544){
 const g=m.page()
 if(m.lod===2)w.panel(g,.06,y-.443,.443,color)
 else{
   w.profile(g,[[0,y-.441],[reach-.069,y-.441,0x7492a3],[reach,y-.356,color],[reach,y,white],[0,y,white]])
   w.panel(m.page(satin),reach+.017,y-.277,.061,bronze)
 }
 m.cap(w.loop,y,0xe2e7df)
}
function northlights(m){
 const {b,lod}=m
 const g=m.page(),glass=m.page(satin)
 for(let j=0;j<3;j++){
   const x=98.5,z=-249.477+j*5.396
   const a=[x-8.634,8.477,z],c=[x+8.634,8.477,z]
   const p=[x-8.634,10.062,z+1.679],r=[x+8.634,10.062,z+1.679]
   const u=[x-8.634,8.477,z+5.288],v=[x+8.634,8.477,z+5.288]
   glass.quad(a,p,r,c,0x3289ba)
   g.quad(p,u,v,r,white)
   g.tri(a,u,p,cream)
   g.tri(c,r,v,cream)
   if(lod===2)continue
   m.pipe(p,r,.082,white,pearl,5)
   const count=lod?5:11
   for(let k=0;k<=count;k++){
     const dx=lerp(-8.634,8.634,k/count)
     m.pipe([x+dx,8.482,z],[x+dx,10.071,z+1.678],.052,white,pearl,4)
   }
 }
}
function oscillogram(m,w,s){
 const q=w.base(m.b,s,.243)
 q.box(0,6.541,.019,10.452,2.522,.434,navy,'coat')
 if(m.lod===2)return
 const f=w.frame(s),p=w.pos(s,.519)
 const at=(x,y,z)=>[p[0]+f.u*x-f.v*z,6.541+y,p[2]+f.v*x+f.u*z]
 const n=m.lod?18:46
 const sample=t=>{
    const x=t*9.441-4.721
    const y=.809*sin(T*t*3)*(.37+.63*sin(P*t)**2)
    return at(x,y,.037)
 }
 for(let i=0;i<n;i++)m.pipe(sample(i/n),sample((i+1)/n),.039,i<n*.5?aqua:lemon,tube,4)
 if(m.lod)return
 for(let j=-7;j<=7;j++)q.box(j*.671,6.541,.249,.019,2.12,.02,0x4c779c,'metal')
 for(let k of [-1,1]){
    q.box(0,6.541+k*1.077,.256,9.97,.033,.023,0x8dafbf,'metal')
    q.box(0,6.541+k*.531,.249,9.97,.024,.019,0x4c779c,'metal')
 }
}
export function studio(m){
 const {h,lod,b}=m,w=new Walk(h.outline)
 const entry=lobby(m,w,4.574,0x3b849a,0xdf9650,white,-1,2.293)
 entrance(m,w,entry,0,3.613,'电声实验室',lemon,3.57)
 cutGlass(m,w,0,4.574,8.514,1,1.963,0x2984b2)
 roofLip(m,w,8.514,white)
 northlights(m)
 oscillogram(m,w,entry)
 if(lod===2)return
 for(let k of [-1,1]){
   const side=w.nearest(h.x+k*12.5,h.z)
   for(let j=-7;j<=7;j+=lod?2:1){
      const s=side+j*.78,q=w.base(b,s,.197)
      const height=2.423+.739*sin(T*j/7+.653)
      q.box(0,8.214-.5*height,.071,.153,height,.447,j%3?white:lemon,'coat',k*.393)
   }
   poster(m,w,entry+k*6.381,2.308,2.641,k===1?2:3)
 }
}
function scoreWall(m,w,s){
 const {b,lod}=m
 const q=w.base(b,s,.188,6.221)
 q.box(0,0,.014,13.835,2.433,.298,0x154d59,'coat')
 if(lod===2)return
 for(let j=-2;j<=2;j++)q.box(0,j*.327,.183,13.414,.026,.032,0x83bab2,'metal')
 const intervals=[-1,1,3,-1,2,-2,-1,1,0,2,4,1]
 const at=t=>-.174+t*.164
 for(const [i,t]of intervals.entries()){
    const x=-5.739+i*1.043,y=at(t)
    const sign=t<-1?1:-1
    q.rod(x,y,.231,.174,.046,i%4?cream:lemon,'lit',P*.5)
    q.box(x+.147*sign,y+.281*sign,.241,.043,.622,.061,i%4?cream:lemon,'metal')
    if(!lod&&i%4===1){
       // Beam pairs follow the note stem, with a single end return.
       const v=at(intervals[i+1])
       q.line([x-.147,y-.541,.249],[x+.896,v-.541,.249],.053,lemon,'metal',true)
    }
 }
}
export function library(m){
 const {h,lod,b}=m,w=new Walk(h.outline)
 const ground=4.293,top=7.989
 const s=w.nearest(...h.entry)
 const south=w.nearest(98,-186)
 if(lod===2)cutGlass(m,w,0,0,ground,1,2.102,0x2d729c)
 else{
    w.panel(m.page(stone),0,0,.272,navy)
    const count=20
    for(let i=0;i<count;i++){
      const t=s+w.L*i/count,d=w.L/(count*2)
      if(i%3===1||i===count-1)display(m,w,t-d,t+d,.272,ground-.272,5)
      else cutGlass(m,w,0,.272,ground,1,1.637,0x419ca4,t-d,t+d)
      w.base(b,t+d,.093).box(0,ground*.5,0,.139,ground,.219,0xae6c43,'coat')
    }
    entrance(m,w,s,0,3.247,'乐谱图书室',lemon,3.54)
 }
 cutGlass(m,w,0,ground,top,1,1.803,0x418893)
 w.panel(m.page(),.235,4.056,.389,cream)
 roofLip(m,w,top,cream,.642)
 scoreWall(m,w,south)
 if(lod===2)return
 glassrail(m,w,0,w.L,top,-.136,0x439c95,1.04)
 const core=new Walk(scale(w.loop,h.x,h.z,.571,.543))
 m.solid(core.loop,top,9.276,0x338692,satin)
 m.solid(core.offset(.174),9.261,9.397,white)
 for(let k=0;k<18;k++){
   const t=w.L*(k+.41)/18
   const q=w.base(b,t,-1.091,top)
   q.box(0,.174,0,2.247,.338,.946,white,'stone')
   for(const i of [-1,1])foliage(m,...w.pos(t+i*.556,-1.091,top+.271),1.57,.659+.174*sin(t),17+k+i)
 }
 if(!lod)for(let j=0;j<34;j++){
    const t=(s+w.L*j/34)%w.L
    if(Math.abs(w.delta(t,south))<7.113)continue
    const q=w.base(b,t,.151)
    q.box(0,6.029,0,.148,3.476,.261,white,'coat')
    q.box(0,6.106,.163,.067,3.327,.085,kColor(j),'metal')
 }
}
const kColor=j=>j%4===0?0xeeaf52:j%2?0x9a6237:0x29748c

function vinyl(q,y,tint,lod){
 q.box(0,y,.026,2.777,2.621,.167,navy,'coat')
 q.rod(0,y,.169,1.144,.113,0x1c2942,'coat',P*.5,0,true)
 q.rod(0,y,.249,.493,.078,tint,'coat',P*.5,0,true)
 if(!lod){
   q.put('ring',0,y,.239,2.141,2.141,.577,0x6fc6e7,'metal')
   q.rod(0,y,.311,.119,.055,cream,'lit',P*.5)
   for(let j=-2;j<=2;j++)q.box(j*.126,y,.317,.038,.212+.063*cos(j*2),.033,white,'lit')
 }
}
export function records(m){
 const {h,b,lod}=m,w=new Walk(h.outline)
 const n=w.nearest(...h.entry),s=w.nearest(h.x,-180)
 cutGlass(m,w,0,0,4.191,1,1.765,0x277698)
 w.panel(m.page(),.013,4.118,.806,blue)
 roofLip(m,w,5.348,white,.33)
 if(lod===2)return
 for(let j=0;j<24;j++){
    const t=(j+.227)*w.L/24
    if(Math.abs(w.delta(t,s))<2.115||Math.abs(w.delta(t,n))<2.115)continue
    w.base(b,t,.082).box(0,2.161,0,.107,4.077,.152,0x64bcc2,'metal')
 }
 for(const pos of [n,s]){
   const q=w.base(b,pos,.123)
   door(q,3.309,0,navy,aqua,3.486,lod)
   q.box(0,3.826,.815,6.297,.256,1.812,cream,'coat')
   q.box(0,4.469,.183,7.382,.852,.327,navy,'coat')
   letters(q,'北岸音乐商店',0,4.48,.414,5.937,.556,white,.099,lod)
   for(let i of [-1,1]){
      vinyl(w.base(b,pos+4.218*i,.174),2.157,i===1?orange:0x246cda,lod)
      for(let j=0;j<2;j++)poster(m,w,pos+i*(7.872+2.427*j),2.185,2.384,j+(i===1?2:0),.267)
   }
   q.anchor('light',0,3.4,.915,0,{fixture:'canopy',color:0xffdf95,power:2.271,reach:4.669})
 }
 if(!lod){
    const q=b.at(136,0,-185.5)
    q.box(0,5.365,0,12.415,.049,5.721,0xd5dfec,'metal')
 }
}
