import {acquisition} from '../raid/cover/reach.js'

// Input, presentation and discharge run on the same fixed simulation step.
// A press is a single edge, never a queue of future rounds. A committed
// burst and continuous pressure have different lifetimes from that edge.
// Sum the two actions in simulation ticks. Round the pair to an even
// count so the shared holster/hand-off point lands on an exact frame.
export const switchSeconds=1.05
const holster={'02':24,'08':22,'09':25,'36':27,'41':15}
const equip={'02':26,'08':25,'09':28,'36':32,'41':11}
export function exchangeDuration(from,to){
 // Emergency sidearm draw crosses the lower sling without shouldering
 // the first gun again. Keep both half-cycles on an exact simulation tick.
 const exit=to==='41'?Math.ceil((holster[from]??30)*.68):holster[from]??30
 return Math.ceil((exit+(equip[to]??32))*.5)/30
}
const grace=.100
const tapSeconds=.20,drawSeconds=.85,postSeconds=.654
const lift={'02':.060,'08':.053,'09':.068,'36':.088,'41':.037}
const crossing=q=>!!(q?.auto||q?.cross?.phase==='move')
const occupied=q=>!!q&&q.mode!=='post'
// Recompiling an arena after a distant crate breaks may replace every
// face object. Only changes to this post invalidate the trigger source.
const rail=q=>q?.face?.key??q?.face

export function makeTrigger(s){
 const t=s.trigger={phase:'inactive',reason:'',pending:false,buffered:false,burst:0,ready:false,boreDeg:null}
 let resume='',remaining=0,driven=false,fromAim=false,source=null,face=null,weapon='',moving=false
 s.liftSeconds=lift[s.id];s.weaponTolerance=2.5
 function publish(){
   s.queuedShot=t.pending||t.burst>0
   s.fireIntent=driven||s.queuedShot
 }
 function clear(){
   t.pending=t.buffered=driven=fromAim=false
   t.burst=remaining=0
   face=source=null
   publish()
 }
 function cancel(){
   resume='';s.held=false
   clear()
 }
 function phase(value,reason=''){
   t.phase=value;t.reason=reason;t.ready=value==='ready'
 }
 function reset(){
   cancel();phase('inactive')
   s.fireReserve=.7;s.weaponAligned=false
   t.boreDeg=null;moving=false
 }
 // The weapon, post and cover face form the context of a press. Recheck
 // after movement too: a face may be destroyed or a transfer may start
 // between sampling input and committing this tick's muzzle transform.
 function validate(){
   const q=s.cover||null,next=crossing(q)
   if(s.fireIntent&&(weapon!==s.id||q!==source||face!==rail(q)||occupied(q)||
      q?.box?.active===false||q?.box?.fuse||next&&!moving))cancel()
   moving=next
 }
 function down(unavailable,cool=0){
   if(s.traversal?.lock){
     // Store continuous finger pressure, never an edge. An up event,
     // interruption, weapon change or pause drops this immediately.
     if(!unavailable&&!s.downed&&!s.loading&&!s.inspect&&s.prop&&s.swap<0&&s.reload<0)resume=s.id
     return
   }
   if(s.held)return
   s.held=true
   if(unavailable||s.loading||!s.prop||s.downed||s.inspect||s.observing||occupied(s.cover)||t.burst)return
   const tail=s.reload>=0?(1-s.reload)*s.weapon.cycle:s.swap>=0?(1-s.swap)*(s.exchange||switchSeconds):0
   if(!tail&&cool>tapSeconds&&!s.weapon.auto)return
   source=s.cover||null;face=rail(source);weapon=s.id
   moving=crossing(source)
   // A held trigger may follow a deliberate traverse. Tapping during the
   // traverse must never leave a shot waiting at the opposite corner.
   const travel=moving||acquisition(source)!=='local'||source?.turning
   driven=(travel||!!s.weapon.auto)&&(s.swap<0||tail<=grace+1e-7)
   if(!travel&&tail<=grace+1e-7){
     fromAim=!!s.sighted
     const acquiring=source&&(tail>0||source.exposure<.95)
     remaining=tail+(acquiring?postSeconds:s.draw<.92&&!tail?drawSeconds:tapSeconds)
     t.pending=true;t.buffered=tail>0
   }
   publish()
 }
 function up(){
   resume='';s.held=driven=false
   const q=s.cover
   if(s.blocked||fromAim&&!s.sighted||occupied(q)||crossing(q)||q?.stopReason||q?.turning||
      s.coverTracking&&q?.exposure>.95)clear()
   else publish()
 }
 function aimUp(){
   if(!s.held&&(fromAim||s.cover))clear()
 }
 function tick(dt,input){
   s.weaponAligned=false
   const q=s.cover
   if(s.downed||s.inspect||s.raid?.active&&!s.raid.playing){cancel();return}
   if(s.traversal?.lock){
     if(s.held&&s.fireIntent&&!t.burst)resume=s.id
     s.held=false;clear();return
   }
   validate()
   if(resume&&!(s.traversal&&occupied(q))){
     if(resume===s.id&&!s.loading&&s.prop&&s.swap<0&&s.reload<0&&!occupied(q)&&!s.traversal?.cancel){
       weapon=s.id;source=q||null;face=rail(source);moving=crossing(source)
       s.held=driven=true
     }
     resume=''
   }
   if(!s.held&&q&&(q.stopReason||q.waitForEdge||Math.abs(input.side)>.2))clear()
   if(t.pending||t.burst){
     remaining-=dt
     if(remaining< -1e-7){
       t.pending=t.buffered=fromAim=false;t.burst=0
     }
   }
   s.liftSeconds=lift[s.id]??.06
   publish()
 }
 // Steering through the middle of a wall permits no shot. Retain only
 // a held order while the player deliberately moves towards an opening.
 function middle(){
   const live=s.held&&s.fireIntent&&!t.burst
   clear()
   if(live){weapon=s.id;source=s.cover;face=rail(source);driven=true;publish()}
 }
 function prepare(dt,first,rest){
   const combat=s.fireIntent||s.sighted||rest>0
   const target=combat?1:first<3?.7:.36
   s.fireReserve+=(target-s.fireReserve)*(1-Math.exp(-dt*(combat?18:2.2)))
 }
 // The final world matrix, including the entire character hierarchy,
 // must agree with the camera axis. Pose alignment alone is insufficient
 // after wall/limb corrections. All authored weapons use local +Z forward.
 function aligned(axis){
   const root=s.prop.root
   root.updateWorldMatrix(true,false)
   const m=root.matrixWorld.elements
   const dot=(m[8]*axis.x+m[9]*axis.y+m[10]*axis.z)/Math.hypot(m[8],m[9],m[10])
   t.boreDeg=Math.acos(Math.min(1,Math.max(-1,dot)))*180/Math.PI
   return s.weaponAligned===true&&t.boreDeg<=s.weaponTolerance
 }
 function consume(loaded){
   t.pending=t.buffered=fromAim=false
   t.burst=loaded?Math.max(0,(t.burst||s.weapon.burst||1)-1):0
   // A burst cannot remain suspended behind a tracking or transition gate.
   remaining=t.burst?s.weapon.rate+grace:0
   driven=!!(s.held&&s.weapon.auto)
   publish()
 }
 function reload(automatic){
   // An empty automatic can continue only under uninterrupted pressure.
   // Even in this case nothing survives an early release or a manual reload.
   if(!(automatic&&driven&&s.held&&s.weapon.auto)){cancel();return}
   t.pending=t.buffered=fromAim=false;remaining=t.burst=0;publish()
 }
 s.cancelTrigger=cancel
 reset()
 return {down,up,aimUp,reset,cancel,clear,middle,tick,prepare,validate,phase,aligned,consume,reload}
}
