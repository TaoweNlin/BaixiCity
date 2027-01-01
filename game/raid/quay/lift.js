import {Build,P,PI,soft,stripe,bolts,lampshade} from './finish.js'
import {apronPlan} from './plan.js'
import {coverAsset} from './fixtures.js'
import {plate} from './plates.js'

// Quayside control modules fit against the existing wall profile. The
// indicator and mechanical selector share a pivot, visible from either lane.
function consoleUnit(base,parent,id,key,ink){
 const point=apronPlan[id]
 const q=base.at(point.s,0,point.r,-PI/2)
 soft(q,0,1.372,.032,.914,1.044,.097,P.iron,'metal',.058)
 soft(q,0,1.372,.081,.845,.98,.038,ink,'paint',.035)
 q.box(0,1.315,.102,.771,.794,.018,P.navy,'paint')
 plate(q,key,0,1.553,.114,.711,.315)
 q.box(0,1.87,.082,.988,.079,.207,P.grey,'metal')
 for(const f of [-1,1]){
   q.box(.397*f,1.265,.113,.032,.468,.042,P.trim,'metal')
   q.rod(.358*f,.442,.051,.029,.816,P.black,'rubber')
   for(const y of [.164,.628])q.box(.358*f,y,.067,.117,.048,.088,P.grey,'metal')
 }
 for(let i=0;i<6;i++)q.box(-.224,1.067+i*.039,.123,.192,.019,.031,P.slate,'metal')
 bolts(q,0,1.343,.113,.756,.878)
 q.rod(.124,1.149,.124,.157,.062,P.grey,'metal',PI/2)
 q.rod(.124,1.149,.159,.127,.017,P.black,'paint',PI/2)
 const parts=Build.buffered()
 parts.box(0,0,0,.051,.196,.059,ink,'neon')
 parts.box(0,.071,.032,.113,.043,.051,P.white,'paint')
 const handle=parts.finish({name:'quay/control/'+id}).root
 handle.rotation.order='YXZ';handle.rotation.y=-PI/2
 handle.position.set(point.s-.184,1.149,point.r+.124)
 parent.add(handle)
 let angle=0,target=0
 function position(t){angle=t;handle.rotation.z=(.5-t)*PI*.72}
 function set(on,instant=false){target=+on;if(instant)position(target)}
 set(false,true)
 return {set,tick(dt){if(angle<target)position(Math.min(target,angle+dt*6.5))}}
}

function gantry(base){
 const {s,r}=apronPlan.sling
 const p=base.at(s,0,r,-PI/2)
 // Fixed cross-member, bearing blocks and two guided legs.
 for(const d of [-1,1]){
   const x=3.48*d
   soft(p,x,.264,0,.51,.528,.742,P.iron,'metal')
   p.box(x,3.467,0,.31,6.19,.49,P.amber,'paint')
   for(const f of [-1,1]){
     const q=p.at(0,0,0,f<0?PI:0)
     q.box(x,3.433,.247,.448,6.063,.061,P.amber,'metal')
     q.box(x,3.33,.283,.239,5.726,.023,P.iron,'metal')
     q.box(x,1.08,.316,.41,1.71,.054,P.iron,'rubber')
     for(let i=0;i<5;i++)q.box(x,.473+i*.295,.349,.343,.126,.026,P.amber,'paint',0,0,-.316)
     q.box(x,2.022,.317,.343,.061,.034,P.mint,'lit')
     q.box(x,5.337,.31,.336,.876,.082,P.grey,'metal')
     for(let j=0;j<4;j++)q.box(x,5.132+j*.131,.359,.265,.052,.015,P.black,'metal')
     q.box(x*.889,5.941,.016,.213,1.118,.235,P.amber,'metal',0,0,d*.751)
   }
 }
 p.box(0,6.312,0,7.779,.662,.817,P.blue,'paint')
 for(const d of [-1,1]){
   const f=p.at(0,0,0,d===1?0:PI)
   f.box(0,6.287,.413,7.361,.375,.038,P.navy,'metal')
   stripe(f,0,6.075,.449,7.213,.111,P.amber,P.navy,28)
   for(const k of [-1,1]){
     f.box(k*2.436,6.374,.451,.928,.052,.044,P.light,'paint')
     f.box(k*2.668,6.253,.451,.454,.042,.044,P.mint,'lit')
     lampshade(f,k*3.315,6.601,.361,.448,P.amber)
   }
   f.box(0,6.312,.493,1.733,.766,.126,P.iron,'paint')
   plate(f,'hoist',0,6.312,.559,1.663,.703)
   f.box(0,6.797,.348,7.802,.133,.203,P.amber,'metal')
   f.box(0,5.907,.341,7.797,.15,.155,P.grey,'metal')
 }
 for(const d of [-1,1]){
   const x=d*2.563
   soft(p,x,6.666,0,.897,.521,2.617,P.slate,'metal')
   for(const f of [-1,1]){
     p.box(x,6.417,.997*f,.673,.272,.421,P.navy,'metal')
     p.rod(x,6.211,.998*f,.182,.632,P.black,'rubber',0,PI/2)
     for(const n of [-1,1])p.rod(x+.277*n,6.211,.998*f,.221,.046,P.amber,'metal',0,PI/2)
   }
 }
}

export function makeLift(base,parent,box){
 gantry(base)
 const uplink=consoleUnit(base,parent,'link','uplink',P.mint)
 const lever=consoleUnit(base,parent,'winch','winch',P.amber)
 const cargo=Build.buffered(),lines=Build.buffered()
 coverAsset(cargo,{...box,s:0,r:0})
 const cap=cargo.at(0,0,0,-PI/2)
 for(const d of [-1,1]){
   cap.box(0,2.634,.998*d,5.944,.164,.153,P.amber,'metal')
   cap.box(2.569*d,2.666,0,.284,.197,2.434,P.slate,'metal')
   for(const f of [-1,1]){
     soft(cap,2.562*d,2.768,.998*f,.359,.233,.252,P.amber,'paint')
     for(const n of [-1,1])lines.rod(.998*f,.5,2.563*d+.073*n,.021,1,P.black,'metal')
   }
 }
 const moving=cargo.finish({name:'quay/吊具与冷链箱'}).root
 const ropes=lines.finish({name:'quay/四点双绳'}).root
 parent.add(ropes,moving)
 let time=0
 const duration=2.35
 function apply(v){
    const y=3.008*v*v*(3-2*v)
    box.lift=y
    // The two collision sections reference this same height. Navigation
    // changes at head clearance, never while there is a partial sight gap.
    box.active=y<1.926
    moving.position.set(box.s,y,box.r)
    ropes.position.set(box.s,y+2.817,box.r);ropes.scale.y=6.221-ropes.position.y
 }
 function reset(){
   time=0;box.rising=false;box.cover=true
   lever.set(false,true);uplink.set(false,true);apply(0)
 }
 function raise(){
   if(box.rising)return false
   box.rising=true;box.cover=false;lever.set(true)
   return true
 }
 function tick(dt){
   lever.tick(dt);uplink.tick(dt)
   if(!box.rising||time>=duration)return
   time=Math.min(duration,time+dt)
   apply(time/duration)
 }
 reset()
 return {reset,raise,tick,box,interrupt(){uplink.set(true)},get ratio(){return time/duration}}
}
