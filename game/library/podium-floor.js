import * as T from 'three'
import {propMaterial} from './surfaces.js'

// A permanent granite course under the original interchange. The street
// network and the podiums use the same coordinates as the wearing surface.
// Every rectangle replaces its part of the old top face. There are no
// coplanar decals, no second tiled texture, and no distance-triggered swap.
export const arterialLots=[
   [83,-33,24,21],[131,-27,29,27],[170,-26,27,25],
   [129,-73,26,27],[83,-78,21,27],
   [77,-125,28,23],[132,-128,34,21],[168,-126,23,23],
   [27,-127,28,24],[31,-151,24,17],[82,-150,26,14],
   [135,-150,32,17],[24,-213,32,29],[74,-213,31,31],[124,-218,27,34]
  ]
export const presentLot=(side,x,z)=>side>0||x<124&&z>=-170
const xmin=-266,xmax=266,zmin=-252,zmax=84
const stone=0x969fa6,slate=0x6f818c
export function plinthMap(){
 const inlay=[]
 function rect(x,z,w,d,tint){
   const a=Math.max(xmin,x-w*.5),b=Math.min(xmax,x+w*.5)
   const c=Math.max(zmin,z-d*.5),e=Math.min(zmax,z+d*.5)
   if(b>a&&e>c)inlay.push({a,b,c,e,tint})
 }
 rect(0,-84,532,336,0xa6a9a7)
 rect(0,-179,471,131,stone)
 rect(144,-44,192,180,0x99a1a3)
 rect(-95,-96,91,194,0x99a6ac)
 for(const side of [-1,1]){
   for(let i=0;i<arterialLots.length;i++){
     const [x,z,w,d]=arterialLots[i]
     if(!presentLot(side,x,z))continue
     const tint=[0xaeb4b6,0x969fa7,0xada99f,0xa4a6ac][(i+(side===1?2:0))%4]
     const X=x*side
     rect(X,z,w+8.6,d+8.6,0x7c858c)
     rect(X,z,w+7.78,d+7.78,tint)
     rect(X,z,w+4.45,d+4.45,slate)
     rect(X,z,w+3.91,d+3.91,0x92989b)
     rect(X,z,w+1.117,d+1.194,0x606e7b)
     for(const s of [-1,1]){
       rect(X,z+s*(d*.5+2.481),5.82,3.522,0xaaa7a2)
       for(const t of [-1,1])rect(X+t*2.886,z+s*(d*.5+2.481),.276,3.548,0x727b82)
     }
   }
   for(const z of [0,-52])rect(153.8*side,z,103.4,8.23,0x899598)
   rect(104*side,-59.34,9.72,208.67,0x828e95)
   rect(52*side,-129.3,8.94,65.84,0x7f8990)
 }
 rect(0,-131.2,9.77,68.87,0x8f9697)
 rect(0,-106.8,375.6,10.38,0x899196)

 // Merge adjacent spans after clipping the podiums. Coordinates stay
 // local to the original unit box, preserving its UV and normal scale.
 const g=new T.BoxGeometry(),p=[],uv=[],normal=[],index=[],dye=[]
 const hue=new T.Color()
 const a=g.attributes
 for(const group of g.groups){
   if(group.materialIndex===2)continue
   for(let k=0;k<group.count;k++){
     const i=g.index.getX(group.start+k)
     index.push(p.length/3);p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i))
     normal.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))
     uv.push(a.uv.getX(i),a.uv.getY(i))
     dye.push(...hue.setHex(0xaaafa9).toArray())
   }
 }
 function top(x0,x1,z0,z1,colour){
   const i=p.length/3,X=(x0-xmin)/532,Z=(z0-zmin)/336,U=(x1-xmin)/532,V=(z1-zmin)/336
   p.push(X-.5,.5,Z-.5,X-.5,.5,V-.5,U-.5,.5,V-.5,U-.5,.5,Z-.5)
   uv.push(X,1-Z,X,1-V,U,1-V,U,1-Z)
   hue.setHex(colour)
   for(let j=0;j<4;j++){normal.push(0,1,0);dye.push(hue.r,hue.g,hue.b)}
   index.push(i,i+1,i+3,i+1,i+2,i+3)
 }
 const ordered=a=>[...new Set(a)].sort((x,y)=>x-y)
 const rows=ordered(inlay.flatMap(r=>[r.c,r.e]))
 let prior=new Map()
 for(let j=1;j<rows.length;j++){
   const z0=rows[j-1],z1=rows[j],row=inlay.filter(r=>r.c<=z0&&r.e>=z1)
   const cols=ordered(row.flatMap(r=>[r.a,r.b]))
   const active=new Map()
   function strip(x,y,tint){
     const id=x+'/'+y+'/'+tint
     const existing=prior.get(id)
     if(existing){existing[3]=z1;prior.delete(id)}
     active.set(id,existing||[x,y,z0,z1,tint])
   }
   let start=xmin,last
   for(let i=1;i<cols.length;i++){
      let h
      for(let k=row.length-1;k>=0;k--)if(row[k].a<=cols[i-1]&&row[k].b>=cols[i]){h=row[k].tint;break}
      if(i>1&&last!==h){strip(start,cols[i-1],last);start=cols[i-1]}
      last=h
   }
   strip(start,xmax,last)
   for(const span of prior.values())top(...span)
   prior=active
 }
 for(const span of prior.values())top(...span)
 g.dispose()
 const result=new T.BufferGeometry()
 for(const [key,data,n] of [['position',p,3],['normal',normal,3],['color',dye,3],['uv',uv,2]])result.setAttribute(key,new T.Float32BufferAttribute(data,n))
 result.setIndex(index);result.name='滨海塔群 · 石材铺装';result.computeBoundingSphere()
 return result
}

// A continuous apron from the original granite course up to the pier.
// Depress only the swept road corridor. The joints at x=212.5 and z=59
// are flush ramps instead of vertical cuts in the middle of the pavement.
export function quayApron(){
 const span=33.75,depth=31.28
 const xs=[212.5,213.9,244.62,246.25]
 const zs=[52.713,54.1,58.648,60.173,64.1,83.993]
 const p=[],uv=[],indices=[],nx=xs.length
 for(let j=0;j<zs.length;j++)for(let i=0;i<nx;i++){
   const u=(xs[i]-212.5)/span,v=(zs[j]-52.713)/depth
   const top=i===0?-.0845:i===nx-1||j>=3?-.025:j===0?-.0845:-.067
   const k=p.length/3
   p.push(u-.5,(top+.131)/.212,v-.5)
   uv.push(u,1-v)
   if(i&&j)indices.push(k-nx-1,k-1,k,k-nx-1,k,k-nx)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
export function foundation(b){
 const original=propMaterial('stone'),material=original.clone()
 material.vertexColors=true
 b.put(plinthMap(),0,-.159,-84,532,.149,336,0xffffff,material)
}
