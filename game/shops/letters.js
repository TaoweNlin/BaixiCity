// Turn locally available CJK type into true extruded outlines, including counters.
// The outline is generated once per label. A few hundred vertices replace the
// high-resolution alpha image in the 3D scene.
import * as T from 'three';
const glyphs=new Map();
function simplify(path,tol){
 const keep=new Uint8Array(path.length);keep[0]=keep[path.length-1]=1;
 const queue=[0,path.length-1];
 while(queue.length){
   const end=queue.pop(),start=queue.pop(),a=path[start],b=path[end],dx=b.x-a.x,dy=b.y-a.y;
   const sq=dx*dx+dy*dy;let cut=-1,max=tol*tol;
   for(let i=start+1;i<end;i++){
     const q=path[i],u=q.x-a.x,v=q.y-a.y;
     const f=sq?Math.min(1,Math.max(0,(dx*u+dy*v)/sq)):0;
     const distance=(u-dx*f)**2+(v-dy*f)**2;
     if(distance>max){max=distance;cut=i}
   }
   if(cut!==-1){keep[cut]=1;queue.push(start,cut,cut,end)}
 }
 return path.filter((_,i)=>keep[i]).slice(0,-1)
}
function inside(path,p){
 let hit=false;
 for(let i=0,j=path.length-1;i<path.length;j=i++){
  const a=path[i],b=path[j];
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit
 }
 return hit
}
function glyph(char,bevel){
 const key=char+(bevel?'*':'');if(glyphs.has(key))return glyphs.get(key);
 const el=document.createElement('canvas');const n=140;el.width=el.height=n;
 const c=el.getContext('2d',{willReadFrequently:true});
 c.font='900 116px "Microsoft YaHei","Noto Sans SC",sans-serif';c.textBaseline='middle';c.textAlign='center';
 c.fillText(char,n/2,n/2-2);
 const px=c.getImageData(0,0,n,n).data,occupied=i=>px[i*4+3]>104;
 const links=new Map(),holes=[],outer=[];
 function edge(a,b){let l=links.get(a);if(!l)links.set(a,l=[]);l.push(b)}
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const i=x+n*y;if(!occupied(i))continue;
   if(!occupied(i-n))edge(i,i+1);
   if(!occupied(i+1))edge(i+1,i+n+1);
   if(!occupied(i+n))edge(i+n+1,i+n);
   if(!occupied(i-1))edge(i+n,i)
 }
 while(links.size){
   let first=links.keys().next().value,idx=first;
   const chain=[];
   for(let limit=0;limit<10000;limit++){
    const a=links.get(idx);if(!a)break;
    chain.push(new T.Vector2(idx%n,n-Math.floor(idx/n)));
    const next=a.pop();if(!a.length)links.delete(idx);
    if(next===first){chain.push(chain[0]);break}
    idx=next
   }
   if(chain.length<5)continue;
   const shape=simplify(chain,1.13);
   if(shape.length<3)continue;
   const area=T.ShapeUtils.area(shape);if(Math.abs(area)<8)continue;
   if(area<0)outer.push({p:shape,s:new T.Shape(shape),area:-area});
   else holes.push(shape)
 }
 outer.sort((a,b)=>a.area-b.area);
 for(const pts of holes){const part=outer.find(a=>inside(a.p,pts[0]));if(part)part.s.holes.push(new T.Path(pts))}
 if(!outer.length){glyphs.set(key,null);return null}
 const g=new T.ExtrudeGeometry(outer.map(q=>q.s),{depth:13,bevelEnabled:bevel,bevelSegments:1,bevelSize:.89,bevelThickness:1.75,curveSegments:1});
 g.translate(-n/2,-n/2,-6.5);g.scale(1/116,1/116,1/(bevel?16.5:13));
 g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
 g.userData.shopLetter=true;
 glyphs.set(key,g);return g
}
export function text3(m,word,x,y,z,size,depth,color,power=0,{vertical=false,angle=0,space=1.09,bevel=false,material='paint'}={}){
 const chars=[...word];
 chars.forEach((char,i)=>{
  const g=glyph(char,bevel);if(!g)return;
  const d=(i-(chars.length-1)*.5)*size*space;
  m.solid(g,x+(vertical?0:d*Math.cos(angle)),y-(vertical?d:0),z-(vertical?0:d*Math.sin(angle)),size,size,depth,color,material,power,angle)
 })
}

