// Prism Media. A rounded, twisting upper shaft leaves the surveyed
// podium at a level sky garden. The two broad ceramic fins finish against
// the oblique crown; their drawings are tied to storeys, not camera axes.
import {Walk,P,T,sin,cos,lerp,plus,oval,point,pearl,satin,lit,tube,white,navy,bronze,aqua} from './form.js'
import {Shaft,station} from './riser.js'
import {lobby,entrance,glassrail,offset} from './concourse.js'
import {cutGlass,letters} from './retail.js'
import {planters} from './sail.js'

const brass=0xffaf47,base=14.786,cornice=70.676,ground=5.637
const crest=u=>77.817+5.932*cos(T*u-.624)+.341*sin(3*T*u+.314)
function profile(u,y,d){
 const t=(y-base)/(cornice-base)
 const lift=sin(P*t)
 return station(u,d,-7.838+1.26*t+.407*lift,-130.27+.953*t-.506*lift,
   17.3-3.98*t+.147*lift,16.72-4.94*t-.175*lift,.834-.072*t,.333*t+.033*sin(2*P*t),y)
}
function sigil(m,w,s,y,caption){
 const {b,lod}=m
 const q=w.base(b,s,.573,y)
 const english=caption==='PRISM'
 q.box(0,0,-.183,16.867,4.316,.946,0x102f65,'coat')
 if(lod===2)return
 for(const k of [-1,1]){
   q.box(.0,2.087*k,.319,16.873,.085,.113,0x87d6f0,'metal')
   q.box(8.326*k,0,.312,.158,4.234,.089,brass,'brass')
 }
 letters(q,caption,1.725,.057,.469,english?10.017:9.941,english?2.136:2.295,white,.184,lod)
 const f=w.frame(s),t=w.pos(s,.573,y)
 const v=(x,y,d)=>[t[0]+f.u*(x-5.665)-f.v*d,t[1]+y,t[2]+f.v*(x-5.665)+f.u*d]
 const p=v(-1.596,-1.338,.379),r=v(1.596,-1.338,.379),top=v(0,1.521,.382),mid=v(-.077,-.15,1.081)
 const g=m.page()
 g.tri(p,r,mid,0xffb73a)
 g.tri(mid,r,top,0x14c7ff)
 g.tri(p,mid,top,0xff5587)
 if(!lod)for(const edge of [[p,r],[r,top],[top,p],[mid,r],[mid,top],[mid,p]])m.pipe(...edge,.046,white,tube,5)
}
function headquarters(m){
 const {b,lod,h}=m,w=new Walk(h.outline)
 const s=lobby(m,w,ground,0x4082b9,brass,white,86.37,2.763)
 entrance(m,w,s,0,4.896,'折光传媒',aqua,3.977)
 entrance(m,w,86.37,0,3.147,'东厅',brass,3.806)
 cutGlass(m,w,0,ground,base,2,2.324,0x3280b3)
 const g=m.page()
 if(lod===2){
   w.panel(g,.081,base-.785,.785,white)
   m.cap(w.loop,base,white)
   return
 }
 const width=s=>1.014+.417*cos(T*s/w.L-.217)
 w.profile(g,[[0,base-.791],[width,base-.791,0xa9ced8],[width,base,white],[0,base,white]])
 w.panel(m.page(tube),offset(width,.013),base-.653,.082,aqua)
 glassrail(m,w,0,w.L,base,-.137)
 m.cap(w.loop,base,0xe1dbc5)
 const count=lod?22:43
 for(let i=0;i<count;i++){
    const s=i*w.L/count
    const post=w.base(b,s,.137)
    post.box(0,9.959,.056,.207,8.723,.284,white,'coat')
    if(!lod&&i%2===0)post.box(0,9.897,.226,.096,7.993,.082,brass,'metal')
 }
 sigil(m,w,s,9.318,'折光传媒')
 sigil(m,w,87.672,9.459,'PRISM')
 if(lod)return
 for(const [a,c]of [[8.425,17.823],[44.553,58.812],[77.863,86.281],[91.849,97.37],[110.618,123.547]]){
    planters(m,w,a,c,base,-.604,Math.round(a))
 }
 const entry=w.base(b,s,.258)
 for(const k of [-1,1]){
   for(let j=0;j<3;j++){
     const x=k*(4.337+.834*j)
     entry.line([x,.133,.045],[x+k*.449,5.184,.636],.147,white,'coat',true)
     entry.box(x,.23,.044,.423,.426,.537,brass,'brass')
   }
 }
}
function veil(m,tower){
 const {lod}=m
 const high=m.page(),blue=m.page(satin)
 const rows=lod===2?2:lod?6:15
 tower.skin(0x146ac6,58,15,rows,base,cornice)
 tower.skin(0x278cc6,58,1,lod===0?3:1,cornice,crest)
 m.cap(tower.loop(cornice),cornice,0xbacec9)
 const step=(cornice-base)/15
 for(let j=1;j<15;j++){
   const y=base+step*j
   if(j%4===0){
      tower.band(high,y-.521,.238,y+.184,.238,white)
      if(!lod){
        tower.band(high,y-.521,0,y-.521,.238,0x93adbd)
        tower.band(high,y+.184,.238,y+.184,0,white)
      }
   }else if(!lod)tower.band(blue,y-.166,.081,y+.106,.081,0x62afcb)
 }
 tower.band(high,offset(crest,-.817),.193,crest,.193,white)
 tower.band(high,crest,.193,crest,-.239,white)
 tower.band(blue,crest,-.239,cornice,-.239,0x5591b2)
 if(lod===0){
   tower.band(m.page(tube),offset(crest,-.726),.217,offset(crest,-.622),.217,aqua)
   for(let j=0;j<29;j++)tower.sweep((j+.043)/29,.000638,base,offset(crest,-.175),.103,0x8dc2d6,15,null,-.016,satin)
 }
 // Paired ribs rise towards one another and drift apart above the last
 // occupied storey. The inner bronze spline is set back from the leading edge.
 for(let j=0;j<2;j++){
   const track=t=>j*.5+.776+.318*t*t*(3-2*t)+.013*sin(T*t)
   const half=t=>.012+.012*sin(P*t)+.005*t
   const n=lod===2?10:lod?16:31
   tower.sweep(track,half,base,offset(crest,-.143),1.043,white,n,j?aqua:0x65deff)
   if(lod<2)tower.sweep(t=>track(t)-half(t)-.009,.00388,base,offset(crest,-.873),.683,
        j?0x65daff:brass,n,null,-.009,satin)
 }
 if(lod===2)return
 const q=m.b.at(-6.754,cornice,-128.727,.345)
 q.box(0,.793,0,9.418,1.586,7.423,0xeadaaf,'ribs')
 q.box(0,1.67,0,9.599,.169,7.676,white,'coat')
 if(lod===0)for(const x of [-2.704,0,2.704]){
   q.rod(x,1.955,0,1.027,.402,0x41586b,'metal')
   for(let k=0;k<5;k++)q.box(x,2.199,0,2.052,.054,.062,0xbaccd3,'metal',k*P/5)
 }
}
export function prism(m){
 headquarters(m)
 veil(m,new Shaft(m,profile,[50,31,16][m.lod]))
}
