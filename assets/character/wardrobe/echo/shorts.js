import {at,ramp,mix,stretch,D,tau,bell,offset,blend,colour as C,
 satin,vinyl,metal,neon,rubber,darkMetal,piping,loop,ring,frame,chain,disc} from './atelier.js';
import {leg,sideName} from './body.js';
import {dial} from './audio.js';
const {sin,cos,PI,abs}=Math;
const profile=[
 [355,49.7,-33,73.8],[365,53.6,-35.6,75.2],[380,60.6,-39.3,75.6],
 [398,68.3,-43.3,74.4],[411,74.3,-47.5,73],[423,78.9,-51,72.1],
 [438,82.3,-54.3,70.2],[452,83.5,-53,68.3],[466,84.6,-49.4,65.9],[483,83,-44,61.5]
];
export function waist(y,a,h=0){
 const [r,back,front]=at(profile,y);
 return [(r+h)*stretch(sin(a),.948),y,.5*(front+back)+(.5*(front-back)+h)*stretch(cos(a),.938)];
}
const upper=y=>1-ramp(y,406,477);
function panelWeight(s,p){
 const w=upper(p[1]),x=p[0],j=sideName(s);
 const inside=(1-ramp(abs(x),0,30))*.45*(1-ramp(p[1],449,476));
 return {Hips:w,[j+'UpperLeg']:(1-w)*(1-inside),[sideName(-s)+'UpperLeg']:(1-w)*inside};
}
function panel(s,u,y,h=0){
 const a=PI*u;
 const bend=.78*bell((y-460+11*sin(a))/2.8)+1.2*bell((y-453+8*sin(a))/3.2)+
   .95*bell((y-467+7*sin(a)-4*cos(a))/2.27)+.53*sin(8*a+.18*y);
 const tension=sin(a)*bend*ramp(y,426,449);
 const sleeve=waist(y,a*s,1.57+h+tension);
 const cuff=leg(s,y,s*(2*a-PI*.5),h+3.61+1.1*abs(cos(2*a))+tension);
 // Both panels coincide down the fly and meet on the inseam. The y
 // coordinate of the split is shared for the front and rear seams.
 const weight=ramp(y,423+14*cos(a)**2,467+5*cos(a)**2);
 const p=blend(sleeve,cuff,weight);
 const centre=bell(sin(a)/.226);
 p[0]=mix(p[0],s*(.54+1.66*ramp(y,470,479)),centre*ramp(y,462,474));
 p[2]-=1.65*bell((u-.733)/.13)*ramp(y,420,470);
 return p;
}
const hem=u=>480.4-8.6*sin(PI*u)**2;
export function shorts(b){
 for(const s of [-1,1]){
   const weights=p=>panelWeight(s,p);
   for(const back of [false,true]){
     const cut=(u,v)=>{
       const t=.5*u+(back?.5:0);
       const y=mix(383-5.6*abs(sin(t*PI)),hem(t),v);
       return panel(s,t,y);
     };
     b.patch(22,27,cut,C.vinyl,weights,vinyl,{flip:s<0,zone:3,
       chart:([x,y])=>back?[326.5-x,487+y-350]:[106.5+x,487+y-350],
       ao:([x,y],u,v)=>.35*bell((y-410)/15)+.41*bell(x/12)+.18*bell((v-.981)/.057),
       shade:([x,y,z])=>.93-.19*bell((y-464)/4)-.18*bell((z-4)/15)
     });
   }
   for(const [dy,h,r,key,mat] of [[0,.31,1.28,C.black,rubber],[-2.3,.61,.58,C.trim,vinyl],[-9.5,.63,.68,C.black,rubber]]){
     piping(b,46,t=>panel(s,t,hem(t)+dy,h),weights,r,mat,key);
   }
   piping(b,29,t=>panel(s,.002,388+t*82,.18),weights,.98,rubber,C.black);
   piping(b,29,t=>panel(s,.991,389+t*77,.18),weights,.94,rubber,C.black);
   piping(b,21,t=>panel(s,.51,415+t*56,.09),weights,.83,satin,C.black);
   piping(b,15,t=>panel(s,.242+.199*t,409+33*t,.7),weights,1.16,rubber,C.black);
   piping(b,16,t=>panel(s,.252+.19*t,407+32*t,.8),weights,.59,vinyl,C.trim);
 }
 // Bridge the fly and saddle seams with the same two leg weights as the
 // panels. A one-bone fly would project past the leg on a rolling pose.
 for(const edge of [0,1]){
   const bridge=(u,v)=>{
     const y=381+99.4*v;
     const p=blend(panel(-1,edge,y),panel(1,edge,y),u);
     p[2]+=(edge?1:-1)*.64*sin(PI*u);return p;
   };
   b.patch(5,26,bridge,C.black,(p,u)=>{
     const h=upper(p[1]),k=mix(.5,u,ramp(p[1],449,476));
     return {Hips:h,RightUpperLeg:(1-h)*(1-k),LeftUpperLeg:(1-h)*k};
   },rubber,{zone:3,flip:edge===1});
 }
 const fly=(u,v)=>panel(1,.013*u,390+56*v,.56);
 b.patch(4,16,fly,C.strap,p=>panelWeight(1,p),satin,{zone:3});
 piping(b,18,t=>fly(1,t),p=>panelWeight(1,p),.67,metal,C.slate);
}
function belt(a,v,over,h=0){
 const rise=over?15.1:-19.2;
 const y=(over?403.4:394.6)+rise*sin(a)+2.8*cos(2*a)-3.3*cos(a)+(v-.5)*(over?21.1:21.4);
 return waist(y,a,(over?6.68:3.8)+h+.72*sin(v*PI));
}
const hip='Hips';
function hardware(b,a,over,kind){
 const centre=belt(a,.5,over,1.3);
 const buckle=frame(centre,a/D,3.1,(over?15:-15.4)*cos(a));
 if(kind==='eyelet'){
   disc(b,buckle,[0,0,0],3.23,3.23,.86,C.edge,hip,rubber,12);
   ring(b,buckle,[0,0,.51],3.16,3.16,.91,C.silver,hip,metal,1,12);
 }else{
   const w=kind==='big'?18.8:5.2;
   if(kind==='big'){
     b.pad(buckle,[0,.5,.13],[20.7,13.2,1.8],C.black,hip,rubber,.14,3,16);
     b.pad(buckle,[0,.1,1.66],[16.4,10.1,1.01],C.strap,hip,vinyl,.17,3,16);
     loop(b,buckle,[0,0,2.3],w,12.5,2.35,hip,.164);
     b.pad(buckle,[-12.7,.3,3.55],[6.6,1.31,1.15],C.chrome,hip,metal,.35,3,10);
     b.pad(buckle,[-2.1,.3,2.63],[1.29,10.2,1.16],C.gun,hip,metal,.22,3,10);
   }else{
     loop(b,buckle,[0,.31,.49],w,11.47,1.62,hip,.23);
     b.pad(buckle,[0,.3,2.21],[3.71,8.65,1.3],C.black,hip,vinyl,.23,3,10);
   }
 }
}
export function belts(b){
 for(const over of [false,true]){
   const strip=(u,v,h=0)=>belt(tau*u,v,over,h);
   b.patch(84,6,(u,v)=>strip(u,v),C.strap,hip,vinyl,{loop:true,zone:3,
     ao:(p,u,v)=>.39*bell((v-.98)/.19)+.24*bell(v/.1),
     shade:(p,u,v)=>.87+.18*sin(23*u+.19*v)
   });
   for(const v of [0,1]){
     piping(b,84,t=>strip(t,v,.19),hip,1.12,rubber,C.black);
     piping(b,84,t=>strip(t,v,.82),hip,.49,satin,C.slate);
   }
   const eyelets=over?[-66,-49,-24,30,46,62,104,125,146,167,184,201,218,236,278]:
     [18,34,51,68,124,141,159,201,217,248,266,289];
   for(const deg of eyelets)hardware(b,deg*D,over,'eyelet');
 }
 for(const a of [-34,86,149,221,-66])hardware(b,a*D,true,'small');
 hardware(b,5*D,true,'big');
}
export function bag(b){
 const base=frame([97.2,459,24.6],55.5,-2,8.9);
 const capsule=frame([86.5,461,3.8],89.4,-2.1,4);
 b.pad(capsule,[0,0,0],[39.1,31.3,13.3],C.black,hip,rubber,.7,3,24);
 b.pad(capsule,[0,0,4.2],[39.1,32.1,8.12],C.smoke,hip,darkMetal,.66,3,24);
 loop(b,capsule,[0,-29.5,7.5],25.3,4.28,1.1,hip,.43);
 // Rigid to the hips. The two chains and printed fabric tag receive their
 // own response below, keeping the lugs hard under a fast acceleration.
 const buckle=frame([82.7,414.5,34],33,-1,-28);
 loop(b,buckle,[0,0,0],10.2,12,1.82,hip,.84);
 b.pad(buckle,[0,9,0],[5.5,6.8,4.5],C.black,hip,vinyl,.36,3,12);
 b.pad(buckle,[0,-12,1],[6.8,7.7,3.67],C.smoke,hip,darkMetal,.22,3,12);
 dial(b,base,hip,32.7,14.9,true);
 const rear=frame([97.2,464,-16.5],124.5,-2,-8.9);
 dial(b,rear,hip,32.4,14.8,true);
 loop(b,base,[0,35,1],5.41,6.62,1.31,hip,.87);
 loop(b,base,[0,46,1.35],5.82,6.84,1.48,hip,.78);
 const tagStart=b.count,streamers=[];
 const end=base([.6,55,6.3]);
 for(const behind of [true,false]){
   const tag=(u,v,h=0)=>{
   const len=behind?59:87;
     const dx=(u-.5)*(behind?10.2:11.42);
     return offset(end,[dx+7+3.4*sin(PI*v*.82)+(behind?-8:0),v*(len-dx)+.5*u,
       (behind?-5.4:2.45)+h+1.46*sin(5*v)-dx*.47]);
   };
   const start=b.count;
   b.patch(5,19,(u,v)=>tag(u,v),behind?C.strap:C.acid,hip,behind?satin:neon,{zone:3});
   for(const u of [0,1])piping(b,18,v=>tag(u,v),hip,.81,satin,C.black);
   for(const v of [0,1])piping(b,4,u=>tag(u,v),hip,.77,satin,C.black);
   if(!behind)for(let j=0;j<20;j++){
     const t=.15+j*.035;
     b.patch(2,1,(u,v)=>tag(.13+u*(.46+.22*sin(j*11)**2),t+v*.009,.33),C.moss,hip,satin,{zone:3});
   }
   streamers.push({start,from:start,to:b.count,cols:6,rows:20,maxDistance:behind?.057:.082});
 }
 const tagEnd=b.count;
 // A long curved loop under the bag. The paths meet at the ring below it.
 const anchor=base([0,47,2]);
 const a=[53,419,-46],bend=[102,525,-2];
 loop(b,frame(a,127,0,12),[0,0,0],7.46,10.44,1.43,hip,.71);
 const cStart=b.count;
 chain(b,t=>{
   const p=blend(a,bend,t);
   p[0]+=5.17*sin(t*PI);p[1]+=20*sin(PI*t);p[2]-=25*sin(PI*t);
   return p;
 },hip,14);
 chain(b,t=>{
   const p=blend([72,474,52],anchor,t);
   p[1]+=33.1*sin(PI*t);p[2]+=10.6*sin(PI*t);return p;
 },hip,10);
 chain(b,t=>blend(bend,anchor,t),hip,3);
 const cEnd=b.count;
 return {tag:[tagStart,tagEnd],chain:[cStart,cEnd],streamers};
}
