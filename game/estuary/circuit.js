// Closed rail through the seven wards. Units are real seconds and metres.
// Independent knots for lens and gaze prevent the camera pitching sharply
// under a crane, making a U-turn at a stop or staring down at a rooftop.
const keyframes=[
 [0,227,22,136,151,19,12,51,'潮光内湾'],
 [3,215,15,91,151,16,-18,54],
 [6.6,211,11.6,38,154,16,-53,57],
 [9.7,217,14,-14,185,14,-108,58],
 [12.9,223,26.2,-67,232,24,-146,57],
 [16.7,229,53,-142,266,28,-241,53,'东屿'],
 [20.1,253,80,-235,336,30,-364,53],
 [23.6,291,66,-330,359,40,-510,54,'云渡川'],
 [27,329,45,-414,382,43,-550,56,'白鹭北岸'],
 [30.2,380,33.4,-480,388,42,-551,64],
 [33,389.35,45,-543,434,33,-632,63],
 [36.7,447,65,-615,607,14,-685,53],
 [40,542,80,-648,731,13,-600,53,'云港北岸'],
 [44.6,712,75,-623,877,17,-542,51],
 [48.8,862,63,-567,1005,24,-469,48],
 [52.6,997,70,-461,1088,10,-333,53],
 [56,1034,62,-359,1022,18,-199,59],
 [59.6,1017,53,-239,955,10,-98,54,'旧港船坞'],
 [63.7,953,54,-119,838,17,-36,49],
 [68,870,44,-9,761,14,66,53],
 [71.8,788,54,86,673,18,32,54],
 [75.4,697,50,123,578,16,35,52],
 [79.8,560,39,117,456,17,-22,53,'东屿海滨'],
 [83.8,442,27,89,333,9,-6,54],
 [87.2,348,32,91,244,17,12,55],
 [91.7,223,32,121,104,15,23,53,'霓湾'],
 [95.6,124,31,121,23,13,-17,56],
 [100.4,-5,49,108,-107,30,-24,51],
 [104.4,-127,43,111,-225,16,24,49],
 [109.2,-275,47,118,-378,12,27,51,'白帆海岸'],
 [113.8,-432,35,101,-527,9,17,53],
 [117.6,-550,51,53,-616,14,-75,56],
 [122.1,-650,47,-52,-697,8,-201,54],
 [126.6,-684,47,-179,-682,15,-313,54],
 [131,-646,65,-331,-576,17,-508,51],
 [135,-600,68,-495,-533,31,-671,49,'浅坂郊野'],
 [139,-554,58,-628,-479,27,-714,51],
 [143.1,-456,55,-739,-348,26,-805,52],
 [147.6,-324,65,-781,-205,32,-836,49],
 [151,-232,49,-778,-133,26,-730,56,'浅坂 · 星野'],
 [154.1,-157,61,-717,-73,18,-605,54],
 [158.6,-57,81,-585,51,19,-479,52,'北岸街区'],
 [163.6,61,83,-419,106,10,-266,55],
 [168.3,155,114,-251,142,24,-91,56,'霓湾'],
 [172.4,248,102,-131,196,18,38,57],
 [176.4,328,69,-11,235,8,82,56],
 [180.2,353,59,114,204,19,44,51],
 [183.7,302,46,176,142,19,29,49,'潮光内湾'],
 [186.2,258,33,166,140,17,16,51]
]
export const duration=189
const count=keyframes.length
const angle=(x,y,z,X,Y,Z)=>[Math.atan2(X-x,Z-z),Math.atan2(y-Y,Math.hypot(x-X,z-Z))]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
let label=''
const stops=keyframes.map(([time,x,y,z,X,Y,Z,fov,title])=>{
 const [yaw,pitch]=angle(x,y,z,X,Y,Z)
 label=title||label
 return {time,value:[x,y,z,yaw,pitch,fov],title:label}
})
function tangent(i){
 const prev=stops[(i+count-1)%count],current=stops[i],next=stops[(i+1)%count]
 const left=current.time-prev.time+(i===0?duration:0)
 const right=next.time-current.time+(i===count-1?duration:0)
 return current.value.map((q,j)=>{
    const limit=d=>j===3?wrap(d):d
    const a=limit(q-prev.value[j])/left,b=limit(next.value[j]-q)/right
    return (a*right+b*left)/(left+right)
 })
}
const rates=stops.map((_,i)=>tangent(i))
export function tideFrame(seconds){
 const t=(seconds%duration+duration)%duration
 const i=stops.findLastIndex(k=>k.time<=t),u=(i+1)%count
 const a=stops[i],b=stops[u]
 const width=(b.time||duration)-a.time,s=(t-a.time)/width
 const [x,y,z,yaw,pitch,fov]=a.value.map((v,j)=>{
    const q=b.value[j]-v
    const w=j===3?wrap(q):q
    return v+w*s*s*(3-2*s)+s*(1-s)*width*((1-s)*rates[i][j]-s*rates[u][j])
 })
 return {x,y,z,yaw:wrap(yaw),pitch,fov,title:a.title,speed:1}
}
