import * as T from 'three'
import {blend,tint,clamp,mix,ramp,noise,wrap} from './site.js'
import {soilSurface} from './materials.js'
function grassBed(p,forest){
 const dry=ramp(.241,.843,p.warm*.716+p.leaf*.284)
 const rich=blend([.067,.219,.114],[.132,.319,.122],p.strong)
 const gold=blend(rich,[.238,.337,.115],dry*.54)
 const fog=blend(gold,[.052,.213,.17],p.dew*.377)
 const edge=blend(fog,[.228,.237,.093],ramp(.267,.087,p.local))
 if(!forest)return edge
 const leaf=blend(edge,[.14,.176,.072],.232+.227*(1.-p.fall))
 return tint(leaf,.691+p.strong*.217,.834+p.strong*.131,.923)
}
function riceBed(area,x,z,bank){
 const ripple=noise(x*.28,z*.26,area.seed+341)
 const soil=blend([.194,.153,.066],[.255,.226,.116],ripple)
 const cover=blend(soil,[.313,.247,.112],bank.age*.415)
 const mud=blend([.229,.179,.071],[.369,.278,.138],ripple)
 const wheat=blend(cover,[.206,.273,.063],bank.raised)
 return blend(wheat,mud,bank.walk)
}
export function groundTint(area,x,z){
 if(area.kind==='paddy')return riceBed(area,x,z,area.field(x,z))
 return grassBed(area.patch(x,z),area.kind==='wood')
}
// Concentrate vertices where a bund rises from the field. The plateaux
// between rows need far fewer samples. Clipping in world XZ means a rotated
// field and a neighbouring chunk share identical edge intersections.
function cuts(min,max,pitch,lod){
 const rim=[[0,.227,.322,.449,.562,.694,.829],[0,.31,.52,.684,.829],[0,.335,.637,.834]][lod]
 const lip=rim[rim.length-1]
 const n=Math.ceil((pitch-lip*2)/[1.161,1.819,2.945][lod])
 const out=[]
 for(let i=Math.floor(min/pitch);i<=Math.floor(max/pitch);i++){
    const base=i*pitch
    for(const x of rim)out.push(base+x)
    for(let k=1;k<n;k++)out.push(base+lip+(pitch-lip*2)*k/n)
    for(let j=rim.length-1;j>0;j--)out.push(base+pitch-rim[j])
 }
 return out
}
function clip(poly,k,edge,sign){
 const result=[]
 let prev=poly[poly.length-1]
 for(const node of poly){
    const a=(prev[k]-edge)*sign,b=(node[k]-edge)*sign
    if((a<0)!==(b<0)){
       const span=a/(a-b),v=[edge,edge]
       v[1-k]=mix(prev[1-k],node[1-k],span)
       result.push(v)
    }
    if(b>=0)result.push(node)
    prev=node
 }
 return result
}
function grid(area,create,faces){
 const pitch=[.788,1.253,2.174][area.lod]
 const nx=Math.ceil(area.w/pitch),nz=Math.ceil(area.d/pitch)
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const v=create(area.x0+area.w*i/nx,area.z0+area.d*j/nz)
    if(!i||!j)continue
    const a=v-nx-2,b=a+1,c=v-1
    if((i+j)%2)faces.push(a,c,b, b,c,v)
    else faces.push(a,c,v, a,v,b)
 }
}
function contours(area,create,faces,heights){
 const {x0,z0,x1,z1,lod,ground}=area
 const box=[area.field(x0,z0),area.field(x0,z1),area.field(x1,z0),area.field(x1,z1)]
 const xs=cuts(Math.min(...box.map(f=>f.u))-2.,Math.max(...box.map(f=>f.u))+2.,12.48,lod)
 const zs=cuts(Math.min(...box.map(f=>f.v))-.74,Math.max(...box.map(f=>f.v))+.74,18.24,lod)
 const nodes=[],w=xs.length,edges=new Map()
 for(const v of zs)for(const u of xs){
    const point=area.fromRows(u,v)
    const [x,z]=point
    point.flag=(x<x0?1:x>x1?2:0)|(z<z0?4:z>z1?8:0)
    point.id=-1;nodes.push(point)
 }
 function point(v){
    if(v.id>=0)return v.id
    if(v.id===-1)return v.id=create(v[0],v[1])
    const key=Math.round(v[0]*1e5)+'/'+Math.round(v[1]*1e5)
    let i=edges.get(key)
    if(i===undefined){i=create(v[0],v[1]);edges.set(key,i)}
    return i
 }
 for(let j=1;j<zs.length;j++)for(let i=1;i<w;i++){
    if(!ground&&Math.abs(wrap((xs[i-1]+xs[i])*.5,12.48)-6.24)<5.407&&
       Math.abs(wrap((zs[j-1]+zs[j])*.5,18.24)-9.12)<8.285)continue
    const t=j*w+i,A=nodes[t-w-1],B=nodes[t-1],C=nodes[t],D=nodes[t-w]
    if(A.flag&B.flag&C.flag&D.flag)continue
    const mask=A.flag|B.flag|C.flag|D.flag
    if(!mask){
       const a=point(A),b=point(B),c=point(C),d=point(D)
       const spacing=Math.max(xs[i]-xs[i-1],zs[j]-zs[j-1])
       let first=(i+j)%2
       if(spacing<1.||area.masked){
          const ref=2.*area.surface((A[0]+C[0])*.5,(A[1]+C[1])*.5)
          first=Math.abs(heights[3*a+1]+heights[3*c+1]-ref)<Math.abs(heights[3*b+1]+heights[3*d+1]-ref)
       }
       if(first)faces.push(a,b,c, a,c,d)
       else faces.push(a,b,d, d,b,c)
       continue
    }
    let p=[A,B,C,D]
    if(mask&1)p=clip(p,0,x0,1)
    if(mask&2)p=clip(p,0,x1,-1)
    if(mask&4)p=clip(p,1,z0,1)
    if(mask&8)p=clip(p,1,z1,-1)
    if(p.length<3)continue
    const first=point(p[0])
    for(let q=2;q<p.length;q++){
       const b=point(p[q-1]),c=point(p[q])
       if(first!==b&&first!==c&&b!==c)faces.push(first,b,c)
    }
 }
}
export function soilMesh(area){
 const rice=area.kind==='paddy',pruned=!area.ground
 if(!rice&&pruned)return null
 const positions=[],tints=[],uv=[],faces=[]
 const forest=area.kind==='wood',edges=[[],[],[],[]]
 function vertex(x,z){
    const grade=area.grade(x,z)
    const bank=rice?area.field(x,z):null
    const m=area.weight(x,z)
    let h=bank?bank.dy*m:0
    if(pruned)h=h-.016*(1.-ramp(0,.083,h))+.0013
    const base=bank?riceBed(area,x,z,bank):grassBed(area.patch(x,z),forest)
    const sand=blend([.249,.178,.089],[.361,.299,.181],noise(x*.967,z*.482,area.seed+827))
    const c=blend(sand,base,.053+.947*m)
    const light=.928+.142*noise(x*1.106,z*.973,area.seed+273)
    const id=positions.length/3
    positions.push(x-area.x,grade+h,z-area.z)
    tints.push(clamp(c[0]*light)*255,clamp(c[1]*light)*255,clamp(c[2]*light)*255)
    uv.push(x*.4,z*.4)
    if(!pruned){
       if(Math.abs(x-area.x0)<1e-6)edges[0].push(id)
       if(Math.abs(z-area.z1)<1e-6)edges[1].push(id)
       if(Math.abs(x-area.x1)<1e-6)edges[2].push(id)
       if(Math.abs(z-area.z0)<1e-6)edges[3].push(id)
    }
    return id
 }
 if(rice)contours(area,vertex,faces,positions)
 else grid(area,vertex,faces)
 if(!faces.length)return null
 // A short, independently-normaled lip closes the sub-pixel crack between
 // two terrain resolutions. It has no effect on the surface query.
 for(let k=0;k<4;k++){
    const column=k%2?0:2,sign=k<2?1:-1
    const nodes=edges[k]
    nodes.sort((a,b)=>sign*(positions[a*3+column]-positions[b*3+column]))
    let u=-1
    for(const id of nodes){
       const first=positions.length/3,j=id*3
       for(const dy of [0,-.29]){
         positions.push(positions[j],positions[j+1]+dy,positions[j+2])
         tints.push(tints[j],tints[j+1],tints[j+2])
         uv.push(uv[id*2],uv[id*2+1])
       }
       if(u>=0)faces.push(u,u+1,first,first,u+1,first+1)
       u=first
    }
 }
 const g=new T.BufferGeometry()
 g.name='ecology/terrain/'+area.kind
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(tints,3,true))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
export function tileSurface(b,area){
 const g=soilMesh(area)
 if(g)b.put(g,area.x,0,area.z,1,1,1,0xffffff,soilSurface())
 return g
}
