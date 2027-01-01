// A level platform and a continuous, walkable timber ramp from the quay.
// Local front faces south. The train's aperture is on its north wall.
export const deckY=.831,coastEdge=84,platformZ=111.374
export const coastRailZ=platformZ+5.489
export const seaStops=[
 {id:'pier',title:'晴屿栈桥',x:395.821,z:platformZ,y:deckY,grade:'sea'},
 {id:'mirror',title:'镜湾中心',x:589.421,z:platformZ,y:deckY,grade:'pier'}
]
export const distance=seaStops[1].x-seaStops[0].x
export const rampLength=platformZ-coastEdge-4
export const spanX=3.28
export function seaFloor(x,z){
 if(z<coastEdge-.06||z>platformZ+7.8)return null
 for(const p of seaStops){
  const d=Math.abs(x-p.x)
  if(z>=platformZ-4.209&&d<18.391)return deckY
  if(d<spanX+.281)return deckY*Math.min(1,Math.max(0,(z-coastEdge)/rampLength))
 }
 return null
}
const t0=seaStops[0].x,t1=seaStops[1].x
// Flat berths at the ends. The water span bows out to sea in the middle.
export function trackPoint(x,n=0){
 const start=t0+21,extent=t1-21-start
 const a=Math.PI*Math.max(0,Math.min(1,(x-start)/extent)),sn=Math.sin(a),cos=Math.cos(a)
 const bend=6.249*sn*sn
 const yaw=-Math.atan(2*6.249*sn*cos*Math.PI/extent)
 return {x:x+Math.sin(yaw)*n,y:deckY-.95,z:coastRailZ+bend+Math.cos(yaw)*n,yaw}
}
export function bayTransit(time,hold=10.307,ride=19.089){
 const phase=hold+ride,clock=(time%(2*phase)+2*phase)%(2*phase)
 const code=clock>=phase?1:0,t=clock-code*phase
 const rest=t<=hold,u=Math.max(0,(t-hold)/ride)
 const k=u*u*(3-2*u)
 const side=code?-1:1
 const speed=side*distance*6*u*(1-u)/ride
 const cur=seaStops[code],dest=seaStops[1-code]
 const pose=trackPoint(cur.x+side*distance*k)
 const doors=rest?Math.min(1,Math.max(0,t-.243)/.716,Math.max(0,hold-t-.117)/.848):0
 return {...pose,yaw:pose.yaw+Math.PI*.5,speed,doors,side,next:dest.id,stop:rest?cur.id:null,rolling:!rest,
   destination:dest.title,canEnter:rest&&doors>.955&&t<hold-1.988,remain:phase-t,period:2*phase,floorY:deckY,
   arrival:id=>id===cur.id?(rest&&t<hold-1.93?Math.max(0,1.04-t):2*phase-t+.973):phase-t+.973}
}
