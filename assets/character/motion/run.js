import {curves} from '@arcforge2/animation'
import {padOffset} from '@arcforge2/animation'
import {clamp,lerp,smoothstep as ramp} from '@arcforge2/core'
const cycle=t=>t-Math.floor(t)
function loop(keys){
 const last=keys.at(-1),second=keys[1]
 const f=curves([[last[0]-1,...last.slice(1)],...keys,[1,...keys[0].slice(1)],[1+second[0],...second.slice(1)]])
 return t=>f(cycle(t))
}
// A stride starts with the right foot landing. Curves here use the same
// phase as the planted shoe, including when the motor changes speed.
// Height, spine pitch and chin follow the two loading events.
const weight=loop([
 [0,93.7,38,10],[.14,90.6,39.8,11.7],[.315,87.4,42.3,14.8],
 [.47,88.2,41.2,13.9],[.63,91.6,38.1,10.6],[.808,95.2,36.7,9.8]
])
// The lighter shoe rolls off earlier. Load the knee in the first half
// of support, then extend into toe-off. Normal and dash each have an
// independent vertical excursion but share the planted-foot phase.
const spring=loop([
 [0,93.84,93.28],[.09,92.76,92.05],[.182,91.7,90.9],[.249,91.6,90.7],
 [.345,92.4,91.2],[.433,93.4,92.8],[.534,94.6,95.2],
 [.653,95.7,96.62],[.756,95.68,96.47],[.856,94.99,95.06],[.959,94.13,93.69]
])
// Lateral travel, pelvic tilt and yaw, chest roll and yaw. The ribcage
// reverses later than the belt. Keep the head inside the travelling arc.
const twist=loop([
 [0,-.9,-5.4,16,4.8,-14.8],[.112,-2.62,-6.9,11,6.25,-13.9],
 [.224,-3.62,-3.5,-.8,3.1,-5.1],[.33,-3.06,1.7,-10.2,-1.6,5.1],
 [.423,-1.15,4.2,-14.7,-3.78,11.9],
 [.50,.9,5.4,-16,-4.8,14.8],[.612,2.62,6.9,-11,-6.25,13.9],
 [.724,3.62,3.5,.8,-3.1,5.1],[.83,3.06,-1.7,10.2,1.6,-5.1],
 [.923,1.15,-4.2,14.7,3.78,-11.9]
])
// Stance pitch. Then swing travel relative to release, clearance and toe
// angle. An opening knee, heel recovery and extension have separate keys.
const sole=curves([[0,-4],[.21,-.3],[.48,1.35],[.75,15.4],[1,37.5]])
const flight=curves([
 [0,0,0,37.5],[.072,-14,5.6,56],[.157,-26,16.2,68],
 [.255,-32,29,77],[.344,-28,39.5,82],[.463,-11,45.4,79],
 [.582,10,36.4,68],[.681,29,25.8,45],[.76,47,17.4,26],
 [.84,65,10.7,9],[.929,78,4.4,-2],[1,70,0,-4]
])
// Upper arm and forearm angles measured forward from vertical, then
// absolute elbow and palm distances from the centre line. The hand opens
// behind the hip. On its return it folds toward the opposite collar.
const pump=loop([
 [0,-78,-27,.204,.268,.27],[.088,-73,-12,.214,.28,.22],
 [.166,-57,15,.248,.264,.24],[.251,-35,47,.253,.202,.35],
 [.338,-7,77,.225,.149,.47],[.417,12,106,.218,.099,.55],
 [.506,24,125,.223,.071,.58],[.592,13,119,.219,.081,.54],
 [.686,-6,94,.213,.126,.46],[.765,-33,62,.233,.213,.41],
 [.849,-59,16,.229,.27,.32],[.939,-74,-18,.205,.277,.28]
])
export function runCycle(s,a,dt,free){
 const m=s.stride,cycle0=m?.cycle??a.runningCycle??0
 const valid=m?.directed&&!m.brake&&free>.0001
 const amp=valid?ramp(.07,.969,m.gaitWeight||0)*(1-ramp(.16,.79,m.lateral||0))*free:0
 const high=clamp(m?.gaitDrive||0,0,1)
 const phase=a.runningCycle=cycle0
 const prior=a.runMix||0
 a.runMix=lerp(prior,amp,1-Math.exp(-dt*(amp>prior?33:17)))
 if(amp<.0001)return
 const [up,lean,chin]=weight(phase*2)
 const [x,roll,hips,bank,yaw]=twist(phase)
 const mix=(i,t)=>s[i]=lerp(s[i],t,amp)
 const [low,rise]=spring(phase*2)
 mix(0,a.precision?lerp(low,rise,high):up-.93*high)
 // Retain the deep race lean for sprint. A daily run opens the chest,
 // shortens the recovering heel arc and follows a lighter arm swing.
 const jog=a.precision?1-high:0
 mix(1,hips*(1-.176*jog));mix(2,yaw*(1-.192*jog));mix(3,lean+high*4.65-13.91*jog);mix(4,(-.57*bank+.37*yaw+.69*x)*(1-.27*jog))
 mix(5,-yaw*.95*(1-.2*jog));mix(6,chin-lean*.42+1.81*jog)
 const prev=m.x,move=lerp(prev,x,amp)
 const span=clamp(100*m.length,205,389)
 const duty=clamp(79/span,.207,.342)
 const lead=a.precision?29.7+1.1*high:32.5+2.7*high
 const end=lead-span*duty+padOffset(-4)-padOffset(37.5)
 for(let j=0;j<2;j++){
   const phi=cycle(phase+j*.5),side=j?1:-1,k=7+6*j
   const contact=phi<duty
   let pitch,z,gap,open=0
   if(contact){
     pitch=sole(phi/duty)[0]
     z=lead-span*phi+padOffset(-4)-padOffset(pitch)
     gap=0
   }else{
     const t=(phi-duty)/(1-duty)
     const [dz,h,q]=flight(t)
     pitch=q
     gap=h*(1+.057*high-.144*jog)
     z=end+dz+((lead-end)-70)*ramp(0,1,t)
     if(a.precision){
       // Match ankle velocity on both sides of each ground contact.
       const a0=clamp(t/.072,0,1),a1=clamp((t-.929)/.071,0,1)
       z+=span*(1-duty)*(.071*a1*a1*(1-a1)-.072*a0*(1-a0)**2)
       gap+=1.56*Math.sin(Math.PI*a1)**2
     }
     open=ramp(.06,.55,t)*(1-ramp(.58,.94,t))
   }
   const lane=side*(3.16+4.56*open)
   s[k]=lerp(s[k]+prev,lane,amp)-move
   mix(k+1,z);mix(k+2,gap);mix(k+3,side*2.42);mix(k+4,pitch)
   mix(k+5,side*(-3.8+1.42*open))
   const f=m.feet[j]
   if(amp>.5)f.contact=contact
   f.clear=s[k+2];f.soleGap*=1-amp
 }
 m.roll=lerp(m.roll,roll,amp);m.x=move
 m.sprint=lerp(m.sprint,.14,amp)
}
export function runningArm(a,i){
 const phi=(a.runningCycle||0)+i*.5
 const arc=pump(phi)
 if(a.precision){
    const trail=Math.max(0,Math.cos(2*Math.PI*(phi-.052)))**1.54
    const drive=a.relay?.sprint??0
    const easy=1-drive
    arc[0]-=(4.8+8.7*drive-14.61*easy)*trail
    arc[1]-=(10.5+25.3*drive-14.81*easy)*trail
    arc[0]-=easy*3.7*Math.max(0,-Math.cos(2*Math.PI*phi))
    arc[1]-=easy*5.7*Math.max(0,-Math.cos(2*Math.PI*phi))
    arc[3]+=.035*easy*Math.max(0,-Math.cos(2*Math.PI*phi))
    arc[2]-=.009*trail
    arc[3]-=.021*trail
    // Turn outward before the glove passes the hip. The original hand
    // target cut directly through the clearance margin on its way up.
    const pass=t=>Math.exp(-(((cycle(phi)-t)/.071)**2))
    arc[3]+=(.036+.011*drive)*pass(.207)+(.044+.006*drive)*pass(.778)
    arc[4]+=(.086+.069*drive)*trail
 }
 return arc
}
