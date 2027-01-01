const BAY=5.76,ART=4.32;
export const waterfrontSpecs=Object.freeze({
 terminal:{title:'白浪客运站',w:64,d:37,h:19,deck:BAY,levels:3},
 gallery:{title:'炉光美术馆',w:52,d:36,h:29,deck:ART,levels:3}
});
export const waterfrontKinds=Object.freeze(Object.keys(waterfrontSpecs));
const approach=(x,w,start,end,count,rest,side=0)=>({x,w,start,end,count,rest,side});
export const sites={
 terminal:{
   deck:BAY,
   // Bounds are left, right, back, front. Overhead main deck and solid
   // landings share the exact same upper support layer.
   decks:[[-24,24,-12.21,8.38],[-30,-24,-11.24,-3.12],[24,30,-11.24,-.72]],
   entries:[approach(27,6,16.48,-.72,32,1.84,1),approach(-27,6,16.48,-3.12,0,0,-1)],
   guards:[
      [-24,-12.084,24,-12.084],[-24,8.261,24,8.261],
      [-29.874,-11.108,-24,-11.108],[24,-11.108,29.874,-11.108],
      [-29.874,-11.184,-29.874,-3.124],[29.874,-11.184,29.874,-.721],
      [-23.899,-12.153,-23.899,-11.032],[23.899,-12.153,23.899,-11.032],
      [-23.899,-3.124,-23.899,8.309],[23.899,-.721,23.899,8.309]
   ],
   seats:[[-12.76,BAY,3.475,0],[-9.679,BAY,3.475,0],[16.84,BAY,-9.764,Math.PI],
      [-18.106,0,10.824,0],[-15.153,0,10.824,0],[8.942,0,-12.87,Math.PI]],
   views:[[11.348,BAY,7.749,0],[-15.133,BAY,-11.467,Math.PI]],
   beds:[[-17.882,BAY,3.713,4.272],[17.66,BAY,3.372,4.587],[-16.665,0,9.721,7.181],
      [16.332,0,8.818,4.616],[-13.781,0,-13.473,7.831]]
 },
 gallery:{
   deck:ART,
   decks:[[-19.2,8.4,-2.418,6.3],[-24.42,-19.2,-2.418,4.732]],
   entries:[approach(-7.8,6.2,16.5,6.3,24,1.014),approach(-21.81,5.22,15.734,4.732,24,1.032,-1)],
   guards:[[-19.084,6.18,-10.94,6.18],[-4.66,6.18,8.289,6.18],
      [-19.084,4.732,-19.084,6.205],[-24.297,-2.269,-24.297,4.731],
      [-24.305,-2.268,-19.149,-2.268]],
   seats:[[-14.336,ART,-.671,0],[-11.377,ART,-.671,0],[2.801,ART,-.433,0],
          [20.781,0,12.684,0],[17.944,0,12.684,0]],
   views:[[5.873,ART,5.666,0]],
   beds:[[-17.479,ART,-.593,2.36],[6.139,ART,-1.227,2.443],[19.337,0,11.471,4.783],
         [22.274,0,-10.49,3.394]],
   seating:[[-18.977,-11.12],[-4.488,-.327]]
 }
};
const within=(x,a,b)=>x>=a-.001&&x<=b+.001;
export function slopeHeight(e,h,z){
 const distance=Math.min(e.start-e.end,Math.max(0,e.start-z));
 const half=(e.start-e.end-e.rest)*.5;
 const rise=distance<half?distance:Math.max(half,distance-e.rest);
 return h*rise/(2*half);
}

export function waterfrontFloor(kind,x,z,fromY=0){
 const site=sites[kind],spec=waterfrontSpecs[kind];
 if(!Object.hasOwn(sites,kind))throw Error('Unknown waterfront '+kind);
 if(Math.abs(x)>spec.w*.5+.001||Math.abs(z)>spec.d*.5+.001)return null;
 // A low actor may pass underneath the same xz projection. The default
 // reference is street level. Pass Infinity to inspect the highest floor.
 const room=site.deck;
 for(const q of site.entries){
   if(Math.abs(x-q.x)>q.w*.5+.001||!within(z,q.end,q.start))continue;
   const y=slopeHeight(q,room,z);
   if(y<=fromY+.487)return y;
 }
 if(fromY+.487>=room)for(const [l,r,n,s] of site.decks)
   if(within(x,l,r)&&within(z,n,s))return room;
 return 0;
}
export function makeWaterfrontFloor(placements=[]){
 const records=placements.map(({kind='terminal',x=0,y=0,z=0,yaw=0})=>{
   if(!Object.hasOwn(sites,kind))throw Error('Unknown waterfront '+kind);
   if(![x,y,z,yaw].every(Number.isFinite))throw Error('Invalid placement');
   const {w,d}=waterfrontSpecs[kind],radius=.5*Math.hypot(w,d)+.007;
   return {kind,x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),radius};
 });
 function sample(x,z,fromY,foot){
   for(const lot of records){
     const u=x-lot.x,v=z-lot.z;
     if(Math.abs(u)>lot.radius||Math.abs(v)>lot.radius)continue;
     const localX=lot.c*u-lot.s*v,localZ=lot.s*u+lot.c*v;
     const floor=waterfrontFloor(lot.kind,localX,localZ,fromY-lot.y);
     if(floor===null)continue;
     const value=floor+lot.y;
     if(foot&&Number.isFinite(fromY)){
       const gap=value-fromY;
       // RoadContact samples 84 cm either side of the hips. A real flight
       // can exceed its discontinuity threshold without changing storeys.
       // Limit only these broad probes. Do not move the actor's origin,
       // flatten ordinary toe probes, or blur a true gap between decks.
       if(Math.abs(gap)>.246&&Math.abs(gap)<.474){
         for(const e of sites[lot.kind].entries)if(Math.abs(localX-e.x)<e.w*.5&&within(localZ,e.end-.88,e.start+.88))
           return fromY+Math.sign(gap)*.246;
       }
     }
     return value;
   }
   return null;
 }
 const query=(x,z,fromY=0)=>sample(x,z,fromY,false);
 query.footAt=(x,z,fromY=0)=>sample(x,z,fromY,true);
 return query;
}

