import {mountain,land,extent} from '../metro/region.js'
import {bounds,cut} from '../world/atlas.js'
// Draw isolines from the same watershed as the visible terrain. Clip a
// triangle at each threshold, coalescing fully covered cells into runs. The
// paths are independent of pan, device pixel ratio and map zoom.
const {west,east,south,north}=bounds
const altitudes=[-.92,3.8,7,13,21,33,47,69,97,141,186,246,313,375,433]
function clip(poly,edge,a,b,c,k){
 let previous=c,inside=c.h>=k
 let tx=NaN,tz
 for(const item of [a,b,c]){
    if((item.h>=k)!==inside){
      const f=(k-previous.h)/(item.h-previous.h)
      const x=previous.x+f*(item.x-previous.x),z=previous.z+f*(item.z-previous.z)
      if(isNaN(tx)){tx=x;tz=z}
      else{edge.moveTo(tx,tz);edge.lineTo(x,z)}
      poly.push(x,z)
      inside=!inside
    }
    if(inside)poly.push(item.x,item.z)
    previous=item
 }
}
function wedge(layer,a,b,c,k){
 const vertices=[]
 clip(vertices,layer.edge,a,b,c,k)
 if(vertices.length<6)return
 const p=layer.area
 p.moveTo(vertices[0],vertices[1])
 for(let i=2;i<vertices.length;i+=2)p.lineTo(vertices[i],vertices[i+1])
 p.closePath()
}
function heights(x,z){
 if(x>=west&&x<=east){
   if(z>south||z>cut.north&&z<cut.south)return -6
   if(z>=-496)return -.081
 }
 return land(x,z)?mountain(x,z): -6
}
function axis(lo,hi,seams){
 const a=[lo]
 for(const p of [...seams,hi]){
    const start=a.at(-1)
    if(start>=p)continue
    const n=Math.ceil((p-start)/(p-start>1800?44:21))
    for(let i=1;i<=n;i++)a.push(start+(p-start)*i/n)
 }
 return a
}
let baked
export function contours(){
 if(baked)return baked
 const xs=axis(extent.west,extent.east,[west,east])
 const zs=axis(extent.north,extent.south,[north,-496,cut.north,cut.south,south])
 const bundle=altitudes.map(h=>({area:new Path2D(),edge:new Path2D(),h}))
 const sample=z=>xs.map(x=>({x,z,h:heights(x,z)}))
 let u=sample(zs[0])
 for(let j=1;j<zs.length;j++){
    const v=sample(zs[j])
    for(const layer of bundle){
       const k=layer.h
       let open=null
       for(let i=1;i<xs.length;i++){
          const a=u[i-1],b=u[i],c=v[i],d=v[i-1]
          const full=Math.min(a.h,b.h,c.h,d.h)>=k
          if(full){
             open??=a.x
             if(i<xs.length-1)continue
          }
          if(open!==null){layer.area.rect(open,a.z,(full?b.x:a.x)-open,d.z-a.z);open=null}
          if(full||Math.max(a.h,b.h,c.h,d.h)<k)continue
          if((i+j)%2){
             wedge(layer,a,b,c,k);wedge(layer,a,c,d,k)
          }else{
             wedge(layer,d,a,b,k);wedge(layer,b,c,d,k)
          }
       }
    }
    u=v
 }
 baked=bundle
 return bundle
}
export function baseSheet(g,q,k){
 const layers=contours()
 g.save()
 g.strokeStyle='#314e71';g.lineWidth=6.91;g.stroke(layers[0].edge)
 g.fillStyle='#223b57';g.fill(layers[0].area)
 // Muted vellum outside the playable perimeter. Mountain contours and the
 // two arms of the estuary continue beyond the edge of accessible streets.
 g.fillStyle='#283d5b';g.fill(q.regions)
 const inks=['#244258','#264459','#28485d','#2c4c62','#2f5067','#34516a','#375671','#3c5d75','#41617b','#456681','#4a6b85','#50718a','#55768d','#647f97']
 for(let i=1;i<layers.length;i++){
   const layer=layers[i]
   g.fillStyle=inks[i-1]
   g.fill(layer.area)
   g.globalAlpha=.219
   g.strokeStyle=i<8?'#5881a8':'#456e99';g.lineWidth=Math.min(1.16,.84/k)
   g.stroke(layer.edge)
   g.globalAlpha=1
 }
 g.clip(layers[0].area)
 g.setLineDash([6/k,4/k]);g.lineWidth=1.19/k;g.strokeStyle='#698caf5b'
 g.strokeRect(extent.west,extent.north,extent.east-extent.west,extent.south-extent.north)
 g.restore()
}
