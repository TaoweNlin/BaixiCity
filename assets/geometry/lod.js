// Bands are expressed in world metres. The native path evaluates them
// per instance after transformation. Endpoints share an existing task word.
export function band(start,end,far=false,tree=false){
 const out={word:0,flags:0}
 return setBand(out,start,end,far,tree)
}
export function setBand(out,start,end,far=false,tree=false){
 const a=Math.max(1,Math.min(65534,Math.round(start*4)))
 const b=Math.min(65535,Math.max(a+1,Math.round(end*4)))
 out.word=(a|(b<<16))>>>0
 out.flags=(far?128:0)+(tree?256:0)
 return out
}
export function assignBand(root,span){
 for(const m of root.children)m.userData.afBand=span
}
export const fitUnit=x=>Math.max(0,Math.min(1,x))
export function reveal(t){t=fitUnit(t);return t*t*(3-2*t)}
// A single screen sample belongs to one variant at each depth. Cross-fades
// for parent cells and child trees can overlap without a third draw target.
export function mixRange(lo,hi,t,far){
 const boundary=lo+(hi-lo)*fitUnit(t)
 return far?[boundary,hi]:[lo,boundary]
}
export function handoff(root,weight,cap=1){
 if(!root.userData.afTransit){
   const q=root.userData.afTransit={weight:0}
   root.traverse(o=>{if(o.isMesh)o.userData.afTransit=q})
 }
 root.userData.afTransit.weight=weight
 root.userData.afTransit.cap=cap
}

// The lower word is the remaining fraction, the upper word is the
// distance to the lot. Individual objects stagger inside this envelope.
export function lotBand(span,remaining,centre){
 const amount=Math.round(fitUnit(remaining)*65535)
 const point=Math.min(65535,Math.max(1,Math.round(centre*4)))
 span.flags=4096
 span.word=amount>=65535?0:(amount|point<<16)>>>0
 return span
}
export function occupy(root,span){
 root.traverse(o=>{
   if(o.isMesh&&!o.userData.afBand)o.userData.afBand=span
 })
}
export function edgePad(range,seed){
 return Math.max(38,Math.min(164,range*.305))*(1+seed*.313)
}

// Local sets outside CellSet (animated concessions, verge batches and
// marina machinery) use the same endpoints and the same coverage test.
export function radial(root,x,z,range,blend=edgePad(range,.45)){
 const span=lotBand({},1,range)
 occupy(root,span)
 let fading=false
 return function(ax,az,minDistance=0){
   const square=(ax-x)**2+(az-z)**2
   const enabled=square<(range+blend)**2&&minDistance<range+blend
   if(enabled&&(square>range*range||minDistance>range)){
     const d=Math.sqrt(square)
     const keep=1-(Math.max(d,minDistance)-range)/blend
     lotBand(span,keep,d)
     fading=true
   }else if(fading){
     span.word=0
     fading=false
   }
   root.visible=enabled
   return enabled
 }
}
