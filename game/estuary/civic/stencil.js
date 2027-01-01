// One indexed sheet per coating. All templates are in true metres.
import {Skin} from '../shell.js'
const tau=Math.PI*2
export const rect=(x,z,w,d)=>[[x-w*.5,z-d*.5],[x+w*.5,z-d*.5],[x+w*.5,z+d*.5],[x-w*.5,z+d*.5]]
export function arc(x,z,r,a=0,b=tau,n=52,rZ=r){
 const l=[]
 for(let i=0;i<=n;i++){
    const t=a+(b-a)*i/n
    l.push([x+r*Math.cos(t),z+rZ*Math.sin(t)])
 }
 return l
}
export function ellipse(x,z,w,d,n=40){return arc(x,z,w*.5,0,tau,n,d*.5).slice(0,-1)}
export function radiusRect(x,z,w,d,r=.31,n=6){
 const a=[]
 r=Math.min(w*.499,d*.499,r)
 for(let i=0;i<4;i++){
   const u=x+(i===1||i===2?-1:1)*(w*.5-r),v=z+(i>=2?-1:1)*(d*.5-r)
   a.push(...arc(u,v,r,i*Math.PI*.5,(i+1)*Math.PI*.5,n))
 }
 return a
}
export function sheet(b,ground=null){
 const pigments=new Map()
 function ink(color,mat){
    const id=color+'/'+mat
    if(!pigments.has(id))pigments.set(id,{skin:new Skin(),color,mat})
    return pigments.get(id).skin
 }
 function paint(shape,c,y=.026,m='paint',holes=[]){
    ink(c,m).lid(shape,ground?(x,z)=>ground(x,z)+y:y,holes)
 }
 function block(x,z,w,d,c,y,m){paint(rect(x,z,w,d),c,y,m)}
 function stripe(x,z,X,Z,w,c,y=.044,m='paint'){
    const l=Math.hypot(X-x,Z-z)
    if(l<.0001)return
    const u=w*.5*(Z-z)/l,v=w*.5*(x-X)/l
    paint([[x-u,z-v],[X-u,Z-v],[X+u,Z+v],[x+u,z+v]],c,y,m)
 }
 function stroke(points,w,c,y=.044,closed=false){
    const n=points.length
    for(let i=0;i<n-(closed?0:1);i++)stripe(...points[i],...points[(i+1)%n],w,c,y)
 }
 function strokeArc(x,z,r,a,t,w,c,y=.044,n=36){
    const points=arc(x,z,r+w*.5,a,t,n)
    points.push(...arc(x,z,r-w*.5,t,a,n))
    paint(points,c,y)
 }
 function flush(){for(const {skin,color,mat}of pigments.values())skin.put(b,color,mat);pigments.clear()}
 return {paint,block,stripe,stroke,strokeArc,flush}
}
