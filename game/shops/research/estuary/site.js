// Canonical lot faces +Z and +X. The left-hand version reflects local X
// before a world placement. All coordinates below are metres.
export const DECK=6.3, MALL=12.48, ROOF=19.62;
export const estuarySpec=Object.freeze({
 title:'洄湾里',w:52,d:54,h:61.8,deck:DECK,crown:ROOF,storeys:15,
 front:Object.freeze({x:0,z:1}),corner:Object.freeze({x:1,z:1})
});
export const retail=Object.freeze({l:-18.38,r:18.68,b:-18.27,f:18.8,cut:24.68});
export const shops=Object.freeze({l:-16.06,r:14.92,b:-16.08,f:15.06,cut:20.85});
export const podium=Object.freeze({l:-21.46,r:22.26,b:-21.94,f:22.55,cut:28.11});
export const garden=Object.freeze({l:-24.72,r:25.22,b:-24.24,f:25.52,cut:35.55});
export const flights=Object.freeze([
 // The second flight uses the same local +Z approach as the first one.
 {x:-21.8,z:25.70,angle:0,w:5.84,run:15.86,rest:1.46},
 {x:25.16,z:-21.48,angle:Math.PI/2,w:5.52,run:15.86,rest:1.46}
]);
export function plate(q,delta=0){
 const l=q.l-delta,r=q.r+delta,f=q.f+delta,b=q.b-delta,k=q.cut+Math.SQRT2*delta;
 return [[l,b],[r,b],[r,k-r],[k-f,f],[l,f]];
}
export const deckPlan=Object.freeze([
 [-24.72,-24.24],[9.30,-24.24],[9.30,-18.72],[25.22,-18.72],
 [25.22,10.33],[10.03,25.52],[-18.88,25.52],[-18.88,9.84],[-24.72,9.84]
]);
export const guardSegments=Object.freeze([
 [[-24.59,-24.11],[9.176,-24.11]],[[9.174,-18.593],[25.096,-18.593]],
 [[25.096,-18.591],[25.096,10.274]],[[25.096,10.274],[9.98,25.396]],
 [[9.98,25.396],[-18.756,25.396]],[[-18.756,25.396],[-18.756,9.72]],
 [[-24.59,9.722],[-24.59,-24.11]]
]);
export const seats=Object.freeze([
 [-9.521,0,21.174,0],[21.58,0,-7.778,Math.PI/2],
 [-9.556,DECK,22.217,0],[-6.754,DECK,22.217,0],
 [21.945,DECK,-8.115,Math.PI/2],[21.945,DECK,-5.312,Math.PI/2],
 [17.182,DECK,14.233,Math.PI/4],[14.958,DECK,16.457,Math.PI/4],
 [-20.611,DECK,-2.411,-Math.PI/2]
]);
export const paths=Object.freeze([
 ['estuaryEntry',12.961,0,12.961,-Math.PI*.75,'洄湾里 · 商场正门'],
 ['walkway',-21.8,0,26.321,Math.PI,'登上花园步道'],
 ['walkway',25.707,0,-21.48,-Math.PI*.5,'登上花园步道'],
 ['tideDial',13.362,DECK,12.389,Math.PI*.25,'潮汐表与海湾钟'],
 ['terrace',-2.227,DECK,24.543,0,'观景廊']
]);
export function stairHeight(d,flight=flights[0]){
 const slope=(flight.run-flight.rest)*.5;
 const rise=Math.max(0,Math.min(slope,d))+Math.max(0,Math.min(slope,d-slope-flight.rest));
 return DECK*rise/(2*slope);
}
const between=(x,l,r)=>x>=l-1e-4&&x<=r+1e-4;
function sample(x,z,fromY,foot){
 if(!between(x,-26,26)||!between(z,-27,27))return null;
 for(const f of flights){
   const d=f.angle?f.x-x:f.z-z,offset=f.angle?z-f.z:x-f.x;
   if(!between(offset,-f.w*.5,f.w*.5)||!between(d,0,f.run))continue;
   const floor=stairHeight(d,f);
   if(floor-fromY>.487)return 0;
   if(foot&&Math.abs(floor-fromY)>.246&&Math.abs(floor-fromY)<.47)
     return fromY+Math.sign(floor-fromY)*.246;
   return floor;
 }
 if(fromY+.487<DECK||!between(x,garden.l,garden.r)||!between(z,garden.b,garden.f)||x+z>garden.cut+.0001)return 0;
 if((x<-18.88&&z>9.84)||(z<-18.72&&x>9.30))return 0;
 const delta=DECK-fromY;
 if(foot&&delta>.246&&delta<.47&&((x<-18.88&&z>8.94)||(z<-18.72&&x>8.4)))return fromY+.246;
 return DECK;
}
export function estuaryFloor(x,z,fromY=0,side=1){
 return sample(side<0?-x:x,z,fromY,false);
}
export function makeEstuaryFloor(placements=[]){
 const list=placements.map(({x=0,y=0,z=0,yaw=0,side=1})=>{
   if(![x,y,z,yaw,side].every(Number.isFinite)||Math.abs(side)!==1)throw Error('Invalid estuary placement');
   return {x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),side};
 });
 const query=(x,z,fromY=0,foot=false)=>{
   for(const q of list){
     const u=x-q.x,v=z-q.z;
     if(Math.abs(u)>37.49||Math.abs(v)>37.49)continue;
     const h=sample(q.side*(q.c*u-q.s*v),q.s*u+q.c*v,fromY-q.y,foot);
     if(h!==null)return h+q.y;
   }
   return null;
 };
 query.footAt=(x,z,fromY=0)=>query(x,z,fromY,true);
 return query;
}
