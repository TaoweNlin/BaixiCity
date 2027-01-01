// Two hillside courts sit on retaining walls. The entrance apron and
// playing surface use the exact same plane in collision and artwork.
export const podiums=[
 {id:'P023',x:-78.5,z:-675.5,w:31,d:17,yaw:0,y:13.225,gate:-Math.PI/2,shift:-3.25,ramp:3.74},
 {id:'S135',x:-558,z:-541.5,w:28,d:15,yaw:Math.PI/60,y:3.087,gate:Math.PI,shift:-6.85,ramp:2.617}
]
for(const a of podiums){
 a.c=Math.cos(a.yaw);a.s=Math.sin(a.yaw)
 a.end=a.gate===Math.PI?a.d*.5:a.w*.5
}
export function atCourt(x,z,floor){
 if(z>-528||x> -56||x< -578)return floor
 for(const p of podiums){
   const dx=x-p.x,dz=z-p.z
   if(Math.abs(dx)>21||Math.abs(dz)>20)continue
   const u=dx*p.c-dz*p.s,v=dz*p.c+dx*p.s
   if(Math.abs(u)<=p.w*.5+.02&&Math.abs(v)<=p.d*.5+.02)return p.y
   const across=(p.gate===Math.PI?-u:v)-p.shift,along=(p.gate===Math.PI?-v:-u)-p.end
   if(Math.abs(across)<1.573&&along>=0&&along<=p.ramp){
     const t=along/p.ramp
     return p.y+(floor-p.y)*t
   }
 }
 return floor
}
