import {paths as highWalks} from '../estuary/upland/survey.js'
import {atPoint} from '../library/kit.js'
import {Roads} from '../pipeline/streets.js'
import {roads} from './routes.js'
import {smoothstep} from '@arcforge2/core'
import {grade,observatory,turbines} from './datum.js'
export const trails=new Roads()
const lots=[]
const publicPads=turbines.map(p=>({...p,w:17.03,d:13.5,s:Math.sin(p.yaw),c:Math.cos(p.yaw)}))
function add(id,nodes,width,kind,bias=0){
 const points=nodes.map(p=>Array.isArray(p)?p:[p.x,p.z])
 const q=trails.add(id,points,{width,lane:1,walk:0,spacing:.792,group:'trail',type:kind,speed:4.56})
 q.bias=bias
 for(const p of q.t)p.y=grade(p.x,p.z)
 return q
}
const junctions=[
 [[577.43,-924.38],[563.5,-913.765],[529.29,-900.67],'山顶花园',491.98],
 [[697.773,-944.719],[669.389,-901.823],[657.425,-865.617],'风塔沿线',172.46],
 [[790.963,-922.688],[803.71,-912.816],[828.97,-905.184],'风塔沿线',450.33],
 [[899.42,-927.58],[888.45,-917.189],'风塔沿线',471.84],
 [[703.11,-858.611],[689.247,-839.886],'风塔沿线',206],
 [[489.83,-959.5],[479.092,-948.444],'山顶花园',424.78],
 [[216.213,-907.5],[224.58,-896.378],'山顶花园',182.38]
]
function roadEdge(p,name,s){
 const r=roads.get(name)
 let score=Infinity,nearest
 for(const q of r.t){
   const d=(q.x-p[0])**2+(q.z-p[1])**2
   if(d<score){score=d;nearest=q}
 }
 const base=nearest||r.at(s-(r.clippedStart||0))
 const side=Math.sign((p[0]-base.x)*base.nx+(p[1]-base.z)*base.nz)
 return r.at(base.s,side*(r.w*.5+.324))
}
for(const [i,p] of turbines.entries()){
 const n=junctions[i]
 const road=roadEdge(n.at(-3),n.at(-2),n.at(-1))
 add('峰线检修道 '+(i+1),[atPoint(p.x,0,p.z,p.yaw,{x:0,z:16.8}),atPoint(p.x,0,p.z,p.yaw,{x:0,z:19.693}),...n.slice(0,-2),road],3.82,'gravel')
}
add('望星台前坪',[atPoint(observatory.x,0,observatory.z,observatory.yaw,{x:1.2,z:19.04}),[-260.192,-935.768],[-256.189,-927.29],roadEdge([-256,-931],'天文台路',76.46)],5.62,'slate')
add('浅坂水渠东路',[[-454.491,-752.331],[-442.396,-746.32],[-433.472,-743.81],[-418.116,-741.712],[-399.56,-752.822],[-394.851,-767.658],[-371.253,-784.341],[-334.174,-784.144]],3.752,'dirt')
add('青稻径',[[-631.381,-775.15],[-629.951,-703.638],[-602.13,-700.314],[-558.232,-709.584],[-531.691,-713.701],[-526.588,-762.214],[-514.481,-783.38],[-490.78,-799.539],[-460.833,-790.176],[-448.545,-771.263]],2.597,'dirt')
if(typeof location==='undefined'||!location.hash.includes('classic17'))for(const [label,path,w]of highWalks)add(label,path,w,'dirt')
function nearest(p){
 let score=55**2,best
 for(const r of [...trails.roads,...roads.roads]){
   if(r.type==='lane'||r.type==='access')continue
   for(const q of r.t){
     const u=q.x-p.x,v=q.z-p.z,k=u*u+v*v
     if(k>=score)continue
     const nx=Math.sin(p.yaw),nz=Math.cos(p.yaw)
     if(nx*u+nz*v<.35*Math.sqrt(k))continue
     best=q;score=k
   }
 }
 return best
}
export function linkGates(town){
 for(let j=trails.roads.length-1;j>=0;j--)if(trails.roads[j].type==='access')return
 for(const p of town.blocks)if(p.asset==='habitat.hamlet'){
    const x=-2.787*p.w/30
    const gate=atPoint(p.x,p.y,p.z,p.yaw,{x,z:p.d*.5+.113})
    lots.push({...p,c:Math.cos(p.yaw),s:Math.sin(p.yaw)})
    const connect=nearest(gate)
    if(!connect)continue
    const end={x:connect.x,z:connect.z}
    const d=Math.hypot(end.x-gate.x,end.z-gate.z)
    if(d<2.329)continue
    const way=atPoint(gate.x,0,gate.z,p.yaw,{x:.09,z:d*.356})
    const road=add('瓦院小径 '+lots.length,[gate,way,end],2.412,'access')
    road.bias=-.0035
 }
}
export function trailBed(line,s,n){
 const edge=Math.min(s,line.length-s)
 const k=line.type==='slate'||line.type==='gravel'||line.type==='access'
 return -.062+(k?.062:.0121)*(1-smoothstep(0,k?5.653:2.521,s))+.014*smoothstep(0,2.43,edge)+line.bias
}
export function trailHeight(x,z){
 if(z>-430&&x> -259)return null
 const q=trails.hit(x,z)
 if(q&&Math.abs(q.lateral)<q.line.w*.53)return trailBed(q.line,q.s,q.lateral)
 const areas=z< -862?publicPads:lots
 for(const p of areas){
   const dx=x-p.x,dz=z-p.z
   if(Math.abs(dx)>24||Math.abs(dz)>24)continue
   const a=dx*p.c-dz*p.s,b=dz*p.c+dx*p.s
   if(Math.abs(a)<p.w*.5+.111&&Math.abs(b)<p.d*.5+.152){
    if(!p.asset)return 0
    const lane=(10.624-b*26/p.d)/7.525
    return lane>=-.1&&lane<=1.07&&Math.abs(a*30/p.w+2.784+3.812*lane*lane)<1.23?.06:.004
   }
   if(!p.asset&&b>=5&&b<=17.11&&Math.abs(a)<1.925)return 0
 }
 return null
}
