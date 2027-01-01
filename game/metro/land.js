import {borderRoad} from '../estuary/periphery.js'
import {enabled as plannedPort} from '../estuary/plan.js'
import {rim,intervals} from '../world/edge-grade.js'
import {divides,isletRelief} from './divides.js'
import {finishSurface} from '../pipeline/mesh-ranges.js'
import {lateral} from './curvature.js'
import {refineHillsides} from './hillside-mesh.js'
import {registerSoils} from './scree.js'
import {spanHeight} from './decks.js'
import {tideMaterial} from '../pipeline/water.js'
import {crossing} from './river-crossings.js'
import * as T from 'three'
import {profile,coast,extent,core,fringe,mountain,step,lerp,hypot,sin,cos,abs,min,max,noise,seed} from './region.js'
import {linear,dye} from './mesh.js'
export function terrainGrid(){
 const pos=[],uv=[],c=[],idx=[],cols=[]
 const green=linear(0x507950),ridge=linear(0x789771),rock=linear(0x455d62),sand=linear(0xaea791)
 const base=linear(0x8b9491),shadow=linear(0x344a4f)
 const xBounds=[-9350,extent.west,-1932,-764,42,943,2250,4338,extent.east,10500]
 let n=0
 for(let k=1;k<xBounds.length;k++){
   const x0=xBounds[k-1],x1=xBounds[k],outer=k===1||k===xBounds.length-1
   const coreX=x0>=-764&&x1<=943,steep=x0===-1932||x0===-764||x0===2250
   const count=coreX?intervals(x0,x1):Math.ceil((x1-x0)/(outer?65:steep?6.495:19))
   for(const [type,steps] of [[0,76],[1,447],[2,rim.sideCount],[3,1],[4,3]]){
     if(coreX&&type>1)continue
     const stride=steps+1
     cols.push({x0,x1,count,stride,first:n})
     for(let i=0;i<=count;i++){
       const x=lerp(x0,x1,i/count),river=profile(x)
       const b=coast(x)
       const line=[-9650,-3980,-1030,river.north,river.south,b]
       for(let j=0;j<=steps;j++,n++){
          const z=lerp(line[type],line[type+1],j/steps)
          let y=mountain(x,z,true)
          const grove=step(2.,36,y)
          const land=type!==3
          const rough=.713+.164*cos(.00541*x-.008*z)+.076*sin(x*.048+z*.017)+noise(i,j,17)*.197
          let color=base
          if(land){
            if(type<2||y>.09){
              const tall=step(17,355,y)
              color=tall>.43?ridge:green
              if(y<4)color=base
            }
            const shade=step(79,0,fringe(x,z))
            const lip=step(.04,13.,Math.abs(fringe(x,z)))
            y-=lerp(rim.bias,.075+shade*.103,lip)
          }else{y=-5.66;color=0x164568}
          const outerBand=max(0,extent.west-x,x-extent.east,extent.north-z)
          if(outerBand>0&&type<3){
            const s=step(0,935,outerBand)
            // The long axis of a ridge stays legible. High frequencies
            // descend towards the valley instead of combing the horizon.
            const fold=sin(.000997*x+.001426*z)+.72*cos(.00174*z-.001029*x)
            const pass=.62*cos(.00251*x+.00157*z)+.29*sin(.00386*z+.006823*x)
            const landform=step(-390,-1474,z)*max(0,389+145*fold+191*pass+32*cos(.00987*x-.00671*z))
            const ribs=divides(x,z)*step(54,317,landform)
            y=lerp(y,max(0,landform+ribs),s*.84)
            color=rock
          }
          if(type===4)y=-.083
          pos.push(x,y,z);uv.push(0,land?-3:-4)
          const ink=linear(color),v=land?(grove>.12?rough:.81+.114*cos(.0174*x+.003*z)*cos(.015*z)):1
          c.push(ink[0]*v,ink[1]*v,ink[2]*v)
          if(i>0&&j>0)idx.push(n-stride-1,n-stride,n,n-stride-1,n,n-1)
       }
     }
   }
 }
 // Each patch advances in x then z. Up is +Y.
 const detail=refineHillsides(pos,c,uv,idx)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setIndex(idx);finishSurface(geo)
 const {position,normal,color,uv:stations}=geo.attributes
 const sphere=geo.boundingSphere
 return {cols,detail,p:position.array,n:normal.array,c:color.array,u:stations.array,i:geo.index.array,
   origin:sphere.center.toArray(),radius:sphere.radius}
}
export function terrain(packet=null){
 const {cols,detail,p,n,c,u,i,origin,radius}=packet??terrainGrid()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p,3))
 geo.setAttribute('normal',new T.BufferAttribute(n,3))
 geo.setAttribute('color',new T.BufferAttribute(c,3))
 geo.setAttribute('uv',new T.BufferAttribute(u,2))
 geo.setIndex(new T.BufferAttribute(i,1))
 geo.boundingSphere=new T.Sphere(new T.Vector3().fromArray(origin),radius)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.822})
 mat.userData.metro=true;mat.userData.earth=true;mat.userData.terrain=true;mat.name='白汐 · 陆地'
 const o=new T.Mesh(geo,mat)
 o.name='城域 · 北岭山地与河口'
 o.userData.hillCells=detail.size
 o.userData.groundAt=registerSoils(geo,cols,mountain,detail)
 o.receiveShadow=true;o.userData.skipTide=true
 return o
}
// An offshore chain behind the shipping lane keeps open water and negative
// space between headlands. All silhouettes are three-dimensional.
export function horizon(b){
 const rocks=[
    [-4116,3270,1521,704,274,.122],[-3113,3488,1142,631,184,-.312],
    [-1121,3120,836,381,145,.18],[-611,3380,457,426,161,-.321],
    [1179,4228,957,378,128,.634],[1762,4044,534,430,111,.237],
    [3533,2873,1176,437,256,-.346],[4410,3378,1593,817,371,-.43],
    [5187,3620,723,703,216,.661],[2633,2696,481,344,112,.639]
 ]
 for(const [x,z,r,o,top,yaw]of rocks){
   b.frame(x,z,yaw)
   const nx=84,nz=42,ink=linear(0x4a776a),lith=linear(0x5c7876)
   const seed=x*.66
   for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const u=i/nx*2-1,v=j/nz*2-1,X=u*r,Z=v*o
      const wiggle=.092*sin(7*u+4*v+seed)+.04*sin(17*u-12*v+seed)
      const main=max(0,1.01-(u+.047)**2*1.23-(v+.23*sin(4*u))**2*1.291+wiggle)
      const ridge=.761+.196*sin(6*u+.72*v+seed)+.126*cos(12.7*u+5*v+seed)+.092*sin(24*u-7*v)
      const fold=isletRelief(X,Z,x)
      const y=top*main**.739*max(.22,ridge+fold)*step(1.,.857,max(abs(u),abs(v)))-12
      const k=b.p.length/3,s=.96+.072*fold
      b.add(b.point(X,y,Z),dye(y>top*.228?ink:lith,s+.091*sin(X*.041-Z*.06)),0,-3)
      if(i&&j)b.i.push(k-nz-2,k-nz-1,k,k-nz-2,k,k-1)
   }
 }
}
// The estuary meets the old harbour at its existing water datum.
export function estuary(){
 const p=[],uv=[],ids=[],N=12
 for(const [lo,hi] of [[-9800,plannedPort?-800:-764],[plannedPort?1150:943,10412]]){
   const n=Math.ceil((hi-lo)/12)
   for(let i=0;i<=n;i++){
      const x=lerp(lo,hi,i/n),b=profile(x)
      const H=lerp(plannedPort?-3.1:-3.11,-.86,step(0,396,plannedPort?Math.max(-800-x,x-1150):fringe(x,-342)))
      for(let j=0;j<=N;j++){
         const k=p.length/3
         p.push(x,H,lerp(b.north-.21,b.south+.21,j/N))
         uv.push(i/n,j/N)
         if(i&&j)ids.push(k-N-2,k-N-1,k,k-N-2,k,k-1)
      }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ids);finishSurface(g)
 const material=tideMaterial({river:true,coastZ:-342})
 material.uniforms.basinWidth={value:286}
 const mesh=new T.Mesh(g,material)
 mesh.name='云渡川 · 潮口';mesh.userData.flat=true
 return mesh
}
export function shores(b){
 b.frame(0,0,0)
 const edges=[-10600,-764,943,13280]
 for(let i=0;i<3;i++){
   for(let s=edges[i];s<edges[i+1];s+=16){
     const e=min(s+16,edges[i+1])
     const u=coast(s),v=coast(e)
     b.quad([s,-.074,u-.36],[e,-.074,v-.36],[e,-4,v-.36],[s,-4,u-.36],0x889599)
     if(i!==1){
        const p=profile(s),q=profile(e)
        for(const k of ['north','south']){
           const sign=k==='north'?-1:1
           const a=p[k]+sign*1.9,c=q[k]+sign*1.9
           b.quad([s,.058,a+2.186],[e,.058,c+2.186],[e,.058,c-2.186],[s,.058,a-2.186],0x617568)
           b.quad([s,-2,a-sign*1.93],[e,-2,c-sign*1.93],[e,.064,c-sign*1.93],[s,.064,a-sign*1.93],0x6b7675)
        }
     }
   }
 }
}
export function ribbon(b,r){
 const {a,c,w}=r,d=r.b
 const dx=d.x-a.x,dz=d.z-a.z,L=hypot(dx,dz)
 const u=dx/L,v=dz/L
 const n=r.bend?.n??Math.max(4,2*Math.ceil(L/(r.bridge?13:r.pass?11:34)))
 const at=(t,k=0,h=0)=>{
   k+=lateral(r,t*L)
   const X=r.pass?lerp(r.startOffset?.x??-v,r.endOffset?.x??-v,t):-v
   const Z=r.pass?lerp(r.startOffset?.z??u,r.endOffset?.z??u,t):u
   const x=lerp(a.x,d.x,t)+X*k,z=lerp(a.z,d.z,t)+Z*k
   const base=r.pass?lerp(r.h0,r.h1,t):r.bridge?spanHeight(t):mountain(x,z)
   return [x,base+h+.018,z]
 }
 const W=w*.5
 const mouth=plannedPort&&!r.bridge&&!r.pass&&Math.max(a.z,d.z)>-949&&Math.min(a.z,d.z)<144&&
    ((Math.max(a.x,d.x)>897&&Math.min(a.x,d.x)<1320)||(Math.min(a.x,d.x)<-740&&Math.max(a.x,d.x)>-912))
 // Clip both inner and outer lips at minor roads that meet a long avenue
 // between nodes. The main asphalt strip and its original UVs stay whole.
 function leaveClear(s,t){
    for(const k of [W+.02,W+1.97,W+3.91]){
       const p=at(t,k*s)
       if(borderRoad(p[0],p[2],.159))return true
    }
    return false
 }
 function sidewalks(s,m0,m1){
    if(!mouth)return [[m0,m1]]
    const step=(m1-m0),cnt=Math.max(2,Math.ceil(step*L/.582)),result=[]
    let x=m0,open=leaveClear(s,x),a=x
    for(let j=1;j<=cnt;j++){
       const t=m0+step*j/cnt,next=leaveClear(s,t)
       if(next!==open){
          let lo=x,hi=t
          for(let i=0;i<5;i++){
             const m=(lo+hi)*.5
             if(leaveClear(s,m)===open)lo=m
             else hi=m
          }
          const cut=(lo+hi)*.5
          if(!open)result.push([a,cut])
          a=cut;open=next
       }
       x=t
    }
    if(!open)result.push([a,m1])
    return result
 }
 for(let i=0;i<n;i++){
    const m=i/n,k=(i+1)/n
    const h=r.bridge?.08:r.key.startsWith('N')?.008:0
    const station=f=>r.pass||r.link||L<73?58+L*f:min(f,1-f)*L
    b.road(at(m,-W,h),at(m,W,h),at(k,W,h),at(k,-W,h),r.bridge?0x4f576b:0x424b59,r.w>=22?3:r.pass?1:2,station(m),station(k))
    for(const s of [-1,1]){
      const maxK=s*(W+(r.bridge?3.17:3.94))
      const q=s*W
      // Keep crossing asphalt exposed. Sidewalk strips stop at the kerb
      // line, before either the painted stop or the crossing lanes.
      const cut=r.pass||r.bridge?0:min(.22,13.437/L)
      if(min(k,1.-cut)<=max(m,cut))continue
      for(const [m0,m1] of sidewalks(s,max(m,cut),min(k,1.-cut))){
      if(m1<=m0)continue
      const P=at(m0,maxK,h+.064),Q=at(m1,maxK,h+.064),R=at(m1,q,h+.064),S=at(m0,q,h+.064)
      if(s===-1)b.quad(P,S,R,Q,0x959098,-6)
      else b.quad(S,P,Q,R,0x959098,-6)
      if(r.pass){
         const lowA=at(m,maxK,-6.753),lowB=at(k,maxK,-6.753)
         if(s>0)b.quad(lowA,lowB,Q,P,0x636a75)
         else b.quad(lowB,lowA,P,Q,0x636a75)
         if(s!==r.streetSide){
            b.tube(at(m,maxK,.671),at(k,maxK,.671),.098,0x877059,-1)
            b.tube(at(m,maxK,.079),at(m,maxK,.671),.071,0x4f514d,-1)
         }
      }
      if(r.bridge){
         const l=at(m,maxK,-1.247),j=at(k,maxK,-1.247)
         if(s===1)b.quad(l,j,Q,P,0x83969a)
         else b.quad(j,l,P,Q,0x83969a)
         // A thin passenger-height cap and a luminous fascia face the water.
         b.tube(at(m,maxK,1.184),at(k,maxK,1.184),.064,0x5a6473,-1)
         b.tube(at(m,maxK,.612),at(k,maxK,.612),.035,0x697c82,-1)
         b.tube(at(m,maxK+s*.01,-.116),at(k,maxK+s*.01,-.116),.164,0x89cce9,-2)
         b.tube(at(m,maxK,.159),at(m,maxK,1.208),.075,0x57687b)
         b.tube(at((m+k)*.5,maxK,.159),at((m+k)*.5,maxK,1.208),.075,0x57687b)
      }
      }
    }
 }
 if(r.bridge)crossing(b,r,at)
}
