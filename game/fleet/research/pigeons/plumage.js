import * as T from 'three'

// One 256² procedural albedo tile for all birds. Closed-wing bars follow
// the shoulder chart and all layers of feather tips rather than hovering
// above the wing as separate geometry. Gutters isolate the miniatures.
const n=256,gutter=4
const bounds={vane:[0,0,116,146],contour:[116,0,140,146],mantle:[0,146,256,110]}
export function mapUV(dst,key,u,v){
 if(!key){dst.push(0,0);return}
 const [x,y,w,h]=bounds[key]
 dst.push((x+gutter+.5+Math.min(1,Math.max(0,u))*(w-2*gutter-1))/n,
   (y+gutter+.5+Math.min(1,Math.max(0,v))*(h-2*gutter-1))/n)
}
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const sq=x=>x*x
const frac=x=>x-Math.floor(x)
function feather(u,v,noise){
 const x=Math.abs(u*2-1)
 // Paired barbs radiating from the rachis, with lighter leading edges.
 const shaft=Math.exp(-sq((u-.51)*53))
 const b=6.283*(v*30-x*3.71+.277*x*x+.062*noise)
 return .956+.097*shaft-.087*x**4+.043*Math.sin(b)+.026*Math.sin(.639*b)-.091*v**7
}
function speckle(u,v){
 const row=v*8.3,left=u*15
 const head=frac(left+.46*Math.floor(row))-.5
 const bend=frac(row)-.579*head*head
 const lip=(bend<0?bend+1:bend)
 return .974-.113*lip**4+.059*lip**13-.035*head*head
}
export function plumage(){
 const bytes=new Uint8Array(n*n*4).fill(255)
 let seed=29811
 for(const [key,[x,y,w,h]] of Object.entries(bounds)){
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const u=clamp((i-gutter)/(w-2*gutter-1))
   const v=clamp((j-gutter)/(h-2*gutter-1))
   seed=Math.imul(seed,1664525)+1013904223>>>0
   const grain=seed/4294967296-.5
   let a=.988,b=1,c=1,t
   if(key==='vane')t=feather(u,v,grain)
   else if(key==='contour')t=speckle(u,v)
   else{
    const angle=(v-.5)*Math.PI*1.14
    const tip=.013*Math.cos(v*34)+.005*Math.sin(v*71)
    const main=u-.08*Math.sin(angle)+.016*Math.cos(2.8*angle)+tip
    const bar=Math.min(Math.abs(main-.477),Math.abs(main-.628))
    const edge=smooth((bar-.036)/.019)
    const color=1-(1-edge)*smooth((v-.063)*8)*smooth((.959-v)*9)
    t=.972-.07*sq(Math.sin(31*v+u))-.107*Math.cos(9*main)**4+.044*Math.sin(v*57-4*u)
    a=.29+.71*color;b=.328+.671*color;c=.448+.552*color
   }
   const k=4*((y+j)*n+x+i)
   t+=.041*grain
   bytes[k]=Math.round(255*clamp(t*a));bytes[k+1]=Math.round(255*clamp(t*b));bytes[k+2]=Math.round(255*clamp(t*c))
  }
 }
 const map=new T.DataTexture(bytes,n,n)
 map.name='鸽羽 / 羽轴与翼斑'
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;map.needsUpdate=true
 return map
}
