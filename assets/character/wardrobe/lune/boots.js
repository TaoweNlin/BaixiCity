import {profile,fade,mix,signed,ring,night,pearl,silver,platinum,line,shade} from './pattern.js';
const {abs,sin,cos,PI}=Math;
// Original boot pattern. The heel, arched waist, toe box and outsole
// meet at matching contour lines rather than extending a sneaker model.
const shaft=profile([
 [688,49,27.3,-41,23],[698,50,29.2,-45,22],[711,51,30.1,-48,20],
 [733,51,29.2,-51,18],[749,51,28.1,-51,16],[781,51,22,-46,10],
 [810,51,18.6,-40,6],[838,51,16.2,-36,5],[852,51,15.9,-35,5],
 [859,51,17.4,-38,8],[865,51,16,-36,6],[873,51,18.2,-39,10],
 [879,51,17.3,-42,13],[895,52,18.2,-44,22],[910,52,19,-48,31],[925,52,20,-49,40]
]);
const foot=profile([
 [-49,3,911,930],[-47,10,905,931],[-44,15,895,931],[-39,18.6,880,932],
 [-34,19.5,876,932],[-26,20.2,873,933],[-16,20.7,871,936],[-6,20.6,876,943],
 [4,20.3,882,951],[11,20.4,890,955],[21,21.7,898,958],[34,23.5,913,958],
 [46,24.6,920,958],[60,25.3,925,958],[71,23.3,932,958],[78,17.8,939,958],
 [81,11,944,958],[82,.09,951.2,951.4]
]);
export function boots(b,s){
 const side=s<0?'Right':'Left',ankle=side+'Foot',knee=side+'LowerLeg';
 const over=(a,v,gap=0)=>{
   const [cx,r,bk,fr]=shaft(v),c=cos(a);
   return [s*(cx+(r+gap)*sin(a)),v,(bk+fr)*.5+(.5*(fr-bk)+gap)*c];
 };
 const follow=p=>{
   const k=fade((p[1]-843)/47);
   return {[knee]:1-k,[ankle]:k};
 };
 const lip=a=>694+26*Math.max(0,1-1.35*abs(sin(a)))*Math.max(0,cos(a))-3*sin(a)+5*Math.max(0,-cos(a));
 b.weave(40,47,(u,v)=>{
   const a=ring(u),y=mix(lip(a),906,v);
   return over(a,y);
 },night,follow,s<0);
 b.weave(48,5,(u,v)=>{
   const a=ring(u),y=lip(a)-2+7*v;
   return over(a,y,.74+1.56*sin(PI*v));
 },silver,knee,s<0);
 b.tube(48,t=>over(ring(t),lip(ring(t))-2,.83),.76,platinum,knee);
 // Scallop curling down each outside calf. The rim and fine bright
 // edges follow the same profile at the ankle crease.
 for(const back of [false,true]){
   const curve=profile([[0,-.1,.1],[.15,.09,.29],[.29,.44,.41],[.4,.55,.23],[.53,.44,.028],[.77,.17,0],[1,.11,0]]);
   const ornament=(u,v,extra=0)=>{
     const [a,w]=curve(v);
     const theta=a+(u-.5)*w;
     return over(back?PI-theta:theta,mix(715,859,v),1.8+extra+.85*sin(u*PI));
   };
   b.weave(7,30,ornament,(u,v)=>[2,v<.44?0x93ebea:0xd9deec,1,.68+.32*u],follow,(s<0)!==back,'inlay');
   for(let j=0;j<=1;j++)b.tube(32,t=>ornament(j,t,.15),t=>.95-.5*t,silver,follow);
   for(const [y,a,r] of [[730,.31,4.1],[744,.5,2.5],[778,.11,2.9]]){
     const q=over(back?PI-a:a,y,3);
     b.bead(q,r,pearl,knee);
   }
 }
 const top=(z,u,gap=0)=>{
   const [radius,y0,y1]=foot(z);
   const a=ring(u),x=signed(sin(a),.83),y=signed(cos(a),.71);
   return [s*(52+(radius+gap)*x),mix(y0-gap,y1+gap,.5-.5*y),z];
 };
 // Loft around the longitudinal axis. A flat sole insert closes the
 // two forward support areas while leaving room for the arch.
 b.weave(40,52,(u,v)=>top(mix(-49,82,v),u),night,ankle,s>0);
 b.weave(32,20,(u,v)=>{
   const from=40+13*cos(ring(u));
   const q=top(mix(from,82,v),u,1.1*(1-fade((v-.92)/.08)));q[2]+=.68*v;
   return q;
 },silver,ankle,s>0);
 b.tube(32,t=>top(40+13*cos(ring(t)),t,1.5),.97,platinum,ankle);
 const counter=(u,v)=>{
   const [x,y,z]=top(mix(-49,-24+5*cos(ring(u)),v),u,1.18);
   return [x,y-6*Math.max(0,cos(ring(u)))*(1-v),z-1.54*(1-v)];
 };
 b.weave(36,12,counter,platinum,ankle,s>0);
 // Turn the silver heel counter back to a rounded spine. This closes
 // the rear section without relying on the shaft to hide a seam.
 b.weave(36,5,(u,v)=>{
   const [x,y,z]=counter(u,0);
   return [mix(x,s*52,v),mix(y,917,v),z-v*.54];
 },platinum,ankle,s<0,'inlay');
 const last=(a,t,offset=0)=>{
   const k=1-.18*sin(t*PI)-.06*t;
   const z=-31+(15.7*k+offset)*signed(cos(a),.73)+1.2*t;
   const x=(16.4*k+offset)*signed(sin(a),.87);
   return [s*(52+x),mix(924,961.5,t),z];
 };
 b.weave(36,12,(u,v)=>last(ring(u),v),silver,ankle,s<0);
 b.weave(36,3,(u,v)=>last(ring(u),mix(.89,1,v),.23),line,ankle,s<0);
 b.weave(36,2,(u,v)=>{
   const [x,y,z]=last(ring(u),1);
   return [mix(x,s*52,v),y,mix(z,-29.8,v)];
 },shade,ankle,s<0);
 // A curved silver welt follows the arch until the padded toe support.
 const sole=(a,t,offset=0)=>{
   const z=17.5+signed(cos(a),.84)*64.9;
   const [r,,under]=foot(z);
   const width=Math.min(1,Math.abs(sin(a))*3);
   const rubber=fade((z+6)/27);
   const y=under-4.4+mix(6,7.8,rubber)*t;
   return [s*(52+(r*.89+offset)*Math.sign(sin(a))*width),y,z];
 };
 b.weave(72,4,(u,v)=>sole(ring(u),v),platinum,ankle,s<0);
 b.weave(72,3,(u,v)=>sole(ring(u),mix(.59,1,v),.28),line,ankle,s<0);
 b.weave(72,2,(u,v)=>{
   const [x,y,z]=sole(ring(u),1);
   return [mix(x,s*52,v),y,z];
 },shade,ankle,s<0);
 // Enamel wave along the outside instep.
 b.weave(4,24,(u,v)=>{
   const y=mix(851,943,v),path=profileStroke(y);
   const [cx,r]=shaft(y);
   const z=path[0]+(u-.5)*path[1];
   const w=52+foot(z)[0]+1.9;
   return [s*mix(cx+r+1.6,w,fade((y-873)/16)),y,z];
 },[2,0x85e3e7],follow,s<0,'inlay');
}
const profileStroke=profile([[850,-18,.12],[874,-25,3],[890,-22,5],[910,-4,9],[927,17,8],[943,24,1]]);
