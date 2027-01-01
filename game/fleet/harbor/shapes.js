import {C,S,PI,H,T,rod,span,cache,meshGrid,mix,cargoTones} from './common.js'
const shape=(b,x,y,z,w,h,d,c,mode,ry=0,rz=0,rx=0)=>b.box(x,y,z,w,h,d,c,mode===2?'solid':'paint',ry,rz,rx)

export function gantryBase(b,n,r){
 const red=C.red,white=C.white,j=(...a)=>shape(b,...a,n)
 for(const s of S){
  const X=s*11.19
  for(const k of S){
   const Z=-8+11*k
   span(b,[X,.89,Z],[s*6.02,28.1,-8+6.46*k],1.089,red,n===2?'solid':'paint')
   b.solid(X,Z,3.414,6.272,5.5,0,'gantry')
  }
  j(X,.746,-8,1.87,1.49,27.91,C.navy)
  span(b,[6*s,27.35,-8],[3.02*s,50.89,-7.95],.842,red,n===2?'solid':'paint')
  j(4.786*s,29.246,0,1.261,2.384,63.61,white)
  for(const tip of [-29.124,29.416])span(b,[s*3.02,50.782,-7.95],[s*4.81,30.314,tip],.151,C.navy,n===2?'solid':'coat')
 }
 j(0,51.11,-7.96,8.276,1.651,2.105,red)
 j(0,32.964,-23.097,13.525,5.433,10.173,C.teal)
 j(0,28.108,13.473,11.726,2.039,4.943,C.navy)
 if(n)j(0,13.623,13.473,12.14,2.586,2.44,C.red)
 b.solid(0,13.473,12.14,2.53,3.6,12.3,'gantry-load')
 for(const s of S)span(b,[s*4.869,14.88,13.473],[s*4.869,28.084,13.473],.053,C.navy,'solid')
}
export function craneBase(b,n){
 const m=n===2?'solid':'paint'
 b.box(0,.963,-9.927,11.547,1.926,10.11,C.navy,m)
 rod(b,0,4.668,-9.927,2.911,5.821,C.steel,n===2?6:16,m)
 b.box(0,8.13,-10.121,10.384,1.572,13.069,C.gold,m)
 b.box(0,10.673,-13.411,8.38,4.402,7.837,C.orange,m)
 b.box(3.392,11.486,-5.917,3.978,3.499,4.391,C.teal,m)
 for(const s of S){
  span(b,[s*3.155,8.763,-8.504],[s*.816,22.847,-11.067],.448,C.white,m)
  span(b,[s*.801,22.744,-11.11],[s*.517,32.25,15.705],.096,C.dark,m)
  span(b,[s*1.697,9.125,-6.083],[s*.663,32.265,15.728],.361,C.red,m)
  span(b,[s*.468,32.369,15.705],[s*.468,10.785,15.705],.054,C.dark,m)
 }
 b.box(0,32.55,15.87,2.38,1.967,2.021,C.gold,m)
 b.box(0,11.084,15.72,1.702,1.641,1.47,C.gold,m)
}
export function warehouseBase(b,n){
 const m=n===2?'solid':'ribs'
 b.box(0,4.229,-2.121,27.818,8.458,18.527,C.light,m)
 b.box(0,.476,-2.121,28.061,.952,18.717,C.concrete,n===2?'solid':'concrete')
 for(const s of S){
  shape(b,7.1*s,9.786,-2.121,14.834,.293,19.224,C.sea,n,0,-s*.187)
  const g=cache('gable',()=>meshGrid([[[-.5,0,0],[.5,0,0]],[[0,1,0],[.0001,1,0]]]))
  b.put(g,0,8.442,-2.121+s*9.264,27.816,2.677,1,C.light,m,0,s<0?PI:0)
 }
 for(let j=0;j<3;j++)shape(b,-5.23+5.932*j,3.175,7.169,4.534,4.794,.249,C.navy,n)
 shape(b,0,6.483,8.639,27.59,.332,3.185,C.teal,n)
 shape(b,-10.637,2.412,8.344,4.699,4.821,2.471,C.sea,n)
 shape(b,0,11.21,-2.046,.881,.445,19.026,C.light,n)
}
export function pipeBase(b,n){
 const m=n===2?'solid':'paint'
 for(const s of S){
  for(const f of S)b.box(13.862*s,3.486,2.813*f,.657,6.972,.663,C.teal,m)
  b.box(0,6.914,s*2.813,30.324,.916,.568,C.teal,m)
  b.box(13.862*s,6.894,0,.764,.983,6.617,C.teal,m)
 }
 for(const s of S)rod(b,0,8.274,s*1.146,.766,28.636,s>0?C.white:C.orange,n===2?6:14,m,0,H)
 b.box(0,8.37,2.954,7.052,1.684,.249,C.navy,m)
}
const stackPlan=[
 [-7.419,-8.596,12.083,3,H],[5.713,-8.596,12.083,2,-H],
 [-7.419,-5.641,12.083,2,H],[5.713,-5.641,12.083,1,-H],
 [-11.023,.982,6.044,2,0],[-8.198,.982,6.044,1,0],
 [9.48,.128,6.044,3,0],[12.352,.128,6.044,2,0]
]
export function stacks(b,n,r,draw){
 for(const [x,z,d,count,yaw] of stackPlan){
  const p=b.at(x,0,z,yaw)
  for(let j=0;j<count;j++){
   const a=p.at(0,2.603*j,0),color=r.pick(cargoTones)
   if(n===2)a.box(0,1.291,0,2.436,2.581,d,color,'solid')
   else draw(a,d,color,n,j%2?1:13)
  }
  b.solid(x,z,2.519,d+.232,count*2.603,0,'freight',yaw)
 }
}
export function tankBase(b,n){
 const m=n===2?'solid':'paint',segs=n===2?8:n?16:36
 for(const [x,z,r,h] of [[-8.692,-1.061,8.354,14.3],[10.257,-5.213,5.966,10.77]]){
  rod(b,x,h*.5,z,r,h,C.white,segs,m)
  rod(b,x,h+.671,z,r+.074,1.349,C.steel,segs,m,0,0,.326)
  if(n===2)rod(b,x,h*.71,z,r+.027,.968,C.teal,8,m)
  b.solid(x,z,r*1.905,r*1.905,h+.712,0,'tank')
 }
 for(const d of S)rod(b,10.114,2.574,7.518+d*2.068,1.639,11.064,d>0?C.red:C.steel,n===2?6:n?10:18,m,0,H)
}
function shipHull(lod,part){
 return cache('hull/'+lod+'/'+part,()=>{
  const rows=lod===2?[[-53,6,6],[-47,10,6],[-31,11,6],[32,11,6.2],[45,8,7],[51,5.1,7.9],[55.47,0,8.3]]:
   [[-53.91,4.7,6.12],[-53.36,7.8,6.116],[-51.5,9.6,6.034],[-48.1,10.71,5.994],[-41.2,11.176,5.992],[-36.5,11.359,6],
    [29.142,11.34,6.019],[36.08,11.314,6.24],[41.72,10.676,6.803],[46.119,9.16,7.25],[49.61,7.31,7.68],
    [52.08,5.114,7.988],[54.724,1.629,8.313],[55.55,0,8.416]]
  const grid=rows.map(([z,w,h])=>{
   const a=Math.max(0,(z-39)/16)
   if(lod===2)return [[-w*.817,-1.3,z-a*3],[-w,h,z],[w,h,z],[w*.817,-1.3,z-a*3]]
   const bottom=-2.133
   const p=[[-w*.716,bottom,z-2.991*a],[-w*.842,.542,z-2.12*a],[-w*.926,1.218,z-1.206*a],[-w*.989,h*.675,z-.343*a],[-w,h,z]]
   const q=p.map(([x,y,z])=>[-x,y,z])
   if(part==='paint')return [p[1],p[2],p[3],p[4],q[4],q[3],q[2],q[1]]
   if(part==='deck')return [p[4],q[4]]
   return [q[1],q[0],p[0],p[1]]
  })
  return meshGrid(grid,true)
 })
}
export function shipBase(b,n,r){
 const m=n===2?'solid':'paint'
 b.put(shipHull(n,'paint'),0,0,0,1,1,1,C.navy,m)
 if(n!==2){
  b.put(shipHull(n,'boot'),0,0,0,1,1,1,C.red,m)
  b.put(shipHull(n,'deck'),0,.029,0,1,1,1,C.iron,m)
 }
 b.box(0,3.369,-53.888,9.331,5.444,.137,C.navy,m)
 b.box(0,11.572,-36.694,16.763,11.351,10.161,C.white,m)
 b.box(0,17.644,-36.199,21.599,1.468,10.881,C.glass,m)
 b.box(0,18.66,-36.183,21.781,.625,10.967,C.white,m)
 b.box(-5.43,14.115,-45.427,4.64,16.296,4.698,C.red,m)
 b.box(-5.43,22.98,-45.437,4.663,1.579,4.672,C.navy,m)
 b.box(0,21.77,-36.224,.401,6.315,.418,C.iron,m)
 b.box(0,12.865,44.257,.448,11.46,.456,C.white,m)
 if(n===2)for(let j=0;j<5;j++){
  const h=[8,6,8,6,5][j]
  b.box(0,6.12+h*.5,-24+j*13.022,19.53,h,11.92,r.pick(cargoTones),m)
 }
}
function blade(n,tip){
 return cache('turbine/'+n+'/'+tip,()=>{
  const profile=n===2?[[.67,.541,0],[7.74,1.674,-.28],[32.351,.104,-1.713]]:
   [[.526,.619,0],[2.14,.753,.039],[4.23,1.366,.241],[7.542,1.631,.354],[11.13,1.539,.21],[18.88,1.118,-.32],[24.678,.765,-.979],[28.31,.521,-1.197],[31.983,.211,-1.631],[32.625,.031,-1.79]]
  const slice=n===2?profile:tip?profile.slice(-3):profile.slice(0,-2)
  return meshGrid(slice.map(([y,w,x])=>[[x-w*.91,y,0],[x,y,.29*w],[x+w,y,0],[x,y,-.23*w],[x-w*.91,y,0]]))
 })
}
export function turbineBase(b,n,phase){
 const m=n===2?'solid':'paint'
 rod(b,0,26.351,0,1.882,52.702,C.white,n===2?7:n?12:26,m,0,0,.486)
 b.box(0,52.73,-.126,3.056,3.413,8.083,C.white,m)
 rod(b,0,52.72,4.285,1.82,2.964,C.light,n===2?6:14,m,H,0,.341)
 for(let j=0;j<3;j++){
  const a=j*T/3+phase
  b.put(blade(n,false),0,52.721,4.245,1,1,1,C.white,m,0,0,a)
  if(n!==2)b.put(blade(n,true),0,52.721,4.245,1,1,1,C.red,m,0,0,a)
 }
}
