// Curved sections of girders, mouldings, roof fascia and guideways.
// The local X axis follows the line. Profiles are (outward, above grade).
import {Skin} from './shell.js'
import {DoubleSide,MeshStandardMaterial} from 'three'
let glazing
export function balustrade(){
 if(!glazing){
   glazing=new MeshStandardMaterial({color:0x9deafa,roughness:.124,metalness:.124,
      emissive:0x035272,emissiveIntensity:.41,opacity:.365,depthWrite:false,side:DoubleSide,transparent:true})
   glazing.name='浮蓝 · 夹层护板'
 }
 return glazing
}
export function trace(points){
 const rows=[]
 let s=0
 for(let i=0;i<points.length;i++){
   const [x,y,z]=points[i]
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
   const l=Math.hypot(b[0]-a[0],b[2]-a[2])||1
   if(i)s+=Math.hypot(x-a[0],z-a[2])
   rows.push({x,y,z,u:(b[0]-a[0])/l,v:(b[2]-a[2])/l,s})
 }
 return rows
}
export function tubeSection(skin,rows,section,{closed=true,start=0,end=rows.length-1}={}){
 const profile=typeof section==='function'?section:()=>section
 const sides=profile(rows[start],start).length
 for(let i=0;i<(closed?sides:sides-1);i++){
   const next=(i+1)%sides
   for(let k=start;k<=end;k++){
      const p=rows[k],seg=profile(p,k)
      const [d,h]=seg[i],[D,H]=seg[next]
      const rise=H-h,fall=d-D,det=1/(Math.sqrt(rise*rise+fall*fall)||1)
      const ix=skin.point(p.x-p.v*d,p.y+h,p.z+p.u*d,p.s*.43,.57*i,-p.v*rise*det,fall*det,p.u*rise*det)
      skin.point(p.x-p.v*D,p.y+H,p.z+p.u*D,p.s*.43,.57*(i+1),-p.v*rise*det,fall*det,p.u*rise*det)
      if(k>start)skin.ix.push(ix-2,ix,ix+1,ix-2,ix+1,ix-1)
   }
 }
 return skin
}
export function railProfile(side,bottom,width,h,bevel=0){
 const a=side+width/2,b=side-width/2,c=bottom+h
 const r=Math.min(bevel,width*.43,h*.43)
 return r?[[a,c-r],[a-r,c],[b+r,c],[b,c-r],[b,bottom+r],[b+r,bottom],[a-r,bottom],[a,bottom+r]]:
   [[a,c],[b,c],[b,bottom],[a,bottom]]
}
export function join(b){
 const groups=new Map()
 function take(color,mat){
   const key=(typeof mat==='string'?mat:mat.id)+'/'+color
   if(!groups.has(key))groups.set(key,{skin:new Skin(),color,mat})
   return groups.get(key).skin
 }
 function strip(rows,section,tint,mat='metal',options){
   tubeSection(take(tint,mat),rows,section,options)
 }
 function rail(rows,side,bottom,w,h,color,mat='metal',bevel=0,options){
   strip(rows,railProfile(side,bottom,w,h,bevel),color,mat,options)
 }
 function finish(){
  for(const {skin,color,mat}of groups.values()){
    if(!skin.ix.length)continue
    const geo=skin.geometry()
    geo.computeVertexNormals()
    b.put(geo,0,0,0,1,1,1,color,mat)
  }
  groups.clear()
 }
 return {strip,rail,take,finish}
}
export function beam(b,x,y,z,X,Y,Z,w,h,color,mat='metal',overshoot=.012){
 const len=Math.hypot(X-x,Z-z)
 if(len<.0001)return
 const yaw=Math.atan2(z-Z,X-x),pitch=Math.atan2(Y-y,len)
 b.box((x+X)*.5,(y+Y)*.5,(z+Z)*.5,Math.hypot(len,Y-y)+overshoot,h,w,color,mat,yaw,pitch)
}
export function barrier(t,a,b,w,h,id='fence',off=0,mask=5){
 const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5,y=Math.min(a.y,b.y),dx=b.x-a.x,dz=b.z-a.z
 const d=Math.hypot(dx,dz)
 if(d<.002)return
 t.contacts.push({x:x-off*dz/d,y,z:z+off*dx/d,w:d+.034,d:w,h:h+Math.abs(a.y-b.y),id,yaw:Math.atan2(-dz,dx),mask})
}
