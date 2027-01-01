// Fan banks and doors sit on a separate metric frame. Fitting a host wall
// changes bracket positions without changing fan aspect or door height.
import * as T from 'three';
import {Front} from '../podium/geometry.js';
import {Ink} from './surface.js';
export const pi=Math.PI,halfPi=pi*.5,tau=2*pi;
export const C={
  dark:0x122234,black:0x15202b,inset:0x233542,deep:0x1d4651,petrol:0x22667a,
  iron:0x526673,edge:0x7b8e90,nickel:0xa5b3b2,metal:0xc7cbc0,tin:0xe1e6db,
  cream:0xf2e4c9,tan:0xddc7a4,amber:0xefa851,brass:0xc5894b,rust:0x986046,clay:0xbe5538,
  warm:0xffe0a0,light:0xfff3d4,red:0xc53832,coral:0xf35332,aqua:0x40d5bd,pine:0x408d83,
  granite:0x627077,stone:0xb8aea0,glass:0x597989,
};
export function canvas(kind,lod){
 const f=new Front('service.'+kind,lod);
 f.ink=new Ink(kind,lod);
 f.label=(...args)=>f.ink.face(...args);
 return f;
}
export function packed(f){
 const q=f.finish();
 if(q.body)q.body.name='服务墙 / '+f.kind+' / 构件 '+f.lod;
 if(q.prints)q.prints.name='服务墙 / '+f.kind+' / 灯光 '+f.lod;
 return {body:q.body,lamps:q.prints,skin:f.ink.bake()};
}
export function bolt(f,x,y,z,r=.015,c=C.nickel){
 if(!f.lod)f.disc(x,y,z,r,.012,c,'metal',6);
}
export function bolts(f,x,y,z,w,h,r=.012,c=C.nickel){
 if(f.lod)return;
 for(const k of [-1,1])for(const j of [-1,1])bolt(f,x+k*w*.5,y+j*h*.5,z,r,c);
}
export function tube(f,points,r,c,mat='metal',bend=.082){
 if(f.lod===2)return;
 if(points.length<=2||f.lod){
   for(let i=1;i<points.length;i++)f.beam(points[i-1],points[i],r,c,mat);
   return;
 }
 const p=points.map(p=>new T.Vector3(...p)),arc=new T.CurvePath();
 let start=p[0];
 for(let j=1;j<p.length-1;j++){
   const corner=p[j],prev=p[j-1],next=p[j+1];
   const L=prev.distanceTo(corner),R=next.distanceTo(corner),b=Math.min(L*.457,R*.457,bend);
   if(b<.001)continue;
   const a=corner.clone().lerp(prev,b/L),d=corner.clone().lerp(next,b/R);
   arc.add(new T.LineCurve3(start,a));arc.add(new T.QuadraticBezierCurve3(a,corner,d));start=d;
 }
 arc.add(new T.LineCurve3(start,p.at(-1)));
 // Sample each bend independently. Uniform arc-length sampling of a tall
 // riser would miss exactly the tight elbow that gives a pipe its form.
 const path=[];
 for(const q of arc.curves)path.push(...q.getPoints(q.isLineCurve3?1:4).slice(0,-1));
 path.push(p.at(-1));
 const spline=new T.CatmullRomCurve3(path,false,'catmullrom',.04);
 spline.getPointAt=u=>spline.getPoint(u);
 spline.getTangentAt=u=>{
   const j=Math.round(u*(path.length-1));
   const a=path[j].clone().sub(path[Math.max(0,j-1)]).normalize();
   const b=path[Math.min(path.length-1,j+1)].clone().sub(path[j]).normalize();
   return a.add(b).normalize();
 };
 const g=new T.TubeGeometry(spline,path.length-1,r,7,false);
 f.put(g,0,0,0,1,1,1,c,mat);
}
export function trim(f,x,y,z,w,h,l,d,c=C.iron,m='metal'){
 for(const k of [-1,1]){
   f.box(x+k*(w-l)*.5,y,z,l,h,d,c,m);
   f.box(x,y+k*(h-l)*.5,z,w-2*l,l,d,c,m);
 }
}
const distant=new T.PlaneGeometry(),disk=new T.CircleGeometry(.5,14);
export function circle(f,x,y,z,d,c){
 f.put(disk,x,y,z,d,d,1,c,'metal');
}
export function louvre(f,x,y,z,w,h,colour=C.nickel,hood=true,pitch=.114){
 // z is the front edge of the frame, unobstructed aperture faces +Z.
 const lod=f.lod;
 const rear=lod===2?z:z-.085;
 f.box(x,y,(rear+.049)*.5,w,h,rear-.049,C.inset,lod===2?'ribs':'grate');
 if(lod===2){
   f.put(distant,x,y,z+.004,h-.147,w-.149,1,colour,'ribs',0,0,halfPi);
   if(hood)f.box(x,y+h*.5+.054,z,w+.145,.086,.22,colour,'metal');
   return;
 }
 if(lod<2){
   const border=Math.min(w*.07,.071),ww=w-2*border,hh=h-2*border;
   trim(f,x,y,z,w+.024,h+.032,border,.076,colour);
   const count=Math.max(4,Math.round(hh/(lod?pitch*2:pitch)));
   for(let j=0;j<count;j++){
     const sep=hh/count;
     const v=y+hh*.5-(j+.5)*sep;
     f.box(x,v,z-.027,ww,sep*(lod?.621:.692),.041,colour,'metal',0,0,-.714);
     if(!lod)f.box(x,v-.024,z+.006,ww,.018,.015,C.edge,'metal');
   }
   if(w>1.31)f.box(x,y,z+.018,.037,h,.05,C.edge,'metal');
   if(hood){
     f.box(x,y+h*.5+.073,z-.005,w+.165,.065,.238,colour,'metal',0,0,.073);
     f.box(x,y+h*.5+.039,z+.107,w+.17,.062,.018,C.iron,'paint');
     for(const k of [-1,1])f.box(x+k*(w*.5+.051),y+h*.5+.035,z,.037,.11,.21,C.dark,'metal');
   }
   if(!lod){
     trim(f,x,y,z-.062,w+.097,h+.096,.041,.085,C.dark);
     f.box(x,y-h*.5-.025,z+.002,w+.112,.04,.118,C.nickel,'metal');
     bolts(f,x,y,z+.039,w-border,h-border,.014,C.iron);
     if(h>1.53)for(const k of [-1,1])bolt(f,x+k*(w-border)*.5,y,z+.039,.016,C.iron);
   }
 }
}
export function spine(f,x,y0,y1,z,r,c,brackets=4){
 const h=y1-y0;
 if(f.lod===2){f.box(x,y0+h*.5,z,r*2,h,r*2,c,'metal');return;}
 f.rod(x,y0+h*.5,z,r,h,c,'paint',0,0,f.lod?6:12);
 for(let j=0;j<brackets;j++){
   const y=y0+h*(j+.38)/(brackets-.24);
   if(!f.lod){
     f.box(x,y,(z+.047)*.5,r*2.98,.071,z-.047,C.iron,'metal');
     f.rod(x,y-.026,z,r+.0075,.089,C.rust,'metal');
     f.rod(x,y,z,r+.013,.063,C.nickel,'metal');
     bolt(f,x,y,z+r+.014,.016,C.iron);
   }else f.box(x,y,z,r*2+.012,.063,r*2+.012,C.nickel,'metal');
 }
}
export function luminaire(f,x,y,z,w,tint=C.warm){
 f.box(x,y,z-.099,w+.112,.182,.191,C.dark,'paint');
 f.box(x,y-.017,z-.023,w,.116,.063,C.cream,'lit');
 if(!f.lod){
   for(const k of [-1,1]){
     f.box(x+k*(w*.5+.026),y,z-.001,.057,.173,.058,C.edge,'metal');
     bolt(f,x+k*(w*.5+.026),y,z+.03,.013,C.iron);
     f.box(x+k*w*.36,y,z+.013,.014,.134,.018,C.iron,'metal');
   }
   f.face(x,y-.048,z+.011,w*.98,.033,tint,'lit');
   f.box(x,y+.089,z-.031,w+.186,.041,.167,C.edge,'metal',0,0,.136);
 }
}
export function shell(f,kind){
 const lod=f.lod,m=kind==='mural',u=kind==='utility';
 const trimColour=m?0xc5b190:u?0x7f918e:0x819ba1,cap=m?0x527875:u?0x46616a:0x234054;
 f.box(0,2.6,.029,7.99,5.198,.025,cap,'stone');
 if(!m)f.label(kind,0,2.6,.045,7.992,5.196);
 f.box(0,.17,.075,7.992,.34,.11,cap,lod===2?'stone':'slate');
 f.box(0,5.138,.057,7.997,.121,.078,cap,'metal');
 if(lod===2)return;
 for(const k of [-1,1]){
   f.box(k*3.937,2.592,.083,.119,5.171,.081,trimColour,'slate');
   f.box(k*3.863,2.59,.092,.031,5.14,.058,cap,'metal');
   f.box(k*3.909,.236,.114,.178,.471,.086,cap,'stone');
   if(!lod){
     f.box(k*3.983,2.621,.124,.019,5.109,.021,C.edge,'metal');
     for(let j=0;j<8;j++){
       const y=.491+j*.582;
       f.box(k*3.933,y,.126,.118,.018,.017,C.dark,'rubber');
     }
   }
 }
 f.box(0,5.138,.091,7.994,.034,.141,trimColour,'metal');
 f.box(0,.375,.084,7.921,.072,.138,trimColour,'stone');
 if(!lod){
   const n=m?11:9,step=7.54/n;
   f.box(0,.041,.111,7.959,.082,.089,C.dark,'rubber');
   for(let j=0;j<n;j++){
     f.box(-3.77+(j+.5)*step,.211,.123,step-.016,.25,.031,j%3?cap:C.granite,'stone');
   }
   f.box(0,5.076,.091,7.789,.027,.039,0x965d47,'metal');
 }
}

