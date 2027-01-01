import {triangleIndex} from '../core.js'
import {grid,signs,tint,ramp} from './cut.js'

// Transfer decorative piping to the sewn shoulder. The projection uses
// the actual, projected panel triangles and interpolates their skinning
// weights. It runs only while cutting a pattern, not during animation.
function shoulders(kit){
 const bins=new Map(),tile=14
 for(const b of kit.parts){
   if(!/^Top \/ (?:cut panels|white chevron|sleeve [RL])$/.test(b.name))continue
   const P=b.points,idx=triangleIndex(b)
   for(let j=0;j<idx.length;j+=3){
      const i=idx[j],k=idx[j+1],l=idx[j+2]
      const a=P[3*i],h=P[3*i+1]
      const x=P[3*k]-a,y=P[3*k+1]-h,s=P[3*l]-a,t=P[3*l+1]-h
      const det=x*t-y*s
      if(Math.abs(det)<1.e-6||Math.min(h,h+y,h+t)>281)continue
      const u0=Math.floor((a+Math.min(0,x,s))/tile),u1=Math.floor((a+Math.max(0,x,s))/tile)
      const v0=Math.floor((h+Math.min(0,y,t))/tile),v1=Math.floor((h+Math.max(0,y,t))/tile)
      const tri={a,h,x,y,s,t,i,k,l,b,det}
      for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){
         const code=v*128+u
         if(!bins.has(code))bins.set(code,[])
         bins.get(code).push(tri)
      }
   }
 }
 return (X,Y,side,offset,sleeve)=>{
    const group=bins.get(Math.floor(X/tile)+128*Math.floor(Y/tile))
    let depth=-Infinity,blend
    for(const {a,h,x,y,s,t,i,k,l,b,det} of group||[]){
       // At the armhole keep the whole narrow stitch on the same patch.
       // Otherwise opposite corners follow different joints during a swing.
       if(sleeve!==b.name.startsWith('Top / sleeve '))continue
       const u=((X-a)*t-(Y-h)*s)/det,v=(x*(Y-h)-y*(X-a))/det
       if(u<-.00001||v<-.00001||u+v>1.00001)continue
       const z=(b.points[3*i+2]*(1-u-v)+b.points[3*k+2]*u+b.points[3*l+2]*v)*side
       if(z<depth)continue
       depth=z;blend=[[b.weights[i],1-u-v],[b.weights[k],u],[b.weights[l],v]]
    }
    if(!blend)throw Error('Detached shoulder trim '+[X,Y])
    const w={}
    for(const [bone,gain] of blend){
       const dictionary=typeof bone==='string'?{[bone]:1}:bone
       for(const [name,value] of Object.entries(dictionary))w[name]=(w[name]||0)+Math.max(0,gain*value)
    }
    return [[X,Y,(depth+offset)*side],w]
 }
}

export function yokeTrim(kit){
 const {F,lod,part,size}=kit
 if(lod===2&&!F)return
 const hit=shoulders(kit),tape=part('Top / cap piping','detail')
 for(const side of signs)for(const facing of signs){
   if(F){
      // Separate pieces of tape end inside the overlapping jacket and
      // sleeve. Projecting one strip to both charts would tether the arm
      // to the torso by one row of stitches as the arm is lifted.
      for(const sleeve of [false,true]){
       const panels=sleeve?size(13,8,4):size(23,12,6)
       grid(tape,lod===0?3:1,panels,(u,v)=>{
         const t=sleeve?.55+.45*v:.90*v,k=t**6
         const y=205.3+9.66*t+19.3*k
         const x=34.6+38.75*t
         const angle=Math.atan2(9.66+115.8*t**5,38.75)
         const amount=(u-.5)*3.93
         const [p,w]=hit(side*(x-Math.sin(angle)*amount),y+amount*Math.cos(angle),facing,.62,sleeve)
         return [p,tint(0xd8555e,.9+.2*u),w,0]
       },side===facing)
      }
   }
   if(lod===2)continue
   const steps=size(29,17,8)
   grid(tape,lod?1:2,steps,(u,t)=>{
      const x=F?77.86-15.1*t-1.22*Math.sin(t*Math.PI):98.28-21.71*t-3.42*Math.sin(t*Math.PI)
      const y=F?228+29.36*t:196.1+66.12*t
      const width=(F?.87:1.12)*(1-.68*ramp(.8,1,t))
      const [p,w]=hit(side*(x+(u-.5)*width),y,facing,.68,true)
      const shade=F?(t<.26?0xb07670:0x8c4449):t<.47?0x292b44:t<.81?0x998fa2:0x1b485c
      return [p,tint(shade,.82+.41*u),w,0]
   },side!==facing)
 }
}
