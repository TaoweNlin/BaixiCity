// Customs post. Its stone arcade is the retained part shared with the
// clock house. The glazed reading rooms and airmail emblem are additions.
import {Walk,P,T,sin,cos,scale,pearl,satin,stone,tube,white,bronze,aqua} from './form.js'
import {cutGlass,letters} from './retail.js'
import {face,lancet} from './clock.js'

const spruce=0x08675e,mint=0x139b8e,cream=0xffefcc,honey=0xffbb52
function envelope(m,plane,x,y,factor){
 const {b,pt}=plane
 const q=b.at(x,y,.538)
 const a=(u,v,t)=>pt(x+u*factor,y+v*factor,.538+t)
 const front=m.page(),edge=m.page(satin)
 q.box(0,0,.073,2.486*factor,1.742*factor,.141,spruce,'coat')
 const l=a(-1.096,-.718,.176),r=a(1.096,-.718,.176),u=a(-1.096,.718,.176),v=a(1.096,.718,.176)
 const fold=a(0,-.188,.384)
 front.tri(l,r,fold,0xffd374)
 front.tri(u,l,fold,0xffedb1)
 front.tri(v,fold,r,0xefac37)
 front.tri(u,fold,v,white)
 if(!m.lod){
    m.pipe(u,fold,.027,honey,satin,5)
    m.pipe(fold,v,.027,honey,satin,5)
 }
 for(const k of [-1,1]){
   for(let i=0;i<3;i++){
      const length=1.056-.188*i
      const left=a(k*1.184,.526-.482*i,.171),right=a(k*1.184,.226-.482*i,.171)
      const head=a(k*(1.249+length),.667-.462*i,.171),end=a(k*(1.159+length),.393-.462*i,.171)
      if(k>0)edge.quad(right,end,head,left,honey)
      else edge.quad(left,head,end,right,honey)
   }
 }
}
function postbox(q){
 q.box(0,.846,.06,.883,1.414,.314,spruce,'coat')
 q.box(0,1.564,.163,.956,.171,.418,mint,'metal')
 q.box(0,1.268,.229,.693,.104,.028,0x0a2434,'metal')
 q.box(0,1.343,.272,.739,.074,.158,honey,'brass')
 q.box(0,.754,.247,.636,.566,.053,0x0c8574,'metal')
 q.box(.195,.738,.293,.081,.163,.044,bronze,'brass')
 for(let k of [-1,1])q.box(0,.792+.231*k,.28,.527,.022,.029,white,'coat')
}
function portico(m,w,plane,width,long){
 const {lod}=m,{b}=plane
 const num=long?2:1,pitch=long?3.738:3.464
 if(lod===2)return
 for(let j=-num;j<=num;j++){
    const center=long&&!j
    const x=j*pitch,r=center?3.224:2.38
    lancet(m,plane,x,.271,4.282,r,center)
    if(!lod){
      for(let k of [-1,1]){
         const sill=x+(r*.5+.133)*k
         b.box(sill,4.294,.117,.214,.441,.261,white,'coat')
      }
    }
 }
 const sign=b.at(0,4.986,.388)
 if(long){
   sign.box(0,0,.162,6.667,1.146,.317,spruce,'coat')
   for(const k of [-1,1])sign.box(0,.528*k,.364,6.613,.048,.117,honey,'brass')
   letters(sign,'海关邮局',0,.021,.453,4.867,.768,white,.108,lod)
   if(!lod){
      postbox(b.at(2.196,0,.263))
      const lamp=b.at(-2.172,2.232,.212)
      lamp.box(0,.074,.011,.357,.972,.186,spruce,'coat')
      lamp.box(0,.074,.127,.279,.789,.137,0xffde91,'lit')
      for(const k of [-1,1])lamp.box(0,.062+k*.426,.146,.351,.073,.209,honey,'brass')
   }
 }
 const head=long?5.516:6.807
 b.box(0,9.108,.186,head,6.842,.411,cream,'coat')
 b.box(0,9.09,.419,head-.48,6.447,.195,spruce,'coat')
 if(long){
   for(let k of [-1,1])b.box(2.317*k,9.096,.551,.138,6.419,.121,white,'coat')
   envelope(m,plane,0,9.548,.988)
   for(let k=-3;k<=3;k++)b.box(k*.538,7.21,.55,.182,.667+.263*cos(k*2),.152,0x6ddfd0,'metal')
 }else{
   envelope(m,plane,0,8.966,1.267)
   for(let k of [-1,1])b.box(0,9.089+2.238*k,.551,4.467,.115,.176,honey,'brass')
 }
 if(!lod){
    for(let k of [-1,1]){
       b.box(k*(width/2-.357),8.904,.214,.313,6.953,.443,white,'coat')
       b.box(k*(width/2-.357),9.249,.461,.111,5.925,.069,honey,'brass')
    }
 }
}
export function postal(m){
 const {b,lod,h}=m,w=new Walk(h.outline)
 const wall=m.page(stone),faceboard=m.page()
 const split=5.316,terrace=12.517
 w.panel(wall,0,0,split,cream)
 cutGlass(m,w,0,split,terrace,2,1.552,0x268b89)
 if(lod===2){
    cutGlass(m,w,.038,.42,4.216,1,2.486,0x428e91)
    for(const y of [4.742,8.718,12.032])w.panel(faceboard,.122,y,.468,white)
 }else{
    for(const [y,d,thickness,c]of [[0,.148,.27,0x366b63],[4.442,.318,.641,spruce],
         [5.111,.424,.331,white],[8.793,.323,.289,white],[12.041,.555,.486,white]]){
        w.profile(faceboard,[[0,y],[d-.053,y,0x8eaba1],[d,y+.047,c],
           [d,y+thickness-.047,c],[d-.047,y+thickness,c],[0,y+thickness,c]])
        w.panel(m.page(satin),d+.019,y+.099,.042,honey)
    }
    for(let j=0;j<27;j++){
       const s=w.L*j/27
       w.base(b,s,.092).box(0,8.915,.007,.183,7.128,.247,white,'coat')
    }
    for(const [x,z,yaw,width]of [[545,-32,P*.5,19],[531,-32,-P*.5,19],[538,-21,0,11],[538,-43,P,11]]){
       portico(m,w,face(m,x,z,yaw),width,width>12)
    }
 }
 m.cap(w.loop,terrace,0xeae7d6)
 const top=new Walk(scale(w.loop,h.x,h.z,.818,.849))
 if(lod<2){
   w.panel(faceboard,-.186,terrace,.479,0x7ebcb1)
   w.profile(m.page(satin),[[-.096,12.876],[-.096,13.117,mint],[-.329,13.117,white],[-.329,terrace,0xa6b6ab]])
 }
 const lid=14.286
 cutGlass(m,top,0,terrace,lid,1,1.736,0x259396)
 top.profile(faceboard,[[0,14.028],[.352,14.028,0xbb8f47],[.352,14.553,spruce],[0,14.553,white]])
 m.cap(top.loop,14.553,0xb9dfda)
}
