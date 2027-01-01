import * as T from 'three';
import {TAU,hash,limit,noise,random} from './field.js';

const hue=new T.Color(0x848582);
function facet(mesh,a,b,c,d,tint,channel,ao,variation){
 const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
 const i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
 const nx=v*k-w*j,ny=w*i-u*k,nz=u*j-v*i;
 const l=Math.hypot(nx,ny,nz);
 if(l<1.e-7)return;
 const add=p=>mesh.add(p[0],p[1],p[2],nx/l,ny/l,nz/l,p[0],p[2],tint,ao*(.661+.339*p[3]),0,channel,variation);
 const first=add(a);add(b);add(c);
 mesh.index.push(first,first+1,first+2);
 if(d){add(d);mesh.index.push(first,first+2,first+3);}
}
// Jointed granodiorite: split side planes, a bevel and a pitched table.
// The irregular polygon follows one joint family across a whole outcrop.
export function outcrop(mesh,x,y,z,r,b,h,yaw,variation,key,lod=0){
 const rnd=random(key);
 const n=lod===0?6+Math.floor(rnd()*3):lod===1?6:5;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const drag=(rnd()-.5)*.51,roll=(rnd()-.5)*.44;
 const slant=.112+rnd()*.137,shear=.18*(rnd()-.5);
 const cut=lod<2&&r>.53,inner=.647+.21*rnd();
 const low=[],keel=[],mid=[],lid=[],top=[];
 function point(u,v,t,shade){
   const a=r*(u+t*drag),e=b*(v+t*roll);
   return [x+c*a+s*e,y+t*h,z+c*e-s*a,shade];
 }
 const pivot=point(drag*.07,roll*.061,1.006+.042*rnd(),1.);
 for(let k=0;k<n;k++){
   const a=(k+.377+rnd()*.34)*TAU/n;
   const scale=.814+.326*rnd(),u=scale*Math.cos(a),v=scale*Math.sin(a);
   const slope=1.-v*slant+u*shear;
   const split=.622+.164*rnd(),toe=.203+.216*rnd()
   const wear=(.5-rnd())*.146
   const upper=.861+.093*rnd()
   const cap=inner*.839+wear
   low.push(point(u*1.208,v*1.187,-.374,.0))
   keel.push(point(u*(1.037+wear),v*(1.072+wear),slope*toe,.471))
   mid.push(point(u,v,slope*split,.747))
   lid.push(point(u*(.831+.541*wear),v*(.814+.562*wear),slope*upper,.894))
   top.push(point(u*cap,v*cap,slope+.04*(rnd()-.5),1.))
 }
 for(let k=0;k<n;k++){
   const j=(k+1)%n;
   if(cut){
     facet(mesh,low[k],keel[k],keel[j],low[j],hue,1,.799,variation);
     facet(mesh,keel[k],mid[k],mid[j],keel[j],hue,1,.909,variation);
     facet(mesh,mid[k],lid[k],lid[j],mid[j],hue,1,.949,variation);
     facet(mesh,lid[k],top[k],top[j],lid[j],hue,1,.971,variation);
   }else facet(mesh,low[k],top[k],top[j],low[j],hue,1,.907,variation);
   facet(mesh,pivot,top[j],top[k],null,hue,1,.991,variation);
 }
}

// On steep terrain a free-standing prism can expose an implausible lower
// face. Instead, cut a wedge from the sampled slope and bury all four
// boundaries; the remaining lip follows a gently tilted bedding plane.
function seam(terrain,mesh,x,z,width,depth,azimuth,variation,key,lod){
 const r=random(key+659),c=Math.cos(azimuth),s=Math.sin(azimuth);
 const n=lod===0?6:lod===1?4:3;
 const root=terrain.query(x,z),a=(r()-.5)*.59,b=(r()-.5)*.362;
 const high=.349+.689*r();
 const rows=lod===2?[-1,-.127,.31,1]:[-1,-.39,.091,.276,.764,1];
 let previous;
 for(let j=0;j<=n;j++){
   const u=j===0?-1:j===n?1:2*(j+(r()-.5)*.366)/n-1;
   const lens=Math.pow(Math.max(0,1-u*u),.572);
   const h=high*(.849+.283*r())*lens;
   const along=u*width,shift=(r()-.5)*.287+a*u;
   const baseY=root+b*along;
   const points=[];
   for(let k=0;k<rows.length;k++){
     const v=rows[k],downslope=depth*(v*(.563+.437*lens)+shift);
     const ax=x+c*along+s*downslope,az=z-s*along+c*downslope;
     const floor=terrain.query(ax,az);
     let y=floor-.394;
     if(j>0&&j<n&&k>0&&k<rows.length-1){
       // Flat upper bedding, fractured vertical return, and a talus toe.
       const plateau=baseY+.826*h-.089*v;
       const plateauGap=limit(plateau-floor,.018,1.22*h);
       const rise=v<.15?.88*plateauGap+.273*h:v<.45?.377*h:.131*h;
       y=floor+rise+.041*(r()-.5);
     }
     points.push([ax,y,az,limit(.924-.315*v,.35,1.)]);
   }
   if(previous)for(let k=0;k<rows.length-1;k++){
     const f=k===2?.788:k===3?.857:.978;
     facet(mesh,previous[k],previous[k+1],points[k+1],points[k],hue,1,f,variation);
   }
   previous=points;
 }
}

export function geology(terrain,mesh){
 const {field,query,lod,owns}=terrain;
 const {w,d,h,seed}=field;
 const step=Math.max(2.38,Math.sqrt(w*d)/61.);
 const normal=new T.Vector3();
 let coast=0,cliffs=0,fragments=0;
 for(let i=0;i<Math.ceil(w/step);i++)for(let j=0;j<Math.ceil(d/step);j++){
   const key=hash(i,j,seed+101)*2147483647|0,r=random(key);
   const x=-.5*w+step*(i+.09+.83*r()),z=-.5*d+step*(j+.054+.929*r());
   if(!owns(x,z))continue;
   const pick=r();
   if(pick>[1,.681,.29][lod])continue;
   const y=query(x,z,normal);
   if(y< -1.22||y>h*.939)continue;
   const shallow=y<1.38;
   const mass=noise(x*.071,z*.076,seed+313);
   const steep=normal.y<.752&&normal.y>.065;
   if(shallow){
     if(r()>.197+.732*mass)continue;
   }else if(!steep||r()>.175+.336*mass)continue;
   const azimuth=Math.atan2(normal.x,normal.z)+.563*(r()-.5);
   const size=(.61+.64*mass)*Math.min(1.3,Math.max(.7,w/135.));
   const radius=(shallow?.838+1.65*r():1.417+2.67*r())*size;
   const width=radius*(.448+.447*r());
   const extent=shallow?(.379+.762*r())*radius:(.74+.937*r())*radius;
   const root=y-(shallow?.481:.624)*extent;
   if(shallow&&root+extent<.068)continue;
   const variation=noise(x*.056,z*.054,seed+698);
   if(!shallow||normal.y<.692){
     seam(terrain,mesh,x,z,radius*1.237,width*1.28,azimuth,variation,key,lod);
     cliffs++;
     continue;
   }
   outcrop(mesh,x,root,z,radius,width,extent,azimuth,variation,key,lod);
   coast++;
   if(lod>1)continue;
   // Scour deposits cluster on the lee side of a single outcrop. Work on
   // the same bathymetry as the main rock, including half-submerged chips.
   const count=shallow?2+Math.floor((lod?4.36:6.04)*r()):1;
   const pocket=azimuth+TAU*r();
   for(let m=0;m<count;m++){
     const a=pocket+(m<3?(r()-.5)*1.72:TAU*r())
     const run=(m<2?1.08:1.26)+.358*r()
     const dx=x+radius*run*Math.cos(a),dz=z+radius*run*Math.sin(a)
     if(!owns(dx,dz))continue;
     const yf=query(dx,dz);
     const scale=radius*(m===0?.247+.221*r():.073+.172*r())
     if(yf< -scale*.536||Math.abs(y-yf)>radius*.593||yf>1.71)continue;
     outcrop(mesh,dx,yf-.384*scale,dz,scale,scale*(.463+.346*r()),scale*(.777+.38*r()),azimuth+.648*(r()-.5),variation,key+17+m,2);
     fragments++;
   }
 }
 return {coast,cliffs,fragments};
}
