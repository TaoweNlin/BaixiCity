// A shop is specified by its tenant, not by words found in the map label.
// Facades share a right handed frame. +X follows the window, +Z points outside.
import {assignBays} from './assortment.js'
import {normalize} from './shell.js'
export const uses=['books','apparel','ice','soda','records','bakery','crepe','games','toy','craft','screen','hotel','photo','garden','parcel','pigments','theatre','optics','candy']
export const design=(trade,en,palette,flags={})=>{
 if(!uses.includes(trade))throw Error('未登记的商铺陈列 '+trade)
 if(palette.length!==4||!palette.every(k=>Number.isInteger(k)&&k>=0&&k<=0xffffff))throw Error(en+' 的立面色板无效')
 const [base,accent,wall,structure]=palette
 return Object.freeze({trade,en,base,accent,wall,structure,awning:'beam',show:'',trim:'sill',...flags})
}
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const cache=new WeakMap()
export function parcel(h,brand){
 if(cache.get(h)?.brand===brand)return cache.get(h)
 const ring=normalize(h.outline)
 const seed=[...h.id].reduce((a,c)=>(Math.imul(a,31)+c.codePointAt(0))>>>0,0)
 const {h:height,floors,entry}=h
 const cap=clamp(height*.117,.36,.86)
 const base=floors===1?height-cap:Math.min(4.67,height-(floors-1)*3.08-cap)
 const levels=floors-1,pitch=(height-cap-base)/Math.max(1,levels)
 const edges=ring.map(([x,z],i)=>{
   const [X,Z]=ring[(i+1)%ring.length]
   const L=Math.hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L
   const a=(x+X)/2,c=(z+Z)/2
   const dir=Math.abs(u)>Math.abs(v)?u>0?'S':'N':v>0?'W':'E'
   const off=(entry[0]-a)*u+(entry[1]-c)*v
   const err=Math.hypot((entry[1]-c)*u-(entry[0]-a)*v,off-clamp(off,-L/2,L/2))
   const yaw=Math.atan2(-v,u)
   const point=(m,d=0)=>[a+m*u-d*v,c+m*v+d*u]
   const local=(b,y=0)=>b.at(a,y,c,yaw)
   return {i,x:a,z:c,L,u,v,dir,off,err,yaw,point,local}
 })
 const main=edges.reduce((a,c)=>c.err<a.err?c:a)
 if(main.L<3.2||main.err>.08)throw new Error('临街门址与轮廓不符 '+h.id+' '+main.L)
 const p={h,brand,name:h.name,ring,edges,height,levels,pitch,cap,base,main,seed}
 for(const e of edges){
   const first=e===main
   e.primary=first
   const longest=!edges.some(v=>v.dir===e.dir&&v.L>e.L)
   e.shop=first||(e.L>4.5&&brand.show.includes(e.dir)&&(longest||Math.max(Math.abs(e.u),Math.abs(e.v))>.915))
   e.door=first||e.shop&&longest&&(brand.doors||'').includes(e.dir)
   e.open=!!(e.door&&brand.walkIn)
   e.full=e.primary||e.shop&&e.L>=6.42
   e.key=seed%128+e.i
   e.width=e.door?Math.min(e.L*.445,first?e.L-2*Math.abs(e.off)-.772:e.L,brand.walkIn?3.15:brand.awning==='sail'?2.462:2.782):0
   const lip=e.L*.5-.255
   e.center=first?clamp(e.off,-lip+e.width/2+.12,lip-e.width/2-.12):0
   e.bays=[]
   if(!e.shop)continue
   const strip=(x,X)=>{
      const w=X-x
      if(w<.035)return
      if(w<.94){e.bays.push({x:(x+X)*.5,w,post:true});return}
      const n=Math.max(1,Math.round(w/(brand.bay||2.78)))
      for(let j=0;j<n;j++)e.bays.push({x:x+w*(j+.5)/n,w:w/n,index:e.bays.length})
   }
   const l=e.center-e.width*.5,r=l+e.width
   if(!e.door)strip(-lip,lip)
   else {strip(-lip,l);strip(r,lip)}
   assignBays(e,brand)
 }
 cache.set(h,p)
 return p
}
