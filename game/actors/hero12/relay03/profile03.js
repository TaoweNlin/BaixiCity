import {orbitDepth,frontalFit,opticalCells,rimLashes} from './optics03.js'
import {fitted} from './profile-fit03.js'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {lidFit} from './lid-fit03.js'
import {BufferAttribute,Vector3} from 'three'
import {curves} from '@arcforge2/animation'
import {lerp,smoothstep as ramp,clamp} from '@arcforge2/core'

// Right-facing 05 profile at 1.975 mm per image pixel. The detailed
// left-facing drawing resolves the curve between successive 05 samples.
// Each station is [rest height, silhouette depth, cheek depth, falloff].
const stations=curves([
 [1543.25,119.65,119,10],[1543.55,121.53,121,11],[1544,123.02,122,11],
 [1545.31,124.67,123,11.5],[1546.91,125.53,124,12],[1549,126.08,124.5,12.6],
 [1553.04,126.71,125.4,13.6],[1556.59,127.27,126,14],[1559.43,127.94,126.5,14.8],
 [1562.42,128.96,127,15.3],[1565.50,130.39,127.1,15.4],[1568.64,132.66,127.5,15],
 [1571.28,134.64,128.1,14.6],[1573.11,135.57,128.51,14.7],[1576.1,136.12,128.9,14.7],
 [1578.98,136.31,129.17,14.5],[1580.38,136.95,129.4,14.4],
 [1581.40,138.56,129.61,14.4],[1582.81,141.15,129.94,14.2],
 [1584.63,143.17,130.63,13.9],[1586.5,144.2,131.53,13.5],
 [1589.33,144.48,133.22,12.7],[1592.12,144.92,134.81,11.9],
 [1594.48,145.8,135.81,11.5],[1597.29,147.42,136.56,11.3],
 [1600.7,150.15,137.35,11.1],[1604.63,153.23,137.81,10.7],
 [1608,155.62,138.24,10.32],[1609.87,156.51,138.48,10],
 [1611.26,156.88,138.63,9.89],[1612.43,156.64,138.73,9.99],
 [1613.81,155.2,138.82,10.13],[1615.84,152.04,138.92,10.3],
 [1619.55,147.46,139,10.76],[1624.08,143.4,138.84,10.93],
 [1628.8,140.77,138.6,11.7],[1633,139.16,138.3,12.1],
 [1637.25,138.47,138.1,12.6],[1641.6,138.45,138.06,12.6],
 [1646.36,139.14,138.69,12.4],[1650.49,139.94,139.04,12.1]
])
const bell=t=>Math.exp(-t*t)
function faceDepth(x,y){
 const [z,base,r]=stations(y)
 return base+(z-base)*bell(x/r)-x*x/(y>1594?214:194)
}
const V=(...a)=>new Vector3(...a)
const from=(attr,i)=>V().fromBufferAttribute(attr,i).multiplyScalar(1000)
const v3=(a,i,v)=>a.setXYZ(i,v.x*.001,v.y*.001,v.z*.001)
function fairPoint(p){
 const {x,y,z}=p,u=Math.abs(x)
 if(z<94||y<1552.9||y>1649||u>35)return p
 const d=faceDepth(x,y)
 const nose=ramp(1594,1615,y)
 const taper=ramp(35-22*nose,17.9-12*nose,u)
 const gate=ramp(104,122,z)*ramp(1649,1641,y)*ramp(1552.98,1562.15,y)
 p.z=lerp(z,d,taper*gate)
 return p
}
// Keep pigment, skinning and the six expression deltas tied to the
// reconstructed surface. The eyelids and their boundary stay untouched.
function inherit(face,fields,i,source,position){
 const at=fields[0].length/3
 fields.forEach((out,n)=>{
    const a=n===0?face.attributes.position:n===1?face.attributes.normal:n===2?face.attributes.color:
      n===3?face.attributes.skinIndex:n===4?face.attributes.skinWeight:face.morphAttributes.position[n-5]
    if(n===0)out.push(position.x*.001,position.y*.001,position.z*.001)
    else if(n===1)out.push(0,0,0)
    else if(n===3)out.push(5,0,0,0)
    else if(n===4)out.push(255,0,0,0)
    else for(let c=0;c<3;c++){
       let value=0
       for(const [j,t] of source)value+=t*a.array[j*3+c]
       out.push(value)
    }
 })
 return at
}
function topology(face){
 const a=face.attributes,old=[a.position,a.normal,a.color,a.skinIndex,a.skinWeight,...face.morphAttributes.position]
 if(a.position.count!==9998||old.length!==11)throw Error('Unexpected Qinglan head topology')
 const fields=old.map(attr=>Array.from(attr.array))
 const count=a.position.count,drop=new Set(),cells=[],tri=[]
 const add=(sample,coord)=>inherit(face,fields,null,sample,coord)
 const get=i=>V(...fields[0].slice(i*3,i*3+3)).multiplyScalar(1000)
 const set=(i,p)=>{fields[0][3*i]=p.x*.001;fields[0][3*i+1]=p.y*.001;fields[0][3*i+2]=p.z*.001}
 const quads={bridge:[],mouth:[],chin:[],crown:[]}
 function quad(tag,a,b,c,d){
    const ac=get(a).distanceToSquared(get(c)),bd=get(b).distanceToSquared(get(d))
    if(ac<=bd)cells.push(a,b,c,a,c,d)
    else cells.push(a,b,d,b,c,d)
    quads[tag].push([a,b,c,d])
 }
 for(let i=0;i<count;i++)set(i,fairPoint(get(i)))
 // Bridge and tip. Space the stations by arc length over the tip instead
 // of piling the change of direction onto one pair of vertex rows.
 const yRows=[1642.38,1638.52,1634.6,1630.85,1627.26,1624.08,1621.25,1618.5,
   1615.84,1613.81,1612.43,1611.26,1609.87,1608,1605.62,1603.42,1601.3,
   1599.1,1596.8,1594.26]
 const nose=[]
 for(let k=0;k<20;k++){
   const first=k<9?2220+k*76:2904+(k-9)*126
   const cols=k<9?76:126
   const row=[]
   for(let j=-4;j<=4;j++){
     const i=first+(j<0?cols+j:j)
     if(k===0||k===19||Math.abs(j)===4)row.push(i)
     else{
       drop.add(i)
       const p=get(i),u=j*.25
       const side=get(first+(j>=0?4:cols-4))
       p.x=Math.abs(side.x)*u*(.8+.2*u*u)
       p.y=lerp(yRows[k],side.y,.92*Math.abs(u)**2.5)
       p.z=faceDepth(p.x,p.y)
       row.push(add([[i,1]],p))
     }
   }
   nose.push(row)
 }
 for(let k=0;k<19;k++)for(let j=0;j<8;j++)quad('bridge',nose[k][j],nose[k+1][j],nose[k+1][j+1],nose[k][j+1])
 // Ten old lip rings went into a folded slit. Build closed, evenly spaced
 // circumoral loops and a regular 33 x 12 patch across the soft lip roll.
 for(let i=7160;i<8150;i++)if(i<7970||i>=8060)drop.add(i)
 const w=33,h=12,idx=(x,y)=>y*(w+1)+x
 const boundary=[]
 for(let i=0;i<w;i++)boundary.push(idx(i,0))
 for(let i=0;i<h;i++)boundary.push(idx(w,i))
 for(let i=w;i>0;i--)boundary.push(idx(i,h))
 for(let i=h;i>0;i--)boundary.push(idx(0,i))
 const centreline=x=>1580.63+2.13*Math.pow(Math.abs(x)/17,2.12)
 const grid=[]
 for(let j=0;j<=h;j++)for(let k=0;k<=w;k++){
   const u=2*k/w-1,v=1-2*j/h
   const x=17.4*u*(1-.065*v*v),y=centreline(x)+v*(4.25-.94*u*u)
   const near=Math.round(23+Math.asin(u)*14.32)
   const i=7160+(v>=0?near:(91-near+90)%90)
   const pos=V(x,y,faceDepth(x,y))
   const at=add([[i,1]],pos)
   for(let c=0;c<3;c++)fields[2][at*3+c]=[.977,.774,.701][c]
   grid.push(at)
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)quad('mouth',grid[idx(x,y)],grid[idx(x,y+1)],grid[idx(x+1,y+1)],grid[idx(x+1,y)])
 const countLip=boundary.length
 let ring=boundary.map(id=>grid[id])
 for(let n=1;n<=6;n++){
   const next=[]
   for(let k=0;k<countLip;k++){
      const slot=(k+8)%countLip
      const outer=7970+slot
      const t=n/6
      const p=get(grid[boundary[k]]).lerp(get(outer),t)
      p.z=lerp(faceDepth(p.x,p.y),p.z,t**3)
      const at=n===6?outer:add([[7160+slot,1-t],[outer,t]],p)
      next.push(at)
   }
   for(let k=0;k<countLip;k++){
      const q=(k+1)%countLip
      quad('mouth',ring[k],ring[q],next[q],next[k])
   }
   ring=next
 }
 // The apex on the original scalp was a collapsed ring with coincident
 // vertices. Both poles use continuous disk patches with no triangle fan.
 for(let j=6530;j<7160;j++)drop.add(j)
 for(let j=0;j<126;j++)drop.add(j)
 // Fair the quantized rim before mapping the two front corner cells.
 for(let pass=0;pass<3;pass++){
   const pts=Array.from({length:126},(_,k)=>get(6404+k))
   for(let k=0;k<126;k++){
     const p=pts[k].clone().multiplyScalar(.5)
     p.addScaledVector(pts[(k+125)%126],.25).addScaledVector(pts[(k+1)%126],.25)
     set(6404+k,p)
   }
 }
 const W=32,H=31,cell=(i,j)=>i+(W+1)*j,arc=[]
 for(let i=0;i<W;i++)arc.push(cell(i,0))
 for(let i=0;i<H;i++)arc.push(cell(W,i))
 for(let i=W;i>0;i--)arc.push(cell(i,H))
 for(let i=H;i>0;i--)arc.push(cell(0,i))
 const total=(W+1)*(H+1),x=new Float64Array(total),z=new Float64Array(total)
 for(let k=0;k<126;k++){
   const j=arc[(k+16)%126],t=2*Math.PI*k/126
   x[j]=Math.sin(t);z[j]=Math.cos(t)
 }
 for(let iteration=0;iteration<112;iteration++)for(let j=1;j<H;j++)for(let i=1;i<W;i++){
    const n=cell(i,j)
    for(const f of [x,z])f[n]+=1.774*((f[n+1]+f[n-1]+f[n+1+W]+f[n-1-W])*.25-f[n])
 }
 function fillPole(begin,top){
   const disk=[]
   for(let k=0;k<126;k++)disk[arc[(k+16)%126]]=begin+k
   const tip=get(begin),back=get(begin+63)
   for(let k=0;k<total;k++)if(!disk[k]){
     const t=Math.atan2(x[k],z[k]),u=(t/(2*Math.PI)+1)*126
     const a=Math.floor(u)%126,b=(a+1)%126,v=u-Math.floor(u)
     const rim=get(begin+a).lerp(get(begin+b),v)
     const r=Math.min(1,Math.hypot(x[k],z[k]))
     const height=1543.25+(tip.y-1543.25)*r*r
     const front=stations(height)[0]+(tip.z-126.71)*r**4
     const rear=119.65-r*(14.95+(119.65-14.95-back.z)*r)
     const p=top?V(rim.x*r,lerp(1802.34,rim.y,r*r),lerp(20,rim.z,r)):
           V(rim.x*r,lerp(1543.25,rim.y,r*r),lerp(rear,front,(rim.z-back.z)/(tip.z-back.z)))
     disk[k]=add([[begin+a,1-v],[begin+b,v]],p)
   }
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const a=disk[cell(i,j)],b=disk[cell(i,j+1)],c=disk[cell(i+1,j+1)],d=disk[cell(i+1,j)]
      if(top)quad('crown',a,d,c,b)
      else quad('chin',a,b,c,d)
   }
 }
 fillPole(6404,false)
 fillPole(126,true)
 const inside=new Set()
 for(let k=0;k<20;k++)for(let j=-4;j<=4;j++){
   const at=k<9?2220+k*76:2904+(k-9)*126
   inside.add(at+(j<0?j+(k<9?76:126):j))
 }
 const ix=face.index.array
 for(let k=0;k<ix.length;k+=3){
   const i=ix[k],j=ix[k+1],l=ix[k+2]
   if(drop.has(i)||drop.has(j)||drop.has(l))continue
   if(inside.has(i)&&inside.has(j)&&inside.has(l))continue
   tri.push(i,j,l)
 }
 quads.base=[]
 for(let k=0;k<tri.length;k+=6){
   const i=tri[k],j=tri[k+1],l=tri[k+2]
   if(i!==tri[k+3]||l!==tri[k+4])throw Error('Lost paired head face')
   quads.base.push([i,j,l,tri[k+5]])
 }
 // Fair the two lateral planes of the jaw across their rim, with both
 // the reference contour and the lower lip fixed.
 const adj=new Map()
 for(const cells of Object.values(quads))for(const f of cells)for(let k=0;k<4;k++){
   const i=f[k]
   if(!adj.has(i))adj.set(i,[])
   adj.get(i).push(f[(k+1)%4])
 }
 const fair=[]
 for(const [i,neighbours] of adj){
   const q=get(i),d=Math.abs(q.x)
   const a=.54*ramp(4,14,d)*ramp(50,32,d)*ramp(1545,1551,q.y)*ramp(1575,1566,q.y)*ramp(87,112,q.z)
   if(a>0)fair.push([i,neighbours,a])
 }
 for(let t=0;t<19;t++){
   const points=[]
   for(const [i,neighbours,a] of fair){
     const current=get(i),mean=V()
     let weight=0
     for(const j of neighbours){
       const other=get(j),u=1/Math.max(.5,other.distanceTo(current))
       mean.addScaledVector(other,u)
       weight+=u
     }
     points.push([i,current.lerp(mean.multiplyScalar(1/weight),a)])
   }
   for(const [i,p] of points)set(i,p)
 }
 // Residual from the two higher resolution profiles, registered on the
 // same vertical eye-to-chin span. Fade it out before the socket rims.
 const residual=curves([[1543,1.8],[1545.32,1.48],[1549,2.11],[1553.04,2.13],[1559.43,2.28],
   [1563.3,2.08],[1568.64,1.79],[1571.28,1.97],[1575,1.49],[1577.34,1.57],
   [1578,1.71],[1578.98,2.45],[1580.38,4.15],[1581.4,4.18],[1582.81,3.15],
   [1584.63,2.17],[1586.5,1.28],[1589.33,1.12],[1592.12,1.16],[1597.3,1.61],
   [1604.63,1.48],[1608,.84],[1610,.34],[1612,.08],[1613.81,-.52],
   [1615.84,-1.21],[1619.55,-1.91],[1624,-2.33],[1628.8,-2.24],[1633,-1.52],[1640,.04],[1646,0]])
 for(let i=0;i<fields[0].length/3;i++){
   const p=get(i),{x,y,z}=p
   if(y>1646||z<50)continue
   p.z+=residual(y)[0]*ramp(83,119,z)*bell(x/(17.4-6.9*ramp(1586,1614,y)))
   p.y-=2.97*ramp(117,84,z)*ramp(50,77,z)*ramp(1561,1549,y)*bell(x/24)
   set(i,p)
 }
 for(const [k,...values] of lidFit)for(const side of [-1,1]){
   const i=(side<0?8186:9110)+k
   for(let c=0;c<6;c++)fields[6+(c>=3?1:0)][3*i+c%3]+=1e-7*values[c]*(c%3===0?side:1)
 }
 tri.push(...cells)
 // The old view offsets move a whole mouth by 9 mm relative to the
 // muzzle. Damp them through the cheeks. Keep the eye and blink targets.
 for(let i=0;i<fields[0].length/3;i++){
   const {x,y,z}=get(i)
   if(y>1620||z<50)continue
   const t=ramp(50,108,z)*ramp(1620,1603,y)*ramp(58,24,Math.abs(x))
   for(let n=8;n<11;n++)for(let c=0;c<3;c++)fields[n][3*i+c]*=1-t
   const zone=ramp(26,17,Math.abs(x))*ramp(1568,1575,y)*ramp(1597,1592,y)*ramp(108,122,z)
   const colour=bell((y-centreline(x)+.28)/3.35)*bell(x/14.66)
   for(let c=0;c<3;c++)fields[2][3*i+c]=lerp(fields[2][3*i+c],[.977,.774,.701][c]-[.013,.126,.103][c]*colour,zone)
 }
 const used=[...new Set(tri)].sort((a,b)=>a-b)
 const remap=[];used.forEach((i,j)=>remap[i]=j)
 const attrs=old.map((attr,k)=>{
    const size=attr.itemSize,arr=new attr.array.constructor(used.length*size)
    for(let j=0;j<used.length;j++)for(let c=0;c<size;c++)arr[j*size+c]=fields[k][used[j]*size+c]
    const out=new BufferAttribute(arr,size,attr.normalized)
    out.name=attr.name
    return out
 })
 const names=['position','normal','color','skinIndex','skinWeight']
 names.forEach((s,k)=>face.setAttribute(s,attrs[k]))
 face.setIndex(tri.map(i=>remap[i]))
 face.morphAttributes.position=attrs.slice(5)
 face.userData.faceloops=Object.fromEntries(Object.entries(quads).map(([key,list])=>[key,list.map(ids=>ids.map(id=>remap[id]))]))
 // Register the smooth surface and the same yaw offsets before sampling
 // the ink. The atlas is sparse and independent of the runtime rig.
 const keys=[attrs[0],...face.morphAttributes.position.slice(3)]
 for(let n=0;n<fitted.length;n++){
   const a=keys[n].array
   const data=unzlibSync(Uint8Array.from(atob(fitted[n]),c=>c.charCodeAt(0)))
   const v=new DataView(data.buffer,data.byteOffset,data.byteLength)
   for(let k=0;k<data.length;k+=8){
      const i=v.getUint16(k,true)
      for(let c=0;c<3;c++)a[i*3+c]+=v.getInt16(k+2+2*c,true)*.000005
   }
 }
 face.computeVertexNormals()
 face.computeBoundingSphere()
}

function depthSampler(face){
 const {position:p}=face.attributes,tri=face.index.array
 const list=[]
 for(let i=0;i<tri.length;i+=3){
    const a=from(p,tri[i])
    if(Math.abs(a.x)>37||a.y<1571||a.y>1596||a.z<107)continue
    const b=from(p,tri[i+1]).sub(a),c=from(p,tri[i+2]).sub(a)
    const det=b.x*c.y-c.x*b.y
    if(det>1e-8)list.push({a,b,c,det})
 }
 return (x,y)=>{
    let z=-Infinity
    for(const {a,b,c,det} of list){
       const u=((x-a.x)*c.y-(y-a.y)*c.x)/det
       const v=(b.x*(y-a.y)-b.y*(x-a.x))/det
       if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)z=Math.max(z,a.z+b.z*u+c.z*v)
    }
    return isFinite(z)?z:faceDepth(x,y)
 }
}
export function refineProfile(face,ink){
 topology(face)
 orbitDepth(face,ink)
 const depth=depthSampler(face),p=ink.attributes.position
 // Make the mouth out of two shallow, tapered strips that sit on the
 // skin. Both use the real indexed triangles, including at profile yaw.
 const {color,skinIndex,skinWeight}=ink.attributes
 const index=ink.index.array,ix=[]
 for(let k=0;k<index.length;k+=3)if(index[k]<18826)ix.push(index[k],index[k+1],index[k+2])
 function ribbon(start,w,h,glint){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const k=start+j*w+i,u=2*i/(w-1)-1,v=2*j/(h-1)-1,a=Math.abs(u)
     const taper=Math.sqrt(Math.max(.004,1-a**36))
     const tint=ramp(.04,.94,a),edge=(.18+.526*tint)*taper
     const x=glint?1.3+1.82*u:17.86*u
     const y=glint?1575.94+.28*v*Math.sqrt(Math.max(.003,1-u*u)):1579.34+2.9*a**2.83+v*edge
     const z=depth(x,y)+.312
     v3(p,k,V(x,y,z))
     if(glint)color.setXYZ(k,1,.925,.832)
     else color.setXYZ(k,.813-.704*tint,.284-.261*tint,.25-.216*tint)
     skinIndex.setXYZW(k,5,0,0,0)
     skinWeight.setXYZW(k,1,0,0,0)
     for(let n=0;n<6;n++){
       const ox=n!==5||glint?0:14.26*u
       const oy=n!==5||glint?0:-.57*a*a
       const oz=ox?depth(x+ox,y+oy)-depth(x,y):0
       ink.morphAttributes.position[n].setXYZ(k,.001*ox,.001*oy,.001*oz)
     }
     if(j&&i)ix.push(k-w-1,k-w,k,k-w-1,k,k-1)
   }
 }
 ribbon(18826,88,6,false)
 ribbon(19354,24,4,true)
 ink.setIndex(ix)
 frontalFit(face,ink)
 rimLashes(face,ink)
 opticalCells(ink)
 ink.computeVertexNormals()
}
