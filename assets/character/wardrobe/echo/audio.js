import {line,D,mix,colour as C,satin,metal,vinyl,neon,rubber,enamel,darkMetal,
 frame,piping,ring,disc} from './atelier.js';

// The earcup and the hard-shell record pouch share the split dial and the
// machined chamfer, with separate geometry for the soft pad and bezel.
export function dial(b,base,bone,radius,thickness,caseMode){
 const z=thickness;
 const layer=(r,mid,h,key,mat)=>disc(b,base,[0,0,mid],radius*r,radius*r,h,key,bone,mat,36);
 layer(1.02,-z*.68,z*.73,C.black,rubber);
 layer(1,-z*.05,z*.58,C.smoke,vinyl);
 layer(.989,.18*z,.296*z,C.silver,metal);
 layer(.923,.48*z,.167*z,C.edge,darkMetal);
 layer(.899,.59*z,.158*z,C.gun,metal);
 layer(.86,.708*z,.14*z,caseMode?C.berry:C.strap,vinyl);
 layer(.78,.82*z,.12*z,caseMode?C.plum:C.black,enamel);
 const r=.515*radius;
 for(const a of [caseMode?12:41,caseMode?192:221]){
   b.patch(24,4,(u,v)=>{
     const angle=(a+149*u)*D;
     return base([(r-2.33+4.66*v)*Math.sin(angle),-(r-2.33+4.66*v)*Math.cos(angle),.963*z+.52*Math.sin(v*Math.PI)]);
   },C.acid,bone,neon,{zone:3});
 }
 for(const a of [0,90,180,270]){
   const t=(a+23)*D;
   b.pad(base,[Math.sin(t)*radius*.804,-Math.cos(t)*radius*.804,z*.875],[.97,.97,.79],C.chrome,bone,metal,.82,3,8);
 }
 ring(b,base,[0,0,z*.942],radius*.715,radius*.715,.46,C.slate,bone,darkMetal,.99,32);
}
export function headphones(b){
 const bone='Head';
 const band=(a,v,h=0)=>{
   const r=71.7+h;
   return [Math.sin(a)*r,124.6-(88.7+h)*Math.cos(a),-7.9+6.1*Math.cos(a)+v*10.6];
 };
 b.patch(44,6,(u,v)=>band(mix(-1.4,1.4,u),v*2-1,1.75*Math.sin(Math.PI*v)),C.strap,bone,vinyl,{zone:3});
 for(const v of [-1,1]){
   piping(b,44,t=>band(mix(-1.4,1.4,t),v,.3),bone,2.1,satin,C.edge);
   piping(b,44,t=>band(mix(-1.4,1.4,t),v,1.65),bone,.95,metal,C.silver);
 }
 for(const s of [-1,1]){
   const base=frame([66.7*s,133,-9.3],s*80.4,.5,-7*s);
   dial(b,base,bone,30.5,12.6,false);
   // A narrow light strip on the rear of each housing stays visible
   // beneath the hair in the over-the-shoulder camera.
   const light=frame([72.4*s,133,-36],s*144,-3,5*s);
   b.pad(light,[0,0,0],[3.46,11.7,1.67],C.black,bone,vinyl,.42,3,10);
   b.pad(light,[0,0,1.14],[2.03,9.65,1.23],C.acid,bone,neon,.42,3,10);
   for(const z of [-1,1]){
     const path=line(12,t=>band(s*mix(1.11,1.475,t),z*.6,5.1+3.8*t));
     b.cord(path,2.32,C.chrome,bone,metal,3,8);
     b.cord(path.map(([x,y,a])=>[x+s*1.25,y,a+.4]),.63,C.gun,bone,darkMetal,3,6);
   }
   const anchor=band(s*1.1,0,2.45);
   const cuff=frame(anchor,s*90,25,0);
   b.pad(cuff,[0,0,0],[11.3,7.4,5.4],C.silver,bone,metal,.2,3,16);
   b.pad(cuff,[0,-1.1,5.24],[9.7,4.2,1.1],C.gun,bone,metal,.34,3,10);
   disc(b,base,[0,-24.5,10.2],3,3,1.33,C.chrome,bone,metal,16);
 }
 // The clips track her animated temple joints, independently of the cups.
 const clipBone={Head:.569,TempleR:.431};
 for(const y of [89.2,99.1]){
   const clip=frame([-52.6,y,65.65],-33,4,-19);
   b.pad(clip,[0,0,0],[13.2,3.57,3.3],C.edge,clipBone,rubber,.36,3,14);
   b.pad(clip,[0,-.45,1.24],[12.95,2.75,3.02],C.acid,clipBone,neon,.39,3,16);
   piping(b,8,t=>clip([mix(-9,10,t),-1.72,3.37]),clipBone,.48,metal,C.lemon);
 }
 const tie=frame([4.13,54,-44],0,-21,13);
 ring(b,tie,[0,0,0],26.2,18.3,5.8,C.citrus,'HairTie',neon,1,30);
 b.pad(tie,[-17,-11,-1],[8.3,10.8,7.46],C.acid,'HairTie',neon,.45,3,14);
 b.pad(tie,[16,-16,1],[9,8.3,6.6],C.black,'HairTie',vinyl,.44,3,14);
}
