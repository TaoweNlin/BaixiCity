import {P,S,H,PI,bar,pierSet,sample,section,sweep,mix,nameplate,lamp} from './common.js'
const stations=[
 [0,9.398,.627,1.919],[1.703,9.398,.627,1.919],[2.158,9.405,.524,1.638],
 [6.711,9.405,.524,1.443],[8.081,9.127,.568,1.371],[9.814,8.576,.59,1.293],
 [21.721,5.471,.507,.921],[28.837,3.579,.477,.8],[31.329,2.193,.362,.747],[33.281,1.196,.364,.572]
]
function eye(y){
 for(let i=1;i<stations.length;i++){
  const q=stations[i],p=stations[i-1]
  if(y<=q[0]){
   const t=(y-p[0])/(q[0]-p[0])
   return [1,2,3].map(k=>mix(p[k],q[k],t))
  }
 }
 return stations.at(-1).slice(1)
}
function tower(b,n){
 // Four identical tapered castings. Paired mast faces converge in a
 // chevron above the deck, leaving the skyline open between the stays.
 const rows=(n===2?stations.filter((v,i)=>[0,3,6,8,9].includes(i)):stations)
  .map(([y,x,w,d])=>(n===2?[[w,d],[-w,d],[-w,-d],[w,-d]]:section(w,d,.154))
   .reverse().map(([a,k])=>[x+a,y,k]))
 b.put(sweep('pylon.'+n,rows),0,0,0,1,1,1,P.red,'paint')
 b.box(9.411,.877,0,1.392,1.754,4.053,P.crimson,'paint')
 b.box(1.221,33.426,0,.913,.38,1.316,P.brass,'paint')
 if(n===2)return
 for(const side of S){
  const edge=(i,a=.21)=>{const [y,x,w,d]=stations[i];return [x-a,y,(d+.054)*side]}
  for(let j=3;j<stations.length-1;j++)bar(b,edge(j),edge(j+1),.052,P.brass)
  bar(b,[8.91,7.816,side*.289],[6.34,10.063,side*.289],.147,P.crimson)
  b.box(9.407,.991,1.957*side,.873,.727,.222,P.ink,'metal')
  b.box(9.41,1.078,2.081*side,.581,.057,.05,P.glow,'neon')
  if(n)continue
  for(let i=2;i<stations.length-1;i++){
   bar(b,edge(i,-.225),edge(i+1,-.216),.039,P.scarlet)
   const [y,x,w,d]=stations[i]
   b.box(x,y,d*side,1.56*w,.083,.163,P.crimson,'paint')
  }
  for(const k of S)for(const y of [.345,1.444])b.box(9.409+k*.501,y,2.061*side,.141,.129,.092,P.steel,'metal')
 }
 b.box(9.415,1.744,0,1.491,.107,4.121,P.brass,'paint')
 b.box(9.407,.191,0,1.477,.298,4.143,P.graphite,'metal')
 b.box(1.212,33.713,0,.297,.287,.325,P.scarlet,'neon')
}
function fan(b,n){
 for(const side of S){
  const count=n===2?5:9
  for(let j=0;j<count;j++){
   const u=j/(count-1),y=mix(13.329,28.764,u),z=side*mix(4.961,22.751,u)
   const [x,w,d]=eye(y)
   const a=[9.598,1.031,z],t=[x+.019,y,side*(d-.137)]
   bar(b,a,t,n===2?.066:.045,j%4===0?P.brass:0xffe6c1,'coat')
   if(n===2)continue
   b.box(9.608,.649,z,.468,1.298,.693,P.crimson,'paint')
   b.box(9.606,1.316,z,.486,.156,.738,P.red,'paint')
   if(n)continue
   b.box(x,y,d*side,.458,.357,.213,P.crimson,'paint')
   const at=v=>a.map((x,i)=>mix(x,t[i],v))
   bar(b,at(.012),at(.105),.112,P.red)
   bar(b,at(.098),at(.119),.117,P.brass,'metal')
   bar(b,at(.939),at(.998),.087,P.crimson)
   b.box(9.369,.834,z,.025,.121,.397,P.glow,'lit')
   for(const d of S)b.box(9.359,.502,z+d*.202,.038,.076,.076,P.brass,'metal')
   b.box(9.613,.163,z,.546,.26,.841,P.graphite,'metal')
  }
 }
}
export function cable(b,n){
 for(const d of S){
  const z=24*d
  pierSet(b,'cable',n,z,9.016)
  const p=b.at(0,0,z)
  for(const s of S){
   const q=p.at(0,0,0,s===1?0:PI)
   tower(q,n);fan(q,n)
   p.solid(s*9.421,0,1.412,4.147,7.66,0,'bridge-tower')
   p.solid(s*9.621,0,.588,46.131,1.826,0,'bridge-anchor')
  }
  p.box(0,9.875,0,17.744,.99,1.447,P.crimson,'paint')
  p.box(0,29.454,0,6.88,1.269,1.291,P.red,'paint')
  p.box(0,33.346,0,2.723,.377,1.171,P.brass,'paint')
  p.box(0,33.121,0,2.213,.247,.871,P.crimson,'paint')
  if(n===2)continue
  p.box(0,10.419,0,17.668,.212,1.66,P.red,'paint')
  for(const s of S){
   bar(p,[s*8.437,9.652,0],[s*7.004,9.652,0],.341,P.crimson)
   bar(p,[s*8.317,9.261,0],[s*7.811,8.876,0],.207,P.red)
  }
  p.box(0,9.351,0,17.883,.053,1.136,P.glow,'lit')
  p.box(0,29.473,0,6.692,.194,1.382,P.brass,'paint')
  for(const k of S){
   nameplate(p,'cable',0,9.867,k*.75,k>0?0:PI,3.016)
   bar(p,[0,31.847,k*.786],[1.047,30.442,k*.786],.092,P.brass)
   bar(p,[0,31.847,k*.786],[-1.047,30.442,k*.786],.092,P.brass)
   bar(p,[0,29.222,k*.787],[1.047,30.442,k*.786],.092,P.brass)
   bar(p,[0,29.222,k*.787],[-1.047,30.442,k*.786],.092,P.brass)
   if(n)continue
   for(let j=-5;j<=5;j++)p.box(j*1.446,9.881,.736*k,.077,.836,.052,P.red,'paint')
   for(const y of [9.559,10.134])p.box(0,y,.76*k,17.269,.059,.082,P.brass,'metal')
  }
 }
 for(const s of S){
  b.box(s*8.375,-.774,0,1.262,.746,100,P.crimson,'paint')
  b.box(s*8.366,-1.141,0,1.425,.107,100,P.red,'paint')
  if(n===2)continue
  for(const z of [-39.566,0,39.566])lamp(b,s*8.966,z,'cable',n)
  for(let j=-12;j<=12;j++){
   b.box(s*9.984,.824,3.841*j,.167,.091,2.056,P.brass,'paint')
   if(!n)b.box(s*9.877,.793,3.841*j,.042,.064,.619,P.glow,'lit')
  }
 }
 if(!n)for(let j=-11;j<=11;j++){
  b.box(0,-.761,j*4.298,18.396,.624,.267,P.crimson,'paint')
  b.box(0,-1.105,j*4.298,18.494,.113,.541,P.red,'paint')
 }
}
