import * as T from 'three';
import {Batch,K,materials,hp,tau,pi,clamp} from './surface.js';

// Waterline is Y=0 in an individual boat. The marina has a dry origin
// on the promenade and keeps the walkable edge independent of the tide.
const SEA=-.86,NAVY=0x112a3b,PEARL=0xeeeadd,SALT=0xdbe4df,ICE=0xf6f4e9,
 CEDAR=0xab6844,COPPER=0xb67543,ORANGE=0xff5023,CORD=0xd3baa1,AQUA=0x237779;
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,marker,warm,front,rubber}=K;
const sides=[-1,1],lerp=(a,b,t)=>a+(b-a)*t;
const arc=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const pos=(x,y,z)=>({x,y,z});
const line=(b,a,d,r=.018,c=chrome,N=6)=>b.rod(a,d,r,c,N);
function peg(b,x,y,z,r,h,c,N=10){b.rod([x,y,z],[x,y+h,z],r,c,N)}
function pipe(b,p,r=.021,c=chrome,N=6){b.wire(p,r,c,N)}
function cleat(b,x,y,z,r=1,rot=0){
 const dz=Math.cos(rot)*.151*r,dx=Math.sin(rot)*.151*r;
 b.box(x,y+.017*r,z,.128*r,.035*r,.274*r,slate,0,[0,rot,0]);
 for(const s of sides)peg(b,x+s*dx*.47,y+.029*r,z+s*dz*.47,.027*r,.064*r,metal,7);
 line(b,[x-dx,y+.098*r,z-dz],[x+dx,y+.098*r,z+dz],.034*r,chrome,8)
}
function rescue(b,x,y,z,side=true,r=.286){
 const coord=(u,v,d=0)=>side?[x+d,y+v,z+u]:[x+u,y+v,z+d];
 const stages=(a,span,m,R,d=0)=>arc(m,t=>{
  const angle=a+span*t;return coord(R*Math.cos(angle),R*Math.sin(angle),d)
 });
 b.ring(x,y,z,r,.197*r,ORANGE,side?[0,hp,0]:[0,0,0],26,7);
 for(let i=0;i<4;i++){
  const a=i*hp+.36;
  pipe(b,stages(a-.175,.35,4,r),.211*r,ICE,7);
  pipe(b,arc(8,t=>{
   const R=r*(1.13+.251*Math.sin(t*pi)),q=a+t*hp;
   return coord(Math.cos(q)*R,Math.sin(q)*R)
  }),.0084,CORD,4)
 }
}
function fender(b,x,y,z,h=.685,r=.106){
 const s=Math.sign(x);
 line(b,[x,y-h*.44,z],[x,y+h*.44,z],r,ICE,11);
 for(const d of sides){
  line(b,[x,y+d*h*.41,z],[x,y+d*h*.5,z],r*1.045,NAVY,10);
  b.rod([x,y+d*h*.5,z],[x,y+d*h*.551,z],r*.981,PEARL,9,r*.59)
 }
 pipe(b,[[x,y+h*.54,z],[x,y+h*.841,z],[x-.145*s,y+h*.975,z]],.009,CORD,5)
}
function boards(b,x,top,z,w,d,step=.116,longitudinal=true,seed=0){
 const h=.042,span=longitudinal?w:d,n=Math.ceil(span/step),pitch=span/n;
 b.box(x,top-h*.5,z,w,h,d,0x603d32);
 const colors=[0xb57449,0xc88b5c,0xc58953,0xbc7952,0xd59463,0xb37549];
 for(let i=0;i<n;i++){
  const k=(i+.5)*pitch-span*.5,c=colors[(i*17+seed)%colors.length];
  const X=x+(longitudinal?k:0),Z=z+(longitudinal?0:k);
  const u=(longitudinal?pitch-.006:w)*.5,v=(longitudinal?d:pitch-.006)*.5;
  b.face([[X-u,top+.002,Z-v],[X-u,top+.002,Z+v],[X+u,top+.002,Z+v],[X+u,top+.002,Z-v]],c)
 }
}
// Cubic station interpolation. A monotone limiter keeps the sheer line
// fair through the bow without widening the vessel at the transom.
function sections(knots,n=3){
 const slope=(i,c)=>i<0||i>=knots.length-1?0:(knots[i+1][c]-knots[i][c])/(knots[i+1][0]-knots[i][0]);
 const tangent=(i,c)=>{
  const a=slope(i-1,c),d=slope(i,c);
  if(i===0)return d;if(i===knots.length-1)return a;
  return a*d>0?2*a*d/(a+d):0
 };
 const out=[];
 for(let i=0;i<knots.length-1;i++){
  const a=knots[i],b=knots[i+1],span=b[0]-a[0];
  for(let j=0;j<n;j++){
   const t=j/n,u=1-t;
   out.push(a.map((v,c)=>!c?lerp(v,b[c],t):v*u*u*(1+2*t)+b[c]*t*t*(3-2*t)+span*t*u*(u*tangent(i,c)-t*tangent(i+1,c))))
  }
 }
 out.push(knots.at(-1));return out
}
function shell(b,stations,mid=0,ferry=false){
 const rows=sections(stations,ferry?2:3),last=rows.length-1;
 const form=(i,s)=>{
  const [z,r,h]=rows[i],stem=Math.pow(i/last,5)*(ferry?.82:.604);
  return [[mid,-.61,z-stem],[mid+s*r*.513,-.491,z-stem*.93],[mid+s*r*.815,-.156,z-stem*.76],
   [mid+s*r*.868,.024,z-stem*.623],[mid+s*r*.892,h*.124,z-stem*.52],[mid+s*r*.94,h*.28,z-stem*.368],
   [mid+s*r*.98,h*.667,z-stem*.192],[mid+s*r*.993,h*.807,z-stem*.087],
   [mid+s*r*.998,h*.866,z-stem*.068],[mid+s*r,h*.956,z],[mid+s*r*.994,h,z]]
 };
 for(const s of sides){
  const p=rows.map((_,i)=>form(i,s));
  const strake=(lo,hi,t)=>b.grid(p.map(v=>v.slice(lo,hi+1)),t,s<0);
  strake(0,3,NAVY);strake(3,4,ferry?ORANGE:COPPER);strake(4,7,paint);
  strake(7,8,accent);strake(8,10,PEARL);
  pipe(b,p.map(v=>v[9]),ferry?.043:.029,NAVY);
  pipe(b,p.map(v=>v[10]),ferry?.028:.017,chrome);
  if(!ferry)pipe(b,p.map(v=>v[5]),.012,metal,5);
  const a=p[0],f=p[last];b.face(a,s>0?paint:paint);b.face(f,paint);
 }
 b.grid(rows.map(([z,r,h])=>[[mid-r*.994,h,z],[mid+r*.994,h,z]]),PEARL,true);
 return rows
}
function guard(b,points,H=.643,n=2,c=chrome,r=.019){
 for(const [x,y,z] of points)line(b,[x,y,z],[x,y+H,z],r,c);
 for(let j=0;j<n;j++){
  const h=H*(1-j*.42);
  pipe(b,points.map(([x,y,z])=>[x,y+h,z]),j===0?r*1.21:r*.682,c,6)
 }
}
// Padded seat with a rolled front edge and a piping strip. Axis +Z, rotation
// by 180° for the aft-facing lounge.
function bench(b,x,y,z,w,depth=.49,h=.51,forward=1,col=PEARL){
 const d=z-forward*depth*.415;
 b.box(x,y-.177,z,w-.049,.283,depth*.924,NAVY);
 b.box(x,y,z,w,.132,depth,col,.048);
 b.box(x,y+h*.442,d,w,.999*h,.115,col,.046,[-.13*forward,0,0]);
 const q=z+forward*depth*.494;
 line(b,[x-w*.436,y-.012,q],[x+w*.436,y-.012,q],.011,COPPER,6);
 b.box(x,y+h*.688,d+forward*.038,w*.939,.026,.026,0xbd8f63)
}
function aerial(b,y,z){
 b.box(0,y+.068,z,.449,.144,.313,NAVY,.033);
 peg(b,0,y+.133,z,.058,.709,rim);
 b.box(0,y+.329,z,.908,.115,.172,ICE,.046);
 b.box(0,y+.351,z+.084,.427,.028,.019,NAVY);
 for(const s of sides){
  line(b,[.052*s,y+.153,z],[.421*s,y+.153,z],.022,metal);
  peg(b,.406*s,y+.155,z,.042,.092,s>0?0xe64025:marker,8);
  line(b,[.168*s,y+.137,z],[.216*s,y+.824,z-.27],.009,NAVY,5)
 }
 peg(b,0,y+.833,z,.052,.091,warm)
}
function yachtShape(b,g,variant){
 const stations=[[-5.445,1.296,.887],[-5.287,1.546,.91],[-4.751,1.689,.951],[-3.256,1.771,1.001],
  [-1.038,1.799,1.084],[1.327,1.748,1.181],[3.126,1.504,1.273],[4.632,1.061,1.341],
  [5.721,.484,1.384],[6.188,.165,1.399],[6.312,.021,1.401]];
 const hull=shell(b,stations);
 // Stepped transom and aft teak bathing platform.
 b.loft([[-6.377,1.19,.15,.27,.048],[-6.301,1.381,.128,.296,.067],[-6.009,1.445,.127,.317,.054],[-5.321,1.49,.192,.321,.052]],PEARL,2);
 boards(b,0,.327,-5.905,2.654,.779,.076);
 b.box(0,.536,-5.479,2.445,.411,.164,NAVY,.051);
 b.endSign('cycle',0,.562,-5.567,.806,.238,-1,true);
 b.endSign('van',0,.817,-5.451,.541,.156,-1);
 for(const s of sides){
  for(let i=0;i<3;i++){
   const y=.421+.165*i,z=-5.749+.129*i;
   b.box(1.005*s,y,z,.528,.137,.247,ICE,.026);
   boards(b,1.005*s,y+.071,z,.493,.218,.061)
  }
  pipe(b,[[1.223*s,.382,-6.032],[1.294*s,.621,-5.72],[1.362*s,.919,-5.441],[1.414*s,.964,-5.201]],.025,chrome);
  cleat(b,s*1.384,.946,-4.915);
  cleat(b,s*1.481,1.045,-2.609);
  cleat(b,s*.754,1.347,4.711);
 }
 for(const x of [.476,.852])pipe(b,[[x,.344,-6.111],[x,.422,-6.302],[x,.377,-6.432],[x,.079,-6.451],[x,-.302,-6.439]],.019,chrome);
 for(const y of [.159,-.029,-.21])b.box(.663,y,-6.447,.39,.026,.076,metal);
 // Sun deck, aft lounge, back-to-back pilot chair.
 boards(b,0,1.025,-3.121,2.906,3.63,.129);
 bench(b,0,1.304,-4.392,1.928,.634,.394,1,variant?SALT:milk);
 bench(b,0,1.293,-2.028,1.562,.476,.481,-1,ICE);
 bench(b,.472,1.52,-1.516,.738,.44,.521,1,SALT);
 b.box(0,1.162,-4.898,1.78,.198,.887,PEARL,.056);
 b.box(0,1.332,-4.946,1.751,.207,.836,variant?0xb08066:CEDAR,.081);
 peg(b,0,1.061,-3.17,.061,.527,chrome);
 b.box(0,1.617,-3.17,1.072,.059,.55,COPPER,.027);
 for(const s of sides){
  b.box(.417*s,1.651,-3.17,.106,.011,.093,slate,.004);
  b.loft([[-4.869,.086,1.018,1.263,.047,s*1.402],[-4.229,.174,.941,1.392,.073,s*1.45],
   [-2.621,.151,.959,1.52,.091,s*1.497],[-1.058,.168,1.036,1.567,.086,s*1.533],
   [.703,.169,1.101,1.654,.059,s*1.445],[1.59,.14,1.174,1.577,.053,s*1.266]],PEARL,2);
  pipe(b,[[s*1.408,1.27,-4.8],[s*1.458,1.392,-4.22],[s*1.497,1.52,-2.621],[s*1.533,1.567,-1.058],[s*1.455,1.644,.692]],.026,COPPER);
  fender(b,1.85*s,.595,-2.16,.697,.116);fender(b,1.826*s,.691,1.416,.739,.121);
  const w=arc(10,u=>{
   const z=lerp(-2.613,1.439,u),x=(1.77+.021*Math.sin(pi*u)-.045*u)*s;
   return [[x,.451+.153*u,z],[x+.017*s,.681+.192*u,z]]
  });
  b.grid(w,NAVY,s<0);
  for(const j of [0,1])pipe(b,w.map(v=>v[j]),.015,chrome);
  for(const t of [0,2,6,9,10])line(b,w[t][0],w[t][1],.028,metal);
  const path=hull.filter((_,i)=>i%3===0&&i>=12).map(([z,r,h])=>[s*r*.918,h+.011,z]);
  guard(b,path,.457,2,chrome,.016);
 }
 // Foredeck hatch and the two-tone sun pad conform to the rising sheer.
 b.loft([[-1.603,1.292,1.04,1.427,.134],[.75,1.391,1.083,1.643,.153],
  [1.96,1.326,1.119,1.587,.108],[3.344,1.045,1.229,1.503,.077],[4.967,.529,1.318,1.443,.044]],PEARL,2);
 for(const s of sides){
  b.box(s*.441,1.606,2.893,.84,.119,1.798,variant?0xce9e79:0xce9365,.055,[.073,0,0]);
  b.box(s*.441,1.718,2.261,.759,.156,.446,ICE,.071,[.058,0,0]);
 }
 b.box(0,1.485,4.34,.653,.061,.608,NAVY,.026,[.081,0,0]);
 b.box(0,1.525,4.334,.559,.021,.524,0x4b7280,.008,[.081,0,0]);
 cleat(b,0,1.435,5.38,1.23,hp);
 peg(b,0,1.4,5.823,.083,.148,metal);
 line(b,[0,1.474,5.638],[0,1.476,6.231],.025,chrome);
 // Bowed wrap screen, divided panes and dark rubber rebate.
 const foot=[[-1.533,-2.788],[-1.512,-1.444],[-1.465,.148],[-1.268,1.183],[-.813,1.585],[0,1.667],[.813,1.585],[1.268,1.183],[1.465,.148],[1.512,-1.444],[1.533,-2.788]];
 const wind=foot.map(([x,z])=>{
  const p=clamp((z+2.788)/2.249,0,1);
  return [[x,1.493+.086*p,z],[x*.838,1.602+.821*p,z-.798*p]]
 });
 for(let i=0;i<wind.length-1;i++)g.face([wind[i][0],wind[i+1][0],wind[i+1][1],wind[i][1]],NAVY);
 for(let j=0;j<2;j++)pipe(b,wind.map(p=>p[j]),j===0?.042:.061,NAVY);
 for(const i of [1,3,5,7,9])line(b,...wind[i],i===5?.014:.036,metal);
 for(const s of sides){
  pipe(b,[[1.361*s,1.423,-2.698],[1.219*s,2.005,-2.056],[1.182*s,2.557,-1.71]],.094,NAVY,8);
  pipe(b,[[1.341*s,1.53,-2.656],[1.217*s,2.061,-2.076],[1.139*s,2.536,-1.716]],.039,chrome);
  line(b,[1.048*s,2.34,.472],[1.013*s,2.59,.431],.061,NAVY);
 }
 b.loft([[-2.652,1.033,2.513,2.616,.044],[-2.426,1.313,2.493,2.681,.089],
  [-1.312,1.422,2.496,2.759,.119],[.282,1.329,2.505,2.721,.088],[.892,1.081,2.489,2.631,.054]],ICE,3);
 b.box(0,2.51,-.491,2.229,.079,2.072,NAVY,.039);
 for(const s of sides)b.box(.903*s,2.46,-.52,.051,.022,1.832,warm);
 b.box(0,2.761,-1.259,1.354,.056,1.103,NAVY,.027);
 b.box(0,2.803,-1.252,1.254,.034,1.004,0x416174,.012);
 aerial(b,2.711,-.09);
 b.box(.434,1.699,-.534,.914,.402,.736,NAVY,.115);
 b.box(.453,1.89,-.773,.487,.195,.143,slate,.031);
 b.endSign('speed',.453,1.889,-.858,.446,.145,-1,true);
 b.ring(.446,1.798,-.981,.161,.018,chrome,[.49,0,0],21,5);
 for(let i=0;i<3;i++){
  const a=tau*i/3;line(b,[.446,1.798,-.981],[.446+.161*Math.cos(a),1.798+.142*Math.sin(a),-.981+.076*Math.sin(a)],.015,metal)
 }
 peg(b,-1.119,1.121,-5.212,.017,.91,chrome,7);
 b.face([[-1.119,2.001,-5.212],[-1.12,1.772,-5.211],[-1.342,1.849,-5.508]],ORANGE);
 rescue(b,1.394,1.078,-5.134,false,.218)
}

function ferryShape(b,g,variant,passengerDeck=false){
 const body=[[-9.924,1.119,1.265],[-9.568,1.296,1.306],[-8.646,1.377,1.341],
  [-3.234,1.4,1.359],[4.761,1.394,1.411],[7.112,1.309,1.587],[8.411,1.113,1.696],
  [9.671,.703,1.79],[10.593,.169,1.892],[10.744,.044,1.96]];
 for(const s of sides){
  const station=shell(b,body,s*1.822,true);
  const bow=station.filter((_,i)=>i>=9&&i%2===0).map(([z,w,h])=>[s*(1.821+w*.91),h,z]);
  guard(b,bow,.711,2,chrome,.026);
  for(const i of [-8.71,-6.98,5.12,6.352])fender(b,s*3.336,.673,i,.968,.164);
  b.box(1.82*s,.31,-10.027,1.867,.56,.421,black,.089);
  b.box(1.82*s,.525,-10.259,1.79,.057,.015,accent);
 }
 // One cross-deck links both narrow hulls. The bow gap stays open.
 b.loft([[-10.179,2.684,.831,1.29,.099],[-9.817,3.066,.793,1.366,.165],
  [-9.127,3.22,.822,1.424,.126],[5.434,3.222,.875,1.458,.179],
  [7.062,3.071,.924,1.564,.174],[8.122,2.786,1.11,1.654,.127],[8.795,2.35,1.44,1.739,.099]],PEARL,2);
 b.box(0,1.411,-1.25,5.962,.151,16.08,0x436069);
 if(passengerDeck)b.box(0,1.474,-.596,5.726,.113,14.914,K.vinyl);
 else b.box(0,1.67,-.596,5.726,.451,14.914,PEARL,.069);
 b.loft([[-8.71,2.673,3.493,3.62,.061],[-8.431,3.076,3.479,3.773,.111],
  [-6.31,3.183,3.481,3.787,.105],[5.461,3.173,3.48,3.74,.121],
  [6.513,3.007,3.521,3.739,.094],[7.273,2.616,3.518,3.675,.071]],paint,2);
 // Deep saloon glass and two banks of occupied-height seats, visible through
 // the side lights from the promenade.
 for(const s of sides){
  const x=s*2.823;
  b.box(s*2.924,2.021,-.614,.151,.62,14.65,PEARL);
  b.box(s*3.012,2.207,-.614,.043,.166,14.648,accent);
  b.box(s*2.886,3.396,-.642,.116,.201,14.714,NAVY);
  b.box(s*2.421,3.42,-.612,.138,.072,14.294,warm);
  for(let i=0;i<10;i++){
   const z=-7.812+1.426*i,next=z+1.426;
   const P=(q,t)=>[x+s*(1-t)*.106,2.283+1.078*t,q];
   if(i!==1&&i!==8)g.face([P(z,0),P(next,0),P(next,1),P(z,1)],NAVY);
   else{
    b.box(2.946*s,2.596,z+.694,.154,1.707,1.21,NAVY);
    b.box(3.03*s,2.731,z+.694,.016,.935,.925,0x355464);
    b.box(3.051*s,2.63,z+.694,.018,1.667,.079,rim);
    b.box(3.041*s,3.298,z+.694,.019,.031,1.151,marker)
   }
   line(b,P(z,0),P(z,1),.064,NAVY,7);
   if(!passengerDeck&&i!==1&&i!==8){
    const sx=1.756*s;
    b.box(sx,1.914,z+.671,1.51,.194,.58,0x326776);
    b.box(sx,2.207,z+.425,1.5,.826,.156,variant?0x42848a:0x437282);
    b.box(sx,2.602,z+.441,1.493,.152,.168,CORD)
   }
  }
  if(!passengerDeck)for(let j=0;j<9;j++)b.box(.768*s,2.075,-7.535+j*1.593,.045,2.022,.045,rim);
  // Saloon service stripe and forward navigation lamp.
  b.box(s*3.027,1.826,.467,.042,.562,4.626,paint);
  b.sideSign('city',s*3.054,1.824,.467,2.05,.427);
  b.sideSign('van',s*3.057,1.822,-1.079,.648,.257);
  b.box(s*3.107,3.587,-1.487,.101,.076,12.293,ICE);
  b.box(s*3.124,3.769,4.426,.161,.274,.489,NAVY,.059);
  b.box(s*3.205,3.783,4.426,.045,.112,.368,s>0?K.stop:marker);
  guard(b,arc(6,t=>[s*3.123,1.432,lerp(-9.06,4.773,t)]),.763,2,chrome,.022);
  for(const z of [-6.751,2.947])rescue(b,s*3.168,2.84,z,true,.259);
  const upper=arc(9,t=>[s*2.96,3.74,lerp(-8.087,1.523,t)]);
  guard(b,upper,.875,3,chrome,.023);
  b.box(s*2.719,3.883,-3.719,.123,.334,8.838,NAVY);
  b.box(s*2.801,3.974,-3.719,.029,.106,8.511,accent);
  // Balcony benches and inflatable cannisters.
  for(let i=0;i<5;i++){
   const z=-6.713+i*1.421;
   b.box(1.193*s,4.127,z,1.826,.096,.511,PEARL);
   b.box(1.193*s,4.344,z-.225,1.826,.511,.097,variant?AQUA:NAVY);
   b.box(1.193*s,4.599,z-.225,1.799,.054,.101,COPPER);
   for(const k of sides)peg(b,1.193*s+k*.456,3.716,z,.043,.39,metal,6)
  }
  for(const z of [-6.041,-2.136]){
   line(b,[s*2.431,4.146,z-.509],[s*2.431,4.146,z+.509],.194,ICE,10);
   for(const d of sides)line(b,[s*2.431,4.146,z-.023+d*.312],[s*2.431,4.146,z+.023+d*.312],.199,metal,10);
   rescue(b,s*2.981,4.357,z,true,.289)
  }
  for(const z of [-7.469,-4.104,-.901])line(b,[2.231*s,3.706,z],[2.184*s,5.512,z+.063],.058,chrome,8);
 }
 // Upper awning, very slightly crowned to follow the roof bows.
 b.loft([[-7.989,1.924,5.412,5.5,.043],[-7.679,2.44,5.391,5.604,.092],
  [-4.728,2.606,5.392,5.685,.114],[-.413,2.539,5.377,5.568,.086]],variant?AQUA:NAVY,2);
 for(const s of sides){
  pipe(b,[[2.211*s,5.453,-7.804],[2.511*s,5.466,-7.331],[2.629*s,5.463,-4.728],[2.565*s,5.442,-.453]],.044,accent);
  b.box(s*1.619,5.349,-4.104,.074,.036,6.122,warm);
 }
 // Bridge, angular front panes and chart consoles.
 b.loft([[-.798,2.405,3.543,4.292,.092],[.41,2.61,3.644,4.484,.127],
  [4.423,2.641,3.539,4.482,.11],[5.46,2.501,3.59,4.432,.097],[6.226,1.821,3.601,4.446,.126]],PEARL,2);
 b.loft([[-.88,2.421,5.364,5.551,.065],[-.417,2.708,5.354,5.631,.107],
  [4.864,2.727,5.361,5.71,.124],[5.93,2.484,5.353,5.617,.091],[6.624,1.876,5.322,5.515,.067]],PEARL,2);
 const bridge=[[-2.447,-.587],[-2.545,1.707],[-2.526,3.574],[-2.447,5.373],[-1.794,6.094],
  [-.623,6.19],[.623,6.19],[1.794,6.094],[2.447,5.373],[2.526,3.574],[2.545,1.707],[2.447,-.587]];
 for(let level=0;level<2;level++){
  const q=level===0?2.062:4.409,height=level===0?1.412:.985;
  const p=bridge.map(([x,z])=>{
   const base=level===0?[1.119*x,q,z+.803]:[x,q,z];
   return [base,[base[0]*.981,q+height,base[2]+Math.max(0,z-4.971)*(level===0?-.287:.297)]]
  });
  for(let i=level===0?3:0;i<(level===0?8:p.length-1);i++){
   const [a,d]=p[i],[e,f]=p[i+1];
   g.face([a,e,f,d],NAVY);line(b,a,d,.061,slate,7);
   if(i+1===(level===0?8:p.length-1))line(b,e,f,.061,slate,7)
  }
  for(const end of [0,1])pipe(b,p.slice(level===0?3:0,level===0?9:p.length).map(t=>t[end]),.077,NAVY)
 }
 b.box(0,4.85,-.517,5.009,1.153,.174,NAVY);
 b.box(0,4.48,5.432,3.131,.609,.815,slate);
 b.box(0,4.062,6.239,2.64,.583,.072,NAVY,.032);
 b.endSign('transit',0,4.058,6.284,2.456,.499,1,true);
 b.box(0,3.258,6.811,2.116,.37,.107,NAVY);
 b.endSign('route',0,3.236,6.873,2.016,.319,1,true);
 for(const s of sides){
  b.box(s*2.644,4.038,2.748,.084,.472,2.63,paint);
  b.sideSign('city',s*2.699,4.043,2.748,2.322,.384);
  b.box(s*1.919,3.662,7.031,.551,.071,.198,front);
  peg(b,s*1.557,5.651,2.376,.222,.366,ICE);
  peg(b,s*1.557,6.016,2.376,.221,.037,metal);
  peg(b,s*1.557,6.033,2.376,.202,.087,ICE);
  line(b,[s*.533,5.651,2.114],[s*.209,6.524,2.083],.027,chrome)
 }
 aerial(b,5.694,3.336);aerial(b,5.644,1.024);
 peg(b,0,5.542,2.086,.049,1.629,chrome);
 b.box(0,6.683,2.08,1.099,.126,.128,metal);
 peg(b,0,7.14,2.085,.077,.116,warm);
 // Aft entry: stepped companionway, twin rails and stern rescue equipment.
 b.box(0,2.516,-7.811,5.662,2.081,.166,PEARL);
 b.box(0,2.522,-7.914,1.991,1.991,.085,NAVY);
 b.endSign('transit',0,3.202,-7.967,1.747,.31,-1,true);
 for(const s of sides){
  rescue(b,1.717*s,2.67,-7.979,false);
  line(b,[s*2.883,1.337,-9.726],[s*2.883,3.68,-8.446],.048,rim);
  guard(b,[[s*2.91,1.34,-9.717],[s*.838,1.338,-9.811]],.843,2,chrome,.023);
  b.box(s*1.895,1.144,-10.183,.362,.093,.043,K.stop)
 }
 for(let j=0;j<10;j++)b.box(-2.126,1.501+.237*j,-9.821+.177*j,.922,.093,.266,j%2?rim:slate);
 for(const x of [-2.579,-1.681]){
  line(b,[x,1.397,-9.93],[x,3.74,-8.192],.041,metal);
  line(b,[x,2.196,-9.93],[x,4.531,-8.192],.034,chrome)
 }
 b.box(0,1.549,-10.192,1.446,.412,.071,metal);
 b.endSign('caution',0,1.552,-10.236,1.348,.213,-1)
}

function pierShape(b,posts){
 const deck=.528;
 function pontoon(x,z,w,d,along){
  const len=along?d:w,span=along?w:d,count=Math.max(1,Math.ceil(len/2.32)),stride=len/count;
  const P=(u,y,v)=>along?[x+u,y,z+v]:[x+v,y,z+u];
  const brick=(u,y,v,a,h,l,col,bevel=0)=>b.box(...P(u,y,v),along?a:l,h,along?l:a,col,bevel);
  for(let i=0;i<count;i++){
   const m=-len*.5+(i+.5)*stride;
   brick(0,.063,m,span-.12,.567,stride-.025,NAVY,.061);
   brick(0,.308,m,span-.088,.107,stride-.023,paint);
   brick(0,.426,m,span,.118,stride-.018,metal);
   boards(b,...P(0,deck,m),along?w-.141:stride-.042,along?stride-.042:d-.141,.137,!along,i);
   for(const s of sides){
    brick(s*(span-.073)*.5,.506,m,.075,.051,stride-.023,rim);
    brick(s*span*.5,.315,m,.079,.158,stride-.113,rubber,.022);
    brick(s*(span+.085)*.5,.317,m,.013,.041,stride*.471,i%2?ICE:accent);
    brick(s*(span-.083)*.5,.537,m,.053,.013,.244,i%2?marker:warm);
    for(const f of sides)peg(b,...P((span*.5-.038)*s,.532,m+f*stride*.366),.013,.006,NAVY,5)
   }
  }
 }
 pontoon(-.783,1.248,17.841,1.183,false);
 pontoon(.029,8.678,2.068,13.657,true);
 pontoon(-8.934,5.934,1.471,8.158,true);
 pontoon(7.469,5.254,1.294,6.779,true);
 for(const [x,z] of [[-9.351,1.252],[-7.064,1.257],[-4.022,1.23],[-1.332,1.224],
  [.771,1.243],[4.709,1.242],[7.526,1.252],[-8.907,4.01],[-8.919,9.121],[7.454,5.208],[7.452,8.183]]){
  cleat(b,x,deck,z,1.218,z<2?hp:0)
 }
 for(const s of sides){
  for(const z of [2.721,5.642,8.867,11.277,14.232])cleat(b,.801*s,deck,z,1.254);
  for(const z of [3.551,7.832,12.322]){
   b.box(1.031*s,.411,z,.159,.259,.544,rubber,.041);
   b.box(1.113*s,.415,z,.021,.117,.368,PEARL)
  }
 }
 b.box(.029,.38,15.508,1.926,.215,.088,rubber,.024);
 b.endSign('caution',0,.393,15.562,1.808,.126,1);
 // Harbour utility pedestals, breaker doors and folded safety line.
 for(const [x,z] of [[-6.343,1.172],[-.498,3.881],[7.388,3.382],[-.484,11.922]]){
  b.box(x,.577,z,.389,.099,.412,slate,.028);
  b.box(x,.992,z,.313,.833,.359,SALT,.048);
  b.box(x,1.411,z,.342,.118,.388,paint,.038);
  b.box(x,1.331,z,.328,.047,.378,warm);
  b.box(x,1.051,z-.179,.227,.378,.014,NAVY);
  b.endSign('rail',x,1.234,z-.192,.223,.067,-1);
  for(const s of sides){
   line(b,[x+.053*s,1.081,z-.186],[x+.053*s,1.081,z-.211],.038,s>0?AQUA:ORANGE,9);
   peg(b,x+.078*s,.797,z-.116,.034,.094,slate)
  }
  for(let i=0;i<3;i++)b.ring(x-.186-.016*i,.94,z,.185,.012,0x344659,[0,hp,0],16,4)
 }
 for(const [x,z] of [[-7.802,1.218],[-8.919,8.063],[-.519,9.123]]){
  peg(b,x,.531,z,.059,1.307,chrome,8);
  b.box(x,1.821,z,.282,.169,.096,ORANGE,.021);
  b.endSign('arrow',x,1.819,z-.053,.253,.062,-1,true);
  rescue(b,x,1.293,z-.124,false,.304)
 }
 // The steel guide piles remain fixed. The floating deck moves on its own.
 for(const [x,z,tall] of [[-10.118,1.191,1.502],[-9.977,9.332,1.976],[-1.295,4.585,1.461],[-1.295,14.729,1.604],
  [8.402,1.199,1.635],[8.394,7.671,1.705],[-7.814,14.861,1.761],[7.339,14.905,1.817]]){
  const dolphin=z>14.78,r=dolphin?.336:.178;
  peg(posts,x,-.313,z,r,tall+.297,slate,13);
  peg(posts,x,.081,z,r+.039,.137,metal,13);
  peg(posts,x,tall-.381,z,r+.003,.271,accent,13);
  peg(posts,x,tall-.235,z,r+.016,.061,ICE,13);
  peg(posts,x,tall-.075,z,r+.033,.092,dark,13);
  posts.rod([x,tall+.017,z],[x,tall+.149,z],r+.033,PEARL,13,.068);
  peg(posts,x,tall+.155,z,.04,.097,x<0?marker:warm,9);
  if(dolphin){
   for(const s of sides){
    peg(posts,x+.34*s,-.276,z+.228,.181,1.53,metal,12);
    peg(posts,x+.34*s,1.065,z+.228,.196,.12,NAVY,12)
   }
   for(let i=0;i<4;i++)posts.ring(x,.449+i*.078,z,.577,.039,CORD,[hp,0,0],15,4);
   posts.box(x,.821,z-.338,.588,.193,.039,PEARL);
   posts.endSign('rail',x,.822,z-.361,.521,.136,-1)
  }else{
   b.ring(x,.487,z,r+.065,.033,metal,[hp,0,0],14,5);
   b.ring(x,.332,z,r+.065,.033,rubber,[hp,0,0],14,5)
  }
 }
 for(const x of [-.566,-.188])pipe(b,[[x,.526,15.221],[x,.663,15.389],[x,.643,15.593],[x,.492,15.664],[x,-.482,15.664]],.021,chrome);
 for(let i=0;i<4;i++)b.box(-.376,.371-i*.226,15.663,.381,.031,.073,rim);
 for(let i=0;i<4;i++)b.ring(-2.557,.556+.019*i,1.177,.219-.002*i,.018,CORD,[hp,0,0],19,5)
}
// Shared nautical fittings used by independently batched coastal vessels.
export {ferryShape,guard,bench,boards,shell,cleat,rescue,fender,aerial};
const geometryCache=new Map();
const boatSizes={
 yacht:{w:3.93,h:3.635,l:12.77},ferry:{w:7.01,h:7.25,l:21.17},dock:{w:19.13,h:2.28,l:15.77}
};
function marineAsset(kind,seed,color){
 const variant=(seed>>>0)%2,key=kind+(kind==='dock'?'':variant);
 let lut=geometryCache.get(key);
 if(!lut){
  const b=new Batch(),g=new Batch(),a=new Batch();
  if(kind==='yacht')yachtShape(b,g,variant);
  else if(kind==='ferry')ferryShape(b,g,variant);
  else pierShape(b,a);
  const toGeo=q=>q.k.length?q.geometry():null;
  lut={wet:toGeo(b),dry:toGeo(a),glass:toGeo(g),refs:0};
  geometryCache.set(key,lut)
 }
 lut.refs++;
 const tint=color??(kind==='yacht'?(variant?0x164866:0x116464):kind==='ferry'?(variant?0x09777e:0x244568):0x257176);
 const finish=materials(tint,kind==='yacht'?0xc49b5d:0xfe742d);
 const root=new T.Group(),frame=new T.Group();
 root.name='BX / marina / '+kind;frame.name='Waterline / '+kind;root.add(frame);
 for(const k of ['wet','dry','glass']){
  if(!lut[k])continue;
  const m=new T.Mesh(lut[k],k==='glass'?finish.glass:finish.shell);
  m.name='BX marine / '+k;m.castShadow=k!=='glass'&&kind!=='ferry';m.receiveShadow=k!=='glass';
  (k==='dry'?root:frame).add(m)
 }
 let time=0,dead=false;
 return {root,frame,kind,size:{...boatSizes[kind]},
  update(dt=0,state={}){
   if(dead)return;time=state.clock??time+dt;
   const n=state.night?1:0,q=kind==='dock'?.47:kind==='yacht'?1:.736;
   const v=time*1.105+seed*.812+(kind==='dock'?1.41:kind==='ferry'?.76:0);
   frame.position.y=(.039*Math.sin(v)+.013*Math.sin(v*2.104))*q;
   frame.rotation.z=q*.013*Math.sin(.758*v);
   frame.rotation.x=q*.008*Math.sin(.894*v+.728);
   finish.data.lamps.value.set(n,kind==='ferry'?.15:0,0,0);
   finish.data.glow.value=n?1.42:.498;
   finish.data.fleetKph.value=Math.min(99,Math.round(Math.abs(state.speed||0)*3.6))
  },
  dispose(){
   if(dead)return;dead=true;root.removeFromParent();finish.release();
   if(--lut.refs===0){lut.wet.dispose();lut.dry?.dispose();lut.glass?.dispose();geometryCache.delete(key)}
  }
 }
}
export function createBoat({kind='yacht',seed=1,color}={}){
 if(kind!=='yacht'&&kind!=='ferry')throw Error('Expected yacht or ferry');
 return marineAsset(kind,seed,color)
}
export function createDock({seed=1,color}={}){return marineAsset('dock',seed,color)}

// Stadium-shaped traffic lane. Position and tangent are both continuous
// at the four joins, so a view from the quay never sees a teleport or flip.
const L=167,R=18,lap=2*L+tau*R;
function route(s,p){
 s=((s%lap)+lap)%lap;
 if(s<L){p.x=s-.5*L;p.z=35.25;p.yaw=hp;return p}
 s-=L;
 if(s<pi*R){const a=s/R;p.x=.5*L+R*Math.sin(a);p.z=35.25+R*(1-Math.cos(a));p.yaw=hp-a;return p}
 s-=pi*R;
 if(s<L){p.x=.5*L-s;p.z=35.25+2*R;p.yaw=-hp;return p}
 const a=(s-L)/R;p.x=-.5*L-R*Math.sin(a);p.z=35.25+R*(1+Math.cos(a));p.yaw=-hp-a;return p
}
function foam(){
 const geo=new T.BufferGeometry(),N=44,M=6,idx=[],uv=[],p=new T.BufferAttribute(new Float32Array((N+1)*M*3),3);
 for(let i=0;i<=N;i++)for(let j=0;j<M;j++){
  uv.push(j%2,i/N);
  if(i&&j%2){
   const a=(i-1)*M+j-1;
   idx.push(a,a+1,a+M,a+1,a+1+M,a+M)
  }
 }
 geo.setIndex(idx);geo.setAttribute('position',p);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const a=new Uint8Array(64*256*4);
 for(let j=0;j<256;j++)for(let i=0;i<64;i++){
  const x=i/63,t=j/255,k=4*(64*j+i),w=Math.sin(i*4.85+j*.753)*.27+Math.sin(i*.663-j*.536)*.56+Math.cos(i*.43+j*.15);
  a[k]=205;a[k+1]=251;a[k+2]=253;a[k+3]=Math.round(187*clamp(.571+w*.372,0,1)*Math.sin(pi*x)*Math.min(1,18*t)*(1-t*t))
 }
 const map=new T.DataTexture(a,64,256);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});mat.forceSinglePass=true;
 const obj=new T.Mesh(geo,mat);obj.frustumCulled=false;obj.name='Prop wash / running wake';
 const q={};
 return {obj,update(s,time,night){
  mat.opacity=night?.477:.874;
  for(let i=0;i<=N;i++){
   const t=i/N,d=45*t,j=M*i;
   route(s+8.7-d,q);
   const x=Math.cos(q.yaw),z=-Math.sin(q.yaw);
   const width=2.482+7.683*t+.221*Math.sin(time*5-d);
   for(let k=0;k<M;k++){
    const h=k<2?-width:k>=4?width:0,span=k===2||k===3?Math.max(0,t-.38)*6.712:.28+1.33*t;
    const side=h+(k%2?span:-span);
    p.setXYZ(j+k,q.x+x*side,SEA+.055+.013*Math.sin(2*d-3.27*time+k),q.z+z*side)
   }
  }
  p.needsUpdate=true
 },dispose(){geo.dispose();mat.dispose();map.dispose()}}
}
function ties(dock,yacht){
 const ties=[[[.801,.648,2.721],[1.384,.997,-4.915]],[[.801,.648,8.867],[1.481,1.158,-2.609]],[[.801,.648,14.232],[.754,1.427,4.711]]];
 const a=new Batch(),link=[];
 for(const [u,v] of ties){
  v[0]=-v[0];
  const start=a.k.length;pipe(a,arc(12,t=>[t,0,0]),.019,CORD,5);
  link.push([start,new T.Vector3(...u),new T.Vector3(...v)])
 }
 const geom=a.geometry(),p=geom.attributes.position;
 const mat=new T.MeshStandardMaterial({color:CORD,roughness:.82,side:T.DoubleSide});
 const obj=new T.Mesh(geom,mat);obj.frustumCulled=false;obj.name='Dock / live breast and spring lines';
 const A=new T.Vector3(),B=new T.Vector3(),D=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 return {obj,update(){
  dock.frame.updateMatrix();yacht.frame.updateMatrix();yacht.root.updateMatrix();
  for(const [start,u,v] of link){
   A.copy(u).applyMatrix4(dock.frame.matrix).add(dock.root.position);
   B.copy(v).applyMatrix4(yacht.frame.matrix).applyMatrix4(yacht.root.matrix);
   D.subVectors(B,A);right.set(D.z,0,-D.x).normalize();up.crossVectors(right,D).normalize();
   for(let i=0;i<65;i++){
    const t=a.p[3*(start+i)],dx=a.p[3*(start+i)+1],dy=a.p[3*(start+i)+2];
    p.setXYZ(start+i,A.x+t*D.x+right.x*dx+up.x*dy,A.y+t*D.y+up.y*dy-.216*Math.sin(t*pi),A.z+t*D.z+right.z*dx+up.z*dy)
   }
  }
  p.needsUpdate=true
 },dispose(){geom.dispose();mat.dispose()}}
}
export function createMarina({seed=1}={}){
 const root=new T.Group(),dock=createDock({seed}),yacht=createBoat({kind:'yacht',seed}),ferry=createBoat({kind:'ferry',seed});
 const wash=foam(),cables=ties(dock,yacht);
 root.name='BX / Marina';root.add(dock.root,yacht.root,ferry.root,wash.obj,cables.obj);
 dock.root.position.y=SEA;yacht.root.position.set(3.472,SEA,8.846);ferry.root.position.y=SEA;
 const anchors=[{name:'marina-view',...pos(4.3,0,-1.15),yaw:0},{name:'ferry-view',...pos(-5.9,0,-1.15),yaw:0}];
 const colliders=[{id:'marina-edge',...pos(0,SEA,.15),w:24,d:.30,h:2,yaw:0}];
 root.userData.anchors=anchors;root.userData.colliders=colliders;
 let time=0,dead=false;const q={},state={};
 function update(dt=0,{clock,night=false}={}){
  if(dead)return;
  time=clock??time+dt;state.clock=time;state.night=night;
  const d=56+time*5.8;route(d,q);
  ferry.root.position.set(q.x,SEA,q.z);ferry.root.rotation.y=q.yaw;
  yacht.root.rotation.y=-.017+.005*Math.sin(.468*time);
  yacht.root.position.x=3.472+.031*Math.sin(.815*time);
  yacht.root.position.z=8.846+.04*Math.cos(.455*time);
  dock.update(dt,state);yacht.update(dt,state);ferry.update(dt,state);
  wash.update(d,time,night);cables.update()
 }
 update();
 return {root,dock,yacht,ferry,anchors,colliders,update,dispose(){
  if(dead)return;dead=true;root.removeFromParent();wash.dispose();cables.dispose();
  dock.dispose();yacht.dispose();ferry.dispose();root.clear()
 }}
}

