// Quarter-scale and regulation municipal grounds share court measurements,
// paint masks and manufactured parts. Coordinates run along the long side.
import {Build,PI,TAU} from '../../library/kit.js'
import {drawing,ground,dimension} from '../plan.js'
import {sheet,rect,ellipse,arc,radiusRect} from './stencil.js'
import {podiums} from './levels.js'
import {balustrade,beam} from '../ribbon.js'
import {Skin} from '../shell.js'
const ice=0xf5fbfb,ink=0x223950,steel=0x53687c,red=0xff622f,melon=0xffb435
const fields=new Set(['courtball','pitch'])
const paints=[
 [0x235578,0x438aca,0xe9724c,0xffdc73],[0x234571,0x306eab,0xf4ac52,0xfff2ce],
 [0x0d6a81,0x20acac,0x197992,0xffdf84],[0x516aa5,0x9588cb,0x7050a3,0xfdbdcc]
]
function site(h){
 const p=podiums.find(v=>v.id===h.id)
 if(p)return {...p,p}
 if(h.id==='P239')return {w:57,d:37,x:h.x,z:h.z,y:0,yaw:-PI/60}
 const s=dimension(h.outline)
 return {x:h.x,z:h.z,w:Math.max(s.w,s.d),d:Math.min(s.w,s.d),yaw:s.w<s.d?PI*.5:0,y:h.y}
}
function plinth(q,p,lod){
 const {w,d,y,x,z,gate,shift,ramp,end}=p
 const base=p.id==='P023'?4.32:2.74
 q.box(0,-base*.5,0,w,base,d,0xbab6ac,'concrete')
 q.box(0,-.186,0,w+.084,.36,d+.084,0xf0eade,'stone')
 const link=q.at(0,0,0,gate).at(shift,0,end)
 const route=new Skin()
 const lines=[]
 for(const side of [-1,1]){
    const path=[]
    for(let j=0;j<=8;j++){
       const a=side*1.539,b=ramp*j/8
       const m=link.at(a,0,b).xf.elements
       const h=.014+(ground(m[12],m[14])-y)*j/8
       path.push([a,h,b])
    }
    lines.push(path)
    for(let k=1;k<path.length;k++){
       const a=path[k-1],b=path[k]
       link.line([a[0],a[1]+.856,a[2]],[b[0],b[1]+.856,b[2]],.043,steel)
       if(!lod||k%2===0)link.line(a,b,.067,0xf3d588)
    }
    for(let k=0;k<9;k+=4){
       const [a,h,b]=path[k]
       link.rod(a,h+.42,b,.043,.92,steel,'metal')
    }
 }
 for(let j=0;j<8;j++){
    const a=lines[0][j],b=lines[0][j+1],c=lines[1][j+1],d=lines[1][j]
    const i=route.point(...a,0,j*.4,0,1,0)
    route.point(...b,0,j*.4+.4,0,1,0);route.point(...c,2,j*.4+.4,0,1,0);route.point(...d,2,j*.4,0,1,0)
    route.ix.push(i,i+1,i+2,i,i+2,i+3)
    for(const [p,r]of [[a,b],[c,d]]){
      const k=route.point(...p,0,0,1,0,0)
      route.point(...r,.8,0,1,0,0)
      route.point(r[0],r[1]-.68,r[2],.8,1,1,0,0)
      route.point(p[0],p[1]-.68,p[2],0,1,1,0,0)
      route.ix.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k,k+3,k+2,k)
    }
 }
 route.put(link,0xebe1d8,'stone')
 for(const a of [0,PI,-PI*.5,PI*.5]){
   const side=Math.abs(a)===PI*.5
   const l=side?d:w,t=side?w:d
   const frame=q.at(0,0,0,a).at(0,0,t*.5-.072)
   const parts=gate===a?[[-l*.5,shift-1.548],[shift+1.548,l*.5]]:[[-l*.5,l*.5]]
   for(const [start,stop]of parts){
      const middle=(start+stop)*.5,L=stop-start,n=Math.ceil(L/1.91)
      frame.solid(middle,0,L+.109,.211,base+1.076,-base,'sports.edge')
      frame.box(middle,1.087,0,L+.116,.085,.108,ink,'metal')
      frame.box(middle,.252,0,L+.083,.065,.089,steel,'metal')
      frame.box(middle,-.327,0,L+.151,.103,.334,ink,'paint')
      for(let i=0;i<=n;i++){
         const u=start+L*i/n
         frame.rod(u,.552,0,.051,1.139,steel,'metal')
         if(i%3===0)frame.rod(u,1.123,0,.069,.104,melon,'lit')
         if(!lod&&i>0)frame.box(u-L/n*.5,.665,0,L/n-.088,.749,.047,0x9abfd1,balustrade())
      }
   }
 }
}
function backboard(b,lod,post){
 b.solid(0,post,.487,.481,2.59,0,'sports.upright')
 b.box(0,1.279,post,.248,2.549,.266,steel,'metal')
 b.box(0,.821,post,.464,1.579,.419,0x1b6497,'rubber')
 b.box(0,.136,post,.565,.248,.562,ink,'metal')
 b.box(0,3.477,.383,1.859,1.128,.096,ink,'coat')
 b.box(0,3.477,.314,1.781,1.059,.061,0xb5deeb,'glass')
 b.box(0,3.081,.234,.209,.09,.367,red,'metal')
 b.put('ring',0,3.051,0,.485,.485,.54,red,'paint',PI*.5)
 b.line([0,2.113,post],[0,3.489,.448],.109,steel,'metal',true)
 if(lod===2)return
 for(const s of [-1,1]){
    b.line([0,2.228,post],[s*.621,3.212,.412],.04,ink,'metal')
    b.box(s*.851,3.471,.264,.041,1.004,.032,ice,'paint')
    b.box(0,3.472+s*.486,.264,1.705,.046,.032,ice,'paint')
    b.box(.286*s,3.313,.259,.046,.426,.036,ice,'paint')
    b.box(0,3.313+.213*s,.259,.616,.046,.036,ice,'paint')
    b.box(0,1.457+s*.059,post-.221,.452,.041,.026,ice,'paint')
 }
 const n=12
 for(let j=0;j<n;j++){
   const pt=(row,turn=0)=>{
     const a=TAU*(j+turn)/n,r=row===0?.218:row===1?.167:row===2?.132:.126
     return [Math.cos(a)*r,3.034-row*.135,Math.sin(a)*r]
   }
   if(!lod)for(let k=0;k<3;k++)for(const dir of [-.5,.5])b.line(pt(k),pt(k+1,dir),.0061,ice,'coat')
   else if(j%2===0)b.line(pt(0),pt(3),.009,ice,'coat')
 }
 if(!lod)for(let i=1;i<4;i++)b.put('ring',0,3.031-i*.135,0,i===1?.36:.274,i===1?.36:.274,.244,ice,'coat',PI*.5)
}
function basketball(b,h,p,lod,st){
 const [rim,field,key,accent]=paints[Number(h.id.slice(1))%paints.length]
 const w=Math.min(p.p?26.2:28,p.w-.844),d=Math.min(15,p.d-.651)
 st.block(0,0,p.w,p.d,rim,.028,'rubber')
 st.block(0,0,w,d,field,.036,'rubber')
 const half=w*.5
 for(let side of [-1,1]){
   const x=side*half,hoop=x-side*1.575,free=x-side*5.8
   st.block(x-side*2.9,0,5.8,4.9,key,.043,'rubber')
   st.paint(ellipse(free,0,3.64,3.64,46),key,.046,'rubber')
   st.stroke(rect(x-side*2.9,0,5.8,4.9),.076,ice,.054,true)
   st.strokeArc(free,0,1.8,-PI*.5,PI*1.5,.069,ice,.055,58)
   const rad=Math.min(6.75,d*.5-.694),t=Math.min(6.58,rad-.13)
   const alpha=Math.asin(t/rad),u=side<0?0:PI
   st.strokeArc(hoop,0,rad,u-alpha,u+alpha,.076,ice,.056,58)
   st.strokeArc(hoop,0,1.249,u-PI*.5,u+PI*.5,.069,ice,.056,31)
   for(let s of [-1,1]){
      st.stripe(x,t*s,hoop-side*Math.sqrt(rad*rad-t*t),t*s,.076,ice,.056)
      st.stripe(hoop,1.249*s,hoop+side*.392,1.249*s,.069,ice,.056)
      for(let i=0;i<5;i++)st.block(x-side*(1.75+i*.77),s*2.519,.093,.198,ice,.057)
      // Two parallel ribbons crossing the run-off zone.
      for(let i=0;i<4;i++)st.stripe(x-side*(i*.412+.148),s*(d*.5-.06),x-side*(i*.412+.648),s*p.d*.497,.166,accent,.061)
   }
   if(h.id!=='P229')backboard(b.at(hoop,0,0,side*PI*.5),lod,Math.min(p.w*.5-half+1.254,2.27))
 }
 st.paint(ellipse(0,0,3.664,3.664,52),rim,.046,'rubber')
 st.strokeArc(0,0,1.8,0,TAU,.079,ice,.056,56)
 st.stripe(0,-d*.5,0,d*.5,.074,ice,.057)
 st.stroke(rect(0,0,w,d),.082,ice,.057,true)
 for(const sign of [-1,1]){
   const t=st.paint
   t([[.18*sign,-.89*sign],[1.246*sign,-.33*sign],[.16*sign,.381*sign],[.638*sign,-.243*sign]],accent,.059)
 }
}
function tennis(b,p,lod,st){
 st.block(0,0,p.w,p.d,0x218e75,.023,'rubber')
 st.block(0,0,23.77,10.97,0x2171ad,.033,'rubber')
 st.stroke(rect(0,0,23.77,10.97),.084,ice,.047,true)
 for(const side of [-1,1]){
    st.stripe(-11.876,4.115*side,11.876,4.115*side,.064,ice,.047)
    st.stripe(6.4*side,-4.115,6.4*side,4.115,.067,ice,.047)
    st.stripe(11.885*side,0,11.755*side,0,.063,ice,.047)
 }
 st.stripe(-6.4,0,6.4,0,.067,ice,.047)
}
function goal(b,lod,L,H,D){
 b.solid(0,D*.839,L,.09,H,0,'sports.net')
 b.box(0,H,0,L+.083,.105,.098,ice,'coat')
 b.box(0,.11,D,L,.091,.088,ice,'metal')
 for(const s of [-1,1]){
    const x=s*L*.5
    b.box(x,H*.5,0,.113,H,.108,ice,'coat')
    b.solid(x,D*.45,.143,D+.135,H,0,'sports.goal')
    b.line([x,.11,D],[x,H,0],.043,steel)
    b.box(x,.105,D*.5,.061,.084,D,steel,'metal')
    if(!lod)for(let i=0;i<6;i++)b.box(x,.241+i*.316,.001,.118,.145,.116,red,'paint')
 }
 if(lod===2)return
 const mesh=lod?10:26
 for(let i=0;i<=mesh;i++){
    const u=(i/mesh-.5)*L
    b.line([u,.135,D],[u,H,.052],.012,ice)
 }
 for(let i=1;i<mesh*.64;i++){
    const t=i/(mesh*.64)
    b.box(0,.124+(H-.124)*t,D*(1-t)+.024,L,.019,.017,ice,'coat')
 }
}
function soccer(b,h,p,lod,st){
 const w=p.w-3.582,d=p.d-3.13
 st.paint(radiusRect(0,0,p.w,p.d,1.71),0x1f7659,.025,'rubber')
 for(let k=0;k<12;k++)st.block(w*((k+.5)/12-.5),0,w/12+.001,d,k%2?0x54b578:0x3f9f66,.032,'rubber')
 st.stroke(rect(0,0,w,d),.111,ice,.046,true)
 st.stripe(0,-d*.5,0,d*.5,.102,ice,.046)
 st.strokeArc(0,0,3.1,0,TAU,.094,ice,.046,54)
 st.paint(ellipse(0,0,.385,.385,16),ice,.046)
 const large=h.id==='P239',L=large?5:3
 for(const s of [-1,1]){
   const x=s*w*.5,base=s>0?PI:0
   goal(b.at(x,0,0,s*PI*.5),lod,L,large?2.354:2,1.114)
   for(const k of [-1,1]){
     const a=base+(s*k<0?-PI*.5:0)
     st.strokeArc(x,k*d*.5,.711,a,a+PI*.5,.098,ice,.046,13)
     st.strokeArc(x,k*L*.5,5.747,base+(k*s>0?-PI*.5:0),base+(k*s>0?0:PI*.5),.097,ice,.046)
     const u=x+s*.291,v=(d*.5+.304)*k
     b.rod(u,.781,v,.032,1.521,ice,'coat')
     b.box(u+s*.204,1.394,v,.412,.316,.038,s>0?melon:red,'canvas',0,-.193)
   }
   st.stripe(x-s*5.747,-L*.5,x-s*5.747,L*.5,.098,ice,.046)
   st.paint(ellipse(x-s*5.747,0,.324,.324,16),ice,.048)
 }
}
export function courts(t){
 for(const h of drawing.spaces.concat(drawing.icons)){
   if(!fields.has(h.k))continue
   const p=site(h)
   const make=lod=>{
      const b=new Build(),q=b.at(p.x,p.y,p.z,p.yaw),st=sheet(q)
      if(p.p)plinth(q,p,lod)
      if(h.k==='pitch')soccer(q,h,p,lod,st)
      else if(h.id==='P230')tennis(q,p,lod,st)
      else basketball(q,h,p,lod,st)
      st.flush()
      const o=b.finish({name:'社区运动 · '+h.id})
      o.root.traverse(k=>{if(k.geometry?.attributes.position?.count>240)k.castShadow=false})
      return o
   }
   t.store(t.cells.add({id:'sport.'+h.id,x:p.x,y:p.y+2,z:p.z,radius:Math.hypot(p.w,p.d)*.5+4,
     high:48,mid:157,reach:736,base:2,make}))
 }
}
