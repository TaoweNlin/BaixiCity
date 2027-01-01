import {tau,v3,at,mix,line,metal,leather,cloth,stretch,D} from './pattern.js';
const {PI,cos,sin,abs}=Math;

// Round mechanical bezels tilted to the surface of the fringe. A curved,
// vertex-graded lens picks up two broken glints and the brass retaining lip.
export function goggles(b){
 for(const s of [-1,1]){
   const n=v3(.271*s,.693,.673).normalize();
   const u=v3(1,0,0).addScaledVector(n,-n.x).normalize();
   const up=n.clone().cross(u);
   function frame([x,y,z]){
     const q=u.clone().multiplyScalar(x).addScaledVector(up,-y).addScaledVector(n,z);
     return [s*27.8+q.x,52.6-q.y,63.4+q.z];
   }
   const lens=(a,r,z)=>frame([r*sin(a),-r*.956*cos(a),z]);
   const rings=[
     [19,-12,'black'],[24,-10,'tar'],[25,-5,'black'],[25,0,'heel'],[24,1.35,'black'],
     [22.81,2.1,'bronze'],[22.66,5.6,'gold'],[21,6.02,'metal'],[21,7,'ink'],[19.56,8.2,'bibHi'],
     [17.6,8.68,'foam'],[16.48,7.31,'ochre'],[16.46,5.68,'deep'],[14.55,5.77,'ocean']
   ];
   for(let j=1;j<rings.length;j++){
     const [r1,z1]=rings[j-1],[r2,z2,key]=rings[j];
     b.patch(40,1,(a,v)=>lens(tau*a,mix(r1,r2,v),mix(z1,z2,v)),key==='metal'?'bronze':key,'Head',metal,
       {loop:true,shade:(p,a)=>.84+.185*cos(tau*a-.72*s)+.089*sin(2*tau*a)});
   }
   b.patch(40,10,(a,v)=>lens(tau*a,(1-v)*14.65,5.8+1.62*(1-(1-v)**2)),
     (p,a,v)=>cos(tau*a)*(1-v)>.46?0x137b99:0x5cdef7,'Head',metal,
     {loop:true,shade:(p,a,v)=>.92-.38*cos(tau*a)*(1-v)});
   for(const [a,y,rx,ry] of [[-5,-7,5,1.65],[2,-9,1.35,1.42],[7,8,4,.85]])
     b.pad(frame,[a,y,7.73],[rx,ry,.61],'white','Head',metal,.9,0,12);
   for(const a of [.13,2.13,4.13]){
     const p=[20.72*sin(a),-19.9*cos(a),7.38];
     b.pad(frame,p,[1.12,1.12,.72],'silver','Head',metal,.93,0,10);
   }
   const band=[[0,45,59,54],[.18,53,63,43],[.34,59.3,68,29],[.66,59,70,-3],[.88,51,73,-31],[1,40,83,-43]];
   const strap=(a,v,h=0)=>{
     const [x,y,z]=at(band,a);
     return [s*(x+h),y+(v-.5)*15,z];
   };
   b.patch(28,5,(u,v)=>strap(u,v),'tar','Head',leather,{flip:s<0});
   for(const v of [0,1])b.cord(line(26,u=>strap(u,v)),.96,'black','Head',leather);
   for(const [start,end,key,add] of [[.27,.44,'gold',1],[.3,.4,'tar',2],[.54,.57,'bronze',1]]){
     b.patch(6,6,(u,v)=>strap(mix(start,end,u),v*1.19-.08,add),key,'Head',metal,{flip:s<0});
   }
 }
 b.cord(line(18,u=>[mix(-11,11,u),50-4.1*sin(PI*u),72+2.4*sin(PI*u)]),5.86,'tar','Head',leather,0,12);
 b.cord(line(14,u=>[mix(-8,8,u),48-4.1*sin(PI*u),74+2.4*sin(PI*u)]),3.2,'gold','Head',metal,0,10);
}
export function boots(b){
 for(const s of [-1,1]){
   const side=s<0?'Right':'Left',foot=side+'Foot',leg=side+'LowerLeg';
   const arch=[[67,2.2,35.2,6,-23],[75,1.9,35.35,3,-24],[81,1.1,34,1.3,-24.8],
    [91,.41,31,0,-24.3],[99,-1,27.81,-2,-24],[105,-2,21.78,-4.61,-23.21],
    [108,-2.2,12.8,-10,-21.63],[109.5,-2.1,.01,-15,-16]];
   const bumper=(u,v,d=0)=>{
     const azimuth=(u-.5)*PI;
     const z=mix(69+9*abs(2*u-1),109.5,v);
     const [x,w,y,k]=at(arch,z);
     return b.local(foot,[(x+5.7)*s+(w+d)*stretch(sin(azimuth),.84),k+(y-k+d)*stretch(cos(azimuth),.74),z+.3*d]);
   };
   b.patch(30,18,(u,v)=>bumper(u,v),'gold',foot,leather,{zone:2,
     shade:(p,u,v)=>.74+.31*sin(PI*u)-.09*v});
   b.cord(line(23,u=>bumper(u,0)),1.47,'bronze',foot,leather,2);
   for(const edge of [0,1]){
     b.cord(line(23,v=>bumper(edge,v)),1.2,'bronze',foot,leather,2);
     b.cord(line(16,v=>bumper(edge?.89:.11,v)),.54,'bibHi',foot,metal,2);
   }
   for(const [lo,hi,x,y,key] of [[187,222,21,23,'tar'],[191,197,22,24,'ink'],[198,213,26.3,29.5,'boot'],[196,198,26.3,27.6,'heel'],[209,215,27,31,'ink']]){
     b.patch(32,4,(u,v)=>b.local(leg,[s*5+x*sin(u*tau),-mix(lo,hi,v),-4+y*cos(u*tau)]),
       key,leg,leather,{zone:2,loop:true});
   }
   const heel=([x,y,z])=>b.local(foot,[s*5.7+x,-y,z]);
   b.pad(heel,[0,-50,-28],[5.2,13.5,4],'gold',leg,leather,.23,2,12);
   b.pad(heel,[0,-46,-32],[7,6,2.8],'bronze',leg,leather,.3,2,12);
   b.pad(heel,[0,-45,26],[5.4,9,2.2],'gold',leg,leather,.23,2,12);
   for(const a of [-1,1]){
     b.pad(heel,[a*19,-29,24],[4,4,2],'gold',foot,metal,.64,2,12);
   }
   for(let j=0;j<8;j++){
     const a=(j+.5)*PI/8;
     b.patch(3,3,(u,v)=>b.local(foot,[s*5.7+30*cos(a)+4*(u-.5),-27.5-3.5*v,91+15.7*sin(a)]),'black',foot,leather,{zone:2});
   }
 }
}
