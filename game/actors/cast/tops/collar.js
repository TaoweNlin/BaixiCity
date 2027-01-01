import {pi,tau,signs,profile,ramp,bell,clamp,lerp3,mix,tint,grid,stroke,cord} from './cut.js'

// A rolled throat on the bomber, an open standing collar with a gold
// lining on the shell. Both lower edges reuse the jacket neckline.
const stormLip=profile([
 [0,49.2,159.3,42.3],[.07,49.0,157.4,37.8],[.17,47.9,154.8,29.7],
 [.35,46.2,153.13,11],[.53,42.7,150.1,-7.2],[.72,31.7,146.2,-19.1],
 [.88,16.4,143.2,-24.3],[1,0,143.1,-25.1]
])
function contour(d,side,u,t,offset=0){
 const {F}=d
 const base=d.sample(side,u,d.start(u)).p
 const a=.93+(pi-.93)*u
 const top=F?[side*26.8*Math.sin(a),189.5+14.8*bell(u/.13),3+29.7*Math.cos(a)]:stormLip(u)
 if(!F)top[0]*=side
 const p=lerp3(top,base,t),r=F?.69*Math.sin(pi*t):1.48*Math.sin(pi*t)
 const crease=F?0:-1.8*bell((t-.73)/.147)*ramp(.22,.62,u)+1.14*bell((t-.86)/.12)
 const delta=offset+r+crease
 const radial=F?a:.68+(pi-.68)*u
 p[0]+=side*delta*Math.sin(radial)
 p[2]+=delta*Math.cos(radial)
 if(!F)p[1]+=.78*Math.sin(u*19+1.57*t)*Math.sin(pi*t)
 return [p,'chest']
}
export function collar(kit,d){
 const {part,size,F,lod}=kit
 const shell=part('Top / collar','cloth')
 const facing=part('Top / collar lining','detail')
 const seam=lod<2?part('Top / collar piping','detail'):null
 for(const side of signs){
   const n=size(F?68:33,F?32:18,F?12:9)
   grid(shell,n,size(F?7:13,F?4:7,3),(u,t,i)=>{
      const ridge=F&&i%2&&lod<2
      const [p,w]=contour(d,side,u,t,ridge?.31:0)
      const k=(ridge?1.18:F?.87:1.02)-.23*bell((t-.72)/.17)*ramp(.2,.55,u)
         +.102*bell((t-.25)/.22)-.18*bell(t/.082)
      return [p,tint(F?0x733346:0x41405f,k),w,.84]
   },side<0)
   grid(facing,n,size(5,3,2),(u,v)=>{
      const [p,w]=contour(d,side,u,v,-(F?1.6:2.25))
      const light=.63+.43*ramp(.91,.01,v)+.075*Math.sin(13*u)+.11*bell((u-.39)/.14)
      return [p,tint(F?0x592838:0xffb331,light),w,0]
   },side>0)
   // Both the lip and its cut end turn in. No flat blade or exposed
   // single-sided sheet when the camera looks down the neckline.
   grid(facing,n,size(3,2,1),(u,t)=>{
      const [p,w]=contour(d,side,u,0,-(F?1.6:2.25)*(1-t))
      p[1]-=.51*Math.sin(pi*t)
      return [p,tint(F?0x572a3b:0x252940,.92+.29*t),w,.6]
   },side<0)
   grid(facing,2,size(8,5,3),(u,t)=>{
      const [p,w]=contour(d,side,0,t,-(F?1.6:2.25)*(1-u))
      return [p,F?0x622e40:0x2b2b45,w,.32]
   },side<0)
   const lapel=(t,u,offset=0)=>{
      const [p,w]=contour(d,side,0,t,.44)
      p[0]+=side*(.41+.7*Math.sin(pi*u)+offset)
      p[1]+=u*(4.8*(1-t)+.12)
      p[2]+=u*(18.9*(1-t)+1.1)+offset*.51
      return [p,w]
   }
   if(!F){
      grid(facing,size(5,4,2),size(12,7,4),(u,t)=>{
          const [p,w]=lapel(t,u)
          return [p,tint(0xffbc47,(1-.29*t)*(.72+.42*u)),w,.74]
      },side>0)
   }
   if(lod<2){
      cord(seam,n,size(5,3,3),u=>contour(d,side,u,.996,.4),F?.67:.87,F?0x8b4051:0x262942)
      if(!F){
         cord(seam,n,size(5,3,3),u=>contour(d,side,u,.016,.2),.76,0x22233a)
         cord(seam,size(14,8,3),size(5,3,3),t=>lapel(t,1,.64),1.13,0xa4a0b7)
         if(!lod){
            for(let i=0;i<13;i++){
              grid(seam,1,1,(u,v)=>{
                 const [p,w]=lapel((i+.56*v)/13,1,.97)
                 p[0]+=side*(u-.5)*2.6;p[2]+=.98
                 return [p,0xeae0df,w,0]
              },side<0)
            }
         }
      }
   }
 }
}
