import {PI,TAU,brace,ring,drum} from '../skyline/kit.js';
import {glowTube} from '../../../library/letters.js';
import {patch} from '../waterfront/geometry.js';
import {block} from '../estuary/forms.js';
import {corner,cx,cz,contour,desk,seats,surfaceY,jetPoints} from './site.js';
const pearl=0xece3d2,milk=0xfff5de,sand=0xd5b886,tide=0x286271,brass=0xd99d54,
 iron=0x324858,ice=0x94fbf0,foam=0xb3d4cf,amber=0xffd69a,slate=0x495865;

function profile(b,l,id,section,color,material){
 const sides=[12,7,4][l]*8,N=section.length-1;
 const geo=patch('潮轮 / 池沿 '+id,N,sides,(u,v)=>{
   const [inset,h]=section[Math.round(v*N)],p=contour(u,inset);return [p.x,h,p.z];
 },(u,v)=>{
   const j=Math.max(1,Math.round(v*N)),n=contour(u).n;
   const d=section[j][0]-section[j-1][0],h=section[j][1]-section[j-1][1];
   return [h*n[0],d,h*n[1]];
 });
 b.put(geo,0,0,0,1,1,1,color,material);
}
function hull(b){
 // Two crossed rectangles and tangent caps, all below the character's
 // seated root. The upper camera hull stays inside the sculpture footprint.
 block(b,'fountain.pool',0,0,0,2*cx,desk,12.8,7,0x648d8b);
 block(b,'fountain.pool',0,0,0,19.6,desk,2*cz,7,0x648d8b);
 const width=2*corner*Math.tan(PI/20),depth=corner*.816;
 for(let n=0;n<4;n++)for(let j=0;j<5;j++){
   const p=contour((2*n+(j+.5)/5)/8,depth*.5);
   block(b,'fountain.pool',p.x,0,p.z,width+.019,desk,depth,7,0x57838a,p.a);
 }
 block(b,'fountain.sun',0,.351,0,4.948,6.681,1.661,6,0xd8b781,-.178);
 for(const k of [-1,1]){
   block(b,'fountain.sail',3.318*k,.349,.016,5.787,3.044,1.695,6,0xdddace,.224);
   block(b,'fountain.centre',k*.672,.243,0,1.739,1.591,2.371,7,0x97a3a5);
 }
 for(const [x,z,yaw] of seats)
   b.anchor('bench',x,0,z,yaw,{action:'sit',title:'在喷泉边坐下',seatHeight:desk});
}
function inlay(b,l){
 const count=l?16:32;
 for(let j=0;j<count;j++){
   const q=contour((j+.5)/count,.342),p=b.at(q.x,0,q.z,q.a);
   p.box(0,.462,0,.017,.003,.498,j%4?slate:sand,'metal');
   if(!l){
     p.box(0,.385,.331,.019,.097,.016,slate,'metal');
     if(j%2===0){
       p.box(0,.462,-.151,.119,.005,.038,brass,'brass');
       p.box(0,.451,.294,.033,.046,.024,brass,'brass');
     }
   }
 }
 if(!l)for(let j=0;j<8;j++){
   const q=contour((j+.521)/8,.387);
   const p=b.at(q.x,0,q.z,q.a);
   for(let i=-2;i<=2;i++)p.box(i*.074,.464,-.045,.031,.003,.251-.067*Math.abs(i),brass,'brass',0,.182);
 }
}
function nozzle(b,l,J){
 const p=b.at(J.x,surfaceY,J.z);
 p.rod(0,-.106,0,.128,.22,iron,'metal');
 if(l===2)return;
 p.rod(0,.011,0,.137,.031,brass,'brass');
 p.rod(0,.036,0,.096,.029,tide,'metal');
 p.rod(0,.052,0,.071,.013,ice,'lit');
 if(!l)for(let i=0;i<3;i++)p.rod(.113*Math.sin(i*TAU/3),.033,.113*Math.cos(i*TAU/3),.012,.016,iron,'metal');
}
function sublights(b,l){
 for(const s of [-1,1]){
   for(const x of [-4.12,4.12]){
     const z=2.494*s;
     b.rod(x,.163,z,.267,.121,iron,'metal');
     b.rod(x,.231,z,.227,.036,ice,'lit');
     b.anchor('light',x,.611,z,0,{color:0x6cc8da,power:2.172,reach:3.946,fixture:'neon'});
   }
   for(const x of [-6.887,6.887]){
     const z=2.001*s;
     b.rod(x,.161,z,.151,.096,iron,'metal');
     b.rod(x,.211,z,.124,.046,amber,'lit');
   }
 }
 if(!l){
   for(let j=0;j<12;j++){
     const q=contour(j/12,.961),p=b.at(q.x,0,q.z,q.a);
     p.box(0,.19,0,.566,.062,.148,iron,'metal');
     p.box(0,.232,0,.463,.026,.112,foam,'lit');
   }
 }
}
export function basin(b,l){
 profile(b,l,'阴脚',[[.213,0],[.09,.026],[.09,.196],[.146,.223]],slate,'ribs');
 profile(b,l,'青釉',[[.089,.116],[.08,.253],[.131,.293]],tide,'ceramic');
 profile(b,l,'托边',[[.137,.241],[.029,.296],[.012,.336]],brass,'brass');
 profile(b,l,'上沿',[[.012,.321],[.013,.409],[.039,.45],[.087,.463],[.602,.463],[.656,.439],[.698,.39],[.698,.324]],pearl,'paint');
 profile(b,l,'水线',[[.699,.33],[.704,.297],[.719,.161],[.811,.039]],tide,'ceramic');
 profile(b,l,'下照',[[.076,.172],[.069,.233],[.069,.251]],amber,glowTube());
 if(l<2){
   profile(b,l,'压条',[[.008,.337],[.006,.351],[.009,.365]],sand,'brass');
   profile(b,l,'分色带',[[.518,.464],[.564,.464]],brass,'brass');
   profile(b,l,'内灯',[[.702,.375],[.687,.334]],ice,'lit');
   inlay(b,l);sublights(b,l);
 }
 if(l===0){
   profile(b,l,'细边',[[.466,.464],[.481,.464]],0x455a66,'metal');
   profile(b,l,'内阴影',[[.099,.464],[.107,.464]],0x657477,'metal');
 }
 for(const p of jetPoints())nozzle(b,l,p);
 hull(b);
}
