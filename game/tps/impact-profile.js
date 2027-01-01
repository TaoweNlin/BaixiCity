// The same fixed-step profile drives the player's sight, shot cone and
// gesture. No target lookup or change to the physical alignment gates.
// Two exponential rates produce an analytic pulse with a known peak.
function profile(pitch,aimPitch,side,attack,recovery,returnRate,stock,scatter,settle,flash,pattern,handling){
 const peakTime=Math.log(attack/recovery)/(attack-recovery)
 const norm=1/(Math.exp(-recovery*peakTime)-Math.exp(-attack*peakTime))
 return {pitch,aimPitch,side,attack,recovery,returnRate,stock,scatter,settle,flash,pattern,norm,...handling}
}
export const dynamics={
 '02':profile(.0126,.0064,.00273,84,13.1,16.3,.98,.0036,5.7,.95,[.42,.21,-.28,-.58,-.31,.13,.33],
    {aimed:.0018,moving:.0014,carry:.24,braced:.11,plant:25,climb:.036,blind:.032}),
 '08':profile(.0096,.0034,.00208,99,18.7,20.2,.89,.0021,9.2,.82,[-.27,.09,.46],
    {aimed:.00081,moving:.0048,carry:.14,braced:.15,plant:17,climb:0,blind:.038}),
 '09':profile(.0201,.0116,.00452,65,9.11,12.4,1.13,.0079,3.56,1.14,[.46,.73,.18,-.16,-.41,-.31],
    {aimed:.00235,moving:.0062,carry:.36,braced:.34,plant:11,climb:.083,blind:.046}),
 '36':profile(.0314,.0148,.0045,55,7.6,11.8,1.08,.0103,4.2,1.36,[.67],
    {aimed:.00022,moving:.0108,carry:.23,braced:.26,plant:8.9,climb:0,blind:.076}),
 '41':profile(.0127,.0063,.0032,107,17.8,19.7,.96,.0047,6.2,.74,[.64,.34,-.42,.29],
    {aimed:.0032,moving:.0025,carry:.43,braced:.06,plant:29,climb:.052,blind:.027})
}

// Fast turns and footwork open the cone immediately. After a stop the
// heavier sights take longer to steady. Only a planted peek earns support.
const support=(s,p)=>1-p.braced*(s.cover?.peek||0)*(s.stability??1)
export function updateSpread(s,bloom){
 const w=s.weapon,p=dynamics[w.id]
 const step=s.speed/w.strafe,turn=Math.max(0,(Math.abs(s.turn)-.46)/4.1)
 const motion=Math.min(1,Math.max(step,turn,s.sprint,s.grounded?0:1,
    (1-s.stability)*Math.exp(-p.plant*s.dt)))
 s.stability=1-motion
 const hip=w.spread*(1+.62*motion)+bloom
 const aimed=p.aimed+p.moving*motion+bloom*p.carry
 const cone=(hip+(aimed-hip)*s.aim)*support(s,p)
 s.spread=cone+(s.grounded?0:w.spread*1.37)
 if(s.cover?.blind>.025)s.spread=Math.max(p.blind,s.spread*2.1)
}

export function response(s,noise){
 const w=s.weapon,p=dynamics[w.id]||dynamics['02'],last=s.detail
 const rapid=last?.id===w.id&&s.clock-last.time<=w.rate*1.34
 // Read the actual unspent burst count before the trigger consumes a shot.
 const index=w.burst?w.burst-(s.trigger.burst||w.burst):p.climb&&rapid?(last.index||0)+1:0
 const aim=s.aim,brace=support(s,p)
 const n=p.pattern[index%p.pattern.length]+noise*.28
 // The final shot of the burst has the strongest pulse, after the two
 // fast follow-up sight samples have already been taken.
 const weight=w.burst?(index===2?1.47:.88+index*.095):1+Math.min(5,index)*p.climb
 const peak=p.pitch+(p.aimPitch-p.pitch)*aim
 return {profile:p,index,vertical:peak*brace*weight,
    lateral:p.side*brace*(1-.49*aim)*n,roll:n*p.stock*(1-.4*aim),
    stock:p.stock*Math.min(1.05,weight),flash:p.flash*(w.burst?weight:1),
    scatter:p.scatter*(index===0?.78:weight)}
}

export function makeRecoil(){
 const pulses=Array.from({length:12},()=>({shot:null,age:0}))
 const pose={pitch:0,yaw:0,roll:0,zoom:0}
 let next=0
 function push(shot){
   const slot=pulses[next++%pulses.length]
   slot.shot=shot;slot.age=0
 }
 function reset(){
   for(const p of pulses)p.shot=null
   next=0;pose.pitch=pose.yaw=pose.roll=pose.zoom=0
 }
 function step(dt){
   let pitch=0,yaw=0,roll=0,zoom=0
   for(const packet of pulses){
     const impulse=packet.shot
     if(!impulse)continue
     const t=packet.age+=dt,p=impulse.profile,x=t*p.recovery
     if(x>6.8){packet.shot=null;continue}
     const k=p.norm*(Math.exp(-x)-Math.exp(-t*p.attack))
     pitch+=impulse.vertical*k
     yaw+=impulse.lateral*k*(1-.57*x)
     roll+=impulse.roll*k*Math.cos(2.5*x)*Math.exp(-.31*x)
     zoom+=impulse.flash*k*Math.exp(-2.92*x)
   }
   pose.pitch=Math.min(.089,pitch);pose.yaw=yaw;pose.roll=roll;pose.zoom=zoom
   return pose
 }
 return {push,step,reset}
}

// One order of precedence for the hit glyph, spatial accent and number.
export function confirmKind(outcome,critical=false){
 if(outcome?.destroyed)return 'kill'
 if(outcome?.disrupted)return 'interrupt'
 if(outcome?.broken)return 'break'
 if(outcome?.plated)return 'armor'
 return critical||outcome?.part==='head'?'crit':'hit'
}
export const markerLife={hit:.158,armor:.173,crit:.235,break:.33,interrupt:.37,kill:.39}
