import {door,letters} from './retail.js'
import {theatreScreen} from './recital.js'
import {square} from './squares.js'
import {Mill,clearPane as clear,pearl,satin,lit,tube,stone,white,aqua,navy,bronze,membrane,lerp,sin,cos,P,plus} from './form.js'

const pearlEdge=0xccdee2

// Moulded canopy spans the original Bézier plan. Variable-depth trusses
// spring from the mall at the level of its transfer slab. No posts occupy
// the promenade, the loading aisle or the door of the glass arcade.
function canopy(m,second){
 const v=m.h.outline,lod=m.lod
 const a=m.page(membrane),rim=m.page(pearl)
 const location=(i,k,off=0)=>{
   const inner=v[(30-i)%30],outer=v[i]
   const t=i/15
   const z=lerp(inner[1],outer[1],k)
   const x=lerp(inner[0],outer[0],k)
   const lift=sin(P*t)
   const y=5.76+(.27+.58*k*k)*lift+.26*cos(t*2*P)+k*.079*lift+off
   return [x,y,z]
 }
 const n=[4,2,1][lod]
 const panels=lod===2?[0,3,6,9,12,15]:Array.from({length:16},(_,j)=>j)
 for(let j=1;j<panels.length;j++){
    const u=panels[j-1],v=panels[j]
    for(let k=0;k<n;k++){
       const f=k/n,g=(k+1)/n
       const tint=[0xffc53c,0xff8131,0xffab39,0xff6642,0xff584a][(j+k)%5]
       const p=location(u,f),q=location(v,f),r=location(v,g),s=location(u,g)
       const shift=a=>plus(a,[0,-.125,0])
       const top=(p,q,r,s)=>{
          if(!u)a.tri(p,q,r,tint)
          else if(v===15)a.tri(p,q,s,tint)
          else a.quad(p,q,r,s,tint)
       }
       const low=(x,y,z,w)=>{
          if(!u)a.tri(shift(x),shift(z),shift(y),tint)
          else if(v===15)a.tri(shift(x),shift(w),shift(y),tint)
          else a.quad(shift(x),shift(w),shift(z),shift(y),tint)
       }
       if(!second){top(p,q,r,s);low(p,q,r,s)}
       else {top(s,r,q,p);low(s,r,q,p)}
    }
    for(const k of [0,1]){
       const p=location(u,k),q=location(v,k)
       const r=location(v,k,-.125),s=location(u,k,-.125)
       if(!!k===second)rim.quad(p,q,r,s,white)
       else rim.quad(s,r,q,p,white)
       if(!lod&&k===1)m.pipe(s,r,.036,0xffec91,tube,4)
    }
    if(!lod&&u>0)m.pipe(location(u,0,-.099),location(u,1,-.141),.055,white,pearl,5)
 }
 const anchors=second?[[143.3,5.24,-98.5],[150.2,5.24,-113.9],[149.9,5.24,-126.9],[146.5,5.24,-133.6]]:
                     [[138.4,5.24,-55.6],[142.5,5.24,-46.4],[144.1,5.24,-37.1],[143.2,5.24,-31.3]]
 for(const [j,i]of [2,6,10,13].entries()){
    const p=anchors[j],q=location(i,.64,-.115)
    m.pipe(p,q,.173,white,pearl,lod===0?7:4,.082)
    if(lod<2){
      const lower=plus(p,[0,-.8,0])
      m.pipe(lower,location(i,.307,-.099),.113,navy,satin,6,.047)
      m.pipe(p,location(i+1,.13,-.099),.083,white,pearl,5,.054)
      m.pipe(lower,p,.227,bronze,satin,6)
    }
 }
}

// A fan of shallow public seats leaves the central path clear.
function forum(m){
 const pts=m.h.outline
 const rail=m.page(pearl),edge=m.page(stone)
 const rows=m.lod===2?2:4
 const pos=(i,t,y)=>{
  const u=pts[i],v=pts[37-i]
  return [lerp(v[0],u[0],t),y,lerp(v[1],u[1],t)]
 }
 const arcs=m.lod===2?[0,3,6,9,12,15,18]:Array.from({length:19},(_,j)=>j)
 for(let j=1;j<arcs.length;j++){
   const s=arcs[j-1],t=arcs[j]
   for(let k=0;k<rows;k++){
     const y=.14+.684*k/rows,lo=k===0?0:y-.684/rows
     const a=k/rows,b=(k+1)/rows
     const v=pos(s,a,y),w=pos(t,a,y),q=pos(t,b,y),r=pos(s,b,y)
     edge.quad(v,w,q,r,k%2===0?0xeedbb6:0xe2d5bb)
     rail.quad(pos(s,a,lo),pos(t,a,lo),w,v,white)
     if(k===rows-1)rail.quad(pos(t,b,0),pos(s,b,0),r,q,pearlEdge)
     if(!s)rail.quad(pos(s,b,0),pos(s,a,0),v,r,white)
     if(t===18)rail.quad(pos(t,a,0),pos(t,b,0),q,w,white)
     if(m.lod===0){
       m.pipe(v,w,.027,bronze,satin,4)
       if(k===2&&j%6!==0)m.pipe(pos(s,a+.035,y+.035),pos(t,a+.035,y+.035),.019,0xffe3af,tube,4)
     }
   }
 }
}
export function feature(b,item,lod){
 if(item.name==='虎鲸弧屏')return true // integrated with the developed shell
 const m=new Mill(b,item,lod)
 if(item.name==='橘翼海湾雨棚'||item.name==='橘翼北翼')canopy(m,item.name==='橘翼北翼')
 else if(item.name==='演绎广场阶台')forum(m)
 else if(item.name==='映月剧坊屏')theatreScreen(m)
 else return square(b,item,lod)
 m.put()
 return true
}

// These two skywalks are actual upper-level links; the player's ground
// circulation passes underneath them. Heights refer to the same datum
// as the shops' second floor and the independent external stair assets.
export function deck(b,item,lod){
 const north=item.name==='白光廊桥'
 if(!north&&item.name!=='连接翼桥')return false
 const begin=north?item.points[0][1]:item.points[0][0], end=north?item.points.at(-1)[1]:item.points.at(-1)[0]
 const width=item.w,L=end-begin,span=width*.5,deck=5.65
 const base=north?b.at(40,0,begin,-P*.5):b.at(begin,0,-86)
 const m=new Mill(base,item,lod)
 const n=lod===2?8:lod?13:24
 base.box(L*.5,deck-.28,0,L,.56,width,0xe7f0f4,'coat')
 base.box(L*.5,deck-.612,0,L-.107,.132,width-.53,0x59849f,'metal')
 const edge=(j,k,h=0,d=0)=>[L*j/n,deck+h,k*(span+d)]
 for(const k of [-1,1]){
   const edgeZ=k*(span+.025)
   base.box(L*.5,deck-.302,edgeZ,L+.057,.51,.156,white,'coat')
   base.box(L*.5,deck+1.265,edgeZ,L,.092,.098,white,'metal')
   if(lod===0){
      base.box(L*.5,deck+.104,edgeZ,L,.194,.093,0x718ea3,'metal')
      base.box(L*.5,deck-.506,edgeZ+k*.086,L,.068,.034,aqua,'neon')
   }
   const glass=m.page(lod===2?satin:clear)
   for(let j=0;j<n;j++){
     let left=j,right=j+1
     if(k<0)[left,right]=[right,left]
     const q=edge(left,k,.063),r=edge(right,k,.063)
     glass.quad(q,r,edge(right,k,1.248),edge(left,k,1.248),0x7ec5d9)
     if(lod<2)base.box(j*L/n,deck+.663,edgeZ,.067,1.305,.086,0x86a1b8,'metal')
     const angle=P*(j/n),next=P*((j+1)/n)
     const y=deck-.276+2.43*sin(angle),Y=deck-.276+2.43*sin(next)
     const z=edgeZ+k*.159
     base.line([j*L/n,y,z],[(j+1)*L/n,Y,z],.139,white,'coat',true)
     if(!lod&&j%2===1&&j>2&&j<n-2){
        base.line([j*L/n,deck-.146,z],[j*L/n,y,z],.039,bronze,'brass')
     }
   }
 }
 if(lod===0){
   for(let j=0;j<n;j+=2){
    base.box((j+.5)*L/n,deck-.696,0,.165,.147,width-.21,0x96b5ca,'coat')
    base.box((j+.5)*L/n,deck-.777,0,.115,.022,width*.65,0xffefc0,'lit')
   }
   for(let i=-1;i<=1;i++)base.box(L*.5,deck+.012,i*(span-.35),L,.014,.052,0x89bac9,'coat')
 }
 m.put()
 return true
}
