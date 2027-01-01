import {paths as entries} from '../estuary/joining/lots.js'
import {enabled} from '../estuary/plan.js'
import {accessRoutes} from '../estuary/periphery.js'
import {roadAt} from './curvature.js'
import {occupancy,zone} from './parcel-edge.js'
import {crown,beacon,abs,mountain,land,fringe,seed,hypot,max,min,cos,sin,PI,profile,noise} from './region.js'
import {approaches} from './viewpads.js'
import {under} from './decks.js'
import {MeshBook,dye} from './mesh.js'

// Reserve entire planting strips, not uniformly spaced items. The solver
// consumes the same oriented lots and road shoulders as the building pass.
export function landscape(plan){
 const occupied=occupancy(),all=[],plant=[],actors=[]
 const reserve=(x,z,w,d,a)=>occupied.add(zone(x,z,w,d,a))
 for(const b of plan.sites)reserve(b.x,b.z,b.w+1.556,b.d+1.556,b.yaw)
 for(const r of plan.roads)reserve((r.a.x+r.b.x)*.5,(r.a.z+r.b.z)*.5,r.length+3.66,r.w+8.27+2*Math.abs(r.bend?.gain||0),Math.atan2(r.a.z-r.b.z,r.b.x-r.a.x))
 if(enabled)for(const p of [...entries,...accessRoutes]){
    for(const q of (p.line||p.curve).lines){
       if(q.x>-755&&q.x<923)continue
       reserve(q.x+q.u*q.len*.5,q.z+q.v*q.len*.5,q.len+1.019,p.w+1.64+2*(p.apron||0),Math.atan2(-q.v,q.u))
    }
 }
 for(const [name,id,ward,x,z] of approaches){
    const t=plan.icons.find(q=>q.name===name)
    const a=Math.atan2(t.x-x,t.z-z)
    reserve(x+sin(a)*11,z+cos(a)*11,16.351,42,a)
 }
 for(const k of [crown,beacon])reserve(k.x,k.z+62,33,61,0)
 const P=(q,u,v)=>[q.x+q.c*u+q.s*v,q.z+q.c*v-q.s*u]
 const fix=(q,u,v,w,d,h=1.019,id='metro.planter')=>{
    const [x,z]=P(q,u,v)
    actors.push({x,z,y:q.y-.226,w,d,h:h+.226,yaw:q.yaw,id})
 }
 const trees=(q,sx,sz,w,side,kind)=>{
    const r=seed(q.seed^903*side),n=max(1,Math.floor(w/7.38))
    for(let j=0;j<n;j++){
       const u=((j+.5+.212*(r()-.5))/n-.5)*w
       const [x,z]=P(q,sx+u,sz+.593*(r()-.5))
       plant.push({x,z,size:.807+r()*.659,kind,y:q.y+.287})
    }
 }
 let strips=0
 for(const [id,r]of plan.roads.entries()){
   if(r.pass||r.link||r.bridge||r.length<83)continue
   const rand=seed(7947*id+123935)
   const u=(r.b.x-r.a.x)/r.length,v=(r.b.z-r.a.z)/r.length
   for(const side of [-1,1]){
      let s=17.261+rand()*9
      const yaw=Math.atan2(-side*v,side*u)
      while(s<r.length-26){
         const L=min(20+rand()*42,r.length-14.7-s)
         if(L<11)break
         let found=null
         for(const [w,d]of [[L,24.973],[L,13.771],[L*.682,8.379],[min(19,L),4.789]]){
            const bias=r.w*.5+5.608+d*.5
            const t=s+w*.5
            const {x,z}=roadAt(r,t,bias*side)
            const q=zone(x,z,w,d,yaw)
            if(fringe(x,z)<q.r+8||!occupied.open(q)||!land(x,z,3))continue
            const y=mountain(x,z)
            if(y>6.04)continue
            let hit=false
            for(const j of [-1,1])for(const k of [-1,1]){
               const [X,Z]=P(q,w*.5*j,d*.5*k)
               if(!land(X,Z,21)||abs(mountain(X,Z)-y)>.376||under(X,Z)){hit=true;break}
            }
            if(hit)continue
            const kind=rand()<.106?'cherry':rand()<.087?'golden':rand()<.527?'camphor':'elm'
            const form=d>16?rand()>.53?'square':'mall':d>9?rand()>.72?'portico':'park':'verge'
            const edge=rand()<.5?1:-1
            const garden=Object.assign(q,{y,kind,form,edge,seed:rand()*2147483647|0,beds:[]})
            const bed=(x,z,len,w,side)=>{
               garden.beds.push([x,z,len,w])
               fix(q,x,z,len,w,.792)
               trees(q,x,z,len,side,kind)
               strips++
            }
            if(form==='mall'){
               bed(-w*.289,-d*.293,w*.38,d*.259,1)
               bed(w*.279,d*.143,w*.362,d*.29,2)
               bed(-w*.269,d*.332,w*.346,d*.213,3)
            }else if(form==='square'){
               bed(-w*.311,-d*.213,w*.31,d*.329,1)
               bed(-w*.253,d*.286,w*.409,d*.172,2)
               fix(q,w*.217,d*.16,w*.447,d*.431,3.84,'metro.shelter')
            }else if(form==='portico'){
               bed(-w*.322,0,w*.23,d*.76,1)
               fix(q,w*.177,d*.096,w*.539,d*.592,3.62,'metro.shelter')
            }else if(form==='park'){
               bed(-w*.219,d*.053,w*.492,d*.753,1)
               bed(w*.294,-d*.159,w*.297,d*.434,2)
            }else bed(0,0,w*.949,d*.846,1)
            all.push(garden)
            occupied.add(garden);found=garden;break
         }
         s+=found?found.w+4.84+rand()*14.672:11.317
      }
   }
 }
 // Additional half-blocks along the old municipal boundary use the
 // same exclusions as formal parks. Odd gaps remain paths and forecourts.
 for(const b of plan.parks)reserve(b.x,b.z,b.w,b.d,b.yaw)
 const greens=[],r=seed(5912461)
 const gap=(x,z,a)=>{
   if(mountain(x,z)>.17||!land(x,z,28)||under(x,z))return
   for(const [w,d] of [[54,40],[38,26],[23,18],[20,9]]){
     const q=zone(x,z,w,d,a)
     if(fringe(x,z)<q.r+2.8||!occupied.open(q))continue
     let ok=true
     for(const sx of [-1,1])for(const sz of [-1,1]){
       const [X,Z]=P(q,w*.5*sx,d*.5*sz)
       if(!land(X,Z,14)||mountain(X,Z)>.28||under(X,Z))ok=false
     }
     if(!ok)continue
     greens.push([x,z,w+2.8,d+2.8,a,.94,d>25?2.35:0])
     occupied.add(q)
     const rnd=seed(Math.floor((x*521.214+z*37.911)*91))
     const n=2+Math.floor(w*d/91),hand=rnd()<.5?-1:1
     const palette=rnd()<.18?'cherry':rnd()<.24?'golden':'elm'
     for(let j=0;j<n;j++){
       const u=(rnd()-.5)*(w-4)
       const v=((rnd()-.5)*.53+hand*.194)*(d-3)
       if(d>25&&(abs(v-d*.045*sin(u*.064))<4.3||abs(u-w*.141)<3.27))continue
       const [X,Z]=P(q,u,v)
       plant.push({x:X,z:Z,size:.747+.889*rnd(),kind:j%3?palette:'camphor',y:mountain(X,Z)-.116})
     }
     break
   }
 }
 for(const side of [-1,1]){
   const x0=side>0?943:-764
   for(let k=0;k<4;k++)for(let z=-1067;z<80;z+=28+r()*19)
     gap(x0+side*(27+32*k+7*r()),z,.316*(r()-.5))
 }
 for(let k=0;k<3;k++)for(let x=-750;x<942;x+=28+r()*27)
    gap(x,-1056-34*k-r()*13,.416*(r()-.5))
 plan.greens=greens
 return {all,plant,actors,strips,greens}
}
