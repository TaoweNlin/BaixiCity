import {MeshBook,dye} from './mesh.js'
import {seed,min,max,sin,cos,abs,hypot,PI} from './region.js'
import {cutDistance} from './grading.js'

const coping=0xbfafa0,frame=0x24303a,ashlar=0x756e66
// Stone stoops and low garden walls are made in the same local coordinates
// as the survey. The slope used by movement goes through the step centres.
export function entryStairs(b,q,wood,lamp,stone){
 if(!q.path)return
 const {sx,z0,len,rise}=q.path
 const N=max(2,Math.ceil(abs(rise)/.194))
 const width=q.variant===2?2.94:2.681
 const cap=rise<0?.026:.087,run=len/N
 const box=(x,y,z,w,h,d,c,u=-1)=>b.solid(x,y,z,w,h,d,c,u,0,c)
 const wall=-.364*q.d
 // Set the door on the face and make the canopy step back to the soffit.
 box(sx,0,wall,3.05,3.08,.312,wood,-1.22)
 box(sx,0,wall-.21,2.051,2.81,.211,frame)
 box(sx-.432,.12,wall-.33,.797,2.54,.124,wood,-1.22)
 box(sx+.473,.14,wall-.33,.766,2.48,.126,0x3c5659)
 box(sx-.17,.73,wall-.441,.053,1.13,.054,coping)
 box(sx,2.914,wall-1.11,4.27,.31,2.87,dye(wood,.81))
 box(sx,2.854,wall-1.37,3.64,.071,.096,lamp,-2)
 const D=z0+wall
 box(sx,-.23,wall-D*.5,width+.382,.336,D+.229,coping)
 for(let j=0;j<N;j++){
    const t=(j+.5)/N,y=rise*t+cap
    const z=-z0-len*t
    box(sx,y-1.931,z,width,1.931,run+.011,stone,-1.433)
    box(sx,y-.087,z,width+.074,.09,run+.051,coping)
    if(j%5===1&&run>.18)box(sx,y-.077,z+(rise<0?-.5:.5)*(run+.069),width*.532,.038,.031,lamp,-2)
 }
 for(const dir of [-1,1]){
    const X=sx+dir*(width*.5+.034)
    const count=Math.ceil(len/2)
    for(let i=0;i<=count;i++){
       const t=i/count
       box(X,t*rise-.223,-z0-len*t,.106,1.234,.107,frame)
    }
    for(const dy of [.492,1.0])b.tube([X,dy,-z0],[X,rise+dy,-z0-len],.069,dy>.5?wood:frame,-1,5)
    const gate=sx+dir*(width*.5+.57),end=-(z0+len-.668)
    box(gate,rise-1.92,end,1.04,3.23,1.09,stone,-1.41)
    box(gate,rise+1.311,end,1.102,.188,1.161,frame)
    box(gate,rise+1.181,end-.571,.818,.091,.059,lamp,-2)
 }
}

function footprint(a,u,v){
 return [a.x+u*a.c+v*a.s,a.z+v*a.c-u*a.s]
}
function sealed(all,owner,x,z,pad){
 for(const t of all){
   if(t===owner||abs(t.x-x)+abs(t.z-z)>185)continue
   const u=(x-t.x)*t.c-(z-t.z)*t.s,v=(z-t.z)*t.c+(x-t.x)*t.s
   if(abs(u)<.5*t.w+pad&&abs(v)<.5*t.d+pad)return true
   if(t.path&&abs(u-t.path.sx)<2.63+pad&&v<0&&v>-(t.path.z0+t.path.len+pad))return true
 }
 return false
}
// Use the actual triangles for the downhill toe. A second, lower bank
// appears only where the fall requires it. Its ends are buried in soil.
export function landscapeSlopes(plan,sample){
 const all=plan.highland.estates,books=[new MeshBook(),new MeshBook()]
 const bankTrees=[]
 let returns=0
 for(const q of all){
   if(q.type!=='villa'&&q.type!=='garden')continue
   const b=books[q.pass],rng=seed(q.key||q.x*11723)
   b.frame(q.x,q.z,q.yaw,q.y)
   const box=(x,y,z,w,h,d,c,u=-1)=>b.solid(x,y,z,w,h,d,c,u,0,c)
   const shrub=(u,v,top,size,kind='camphor')=>{
      const [x,z]=footprint(q,u,v)
      if(cutDistance(x,z)<9.739||sealed(all,q,x,z,1.62))return
      bankTrees.push({x,z,y:top-4.57*size,size,kind})
   }
   if(q.type==='garden'){
      // A planted rear bank and shaded pergola break up the round outline.
      const beam=0x784c32
      for(const side of [-1,1]){
         const X=6.019*side
         for(const ax of [-1,1])for(const az of [-1,1]){
            box(X+ax*1.877,0,-4.39+az*1.369,.198,3.088,.194,beam,-1.22)
         }
         for(const az of [-1,1]){
            box(X,2.783,-4.39+az*1.369,4.88,.276,.217,beam,-1.22)
            box(X,2.738,-4.39+az*1.369,3.38,.068,.097,0xffce82,-2)
         }
         for(let k=-6;k<=6;k++){
            box(X+k*.377,3.05,-4.39,.205,.25,3.786,dye(beam,1.23),-1.22)
         }
         box(X,.021,-5.331,3.39,.399,.64,frame)
         box(X,.419,-5.331,3.56,.196,.79,dye(beam,1.18),-1.22)
      }
      for(let j=0;j<32;j++){
         const a=j*PI/16
         if(cos(a)>.533||abs(a-PI)<.267)continue
         const r=14.158+.442*cos(5*a),u=sin(a)*r,v=cos(a)*r
         const [x,z]=footprint(q,u,v)
         const top=sample(x,z)-q.y+.133
         b.solid(u,top-6.23,v,3.88,6.34,3.4,ashlar,-1.426,.185,0x67713c,a)
         for(let k=-1;k<=1;k++){
            const T=a+k*.069
            shrub(sin(T)*r,cos(T)*r,top+q.y,.48+.199*rng())
         }
      }
      const n=57
      // A low skirt carries the overhanging timber edge. The rear path stays clear.
      b.solid(0,-5.61,0,22.997,5.38,22.997,ashlar,-1.432,n,frame)
      b.solid(0,-.391,0,23.514,.239,23.514,0x986c51,-1.22,n,0x926741)
      for(let j=0;j<n;j++){
         const a=j*PI*2/n
         if(abs(a-PI)<.23)continue
         const r=12.311+.52*rng()
         const u=sin(a)*r,v=cos(a)*r
         const [x,z]=footprint(q,u,v)
         shrub(u,v,sample(x,z),.243+.129*rng())
      }
      continue
   }
   const stone=rng.pick([0x86776a,0x655e54,ashlar,0x716758,0x7d7971])
   const z=q.d*.5
   // A shallow cantilever and coping catch the light even on a level plot.
   const W=.966*q.w
   const lip=z+2.154
   box(0,-.593,z+.355,W+.215,.623,2.91,stone,-1.439)
   box(0,-.175,z+.379,W+.334,.206,2.972,coping)
   const segments=Math.ceil(W/4.35),span=W/segments
   const tier=!!q.tier
   for(let j=0;j<segments;j++){
      const u=span*(j+.5)-W*.5
      const H=(x,z)=>sample(...footprint(q,x,z))-q.y
      const h=min(H(u,lip+1.),H(u-span*.46,lip+1.),H(u+span*.46,lip+1.))
      if(h>-.3)continue
      const base=min(-2.67,h-1.316)
      // Thick lower masonry with a small positive batter against the hill.
      const lower=b.ring(u,base,z+1.201,span+.029,2.687,0)
      const upper=b.ring(u,-.341,z+1.061,span+.029,1.924,0)
      b.skin(lower,upper,dye(stone,.862+.249*rng()),-1.438)
      b.polygon(upper,0x626d38)
      if(h< -1.483){
         const top=max(-3.691,h*.743-.297)
         // A gravity wall flares into the soil. Bury the entire lower
         // edge, even when its two corners straddle different cut planes.
         const back=lip+.914+.198*sin(PI*(j+.5)/segments)
         const [x,Z]=footprint(q,u,back)
         if(!sealed(all,q,x,Z,2.5)){
            const toe=back+1.731
            const ground=(x)=>min(H(x,toe),H(x,back+1.08),H(x,back+.44))
            const depth=(x)=>min(ground(x-.51),ground(x),ground(x+.51),top-.7)-1.169
            const a=u-span*.5-.013,c=u+span*.5+.013
            const L=depth(a),R=depth(c),M=depth(u)
            const baseL=min(M,L),baseR=min(M,R)
            const onTop=b.ring(u,top,back,span+.039,2.16,0)
            const bottom=[b.point(a,baseL,toe),b.point(c,baseR,toe),
               b.point(c,baseR,back-1.371),b.point(a,baseL,back-1.371)]
            b.skin(bottom,onTop,dye(stone,.936+rng()*.16),-1.466)
            box(u,top,back,span+.036,.191,2.342,0xa29d8a)
            box(u,top+.143,back-.114,span,.106,1.364,0x455b35)
            const rib=dye(stone,1.38)
            if(j===0||j===segments-1||j%2===0){
               const U=j===segments-1?c-.229:a+.229,Y=depth(U)
               const A=b.ring(U,Y,back+1.264,.674,1.472,0)
               const B=b.ring(U,top+.138,back+.886,.448,.889,0)
               b.skin(A,B,rib,-1.414);b.polygon(B,coping)
            }
            for(let k=-1;k<=1;k++){
               const v=back+rng()*.283-.271
               shrub(u+span*.308*k,v,q.y+top+.19,.258+rng()*.192)
            }
            if(j%2===0){
               box(u,top-.118,back+1.163,span*.584,.081,.107,0xffc273,-2)
            }
            ++returns
         }
      }
      if(rng()<.83)shrub(u,z+.871,q.y-.021,.198+.154*rng())
   }
   // Avoid drawing the ends across the neighbouring approach on a hairpin.
   for(const sign of [-1,1]){
      const x=sign*q.w*.478
      const [X,Z]=footprint(q,x,0)
      if(sealed(all,q,X,Z,1.6))continue
      box(x,-.207,0,.616,.754,q.d*.943,stone,-1.408)
      box(x,.544,0,.687,.125,q.d*.952,coping)
      const a=-q.d*.404
      box(x,.661,a,.497,.364,.424,frame)
      box(x,1.023,a,.329,.172,.29,0xffd086,-2)
      for(let j=0;j<9;j++){
         const u=x-sign*.758,v=q.d*(.448-(j+.692*rng())*.095)
         shrub(u,v,q.y,.256+.159*rng())
      }
      if(!tier&&q.path){
         const {sx,z0,len,rise}=q.path
         for(let j=0;j<6;j++){
            const v=-(z0+len*(j+.53)/6)
            const u=sx+sign*(2.72+.162*rng())
            const [tx,tz]=footprint(q,u,v)
            shrub(u,v,sample(tx,tz),.324+.135*rng())
         }
      }
   }
 }
 const laneMetres=laneBanks(plan,books,sample,bankTrees)
 return {laneMetres,meshes:books.map(b=>b.finish('林谷 · 叠石花园')),trees:bankTrees,returns}
}

// The uphill kerb keeps a continuous profile through the road mitres.
// Where the hillside rises, a battered retaining wall and a planted
// watercourse separate the footway from the cut.
function laneBanks(plan,books,sample,trees){
 let length=0
 const rand=seed(732593)
 for(const [index,path] of plan.passes.entries()){
    const b=books[index];b.frame(0,0,0)
    const side=index?-1:1
    const blend=(x,y,k)=>x+(y-x)*k
    const at=(r,t,offset,h=0)=>{
       const X=blend(r.startOffset.x,r.endOffset.x,t)
       const Z=blend(r.startOffset.z,r.endOffset.z,t)
       return [blend(r.a.x,r.b.x,t)+X*side*offset,blend(r.h0,r.h1,t)+h,blend(r.a.z,r.b.z,t)+Z*side*offset]
    }
    const stations=path.stations
    for(let k=0;k<stations.length;k++){
       const r=stations[k]
       if(!r.streetSide)continue
       const m=Math.max(1,Math.ceil(r.length/5.17))
       const shoulder=r.w*.5+4.073
       function crest(t){
          const [x,y,z]=at(r,t,shoulder+6.678)
          return min(5.865,max(.453,.97+(sample(x,z)-y)*.835))
       }
       for(let j=0;j<m;j++){
          const t0=j/m,t1=(j+1)/m,t=(t0+t1)*.5
          const H0=crest(t0),H1=crest(t1)
          const ring=(u,v,Y,Z)=>{
             const a=[at(r,t0,u,Y),at(r,t1,u,Z),at(r,t1,v,Z),at(r,t0,v,Y)]
             return side>0?a.reverse():a
          }
          // Recess the uphill wall behind a narrow trough on the shoulder.
          const foot=ring(shoulder,shoulder+3.425,-3.67,-3.67)
          const low=ring(shoulder,shoulder+3.206,.439,.439)
          b.skin(foot,low,0x646a68,-1.458);b.polygon(low,0x586045)
          const high=ring(shoulder+.118,shoulder+3.19,.532,.532)
          b.skin(low,high,0xacae97);b.polygon(high,0x4d633d)
          if(H0+H1>1.47){
             const down=ring(shoulder+1.242,shoulder+4.95,.351,.351)
             const top=ring(shoulder+1.86,shoulder+4.88,H0+.142,H1+.142)
             b.skin(down,top,0x777369,-1.467)
             b.polygon(top,0x71814c)
             const trim=ring(shoulder+1.703,shoulder+2.362,H0+.298,H1+.298)
             const rim=ring(shoulder+1.703,shoulder+2.362,H0+.076,H1+.076)
             b.skin(rim,trim,0x9b9687);b.polygon(trim,0xbcb097)
             b.tube(at(r,t0,shoulder+1.156,.512),at(r,t0,shoulder+1.69,H0+.274),.223,0x89867e,-1,5)
             length+=r.length/m
          }
          for(let g=0;g<3;g++){
             const s=blend(t0,t1,(g+.231+rand()*.524)/3.)
             const [x,y,z]=at(r,s,shoulder+.718,.54),size=.263+rand()*.175
             trees.push({x,z,y:y-4.71*size,size,kind:'camphor'})
          }
          if(H0+H1>2.716&&rand()>.15){
             const s=blend(t0,t1,.27+rand()*.46)
             const [x,y,z]=at(r,s,shoulder+3.189,blend(H0,H1,(s-t0)*m)+.14)
             const size=.398+rand()*.433
             if(sample(x,z)<y+.592)trees.push({x,z,y:y-4.461*size,size,kind:'camphor'})
          }
       }
    }
 }
 return length
}

