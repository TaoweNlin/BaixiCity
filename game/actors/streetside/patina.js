import * as T from 'three'

// One periodic field for the whole street. Channels store microscopic pits,
// rolled metal, timber growth rings and broad staining. Linear data, never sRGB.
let shared
export function wearMap(){
 if(shared)return shared
 const n=512,N=n*n,tau=2*Math.PI,out=new Uint8Array(N*4),base=new Float32Array(N)
 let seed=70471829
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<N;i++)base[i]=next()-.5
 function level(size){
  const a=new Float32Array(N),m=size-1
  for(let j=0;j<n;j++){
   const v=size*j/n,y=v|0,z=(y+1)&m,q=v-y,vv=q*q*(3-2*q)
   for(let i=0;i<n;i++){
    const u=size*i/n,x=u|0,k=(x+1)&m,p=u-x,uu=p*p*(3-2*p)
    const t=base[y*n+x]*(1-uu)+base[y*n+k]*uu
    const b=base[z*n+x]*(1-uu)+base[z*n+k]*uu
    a[i+j*n]=t*(1-vv)+b*vv
   }
  }
  return a
 }
 const a=level(4),b=level(8),c=level(16),d=level(32),e=level(128)
 const byte=x=>Math.min(255,Math.max(0,Math.round(255*x)))
 const grain=Float32Array.from({length:n},()=>next()-.5)
 for(let j=0;j<n;j++){
   const v=j/n
   for(let i=0;i<n;i++){
    const ix=j*n+i,u=i/n,p=base[ix],m=ix*4
    const pore=Math.max(0,3.6*e[ix]+1.4*p-1.38)
    const stain=.52*a[ix]+.41*b[ix]+.297*c[ix]+.231*d[ix]+.18*e[ix]+.094*p
    const brushed=.61*grain[j]+.195*grain[(j+1)&511]+.247*p+.21*e[ix]
    const dx=(u-.517)*3.94,dy=(v-.61)*.93
    const radial=dx*dx+dy*dy
    const knot=Math.max(0,1-radial/.017)
    const eye=.059*knot*knot*Math.sin(75*dy)
    const slop=.024*a[ix]+.019*b[ix]+.0042*c[ix]+.0026*d[ix]
    const q=tau*27*(v+slop+eye)
    const fiber=.131*Math.sin(q)+.127*Math.sin(2*q+.7)+.059*Math.sin(q*4.1+p)
    const xh=((j+Math.floor(12*slop+135*eye+2.8*b[ix]))&511)
    const wood=.478+fiber+.146*a[ix]+.168*b[ix]+.143*p+.177*grain[xh]-.31*knot
    out[m]=byte(.581+.64*p+.336*e[ix]-.747*pore)
    out[m+1]=byte(.503+brushed)
    out[m+2]=byte(wood)
    out[m+3]=byte(.5+stain)
   }
 }
 shared=new T.DataTexture(out,n,n,T.RGBAFormat)
 shared.wrapS=shared.wrapT=T.RepeatWrapping
 shared.minFilter=T.LinearMipmapLinearFilter;shared.magFilter=T.LinearFilter
 shared.generateMipmaps=true;shared.needsUpdate=true;shared.name='street.patina'
 return shared
}

// For each panel keep face coordinates in metres and its physical span.
// Even a rotated or instanced door keeps its own grain, hems and bare edges.
export function panelWriter(mesh,xf,out){
 const {type,parameters,attributes}=mesh,uv=attributes.uv
 if(!uv||!(type==='BoxGeometry'||type==='RoundedBoxGeometry'||type==='PlaneGeometry'||type==='CylinderGeometry'))return ()=>out.push(0,0,0,0)
 const elements=xf.elements,length=i=>Math.hypot(elements[i],elements[i+1],elements[i+2])
 const sx=length(0),sy=length(4),sz=length(8)
 const w=parameters.width*sx,h=parameters.height*sy,d=parameters.depth*sz
 if(type==='PlaneGeometry')return i=>out.push(uv.getX(i),uv.getY(i),w,h)
 if(type==='CylinderGeometry'){
   const side=(parameters.radialSegments+1)*(parameters.heightSegments+1)
   const circ=Math.PI*2*sx*parameters.radiusBottom
   return i=>{if(i<side)out.push(uv.getX(i),uv.getY(i),-circ,h);else out.push(0,0,0,0)}
 }
 const third=attributes.position.count/3
 return i=>out.push(uv.getX(i),uv.getY(i),i<third?d:w,(i<third||i>=2*third)?h:d)
}
