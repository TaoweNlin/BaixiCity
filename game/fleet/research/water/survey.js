import * as T from 'three'
import {surveyLayout} from './bathymetry.js'

const {domains,head,cells,side,atlasWidth,records}=surveyLayout
const {min,max,abs,ceil,floor,round,sqrt}=Math
const span=side*side,cols=floor(atlasWidth/side)
const clamp=(u,l,h)=>min(h,max(l,u))
const pier=256,insidePier=257
// Project a water-plane cut, retaining its exact distance and the material
// that produced it. Restrict work to a few metres either side of wet lines.
// The cell at index 16 of one page must equal index 0 of the next page.
function contour(grid,d,water,river,kind,ax,az,bx,bz,nx,nz){
 const A=(ax-d.x)/d.pitch,C=(az-d.z)/d.pitch
 const B=(bx-d.x)/d.pitch,D=(bz-d.z)/d.pitch
 const u=B-A,v=D-C,r=d.pitch>1?4.6:2.35/d.pitch+1,rr=r*r
 const inv=1/max(1e-12,u*u+v*v)
 const x0=ceil(min(A,B)-r),x1=floor(max(A,B)+r)
 const z0=ceil(min(C,D)-r),z1=floor(max(C,D)+r)
 const left=max(0,ceil(x0/cells)-1),right=min(d.w-1,floor(x1/cells))
 const top=max(0,ceil(z0/cells)-1),last=min(d.h-1,floor(z1/cells))
 for(let j=top;j<=last;j++)for(let i=left;i<=right;i++){
   const ox=i*cells,oz=j*cells
   const lo=max(z0,oz),hi=min(z1,oz+cells)
   const a=max(x0,ox),b=min(x1,ox+cells)
   const index=d.start+j*d.w+i
   let page=grid[index]
   // A segment enclosing a concave rock must not bleed into an adjacent
   // page just because its AABB overlaps the other contour.
   for(let z=lo;z<=hi;z++){
     const h=z-C,q=h*v
     for(let x=a,k=(z-oz)*side+a-ox;x<=b;x++,k++){
       const w=x-A,t=min(1,max(0,(w*u+q)*inv))
       const dx=w-u*t,dz=h-v*t
       const dd=dx*dx+dz*dz
       if(dd>rr)continue
       if(!page){
         page=grid[index]={water,river,d,dist:new Float32Array(span).fill(Infinity),
               elevation:new Float32Array(span).fill(-Infinity),material:new Uint16Array(span)}
       }
       if(dd>=page.dist[k])continue
       page.dist[k]=dd
       // A shaft has no exposed horizontal terrain top. Use its
       // outward section normal to sign the distance on the dry side.
       page.material[k]=kind===pier&&dx*nx+dz*nz<0?insidePier:kind
     }
   }
 }
}

// Resolve folded terrain and overlapping rock faces from above on the
// same lattice as the cut. No ray queries or per-pixel triangle loops.
function altitude(grid,d,ax,ay,az,bx,by,bz,cx,cy,cz){
 ax=(ax-d.x)/d.pitch;az=(az-d.z)/d.pitch
 bx=(bx-d.x)/d.pitch;bz=(bz-d.z)/d.pitch
 cx=(cx-d.x)/d.pitch;cz=(cz-d.z)/d.pitch
 const xb=bx-ax,zb=bz-az,xc=cx-ax,zc=cz-az
 const det=xb*zc-zb*xc
 if(abs(det)<1e-9)return
 const inv=1/det
 const x0=ceil(min(ax,bx,cx)),x1=floor(max(ax,bx,cx))
 const z0=ceil(min(az,bz,cz)),z1=floor(max(az,bz,cz))
 if(x0>x1||z0>z1)return
 const left=max(0,ceil(x0/cells)-1),right=min(d.w-1,floor(x1/cells))
 const top=max(0,ceil(z0/cells)-1),last=min(d.h-1,floor(z1/cells))
 for(let j=top;j<=last;j++)for(let i=left;i<=right;i++){
   const tile=grid[d.start+j*d.w+i]
   if(!tile)continue
   const elevation=tile.elevation
   const ox=i*cells,oz=j*cells
   const lo=max(z0,oz),hi=min(z1,oz+cells)
   const a=max(x0,ox),b=min(x1,ox+cells)
   for(let z=lo;z<=hi;z++){
     const dz=z-az
     for(let x=a,k=(z-oz)*side+a-ox;x<=b;x++,k++){
       const dx=x-ax
       const u=(dx*zc-dz*xc)*inv,v=(dz*xb-dx*zb)*inv
       if(u<-.00001||v<-.00001||u+v>1.00001)continue
       elevation[k]=max(elevation[k],ay+u*(by-ay)+v*(cy-ay))
     }
   }
 }
}

function encode(grid,stats){
 let count=0
 for(const page of grid)if(page)count++
 if(count>cols*256)throw Error('Coastal page budget exceeded')
 const height=head+ceil(count/cols)*side
 const bytes=new Uint8Array(atlasWidth*height*4)
 let n=0
 for(let index=0;index<grid.length;index++){
   const page=grid[index]
   if(!page)continue
   const {d,water,river,material,dist,elevation}=page
   const i=n%cols,j=floor(n/cols)
   const key=index*4
   bytes[key]=i;bytes[key+1]=j;bytes[key+2]=river?2:1;bytes[key+3]=round(-water*50)
   for(let z=0;z<side;z++){
     let p=((j*side+z+head)*atlasWidth+i*side)*4
     for(let x=0,k=z*side;x<side;x++,k++,p+=4){
       const gap=sqrt(dist[k])*d.pitch
       if(!Number.isFinite(gap)){bytes[p]=255;bytes[p+1]=255;continue}
       const type=material[k],y=elevation[k]
       // 255 signals that there is no shallow horizontal footing here.
       const height=Number.isFinite(y)?-y:type>=pier?4:gap*.395
       bytes[p]=clamp(round(32+64*height),0,255)
       bytes[p+1]=clamp(round(64+(type===insidePier||y>0?-48:48)*gap/max(d.pitch,1)),0,255)
       bytes[p+2]=type>=pier?0:type;bytes[p+3]=type>=pier?255:0
     }
   }
   n++
   stats.pagesByStep[d.pitch]++
 }
 const map=new T.DataTexture(bytes,atlasWidth,height)
 map.name='白汐湾 · 分页水深与入水剖面'
 map.minFilter=map.magFilter=T.LinearFilter
 map.generateMipmaps=false;map.needsUpdate=true
 map.userData.sections={...stats,pages:count,bytes:bytes.length}
 return map
}

// Intersect the exact transformed render triangles, not the broader
// collision prisms or bounding rectangles of an elevated pier deck.
export function createBedSurvey(){
 const grid=new Array(records)
 const relief=[]
 const stats={segments:0,rocks:0,supports:0,pagesByStep:{0.25:0,1:0,4:0}}
 const instance=new T.Matrix4(),model=new T.Matrix4()
 function mesh(g,M,mode,d,water,river,range){
   const solid=mode==='pier'
   if(!g.boundingBox)g.computeBoundingBox()
   const {min:lo,max:hi}=g.boundingBox
   const m=M.elements
   const low=m[13]-water+min(m[1]*lo.x,m[1]*hi.x)+min(m[5]*lo.y,m[5]*hi.y)+min(m[9]*lo.z,m[9]*hi.z)
   const high=m[13]-water+max(m[1]*lo.x,m[1]*hi.x)+max(m[5]*lo.y,m[5]*hi.y)+max(m[9]*lo.z,m[9]*hi.z)
   if(low>.01||high< -3.45&&!range?.at)return
   const attr=g.attributes.position,f=g.attributes.finish
   const idx=g.index?.array,L=range?.end??idx?.length??attr.count
   const at=range?.at
   const P=attr.array
   // The common, upright transforms need only three multiply-adds for
   // the height test. Skip all land and fully submerged support faces.
   const upright=m[1]===0&&m[9]===0
   const level=m[13]-water
   const markers=mode==='shore'&&f
   const tri=[]
   for(let i=range?.start??0;i<L;i+=3){
     const a=idx?idx[i]*3:i*3,b=idx?idx[i+1]*3:a+3,c=idx?idx[i+2]*3:a+6
     const ay=P[a+1]*m[5]+level+(upright?0:P[a]*m[1]+P[a+2]*m[9])+(at?water-at(P[a]):0)
     const by=P[b+1]*m[5]+level+(upright?0:P[b]*m[1]+P[b+2]*m[9])+(at?water-at(P[b]):0)
     const cy=P[c+1]*m[5]+level+(upright?0:P[c]*m[1]+P[c+2]*m[9])+(at?water-at(P[c]):0)
     const above=min(ay,by,cy),below=max(ay,by,cy)
     if(above>(solid?0:.46)||below< -3.45)continue
     const channel=markers?f.array[a/3*4+2]:0
     if(channel>4.5)continue
     const ax=P[a]*m[0]+P[a+1]*m[4]+P[a+2]*m[8]+m[12]
     const az=P[a]*m[2]+P[a+1]*m[6]+P[a+2]*m[10]+m[14]
     const bx=P[b]*m[0]+P[b+1]*m[4]+P[b+2]*m[8]+m[12]
     const bz=P[b]*m[2]+P[b+1]*m[6]+P[b+2]*m[10]+m[14]
     const cx=P[c]*m[0]+P[c+1]*m[4]+P[c+2]*m[8]+m[12]
     const cz=P[c]*m[2]+P[c+1]*m[6]+P[c+2]*m[10]+m[14]
     // At high water the large caisson is wholly submerged below the
     // narrower shaft. Preserve its upward-facing cap as an actual shelf.
     if(!solid||(below<-.001&&(bz-az)*(cx-ax)-(bx-ax)*(cz-az)>.0001))
        tri.push(ax,ay,az,bx,by,bz,cx,cy,cz)
     // Keep the precise surveyed beach profile under its independent
     // 1-D swash curve; it contributes a floor to adjacent outcrops.
     if(above>=0||below<0||channel>3.5)continue
     let x,z,u,v
     if((ay<0)===(by<0)){
       const t=cy/(cy-ay),w=cy/(cy-by)
       x=cx+t*(ax-cx);z=cz+t*(az-cz);u=cx+w*(bx-cx);v=cz+w*(bz-cz)
     }else if((ay<0)===(cy<0)){
       const t=by/(by-ay),w=by/(by-cy)
       x=bx+t*(ax-bx);z=bz+t*(az-bz);u=bx+w*(cx-bx);v=bz+w*(cz-bz)
     }else{
       const t=ay/(ay-by),w=ay/(ay-cy)
       x=ax+t*(bx-ax);z=az+t*(bz-az);u=ax+w*(cx-ax);v=az+w*(cz-az)
     }
     if((x-u)**2+(z-v)**2<1e-9)continue
     let type=0,nx=0,nz=0
     if(solid){
       type=pier;stats.supports++
       nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay)
       nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
     }
     else if(channel>.5){type=255;stats.rocks++}
     else{
       const steepness=(below-above)/max(.1,sqrt(max((bx-ax)**2+(bz-az)**2,(cx-ax)**2+(cz-az)**2,(cx-bx)**2+(cz-bz)**2)))
       type=round(clamp(37+229*steepness,38,185))
     }
     const datum=at?at((x+u)*.5):water
     contour(grid,d,datum,river,type,x,z,u,v,nx,nz)
     if(d===domains[1]&&max(x,u)>-1027&&min(x,u)<1027)contour(grid,domains[0],datum,river,type,x,z,u,v,nx,nz)
     stats.segments++
   }
   if(tri.length)relief.push({d,tri})
 }
 function add(root,{mode='shore',step=0,water=-.86,river=false,filter,range}={}){
   root.updateWorldMatrix(true,true)
   const domain=domains[step]
   root.traverse(o=>{
     if(!o.isMesh||filter&&!filter(o))return
     if(o.isInstancedMesh){
       for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,instance);model.multiplyMatrices(o.matrixWorld,instance)
          mesh(o.geometry,model,mode,domain,water,river)
       }
     }else mesh(o.geometry,o.matrixWorld,mode,domain,water,river,range)
   })
   return this
 }
 function finish(){
   for(const {d,tri:q} of relief){
     for(let i=0;i<q.length;i+=9)altitude(grid,d,q[i],q[i+1],q[i+2],q[i+3],q[i+4],q[i+5],q[i+6],q[i+7],q[i+8])
   }
   relief.length=0
   const map=encode(grid,stats)
   grid.length=0
   return map
 }
 return {add,finish}
}

// Called once, after static waterfront assets exist and before bind groups
// are resolved. Programs may have been primed earlier with no map bound.
// The LOD switcher preserves footing positions. Exclude ships and wakes.
export function installBedSurvey(ring,district){
 const scan=createBedSurvey()
 const sea=ring.water,river=district.channel.water,outer=district.metro.outerBasin
 const ocean={mode:'pier',water:sea.position.y}
 const channel={mode:'pier',water:river.position.y,river:true}
 scan.add(ring.land.root,{water:ocean.water,filter:o=>o.material?.userData?.bxLand==='strata'})
 scan.add(ring.wheelDeck,ocean)
 scan.add(ring.marina.dock.root,ocean)
 for(const q of district.ferry.piers)scan.add(q.dock.root,ocean)
 for(const c of district.cells.cells){
   const bridge=String(c.id).startsWith('bridge.')
   if(!bridge&&c.id!=='bay.track'&&c.id!=='pier0'&&c.id!=='pier1')continue
   const base=c.versions[c.base]
   scan.add(base.root||base,bridge?channel:ocean)
 }
 const at=channelLevel(outer)
 for(const o of district.metro.root.children){
   if(o.userData.offshore)scan.add(o,{mode:'shelf',step:2,water:ocean.water})
   for(const range of o.userData.wetCuts||[]){
     scan.add(o,{...ocean,step:1,river:range.river,range:range.river?{...range,at}:range})
   }
 }
 const map=scan.finish()
 for(const mesh of [sea,river,outer]){
   const u=mesh.material.uniforms
   u.soundings.value=map
   // Old rectangular deck proxies cross open water under the train
   // stations and omit two columns of each bridge. Actual cuts replace them.
   u.pierCount.value=0
 }
 ring.land.chart.addEventListener('dispose',()=>map.dispose())
 return map.userData.sections
}

// Every station of the outer river varies its head with distance from
// the old locks. Use the rendered cross sections, including the linear
// interpolation between successive columns, on sloping bridge spans.
function channelLevel(mesh){
 const {position:p,uv}=mesh.geometry.attributes
 const x=[],h=[]
 for(let i=0;i<p.count;i++)if(uv.getY(i)===0){x.push(p.getX(i));h.push(p.getY(i))}
 return u=>{
   let i=0,j=x.length-1
   while(i+1<j){const k=(i+j)>>1;if(x[k]>u)j=k;else i=k}
   return h[i]+(h[j]-h[i])*clamp((u-x[i])/(x[j]-x[i]),0,1)
 }
}
