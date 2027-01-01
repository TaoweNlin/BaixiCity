import {Roads} from '../pipeline/streets.js'
import {extend} from './arteries.js'
import {worldPoint,cut,bounds,bridges} from './atlas.js'
const net=new Roads()
const arterial={width:14.12,lane:4,walk:5.37,priority:2,speed:16.2}
const local={width:7.43,lane:2,walk:4.118,speed:10.7}
const wide={width:10.11,lane:2,walk:5.417,priority:2,speed:14.3}
const park={width:6.432,lane:2,walk:2.814,priority:1,speed:9.1}
const service={width:5.28,lane:1,walk:1.453,priority:0,speed:6.7}
function road(id,points,options=local,group='east'){return net.add(id,points,{...options,group})}
const A=worldPoint(-84),B=worldPoint(84)
road('梧桐东路',[[203.9,-52],[234,-52],[264,-51.21],[291,-53.09],[316.33,-52.622],[A.x+.14,A.z]],local)
road('海角东路',[[B.x-.156,B.z],[512.386,-46.076]],local)
road('白帆路',[[204.322,0],[256,0],[301,1.633],[339,-.705],[412,-2.342],[475,1.551],[548,.623],[593,-3.527],[648,2.438]],wide)
road('东屿北路',[[186.3,-106.8],[246.9,-106.8],[315.48,-103.712],[397.71,-105.331],[459.5,-100.76],[540.71,-105.181],[640,-104],[716,-100.88]],arterial)
road('星环大道',[[319,52.215],[319.11,4.816],[319,-59.916],[319.57,-108.514],[311.174,-157.567],[316.71,-208.127],[319,-255],[319,-292.2]],arterial)
road('钟楼路',[[505.317,58.638],[503.838,-4.412],[505.51,-63.719],[502,-105],[482.92,-172.961],[480.315,-220.118],[495,-262.314]],wide)
road('灯台步道',[[226.06,42.7],[262,43.65],[327.205,44.61],[387,48.62],[452,46.116],[519.76,47.845],[602.217,43.759],[655.151,38.565]],local)
road('观潮里',[[240.824,50.633],[241.41,-3.042],[243.603,-51.9],[250.03,-115.269],[248,-178.12],[241.183,-232.1],[238.746,-254.698]],park)
road('西仓巷',[[369.116,52.194],[372.642,19.287],[375.381,-5.34]],service)
road('花火巷',[[459.927,50.925],[458,23.628],[456.116,-3.284]],service)
road('白帆支路',[[576.03,50.035],[578.582,-1.017],[570.315,-62.717],[574.667,-112.447]],local)
road('梧桐里',[[396.218,-261.117],[396.85,-228.301],[404.348,-151.944],[398.52,-98.177]],park)
road('市政东街',[[240.061,-179.581],[319.432,-178.57],[401.04,-177.082],[490.6,-174.14],[593.113,-186.225],[654.845,-181.777]],wide)
road('滨河大街东段',[[213.22,-251.108],[314.2,-249.215],[418.632,-256.5],[493.317,-254.347],[573.419,-255.311],[669.271,-254.774],[741,-254.241]],wide)
road('运河东岸',[[623.16,46.615],[635.848,-.195],[639.005,-104.31],[626.814,-182.719],[639.127,-260.662]],arterial)
extend(net)
export const roads=net.connect().trim({
 upland:[29,29],northbank:[7,24],southbank:[0,15],port:[16,17],westbank:[14,13],
 '熠潮北路':[0,21],'望海公路':[21,31],'风塔沿线':[43,11],'山顶花园':[28,0],
 '梧桐里':[12,11],'观潮里':[3,12],'钟楼路':[0,10],'旅鸟路':[18,18],
 '滨北大道':[0,25],'云岭支线':[9,28],'花田西环':[0,0]
})
// Close the two surveyed stubs west of the ferry terminal. Approach along
// the exact street tangents, with a broad half-turn and a tapered exit.
// Both contacts and the permanent surface use the same stationing.
export function quayReturn(net){
 const entry=net.get('灯台步道'),exit=net.get('观潮里')
 const a=entry.at(0),b=exit.at(0)
 const radius=6.064,arc=.55228475*radius,low=a.z+2*radius
 const pts=[[a.x,a.z]]
 function curve(cx,cz,dx,dz,x,z,n){
   const [u,v]=pts.at(-1)
   for(let i=1;i<=n;i++){
     const t=i/n,k=1-t
     pts.push([k*k*k*u+3*k*k*t*cx+3*k*t*t*dx+t*t*t*x,
               k*k*k*v+3*k*k*t*cz+3*k*t*t*dz+t*t*t*z])
   }
 }
 curve(a.x-a.tx*arc,a.z-a.tz*arc,a.x-radius,a.z+radius-arc,a.x-radius,a.z+radius,23)
 curve(a.x-radius,a.z+radius+arc,a.x-arc,low,a.x,low,23)
 const bend=b.x-4.18
 curve(a.x+3,low,bend-3,low,bend,low,22)
 curve(bend+2.31,low,b.x-b.tx*2.32,b.z-b.tz*2.32,b.x,b.z,21)
 const road=net.add('望潮回车道',pts,{width:entry.w,walk:1.24,lane:2,spacing:.338,
    group:'quay',priority:1,speed:5.7,links:false})
 // Make endpoint frames identical even at the coarse end of the resample.
 for(const [v,u,k] of [[road.t[0],a,-1],[road.t.at(-1),b,1]]){
    v.tx=k*u.tx;v.tz=k*u.tz;v.nx=-v.tz;v.nz=v.tx;v.yaw=Math.atan2(v.nx,v.nz)
 }
 road.halfAt=s=>{
    const t=Math.min(1,Math.max(0,(s-4)/17))
    return .5*(entry.w+(exit.w-entry.w)*t*t*(3-2*t))
 }
 return road
}
export const quayRoad=quayReturn(roads)
export function routeHeight(x,z){
 const q=net.hit(x,z)
 if(!q)return -.063
 const r=Math.abs(q.lateral)-(q.line.halfAt?.(q.s)??q.line.w*.5)
 if(q.line.type==='rural')return r<.01?-.044:-.051
 return r<-.108?-.041:r<.176?-.041+.044*(r+.108)/.284:.003
}
