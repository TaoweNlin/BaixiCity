// Rest-space hair attributes. Store one line of chart parameters per lock.
// Named Blender weights are quantised to bytes, never looked up in screen space.
import {BufferAttribute,Vector3} from 'three';
export function addGroomFields(g,info){
 const {position:p,fiber:f}=g.attributes;
 const n=p.count,uv=new Float32Array(n*2),chart=new Float32Array(n*4);
 const masks=Uint8Array.from(atob(info.masks),x=>x.charCodeAt(0));
 const comb=new Float32Array(n*4),basis=new Float32Array(n*4);
 if(masks.length!==n*3)throw Error('Hair mask/geometry mismatch');
 const v=new Vector3();
 let at=0;
 for(const [rows,sides,region,density,phase] of info.strips){
  const {origin,scale,normal,band}=info.centres[region];
  for(let i=0;i<rows;i++)for(let j=0;j<sides;j++,at++){
   const t=f.getY(at),x=1-Math.abs(1-2*j/sides);
   uv[2*at]=x;uv[2*at+1]=t;
   v.set((p.getX(at)-origin[0])*scale[0],(p.getY(at)-origin[1])*scale[1],(p.getZ(at)-origin[2])*scale[2]).normalize();
   v.toArray(basis,4*at);basis[4*at+3]=normal;
   chart[4*at]=phase;chart[4*at+1]=t;chart[4*at+2]=v.y;chart[4*at+3]=band;
   for(let c=0;c<3;c++)comb[4*at+c]=masks[at*3+c]/255;
   comb[4*at+3]=density;
  }
 }
 if(at!==n)throw Error('Hair chart/geometry mismatch');
 for(const [key,data,num] of [['uv',uv,2],['rootNormal',basis,4],['chart',chart,4],['comb',comb,4]]){
  g.setAttribute(key,new BufferAttribute(data,num));
 }
}
