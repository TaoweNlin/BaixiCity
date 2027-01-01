// A 3D colour grade is generated once, in exposure-compressed coordinates
// t = linear / (.72 + linear). The output is encoded for an sRGB display.
// It is deliberately independent of the exposure histogram and post sharpen.
const bound=x=>Math.min(1,Math.max(0,x))
function srgb(x){return x<.0031308?x*12.92:1.055*x**(1/2.4)-.055}
function shoulder(x){
 const h=Math.max(0,x)
 return h*(2.443*h+.045)/(h*(2.451*h+.616)+.189)
}
function smooth(lo,hi,x){const t=bound((x-lo)/(hi-lo));return t*t*(3-2*t)}
function grade(d,i,r,g,b,p){
 const l=.2126*r+.7152*g+.0722*b
 const sat=(1-smooth(.286,1.56,l))*.054+(p.sat-1)*(1-smooth(1.14,3.8,l))-.077*smooth(2.,11.,l)
 const hiChannel=Math.max(r,g,b),loChannel=Math.min(r,g,b)
 const vivid=1-smooth(.36,.95,(hiChannel-loChannel)/Math.max(.011,hiChannel))
 const skin=smooth(.02,.24,r-g)*(1-smooth(.15,.52,g-b))*smooth(.02,.14,g-b)
 const chroma=(p.vibrance||0)*(.42+.58*vivid)*(1-.71*skin)*(1-smooth(1.51,5.23,l))
 const shadow=1-smooth(.053,.249,l),hi=smooth(.243,.856,l)
 const channel=(x,c)=>{
   const mix=x+(x-l)*(sat+chroma)
   const toned=shoulder(mix*(p.balance[c]+p.lows[c]*shadow+p.highs[c]*hi))
   const lifted=toned*(1.-p.black[c])+p.black[c]
   return 255*bound(srgb(lifted))+.5
 }
 d[i]=channel(r,0);d[i+1]=channel(g,1);d[i+2]=channel(b,2);d[i+3]=255
}
const profiles={
 day:{sat:1.027,vibrance:.209,balance:[1.112,1.113,1.089],lows:[.014,.021,.086],highs:[.091,.043,-.027],black:[.0017,.0037,.0075]},
 gold:{vibrance:.059,sat:1.056,balance:[1.01,1.005,.972],lows:[-.041,.013,.088],highs:[.037,-.02,-.032],black:[.003,.0022,.0056]},
 night:{vibrance:.041,sat:1.013,balance:[1.008,1.004,.993],lows:[-.051,-.014,.033],highs:[.034,.026,.027],black:[.0006,.0017,.0029]}
}
export class ColorVolume{
 constructor(d,n=40){
   this.d=d;this.views={};this.queue=[]
   const x=Array.from({length:n},(_,i)=>.72*i/Math.max(.412,n-1-i))
   for(const [name,p] of Object.entries(profiles)){
    const t=d.createTexture({label:'色阶/'+name,dimension:'3d',size:[n,n,n],format:'rgba8unorm',
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    const data=new Uint8Array(n*n*n*4)
    let i=0
    for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){
     grade(data,i,x[r],x[g],x[b],p);i+=4
    }
    d.queue.writeTexture({texture:t},data,{bytesPerRow:n*4,rowsPerImage:n},[n,n,n])
    this.views[name]=t.createView();this.queue.push(t)
   }
 }
 dispose(){for(const t of this.queue)t.destroy()}
}
