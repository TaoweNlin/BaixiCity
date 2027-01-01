import {K,pi,tau,hp,seq,both,mix,shift,arc,cream,ice,ink,coral,turquoise} from '../tour/kit.js'
const {paint,accent,metal,inlay,chrome,black}=K
const {cos,sin}=Math
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>(t=clamp(t),t*t*(3-2*t))

// Station table in metres. Each row is radius, chord, thickness/chord,
// preset twist (degrees), tangential sweep and axial precurve. The fairing
// starts as a circular pitch bearing and blends into a cambered foil.
const bladeStations=[
 [1.026,.874,1,24,0,0],[1.237,.874,1,24,0,0],[1.542,.894,.96,24,0,0],
 [1.916,1.036,.673,23.61,-.054,.032],[2.416,1.296,.472,22.42,-.163,.063],
 [3.094,1.561,.354,20.66,-.278,.078],[3.877,1.741,.305,18.42,-.332,.093],
 [4.564,1.782,.272,16.51,-.353,.096],[5.721,1.717,.249,13.16,-.321,.116],
 [7.816,1.558,.221,10.88,-.286,.14],[10.014,1.344,.197,8.31,-.214,.179],
 [12.238,1.123,.178,6.27,-.149,.227],[14.351,.935,.162,4.61,-.116,.276],
 [15.944,.803,.157,3.38,-.11,.33],[16.398,.764,.153,3.11,-.114,.37],
 [17.467,.681,.147,2.61,-.156,.419],[18.104,.614,.14,2.166,-.212,.467],
 [19.251,.512,.133,1.696,-.342,.578],[19.726,.439,.123,1.551,-.434,.654],
 [19.879,.363,.121,1.49,-.478,.691],[19.968,.206,.113,1.44,-.527,.718],
 [19.989,.059,.11,1.395,-.541,.73]
]
function at(i,t){
 const [r,chord,k,pitch,sweep,bend]=bladeStations[i]
 const phase=t*tau,u=.5-.5*cos(phase),x=(.5-u)*chord
 const camber=.028*chord*(1-(2*u-1)**2)
 const shape=.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u*u*u-.1036*u**4
 const foil=camber+5*chord*k*shape*(t<.5?1:-1)
 const z=mix(sin(phase)*chord*.5,foil,ease((r-1.264)/1.433))
 const a=pitch*pi/180
 return [sweep+x*cos(a)+z*sin(a),r,bend+z*cos(a)-x*sin(a)]
}
export function blade(b){
 const n=b.steps(36,16,8)
 const stations=b.rich?bladeStations.map((_,i)=>i):b.mid?[0,2,4,6,7,9,11,13,14,15,16,17,19,21]:[0,2,6,9,12,14,15,16,17,21]
 const ring=i=>seq(n,t=>at(i,t))
 const rows=stations.map(ring)
 const sweep=(start,end,tone)=>{
  const first=stations.indexOf(start),last=stations.indexOf(end)
  const chart=[]
  for(let j=first;j<last;j++){
   const a=rows[j],p=rows[Math.max(0,j-1)],z=rows[j+1],r=rows[Math.min(rows.length-1,j+2)]
   chart.push(a)
   if(!b.rich)continue
   // Cubic Hermite midpoint, using radius as the spline parameter. The
   // taper and twist are continuous through the wide blade root.
   const f=a[0][1],g=z[0][1],h=(g-f)/8
   const l=h/(g-p[0][1]),m=h/(r[0][1]-f)
   chart.push(a.map((v,i)=>v.map((x,k)=>(x+z[i][k])*.5+(z[i][k]-p[i][k])*l-(r[i][k]-x)*m)))
  }
  chart.push(rows[last])
  b.grid(chart,tone,true)
 }
 sweep(0,14,ice);sweep(14,15,coral);sweep(15,16,ice);sweep(16,21,coral)
 b.face(rows.at(-1).slice(0,-1),coral)
 if(b.far)return
 const bearing=(y,r,h,tone)=>b.post(0,y,0,r,h,tone,b.steps(32,14))
 bearing(.939,.482,.204,inlay)
 bearing(1.124,.498,.071,ink)
 bearing(1.198,.464,.102,paint)
 bearing(1.311,.454,.049,chrome)
 if(!b.rich)return
 for(let i=0;i<22;i++){
  const a=tau*i/22
  b.post(.451*cos(a),1.198,.451*sin(a),.022,.045,metal,6)
 }
 for(const band of [4,10,14,17]){
  const p=seq(34,t=>at(band,t))
  b.tube(p,.005,band===4?turquoise:0xc2cacc,4)
 }
 // Fine leading edge protection and a pair of lightning receptors.
 b.tube(seq(16,(_,j)=>at(j+4,0)),.009,0xe3ddd5,5)
 for(const j of [15,18]){
  const q=at(j,.167)
  b.pin(shift(q,0,0,.013),.024,metal,'z',1,9)
 }
}
// The far silhouette alone cuts through the pitched root at a glancing
// sun angle. Inscribe a reduced-thickness caster on the same camber line.
export function bladeCaster(b){
 const bands=[0,2,3,4,5,6,7,8,9,10,11,13,15,17,18,19,21]
 b.grid(bands.map(i=>{
  const top=at(i,.25),bottom=at(i,.75)
  return seq(8,t=>{
   const a=at(i,t),z=at(i,1-t)
   const side=.46-.196*ease(i/17)
   return a.map((x,k)=>mix(mix(top[k],bottom[k],.5),mix((x+z[k])*.5,x,side),.943))
  })
 }),ice,true)
}
export function spinner(b){
 const n=b.steps(42,19,10)
 const chart=([z,r])=>seq(n,t=>[r*cos(t*tau),r*sin(t*tau),z])
 const rows=[[-1.476,.606],[-1.114,.783],[-.754,1.041],[-.692,1.087],[-.568,1.128],
  [-.241,1.161],[.11,1.176],[.344,1.149],[.559,1.101],[.801,.979],[1.02,.783],
  [1.184,.546],[1.273,.326],[1.308,.176],[1.316,.013]]
 const stations=b.far?[0,1,3,6,8,10,12,14]:rows.map((_,j)=>j)
 for(const [lo,hi,tone] of [[0,1,inlay],[1,3,ink],[3,7,ice],[7,8,paint],[8,11,ice],[11,14,accent]]){
  const ids=[lo,...stations.filter(i=>i>lo&&i<hi),hi]
  b.grid(ids.map(i=>chart(rows[i])),tone)
 }
 b.face(chart(rows[14]).slice(0,-1),accent)
 if(b.far)return
 arc(b,'z',[0,0,-.593],1.127,.024,ink,b.steps(43,21),5)
 for(let j=0;j<3;j++){
  const a=tau*j/3
  const p=(x,y,z)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z]
  b.rod(p(0,.839,0),p(0,1.083,0),.567,ice,b.steps(26,12),.534)
  b.rod(p(0,1.081,0),p(0,1.127,0),.527,K.graphite,b.steps(26,12))
  if(b.rich){
   b.tube(rows.slice(4,13).map(([z,r])=>p(r*cos(pi/6),r*sin(pi/6),z)),.009,metal,5)
   for(let k=0;k<10;k++){
    const t=pi*(1.057+k*.098)
    b.rod(p(.482*cos(t),1.112,.482*sin(t)),p(.482*cos(t),1.146,.482*sin(t)),.013,chrome,6)
   }
  }
 }
}
export function anemometer(b){
 b.post(0,-.165,0,.046,.275,metal,12)
 for(let i=0;i<3;i++){
  const a=tau*i/3
  const p=(x,y,z)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)]
  b.rod(p(0,0,0),p(.291,0,0),.014,chrome,6)
  const point=(u,v)=>{
   const radius=.087*cos(v*hp)
   return p(.307+radius*cos(u*tau),radius*sin(u*tau),.087*sin(v*hp)-.024)
  }
  b.grid(seq(6,v=>seq(11,u=>point(u,v))),ink)
  b.tube(seq(12,u=>point(u,0)),.007,accent,5)
 }
}
