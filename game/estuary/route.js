import {board as breezeWalk} from './upland/breeze-plan.js'
import {paths as footpaths} from './joining/lots.js'
import {enabled,hosted,drawing,paved,roads,within,frame} from './plan.js'
import {accessRoutes,borderRoad} from './periphery.js'
import {outer} from '../metro/region.js'
import {roadAt} from '../metro/curvature.js'
// Keep the publicly reachable fringe on the pedestrian raster. The
// arterial graph only knows about the nearest vehicle lane and otherwise
// stops before the end of the park walk.
const extensions=[
 [1149.3,-247,1223,-174.91],[1149.3,-159.81,1238,34],
 [1149.3,33.4,1238,68],[1149.3,-695.5,1185.7,-435.2],
 [958,-779.92,1184,-695.3],[-824,-693,-799.3,-431],
 [-833,-266,-799.3,-73],[-832,-73.3,-799.3,67]
]
export function onTerrace(x,z){
 return enabled&&extensions.some(([u,v,U,V])=>x>=u&&x<=U&&z>=v&&z<=V)
}
export const beyond=(x,z)=>outer(x,z)&&!hosted(x,z)&&!onTerrace(x,z)&&!borderRoad(x,z,1.9,true)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=([x,z])=>({x,z})
export function tieNetwork(plan){
 // Each corridor meets the legacy graph at a surveyed point. When this
 // is a T junction retain both half edges, so routing can leave either way.
 const near=[],links=[]
 for(const q of plan.roads){
    if(q.link||q.bridge||!within(q.a.x,q.a.z,560)&&!within(q.b.x,q.b.z,560))continue
    const steps=Math.ceil(q.length/5)
    near.push({q,path:frame(Array.from({length:steps+1},(_,i)=>{
       const p=roadAt(q,q.length*i/steps)
       return [p.x,p.z]
    }))})
 }
 for(const r of accessRoutes){
    if(!r.access)continue
    for(const end of [r.p[0],r.p.at(-1)]){
       const p=point(end)
       if(p.x>-800.1&&p.x<1150.1)continue
       let best=Infinity,link=null
       for(const {q,path}of near){
          const {d,s}=path.measure(p.x,p.z)
          if(d>=best)continue
          best=d;link={q,s,path}
       }
       if(!link||best>5)continue
       const {q,s,path}=link
       for(const [dir,node]of [[-1,q.a],[1,q.b]]){
          const length=dir<0?s:path.length-s,steps=Math.max(1,Math.ceil(length/6.04))
          const leg=Array.from({length:steps},(_,j)=>path.at(s+dir*(1-(j+1)/steps)*length))
          links.push({key:r.name,node,inner:p,leg})
       }
    }
 }
 if(links.length)plan.links=links
}
export function landSurvey({box,rect,along,corridor},trails){
 rect(175,-306,1950,779.927,1)
 for(const [u,v,U,V]of extensions)rect((u+U)*.5,(v+V)*.5,U-u,V-v,1)
 rect(89.5,-862,1707,334.561,6)
 rect(175,-342,1950.4,99.94,0)
 const paths=[]
 for(const r of roads){
   if(r.k==='bridge')continue
   paths.push({points:r.points.map(point),w:paved(r),total:r.w})
 }
 for(const r of accessRoutes)paths.push({points:r.p.map(point),w:r.w,total:r.w+r.apron*2})
 for(const q of paths)corridor(q.points,q.total-.27,4)
 for(const q of drawing.ways){
    if(q.k!=='deck'&&!['arterial','street','collector','bridge','service'].includes(q.k))corridor(q.points.map(point),Math.max(q.w-.12,1.206),q.k==='trail'?5:4)
 }
 corridor(breezeWalk.map(point),2.224,5)
 for(const f of footpaths)corridor(f.points.map(point),f.w,f.tone===1?5:4)
 for(const t of trails.roads)corridor(t.t,t.w,5)
 for(const q of paths)corridor(q.points,q.w,2)
 for(const q of paths)corridor(q.points,q.w*.568,3)
 for(const [x,z,a,w]of drawing.zebra)box(x,z,2.964,w+.152,a*Math.PI/180,11)
 // The water has four change points on its north wall. Raster heights
 // follow the exact contour instead of erasing a rectangular city block.
 for(let j=0;j<306;j++){
    const z=-107+(j+.5)*.625
    if(z>84.31)break
    const left=z<-97?190-1.8*(z+107):z<-56?172-(z+97)/4.1:162
    const right=z<-90?228+25*(z+107)/17:253
    rect((left+right)/2,z,right-left+.439,.641,0)
 }
 for(const w of drawing.ways){
    if(w.name==='映潮桥'||w.name==='回声桥')corridor(w.points.map(point),w.w-.578,10)
 }
 return {west:-874,east:1279,north:-1030}
}
export const districts=[
 [16,-106,'霓 湾','NIWAN'],[413,-83,'杏 花 里','XINGHUA LANE'],[390,-191,'东 屿','EAST ISLE'],
 [191,-33,'潮 光 内 湾','TIDE INLET'],[106,156,'白　汐　湾','BAIXI BAY'],
 [151,-341,'云　渡　川','YUNDU RIVER'],[232,-522,'白 鹭 北 岸','HERON BANK'],[823,-579,'云 港 北 岸','CLOUD PORT'],
 [-526,-596,'浅 坂','ASAKA'],[813,-112,'旧 港 船 坞','SHIPYARD'],[-138,-826,'云 岭','CLOUD RIDGE'],
 [-562,-98,'白 帆 海 岸','SAIL COAST']
]
export function addDetail(charts,poly,plot,city){
 const {water,parks,quay,parking,structure,shops,outline,walk,main,lane,side,alleys,span}=charts
 const bridge=new Path2D(),inlet=new Path2D()
 inlet.addPath(poly(drawing.inlet.map(([x,z])=>({x,z:z>=84?88:z})),false))
 structure.addPath(poly([[1162.84,-83.34],[1181.91,-86.23],[1183.45,-75.99],[1164.51,-73.12]].map(point),true))
 shops.addPath(poly(Array.from({length:30},(_,i)=>point([1192+8.4*Math.cos(6.283*i/30),-6+8.4*Math.sin(6.283*i/30)])),true))
 for(const h of drawing.houses){
    const target=h.floors>=10||h.roof==='dome'?outline:h.use==='商业'||h.use==='商住'?shops:structure
    target.addPath(poly(h.outline.map(point),true))
    for(const hole of h.holes)target.addPath(poly(hole.map(point),true))
 }
 for(const h of drawing.spaces){
    const layer=h.k==='parking'?parking:h.k==='pool'?water:['park','grove','garden','orchard','play','field','campus','courtball','pitch'].includes(h.k)?parks:
    ['dock','platform','terrace'].includes(h.k)?quay:null
    if(layer)layer.addPath(poly(h.outline.map(point),true))
 }
 for(const r of drawing.ways.concat(accessRoutes)){
    const kind=r.k
    if(kind==='bridge')continue
    if(kind==='deck'){
       if(r.name==='回声桥'||r.name==='映潮桥')bridge.addPath(poly(r.points.map(point)))
       continue
    }
    const road=kind===undefined||['arterial','street','collector'].includes(kind)
    const w=kind===undefined?r.w:road?paved(r):r.w
    const link=road?w>12?main:w>8?lane:w>6?side:alleys:walk
    link.addPath(poly(r.points.map(point)))
 }
 walk.addPath(poly(breezeWalk.map(point)))
 for(const p of footpaths)walk.addPath(poly(p.points.map(point)))
 charts.inlet=inlet;charts.footbridge=bridge
 charts.inner=new Path2D()
 charts.ground=new Path2D()
 charts.cherry=new Path2D()
 charts.rail=poly(drawing.tram.map(point))
}
