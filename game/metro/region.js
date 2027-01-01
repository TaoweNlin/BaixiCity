// Metres, north is -Z. The original districts are retained as one survey.
const planned=typeof location==='undefined'||!location.hash?.includes('classic17')
import {graded} from './grading.js'
import {grade} from '../world/datum.js'
export const core={west:-764,east:943,north:-1030,south:84}
export const extent={west:-3810,east:5070,north:-5140,south:1510}
export const {sin,cos,abs,max,min,sqrt,PI,hypot}=Math
export const limit=(x,a,b)=>max(a,min(b,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export function step(a,b,x){const t=limit((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const g=(x,z,u,v,w,d=w)=>Math.exp(-(((x-u)/w)**2+((z-v)/d)**2))
export const fringe=(x,z)=>max(core.west-x,x-core.east,core.north-z)
export const outer=(x,z)=>fringe(x,z)>0
export const ridge={x:-951,z:-2355,y:356}
export const peak={x:3284,z:-2882,y:461}
export function profile(x){
 const shoulder=planned?(x<0?step(800,910,-x):step(1150,1247,x)):1
 const t=step(0,877,max(core.west-x,x-core.east))*shoulder,r=x-942
 const z=-342+t*(142*sin(r*.00208)-133*sin(r*.00094)+39*sin(r*.0032))
 const width=50+t*(94+57*sin(x*.00267)+86*g(x,0,2405,0,597))
 return {z,width,north:z-width,south:z+width}
}
export function coast(x){
 const west=x<0,r=(west?core.west-x:x-core.east)
 if(r<=0)return 84
 const low=west?903:1214
 const terrace=west?g(r,0,1435,0,591):g(r,0,1017,0,661)+.621*g(r,0,3142,0,569)
 // Successive spits and sheltered pocket bays. Roads, terraces, the
 // tidal mesh and collision tests all consult this same longitudinal curve.
 const bend=r+47*sin(r*.00491+.12)+32*cos(r*.0113)
 const fingers=26.041*sin(bend*.01419)+12.28*sin(bend*.0268+.39)+5.74*cos(bend*.0511+1.171)+2.62*sin(bend*.0897)
 return 84+(planned?(west?step(800,906,-x):step(1150,1243,x)):1)*step(0,971,r)*(121+low*terrace+72*sin(r*.00641+1.23)+47*cos(r*.0103)+fingers)
}
export function mountain(x,z,visual=false){
 const d=fringe(x,z)
 if(d<=0)return z<-496?grade(x,z):0
 const edge=grade(limit(x,core.west,core.east),max(z,core.north))
 const a=g(x,z,ridge.x,ridge.z,565,783),b=g(x,z,peak.x,peak.z,712,623)
 const u=step(-3420,-4790,z)
 const flank=step(3190,4512,-x)*step(-676,-2067,z)+step(4370,5295,x)*step(-714,-1700,z)
 const roll=.19*sin(.00413*x-.00364*z)+.13*cos(.00152*x+.00627*z)+.081*sin(.0143*z+.013*x)
 const edgeMount=max(u,flank)*(.629+.319*sin(.00185*x+.00157*z)+.17*sin(.00621*x-.00291*z)+.167*cos(x*.00076-z*.00113))
 const base=max(0,(a*1.11-.137)*(381+136*roll),(b*1.13-.138)*(509+143*roll),edgeMount*481)
 let h=base*(.994+.041*sin(x*.0182+z*.006)+.034*cos(z*.0223+x*.0027)+.012*cos(.039*x+.014*z))
 if(a>.64)h=lerp(ridge.y,h,step(54,323,hypot(x-ridge.x,z-ridge.z)))
 if(b>.59)h=lerp(peak.y,h,step(63,362,hypot(x-peak.x,z-peak.z)))
 h+=step(0,260,-1030-z)*step(6,0,h)*(.828+.597*sin(x*.0023)+.217*cos(z*.0045))
 if(z> -756)h*=step(-250,-756,z)
 h=lerp(edge,h,step(0,352,d))
 h=graded(x,z,h,visual)
 for(const [px,pz,top] of [[3112,-2629,446],[-718,-2247,312]]){
    if(abs(x-px)>137||abs(z-pz)>137)continue
    const dst=hypot(x-px,z-pz)
    const bluff=lerp(top-.061,h,step(16,56,dst))
    if(dst<37||h<top)h=bluff
    const yaw=px>0?-.718:1.042
    const front=(x-px)*sin(yaw)+(z-pz)*cos(yaw)
    const lat=(x-px)*cos(yaw)-(z-pz)*sin(yaw)
    h-=8.16*step(13,62,front)*(1-step(68,128,front))*(1-step(19,68,abs(lat)))
 }
 return Math.max(0,h)
}
export const angleTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const crown={x:1716,z:-964,y:613}
export const beacon={x:2284,z:460,y:165}
export const outerLook={x:300,z:-3861,y:260}
export function land(x,z,margin=0){
 if(z>coast(x)-margin)return false
 if(z> -951&&z<285){
   const q=profile(x);if(z>q.north-margin&&z<q.south+margin)return false
 }
 return true
}
export function seed(id){
 let p=id|0
 const f=()=>((p=Math.imul(p,1664525)+1013904223|0)>>>0)/4294967296
 f.pick=a=>a[f()*a.length|0]
 return f
}
export function noise(x,z,s=0){
 const a=Math.imul(x|0,131237231)^Math.imul(z|0,56274167)^Math.imul(s,487993)
 const b=Math.imul(a^(a>>>17),0xed5ad4bb)
 return ((b^b>>>13)>>>0)/4294967296
}
export const centres=[
 // height, horizontal influence, density. Distinct peaks leave valley views.
 [1716,-964,399,494,406,1.0],
 [2022,-1594,245,742,496,.891],
 [2714,-1027,265,511,414,.91],
 [1855,669,269,397,337,.86],
 [-1638,-793,275,493,471,.816],
 [-2137,367,207,454,387,.834],
 [647,-1951,241,463,472,.819],
 [70,-1548,146,443,291,.836],
 [636,-3242,181,570,427,.801],
 [-2571,-2319,187,489,667,.74],
 [3839,-1237,236,595,544,.856],
 [4000,294,143,497,597,.83],
 [3357,-914,231,467,314,.908],
 [3468,43,285,541,313,.923],
 [2902,181,201,449,265,.879],
 [4236,-673,158,346,389,.71]
]
export function influence(x,z){
 let h=0,density=0,ward=0
 for(let k=0;k<centres.length;k++){
   const [cx,cz,high,w,d,thick]=centres[k]
   const f=g(x,z,cx,cz,w,d),lift=f*high
   if(lift>h){h=lift;ward=k}
   density=max(density,thick*Math.pow(f,.247))
 }
 return {h,density,ward}
}
