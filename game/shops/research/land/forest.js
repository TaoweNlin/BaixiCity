import * as T from 'three';
import {TAU,hash,noise,limit,ramp,random} from './field.js';

const colours=[
 [0x1a523e,0x236345,0x355e39,0x31774b,0x326344],
 [0x3e7048,0x4d8557,0x74994f,0x628d4c,0x4b774c,0x8ba45c,0x4b8660],
 [0x205139,0x336d42,0x294f3b,0x286944,0x41642c],
 [0x587f2c,0x717e29,0x4b8135,0x4c7342]
].map(row=>row.map(hex=>new T.Color(hex)));
const bark=new T.Color(0x654634);

// A branch spray has an actual 3D plane and a local lobe frame. Its
// orientation never follows the camera, so it remains anchored under parallax.
function branch(mesh,x,y,z,w,h,yaw,tilt,slot,c,shade,t=0){
 const cs=Math.cos(yaw),sn=Math.sin(yaw),pitch=Math.cos(tilt),rise=Math.sin(tilt);
 const i=mesh.vertices,u=slot%4,v=slot>>2;
 const cx=cs*w*.5,cz=-sn*w*.5;
 const dx=sn*h*rise,dz=cs*h*rise;
 const nx=sn*pitch,ny=-rise,nz=cs*pitch;
 const U0=(u+.008)*.25,U1=(u+.992)*.25,V0=(v+.008)*.25,V1=(v+.992)*.25;
 mesh.add(x-cx,y,z-cz,nx,ny,nz,U0,V0,c,t,shade,0,0);
 mesh.add(x+cx,y,z+cz,nx,ny,nz,U1,V0,c,t,shade,0,0);
 mesh.add(x+cx+dx,y+h*pitch,z+cz+dz,nx,ny,nz,U1,V1,c,1.,shade,0,0);
 mesh.add(x-cx+dx,y+h*pitch,z-cz+dz,nx,ny,nz,U0,V1,c,1.,shade,0,0);
 mesh.index.push(i,i+1,i+2,i,i+2,i+3);
}
function stem(mesh,x,y,z,h,radius,yaw){
 const i=mesh.vertices;
 for(let j=0;j<5;j++){
   const a=yaw+TAU*j/5,cs=Math.cos(a),sn=Math.sin(a);
   mesh.add(x+cs*radius,y-.063,z+sn*radius,cs,0,sn,0.,0.,bark,.79,0,2,0);
   mesh.add(x+cs*radius*.436,y+h,z+sn*radius*.436,cs,0,sn,0.,1.,bark,.934,0,2,1);
 }
 for(let j=0;j<5;j++){
   const a=i+j*2,b=i+(j+1)%5*2;
   mesh.index.push(a,a+1,b+1,a,b+1,b);
 }
}

// A connected broadleaf volume. Limb clusters share an elevated centre
// while the outer rings are independently scalloped, tapered and shaded.
function volume(mesh,x,y,z,rx,ry,rz,yaw,c,r,n,shape=0){
 const a=mesh.vertices,topShift=rx*(r()-.5)*.39;
 mesh.add(x,y,z,0.,-.396,.919,0.,0.,c,.509,.04,3,r());
 for(let ring=0;ring<2;ring++)for(let i=0;i<n;i++){
   const angle=yaw+TAU*(i+(r()-.5)*.331)/n;
   const ca=Math.cos(angle),sa=Math.sin(angle);
   const scale=(.71+.374*r())*(ring?shape===1?.457:.829:1.);
   const height=(ring?.681:.247)+.23*(r()-.5);
   const bent=ring?.736+.216*r():.177+.223*r();
   const normal=Math.sqrt(1.-bent*bent);
   const u=ca*scale,v=sa*scale;
   mesh.add(x+rx*u+topShift*height,y+ry*height,z+rz*v,
            ca*normal,bent,sa*normal,u,v,c,ring?.98:.723,height,3,r());
 }
 const top=mesh.add(x+topShift,y+ry,z,0,1,0,0.,0.,c,1.,1.,3,r());
 for(let i=0;i<n;i++){
   const b=a+1+i,d=a+1+(i+1)%n;
   mesh.index.push(a,b,d,b,b+n,d+n,b,d+n,d,top,d+n,b+n);
 }
}
// The opaque core is deliberately inside the leaf envelope. Foliage
// radiates from staggered whorls, with separate skirts covering the
// underside, perimeter and upper part of the crown. A pair of tilted
// lobes closes the very top for birds-eye views.
function boughs(mesh,x,y,z,w,h,yaw,id,tint,shade,needle,random,fine){
 const count=needle?5:6
 const spread=needle?.841:1.
 const overhang=needle?.763:1.
 for(let tier=0;tier<2;tier++)for(let k=0;k<count;k++){
   const a=yaw+TAU*(k+(tier?.49:.0)+.17*(random()-.5))/count
   const height=h*(tier?.54:.571)*(.798+.357*random())*overhang
   const width=w*(1.157+.315*random())*spread
   const level=(tier?.367:-.018)+.186*(random()-.5)
   const reach=w*(tier?.578:.733)*(.844+.258*random())
   const tilt=-(.329+.383*random())
   const roll=a+.491*(random()-.5)
   const centerX=x+Math.sin(a)*reach,centerZ=z+Math.cos(a)*reach
   const push=-height*Math.sin(tilt)*.465
   branch(mesh,centerX+push*Math.sin(roll),y+level*h,centerZ+push*Math.cos(roll),
          width,height,roll,tilt,12+((k+tier+id)&3),tint,shade,.226+.41*level)
 }
 for(let k=0;k<3;k++){
   const a=yaw+TAU*k/3+.72*random()
   const r=w*(.187+.155*random()),height=h*(.51+.156*random())
   branch(mesh,x+r*Math.sin(a),y+h*(.606+.079*random()),z+r*Math.cos(a),
          w*(1.034+.23*random()),height,a,-.781-.31*random(),12+((id+k)&3),tint,shade,.596)
 }
 if(fine)for(let k=0;k<5;k++){
   const a=yaw+TAU*(k+.617)/5,r=w*(.742+.177*random())
   branch(mesh,x+r*Math.sin(a),y+h*(.217+.169*random()),z+r*Math.cos(a),
          w*.846,h*.544,a,-1.094,12+((id+k)&3),tint,shade,.429)
 }
}
function fork(mesh,x,y,z,a,reach,up,radius){
 const start=mesh.vertices,c=Math.cos(a),s=Math.sin(a);
 const height=Math.hypot(up,reach),flat=reach/height,rise=up/height;
 for(let j=0;j<3;j++){
   const t=TAU*j/3,cs=Math.cos(t),sn=Math.sin(t);
   const nx=c*cs-s*sn*rise,ny=flat*sn,nz=-s*cs-c*sn*rise;
   mesh.add(x+nx*radius,y+ny*radius,z+nz*radius,nx,ny,nz,0,0,bark,.713,0,2,.4);
   mesh.add(x+s*reach+nx*radius*.37,y+up+ny*radius*.37,z+c*reach+nz*radius*.37,nx,ny,nz,0,1,bark,.893,0,2,.7);
 }
 for(let j=0;j<3;j++){
   const q=start+2*j,b=start+2*((j+1)%3);
   mesh.index.push(q,b,b+1,q,b+1,q+1);
 }
}
export function forest(terrain,crowns,stems,options={}){
 const {field,query,lod,owns}=terrain;
 const {w,d,h,seed}=field;
 const density=limit(options.density??1.,.04,3.);
 const stride=Math.max(2.083,Math.sqrt(w*d)/(lod===2?75:54))/Math.sqrt(density);
 const maxAge=limit(Math.sqrt(h/32),.721,1.15);
 const normal=new T.Vector3(),tint=new T.Color();
 const counts=[0,0,0,0],shadeCells=new Map();
 const cellKey=(x,z)=>Math.floor(x/6)*131072+Math.floor(z/6);
 for(let i=0;i<Math.ceil(w/stride);i++)for(let j=0;j<Math.ceil(d/stride);j++){
   const k=hash(i,j,seed+411)*2147483647|0,r=random(k);
   const x=(i+.073+r()*.867)*stride-w*.5,z=(j+.068+r()*.853)*stride-d*.5;
   if(!owns(x,z))continue;
   const y=query(x,z,normal);
   if(y<.38||normal.y<.477)continue;
   const cover=field.canopy(x,z,y,normal.y);
   if(cover<.018||r()>.028+cover*1.34)continue;
   const tuft=noise(x*.066,z*.053,seed+97);
   const wind=noise(x*.028+z*.018,z*.041,seed+193);
   const exposed=ramp(.57,.907,y/h)*(1.-cover*.55);
   const coast=1.-ramp(.68,3.14,y);
   const age=(.297+.703*Math.sqrt(r()))*maxAge*(1.-coast*.477)*(1.-.33*exposed);
   const shrub=(r()<.164+.19*coast||age<.393);
   const species=shrub?3:tuft+.291*r()<.441+.214*exposed?0:wind+.217*r()>.788?2:1;
   const salt=r();
   // Keep the large silhouette trees through all tiers. Thin understory is
   // the first detail to go, not a random subset of the highest crowns.
   if(lod===2&&((shrub||age<.563)&&salt<.73||salt>.632+.416*cover))continue;
   if(lod===1&&shrub&&salt<.53)continue;
   const tall=(species===3?2.3:species===0?10.1:species===1?7.41:7.67)*age;
   const radius=tall*(species===0?.283:species===3?.692:.468)*(.82+.31*r());
   const key=cellKey(x,z);
   let bucket=shadeCells.get(key);if(!bucket){bucket=[];shadeCells.set(key,bucket);}
   bucket.push({x,z,r:Math.max(1.81,radius*1.423),value:.236+.316*age});
   const z0=y-(shrub?.251:.247+.118*(1.-normal.y));
   const palette=colours[species],pick=limit(Math.floor((.56*tuft+.44*r())*palette.length),0,palette.length-1);
   tint.copy(palette[pick]).multiplyScalar(.694+.367*r()+.101*exposed);
   tint.r*=.921;tint.b*=1.108;
   const yaw=TAU*r(),id=4*species+Math.floor(4*r()),shade=.572+.318*wind;
   const picW=2*radius*(lod===2?1.19:1.);
   if(lod===2||species===0){
     const planes=lod===0?3:2;
     for(let m=0;m<planes;m++){
       const a=yaw+m*Math.PI/planes;
       const tile=4*species+(id+m)%4;
       branch(crowns,x,z0,z,picW,tall*(1.-.032*m),a,(r()-.5)*.174,tile,tint,shade);
     }
     if(lod===2&&species!==0&&salt<.85){
       // A low tilted crown closes top-down holes between the twin sprays.
       const rad=radius*(species===2?1.17:1.);
       const a=yaw+1.163;
       branch(crowns,x-Math.sin(a)*rad*.681,z0+tall*.64,z-Math.cos(a)*rad*.681,
              rad*1.81,rad*1.491,a,1.369,12+(id%4),tint,shade,.57);
     }
     if(!lod){
       stem(stems,x,z0,z,tall*.394,tall*.0167,yaw);
       for(let g=0;g<4;g++){
         const a=yaw+g*2.137,reach=radius*(.61-.074*g);
         branch(crowns,x+Math.sin(a)*reach,z0+tall*(.236+.147*g),z+Math.cos(a)*reach,reach*1.38,reach*.636,a,-.761,12+g,tint,shade,.29);
       }
     }
   }else if(shrub){
     if(!lod)volume(stems,x,z0,z,radius*.89,tall*.92,radius*.691,yaw,tint,r,5);
     for(let k=0;k<3;k++)branch(crowns,x,z0,z,picW,tall,yaw+k*1.047,(r()-.72)*.81,12+(id+k)%4,tint,shade);
   }else{
     const base=species===2?.485:.341;
     const w=radius*(species===2?1.17:1.);
     const center=z0+tall*base;
     stem(stems,x,z0,z,tall*(base+.151),tall*.0182,yaw);
     const crownHeight=(.977-base)*tall;
     const shell=tint.clone().multiplyScalar(.847);
     volume(stems,x,center+crownHeight*.068,z,w*.708,crownHeight*.758,w*.681,yaw,shell,r,8);
     for(let j=0;j<2;j++){
       const a=yaw+Math.PI*j+(r()-.5)*.463
       fork(stems,x,z0+tall*(.187+.082*r()),z,a,w*(.341+.239*r()),
          (base-.074+.16*r())*tall,tall*(.013+.006*r()))
     }
     if(!lod)for(let j=0;j<3;j++){
       const a=yaw+TAU*j/3+.249*(r()-.5),reach=w*(.558+.17*r());
       const ax=x+Math.sin(a)*reach,az=z+Math.cos(a)*reach;
       const low=base+tall*.005*(r()-.5)+j*.054;
       const width=w*(.283+.181*r());
       const colour=tint.clone().multiplyScalar(.727+.271*r());
       volume(stems,ax,z0+low*tall,az,width,tall*(.274+.146*r()),width*.839,a,colour,r,5);
       fork(stems,x,z0+tall*.219,z,a,reach,(low-.072)*tall,tall*.0147);
     }
     boughs(crowns,x,center,z,w,crownHeight,yaw,id,tint,shade,species===2,r,lod===0);
   }
   counts[species]++;
 }
 // Soft footprints are baked into the support mesh, not extra shadow
 // polygons. They also preserve tree/ground separation beyond the CSM.
 const {source}=terrain;
 for(let i=0;i<terrain.vertices;i++){
   const x=source.positions[i*3],z=source.positions[i*3+2];
   if(source.positions[i*3+1]<.231)continue;
   let shadow=0.;
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
     const list=shadeCells.get(cellKey(x+a*6,z+b*6));if(!list)continue;
     for(const q of list){
       const t=((q.x-x)**2+(q.z-z)**2)/(q.r*q.r);
       if(t<1.)shadow=Math.max(shadow,q.value*(1.-t)*(1.-t));
     }
   }
   source.finish[i*4]*=1.-shadow;
 }
 return {cedars:counts[0],broadleaf:counts[1],pines:counts[2],shrub:counts[3],
         plants:counts.reduce((a,b)=>a+b,0)};
}
