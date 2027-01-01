import {sides,sin,cos,tau,tint} from './shape.js'

const slate=0x5a687e,down=0xb6c5ce,breast=0x97a4b8,
 plume=0x354762,ink=0x1d2539,ivory=0xf2e8dc,gold=0xffae52

export function torso(b){
 const rows=[[-119,3,1,1],[-107,7,18,13],[-79,3,35,24],[-51,0,45,39],
  [-19,-3,53,49],[5,0,57,54],[26,4,58,59],[43,9,54,52],
  [58,14,45,47],[73,17,36,36],[82,21,21,23],[87,22,1,2]]
 if(b.rich)b.map='contour'
 b.hull(b.rich?rows:rows.filter((_,i)=>b.far?[0,4,7,10,11].includes(i):i%2===0||i===11),
   b.choose(17,9,6),(u,v,[x,y,z])=>{
    const belly=Math.max(0,-y/59)
    const color=tint(z<-46?0xc7cccd:breast,down,belly*.587)
    return tint(color,slate,Math.max(0,(z+34)*.004+(y+5)*.005))
   })
 b.map=null
 if(!b.rich)return
 // Split the lower contour where the two feathered thighs meet the shanks.
 for(const s of sides){
   b.orb(23*s,-36,3,16,21,23,0x96a7bb,8,5)
 }
}
export function neck(b){
 const rings=[[-16,0,37,37],[-3,0,43,42],[7,1,43,41],[15,2,41,39],[22,1,38.6,36.7],
  [28,1,36.9,34.2],[33,0,34.6,32.8],[40,0,31.8,30.4],[48,-1,29,27.1],
  [54,-1,27.2,25.3],[61,0,25,22],[71,1,22,21],[78,0,15,16]]
 b.map='contour'
 b.horizontal(rings,24,(u,t,[x,y,z])=>{
   const a=tau*u+.961*t
   const chest=Math.max(0,.412+z*.014)
   const sheen=.5+.5*cos(a*1.99+2.28*sin(4.14*t))
   const colour=tint(0x78466f,0x248882,sheen)
   const edge=Math.max(0,Math.min(1,(t-.083)*4.41,(1-t)*3.917))
   return tint(t<.34?slate:0x3c4a60,colour,edge*(.551+chest*.423))
 })
 b.map=null
}
function eye(b,side){
 const c=side*27.2,y=4,z=9.9
 // Tangent eye cup, saffron irises, corneal rim and a small upper catchlight.
 const shape=[[.15,6.12,0x263b4a],[1.23,5.82,0xc27c4c],[1.57,5.17,0x753125],
  [1.74,4.91,gold],[2.09,3.44,0xff7e26],[2.22,3.24,0x171625],[2.63,.19,0x0e1320]]
 b.grid(17,shape.length-1,(u,t,i,j)=>{
   const [d,r]=shape[j],h=r*sin(tau*u)
   return [c+side*(d-h*.231),y+r*cos(tau*u),z+h]
 },(u,t,p,j)=>shape[j][2],side<0,true)
 b.orb((29.79)*side,5.472,10.934,.612,1.232,1.218,0xfff7eb,6,4)
}
export function head(b){
 const rows=[[-28,-2,7,12],[-25,0,17,20],[-20,1,23,26],[-14,1,26.3,29.3],[-8,2,28,31],
  [0,2,29,32],[7,1,28.3,30.8],[13,0,26.4,28],[18,-1,23.1,25.5],[22,-2,19.7,21.8],[25,-2.7,15.7,17.4],
  [27,-3.1,12.6,13.6],[28.7,-3.3,8.3,9.2],[29.5,-3.4,4.5,5.3],[29.79,-3.4,.39,.39]]
 b.horizontal(b.rich?rows:rows.filter((_,i)=>b.far?[0,3,6,10,14].includes(i):i%2===0),b.choose(22,8,6),
  (u,t,p)=>tint(p[2]>18?0x3f4e63:plume,0x64758c,Math.min(1,.21+t*.737)))
 const bill=[ [22,-3,9,7.1],[31,-3.1,8.1,5.3],[39,-4.1,6.67,4.146],[47,-5.4,4.423,3.622],[53,-7,2.38,2.438],[56,-9.1,.5,.41] ]
 b.hull(b.rich?bill:[bill[0],bill[2],bill[5]],b.choose(10,6,4),
  (u,t,p)=>p[1]<-6.9?0x261e2c:tint(0x9d8187,0x202437,t))
 if(b.far)return
 if(b.rich)b.hull([[24,1,4,1],[29,1.56,8.59,3.67],[32,1.72,8.69,3.36],[36,.887,7.416,2.728],[40,.028,3.56,.88]],12,
  (u,t)=>tint(0xc7b7ae,ivory,.51+.386*sin(tau*u)))
 for(const s of sides){
  if(!b.rich){b.orb(28.3*s,4,10,1.35,5.2,5.2,ink,5,3);continue}
  eye(b,s)
  // White cere is perched above the bill. The black seam curls into its hook.
  b.orb(7.33*s,.973,35.675,.642,.692,1.59,0x655965,6,4)
  b.bone([s*9.23,-6.03,28],[s*5.93,-6.357,44],.854,.497,ink,5)
  b.bone([s*5.93,-6.357,44],[s*1.896,-7.894,54],.511,.194,ink,5)

 }
}
export function foot(b){
 const foot=0xcc655e,knuckle=0xf48576
 if(!b.rich){
  b.bone([0,4,0],[0,3,26],3,1.71,foot,4)
  return
 }
 b.orb(0,5.109,.7,4.696,3.818,6.866,knuckle,6,4)
 for(const [x,z] of [[-15.1,22.4],[0,31.4],[14.1,21.9],[1,-17.2]]){
   const a=[0,5,0],mid=[x*.54,3.389,z*.47],end=[x,2.746,z],nail=[x*1.145,1.29,z*1.137]
   b.bone(a,mid,2.69,2.27,foot,5)
   b.bone(mid,end,2.398,1.71,knuckle,5)
   b.bone(end,nail,1.774,.338,ink,5)
 }
}
// Unit joint-to-joint axis. The same instanced geometry connects shin
// and upper leg, with different widths. Toe claws stay on the foot bone.
export function tarsus(b){
 const rows=b.rich?[[0,2.72],[.07,3.51],[.416,3.014],[.837,3.32],[.967,4.031],[1,3.7]]:[[0,3],[1,4.117]]
 b.grid(b.rich?6:4,rows.length-1,(u,t,i,j)=>{
  const [a,k]=rows[j]
  return [k*cos(u*tau),1000*a,-k*sin(u*tau)]
 },(u,t)=>tint(0xe8837a,0xb34c56,.141+.73*t),false,true)
}
