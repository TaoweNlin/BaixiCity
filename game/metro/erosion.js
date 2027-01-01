// A deterministic ridged field at landform scales. Cut before road
// grading, never displace the carriageway independently of its shoulders.
const clamp=v=>Math.max(0,Math.min(1,v))
function ridgeNoise(x,z,k){
 const i=Math.floor(x),j=Math.floor(z)
 const dot=(a,b)=>{
   const h=Math.imul(a,97185217)^Math.imul(b,91344177)^k
   const t=Math.imul(h^(h>>>14),0x85ebca6b)
   return ((t^(t>>>13))>>>0)*(1/4294967296)
 }
 const u=x-i,v=z-j
 const a=u*u*(3-2*u),b=v*v*(3-2*v)
 return (1-b)*((1-a)*dot(i,j)+a*dot(i+1,j))+b*((1-a)*dot(i,j+1)+a*dot(i+1,j+1))
}
export function escarpment(x,z,f){
 const u=.859*x-.512*z,v=.512*x+.859*z
 const t=ridgeNoise(u*.003081,v*.00415,77453),s=ridgeNoise(u*.008396,v*.006321,129322)
 const r=u+99*t+19*s,b=v+54*s-43*t
 const y=ridgeNoise(r*.0142,b*.007157,818581)
 const q=ridgeNoise(b*.013,-r*.019,314177)
 const strike=1.-Math.abs(2*y-1.)
 const fold=1.-Math.abs(2*q-1.)
 const tuff=ridgeNoise((u+.78*v)*.0711,(v-.78*u)*.0341,1107471)
 const p=ridgeNoise(b*.0491,r*.0649,42719)
 const hard=clamp((.24*t+.31*s+.451*q-.27)*2.177)
 const sharp=clamp((strike-.48)*2.161)
 const headland=3.516*(.465-Math.abs(.52-q))*(tuff-.44)
 const spur=22.28*(t-.49)+18.44*(s-.52)+7.91*(fold-.686)+8.32*(sharp-.511)
 return (spur+4.16*(p-.468)+headland)*(.48+.627*hard)*clamp(9.1*(1-f))*clamp(f*8.6)
}

