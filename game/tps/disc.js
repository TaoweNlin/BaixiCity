import * as T from 'three'

// 海鸥 · a chamfered porcelain bumper over a recessed signal plate.
// Bake the plates by finish once. All three flyers share the same buffers.
const TAU=2*Math.PI
const ink=0x0c1c34,navy=0x15375b,blue=0x21618c,steel=0x63869c,
  edge=0xf6fdff,ice=0xcfdfec,chalk=0xacc7dd,orange=0xff7325,shade=0xca4521,
  sun=0xffbd63,aqua=0x59e6ff
const cache=new Map()
function paint(hex){
 if(!cache.has(hex))cache.set(hex,new T.Color(hex))
 return cache.get(hex)
}
function plates(){
 const pos=[],nor=[],rgb=[],idx=[]
 const vertex=(x,y,z,nx,ny,nz,t)=>{
   pos.push(x,y,z);nor.push(nx,ny,nz);const c=paint(t);rgb.push(c.r,c.g,c.b)
 }
 // Each [radius,z,paint] starts one strip, including flat and conical bevels.
 function turn(path,n=40,start=0,sweep=TAU,x=0,y=0,ends=0){
   for(let j=0;j<path.length-1;j++){
     const [r,z,t]=path[j],[R,Z]=path[j+1],dr=R-r,dz=Z-z
     const s=1/Math.hypot(dr,dz),a=pos.length/3
     for(let i=0;i<=n;i++){
       const b=start+sweep*i/n,c=Math.cos(b),d=Math.sin(b)
       vertex(x+r*c,y+r*d,z,c*dz*s,d*dz*s,-dr*s,t)
       vertex(x+R*c,y+R*d,Z,c*dz*s,d*dz*s,-dr*s,t)
       const k=a+i*2
       if(i<n){
         if(r)idx.push(k,k+2,k+1)
         if(R)idx.push(k+1,k+2,k+3)
       }
     }
   }
   if(ends)for(const sign of [-1,1]){
     const a=pos.length/3,b=start+(sign===1?sweep:0),c=Math.cos(b),d=Math.sin(b)
     for(const [r,z] of path)vertex(x+r*c,y+r*d,z,-sign*d,sign*c,0,ends)
     for(let i=1;i<path.length-1;i++)idx.push(a,a+i+(sign>0?1:0),a+i+(sign>0?0:1))
   }
 }
 // Convex XY trim with optional bevel. Keep the same winding on both pods.
 function cap(shape,z0,z1,bevel,side,top,rim=top,mirror=1){
   let q=shape.map(([x,y])=>[x*mirror,y])
   const n=q.length
   if(q.reduce((s,[x,y],i)=>s+x*q[(i+1)%n][1]-y*q[(i+1)%n][0],0)<0)q.reverse()
   const cx=q.reduce((s,p)=>s+p[0],0)/n,cy=q.reduce((s,p)=>s+p[1],0)/n
   const b=q.map(([x,y])=>[x+(cx-x)*bevel,y+(cy-y)*bevel])
   function face(poly,z,dir,t){
     const k=pos.length/3
     for(const [x,y] of poly)vertex(x,y,z,0,0,dir,t)
     for(let i=1;i<n-1;i++)idx.push(k,k+i+(dir<0?1:0),k+i+(dir<0?0:1))
   }
   function rimBand(a,b,low,high,t){
     for(let i=0;i<n;i++){
       const j=(i+1)%n,k=pos.length/3,dx=a[j][0]-a[i][0],dy=a[j][1]-a[i][1]
       let nx=dy*(high-low),ny=-dx*(high-low),nz=dx*(b[i][1]-a[i][1])-dy*(b[i][0]-a[i][0])
       const s=1/Math.hypot(nx,ny,nz)
       nx*=s;ny*=s;nz*=s
       vertex(...a[i],low,nx,ny,nz,t);vertex(...a[j],low,nx,ny,nz,t)
       vertex(...b[i],high,nx,ny,nz,t);vertex(...b[j],high,nx,ny,nz,t)
       idx.push(k,k+1,k+2,k+2,k+1,k+3)
     }
   }
   const h=z1-Math.min(.019,bevel*(z1-z0))
   face(q,z0,-1,side);rimBand(q,q,z0,h,side)
   if(bevel)rimBand(q,b,h,z1,rim)
   face(b,z1,1,top)
 }
 function part(name,material){
   const g=new T.BufferGeometry
   for(const [key,values] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(values,3))
   g.setIndex(idx);g.name=name;g.computeBoundingSphere()
   const obj=new T.Mesh(g,material)
   obj.name=name;obj.userData.skipTide=true
   return obj
 }
 return {turn,cap,part}
}
const enamel=(roughness=.43,metalness=.24)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness})
const light=()=>new T.MeshBasicMaterial({vertexColors:true})
export function skimmer(){
 const body=plates(),lightbar=plates(),dial=plates()
 const {turn,cap}=body
 // Rear battery, annular chassis and inner blackboard.
 turn([[0,-.219,ink],[.18,-.219,blue],[.257,-.177,navy],[.315,-.118,ink],[.433,-.109,steel],[.464,-.062,navy],[.464,.064,blue],[.435,.11,ink],[.365,.116,steel],[.348,.091,navy],[0,.091]],56)
 turn([[.118,-.228,steel],[.143,-.228,navy],[.151,-.217]],24)
 // Grille, charging contacts and recessed maintenance band on the reverse.
 turn([[.098,-.229,ink],[.11,-.229,blue],[.119,-.216]],24)
 for(let i=-2;i<=2;i++){
   const x=i*.029,y=.074-Math.abs(i)*.012
   cap([[x-.008,-y],[x+.008,-y],[x+.008,y],[x-.008,y]],-.231,-.216,.08,steel,ink)
 }
 turn([[.341,-.114,blue],[.372,-.114,steel],[.375,-.105]])
 for(let j=0;j<4;j++){
   const a=j*TAU/4
   turn([[.144,-.228,ice],[.181,-.225,steel],[.185,-.215]],8,a+.075,1.42)
   turn([[.185,-.218,blue],[.214,-.211,navy],[.255,-.188,steel],[.269,-.158]],10,a+.036,1.493)
   turn([[.187,-.218,orange],[.215,-.212,shade],[.252,-.191]],3,a+.079,.183)
   lightbar.turn([[.278,-.159,aqua],[.285,-.152]],9,a+.06,1.45)
   turn([[.374,-.115,steel],[.38,-.12,chalk],[.423,-.12,navy],[.433,-.105]],13,a+.093,1.385)
   for(let k=0;k<4;k++)turn([[.384,-.121,ink],[.421,-.121]],2,a+.33+k*.088,.051)
 }
 // Four separate white bumper panels. Through each split the navy web shows.
 for(let i=0;i<4;i++){
   const a=i*TAU/4+.056,d=TAU/4-.112
   turn([[.373,-.097,steel],[.471,-.097,chalk],[.508,-.064,ice],[.508,.066,edge],[.481,.104,edge],[.389,.124,chalk],[.365,.101,steel],[.365,.078]],15,a,d,0,0,steel)
   const m=a+d*.5,x=.431*Math.cos(m),y=.431*Math.sin(m)
   turn([[.021,.112,steel],[.018,.123,ink],[0,.123]],10,0,TAU,x,y)
   turn([[.012,.123,ice],[.009,.126,chalk],[0,.126]],6,.15,TAU,x,y)
   for(const bend of [-.252,.213]){
     const t=m+bend
     turn([[.509,-.052,orange],[.509,.068,sun],[.482,.106,orange],[.39,.126,shade],[.371,.109]],3,t,i%2?.055:.085)
   }
   lightbar.turn([[.489,.073,aqua],[.432,.116]],2,a-.094,.076)
 }
 // A high contrast face remains legible at street distances and at night.
 turn([[.349,.089,ink],[.337,.109,steel],[.316,.109,ink],[.31,.094,navy],[.208,.094]])
 lightbar.turn([[.323,.11,aqua],[.311,.11]],56)
 lightbar.turn([[.253,.095,ice],[.246,.095]],48)
 turn([[.211,.093,ink],[.201,.119,edge],[.172,.119,shade],[.162,.132,orange],[.04,.132,shade],[0,.137]],44)
 lightbar.turn([[.18,.122,edge],[.167,.122]],44)
 lightbar.turn([[.162,.133,orange],[.124,.137,sun],[.11,.137,orange],[.049,.137,edge],[.036,.138,sun],[0,.139]],44)
 for(let i=0;i<24;i++){
   const a=i*TAU/24,w=i%6===0?.085:.033
   lightbar.turn([[.299,.097,i%6===0?edge:steel],[i%6===0?.257:.28,.097]],1,a-w/2,w)
 }
 for(let i=0;i<3;i++){
   const a=TAU*i/3
   dial.turn([[.234,.1,aqua],[.225,.1]],9,a,.973)
   dial.turn([[.235,.1,edge],[.213,.1]],2,a,.091)
 }
 for(const s of [-1,1]){
   // Canted side thrusters with a black nozzle, safety stripe, inset light.
   const plate=(shape,...p)=>cap(shape,...p,s)
   plate([[.39,.083],[.573,.174],[.672,.121],[.624,-.101],[.441,-.12]],-.098,.037,.13,ink,navy,blue)
   plate([[.483,.061],[.578,.145],[.644,.118],[.603,-.06],[.498,-.067]],-.103,-.094,.05,blue,steel,navy)
   plate([[.515,.052],[.582,.118],[.628,.106],[.596,-.038],[.524,-.046]],-.107,-.102,.05,ice,chalk,navy)
   lightbar.cap([[.526,.035],[.604,.046],[.597,.024],[.526,.014]],-.109,-.105,0,orange,sun,orange,s)
   plate([[.475,.04],[.574,.192],[.659,.175],[.715,.091],[.656,-.044],[.508,-.057]],-.082,.086,.16,blue,edge,ice)
   plate([[.496,.059],[.564,.171],[.588,.168],[.526,.061]],.081,.089,0,shade,orange)
   plate([[.551,.005],[.6,.098],[.681,.095],[.651,.01]],.083,.094,.18,steel,navy,ink)
   lightbar.cap([[.58,.032],[.594,.06],[.665,.06],[.65,.032]],.094,.097,0,blue,aqua,aqua,s)
   plate([[.518,-.035],[.658,-.035],[.643,-.125],[.519,-.127]],-.062,.043,.19,ink,blue,navy)
   plate([[.51,-.087],[.649,-.085],[.645,-.118],[.511,-.119]],-.064,.046,.1,shade,orange,sun)
   lightbar.cap([[.531,-.129],[.629,-.129],[.617,-.149],[.543,-.149]],-.033,.021,0,blue,aqua,aqua,s)
 }
 const rig=new T.Group
 rig.name='海鸥 · 巡飞靶'
 rig.add(body.part('白釉护圈与悬浮舱',enamel()),lightbar.part('海蓝灯带与靶心',light()),dial.part('转动刻度环',light()))
 return rig
}
export function casing(){
 const shell=plates()
 shell.turn([[0,-.0246,0x923b1b],[.0021,-.0249,0xffd7a2],[.0031,-.0253,0x733e1c],
    [.0041,-.0251,0xffdd92],[.0083,-.0251,0xdc9745],[.009,-.0243,0xffcf77],
    [.009,-.021,0x82411b],[.0075,-.0201,0x5d301d],[.0075,-.018,0xffc75d],
    [.0088,-.0163,0xe6a14d],[.0082,.012,0xffdf93],[.008,.014,0xd48932],
    [.0062,.0171,0xffc565],[.006,.023,0xffedc5],[.0052,.023,0x9c4c1d],
    [.0051,.017,0x4c2812],[.0058,.014,0x28150e],[0,.006]],16)
 return shell.part('抛壳 · 黄铜',enamel(.236,.71))
}
