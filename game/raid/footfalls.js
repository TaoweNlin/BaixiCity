import {Vector3} from 'three'
import {clamp} from '@arcforge2/core'

// A short contact patch followed by a second, quieter outsole strike.
// Contact transients use filtered noise, the equipment rides the rebound.
export function soleClip(name,sr=24000,take=0){
 const heavy=name==='plated',armor=name==='kit'||heavy
 const room=heavy?.318:.247
 const wave=new Float32Array(Math.ceil(sr*room))
 let k=(40337+2781*take+(heavy?39:armor?51:0))|0
 const noise=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/2147483648-1)
 const tau=2*Math.PI
 const width=[.71,1.04,.849][take%3]+noise()*.112
 const strike=.043+.015*noise()+(heavy?.014:0)
 const delay=.079+noise()*.021
 const sole=heavy?71:armor?82:95
 const rate=sole*(1+noise()*.108)
 const metal=1565+noise()*328
 const lpf=f=>1-Math.exp(-tau*f/sr)
 const a=lpf(139),b=lpf(562),c=lpf(1638),d=lpf(5230)
 let bass=0,low=0,mid=0,grit=0,phase=0,steel=0,snap=0
 const decay=(t,p)=>t<0?0:Math.min(1,t/.0022)*Math.exp(-t/p)
 for(let i=0;i<wave.length;i++){
    const t=i/sr,r=noise(),s=t-strike,drag=t-delay
    bass+=(r-bass)*a;low+=(r-low)*b;mid+=(r-mid)*c;grit+=(r-grit)*d
    phase+=tau*rate*(.786+.531*Math.exp(-t*54)+bass*.53)/sr
    const dull=decay(t,width*(heavy?.066:.041))*Math.min(1,t/.007)
    const press=decay(s,width*.025)*Math.min(1,Math.max(0,s/.006))
    const impulse=decay(t,.006)+.83*decay(s,.011)
    const pad=.218*Math.sin(phase)+.101*Math.sin(1.663*phase+.34)+.071*Math.sin(3.71*phase)
    const rubber=(pad+.862*bass+.165*low)*dull+
          (.223*low+.693*bass+.052*Math.sin(phase*1.51))*press
    const scuff=(mid-low)*(.19*decay(t-.006,.043)+.263*press)+.134*(grit-mid)*impulse
    const cloth=(grit-low)*(.063*decay(drag,.055)+.035*decay(s,.032))*(1+.56*Math.sin(178*t+2*take))
    snap+=(grit-snap)*.81
    if(armor){
      const buckle=decay(drag,.016)+.56*decay(drag-.031,.013)
      steel=((grit-mid)*.146+.047*Math.sin(tau*metal*t)+.025*Math.sin(tau*2.49*metal*t))*buckle
    }
    const echo=i>sr*.062?wave[i-Math.round(sr*.062)]*.069:0
    wave[i]=Math.tanh((rubber+scuff+cloth+steel+.064*(r-snap)*impulse)*(heavy?1.34:1.09)+echo)*Math.min(1,(wave.length-1-i)/236)
 }
 return wave
}

// Called once, just after the skeleton update. Detect the same contact the
// foot IK solved. Neither a held low stance nor an idle toe emits a step.
export function makeFootfalls({arena,rig,listener,emit,spatial}){
 const eye=new Vector3(),ankle=new Vector3(),contacts=new WeakMap()
 return function walk(people,clock){
   for(const m of people){
     if(!m.alive)continue
     const feet=rig.inspect(m)?.h?.travel?.step
     if(!feet)continue
     const bits=(feet[0].planted?1:0)|(feet[1].planted?2:0)
     let track=contacts.get(m)
     if(!track){contacts.set(m,{bits,next:0,serial:m.citizen%3||0});continue}
     const down=bits&~track.bits
     track.bits=bits
     if(!down||!(m.speed>.48)||clock<track.next)continue
     track.next=clock+(m.boss?.201:.158)
     const x=m.x-listener.x,z=m.z-listener.z,d2=x*x+z*z
     if(d2>22*22)continue
     const closeness=1-clamp((Math.sqrt(d2)-3)/19,0,1)
     const level=(m.boss?.643:m.elite?.523:.437)*(.39+.61*clamp(m.speed/3.31,0,1))
     const side=down&1?0:1
     eye.set(listener.x,listener.y+1.29,listener.z)
     ankle.copy(feet[side].world);ankle.y=m.y+.224
     const wall=arena.segment(eye,ankle,.016,.11)
     const gain=level*closeness*(wall?(wall.body?.ref?.h>1.42?.43:.77):1)
     if(gain<.035)continue
     const take=++track.serial%3
     emit({raid:true,name:m.boss?'plated':m.elite?'kit':'sole',take,foot:side,
       rate:(side?.967:1.029)+.014*Math.sin(.831*track.serial),...spatial(ankle,gain)})
   }
 }
}
