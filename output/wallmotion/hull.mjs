import {Vector3 as V} from 'three'
const {floor,ceil,min,max,abs,PI}=Math
export function shell(prop){
 const step=350,dim=240,lo=new Float32Array(520*dim).fill(1),hi=new Float32Array(520*dim).fill(-1)
 const v=(obj,i,offset)=>new V().fromBufferAttribute(obj.geometry.attributes.position,i).add(offset).multiplyScalar(step).add(new V(0,120,150))
 for(const obj of [prop.body,prop.mag]){
  const index=obj.geometry.index.array
  const off=obj.position
  for(let i=0;i<index.length;i+=3){
   const a=v(obj,index[i],off),b=v(obj,index[i+1],off),c=v(obj,index[i+2],off)
   const bot=ceil(min(a.y,b.y,c.y)),top=floor(max(a.y,b.y,c.y))
   const base=ceil(min(a.z,b.z,c.z)),end=floor(max(a.z,b.z,c.z))
   b.sub(a);c.sub(a)
   const det=b.y*c.z-b.z*c.y
   if(abs(det)<1e-8)continue
   for(let j=base;j<=end;j++)for(let k=bot;k<=top;k++){
    const y=k-a.y,z=j-a.z,s=(y*c.z-z*c.y)/det,t=(z*b.y-y*b.z)/det
    if(s<0||t<0||s+t>1)continue
    const x=(a.x+b.x*s+c.x*t)/step
    const p=j*dim+k
    lo[p]=min(lo[p],x);hi[p]=max(hi[p],x)
   }
  }
 }
 return p=>{
  const idx=Math.round(p.z*step+150)*dim+Math.round(p.y*step+120)
  if(idx<0||idx>=lo.length||p.x<lo[idx]||p.x>hi[idx])return 0
  let d=min(p.x-lo[idx],hi[idx]-p.x)
  for(let n=1;n<d*step;n++){
   for(const seq of [n,-n,n*dim,-n*dim])if(p.x<lo[idx+seq]||p.x>hi[idx+seq])d=n/step
  }
  return d
 }
}
