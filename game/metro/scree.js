import {min,max,step,lerp,abs,sin,cos,noise} from './region.js'
import {bedHeight} from './hillside-mesh.js'
// The planting evaluator and the renderer sample one continuous field on
// the indexed terrain. X in the terrain UV is the exposed rock fraction.
// Each query uses the same triangle and barycentric weights as rasterisation.
export function registerSoils(geo,cols,fallback,detail){
 const I=geo.index.array
 const P=geo.attributes.position.array,V=geo.attributes.uv.array,N=geo.attributes.normal.array
 for(let k=0;k<P.length;k+=3){
   const x=P[k],y=P[k+1],z=P[k+2]
   if(y<3.14)continue
   const grade=1.-N[k+1]
   const hard=.022*cos(.0281*x-.0178*z)+.027*sin(.051*z+.0317*x)+.024*sin(.0871*x-.053*z)
   V[k/3*2]=step(.512,.744,grade+.43*hard)
 }
 function sample(x,z,soil=null){
   for(const c of cols){
      if(x<c.x0||x>c.x1)continue
      const u=(x-c.x0)*c.count/(c.x1-c.x0)
      const a=min(c.count-1,Math.floor(u)),t=u-a
      const l=(c.first+a*c.stride)*3,r=l+c.stride*3
      const hi=(c.stride-1)*3
      const low=lerp(P[l+2],P[r+2],t),high=lerp(P[l+hi+2],P[r+hi+2],t)
      if(z<low||z>high||high<=low)continue
      const row=min(c.stride-2,max(0,Math.floor((z-low)/(high-low)*(c.stride-1))))
      const m=l+3*row,n=r+3*row
      const range=detail?.get(m/3)
      if(range){
        const h=bedHeight(P,V,I,range,x,z,soil)
        if(h!==null)return h
      }
      const split=lerp(P[m+2],P[n+5],t)
      const y=lerp(P[m+1],P[n+4],t)
      const b=z<split?n:m
      const dz=max(.00001,P[b+5]-P[b+2])
      const slope=(P[b+4]-P[b+1])/dz
      if(soil){
         const v=b/3*2
         soil.rock=lerp(V[m/3*2],V[n/3*2+2],t)+(z-split)/dz*(V[v+2]-V[v])
         soil.dz=slope
         soil.dx=(P[n+4]-P[m+1]-(P[n+5]-P[m+2])*slope)/max(.00001,P[n]-P[m])
         soil.steep=soil.dx*soil.dx+soil.dz*soil.dz
      }
      return y+(z-split)*slope
   }
   if(soil){soil.rock=1;soil.steep=999;soil.dz=soil.dx=0}
   return fallback(x,z,true)
 }
 const probe={}
 // Checking a patch around the bark avoids planting a trunk in a seam
 // between mossy soil and an exposed wall, even at coarse triangle edges.
 sample.accepts=(x,z,r)=>{
    const base=sample(x,z,probe)
    if(base<4.5||probe.steep>2.398||probe.rock>.052)return false
    for(let j=0;j<6;j++){
       const a=j*1.04719755
       const y=sample(x+r*cos(a),z+r*sin(a),probe)
       if(probe.steep>2.71||probe.rock>.083||abs(y-base)>r*1.561)return false
    }
    return true
 }
 return sample
}
