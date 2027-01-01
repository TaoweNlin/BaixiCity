import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'
const V=(...a)=>new Vector3(...a)
const radians=Math.PI/180,{abs,min,max,sqrt,cos,sin}=Math
// Contact is a rounded rectangular section in weapon coordinates, measured
// in millimetres. The left palm cups the fore-end. The trigger fingers curl
// around a backward sloping handle in a perpendicular section.
export function fittedGlove(wrist,rotation,left,prop,seat,pressure,kick=0,guard=null){
 const centre=wrist.clone().multiplyScalar(1000)
 const slope=prop.id==='02'?.358:prop.id==='08'?.322:.265
 const stack=left&&prop.id==='41'
 const wide=stack?31:left?seat.x*1000/.274-3.9:prop.id==='41'?20:prop.id==='36'?22.8:20
 const height=seat?seat.y*1000+(prop.id==='36'&&seat.z<.245?.4:4.9):0
 const depth=stack?35.8:left?39:22
 function distance(x,y,z,trigger){
   const a=abs(x)-wide+5.7
   const b=abs(stack?z-y*.23-7:left?y-height-depth:z-y*slope+.4)-depth+5.7
   const d=max(a,b)
   const handle=(d<=0?d:sqrt(max(0,a)**2+max(0,b)**2))-5.7
   if(trigger||!guard||z<0)return handle
   // The middle phalanx must curl below an overhanging guard. Include
   // its lower edge even on assets with a single combined receiver.
   const across=abs(x)-guard.half
   const bottom=guard.floor-y,behind=guard.start-z
   const far=max(across,bottom,behind)
   return min(handle,far<=0?far:sqrt(max(0,across)**2+max(0,bottom)**2+max(0,behind)**2))
 }
 function bend(f,index,point,axis,source,prior){
   const base=point.clone().applyQuaternion(rotation).multiplyScalar(1000).add(centre)
   // The index also abducts at its root. Flexion alone can line it
   // up with the receiver in one wrist roll and point under it in another.
   if(!left&&!index){
      const touch=V(-wide-10,23,118).sub(base).applyQuaternion(rotation.clone().multiply(axis).invert())
      const angle=clamp(Math.atan2(touch.x,-touch.y),-.438,.438)
      axis.multiply(axis.clone().setFromAxisAngle(V(0,0,1),angle*pressure))
   }
   const pose=rotation.clone().multiply(axis)
   const A=V(0,-1,0).applyQuaternion(pose),B=V(0,0,1).applyQuaternion(pose)
   let best=Infinity,u,v,w
   const trigger=!left&&!index
   // The index extends along the receiver until the trigger is pressed.
   // Allow its pad to rest against the guard, not through the far wall.
   const press=clamp(kick*1.42,0,1)
   const target=trigger?[-12+29*press,16+50*press,9+14*press]:source
   function candidate(a,b,c){
     a=clamp(a,trigger?-34:-16,91);b=clamp(b,1,103);c=clamp(c,0,74)
     let cost=.016*(a-target[0])**2+.011*(b-target[1])**2+.013*(c-target[2])**2+.008*(c-.7*b)**2
     if(prior[0]!==undefined)cost+=.006*((a-prior[0])**2+(b-prior[1])**2+(c-prior[2])**2)
     if(cost>=best)return
     let x=base.x,y=base.y,z=base.z,t=0
     for(let j=0;j<3;j++){
        const L=f.lengths[j],pad=f.radii[j]*.91+.8
        t+=radians*(j===0?a:j===1?b:c)
        const P=L*cos(t),Q=L*sin(t)
        const dx=A.x*P+B.x*Q,dy=A.y*P+B.y*Q,dz=A.z*P+B.z*Q
        const half=distance(x+dx*.51,y+dy*.51,z+dz*.51,trigger)-pad
        x+=dx;y+=dy;z+=dz
        const end=distance(x,y,z,trigger)-pad
        cost+=half*half*(half<0?4.4:trigger?.005:.09)+end*end*(end<0?7.4:trigger?.006:.17)
        if(cost>=best)return
     }
     if(stack)cost+=.08*(x+35)**2+.4*(z-4-y*.22)**2
     else if(left)cost+=.25*(x+wide+6)**2+.16*(y-height-(index===3?9:18))**2
     else if(!trigger)cost+=.073*(z+19-y*slope)**2
     else cost+=.64*(x+wide+10-22*press)**2+.10*(y-16)**2+.045*(z-91+36*press)**2
     if(cost<best){u=a;v=b;w=c;best=cost}
   }
   candidate(...source)
   if(prior[0]!==undefined)candidate(...prior)
   for(const a of (trigger?[-31,-15,5,29,53]:[-11,10,31,52,73]))for(const b of [8,37,66,95])candidate(a,b,.64*b)
   for(const r of [14,6,2]){
     const x=u,y=v,z=w
     for(const s of [-r,r]){
        candidate(x+s,y,z);candidate(x,y+s,z);candidate(x,y,z+s)
        candidate(x+s,y-s,z);candidate(x,y+s,z-s)
     }
   }
   for(let j=0;j<3;j++)source[j]+=pressure*((j===0?u:j===1?v:w)-source[j])
 }
 function thumb(tip){
   const target=stack?V(32,9,61):left?V(wide+12.4,height+35,seat.z*1000+9):V(26,-5,-30.4)
   target.sub(centre).multiplyScalar(.001).applyQuaternion(rotation.clone().invert())
   tip.lerp(target,pressure*(left?.85:.73))
 }
 function saddle(axis,start){
    if(left)return
    const goal=V(-17,3,-56).sub(centre).multiplyScalar(.001).applyQuaternion(rotation.clone().invert())
    axis.lerp(goal.sub(start).normalize(),pressure).normalize()
 }
 function thumbPole(axis){
    if(!left)axis.lerp(V(.17,-.28,-1).applyQuaternion(rotation.clone().invert()),pressure).normalize()
 }
 return {bend,thumb,saddle,thumbPole}
}

// For a wall the target is the plane touched by all five pads.
// Flatten the thumb saddle as well as the fingertips.
export function bracedGlove(amount){
 function bend(f,j,point,axis,curl){
   const row=[5.5-j*.67,5.6,2.1]
   for(let i=0;i<3;i++)curl[i]+=(row[i]-curl[i])*amount
 }
 function thumb(v){v.lerp(V(-.069,-.066,.014),amount)}
 function saddle(v){v.lerp(V(-.766,-.621,.16),amount).normalize()}
 function thumbPole(v){v.lerp(V(-.713,.54,-.254),amount).normalize()}
 return {bend,thumb,saddle,thumbPole}
}

// Convex supports of the open Q07 glove, sampled in wrist space.
// The palm and thumb pad are thicker than the ends of the fingers.
// Limit contact to the actual finite panel in the actor frame.
export function gloveSupport(){
 const sites=[
   [39,-156,18],[10,-169.5,16.4],[-16,-158,14.6],[-36,-134,15.2],
   [40,-112,18],[8,-121,18],[-30,-105,17],
   [41.5,-148,5],[39.6,-151,8],[12,-166,4],[-17.5,-155,5],
   [-42.5,-132,4],[-43,-100,-2],[-51.2,-55,6],[27,-104,-6],
   [-42,-131,15],[-41,-119,18],[9,-166,21],
   [-23,-13,-16],[23,-13,-16],[-20,11,-12],[20,11,-12],
   [-21,-46,-15],[19,-43,-16],[-27,-91,-10],[26,-88,-10],
   [42,-75,-5],[-52,-56,16.9],[-49,-52,8],[-11,-42,25.5],
   [21,-41,23],[-20,15,10],[21,15,9],[2,19,-12],[0,-14,-19]
 ]
 const cloud=sites.map(r=>V(...r).multiplyScalar(.001))
 const bounds={min:V(),max:V()}
 const plane={normal:V(0,0,-1),cloud,bounds,unilateral:true,height:0,strength:0}
 const pad={plane,pressure:0,frame:null,anchor:V(0,-.0495,.026),load:0}
 const surfaces=[null,pad]
 let contact=0
 return function touch(hand,face,guard,h){
    const pressure=hand.plant||0
    if(!guard||!hand.palmFrame||pressure<=.001){contact=0;return}
    // The fingers open over time. Reserve room for the curved knuckles
    // until the glove lies flat, even if a wall is approached rapidly.
    contact+=(pressure-contact)*(1-Math.exp(-22*h))
    for(let i=0;i<7;i++)cloud[i].z=sites[i][2]*.001+.047*(1-contact)**1.6
    const {dist,height}=guard,mid=face?.along??0,half=face?.span??Infinity
    bounds.min.set(mid-half-.012,-.012,-Infinity)
    bounds.max.set(mid+half+.012,height+.012,Infinity)
    pad.pressure=pressure
    const seated=clamp((contact-.726)/.25,0,1)
    const point=hand.point
    pad.load=point.x>bounds.min.x+.025&&point.x<bounds.max.x-.025&&point.y<height-.035?
       seated*seated*(3-2*seated)*pressure:0
    pad.frame=hand.palmFrame
    plane.height=.003-dist
    plane.strength=27800*pressure
    return surfaces
 }
}
