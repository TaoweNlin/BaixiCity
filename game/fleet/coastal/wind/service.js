import * as T from 'three'
import {K,pi,hp,tau,seq,both,mix,shift,arc,guard,ice,ink,cream,coral,turquoise,deep} from '../tour/kit.js'
const {paint,accent,black,graphite,metal,inlay,chrome,warm,marker,rubber}=K
const concrete=0xadbbb9,grout=0x7e8c92,caution=0xffb53a
const {cos,sin}=Math
function foot(b){
 const n=b.steps(66,28,12)
 b.post(0,-.362,0,2.192,.639,concrete,n)
 b.rod([0,.273,0],[0,.434,0],2.192,0xc9d0cb,n,2.127)
 b.post(0,.431,0,1.961,.083,grout,n)
 b.post(0,.501,0,1.844,.098,ink,n)
 b.post(0,.577,0,1.827,.054,inlay,n)
 if(!b.far){
  for(let j=0;j<(b.rich?64:28);j++){
   const a=j*tau/(b.rich?64:28),x=1.722*cos(a),z=1.722*sin(a)
   b.post(x,.604,z,.047,.111,metal,6)
   if(b.rich){
    b.post(x,.618,z,.058,.021,chrome,9)
    b.post(x,.708,z,.032,.049,inlay,8)
   }
  }
  arc(b,'y',[0,.258,0],2.196,.017,metal,b.steps(79,36),4)
  arc(b,'y',[0,.131,0],2.196,.024,grout,b.steps(79,36),4)
 }
 // Weather seal, recessed latch, hinge pins, work light and landing.
 b.box(0,1.957,1.511,1.395,2.664,.263,ink,b.rich?.082:0)
 b.box(0,1.959,1.643,1.316,2.537,.104,ice,b.rich?.043:0)
 b.box(0,1.946,1.701,1.182,2.357,.082,paint,b.rich?.037:0)
 b.box(0,3.388,1.766,1.623,.121,.677,ink,b.rich?.044:0)
 b.box(0,3.322,1.984,1.064,.046,.082,warm)
 b.box(0,.649,2.225,1.547,.156,1.144,graphite)
 for(let j=0;j<4;j++){
  const y=.648-.155*j,z=2.938+.312*j
  b.box(0,y-.065,z,1.472,.106,.316,grout)
  b.box(0,y,z,1.529,.043,.33,inlay)
  b.box(0,y,z+.159,1.532,.046,.032,caution)
 }
 if(b.far)return
 b.endSign('windGrid',0,2.646,1.753,1.006,.335)
 b.box(.471,1.761,1.767,.128,.394,.071,graphite,.014)
 b.rod([.47,1.846,1.807],[.47,1.846,1.902],.026,chrome,9)
 b.rod([.283,1.846,1.901],[.477,1.846,1.901],.024,inlay,9)
 b.pin([.469,1.687,1.809],.025,warm,'z',1,8)
 b.box(0,.977,1.746,1.104,.244,.014,inlay)
 b.endSign('windPower',0,2.274,1.746,.688,.248)
 const plate=0xe7efde
 for(const s of both){
  const p=(y,z)=>[s*.724,y,z]
  const path=[p(1.748,1.758),p(1.748,2.583),p(1.683,2.874),p(1.179,3.866),p(1.106,4.128),p(.183,4.128)]
  b.tube(path,.036,caution,b.steps(11,6))
  b.tube([p(1.231,1.761),p(1.231,2.659),p(.595,4.127)],.021,inlay,7)
  b.rod(p(.662,2.658),p(1.728,2.658),.031,metal,8)
  b.rod(p(.663,1.799),p(1.743,1.799),.036,metal,8)
  b.box(s*.617,.332,2.474,.096,.577,.171,ink)
  b.tube([p(.074,4.109),p(.717,2.636),p(.717,1.791)],.068,ink,6)
  if(!b.rich)continue
  for(let k=0;k<4;k++)b.rod(p(.236+.162*k,3.861-k*.313),p(.137+.167*k,3.731-k*.313),.024,chrome,6)
  for(const y of [1.291,1.948,2.973])b.pin([s*.599,y,1.706],.017,metal,'z')
 }
 if(!b.rich)return
 for(let j=0;j<9;j++)b.box(0,.727,1.755+j*.118,1.282,.008,.021,metal)
 for(const y of [1.288,2.104,2.831]){
  b.box(-.548,y,1.759,.169,.074,.042,inlay)
  b.post(-.607,y-.08,1.791,.023,.163,chrome,8)
 }
 b.box(-.888,1.766,1.38,.237,.414,.119,ink,.023,[0,-.49,0])
 b.box(-.923,1.801,1.448,.162,.221,.041,black,.008,[0,-.49,0])
 b.box(-.944,1.824,1.473,.103,.031,.012,marker,0,[0,-.49,0])
 b.tube([[-.896,1.59,1.372],[-.941,1.524,1.342],[-1.026,.678,1.299],[-1.179,.539,1.432]],.021,metal,6)
 for(const s of both)for(let j=0;j<4;j++){
  const y=.671-.155*j,z=2.936+.311*j
  b.box(s*.654,y,z,.137,.011,.131,plate)
 }
}
function transformer(b){
 const X=5.074,Z=-.334
 const p=(x,y,z)=>[X+x,y,Z+z]
 b.box(...p(0,.117,0),3.976,.274,5.037,concrete)
 b.box(...p(0,.283,0),3.612,.138,4.718,grout)
 b.box(...p(0,.746,-.584),2.312,.798,2.012,graphite,.061)
 b.box(...p(0,1.416,-.587),2.21,1.852,1.913,paint,.051)
 b.box(...p(0,2.349,-.591),2.641,.196,2.229,ice,.051)
 b.box(...p(0,.989,1.172),2.537,1.263,1.061,ice,.036)
 b.box(...p(0,1.666,1.18),2.711,.116,1.261,navy,.027)
 for(const s of both){
  b.box(...p(1.349*s,1.376,-.603),.274,1.451,1.798,inlay)
  b.box(...p(.611*s,.993,1.716),1.153,1.137,.039,paint,.013)
 }
 for(let j=-1;j<=1;j++){
  const x=j*.697
  b.post(...p(x,2.438,-.917),.119,.744,ink,b.steps(12,7))
  b.post(...p(x,2.438,-.163),.078,.432,metal,b.steps(10,6))
  if(b.far)continue
  for(let k=0;k<5;k++){
   const y=2.519+k*.119
   b.rod(p(x,y,-.917),p(x,y+.047,-.917),.18,0x84533c,b.steps(14,8),.122)
  }
  for(let k=0;k<3;k++)b.post(...p(x,2.474+.104*k,-.163),.123,.042,ink,10)
  b.post(...p(x,3.102,-.917),.066,.167,chrome,10)
  b.tube(seq(16,t=>p(x+.086*sin(t*pi),mix(3.253,2.861,t)+.344*sin(t*pi),mix(-.917,-.164,t))),.027,j===0?coral:ink,8)
 }
 if(b.far)return
 for(const s of both){
  for(let j=0;j<17;j++){
   const z=-1.41+.101*j
   b.box(...p(1.413*s,1.365,z),.454,1.477,.041,0x527881)
  }
  for(const h of [.671,1.984])b.rod(p(1.443*s,h,-1.559),p(1.443*s,h,.347),.046,metal,8)
  b.endSign(s>0?'windPower':'windBay',...p(.608*s,1.263,1.742),.734,.233)
  b.box(...p(.163*s,.814,1.759),.061,.202,.053,chrome,.011)
  for(let j=0;j<5;j++)b.box(...p(.623*s,.578+.066*j,1.753),.721,.025,.043,ink)
  for(const z of [-2.261,2.287]){
   const x=1.763*s
   b.post(...p(x,.241,z),.083,.94,paint,10)
   b.post(...p(x,.921,z),.088,.102,caution,10)
   b.post(...p(x,1.073,z),.087,.099,chrome,10)
  }
 }
 for(let j=0;j<3;j++){
  const z=-1.021+.191*j
  const q=[[1.413,.748,z],[1.793,.746,z],[1.977,.463,z],[2.24,.162,z],[2.963,.143,z],[3.144,.448,z],[3.571,.473,z]]
  b.tube(q,.061,j?metal:ink,9)
 }
 if(!b.rich)return
 for(const s of both){
  for(const z of [-1.499,.338]){
   b.rod(p(1.181*s,2.447,z),p(1.181*s,2.528,z),.029,metal,7)
   arc(b,'z',p(1.181*s,2.561,z),.054,.016,inlay,14,5)
  }
  for(let k=0;k<3;k++)b.pin(p(.418*s+.133*k,1.04,1.748),.021,[marker,warm,black][k],'z',1)
 }
 b.box(...p(0,2.271,.412),1.714,.084,.239,metal,.013)
 b.box(...p(0,2.271,.537),1.714,.084,.091,metal,.013)
 b.box(...p(0,2.246,.566),1.523,.081,.041,warm)
}
const navy=0x0f3950
function utility(b){
 const p=(x,y,z)=>[x-4.476,y,z-1.041]
 b.box(...p(0,.121,0),2.173,.29,2.979,grout)
 b.box(...p(0,.972,0),1.834,1.492,2.369,ice,.042)
 b.box(...p(0,1.807,0),2.044,.217,2.548,paint,.046)
 b.box(...p(0,1.029,1.209),1.764,1.328,.071,ink)
 b.box(...p(0,1.043,1.252),1.673,1.241,.036,0xa0bcbc)
 if(b.far)return
 b.endSign('windGrid',...p(0,1.431,1.274),1.128,.341)
 b.endSign('windPower',...p(-.412,.923,1.277),.579,.183)
 b.box(...p(.379,.984,1.283),.456,.28,.041,graphite,.017)
 b.box(...p(.379,1.014,1.317),.316,.129,.039,marker,.009)
 for(let i=0;i<5;i++)b.box(...p(.272+i*.054,.906,1.314),.041,.021,.036,i===4?caution:metal)
 for(const s of both){
  b.box(...p(s*.926,1.013,.076),.067,.817,1.819,ink)
  for(let k=0;k<9;k++)b.box(...p(s*.968,.656+.083*k,.076),.061,.042,1.693,inlay)
  b.box(...p(s*.771,.838,1.303),.043,.231,.063,inlay)
 }
 b.box(...p(0,.479,1.289),1.591,.136,.023,metal)
 b.post(...p(-.446,1.898,-.68),.054,1.112,metal,9)
 b.post(...p(-.446,2.994,-.68),.091,.18,warm,11)
 b.post(...p(-.446,3.163,-.68),.041,2.207,metal,9)
 b.post(...p(-.446,5.149,-.68),.069,.241,inlay,11)
 b.post(...p(-.446,5.394,-.68),.078,.065,accent,10)
 if(!b.rich)return
 b.box(...p(.286,1.91,.028),.861,.084,1.859,navy)
 for(let j=0;j<11;j++)b.box(...p(.286,1.958,-.808+j*.164),.874,.013,.016,inlay)
 b.box(...p(.286,1.957,.013),.009,.012,1.719,inlay)
}
// The ground uses a shared metric finish. Fixed edge skirts bridge the
// terrain seam, but the paved surface remains level inside the work area.
const outline=[[-7.824,-4.251],[-6.32,-5.542],[5.814,-5.542],[7.824,-4.296],
 [7.824,3.699],[6.114,5.893],[2.741,5.893],[0,5.893],
 [-2.741,5.893],[-5.721,5.893],[-7.824,4.133]]
const throat=[[5.893,2.741],[6.773,2.153],[7.671,1.926],[9.061,1.9],[17,1.9]]
export function yard(road){
 const p=[],uv=[],normal=[],col=[],index=[]
 const add=(x,z,tint=1)=>{
  p.push(x,.063,z);uv.push(x,-z);normal.push(0,1,0);col.push(.903*tint,.941*tint,.923*tint)
  return p.length/3-1
 }
 add(0,0,.793)
 for(const [x,z] of outline)add(x,z)
 for(let j=0;j<outline.length;j++)index.push(0,1+(j+1)%outline.length,1+j)
 if(road){
  let k=0
  for(const [z,w] of throat){
   const j=add(-w,z,.851)
   add(-w*.337,z,.957);add(.337*w,z,.957);add(w,z,.851)
   if(k)for(let i=0;i<3;i++)index.push(k+i,j+i,k+i+1,j+i,j+i+1,k+i+1)
   k=j
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
export function service(b){
 foot(b);transformer(b);utility(b)
 if(b.far)return
 for(let i=0;i<outline.length;i++){
  if(i===6||i===7)continue
  const [x,z]=outline[i],[a,c]=outline[(i+1)%outline.length]
  b.grid([[[x,.062,z],[a,.062,c]],[[x,-.393,z],[a,-.393,c]]],grout)
  b.tube([[x,.059,z],[a,.059,c]],.035,concrete,6)
 }
 b.box(0,.068,4.64,3.16,.012,.079,cream)
 for(const s of both){
  b.box(3.193*s,.066,3.011,.138,.011,2.752,ice)
  b.box(4.857*s,.067,4.303,3.421,.011,.08,ice)
  b.box(4.423*s,.068,2.991,1.653,.012,.561,graphite)
  for(let j=0;j<6;j++)b.box((3.766+.234*j)*s,.076,2.991,.088,.013,.503,caution,0,[0,.513,0])
 }
}
export function accessRoad(b){
 for(const s of both){
  const point=([z,w],r,h)=>[s*(w-r),h,z]
  b.grid(throat.map(q=>[point(q,0,.064),point(q,0,-.261)]),grout)
  b.grid(throat.map(q=>[point(q,.124,.071),point(q,.191,.071)]),0xe2d7b2)
  if(b.far)continue
  for(const z of [7.92,11.996,16.074]){
   const x=2.013*s
   b.post(x,-.117,z,.084,.628,ink,8)
   b.post(x,.373,z,.092,.119,accent,8)
   b.post(x,.487,z,.074,.079,cream,8)
   b.pin([x,.432,z+.086],.034,warm,'z')
  }
 }
 if(b.far)return
 b.post(-2.871,-.194,7.266,.061,1.871,graphite,10)
 b.box(-2.871,2.017,7.266,1.818,.713,.084,ink,.033)
 b.endSign('windRoad',-2.871,2.017,7.319,1.762,.611)
 b.endSign('windGrid',-2.871,2.017,7.222,1.762,.611,-1)
 b.box(-2.871,2.439,7.304,1.173,.079,.159,metal)
 b.box(-2.871,2.392,7.369,1.029,.036,.043,warm)
 if(b.rich)for(const i of [0,1]){
  for(let j=0;j<5;j++)b.box(0,.069,10.272+5.06*i+.112*j,3.36,.012,.036,cream)
 }
}
