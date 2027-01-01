// Quay finish library. Each repeated profile keeps its metric texels through
// instancing, while the bend normal is independent of the panel aspect ratio.
import * as T from 'three'
import {Build,PI} from '../../library/kit.js'
export {Build,PI}
export const tau=PI*2
export const P={
 black:0x101a2a,navy:0x142946,iron:0x273d54,slate:0x475f74,grey:0x8197a6,
 trim:0xb6ccd8,light:0xe6f5fc,white:0xfff9df,blue:0x126aab,sky:0x50c4ea,
 teal:0x0c8196,sea:0x18c9c2,mint:0x65ffef,amber:0xffac23,gold:0xffd833,
 rust:0xba552f,red:0xdb3744,signal:0xff5a4b,coral:0xff394b,fuel:0xe4492b,
 deck:0x9faeba,soot:0x283440,ink:0x041428
}
const profile=new Map()
export function bevel(w,h,d,r){
 const key=[w,h,d,r].map(v=>v.toFixed(4)).join(':')
 let g=profile.get(key)
 if(g)return g
 const sizes=[w,h,d],rad=Math.min(.489*Math.min(...sizes),r)
 g=new T.BoxGeometry(1,1,1,3,3,3)
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 for(let i=0;i<p.count;i++){
   const v=[p.getX(i),p.getY(i),p.getZ(i)],a=v.map(x=>Math.abs(x)>.35?Math.sign(x):0)
   const q=1/Math.hypot(...a),u=v.map((x,j)=>Math.sign(x)*(.5-rad/sizes[j])+a[j]*rad*q/sizes[j])
   p.setXYZ(i,...u)
   n.setXYZ(i,a[0]*w,a[1]*h,a[2]*d)
   const face=Math.floor(i/16)
   uv.setXY(i,.5+[ -u[2],u[2],u[0],u[0],u[0],-u[0] ][face],.5+[u[1],u[1],-u[2],u[2],u[1],u[1]][face])
 }
 g.normalizeNormals();g.name='quay/edge';g.computeBoundingSphere()
 profile.set(key,g);return g
}
export function soft(b,x,y,z,w,h,d,c,kind='paint',r=.046){
 b.put(bevel(w,h,d,r),x,y,z,w,h,d,c,kind)
}
// A single parallelogram profile shared by hazard tape at all scales.
// Full-height printed chevrons avoid small floating tilted box silhouettes.
const slash=new T.BufferGeometry()
slash.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,-.031,-.5,0,.5,.5,0,.031,.5,0],3))
slash.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
slash.setIndex([0,1,2,0,2,3]);slash.computeVertexNormals()
export function stripe(b,x,y,z,w,h,tint=P.amber,base=P.black,n=Math.max(2,Math.round(w/.284))){
 b.box(x,y,z,w,h,.011,base,'paint')
 const t=w/n
 for(let j=0;j<n;j++)b.put(slash,x+(j-(n-1)*.5)*t,y,z+.008,t,h*.988,1,tint,'paint')
}
export function lampshade(b,x,y,z,width=1,tint=P.white){
 b.box(x,y,z,width,.212,.169,P.iron,'metal')
 b.box(x,y-.028,z+.099,width-.135,.084,.044,tint,'neon')
 for(const s of [-1,1])b.box(x+s*(width*.5-.038),y,z+.029,.052,.212,.199,P.grey,'metal')
}
export function railing(b,width,h=1.02,color=P.iron,posts=2.65,panel=false){
 const n=Math.max(1,Math.ceil(width/posts))
 for(let j=0;j<=n;j++){
  const x=width*(j/n-.5)
  b.box(x,h*.5,0,.062,h,.061,color,'paint')
  b.box(x,.099,0,.121,.201,.112,P.slate,'metal')
  if(j%3===0)b.box(x,h*.78,0,.075,.148,.073,P.amber,'paint')
 }
 b.rod(0,h,0,.046,width,P.amber,'paint',0,PI*.5)
 b.box(0,h*.51,0,width,.045,.041,color,'metal')
 b.box(0,.054,0,width,.108,.055,color,'metal')
 if(panel)b.box(0,h*.136,0,width,h*.135,.061,P.slate,'metal')
}
export function bolts(b,x,y,z,w,h,col=P.trim,r=.022){
 for(const s of [-1,1])for(const n of [-1,1])b.box(x+s*w/2,y+n*h/2,z,2*r,2*r,.018,col,'metal',0,.7854)
}
export function fan(b,x,y,z,d,blades=8){
 b.rod(x,y,z,d*.5,.057,P.black,'rubber',.5*PI,0,true)
 b.put('ring',x,y,z+.027,d,d,d,P.grey,'metal')
 for(let j=0;j<blades;j++){
   const a=j*tau/blades
   b.box(x+.247*d*Math.cos(a),y+.247*d*Math.sin(a),z+.043,.312*d,.091*d,.039,P.slate,'metal',0,a+.356)
 }
 b.rod(x,y,z+.047,d*.103,.084,P.grey,'metal',.5*PI,0,false)
 for(const i of [-2,-1,0,1,2])b.box(x,y+i*d*.142,z+.091,Math.sqrt(.86-i*i*.082)*d,.022,.022,P.iron,'metal')
}
export function grille(b,x,y,z,w,h,d=.049){
 b.box(x,y,z,w,h,d,P.black,'grate')
 const n=Math.max(3,Math.round(h/.147))
 for(let j=0;j<n;j++)b.box(x,y+((j+.5)/n-.5)*h,z+d*.5,w*.94,h*.442/n,.054,P.slate,'metal',0,0,.235)
}
export function lamp(x,y,z,power,reach,color=P.white,yaw=0){
 return {x,y,z,power,reach,color,fixture:'quay',name:'light',yaw}
}

