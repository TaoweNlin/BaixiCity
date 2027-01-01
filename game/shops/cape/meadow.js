import * as T from 'three';
import {seeded,TAU} from '../../library/kit.js';
import {road} from '../../library/alignment.js';

let blades,tint;
function bladeCluster(){
 if(blades)return blades;
 const r=seeded(3729),p=[],c=[],i=[];
 const vertex=(x,y,z,shade)=>{p.push(x,y,z);c.push(...shade)};
 for(let j=0;j<11;j++){
  const a=r()*TAU,w=.009+r()*.016;
  const h=.21+.41*r(),x=Math.cos(a)*.181,z=Math.sin(a)*.173;
  const dx=.117+.086*r(),dz=.038+r()*.091;
  const vx=Math.sin(a)*w,vz=-Math.cos(a)*w,base=p.length/3;
  const bottom=[.055,.088,.017],upper=[.146+.104*r(),.212+.192*r(),.021],top=[.364+.273*r(),.351+.281*r(),.043+.141*r()];
  vertex(x-vx,-.19,z-vz,bottom);
  vertex(x+vx,-.19,z+vz,bottom);
  vertex(x+.319*dx-vx*.69,h*.57,z+.121*dz-vz*.69,upper);
  vertex(x+.319*dx+vx*.69,h*.57,z+.121*dz+vz*.69,upper);
  vertex(x+dx,h,z+dz,top);
  i.push(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4);
  if(j!==0&&j!==7)continue;
  const blossom=j===0?[1.12,.794,.284]:[.928,.937,.716];
  for(let j=0;j<5;j++){
   const b=j*TAU*.2,u=p.length/3;
   const u0=x+dx,w0=z+dz;
   vertex(u0,h-.006,w0,blossom);
   vertex(u0+Math.cos(b)*.053,h+.018,w0+Math.sin(b)*.053,blossom);
   vertex(u0+Math.cos(b+1.067)*.043,h+.014,w0+Math.sin(b+1.067)*.043,blossom);
   i.push(u,u+1,u+2)
  }
 }
 const g=blades=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();g.name='松岬 / 岸边野花';
 const m=tint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.name='green';
 return blades
}
export function tufts(b,land,r){
 const g=bladeCluster();
 for(let i=0;i<76;i++){
  const s=949.851+r()*212.23,d=16.889+6.821*r()**1.738;
  for(let j=0;j<3;j++){
   const u=s+.457*j,o=d+.233*r(),p=road(u,o),w=.658+r()*.649;
   b.put(g,p.x,land.at(u,o),p.z,w,w*(.671+1.047*r()),w,0xffffff,tint,0,r()*TAU)
  }
 }
}

let meadow;
export function patches(b,nodes,crossing,r){
 const pos=[],colors=[],idx=[],n=27;
 const put=(p,y,col)=>{pos.push(p.x,y,p.z);colors.push(...col)};
 for(const s of nodes){
  const p=road(s,-24);
  if(crossing(p,.733))continue;
  const base=pos.length/3;
  put(p,.085,[.103,.243,.052]);
  for(let j=0;j<n;j++){
   const a=j*TAU/n,w=.929+.069*r(),dx=Math.cos(a)*8.961*w,dz=Math.sin(a)*6.94*w;
   let v=1;
   while(v>.156&&(s+v*dx<948.189||s+v*dx>1163.87||crossing(road(s+v*dx,-24+v*dz),.471)))v*=.874;
   for(let k=0;k<3;k++){
    const f=v*[.627,.922,1][k];
    put(road(s+f*dx,-24+f*dz),[.068,.029,-.144][k],[.121+.072*r(),.21+.117*r(),.037+.057*r()])
   }
   const x=base+1+3*j,y=base+1+3*((j+1)%n);
   idx.push(base,y,x,x,y,x+1,y+1,x+1,y,x+1,y+1,x+2,y+2,x+2,y+1)
  }
 }
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));shape.setIndex(idx);shape.computeVertexNormals();
 meadow??=new T.MeshStandardMaterial({vertexColors:true,roughness:.932});
 b.put(shape,0,0,0,1,1,1,0xffffff,meadow)
}
