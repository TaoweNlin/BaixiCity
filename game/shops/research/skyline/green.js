import * as T from 'three';
import {TAU,seeded} from '../../../library/kit.js';
import {leafSurface} from '../../../pipeline/sprigs.js';

// The same colour, opacity and transmittance contract as the street trees,
// on compact bent sprays instead of growing a full tree in every planter.
const cache=new Map();
function canopy(level){
 if(cache.has(level))return cache.get(level);
 const p=[],n=[],uv=[],rgb=[],faces=[];
 const r=seeded(1769);
 const count=level===0?23:level===1?12:6;
 const tilt=new T.Vector3(),point=new T.Vector3(),dir=new T.Vector3();
 const side=new T.Vector3(),up=new T.Vector3(0,1,0);
 for(let j=0;j<count;j++){
   const bearing=j*2.399963;
   const q=(j+.48)/count,cs=Math.cos(bearing),sn=Math.sin(bearing);
   const radial=.147+.296*Math.sin(q*Math.PI);
   const height=.576+.42*q;
   dir.set(cs*(1.11-q*.87),height,sn*(1.11-q*.87)).normalize();
   side.crossVectors(dir,up).normalize().applyAxisAngle(dir,(r()-.53)*1.62);
   tilt.crossVectors(side,dir).normalize();
   const shade=.719+.397*r();
   const slot=j%4,t=(slot+.014)*.25;
   const rows=level===0?2:1;
   const base=p.length/3;
   const length=.57+.217*r(),width=.403+.216*r();
   for(let line=0;line<=rows;line++){
     const v=line/rows;
     for(const k of [-1,1]){
       point.set(cs*radial*.291,-.372+.193*q,sn*radial*.291)
         .addScaledVector(dir,v*length).addScaledVector(side,k*width*(.378+.121*v));
       point.y-=.076*v*v;
       point.x*=.789;point.z*=.789;
       p.push(point.x,point.y,point.z);
       const normal=new T.Vector3(cs*.582,.572+.241*v,sn*.582)
         .addScaledVector(tilt,.391).addScaledVector(side,k*.111).normalize();
       n.push(normal.x,normal.y,normal.z);
       uv.push(t+(k===1?.243:0),.2535+.243*v);
       const qLight=shade*(.633+.367*v);
       rgb.push(.886*qLight,qLight,.947*qLight);
     }
     if(line){
       const k=base+2*line;
       faces.push(k-2,k-1,k,k,k-1,k+1);
     }
   }
 }
 const g=new T.BufferGeometry();g.name='天际 / 花台叶簇';
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(faces);
 cache.set(level,g);
 return g;
}
const fallback=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
export function bush(b,l,x,y,z,w,h,d,c,yaw=0){
 const material=typeof document==='undefined'?fallback:leafSurface();
 const dye=new T.Color(c).multiplyScalar(1.961);
 b.put(canopy(l),x,y,z,w,h,d,dye,material,0,yaw);
}
