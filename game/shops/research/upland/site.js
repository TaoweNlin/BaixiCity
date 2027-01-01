// All distances are in local metres. The viewing terrace and the optical
// axis face +Z. Both approaches can share a world-space terrain query.
export const DECK=4.5;
export const dome=Object.freeze({x:-10.673,y:15.771,z:-4.495,r:9.341,slit:2.683,end:2.016});
export const uplandSpec=Object.freeze({
 title:'浅坂天文台',w:52,d:40,h:25.85,deck:DECK,opening:'+Z',dome
});
export const paths=Object.freeze([
 {x:1.2,w:7.44,start:19.24,end:7.464,rest:1.65,steps:26,title:'台阶 · 登上观星台'},
 {x:22.48,w:4.558,start:19.24,end:-11.54,rest:2.181,steps:0,title:'沿坡道上行'}
]);
export const deckPlan=Object.freeze([
 [-24.77,-13.76],[-20.54,-17.99],[20.82,-17.99],[24.759,-14.051],
 [24.759,-11.54],[20.201,-11.54],[20.201,10.574],[16.396,14.379],
 [4.92,14.379],[4.92,7.464],[-2.52,7.464],[-2.52,15.862],
 [-19.804,15.862],[-24.77,10.896]
]);
export const scopes=Object.freeze([
 [-16.257,14.432,-.908,'浅坂瓦院'],[-6.111,14.432,.162,'柳汀城市塔群'],[14.351,13.04,.823,'白鹭北岸']
]);
export const benches=Object.freeze([
 [-14.258,DECK,9.678,0],[-11.477,DECK,9.678,0],[7.646,DECK,10.245,0],
 [-22.451,DECK,2.331,-Math.PI/2],[3.175,DECK,-15.473,Math.PI],
 [-8.666,0,16.959,0],[-11.413,0,16.959,0]
]);
export const beds=Object.freeze([
 [-12.857,DECK,8.51,6.144,0],[7.111,DECK,9.094,3.347,0],
 [-21.311,DECK,2.294,3.221,-Math.PI/2],[3.104,DECK,-14.289,5.129,Math.PI],
 [-20.917,DECK,12.057,3.238,-Math.PI/4],[17.654,DECK,10.783,2.693,Math.PI/4],
 [-16.314,0,17.067,4.452,0],[12.513,0,15.434,6.788,0],[-22.693,0,15.338,2.714,-Math.PI/4]
]);
const between=(v,a,b)=>v>=a-.0001&&v<=b+.0001;
export function flightHeight(q,z){
 const slope=(q.start-q.end-q.rest)*.5,d=q.start-z;
 const up=Math.min(slope,Math.max(0,d))+Math.min(slope,Math.max(0,d-q.rest-slope));
 return DECK*up/(2*slope);
}
export function onDeck(x,z){
 if(!between(x,-24.77,24.759)||!between(z,-17.99,15.862))return false;
 if(x+z< -38.5301||x-z>38.8101||z-x>35.6661)return false;
 if(z> -11.5399&&x>20.2011)return false;
 if(x>4.9199&&(x+z>30.7751||z>14.3791))return false;
 if(x> -2.5199&&x<4.9199&&z>7.4641)return false;
 return true;
}
function floor(x,z,fromY,foot){
 if(!between(x,-26,26)||!between(z,-20,20))return null;
 for(const q of paths){
   if(Math.abs(x-q.x)>q.w*.5+.0001||!between(z,q.end,q.start))continue;
   const H=flightHeight(q,z);
   if(H>fromY+.487)return 0;
   if(foot&&Math.abs(H-fromY)>.246&&Math.abs(H-fromY)<.478)
     return fromY+.246*Math.sign(H-fromY);
   return H;
 }
 if(fromY+.487<DECK||!onDeck(x,z))return 0;
 if(foot&&DECK-fromY>.246&&DECK-fromY<.474&&Math.abs(x-paths[0].x)<paths[0].w*.5&&z>paths[0].end-.87)
   return fromY+.246;
 return DECK;
}
export function uplandFloor(x,z,fromY=0){return floor(x,z,fromY,false);}
export function makeUplandFloor(placements=[]){
 const data=placements.map(({x=0,y=0,z=0,yaw=0})=>{
   if(![x,y,z,yaw].every(Number.isFinite))throw Error('Invalid Upland placement');
   return {x,y,z,c:Math.cos(yaw),s:Math.sin(yaw)};
 });
 const query=(x,z,fromY=0,foot=false)=>{
   for(const p of data){
     const dx=x-p.x,dz=z-p.z;
     if(Math.abs(dx)>32.804||Math.abs(dz)>32.804)continue;
     const h=floor(dx*p.c-dz*p.s,dz*p.c+dx*p.s,fromY-p.y,foot);
     if(h!==null)return h+p.y;
   }
   return null;
 };
 query.footAt=(x,z,fromY=0)=>query(x,z,fromY,true);return query;
}
