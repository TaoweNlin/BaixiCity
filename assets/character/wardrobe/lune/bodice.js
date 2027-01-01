import {D,mix,profile,signed,ring,upper,fade,blend,bez,ink,pearl,skin,opal,silver,platinum} from './pattern.js';
import {Color} from 'three';
const {sin,cos,abs,PI,exp}=Math;
// Measurements use the centre line of front and back drawings and the
// depth of the corresponding profile. The neck stays on Qinglan's rig.
const slice=profile([
 [180,21,-15,34],[185,22,-17,33],[197,23,-18,31],[202,25,-18,34],
 [207,39,-21,42],[212,56,-24,47],[218,65,-27,51],[226,67,-28,55],
 [237,65,-31,65],[247,63,-34,74],[258,62,-35,82],[269,61,-33,88],
 [278,60,-31,88],[291,57,-26,84],[303,54,-24,77],[315,51,-24,73],
 [328,46,-24,71],[342,43,-25,70],[350,43,-27,70],[359,47,-31,72],
 [369,54,-34,76],[382,60,-36,76],[398,65,-38,76],[417,72,-43,73],
 [437,78,-48,70],[454,80,-48,66],[467,67,-44,58],[478,42,-31,45],[482,18,-18,34]]);
const angleAt=(x,y)=>{
 const q=Math.max(-.998,Math.min(.998,x/slice(y)[0]));
 return Math.asin(signed(q,1/.89))/D;
};
function shell(a,y,relief=0){
 const [r,back,front]=slice(y),u=a*D,c=cos(u),s=sin(u);
 const x=(r+relief)*signed(s,.89);
 const rise=exp(-(((y-275)/23)**2))*Math.max(0,c);
 const seam=rise*(3*exp(-(((abs(x)-32)/18)**2))-1.8*exp(-((x/11)**2)));
 const tip=relief>=0?fade((y-347)/47)*(1-fade((y-417)/12))*Math.max(0,c)**3:0;
 const z=(front+back)*.5+(relief+(front-back)*.5)*signed(c,.91)+seam+11*tip;
 return [x,y,z];
}
const on=(x,y,z=0,back=false)=>shell((back?180:0)+(back?-1:1)*angleAt(x,y),y,z);
const frontWidth=profile([[199,90],[205,47],[211,35],[222,28],[235,33],[245,43],[257,53],[271,72],[281,89],[287,96]]);
const backWidth=profile([[199,90],[205,47],[212,35],[225,31],[245,35],[265,56],[282,85],[287,96]]);

export function armhole(a,s){
 const rear=cos(a)<0,y=198+44*(1-sin(a));
 const angle=(rear?180-backWidth(y)[0]:frontWidth(y)[0]);
 return shell(s*angle,y,-.22);
}
function moon(b,center,r,bone,tilt=-.22){
 const [x,y,z]=center;
 const clip=bone==='Head';
 // Rounded cross-section, tapering to a pair of points at the open end.
 b.weave(12,46,(u,v)=>{
   const a=.16*PI+v*1.57*PI+tilt;
   const q=(.014+.252*sin(PI*v)**.64)*r,h=ring(u);
   const size=r-q+q*cos(h),dx=size*cos(a),dy=size*sin(a);
   const slope=clip?-.96*dx-.07*dy:-.36*dx+.65*dy;
   return [x+dx,y+dy,z+slope+q*.95*sin(h)];
 },(u,v)=>[1,0xf5eced,1,.7+.35*sin(PI*v)+.2*cos(3*ring(u))],bone,false,'inlay');
}
function sash(b){
 // Four separate shell folds, all gathered into the left collar clasp.
 // Each curve is the edge of a raised, curved silk petal.
 const curves=[
  [[38,222],[9,235],[-37,230],[-59,267]],
  [[39,224],[1,249],[-48,250],[-61,287]],
  [[38,226],[6,263],[-45,270],[-55,307]],
  [[37,227],[6,270],[-30,281],[-47,321]],
  [[36,227],[25,304],[-27,297],[-47,321]]
 ];
 const colors=[0xe6efff,0xc6e8f9,0xa9ecf1,0x85e8ec];
 const shade=new Color(0x8c95be);
 for(let j=0;j<4;j++){
   const edge=(v,t)=>{
     const [x,y]=blend(bez(...curves[j],t),bez(...curves[j+1],t),v);
     return on(x,y,2.4+j*.65+sin(v*PI)*3.5*sin(PI*t));
   };
   const top=new Color(colors[j]);
   b.weave(7,28,(u,v)=>edge(u,v),(u,v)=>[2,top.clone().lerp(shade,.48*(1-u)+.27*fade((v-.76)/.24)),1,.89+.2*sin(u*PI)],upper,false,'inlay');
   b.tube(32,t=>edge(1,t),t=>.38+.58*sin(PI*t),silver,upper);
 }
 b.tube(28,t=>on(...bez(...curves[0],t),3.2),.86,silver,upper);
 // Layered shoulder fluting folds back over the collarbone.
 for(let j=0;j<4;j++){
   const p=t=>bez([29+j*9,200+j*5,14],[32+j*10,193+j*6,36],[30+j*6,208+j*4,47],[34+j*1.6,227,51],t);
   b.weave(7,14,(u,v)=>{
     const [x,y,z]=p(v),w=(u-.5)*(11-6*v);
     return [x+w,y+w*.4,z+sin(u*PI)*2];
   },[2,[0xb0b7d9,0xd4d8ef,0xdce6fa,0xe8f9fa][j]],'Chest',false,'inlay');
   b.tube(14,t=>{const [x,y,z]=p(t);return [x+4-2*t,y+1,z+1]},.8,silver);
 }
 const q=[35.6,225.4,60];
 moon(b,q,15.6,'Chest',-.69);
 const [x,y,z]=q;
 b.tube(10,t=>on(35,241+16*t,9),1.5,silver);
 b.bead([x,y+17,z+12],3.3,pearl,'Chest');
 const drop=on(35,259,8);
 const outline=v=>.32+.96*v;
 b.bead(drop,[8.5,14,7],platinum,'Chest','inlay',18,outline);
 b.bead([drop[0],drop[1],drop[2]+4],[6.4,11,6],opal,'Chest','inlay',18,outline);
}
export function bodice(b){
 const paint=(u,v,q)=>[0,0x353958,1,.84+.17*fade((q[1]-249)/45)+.05*cos(8*PI*u)];
 const neckline=(a,v)=>181+v*21+5*(1-v)*cos(a*D)**2;
 b.weave(54,8,(u,v)=>shell(360*u,neckline(360*u,v),.75),ink,'Chest');
 b.tube(58,t=>shell(t*360,neckline(t*360,0),1),1.02,silver);
 // Bare shoulder bridges. Halter panels and open armholes are actual
 // pieces sharing the same skeletal transfer around the ribcage.
 b.weave(48,18,(u,v)=>shell(360*u,mix(201,288,v),-4),skin,upper,false,'inlay');
 for(const rear of [false,true]){
   const at=(u,t)=>{
     const y=mix(201,287,t),width=(rear?backWidth:frontWidth)(y)[0];
     return shell((rear?180:0)+(u*2-1)*width,y,1.15);
   };
   b.weave(40,24,at,paint,upper,false,'inlay');
   for(const s of [0,1])b.tube(30,t=>at(s,t),1.28,silver,upper);
 }
 // Tailored waist ends in an elongated silver point. The underskirt
 // continues underneath the draped shell even with the hips fully flexed.
 const hem=a=>368+47*(1-Math.min(1,Math.abs(Math.sin(a*D))*1.5))**1.44*Math.max(0,cos(a*D))+8*Math.max(0,-cos(a*D));
 b.weave(72,40,(u,t)=>shell(u*360,mix(285,hem(u*360),t),1.4),paint,upper);
 b.weave(60,21,(u,t)=>shell(u*360,mix(354,482,t),-10+5*fade((t-.56)/.32)),ink,upper);
 b.weave(60,5,(u,t)=>{
   const [x,y,z]=shell(u*360,482,-5);
   return [x*(1-t),y+t*7,z*(1-t)];
 },ink,'Hips');
 b.tube(82,u=>shell(360*u,hem(360*u),2),1.65,silver,upper);
 function seam(points,width=1,rear=false,depth=2.5){
   const curve=profile(points);
   const path=t=>{
     const y=mix(points[0][0],points.at(-1)[0],t);
     return on(curve(y)[0],y,depth,rear);
   };
   b.tube(Math.max(12,Math.ceil((points.at(-1)[0]-points[0][0])/3)),path,width,silver,upper);
 }
 for(const s of [-1,1]){
   seam([[184,18*s],[192,7*s],[200,2*s],[214,1*s]],1.15,false,2);
   seam([[193,19*s],[199,12*s],[209,3*s],[215,0]],.85);
   seam([[218,2*s],[226,9*s],[234,21*s],[241,26*s]],.82);
   seam([[266,37*s],[282,33*s],[300,25*s],[327,13*s],[352,8*s],[404,.5*s]],1.13);
   seam([[270,60*s],[291,53*s],[307,41*s],[335,23*s],[366,9*s],[406,.6*s]],1.4);
   seam([[345,43*s],[351,33*s],[366,20*s],[398,3*s]],.88);
   seam([[245,0],[269,4*s],[289,15*s],[303,24*s]],1.13,true);
   seam([[259,46*s],[279,36*s],[304,24*s],[344,15*s],[373,9*s]],1.12,true);
   seam([[276,57*s],[310,39*s],[344,25*s],[368,21*s]],1.44,true);
   seam([[343,43*s],[354,32*s],[365,22*s]],1.03,true);
 }
 b.bead(on(0,215,3),[2.3,5.8,2.2],silver,'Chest');
 sash(b);
 // A matching opal and ribbed fan frame the rear waist.
 for(let j=-5;j<=5;j++){
   const a=j*.266,h=43-abs(j)*1.55;
   const p=v=>{
     const x=sin(a)*h*(1-v),y=381-cos(a)*h*(1-v);
     return [x,y,on(x,y,4,true)[2]-6*v];
   };
   b.weave(7,12,(u,v)=>{
     const [x,y,z]=p(v),w=(u-.5)*(12-9*v);
     return [x+cos(a)*w,y+sin(a)*w,z-2*sin(PI*u)];
   },platinum,'Hips',true,'inlay');
   b.tube(12,p,t=>1.2-.4*t,silver,'Hips');
   b.bead(p(0),[4.9,5,2],silver,'Hips');
 }
 b.bead([0,384,-49],[15,22,8],silver,'Hips','inlay',18);
 b.bead([0,384,-55],[11,16,6],opal,'Hips','inlay',20);
 for(let j=0;j<16;j++){
   const a=j*PI/8;b.bead([13*sin(a),384+19*cos(a),-54],1.48,pearl,'Hips');
 }
 const head=[46,83,67];
 moon(b,head,15.5,'Head',-.66);
 const chain=t=>[48+5.3*t,97+t*19,66-8.4*t];
 b.tube(6,chain,.8,silver,'Head');
 for(const [v,r] of [[.14,2.3],[.51,2.9],[1,4]])b.bead(chain(v),[r,r*1.22,r],pearl,'Head');
}
