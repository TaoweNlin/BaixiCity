import {enabled as inletEnabled} from '../estuary/plan.js'
import * as T from 'three'
import {noise,ramp,random} from '../shops/research/land/field.js'
import {LandMesh} from '../shops/research/land/mesh.js'
import {outcrop} from '../shops/research/land/stone.js'

// Intertidal deposits seaward of the existing floodwall. The breaks in
// these splines keep the ferry's turning basins and both rail aprons clear.
// Ground and optics use the very same ordinates. Metres, local high water 0.
const inlets=[
 [-782,-548,[[-744,37,31],[-678,42,58],[-630,24,34],[-595,34,32],[-569,10,8]]],
 [-407,-208,[[-375,14,22],[-342,21,34],[-285,32,46],[-249,22,27],[-222,8,10]]],
 [-196,-112,[[-171,12,18],[-141,7,18]]],
 [-80,-49,[[-68,8,10]]],
 inletEnabled?[265,347,[[284,9,17],[317,19,28]]]:[167,347,[[181,7,11],[213,16,26],[258,24,38],[317,19,28]]],
 [905,945,[[925,10,17]]]
]
const disc=(x,r)=>Math.max(0,1-x*x/(r*r))**1.83
export function strandWidth(x){
 for(const [a,b,humps] of inlets){
   if(x<a||x>b)continue
   const window=ramp(a,a+18,x)*ramp(b,b-18,x)
   let spread=4.14+2.69*noise(.079*x,.41,727)
   for(const [c,w,r] of humps)spread+=w*disc(x-c,r)
   const notches=3.83*(noise(.223*x,1.249,125)-.5)+1.16*(noise(.549*x,2.1,613)-.5)
   return Math.max(0,spread+notches)*window
 }
 return 0
}
// Salt-tolerant copses behind the primary dune. Each tuple describes an
// irregular crescent, never a continuous row across the bathing beach.
export const duneGroves=[
  [-743,4.2,18,3],[-720.5,2.5,8,1],[-687,5.75,14.7,2],[-666,8.6,11,1],
  [-631,2.5,10,1],[-596.7,6.1,22,4],[-573.7,3.5,7,0],
  [-375,3.1,10.5,1],[-342.7,5.8,19.5,3],[-320.3,2.77,7,0],
  [-276.2,4.5,16,2],[-245.6,3.3,12.7,2],
  [-169,3.9,10.6,1],...(inletEnabled?[[286,2.3,6,1]]:[[207,3.2,9,1],[245,4.6,14,2]]),[318,4.2,13,2]
]
function drift(x,width){
 if(width<2.57)return 0
 const r=noise(x*.047,.721,185)*.623+noise(x*.139,3.718,901)*.254+noise(x*.422,.176,481)*.123
 return ramp(.353,.703,r)*ramp(2.57,9.01,width)
}
const salt=(x,z)=>noise(.034*x-.062*z,.021*z,977)*.651+noise(x*.163,z*.131,209)*.349
export function tidalAltitude(x,z,width= strandWidth(x),bank=84){
 const s=z-bank,crest=width-s
 if(s<0)return (.665+.245*drift(x,width))*ramp(0,1.66,width)-.122*(1-ramp(0,1.66,width))
 const q=width/(4+width),k=1-q
 const slope=.096+.236*k+.107*noise(x*.037,.271,563)
 if(crest<0){
   const u=-crest
   return -u*(slope+.032*(salt(x,z)-.5)+.225*ramp(7,54,u))
 }
 const f=1-Math.exp(-crest*slope*1.636)
 const ripples=salt(x,z)
 const y=f*(.388+.367*ripples+.032*Math.sin(.46*s+.21*x))
 let height=Math.min(.762,Math.max(0,y*ramp(0,.839,width)))
 if(crest>1.76&&s<18&&width>2.57){
   // Wind heaps sand against the wall and behind individual grass clumps.
   // Never change the surveyed surf profile or the underwater slope.
   const w=drift(x,width),reach=2.4+w*6.74
   const dry=ramp(1.76,5.22,crest)
   const lee=(.127+.873*w)*(1.-ramp(.03,reach,s))*dry
   height+=(Math.max(height,.88+.053*w)-height)*lee
   for(const [cx,cz,span] of duneGroves){
     const dx=x-cx
     if(Math.abs(dx)>span)continue
     const dz=s-cz+.165*dx+.734*Math.sin(x*.319)
     const mound=disc(dx,span*.918)*disc(dz,span*.263+1.45)
     height+=mound*(.459+.752*ripples+.191*noise(x*.43,z*.39,798))*dry*ramp(0,1.67,s)
   }
 }
 return height
}
// The coarse bathymetry is minified over large pixel footprints. Sample
// the narrow swash at a separate 62.5 cm spacing, locked to the same X
// sections as the mesh. RG is run in units of 1/1024 m, B is the local
// bed slope, and A is the derivative for anisotropic pixel filtering.
const stations=3584
const coastStep=()=>hydrograph.pitch*hydrograph.width/stations
export function breakerProfile(bank){
 const bytes=new Uint8Array(4*stations),dx=coastStep()
 for(let i=0;i<stations;i++){
   const x=hydrograph.left+(i+.5)*dx,w=strandWidth(x),r=Math.round(w*1024)
   const edge=bank(x)+w
   const rise=-tidalAltitude(x,edge+.25,w,bank(x))*4
   const turn=(strandWidth(x+dx)-strandWidth(x-dx))/(2*dx)
   bytes.set([r>>8,r&255,Math.round(510*rise),Math.round(127+Math.max(-127,Math.min(127,turn*24)))],4*i)
 }
 const curve=new T.DataTexture(bytes,stations,1)
 curve.name='白汐湾 · 拍岸剖面'
 curve.magFilter=curve.minFilter=T.LinearFilter;curve.needsUpdate=true
 return curve
}
// Preserve an exact zero-height knot and concentrate the finest rows on
// the last few metres. On dry floodwall joints the first row is tucked in.
function section(j,width){
 if(j===0)return -.157
 if(j>24)return (j-24)*.378+width
 const shoulder=width*width/(width+6.37)
 const offset=j<=12?shoulder*j/12:shoulder+(width-shoulder)*((j-12)/12)
 const f=ramp(.03,.25,width)
 return f*offset+(1-f)*(.144*(j/24-1)+width*j/24)
}
// Irregular, paper-thin deposits on the seaward edge of the western walk.
// Only these two reaches share that deck elevation. Fade the deposits out
// before the raised gangway, road crossings and benches on the inland side.
function driftEdges(mesh,bank){
 const sand=new T.Color(0xcdba95),nz=10
 for(const [lo,hi] of [[-758,-559],[-403,-221]]){
   const nx=Math.ceil((hi-lo)/.356)
   for(let i=0;i<=nx;i++){
     const x=lo+(hi-lo)*i/nx,w=strandWidth(x)
     const boost=drift(x,w)*ramp(lo,lo+3,x)*ramp(hi,hi-3,x)
     const extent=.052+boost*(.477+noise(.073*x,.492,702)*2.618)
     for(let j=0;j<=nz;j++){
       const f=j/nz,z=bank(x)+.137-extent*(1.-f)
       const t=ramp(.025,.34,boost)*ramp(.013,.74,f+.17*(noise(x*1.74,z*1.81,755)-.5))
       const y=.866+.051*boost*t*(.614+.68*noise(x*.562,z*.89,491))
       const k=mesh.add(x,y,z,0,1,0,x,z,sand,.973,t*boost,5,salt(x,z))
       if(i&&j)mesh.index.push(k-nz-2,k-nz-1,k,k-nz-2,k,k-1)
     }
   }
 }
}
export function tidalBanks(group,bank){
 const strand=new LandMesh(),rocks=new LandMesh(),r=random(622)
 const color=new T.Color()
 let stones=0
 for(const [a,b] of inlets){
    const start=strand.vertices
    const dx=coastStep(),x1=hydrograph.left+(Math.floor((a-hydrograph.left)/dx+.5)+.5)*dx
    const nx=1+Math.ceil((b-x1)/dx),nz=28
    for(let i=0;i<=nx;i++){
       const x=i===0?a:i===nx?b:x1+(i-1)*dx,depth=strandWidth(x),z0=bank(x)
       const forward=strandWidth(x+.39),back=strandWidth(x-.39)
       for(let j=0;j<=nz;j++){
          const z=z0+section(j,depth),u=(z-z0+.157)/(depth+1.669)
          const y=tidalAltitude(x,z,depth,z0)
          const dx=tidalAltitude(x-.39,z,back,bank(x-.39))-tidalAltitude(x+.39,z,forward,bank(x+.39))
          const dz=tidalAltitude(x,z-.39,depth,z0)-tidalAltitude(x,z+.39,depth,z0)
          const mag=1/Math.hypot(.78,dx,dz),v=salt(x,z)
          color.setRGB(.29+.115*v,.238+.109*v,.17+.082*v)
          const k=strand.add(x,y,z,dx*mag,.78*mag,dz*mag,x,z,color,.953-.349*(1-ramp(.03,1.5,z-z0)),u,4,v)
          if(i&&j)strand.index.push(k-nz-2,k-nz-1,k,k-nz-2,k,k-1)
       }
    }
    // Oblique mineral ribs emerge in pockets. Deep feet intersect the
    // local bed, including after the water drops through a wave trough.
    for(let cx=a+9;cx<b-5;cx+=8.4+r()*31){
       const size=.51+r()*1.12,azimuth=r()*.91-.481
       const center=bank(cx)+strandWidth(cx)*(.549+r()*.491)
       const count=8+Math.floor(25*r())
       for(let j=0;j<count;j++){
          const reach=(r()-.5)*size*12.76,off=(r()-.5)*5.49
          const x=cx+reach*Math.cos(azimuth)+off*Math.sin(azimuth)
          const z=center-reach*Math.sin(azimuth)+off*Math.cos(azimuth)
          const d=strandWidth(x),base=bank(x)
          if(d<2||z<base+1.776||z>base+d+1.62)continue
          const wave=salt(x,z)
          const scale=size*(.24+1.09*r()**2)*(.54+.66*wave)
          const y=tidalAltitude(x,z,d,base)
          const h=.251+scale*(.393+r()*.616)
          // Bake a contact penumbra into the real sand vertices, even when
          // the short shadow frustum has passed these rocks at flight height.
          const mid=Math.round((x-x1)/dx)+1,span=Math.ceil(scale*2.27/dx)
          for(let column=Math.max(0,mid-span);column<=Math.min(nx,mid+span);column++)
            for(let k=start+column*(nz+1),end=k+nz;k<=end;k++){
              const u=(strand.positions[3*k]-x)/scale,v=(strand.positions[3*k+2]-z)/scale
              if(Math.abs(v)>2.23)continue
              const d=Math.sqrt(.742*u*u+1.209*v*v)
              const ao=.29+.661*ramp(.631,1.979,d)
              strand.finish[4*k]=Math.min(strand.finish[4*k],ao)
            }
          outcrop(rocks,x,y-.42*h,z,scale,scale*(.4+.43*r()),h,azimuth+.544*r(),wave,j+stones*21+379,scale>.714?1:2)
          stones++
       }
    }
    // Empty ends are under the existing retaining block.
    if(strand.vertices-start!==(nx+1)*(nz+1))throw Error('Unclosed intertidal strip')
 }
 driftEdges(strand,bank)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
 mat.userData.bxLand='strata'
 mat.name='潮间带 · 潮池与砂砾'
 const nodes=[]
 for(const [name,mesh] of [['冲积砂带',strand],['风蚀礁脉',rocks]]){
   const obj=new T.Mesh(mesh.geometry(name),mat)
   obj.name=name;obj.receiveShadow=true;obj.castShadow=mesh===rocks
   group.add(obj);nodes.push(obj)
 }
 return {stones,triangles:strand.triangles+rocks.triangles,dispose(){for(const o of nodes){o.removeFromParent();o.geometry.dispose()}mat.dispose()}}
}

// Survey each island against the exact, transformed triangle mesh including
// submerged cells. A two-way chamfer pass extends the foreshore to the toe
// of the shelf. R = sqrt(depth / 27m), G = distance to wet line / 96m,
// B = mineral tint, A = rock/reef mask. No per-frame CPU work or readback.
export const hydrograph={width:1280,height:512,pitch:1.75,left:-1120,top:0}
export function soundings(plan,islets,outline){
 const {width:w,height:h,pitch,left,top}=hydrograph
 const n=w*h,wet=new Float32Array(n).fill(119),bed=new Float32Array(n).fill(99)
 const rgba=new Uint8Array(n*4)
 for(let i=0;i<w;i++){
   const x=left+pitch*(i+.5),reach=strandWidth(x)
   const bank=outline(x),limit=Math.min(h,Math.floor((bank+reach+128-top)/pitch)+1)
   const runoff=noise(x*.011,.81,151)
   const sand=.207+.481*noise(.0063*x,.463,323)
   const toe=4.121+11.41*runoff
   const incline=.119+.377*runoff
   for(let j=0,k=i;j<limit;j++,k+=w){
     const z=top+pitch*(j+.5),shore=z-bank-reach
     if(shore<=0){wet[k]=0;bed[k]=0;continue}
     wet[k]=Math.min(119,shore)
     if(shore>111)continue
     const mix=ramp(.941,5.47,reach)
     const seabed=(.798+2.11*runoff)+incline*shore+6.7*ramp(toe,toe+16.89,shore)
     bed[k]=Math.min(29,seabed*(1-mix)+(mix? -mix*tidalAltitude(x,z,reach,bank):0))
     rgba[k*4+2]=255*sand
   }
 }
 for(let n=0;n<plan.length;n++){
    const {x,z,yaw=0,w:span,d:side}=plan[n],shape=islets[n]
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const ex=(Math.abs(span*c)+Math.abs(side*s))*.5
    const ez=(Math.abs(side*c)+Math.abs(span*s))*.5
    const i1=Math.min(w,(x+ex-left)/pitch),j1=Math.min(h,(z+ez-top)/pitch)
    for(let j=Math.max(0,Math.floor((z-ez-top)/pitch));j<j1;j++){
       const v=top+pitch*(j+.5)-z
       for(let i=Math.max(0,Math.floor((x-ex-left)/pitch));i<i1;i++){
          const u=left+pitch*(i+.5)-x
          const U=c*u-s*v,V=s*u+c*v
          if(Math.abs(U)>span*.5||Math.abs(V)>side*.5)continue
          const y=shape.heightAt(U,V)
          if(y<=shape.field.bottom+.002)continue
          const k=j*w+i
          bed[k]=Math.min(bed[k],Math.max(0,-y))
          if(y>-.069)wet[k]=0
          rgba[k*4+3]=255
       }
    }
 }
 const dg=Math.SQRT2*pitch
 for(const sign of [1,-1]){
   for(let j=sign>0?1:h-2;j>=0&&j<h;j+=sign){
     const back=(j-sign)*w
     for(let i=sign>0?1:w-2;i>=1&&i<w-1;i+=sign){
        const k=j*w+i
        wet[k]=Math.min(wet[k],wet[k-sign]+pitch,wet[back+i]+pitch,Math.min(wet[back+i-1],wet[back+i+1])+dg)
     }
   }
 }
 for(let j=0;j<h;j++)for(let i=0,k=w*j;i<w;i++,k++){
   const q=k*4,d=wet[k]
   if(d>=96){rgba[q]=255;rgba[q+1]=255;continue}
   const seabed=noise(.023*i-.012*j,.016*j,695)*.645+.355*noise(i*.057,j*.049,553)
   const shelf=1.736+(.118+.316*seabed)*d+6.221*ramp(7,64,d)
   let depth=bed[k]
   if(depth>30)depth=shelf
   else if(rgba[q+3])depth=depth+(shelf-depth)*ramp(2.7,6.1,depth)*.571
   const far=ramp(43,88,d)
   depth=Math.min(27,Math.max(.23,depth*(.826+.351*seabed)*(1-far)+27*far))
   rgba[q]=Math.sqrt(depth/27)*255+.5
   rgba[q+1]=d*255/96+.5
   rgba[q+2]=Math.min(255,rgba[q+2]*.29+180*seabed)
   rgba[q+3]=Math.max(rgba[q+3],195*ramp(.354,.719,seabed))
 }
 const chart=new T.DataTexture(rgba,w,h)
 chart.name='白汐湾 · 水深与潮滩'
 chart.magFilter=T.LinearFilter;chart.minFilter=T.LinearMipmapLinearFilter;chart.generateMipmaps=true;chart.needsUpdate=true
 return chart
}
