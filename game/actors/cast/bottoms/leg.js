import {tau,list,join,profile,tint,blend,soft,bell,limb} from './cut.js'

// y, centre and radius on the front sheet, centre and radius in profile.
// The visible upper leg starts inside the lining of the culottes.
const bare=profile([
 [493,47.8,23.5,11,27],[511,46,34,11,42],[533,46.2,37.4,10,47.4],
 [547,46.5,37.9,9.5,48.2],[563,46,36.3,9.2,46.5],[585,44.8,32.9,8.3,43.2],
 [605,43.2,29.5,7.5,39.3],[621,42,27.2,6,36],[637,41.1,26,4.8,34.3],
 [649,41.3,26.4,4.1,34.1],[657,41.9,26.2,3.5,33.8],[665,42.8,25.8,2.5,33.1],
 [674,44.6,24.1,.1,32.6],[681,45.9,24.2,-2.7,32.4],[693,47.4,25.6,-7.1,32],
 [707,48.5,27.9,-10.6,32.9],[726,50.2,29.5,-14.5,34.5],[742,50.7,29.7,-15.6,34.3],
 [760,51.2,27.8,-16.4,32.4],[781,51.1,24.6,-16.6,28.9],
 [804,50.7,20.7,-16.3,24.4],[823,50.2,17.7,-15.7,21.5],[841,49.8,15.6,-14.8,19.3],
 [852,49.5,14.1,-14.1,17.1],[859,49.4,13.2,-14,16]
])
const stations=[
 [493,503,511,520,527,533,539,543,547,550,553,555,557,559,562,567,574,581,588,
  596,604,612,619,624,629,633,637,640,643,646,649,652,655,658,661,664,667,670,
  673,676,679,682,686,690,695,700,706,713,721,728,735,742,749,756,764,772,781,
  789,797,805,813,820,827,833,839,844,851,859],
 [493,512,535,545,551,557,562,577,595,610,623,633,640,646,652,658,664,670,
  676,683,691,703,715,729,743,760,779,798,815,834,847,859],
 [501,538,553,561,599,630,649,663,678,699,732,759,802,842,858]
]
function leg(kit,s){
 const b=kit.part('Leg.'+(s<0?'R':'L'),'skin')
 const n=kit.size(32,18,8)
 let prev
 for(const y of stations[kit.lod]){
   const [centre,w,z,d]=bare(y)
   const row=list(n,i=>{
      const a=tau*i/n,x=Math.sin(a),f=Math.cos(a)
      const patella=bell((y-652)/12)*soft(.6,.96,f)
      const hollow=bell((y-663)/11)*soft(.67,.98,-f)
      const inner=bell((y-633)/18)*soft(.5,.95,-x)
      const lateral=bell((y-683)/17)*soft(.59,.97,x)
      const crest=bell((y-744)/61)*soft(.79,.99,f)
      const X=centre+x*(w+.77*inner-.57*lateral)
      const Z=z+f*d+1.28*patella+1.02*hollow+.67*crest
      const front=soft(.12,.81,f)
      const edge=soft(.71,.99,Math.abs(x))
      const hem=soft(564-6*x,553-6*x,y)
      const socket=bell((y-665+3*x)/10)*front
      const facet=bell((x+.57-.16*soft(637,667,y))/.189)*bell((y-655)/14)*front
      const glint=bell((x+.11)/.31)*front*(.49*bell((y-585)/53)+.28*bell((y-646)/8)+.59*bell((y-738)/52))
      const fold=bell((y-678)/5)*soft(.41,.95,-f)
      const dim=.04+.26*edge+.18*socket+.37*facet+.11*soft(.55,.97,-f)+.16*hollow+.24*fold
      let color=blend(0xffddd0,0xf6a895,dim)
      color=blend(color,0xfff1e6,glint)
      color=blend(color,0xe99d86,.81*hem)
      const fabric=soft(840,848,y)
      color=tint(color,1-.11*fabric)
      return b.v(s*X,y,Z,color,limb(true,s,y,Z))
   })
   if(prev)join(b,prev,row,s<0)
   prev=row
 }
}

const sockF=profile([
 [839,49.8,16.4,-14.8,20.6],[845,49.75,17.2,-14.7,20.9],
 [854,49.55,16.5,-14.1,20],[868,49.15,15.6,-13.8,19.1],
 [878,48.95,15.4,-13,19.2],[885,48.7,16.2,-12.5,19.9],
 [896,48.75,16.6,-12.1,20.4],[905,48.8,16.7,-11.7,19.6],[923,49,14.2,-9.4,16.6]
])
const sockM=profile([
 [844,59.8,15.1,-9.5,17.6],[854,59.5,16.1,-9.3,18.9],[871,59,15.4,-9,18.7],
 [880,59,16.1,-8.8,19.2],[893,59.1,17.3,-8.1,19.4],[917,59.1,14.1,-7,17.5]
])
function stocking(kit,s){
 const {F,lod,size}=kit
 const b=kit.part('Socks.'+(s<0?'R':'L'))
 const n=size(48,20,8)
 const rows=F?[
   [842,-1.5],[842.2,.06],[843.2,.55],[845,.56],[847,-.05],[851.8,-.05],
   [852.5,0,1],[857,0,1],[857.55,0],[861.5,0],[862.1,0,1],[866.8,0,1],[867.4,0],
   [870,.12],[874,.06],[881,0],[887,.2],[892,.4],[897,-.5],[904,-1.1],[913,-1.3],[923,-1.4]
 ]:[[844,-1],[850,0],[853,.35],[856,.16],[860,-.02],[868,.1],[877,.07],[885,.05],[891,-.7],[904,-1.4],[916,-1]]
 const selected=lod===2?(F?[[842,.45],[851,0],[853,0,1],[856,0,1],[860,0],[863,0,1],[867,0,1],[869,0],[888,0],[911,-1]]:[[844,0],[856,0],[868,0],[891,0],[910,-1]]):rows
 let prev
 for(const [y,dye,stripe] of selected){
   const [x,w,z,d]=(F?sockF:sockM)(y)
   const row=list(n,i=>{
      const a=tau*i/n,f=Math.cos(a),l=Math.sin(a)
      const rib=lod===2?0:Math.cos(a*(n/2))*.13
      const hollow=bell((y-(F?884:875))/7)*Math.sin(3*a)*.33
      const u=dye+rib+hollow,cut=(F?1.26:.78)*f-.36*l
      const base=stripe?0xc64a56:F?0xfff2e9:0xfff7f5
      const shade=(1+.27*rib)*(1-.16*l*l-.05*soft(0,1,-f))
      const edge=F?1-.18*soft(890,902,y):1-.23*soft(861,853,y)-.15*soft(879,892,y)
      const bend=soft(F?885:875,F?919:907,y)
      const weights=bend===0?'knee'+s:{['foot'+s]:bend,['knee'+s]:1-bend}
      return b.v(s*(x+(w+u)*l),y+cut,z+(d+u)*f,tint(base,shade*edge),weights)
   })
   if(prev)join(b,prev,row,s<0)
   prev=row
 }
}
export function legs(kit){
 for(const s of [-1,1]){
   if(kit.F)leg(kit,s)
   stocking(kit,s)
 }
}
