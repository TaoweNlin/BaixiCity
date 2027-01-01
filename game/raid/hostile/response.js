// Contact response in the planted body's coordinates. The short chest/arm
// impulse and the later support reaction are separate critically damped
// modes. State survives follow-up hits, including a change of hit location.
const limit=(v,cap)=>Math.min(cap,Math.max(-cap,v))
const spring=(rate,cap=1)=>({rate,cap,x:0,v:0})
function kick(s,peak){
 const force=s.rate*Math.E
 const rest=peak>0?s.cap-s.x:s.cap+s.x
 s.v=limit(s.v+force*limit(peak,Math.max(0,rest)),s.cap*force)
}
function advance(s,dt){
 if(!s.v&&!s.x)return
 const m=s.v+s.rate*s.x,q=Math.exp(-dt*s.rate)
 s.x=limit((s.x+m*dt)*q,s.cap)
 s.v=(s.v-m*dt*s.rate)*q
 if(Math.abs(s.x)+Math.abs(s.v)<.00002)s.x=s.v=0
}
export function makeResponse(){
 const pitch=spring(22),roll=spring(20),torsion=spring(19),skull=spring(27),arm=spring(23)
 const leg=spring(16),heavy=spring(12),blink=spring(24,1.2),recover=spring(10)
 const modes=[pitch,roll,torsion,skull,arm,leg,heavy,blink,recover]
 return {pitch,roll,torsion,skull,arm,leg,heavy,blink,recover,legSide:1,
   step(dt){for(let i=0;i<modes.length;i++)advance(modes[i],dt)}}
}
export function impulse(r,yaw,a,part,p,n,power,feedback={}){
 const c=Math.cos(yaw),s=Math.sin(yaw),dx=p.x-a.x,dz=p.z-a.z
 const lateral=dx*c-dz*s,depth=dx*s+dz*c,side=lateral<0?-1:1
 const x=n.x*c-n.z*s,z=n.x*s+n.z*c
 const {absorbed,broken,disrupted}=feedback
 const shock=broken||disrupted
 const grade=shock?1.2:absorbed?.39:1
 const weight=grade*(.58+.46*Math.min(1,power/82))
 const trunk=part==='leg'?.37:part==='arm'?.7:1
 kick(r.pitch,z*trunk*weight)
 kick(r.roll,-x*trunk*weight)
 // This is the moment of the hit about the vertical axis, r cross n.
 kick(r.torsion,limit((depth*x-lateral*z)*3.04,.88)*weight)
 kick(r.blink,weight)
 kick(r.recover,weight*(shock?1:.4))
 if(shock)kick(r.heavy,disrupted?1.15:1)
 if(part==='leg'){r.legSide=side;kick(r.leg,weight)}
 if(part==='arm')kick(r.arm,weight*side)
 if(part==='head')kick(r.skull,weight*side)
 return side
}
