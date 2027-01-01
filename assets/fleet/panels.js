import {subdivide,hasSubdivision} from '../geometry/subdivision.js'
// The middle of each panel is a creased surface. The seam at the edge
// is manufactured to the original part so hinges, seals and light apertures
// are not displaced by the two smoothing passes.
const mix=(x,y,a)=>x+(y-x)*a
const grid=(n)=>Array.from({length:n+1},(_,i)=>i/n)
const ramp=(x)=>Math.min(1,Math.max(0,x))
function panel(b,U,V,def,creases,tone,reverse){
 const cage=V.map(t=>U.map(x=>def(x,t)))
 const levels=b.high?2:1,scale=1<<levels
 const rows=subdivide(cage,{levels,columns:creases[0],bands:creases[1]})
 const last=rows.length-1,right=rows[0].length-1
 const value=(arr,x)=>{
   const j=Math.min(arr.length-2,Math.floor(x))
   return mix(arr[j],arr[j+1],x-j)
 }
 for(let j=0;j<=last;j++)for(let i=0;i<=right;i++){
   const margin=Math.min(j,last-j,i,right-i)
   if(margin>=scale)continue
   const t=margin/scale,w=1-t*t*(3-2*t)
   const p=rows[j][i],fit=def(value(U,i/scale),value(V,j/scale))
   for(let u=0;u<3;u++)p[u]=mix(p[u],fit[u],w)
 }
 b.grid(rows,tone,reverse)
 // Trim and inlets sample the final chart. The old analytic cage is several
 // mm away from the smoothed sheet, enough to swallow a panel joint.
 function uv(a,t){
   let j=0
   while(j<a.length-2&&t>a[j+1])j++
   return scale*(j+ramp((t-a[j])/(a[j+1]-a[j])))
 }
 return (u,v,lift=0)=>{
   const x=uv(U,u),y=uv(V,v)
   const i=Math.min(right-1,Math.floor(x)),j=Math.min(last-1,Math.floor(y))
   const a=rows[j],b=rows[j+1]
   return [0,1,2].map(k=>mix(mix(a[i][k],a[i+1][k],x-i),
     mix(b[i][k],b[i+1][k],x-i),y-j)+(k===1?lift:0))
 }
}
export function bonnet(b,shape,tone,front,style){
 if(b.far||!hasSubdivision())return false
 const f=style==='sport'
 const apex=f?.738:.802
 const U=[-1,-.985,-.946,-.864,-apex,-.641,-.492,-.264,0,.264,.492,.641,apex,.864,.946,.985,1]
 const V=front?[0,.105,.27,.515,.721,.889,.966,.995,1]:[0,.193,.428,.655,.871,.976,1]
 const columns=U.map(x=>Math.abs(x)===apex?.8:Math.abs(x)===.492?.354:0)
 return panel(b,U,V,(x,t)=>{
    const p=shape(x,t)
    const bow=Math.sin(t*Math.PI)
    const r=(Math.abs(x)-apex)*8.2
    const lip=Math.exp(-r*r)
    const hollow=Math.exp(-((Math.abs(x)-.428)**2)*13.1)
    p[1]+=bow*((front?f?.027:.013:.0075)*lip-.0107*hollow*(1-x*x))
    return p
 },[columns,V.map(t=>t===.966?.44:0)],tone,front)
}
export function roofSkin(b,shape,tone){
 if(b.far||!hasSubdivision())return false
 const U=[-1,-.961,-.876,-.692,-.41,0,.41,.692,.876,.961,1],V=grid(6)
 return panel(b,U,V,(x,t)=>{
   const p=shape(x,t)
   p[1]+=.015*(1-x*x)*Math.sin(Math.PI*t)
   return p
 },[U.map(x=>Math.abs(x)===.876?.2:0),[0,.19,.07,0,.07,.19,0]],tone,true)
}
export function doorSkin(b,sign,shape,tone){
 if(b.far||!hasSubdivision())return false
 const U=[0,.057,.147,.294,.438,.571,.675,.725,.77,.829,.899,.964,.994,1]
 const V=grid(8)
 return panel(b,U,V,(t,u)=>{
   const p=shape(u,t),k=Math.sin(u*Math.PI)
   const a=t-.739-.068*(.5-u)
   const waist=.022*Math.exp(-Math.abs(a)*24.)-.014*Math.exp(-((a+.202)**2)*21.)
   p[0]+=sign*k*waist*ramp((1-t)*11.)
   return p
 },[U.map(t=>t===.725?.8:t===.294?.457:t===.964?.223:0),[]],tone,sign<0)
}
