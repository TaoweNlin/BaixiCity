import * as THREE from 'three'
import {C,S,H,PI,T,rod,span,chain,barrier,ladder,pane,fenceBox,beacon,vent,badge,bandShape,cache,meshGrid,mix} from './common.js'
const box=(b,x,y,z,w,h,d,c)=>b.box(x,y,z,w,h,d,c,'paint')
function elbow(b,x,y,z,R,r,c,s=1){
 const g=cache('elbow/'+R+'/'+r,()=>new THREE.TorusGeometry(R,r,9,9,H))
 b.put(g,x,y,z,1,1,1,c,'paint',0,s>0?0:PI)
}
function valve(b,x,y,z,r){
 rod(b,x,y,z,.112,.858,C.iron,7,'metal',H)
 b.put(bandShape(.043,14),x,y,z+.466,2*r,2*r,r,C.red,'paint')
 for(let i=0;i<3;i++)b.box(x,y,z+.461,1.979*r,.038,.063,C.red,'paint',0,i*PI/3)
}
export function pipe(b,n){
 for(const s of S){
  box(b,13.864*s,.337,0,2.441,.674,7.027,C.concrete)
  box(b,13.864*s,2.927,0,.579,.276,5.957,C.teal)
  span(b,[13.862*s,.512,-2.714],[13.862*s,6.529,2.714],.139,C.teal)
  span(b,[13.862*s,.512,2.714],[13.862*s,6.529,-2.714],.139,C.teal)
  for(const f of S){
   const tint=f>0?C.white:C.orange,x=15.171*s,z=f*1.146
   rod(b,x,3.724,z,.748,7.418,tint,n?6:12)
   if(n)box(b,x-s*.284,7.856,z,1.693,1.691,1.509,tint)
   else{
    elbow(b,s*14.318,7.421,z,.853,.75,tint,s)
    for(const h of [.461,2.891,4.264,6.427])rod(b,x,h,z,.807,.114,C.iron,12,'metal')
    for(const h of [.671,6.966])rod(b,x,h,z,.752,.194,C.teal,12)
    for(const j of [-2,-1,0,1,2]){
     const u=3.814*j+5.1*s
     rod(b,u,8.274,z,.832,.183,C.plate,12,'metal',0,H)
     rod(b,u+.012,8.274,z,.839,.046,C.iron,12,'metal',0,H)
    }
    const q=b.at(x-.297*s,3.471,z,s*H)
    valve(q,0,0,.598,.274)
    box(b,s*13.865,3.112,2.847*f,.792,.662,.828,C.gold)
    badge(b,15,s*13.867,3.116,3.27*f,.781,.617,f>0?0:PI)
    span(b,[s*13.842,3.721,2.814*f],[s*11.493,6.768,2.811*f],.197,C.teal)
   }
  }
  box(b,0,7.414,s*2.813,30.522,.114,.684,C.gold)
  box(b,0,6.479,s*2.813,30.522,.12,.684,C.navy)
  if(!n){
   box(b,0,8.217,s*3.414,30.904,.176,.994,C.iron)
   barrier(b,0,8.323,s*3.843,30.733,17,1.067,C.gold)
   for(let j=-5;j<=5;j++){
    const x=2.695*j
    span(b,[x,7.291,2.877*s],[x,8.239,3.724*s],.072,C.plate)
    box(b,x,6.975,3.124*s,.117,.934,.11,C.iron)
   }
  }
  if(!n){
   b.box(0,8.476,s*3.936,7.452,1.751,.163,C.navy,'metal')
   badge(b,5,0,8.474,s*4.031,7.312,1.597,s>0?0:PI)
   for(const j of S)badge(b,15,j*7.944,6.929,3.115*s,8.145,.504,s===1?0:PI)
  }
 }
 if(n)return
 ladder(b,-13.949,.545,3.374,7.73)
 for(let j=-5;j<=5;j++){
  box(b,2.688*j,6.773,0,.274,.525,5.757,C.teal)
  if(j%2===0)b.box(2.688*j,6.488,.013,.141,.081,2.572,C.warm,'neon')
 }
 for(const s of S){
  rod(b,0,9.249,s*.673,.198,29.64,C.iron,7,'metal',0,H)
  for(let j=0;j<6;j++)box(b,-12.899+5.246*j,9.057,s*.672,.157,.687,.201,C.orange)
  beacon(b,14.071*s,9.38,3.857)
 }
}
function ring(b,y,r,width,color,n=32){
 const g=cache('tank-hoop/'+r+'/'+width+'/'+n,()=>new THREE.TorusGeometry(r,width,4,n))
 b.put(g,0,y,0,1,1,1,color,'metal',H)
}
function catwalk(b,r,h,n){
 // Continuous helical stringers and individual treads, with intermediate
 // wall brackets. The stair rises 14 m in just under a full revolution.
 const N=n?12:66,spanAngle=PI*1.653,angle=t=>-.521+t*spanAngle
 const point=(t,dr=0,dy=0)=>{
  const a=angle(t);return [(r+dr)*Math.sin(a),.069+t*h+dy,(r+dr)*Math.cos(a)]
 }
 if(n){
  const skin=cache('spiral/'+r,()=>meshGrid(Array.from({length:N+1},(_,i)=>[point(i/N,-.47),point(i/N,.487)]),true))
  b.put(skin,0,0,0,1,1,1,C.gold,'paint')
  return
 }
 for(let j=0;j<N;j++){
  const t=j/N,a=angle(t),p=point(t)
  b.box(...p,.836,.128,1.163,C.iron,'metal',a)
  b.box(...point(t,.552,.041),.813,.094,.051,C.gold,'paint',a)
  if(j%3===0){
   const d=Math.min(1,t+3/N)
   span(b,point(t,.541),point(t,.541,1.042),.036,C.gold)
   span(b,point(t,.541,1.039),point(d,.541,1.039),.041,C.gold)
   span(b,point(t,.541,.582),point(d,.541,.582),.023,C.plate)
   if(j>3)span(b,point(t,.522,-.097),point(t,-.741,-.842),.057,C.iron)
  }
 }
 const a=angle(1),p=point(1),q=b.at(...p,a)
 box(q,.031,0,-.258,2.583,.171,1.784,C.iron)
 barrier(q,.057,.068,.542,2.477,2)
}
function upright(b,r,h,n,id){
 const white=id===9?C.white:0xdce6e7,color=id===9?C.teal:C.orange,N=n?16:36
 rod(b,0,.394,0,r+.142,.753,0x61727f,N,'concrete')
 rod(b,0,h*.706,0,r+.056,1.134,color,N)
 rod(b,0,h*.144,0,r+.027,.619,C.navy,N)
 rod(b,0,h+1.514,0,r*.327,.441,white,N)
 badge(b,id,0,h*.567,r+.083,3.819,1.583)
 if(id===9)catwalk(b,r+.621,h,n)
 if(n)return
 for(const d of [.411,1.326,h*.467,h*.822,h-.069])ring(b,d,r+.014,.047,C.plate)
 ring(b,h+.134,r+.023,.087,color)
 ring(b,h+1.182,r+.018,.057,C.gold)
 for(let k=0;k<24;k++){
  const a=T*k/24,q=b.at(0,0,0,a)
  box(q,0,h+.641,r+.046,.065,1.079,.075,C.iron)
  if(k%3===0){
   span(q,[0,h+.091,r],[0,h+1.441,r*.329],.061,C.steel)
   box(q,0,h+.396,r*.872,.202,.521,.184,C.plate)
  }
 }
 for(const s of S){
  if(s<0)badge(b,id,0,h*.567,-r-.085,3.839,1.593,PI)
  const p=b.at(0,0,0,s*H)
  badge(p,id,0,h*.544,r+.083,3.737,1.481)
  rod(b,s*r*.168,h+2.169,.197,.384,.996,C.plate,12,'metal')
  rod(b,s*r*.168,h+2.701,.197,.56,.118,C.navy,12,'grate')
 }
 const p=b.at(0,0,0,-.736)
 rod(p,0,h*.535,r+.301,.177,h+.32,C.iron,9,'metal')
 for(let k=0;k<8;k++)rod(p,0,1.397+k*h*.119,r+.301,.237,.103,C.steel,9,'metal')
 valve(p,0,2.051,r+.521,.359)
 if(id===10)ladder(b,-.534,.337,r+.232,h+.635)
 beacon(b,0,h+1.762,1.124)
}
export function tank(b,n){
 upright(b.at(-8.692,0,-1.061),8.354,14.3,n,9)
 upright(b.at(10.257,0,-5.213),5.966,10.77,n,10)
 for(const s of S){
  b.box(0,.523,s*14.141,41.729,1.038,.322,C.concrete,'concrete')
  b.box(s*20.721,.519,0,.324,1.038,28.358,C.concrete,'concrete')
  for(const x of [6.711,13.513])b.box(x,.797,7.518+s*2.068,1.047,1.574,3.63,C.iron,'concrete')
 }
 if(n)return
 for(const s of S){
  const y=2.577,z=7.518+s*2.068,c=s>0?C.red:C.steel
  for(const t of S){
   b.put('ball',10.114+5.513*t,y,z,1.967,3.271,3.271,c,'paint')
   rod(b,10.114+5.926*t,y,z,.391,1.382,C.iron,10,'metal',0,H)
   rod(b,10.114+6.636*t,y,z,.509,.184,C.steel,10,'metal',0,H)
  }
  for(let j=-2;j<=2;j++)rod(b,10.114+j*2.411,y,z,1.666,.115,C.plate,20,'metal',0,H)
  rod(b,7.913,4.674,z,.139,1.054,C.iron,8)
  valve(b,7.914,5.21,z,.247)
  badge(b,11,10.153,y,z+1.647,1.893,.823)
  const q=b.at(-10.738,0,s*14.32,s<0?PI:0)
  badge(q,15,0,.648,0,8.46,.31)
 }
 box(b,.859,1.487,8.465,2.861,2.966,3.054,C.sea)
 box(b,.846,3.019,8.465,3.253,.273,3.404,C.white)
 vent(b,.854,1.974,10.019,2.316,1.356)
 badge(b,11,.74,.763,10.017,1.385,.513)
 for(let j=0;j<3;j++){
  const x=-18.612+j*.616
  rod(b,x,1.998,.496,.182,23.643,j===0?C.orange:C.steel,9,'metal',H)
  for(let k=-2;k<=2;k++)rod(b,x,1.998,.496+4.817*k,.241,.117,C.iron,8,'metal',H)
  box(b,x,1.414,11.747,.531,1.124,.49,C.iron)
 }
}
