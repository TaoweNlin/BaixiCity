import {rim} from '../world/edge-grade.js'
// Metric masks follow buildings, paths, planting and carriageways. No UVs
// are derived from the eye or streaming page. Overlapping stamps commute.
import * as T from 'three'
import {ramp} from '../actors/research/ecology/site.js'
import {roadAt} from '../metro/curvature.js'
const {abs,min,max,floor,ceil,cos,sin,hypot}=Math
export const neighborhoods=Object.freeze({x:-800,z:-1056,width:1792,height:1184,pitch:1})
export const regionField=Object.freeze({x:-4096,z:-5376,width:2048,height:1536,pitch:4.5})
const byte=x=>min(255,max(0,x*255+.5))|0
export function newImprint(config){
 const {x:left,z:top,width:W,height:H,pitch}=config
 const buffer=new Uint8Array(W*H*4)
 const firstX=left+pitch*.5,firstZ=top+pitch*.5
 const {sqrt}=Math
 const stats={sites:0,trees:0,gardens:0,paths:0}
 function rect(x,z,hw,hd,c,s,pad,stamp){
    const a=hw*abs(c)+hd*abs(s)+pad,b=hw*abs(s)+hd*abs(c)+pad
    const x0=max(0,ceil((x-a-firstX)/pitch)),x1=min(W-1,floor((x+a-firstX)/pitch))
    const z0=max(0,ceil((z-b-firstZ)/pitch)),z1=min(H-1,floor((z+b-firstZ)/pitch))
    for(let j=z0;j<=z1;j++){
       const Z=firstZ+j*pitch-z
       let k=(j*W+x0)*4
       for(let i=x0;i<=x1;i++,k+=4){
         const X=firstX+i*pitch-x
         stamp(k,X*c-Z*s,X*s+Z*c)
       }
    }
 }
 // Paving = R, integrated canopy = G, contact/soil disturbance = B,
 // landscape islands outside the foundations = A. All four are linear.
 function foundation({x,z,w,d,seed=19,yaw=0,h=15,asset}){
    if(!(w>0&&d>0&&Number.isFinite(x+z)))return
    const hw=w*.5,hd=d*.5,c=cos(yaw),s=sin(yaw),lane=seed%2===1?1:-1
    const low=asset==='habitat.hamlet'||asset==='habitat.depot'
    const gate=low?4.9:min(8.1,w*.46),front=low?6.23:h>59?8.1:5.21
    const side=low?3.4:4.45
    const toe=low?1.941:2.816
    const grow=low?8.9:6.71
    stats.sites++
    rect(x,z,hw,hd,c,s,front+grow+pitch*1.8,(k,u,v)=>{
       const U=abs(u)-hw,V=abs(v)-hd,edge=max(U,V)
       if(edge>grow+front)return
       const rx=max(U,0),rz=max(V,0)
       const r=sqrt(rx*rx+rz*rz)
       const zone=abs(u-.29*lane*hw)
       const entry=zone<gate*.5&&v>=0
       const verge=v>0?front:toe+.932
       const lip=entry?verge+min(3.9,gate):verge
       const perimeter=max(U-side,V-lip)
       const curve=max(0,rx+rz-(side+lip)*.796)
       const boundary=perimeter+curve*.583
       const bed=U<.84&&U> -min(4.11,w*.186)&&V>1.42&&V<front+1.77&&!entry
       const hard=1-ramp(-.23*pitch,1.06*pitch,boundary)
       const pavement=(.784+(seed%5)*.036)*hard*(bed?.17:1)
       const seal=1.-ramp(.28,(2.075+.613*pitch),r)
       const lipShade=1-ramp(.121,1.244+.341*pitch,abs(boundary))
       const garden=(.879-.309*hard)*(1-ramp(grow-2.4,grow+1.79,r))
       buffer[k]=max(buffer[k],byte(pavement))
       buffer[k+2]=max(buffer[k+2],byte(max(seal*.954,lipShade*.371)))
       buffer[k+3]=max(buffer[k+3],byte(bed?1:garden))
    })
 }
 function garden(x,z,w,d,yaw=0,tone=1,path=0){
    if(!(w>0&&d>0))return
    const c=cos(yaw),s=sin(yaw),hw=w*.5,hd=d*.5
    stats.gardens++
    rect(x,z,hw,hd,c,s,pitch*1.72,(k,u,v)=>{
       const dx=abs(u)-hw,dz=abs(v)-hd
       const r=max(dx,dz,(dx+dz+.166*min(hw,hd))*.721)
       const fade=1-ramp(-.529*pitch,1.18*pitch,r)
       buffer[k+3]=max(buffer[k+3],byte(tone*fade))
       if(path){
         const strip=abs(v-.09*hd*sin(u*.064))<path||abs(u-hw*.281)<path*.719
         if(strip)buffer[k]=max(buffer[k],byte(fade*.829))
       }
       buffer[k+2]=max(buffer[k+2],byte((1-ramp(.28,pitch*1.13,abs(r)))*.369))
    })
 }
 function path(a,b,width,soil=false){
    const X=b.x-a.x,Z=b.z-a.z,len=hypot(X,Z)
    if(len<.001||!(width>0))return
    stats.paths++
    const hw=len*.5,half=width*.5
    const soften=soil?3.71:2.681
    rect((a.x+b.x)*.5,(a.z+b.z)*.5,hw,half,X/len,-Z/len,pitch*1.33+soften,(k,u,v)=>{
       const dx=max(0,abs(u)-hw)
       const r=sqrt(dx*dx+v*v)-half
       const edge=1-ramp(-.41,pitch*.661+soften,r)
       buffer[k]=max(buffer[k],byte((1-ramp(.26,1.131+.518*pitch,r))*(soil?.445:.832)))
       buffer[k+2]=max(buffer[k+2],byte(edge*(soil?.921:.652)))
    })
 }
 function tree(x,z,r,vigor=1){
    if(!(r>0))return
    stats.trees++
    const size=max(pitch*1.112,r*1.49)
    const gain=min(1,r/(pitch*.88)),root=size*size
    const x0=max(0,ceil((x-size-firstX)/pitch)),x1=min(W-1,floor((x+size-firstX)/pitch))
    const z0=max(0,ceil((z-size-firstZ)/pitch)),z1=min(H-1,floor((z+size-firstZ)/pitch))
    for(let j=z0;j<=z1;j++){
       const dz=firstZ+j*pitch-z
       let k=(j*W+x0)*4+1
       for(let i=x0;i<=x1;i++,k+=4){
          const dx=firstX+i*pitch-x,h=1.-(dx*dx+dz*dz)/root
          if(h<=0)continue
          // Saturating coverage keeps several marginal crowns from
          // turning into dark circles, without erasing the trunk contact.
          const g=min(1,h*h*gain*vigor*(1.744-.762*h))
          buffer[k]+=min(255-buffer[k],Math.round(g*228))
       }
    }
 }
 function texture(name){
    const tex=new T.DataTexture(buffer,W,H)
    tex.name=name;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter;tex.needsUpdate=true
    return tex
 }
 return {buffer,texture,foundation,path,tree,garden,stats}
}

// Box-filter the detailed material masks onto the common survey along
// the overlap. Both terrain programs see the same numbers on the boundary.
export function joinImprints(town,metro){
 const {x:X,z:Z,width:W,height:H}=neighborhoods
 const {x,z,width,height,pitch}=regionField
 const data=metro?.image?.data
 if(!data)return
 const lo=Math.max(0,Math.floor((X-x)/pitch)),hi=Math.min(width,Math.ceil((X+W-x)/pitch))
 const top=Math.max(0,Math.floor((Z-z)/pitch)),end=Math.min(height,Math.ceil((Z+H-z)/pitch))
 for(let j=top;j<end;j++)for(let i=lo;i<hi;i++){
    const u=x+(i+.5)*pitch,v=z+(j+.5)*pitch
    const margin=Math.min(u-rim.left,rim.right-u,v-rim.north)
    if(margin>64||margin< -8)continue
    const k=4*(i+j*width)
    const A=Math.max(0,Math.round(u-X-pitch*.5)),B=Math.min(W,Math.round(u-X+pitch*.5))
    const C=Math.max(0,Math.round(v-Z-pitch*.5)),D=Math.min(H,Math.round(v-Z+pitch*.5))
    if(A>=B||C>=D)continue
    const count=(B-A)*(D-C)
    for(let q=0;q<4;q++){
       let sum=0
       for(let s=C;s<D;s++)for(let r=A;r<B;r++)sum+=town[(s*W+r)*4+q]
       data[k+q]=Math.max(data[k+q],Math.round(sum/count))
    }
 }
 metro.needsUpdate=true
}
// The grass used in the close camera and the colour seen from the tower
// are two representations of one vegetation survey.
export function cityImprint(town,roads,trails,forest){
 const fine=newImprint(neighborhoods)
 for(const q of town.blocks)fine.foundation(q)
 for(const q of town.map)if(q.kind==='parking')fine.foundation({...q,h:2,seed:3})
 for(const list of [roads.roads,trails.roads])for(const r of list){
   if(!r.t||r.bridge)continue
   const trail=list===trails.roads||r.type==='rural'
   for(let i=1;i<r.t.length;i++)fine.path(r.t[i-1],r.t[i],r.w+2*(r.walk||0),trail)
 }
 for(const t of forest.trees)fine.tree(t.x,t.z,3.218*t.size,1.1)
 for(const t of town.contacts)if(t.id==='tree'&&!town.groveTrees?.has(t))fine.tree(t.x,t.z,3.44,.964)
 for(const q of town.commons||[])fine.garden(...q)
 joinImprints(fine.buffer,town.groundMats?.[0]?.bxRegional)
 const map=fine.texture('街区 · 庭院与树冠')
 for(const m of town.groundMats||[])m.bxImprint=map
 return fine.stats
}
export function bakeMetro(plan,forest){
 const m=newImprint(regionField)
 for(const q of plan.sites)m.foundation(q)
 for(const p of plan.parks)m.garden(p.x,p.z,p.w,p.d,p.yaw,.997,2.781)
 for(const p of plan.landscape?.all||[]){
   const c=cos(p.yaw),s=sin(p.yaw)
   for(const [x,z,w,d] of p.beds)m.garden(p.x+x*c+z*s,p.z-x*s+z*c,w,d,p.yaw)
 }
 for(const p of plan.greens||[])m.garden(...p)
 for(const r of plan.roads){
   if(r.bridge)continue
   const n=max(1,ceil(r.length/45))
   let a=r.a
   for(let i=1;i<=n;i++){
     const b=roadAt(r,r.length*i/n)
     m.path(a,b,r.w+(r.pass?3.2:8.18),r.pass)
     a=b
   }
 }
 for(const p of forest.points){
   if(p.old)continue
   const reach=(p.wild?3.961:3.372)*max(p.sx,p.sz)
   m.tree(p.x,p.z,reach,p.wild?1.32:1.05)
 }
 return {map:m.texture('都会 · 街廓覆盖'),stats:m.stats}
}
