// A smaller performance room west of the water court. The fixed pleated
// baffles are metallic blue from the station and copper from the plaza.
// Openings on the south and east retain a glazed upper foyer.
import {Walk,P,T,sin,cos,lerp,scale,satin,stone,tube,white,navy,aqua} from './form.js'
import {lobby,entrance,glassrail,offset} from './concourse.js'
import {letters,cutGlass} from './retail.js'
import {poster} from './programme.js'
import {foliage} from './sail.js'

const base=4.933,roof=14.455,night=0x17335a,brass=0xe9a557
function flutes(m,w,entry){
 const {lod}=m
 const frame=m.page(satin),body=m.page()
 const q=m.page(tube)
 const count=lod===2?27:lod?43:74
 const pitch=w.L/count
 const south=w.nearest(139.214,-201)
 const low=s=>{
    if(Math.abs(w.delta(s,south))<6.729)return 9.251+.143*cos(s*.76)
    const d=Math.abs(w.delta(s,entry))
    return 5.48+(d<10.66?4.094:d<24?3.035:.251)+.461*cos(T*s/w.L*4+.715)
 }
 const top=s=>13.838+.165*sin(T*s/w.L*3)
 for(let i=0;i<count;i++){
    const center=entry+pitch*(i+.5)
    const l=center-pitch*.452,r=center+pitch*.452
    const along=.572+.221*cos(T*i/count*3-.657)
    const lo=low(center),hi=top(center)
    const peak=w.pos(center,.176+along,lo)
    const edge=w.pos(center,.176+along,hi)
    const a=w.pos(l,.106,lo+.335),b=w.pos(r,.106,lo+.335)
    const c=w.pos(r,.106,hi),d=w.pos(l,.106,hi)
    const brassTone=i%5===0?0xf9a456:i%3===2?0xb56249:0x1d6392
    const blue=i%4===0?0x46b8c8:0x254f82
    frame.quad(a,peak,edge,d,blue)
    frame.quad(peak,b,c,edge,brassTone)
    if(lod===2)continue
    body.tri(a,b,peak,0x617987)
    body.tri(d,edge,c,0xaccbd3)
    if(lod===0){
       m.pipe(peak,edge,.038,i%4===0?brass:0x24517d,satin,4)
       const lead=lerp(lo,hi,.218+.162*sin(i*.91))
       const p=w.pos(center,.214+along,lo+.164)
       const end=w.pos(center,.214+along,lead)
       m.pipe(p,end,.026,i%2===0?0x9feeff:0xffc979,tube,4)
    }
 }
 const steps={arcStep:lod===0?2.31:5.107}
 if(lod<2){
   const cap=s=>1.287+.37*sin(T*s/w.L*2-.814)
   const height=s=>13.648+.26*cos(T*s/w.L*3)
   w.profile(body,[[0,height],[cap,height,0x6492a4],[cap,roof,white],[0,roof,white]],0,w.L,steps)
   w.band(q,offset(cap,.011),offset(height,.146),offset(cap,.011),offset(height,.209),0x8df0fa,0,w.L,steps)
 }else w.panel(body,.233,roof-.827,.827,white)
}
function amber(m,w,entry){
 const {b,lod}=m
 const gate=w.base(b,entry,.216)
 gate.box(0,7.237,.042,10.863,3.209,.738,night,'coat')
 gate.box(0,5.626,.134,10.971,.159,.754,brass,'metal')
 if(lod===2)return
 letters(gate,'黑盒子',.539,7.356,.581,5.438,1.917,white,.179,lod)
 const a=gate.at(-3.736,7.161,.563)
 a.box(0,0,-.18,.714,.714,.319,night,'metal')
 a.box(0,0,0,1.618,1.618,.153,0x06b5c5,'metal',0,.21)
 a.box(0,0,.124,1.187,1.187,.141,night,'coat',0,-.056)
 a.box(0,0,.229,.615,.615,.088,0xffbb61,'lit',0,.468)
 const edge=w.nearest(139.214,-201)
 const f=w.base(b,edge,.652)
 f.box(0,7.384,.035,11.942,2.629,.194,0x134b70,'coat')
 letters(f,'潮音艺术中心',0,7.411,.243,9.951,1.29,white,.144,lod)
 if(lod)return
 for(const k of [-1,1]){
   gate.box(5.276*k,7.261,.443,.074,2.783,.047,0xffcc5f,'lit')
   gate.line([2.55*k,3.828,1.213],[2.934*k,5.682,.135],.051,brass,'brass')
   f.box(4.117*k,7.346,-.311,.122,2.313,.721,navy,'metal')
 }
}
function roofGarden(m,w){
 const {h,b,lod}=m
 m.cap(w.loop,roof,0xe1debf)
 const plant=new Walk(scale(w.loop,h.x,h.z,.493,.446))
 const step=h.h-.338
 cutGlass(m,plant,0,roof,step,1,1.938,0x2b7394)
 plant.panel(m.page(),.047,step-.128,.371,white)
 m.cap(plant.offset(.047),step+.243,0xe8f3ef)
 if(lod===2)return
 glassrail(m,w,0,w.L,roof,-.128)
 const gardens=[[3.494,17.867],[23.751,41.117],[47.009,74.392],[79.673,104.176]]
 for(const [a,c]of gardens){
   w.profile(m.page(stone),[[-.91,roof],[-.91,roof+.496,white],
      [-2.323,roof+.496,0x409354],[-2.323,roof,white]],a,c)
   for(const s of [a,c]){
      const v=w.pos(s,-.91,roof),u=w.pos(s,-2.323,roof),p=w.pos(s,-.91,roof+.496),q=w.pos(s,-2.323,roof+.496)
      if(s===a)m.page(stone).quad(u,v,p,q,white)
      else m.page(stone).quad(v,u,q,p,white)
   }
   for(let p=a+.71;p<c;p+=lod?3.119:1.469){
      const v=w.pos(p,-1.634,roof+.363)
      foliage(m,...v,lod?3.327:2.056,1.312+.228*cos(p),Math.round(p))
   }
 }
 if(!lod){
   for(let k=0;k<4;k++){
      const f=b.at(h.x+(k-1.5)*2.561,roof,h.z+9.469,-.064)
      f.box(0,.519,0,2.146,1.037,2.971,0xdde8de,'ribs')
      f.rod(0,1.119,0,.74,.181,0x436276,'metal')
      for(let j=0;j<4;j++)f.box(0,1.247,0,1.437,.026,.074,0xa8c4d1,'metal',P*j*.25)
   }
 }
}
export function chamber(m){
 const {h,lod}=m
 const w=new Walk(h.outline)
 const service=w.nearest(135,-201)
 const entry=lobby(m,w,base,0x22639a,brass,white,service,2.431)
 entrance(m,w,entry,0,4.431,'东厅',aqua,3.808)
 entrance(m,w,service,0,3.154,'南厅',brass,3.711)
 cutGlass(m,w,0,base,roof,2,2.263,0x164778)
 flutes(m,w,entry)
 amber(m,w,entry)
 roofGarden(m,w)
 if(lod===2)return
 const posters=[[-4.013,1],[4.029,0]]
 for(let [d,id]of posters)poster(m,w,entry+d,2.447,2.592,id,.313)
 for(let j=0;j<3;j++)poster(m,w,service+4.167+j*3.112,2.322,2.733,j+1,.306)
}
