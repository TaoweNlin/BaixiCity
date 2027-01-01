import {at,ramp,blend,mix,bell,skin,leather,metal,line,cloth,D} from './pattern.js';

const {sin,cos,PI,abs}=Math;
// Anatomical rings run continuously from the deltoid to the glove seam.
const rows=[
 [-25,2,3,0,0],[-23,12.5,14.5,0,0],[-15,19.9,21.7,0,1],[-4,22.6,25.7,0,1],
 [11,23.8,27.8,0,2],[29,22.8,26.5,0,2.3],[52,19.4,24.1,0,1],
 [71,17.7,21.9,.4,-.5],[86,17,21.1,1,-.8],[106,15.2,18.3,0,-.15],
 [123,14.9,15.95,0,-.27],[130,15.3,16.3,0,-.4],[142,16.3,17.2,0,-.56],
 [153,17.1,18.6,.75,0],[167,17.6,19.5,1.06,1.3],[181,16.8,19,1,1.5],[203,14.6,16.3,.8,1],
 [220,12.8,14.1,.1,0],[241,11.9,12.6,0,0],[253,12,12.4,0,0],[258,12.5,12.9,0,0]
];
export function arms(b){
 for(const s of [-1,1]){
   const name=s===1?'Left':'Right',upper=name+'UpperArm',fore=name+'LowerArm',wrist=name+'Radius';
   const aux=[fore,name+'ForearmRollA',name+'ForearmRollB',wrist];
   function blendArm(p,u,v,t){
     if(t<=84){
       const k=.41*(1-ramp(t,-13,51))*(1-ramp(abs(p[0]),53,95));
       return {[upper]:1-k,Chest:k};
     }
     const f=ramp(t,84,174),w=.816*(sin(PI*f)**1.27);
     const j=3*ramp(t,146,203),i=Math.min(2,Math.floor(j)),z=j-i;
     return {[upper]:(1-f)*(1-w),[name+'ElbowVolume']:w,[aux[i]]:f*(1-w)*(1-z),[aux[i+1]]:f*(1-w)*z};
   }
   const vertex=(t,a,r=0)=>{
     const [rx,rz,c,d]=at(rows,t),angle=a*D;
     const x=(rx+r)*sin(angle)+s*c,z=(rz+r)*cos(angle)+d;
     return blend(b.local(upper,[x,-t,z]),b.local(fore,[x,-(t-128.061),z]),ramp(t,109,146));
   };
   function cuff(t1,t2,relief,key,mat=cloth,n=6){
     const y=(u,v)=>mix(t1,t2,v);
     b.patch(32,n,(u,v)=>vertex(y(u,v),u*360,typeof relief==='number'?relief:relief(u,v)),
       key,(p,u,v)=>blendArm(p,u,v,y(u,v)),mat,{loop:true,zone:1});
   }
   const height=v=>mix(-25,258,v);
   b.patch(32,64,(u,v)=>vertex(height(v),360*u),
     (p,u,v)=>bell((height(v)-128)/16)*Math.max(0,-cos(PI*2*u))>.76?0xffcab5:'skin',
     (p,u,v)=>blendArm(p,u,v,height(v)),skin,{loop:true,zone:4,
       shade:(p,u,v)=>1-.135*bell((height(v)-126)/12)-.15*bell((height(v)-248)/11)-.25*bell((height(v)-58)/22)*Math.max(0,-s*sin(u*2*PI))});
   if(s>0){
     cuff(57,87,1.34,'deep');
     cuff(59,85,(u,v)=>2.1+.3*sin(PI*v),'ocean');
     for(const y of [58,84])cuff(y,y+1.45,2.1,'thread');
     // Ocean-band motif echoes the crest on the side panel.
     b.patch(40,3,(u,v)=>vertex(69+4.5*sin(PI*3*u)+6*v,-53+200*u,2.91),'foam',upper,cloth,{zone:1});
     for(let j=0;j<5;j++){
       const y=214+j*6;
       cuff(y-1,y+8,(u,v)=>2.86+1.4*sin(PI*v),'bags',cloth,3);
       cuff(y-.5,y+1,3.53,'sand',cloth,1);
     }
   }else{
     // Articulated forearm shell with rounded bronze bezel, turquoise bar,
     // buckles and two straps following the local forearm roll guides.
     const armor=[[142,1.81],[148,5],[157,7],[168,8.7],[195,8.2],[216,6.74],[225,4],[239,4.1]];
     const r=t=>at(armor,t)[0];
     cuff(142,239,(u,v)=>r(mix(142,239,v)),'ochre',metal,28);
     cuff(145,227,(u,v)=>r(mix(145,227,v))+.4,'bib',metal,28);
     for(const t of [151,187,222,240]){
       cuff(t-3,t+9,(u,v)=>r(t)+2,'black',leather);
       cuff(t-2,t+8,(u,v)=>r(t)+2.7,'tar',leather);
       const h=t+3;
       for(const [w,z,col] of [[16,3,'silver'],[12,4,'steel'],[7,5,'tar']]){
         b.patch(6,4,(u,v)=>vertex(h+(v-.5)*w,54+(u-.5)*32,r(t)+z),col,
           (p,u,v)=>blendArm(p,u,v,h+(v-.5)*w),metal,{zone:1});
       }
     }
     for(const [gap,left,right,key,top,bottom] of [
       [4,-107,26,'bronze',153,220],[5.5,-100,21,'gold',155,218],[6.2,-56,-24,'tar',160,206],
       [7.36,-50,-30,'aqua',163,203],[8.12,-48,-43,'white',164,201],[5.85,-87,6,'bibHi',151,158]]){
       b.patch(16,16,(u,v)=>{
         const t=mix(top,bottom,v),a=mix(left,right,u);
         return vertex(t,a,r(t)+gap);
       },key,(p,u,v)=>blendArm(p,u,v,mix(top,bottom,v)),metal,{zone:1});
     }
   }
   cuff(241,255,3.7,'tar',leather);
   cuff(242,245,4.08,s<0?'gold':'steel',leather);
   cuff(254,259,3.22,'black',leather);
 }
}
