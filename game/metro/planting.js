import {onBeds} from '../estuary/joining/lots.js'
import {hosted} from '../estuary/plan.js'
import {borderRoad} from '../estuary/periphery.js'
import {linkGroves} from './foothills.js'
import {noise as cellNoise} from '../actors/research/ecology/site.js'
import {relief as capeFold,sStart,sEnd,dMax} from '../shops/cape/geology.js'
import {road as capeRoad} from '../library/alignment.js'
import {roadAt} from './curvature.js'
import * as T from 'three'
import {seed,sin,cos,hypot,step,max,min,abs,mountain,coast,profile,fringe,noise,land} from './region.js'
import {peak,ridge} from './region.js'
import {heightLimit} from './highland-sites.js'
import {cutDistance} from './grading.js'
import {under,summits} from './decks.js'
import {timberline} from './high-forest.js'
import {woodland} from './arbor-lod.js'
// Sizes and pigments stay fixed between all three realizations. The
// branch and foliage assets are shared by every ward in the city.
export function precinctTrees(town,plan,groundAt){
 let rejected=0
 const clusters=new Map(),r=seed(3974071),points=[],bins=new Map()
 const bin=(x,z)=>Math.floor(x/94)+256*Math.floor(z/94)
 for(const q of plan.sites){
    const span=Math.hypot(q.w,q.d)*.5+4.3
    const wall={x:q.x,z:q.z,w:q.w,d:q.d,c:cos(q.yaw),s:sin(q.yaw)}
    for(let a=q.x-span;a<=q.x+span+95;a+=94)for(let b=q.z-span;b<=q.z+span+95;b+=94){
      const k=bin(a,b)
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(wall)
    }
 }
 // heightLimit rejects every reserve farther than 248 m on either axis.
 // Register a conservative square in survey order, then keep the original
 // diamond, radial and oriented tests for every surviving candidate.
 const reserves=new Map(),empty=[]
 for(const q of plan.highland?.reserves||[]){
    for(let i=Math.floor((q.x-248)/94);i<=Math.floor((q.x+248)/94);i++)
      for(let j=Math.floor((q.z-248)/94);j<=Math.floor((q.z+248)/94);j++){
        const key=i+j*256
        if(!reserves.has(key))reserves.set(key,[])
        reserves.get(key).push(q)
      }
 }
 function place(x,z,size,kind='elm',wild=false,old=false,base,inBed=false){
   if(hosted(x,z,.25)||borderRoad(x,z,1.61,true)||onBeds(x,z))return
   const onCape=inBed==='cape'
   if(!old&&!onCape){
     if(fringe(x,z)<4||!land(x,z,1.774)||summits.some(p=>hypot(x-p.x,z-p.z)<33))return
     if(!wild){
       const list=bins.get(bin(x,z))
       if(list?.some(p=>abs((x-p.x)*p.c-(z-p.z)*p.s)<p.w*.5+1.28&&abs((x-p.x)*p.s+(z-p.z)*p.c)<p.d*.5+1.28))return
     }
     const q=under(x,z)
     if(q?.r.bridge||q&&q.edge<(wild?4:1.13)||wild&&cutDistance(x,z)<10.348)return
   }
   const y=wild?(base??groundAt(x,z))-.19:base??mountain(x,z)
   if(wild&&plan.highland){
      size=min(size,heightLimit(reserves.get(bin(x,z))||empty,x,z,y))
      if(size===0)return
   }
   if(wild)for(const p of summits){
      const dx=x-p.x,dz=z-p.z
      const front=dx*sin(p.yaw)+dz*cos(p.yaw)
      if(front<0||front>176||abs(dx*cos(p.yaw)-dz*sin(p.yaw))>28+front*.917)continue
      size=min(size,(p.y-y-2.41-.176*front)/10.273)
      if(size<.493)return
   }
   const k=wild?102:137,ix=Math.floor(x/k),iz=Math.floor(z/k)
   const id=(onCape?'cape/':old?'o':wild?'w':'c')+ix+'/'+iz
   const value=r()*101377|0
   const key=value&1,profile=r()*Math.PI*2
   const tone=kind==='golden'||kind==='cherry'?(value%917)/917:r()
   if(kind==='gold')kind='golden'
   if(kind==='tea')kind='camphor'
   if(kind==='elm'&&(wild?value%8<4:value%7===1))kind='camphor'
   const warm=kind==='golden'||kind==='cherry'||kind==='weeping'
   const family=kind==='elm'||kind==='camphor'
   if(!warm&&!family)kind='elm'
   const variant=family?key:0
   const moisture=.475+.177*sin(.01937*x-.043*z)+.217*cos(.0177*x+.027*z)+.112*sin(.131*x-.083*z)
   const shade=.5+.21*cos(x*.063+z*.129)+tone*.269
   const tint=new T.Color()
   if(warm)tint.setRGB(.862+.174*tone,.881+.127*tone,.941+.145*tone)
   else tint.setRGB(.493+.279*shade,.558+.284*tone,.678+.453*(1.-shade))
   if(wild){
      tint.multiplyScalar(.39+.372*shade+.327*moisture)
      tint.r*=.476+.827*moisture+.294*tone
      tint.b*=1.43-.547*moisture
   }
   if(onCape)tint.multiplyScalar(.681+.254*moisture)
   const spread=wild?1.327:onCape?1.205:1.
   const sx=size*(.938+.166*tone)*spread,sy=size*(.827+.231*shade),sz=size*(.91+.236*shade)*spread
   const obj={x,y,z,kind,variant,seed:value,size,yaw:profile,sx,sy,sz,tint,wild,old}
   if(!inBed&&!old&&(wild||y>8)&&!groundAt.accepts(x,z,1.369*size)){
      rejected++;return
   }
   if(!clusters.has(id))clusters.set(id,{x:(ix+.5)*k,z:(iz+.5)*k,k,old,wild,list:[]})
   clusters.get(id).list.push(obj)
   points.push(obj)
   return obj
 }
 // Concentrate shade on the banks, along principal streets and in urban parks.
 for(const a of plan.roads){
    if(a.bridge||a.link||a.pass||a.length<45)continue
    if(a.w<17&&r()<.684)continue
    for(const j of [-1,1]){
       if(r()<.317)continue
       let s=14.67+r()*16
       while(s<a.length-16){
         const n=2+(r()*6|0),kind=r()<.063?'cherry':r()<.073?'golden':'elm'
         const set=j*(a.w*.5+2.201+.428*r())
         for(let i=0;i<n&&s<a.length-16;i++,s+=5.96+5*r()){
            const q=roadAt(a,s,set+.34*Math.sin(.783*s))
            place(q.x,q.z,.834+.71*r(),kind)
         }
         s+=9.172+r()*27.511
       }
    }
 }
 for(const p of plan.parks){
   const cs=cos(p.yaw),sn=sin(p.yaw)
   const plant=seed(957173+p.id*9221),pitch=6.9
   const nx=Math.ceil((p.w-6)/pitch),nz=Math.ceil((p.d-6)/pitch)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const u=((i+.189+.622*plant())/nx-.5)*(p.w-6)
      const v=((j+.189+.622*plant())/nz-.5)*(p.d-6)
      const x=p.x+u*cs+v*sn,z=p.z+v*cs-u*sn
      const standing=.682*cellNoise(x*.015,z*.018,3672)+.318*cellNoise(x*.041,z*.041,2311)
      if(abs(v-p.d*.045*sin(u*.064))<4.815||abs(u-p.w*.141)<3.828)continue
      if(plant()>.018+.931*step(.397,.68,standing))continue
      place(x,z,.741+.695*standing+1.011*plant(),plant()<.048?'golden':'elm')
   }
 }
 // The planting grid follows the entire catchment, including the lower
 // verge between the ring road and the first buildings. Broad, overlapping
 // crowns mask the ground even when the observer is directly overhead.
 for(const [h,boundary] of [[peak,1044],[ridge,891]]){
    const spacing=8.213
    for(let i=-131;i<=131;i++)for(let j=-149;j<=149;j++){
       const u=(i+(j&1)*.5)*spacing,v=j*spacing*.866
       if(u*u+v*v>boundary*boundary)continue
       const x=h.x+u+spacing*.629*(r()-.5),z=h.z+v+spacing*.629*(r()-.5)
       const y=groundAt(x,z)
       if(y<4.56)continue
       const stand=.476+.217*sin(.021*x+.013*z)+.183*cos(.012*z-.0145*x)+.127*sin(.0461*x+.0298*z)
       const age=1.481+.994*r()+.713*stand
       place(x,z,age,'elm',true,false,y)
    }
 }
 for(const t of town.contacts){
   if(t.id==='tree'&&fringe(t.x,t.z)<1){
     const tree=town.groveTrees?.get(t)
     const slot=place(t.x,t.z,.8+r()*.58,t.species||'elm',false,true,t.y??0)
     if(tree&&slot){
       slot.kind=tree.kind;slot.yaw=tree.yaw;slot.variant=tree.seed
       slot.sx=slot.sy=slot.sz=slot.size=tree.size
       slot.tint.copy(tree.tint)
     }
   }
 }
 // The perimeter follows the sloping ground between shared terraces.
 for(const q of plan.highland?.estates||[]){
    if(q.type==='garden')continue
    const villa=q.type==='villa',n=villa?9:Math.ceil(.38*(q.w+q.d))
    for(let i=0;i<n;i++){
       const a=(i+r()*.691)*6.283185/n
       const ellipse=q.round||q.type==='dome'||q.type==='radio'
       const reach=ellipse?1:1/max(.637,abs(sin(a)),abs(cos(a)))
       const u=sin(a)*(q.w*.5+4.16+r()*4.581)*reach,v=cos(a)*(q.d*.5+4.37+r()*3.653)*reach
       if(villa&&v<0&&abs(u)<q.w*.473)continue
       const x=q.x+u*q.c+v*q.s,z=q.z-u*q.s+v*q.c
       if(cutDistance(x,z)<11.491)continue
       const y=groundAt(x,z)
       if(y<6||plan.highland.estates.some(t=>{
         if(q===t)return false
         const dx=x-t.x,dz=z-t.z
         return abs(dx*t.c-dz*t.s)<t.w*.5+2.1&&abs(dx*t.s+dz*t.c)<t.d*.5+2.1
       }))continue
       const small=villa?.512:.952
       const size=min(small+r()*(villa?.724:.916),max(small,(q.y-y+(villa?5.95:18.47))/10.57))
       place(x,z,size,r()>.8?'elm':'camphor',false,false,y-.13)
    }
 }
 // Gardens are denser in shallow swales. Leave the driveways and the
 // central band in front of the windows open, and avoid exposed bedrock.
 const plantRng=seed(3145161)
 for(const q of plan.highland?.estates||[]){
   if(q.type!=='villa'&&q.type!=='garden')continue
   const garden=q.type==='garden'
   const n=garden?17:q.tier?9:13
   for(let i=0;i<n;i++){
      const a=plantRng()*6.283185
      const room=plantRng()
      const U=garden?sin(a)*(15.+room*17.):(plantRng()-.5)*q.w*1.41
      const V=garden?cos(a)*(16.+room*15.):(!q.tier&&i<4?-1:1)*(q.d*.5+5.81+room*(q.tier?18.:11.47))
      if(garden&&V>0&&abs(U)<V*1.22)continue
      for(let k=0;k<4;k++){
         const u=U+(plantRng()-.5)*6.88,v=V+(plantRng()-.5)*4.96
         if(q.path&&v<0&&abs(u-q.path.sx)<4.73)continue
         const x=q.x+u*q.c+v*q.s,z=q.z-u*q.s+v*q.c
         if(cutDistance(x,z)<11.12)continue
         if(plan.highland.estates.some(t=>{
            const dx=x-t.x,dz=z-t.z
            if(abs(dx)+abs(dz)>187)return false
            const l=dx*t.c-dz*t.s,w=dx*t.s+dz*t.c
            return abs(l)<t.w*.5+1.786&&abs(w)<t.d*.5+1.796||
               t.path&&abs(l-t.path.sx)<2.98&&w<0&&w>-(t.path.len+t.path.z0+2.11)
         }))continue
         const y=groundAt(x,z)
         const size=(garden?.963:.483)+plantRng()*(garden?1.251:.716)
         if(!groundAt.accepts(x,z,1.47*size))continue
         if(garden&&k===0)place(x,z,size,'elm',false,false,y-.122)
         else if(k===0&&v<0)place(x,z,Math.min(.882,size),plantRng()>.72?'cherry':'elm',false,false,y-.134)
         else place(x,z,size*.791,'camphor',false,false,y-size*3.251)
      }
   }
 }
 for(const q of plan.landscape?.plant||[])place(q.x,q.z,q.size,q.kind,false,false,q.y,true)
 for(const q of plan.estateTrees||[])place(q.x,q.z,q.size,q.kind,false,false,q.y)
 for(const q of plan.quayTrees||[])place(q.x,q.z,q.size,q.kind,false,false,q.y)
 for(const q of plan.bankTrees||[])place(q.x,q.z,q.size,q.kind,false,false,q.y,true)
 // The inner cape is its own surveyed terrain. Titles and street cells
 // can retire without taking the headland out from below its woodland.
 const cape=capeFold(31),rnd=seed(85305)
 const start=points.length
 for(let row=0;row<14;row++){
    const o=30.6+4.114*row
    for(let s=sStart+4;s<sEnd-3;s+=s<1019?2.108:4.247){
       const station=s+(rnd()-.5)*2.116,offset=o+(rnd()-.5)*3.542
       const h=cape.at(station,offset)
       if(offset>dMax-1.8||h<.851||h<3.71&&rnd()<.35)continue
       const p=capeRoad(station,offset)
       const mass=step(.53,9.42,h)
       const size=(.522+.768*rnd())*(.622+.498*mass)
       const root=h-.334*size-.102*min(2.3,cape.grade(station,offset))
       place(p.x,p.z,size,rnd()<.529?'elm':'camphor',false,false,root,'cape')
    }
 }
 const capeEnd=points.length
 const links=linkGroves(plan,town,groundAt,place,points)
 const first=points.length
 const outer=timberline(groundAt,clusters,points)
 const forest=woodland(town,clusters,points,outer)
 forest.links=links;forest.capeTrees=capeEnd-start;forest.ridgeTrees=points.length-first
 forest.rejected=rejected
 return forest
}
