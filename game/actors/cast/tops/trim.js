import {pi,signs,clamp,mix,ramp,grid,stroke,cord,tint,torso,skin} from './cut.js'
import {collar} from './collar.js'

// Sample the draped front to sew a welt, zip or puller directly into
// it. Only the inboard return projects past the centre opening.
function front(d,s,x,y,depth=0){
 const [radius,f,,,gap]=d.body(y)
 const a0=Math.asin(clamp(gap/radius)),a=Math.asin(clamp(x/radius,.01,.999))
 let u=Math.max(0,(a-a0)/(pi-a0))
 let point=d.sample(s,u,y)
 if(x>gap){
   for(let j=0;j<3;j++){
      const scale=Math.max(25,(pi-a0)*radius*Math.cos(point.a))
      u=clamp(u+(x-s*point.p[0])/scale,0,(pi/2-a0)/(pi-a0))
      point=d.sample(s,u,y)
   }
 }
 const tip=Math.max(0,gap-x)
 point.p[0]=s*x
 point.p[2]+=depth+tip*.34
 return [point.p,point.w]
}
// A small rounded rectangle with bevels and a dark return. The points
// follow the garment around the body instead of pointing at the viewer.
function tab(b,point,face,edge,s){
 const bevel=b.lod===0?[[0,0],[.055,.58],[.13,.98],[.88,.98],[.955,.65],[1,0]]:[[0,0],[.18,1],[.82,1],[1,0]]
 grid(b,bevel.length-1,bevel.length-1,(u,v,i,j)=>{
    const [x,a]=bevel[i],[y,h]=bevel[j]
    const q=Math.min(a,h)
    const [p,w]=point(.5+(x-.5)*(.947+.053*h),.5+(y-.5)*(.979+.021*a),.5*(a+h))
    return [p,q<.01?edge:tint(face,(1.1-.25*x)*(.67+.37*q)),w,.18]
 },s<0)
}
function slider(b,track,s,span,length,gold,lean=0){
 const face=gold?0xffc852:0xaaa7b6,edge=gold?0x894621:0x363851
 const spot=(u,v,h)=>track(span*(u-.5)+v*lean,v*length,.75+h)
 tab(b,spot,face,edge,s)
 if(!b.lod){
   grid(b,2,2,(u,v)=>{
      const [p,w]=spot(.5+(u-.5)*.52,.12+v*.186,1.29)
      return [p,0x492a33,w,0]
   },s<0)
   stroke(b,5,(v,u)=>spot(.28+u*.114,.37+v*.51,1.28),gold?0xffedac:0xdad5e3,s<0)
 }
}
function zip(kit,d,s,band,teeth,pull){
 const {F,lod,size}=kit
 const y0=d.start(0)-.55,y1=d.end(0)
 const track=(y,x,z)=>front(d,s,d.body(y)[4]+x,y,z)
 const cols=lod===2?[[-2.8,.5,0x3a2f3c],[0,1.82,F?0xf5ba5a:0xc8c1d2],[2.7,1.4,F?0x7a363b:0x25283d]]
    :[[-3.66,-3.41,F?0x693542:0x1d2136],[-3.52,1.55,F?0x5b3432:0x33354e],
      [-2.64,2.22,F?0xb67e39:0x747085],[-1.52,2.85,F?0xffda7d:0xbab4c2],
      [-.36,2.36,F?0x98602b:0x747287],[.43,2.1,F?0x703639:0x242238],
      [2.79,1.3,F?0x9a4448:0x414157],[3.34,.79,F?0x702c37:0x212333]]
 grid(band,cols.length-1,size(F?41:69,F?26:29,14),(u,v,i)=>{
   const [x,z,c]=cols[i],y=mix(y0,y1,v)
   const [p,w]=track(y,x,z+(lod===2?.65:0))
   return [p,c,w,.22]
 },s<0)
 if(lod<2){
   cord(band,size(47,27,12),size(5,4,3),v=>track(mix(y0,y1,v),-1.64,1.52),1.69,F?0x845034:0x444458)
   const count=size(F?41:76,F?23:41,10)
   for(let i=0;i<count;i++){
     grid(teeth,2,1,(u,v)=>{
       const y=mix(y0+1.3,y1-2,(i+v*.54)/count)
       const [p,w]=track(y,-2.89+2.21*u,2.64+.26*Math.sin(pi*u))
       return [p,u<.12?F?0xdb9747:0xafacb8:u>.9?F?0x7d4926:0x54546a:F?0xffdf87:0xe9e5f3,w,0]
     },s<0)
   }
 }
 if(F||s===1){
   const y=F?330.61:414.12
   const rail=(dx,dy,z)=>{
      const h=y+dy
      if(h<=y1)return track(h,dx-1.5,3.23+z)
      const [p,w]=track(y1,dx-1.5,3.23+z)
      p[1]=h;p[2]+=(h-y1)*.17
      // This small pull hangs below the hem. Let it ride up onto the
      // lap with the underlying thigh, while its hinge stays on the zip.
      return [p,F?w:skin(w,'thigh'+s,.092*clamp((h-y1)/17.3))]
   }
   if(lod<2){
      const h=F?6.82:11.9
      grid(band,3,5,(u,v)=>{
        const [p,w]=track(y+h*v,-1.65+(u-.5)*3.14,1.28+u*4.4)
        return [p,F?0xa66538:0x525369,w,0]
      },s<0)
   }
   slider(pull,rail,s,F?5.2:7.82,F?7.81:13.48,F,.55)
   slider(pull,(a,b,c)=>rail(a+.54,b+(F?5.55:11.68),c+1.01),s,F?4.6:7.9,F?15.2:25.86,true,F?1.14:1.85)
 }
}
function pockets(kit,d,s,weltBand,metal){
 const {F,lod,size}=kit
 const y0=F?291.7:320.4,y1=F?324.3:390.42
 const x0=F?45.64:57.5,x1=F?52.74:69.73
 const span=F?5.96:7.63
 const track=(u,v,z)=>{
    const x=mix(x0,x1,v)+span*u-(F?1.34:1.2)*Math.sin(pi*v)
    const y=mix(y0,y1,v)-span*u*(x1-x0)/(y1-y0)
    return front(d,s,x,y,z+(lod===2?2.37:lod===1?.82:0))
 }
 const cols=lod===2?[[-.61,.98,0x36273c],[.62,1.11,F?0x874042:0x2a2c43]]:
 F?[[-.68,.93,0x592838],[-.55,1.65,0x703139],[-.4,2.1,0xd6605e],[.26,2.18,0xbf4a52],[.4,1.68,0x762d36],[.65,.8,0x5b2834]]:
 [[-.67,.8,0x1d3348],[-.48,1.46,0x29445c],[-.36,1.91,0x39394e],[.17,2.1,0x313150],[.52,1.31,0x23273f],[.67,.72,0x264251]]
 grid(weltBand,cols.length-1,size(16,9,3),(u,v,i)=>{
    const [x,z,c]=cols[i],[p,w]=track(x,v,z)
    return [p,v<.01||v>.99?F?0x662832:0x22263b:c,w,.24]
 },s<0)
 if(F){
    const badge=(x,y,h)=>track(x/7.6,.064+y/32.8,h+2.38)
    if(lod<2)tab(metal,(u,v,h)=>badge((u-.5)*5.03,v*5.11,h),0xffcd6e,0x7a4031,s)
    else grid(metal,1,1,(u,v)=>[...badge((u-.5)*5.3,v*5,1).slice(0,1),0xffc957,torso(F,295)],s<0)
 }else{
    const pin=(x,y,h)=>track(x/8.3,.045+y/70,h+3.08)
    if(lod<2)slider(metal,pin,s,6.05,15.06,false)
    slider(metal,(x,y,h)=>pin(x,y+12.7,h+1.65),s,6.5,29.6,true,.89)
 }
}
function hardware(kit,d,seam,metal){
 const {lod,size}=kit
 for(const side of signs){
   const buckle=kit.part('Top / side adjuster '+(side<0?'R':'L'),'detail')
   const around=(a,y,offset)=>{
     const point=d.sample(side,a,y,offset)
     return [point.p,point.w]
   }
   grid(buckle,size(21,13,6),4,(u,v)=>{
     const a=.22+.455*u,y=416.6+v*15.9+3*ramp(.39,.71,a)
     const [p,w]=around(a,y,1.62+1.44*Math.sin(v*pi))
     return [p,tint(0x3a3c5a,v===0||v===1?.49:1),w,.45]
   },side<0)
   if(lod<2)for(const a0 of [.23,.264,.585,.622]){
      const h=416.4+2.75*ramp(.39,.71,a0)
      tab(buckle,(u,v,t)=>around(a0+.032*u,h+16.9*v,3.24+1.34*t),0x46435c,0x242639,side)
   }
   grid(metal,size(8,5,3),4,(u,v)=>{
     const a=.319+.252*u,y=417.2+v*15.84+1.66*u
     const [p,w]=around(a,y,3.46+1.39*Math.sin(v*pi))
     return [p,v===0||v===1?0x75472e:0xffb634,w,.39]
   },side<0)
   if(lod<2){
     for(const a0 of [.058]){
        stroke(seam,size(30,15,8),(v,u)=>{
          const a=a0+.0022*u,y=271+161*v
          const p=d.sample(side,a,y,1.09)
          return [p.p,p.w]
        },0x31637a,side<0)
     }
   }
 }
 if(lod<2){
   // Radio loop folded into the facing on the wearer's left.
   grid(seam,4,size(14,9,4),(u,v)=>{
       const [p,w]=front(d,1,25.6+8.1*u,187+69.65*v,1.59+1.11*Math.sin(pi*u))
       return [p,u===0||u===1?0x24293f:0x37445e,w,.34]
   })
   for(let i=0;i<3;i++)stroke(seam,3,(v,u)=>front(d,1,27.5+3*v,197+3*i-2*v+u*.94,3.9),0x478ca0,true)
 }
}
export function trimming(kit,d){
 collar(kit,d)
 const band=kit.part('Top / front zip','detail')
 const teeth=kit.lod<2?kit.part('Top / zip teeth','metal'):null
 const pulls=kit.part('Top / tabs','metal')
 const seam=kit.part('Top / inset pockets','detail')
 for(const s of signs){
    zip(kit,d,s,band,teeth,pulls)
    pockets(kit,d,s,seam,pulls)
 }
 if(!kit.F)hardware(kit,d,seam,pulls)
}
