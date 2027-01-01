import {PI,TAU,seeded} from '../../library/kit.js';
import {road} from '../../library/alignment.js';
import {relief,hillside,outcrop,terrainMaterial,noise,edge,sStart,sEnd,dMin,dMax} from './geology.js';
import {patches,tufts} from './meadow.js';
import {cedar,coastalPine,grass,bushes} from './foliage.js';
export {outcrop,terrainMaterial,relief} from './geology.js';
export {cedar,coastalPine,bushes,grass} from './foliage.js';

const shale=[0x998f7d,0x8c8b88,0x75797a,0x7c8081,0x9a9486,0x85877d,0x727774,0x94918a];
const inside=(s,o,r)=>o-r>16.085&&o+r<88.962&&s-r>948.091&&s+r<1163.907;
function crossing(p,r=0){
 return Math.abs(p.z+106.8)<5.967+r||Math.abs(p.z+52)<5.42+r||Math.abs(p.z)<5.17+r
}
function ledges(b,land,r){
 const m=terrainMaterial(true);
 function stone(s,o,w,h,d,a,u,tilt=.166){
   const radius=.7*Math.max(w,d)+tilt*h;
   if(!inside(s,o,radius))return;
   const slope=Math.min(1,land.grade(s,o));
   const p=road(s,o),y=land.at(s,o)+h*(u*.62-.034-.153*slope);
   land.shadows.push([s,o,w*.683,d*.768,.64]);
   b.put(outcrop(Math.floor(r()*3)),p.x,y,p.z,w,h,d,r.pick(shale),m,(r()-.5)*tilt,p.yaw+PI*.5+a,(r()-.5)*tilt)
 }
 // Group the rock into a few distinct exposures. Neighbouring beds share a
 // strike direction, pitch and base colour; scattered talus is more random.
 const ribs=[[960,31,7.4],[971,40,11],[988,27,7.84],[995,36,12.11],[1006,49,17.8],[1019,36,8.66],
   [1038,29,9.61],[1046,34,13.55],[1051,24,4.38],[1066,47,11.3],[1084,35,9.77],
   [1093,28.6,7.91],[1106,39,13.66],[1127,26,6.61],[1142,39,9.44],[1155,32,5.73]];
 for(const [s,o,h] of ribs){
  const a=(r()-.5)*.596;
  for(let k=0;k<6;k++){
   const width=h*(.549+r()*.553),height=h*(.631+r()*.599);
   stone(s+(k-2.5)*h*.318,o+(r()-.5)*h*.817,width,height,h*(.568+.446*r()),a+.068*k,.087+.083*r(),.294)
  }
  for(let k=0;k<8;k++){
    const x=s+(r()-.5)*16.18,d=19.189+5.404*r();
    const w=.494+r()**1.33*3.194;
    stone(x,d,w,w*(.55+.87*r()),w*(.587+.553*r()),a+r()*.417,.133,.42)
  }
 }
 for(let k=0;k<84;k++){
   const s=950+211.2*r(),o=17.25+r()*3.73,size=.21+r()**2*1.116;
   stone(s,o,size,size*(.445+.51*r()),size*.749,TAU*r(),.109,.47)
 }
 // The seaward end exposes nearly horizontal ledges between low pines.
 for(let k=0;k<9;k++){
  const h=1.971+r()*3.213;
  stone(1133.47+2.52*k,26.85+4.127*r(),h*1.342,h,h*1.283,.125+r()*.15,.094)
 }
}
function grove(b,land,r){
 for(let j=0;j<464;j++){
  const s=952+207*r(),o=25+54*r(),y=land.at(s,o);
  const grade=land.grade(s,o),density=noise(s*.061+47,o*.074);
  const h=3.281+(r()**1.24)*8.173;
  if(y<.827||grade>1.79||density<.363||!inside(s,o,h*.339))continue;
  const p=road(s,o);cedar(b,p.x,y,p.z,h,r);
  land.shadows.push([s,o,h*.334,h*.414,.385])
 }
 for(let j=0;j<19;j++){
   const s=955.84+j*10.693+r()*4.1,o=22.616+6.272*r();
   const p=road(s,o),height=5.122+r()*5.413;
   if(!inside(s,o,height*.711)||land.grade(s,o)>1.283)continue;
   coastalPine(b,p.x,land.at(s,o),p.z,height,r);
   land.shadows.push([s,o,height*.368,height*.421,.477])
 }
 for(let j=0;j<369;j++){
   const s=949.8+212.6*r(),o=17.43+22.88*r()**1.354,d=1.001+2.644*r();
   if(!inside(s,o,d*.68)||noise(.097*s,.137*o)<.231||land.grade(s,o)>1.462)continue;
   const p=road(s,o);bushes(b,p.x,land.at(s,o),p.z,d,r);
   land.shadows.push([s,o,d*.661,d*.517,.5])
 }
 for(let j=0;j<443;j++){
   const s=949.5+212.66*r(),o=16.936+6.656*r()**2,d=.487+r()*1.618;
   if(inside(s,o,d*.68)){
    const p=road(s,o);grass(b,p.x,land.at(s,o),p.z,d,r);
    land.shadows.push([s,o,d*.496,d*.52,.569])
   }
 }
}
function understory(b,r){
 // Keep the access roads crossing the inner verge, as well as their sight
 // triangles, clear. These patches deliberately stay below the main crest.
 const nodes=[957.11,978.47,1002.64,1019.486,1055.11,1077.729,1101.18,1117.381,1156.86];
 patches(b,nodes,crossing,seeded(779));
 for(const s of nodes){
   for(let j=0;j<25;j++){
    const v=s+(r()-.5)*15.47,o=-18.52-r()*10.371,p=road(v,o),span=.791+1.421*r();
    if(v<951.82||v>1160.743||crossing(p,span*.591))continue;
    if(j%3===0)bushes(b,p.x,0,p.z,span,r);
    else grass(b,p.x,0,p.z,span,r)
   }
   for(let j=0;j<2;j++){
    const a=s+j*5.76,p=road(a,-20.277-r()*6.581),h=3.496+r()*2.681;
    if(a>1158||crossing(p,2.49))continue;
    cedar(b,p.x,0,p.z,h,r);
    b.solid(p.x,p.z,.324,.324,h*.651,0,'tree')
   }
 }
}
function bankCollision(b,land){
 // World walking height is zero on this section. Block the first rock bank,
 // leaving over six metres beyond the edge of the arterial deck accessible.
 const n=40,start=952.524,end=1158.412;
 for(let i=0;i<n;i++){
  const s=start+(end-start)*i/n,e=start+(end-start)*(i+1)/n;
  const p=road(s,26.768),q=road(e,26.768),dx=q.x-p.x,dz=q.z-p.z;
  const h=Math.max(2.26,land.at((s+e)*.5,24)+.711);
  b.solid((p.x+q.x)/2,(p.z+q.z)/2,Math.hypot(dx,dz)+.17,16.623,h,0,'cape-bank',Math.atan2(-dz,dx))
 }
 // End faces keep the partly hidden back of the bank closed on foot.
 for(const s of [start,end]){
   const p=road(s,52.831);
   b.solid(p.x,p.z,.452,68.276,2.633,0,'cape-bank',p.yaw-PI*.5)
 }
}
export function buildCape(b,{seed=31,ridge=b}={}){
 const land=relief(seed),r=seeded(seed);
 ledges(b,land,r);grove(b,land,r);tufts(b,land,seeded(seed*427+1));hillside(ridge,land);understory(b,r);bankCollision(b,land);
 return b
}
