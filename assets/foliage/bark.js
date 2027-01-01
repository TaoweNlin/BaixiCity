import * as T from 'three'
import {seeded,drawOnce} from '../street/kit.js'
const bank=[]
const clamp=x=>Math.max(0,Math.min(255,x))
function noiseGrid(random,n,m){
 const data=Float32Array.from({length:n*m},()=>random()-.5)
 return (u,v)=>{
  u=(u+4)*n;v=(v+4)*m
  const x=u|0,y=v|0,s=u-x,t=v-y,h=s*s*(3-2*s),k=t*t*(3-2*t)
  const i=x%n,j=y%m,a=(i+1)%n,b=(j+1)%m
  return (data[j*n+i]*(1-h)+data[j*n+a]*h)*(1-k)+(data[b*n+i]*(1-h)+data[b*n+a]*h)*k
 }
}
// Long furrows and interrupted bark scales are two different frequencies.
// Short pale lenticels cross the grain on cherries. Do not reuse raw RGB
// as the height field: pale lichen is mostly a change of colour.
function bake(ctx,width,height,pink){
 const random=seeded(357731+Number(pink))
 const primary=noiseGrid(random,11,8),mid=noiseGrid(random,24,13)
 const flecks=noiseGrid(random,81,57),stain=noiseGrid(random,27,24)
 const canal=noiseGrid(random,72,20),splinters=noiseGrid(random,173,87)
 const crag=noiseGrid(random,41,19),ash=noiseGrid(random,11,18)
 const h=new Float32Array(width*height),rma=new Uint8Array(width*height*4)
 const image=ctx.createImageData(width,height),data=image.data
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const k=y*width+x,u=x/width,v=y/height
  const land=primary(u,v),tone=mid(u,v),blur=stain(u,v),tiny=flecks(u,v)
  const s=u+.019*land+.0124*tone+.00185*tiny
  const fiss=canal(s,v),rib=crag(s,v)
  const fissure=Math.max(0,.693-4.66*Math.abs(fiss-.037))*Math.max(.21,.741+rib)
  const breakage=Math.max(0,.83-7.38*Math.abs(rib-.084))*(.81-.611*tiny)
  const fiber=splinters(s+.003*fiss,v)
  const glint=Math.max(0,.41-4.391*Math.abs(fiss+.147))
  const surface=land*.242+tone*.177+tiny*.147+fiber*.23+rib*.174+glint*.219
  const depth=fissure*(pink?.291:.409)+breakage*.339
  const mold=Math.max(0,ash(u,v)+blur*.284+tiny*.357-.142)
  const flake=(random()-.5)*.153
  h[k]=.598+surface-depth+.056*(random()-.5)
  const brightness=surface*.883+flake+blur*.109-depth*.969
  const p=k*4
  const hue=pink?6:-2
  data[p]=clamp(173+hue+brightness*151+mold*26)
  data[p+1]=clamp(158-hue*.47+brightness*149+mold*49)
  data[p+2]=clamp(143+hue*.61+brightness*135+mold*43)
  data[p+3]=255
  rma[p]=clamp(248-depth*115);rma[p+1]=clamp(228+tiny*32+depth*53+fiber*24)
  rma[p+2]=0;rma[p+3]=255
 }
 ctx.putImageData(image,0,0)
 ctx.lineCap='round'
 const line=(x,y,w,d,skew,kink,alpha)=>{
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.47+kink,y+skew*.35,x+w,y+skew)
  ctx.strokeStyle=alpha;ctx.lineWidth=d;ctx.stroke()
 }
 for(let j=0;j<(pink?1505:711);j++){
  const x=random()*width,y=random()*height
  const w=(1.784+random()**2.69*(pink?22:12))*(j%8?.91:1.64)
  const d=random()*.85+w*.085+.28,slope=(random()-.5)*w*.237
  for(const dx of [0,-width]){
    if(x+dx+w<0)continue
    line(x+dx,y,w,d*1.31,slope,-1,'#593e3876')
    line(x+dx+.76,y+d*.39,w*.87,d*.604,slope,.73,'#ffe1b79e')
    if(j%4===0)line(x+dx+w*.15,y-d*.491,w*.27,d*.46,slope*.2,0,'#fff0d58e')
  }
 }
 const final=ctx.getImageData(0,0,width,height).data
 const normal=new Uint8Array(width*height*4)
 for(let i=0;i<h.length;i++)h[i]+=(final[i*4]-data[i*4])*.00114
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const at=y*width+x,p=4*at
   const w=(i,j)=>h[((j+height)%height)*width+(i+width)%width]
   const dx=(w(x-1,y)-w(x+1,y))*.791+(w(x-3,y)-w(x+3,y))*.352
   const dy=(w(x,y+1)-w(x,y-1))*.882+(w(x,y+3)-w(x,y-3))*.307
   const n=127.49/Math.hypot(1,dx,dy)
   normal[p]=127.5+dx*n;normal[p+1]=127.5+dy*n;normal[p+2]=127.5+n;normal[p+3]=255
 }
 return {normal,rma}
}
function details(bytes,w,h,name){
 const t=new T.DataTexture(bytes,w,h,T.RGBAFormat)
 t.name=name;t.flipY=true;t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping
 t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=6;t.needsUpdate=true
 return t
}
export function sapwood(pink=false){
 const key=+!!pink
 if(bank[key])return bank[key]
 const w=512,h=1024
 let layers
 const m=drawOnce('arbor/bark-'+key,w,h,g=>{layers=bake(g,w,h,pink)},{unlit:false,readback:true})
 m.name='arbor/sapwood';m.roughness=.962;m.metalness=.0;m.vertexColors=true
 m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.needsUpdate=true
 if(layers){
   m.normalMap=details(layers.normal,w,h,'arbor/ridges-'+key)
   m.normalScale.set(.912,.863)
   m.roughnessMap=details(layers.rma,w,h,'arbor/flake-'+key)
 }
 return bank[key]=m
}

let patch
export function loam(){
 if(patch)return patch
 const side=384
 const random=seeded(432890)
 const humus=noiseGrid(random,26,29)
 const gravel=noiseGrid(random,91,117)
 const chip=noiseGrid(random,114,151)
 const stains=noiseGrid(random,7,6)
 let norm
 patch=drawOnce('arbor/soil',side,side,(g,w,h)=>{
   const bmp=g.createImageData(w,h),c=bmp.data,H=new Float32Array(w*h)
   norm=new Uint8Array(w*h*4)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const u=x/w,v=y/h,i=w*y+x
     const fine=(random()-.5)*.44
     const a=humus(u,v),wet=stains(u,v),b=gravel(u,v),s=chip(u,v)
     const moss=Math.max(0,wet*.835+a*.331-.123)*1.378
     const fleck=Math.max(0,s-.216)*2.
     const fissure=Math.max(0,.227-3.34*Math.abs(b+.037))*(.65-a)
     const surface=a*.38+b*.6+fine+fleck*.55-fissure
     H[i]=surface
     const base=173+surface*132-wet*24
     c[i*4]=clamp(base+11.-moss*124)
     c[i*4+1]=clamp(base+moss*77.)
     c[i*4+2]=clamp(base-14.-moss*37.+fleck*32.)
     c[i*4+3]=255
   }
   g.putImageData(bmp,0,0)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*(w*y+x)
      const f=(s,t)=>H[((h+t)%h)*w+(w+s)%w]
      const a=(f(x-1,y)-f(x+1,y))*.782+(f(x-2,y)-f(x+2,y))*.314
      const b=(f(x,y+1)-f(x,y-1))*.772+(f(x,y+2)-f(x,y-2))*.319
      const k=127.49/Math.hypot(a,b,1)
      norm[p]=127.5+a*k;norm[p+1]=127.5+b*k;norm[p+2]=127.5+k;norm[p+3]=255
   }
 },{unlit:false})
 patch.name='arbor/soil'
 patch.vertexColors=true;patch.roughness=.94
 if(norm)patch.normalMap=details(norm,side,side,'arbor/grit')
 return patch
}
