import {clamp} from '@arcforge2/core'
import {Vector3} from 'three'

// Material contact is short and local. A boot, jacket and cabinet do not
// produce an equipment click each time the player changes locomotion mode.
export function contactSound(name,sr,take=0){
 const slide=name==='wallCloth',metal=name==='wallPanel',wood=name==='wallTimber'
 const duration=slide?.251:metal?.396:.323
 const data=new Float32Array(Math.ceil(sr*duration)),tau=2*Math.PI
 let seed=94711+677*take+(metal?107:wood?43:0)
 const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648-1)
 const pitch=1+.064*noise(),bounce=.052+.013*noise()
 let air=0,low=0,body=0,grain=0
 const lpf=h=>1-Math.exp(-tau*h/sr)
 const a=lpf(115),b=lpf(560),c=lpf(1750),d=lpf(5460)
 const decay=(t,r)=>t<=0?0:Math.min(t/.003,1)*Math.exp(-t/r)
 for(let i=0;i<data.length;i++){
   const t=i/sr,v=noise(),p=tau*t*pitch
   low+=(v-low)*a;body+=(v-body)*b;grain+=(v-grain)*c;air+=(v-air)*d
   const rub=(grain-body)*.56+(air-grain)*.155+.241*body
   const stitch=.67+.29*Math.cos(107*t)+.14*Math.sin(371*t)
   let sample=rub*stitch*Math.min(1,t/.031)*Math.exp(-t*14)
   if(!slide){
     const thump=decay(t,.045)+.53*decay(t-bounce,.024)
     sample+=(low*1.37+body*.34+.166*Math.sin(p*(91+54*Math.exp(-48*t))))*thump
     const strike=.51*decay(t,.009)+.25*decay(t-bounce,.013)
     sample+=strike*(air-body)
     if(metal)sample+=(.106*Math.sin(p*204)+.057*Math.sin(p*336)+.029*Math.sin(p*1008))*decay(t,.092)
     if(wood)sample+=(.174*Math.sin(p*131)+.097*Math.sin(p*328)+.112*grain)*decay(t,.051)
   }
   data[i]=Math.tanh(sample*1.34)*Math.min(1,(data.length-i-1)/288)
 }
 return data
}

export function coverFoley({hero,a,emit}){
 const pt=new Vector3(),ground=[0,0],air=[false,false],peak=[0,0]
 let current=null,previous='',speed=0,voice=0,free=0,cloth=0,exposure=0
 const play=(name,gain,pan=0,rate=1)=>{
   const take=voice++%3
   emit({raid:true,name,take,pan,gain,rate:rate*(1+.027*Math.sin(voice*2.47))})
 }
 function reset(){current=null;previous='';speed=exposure=free=cloth=0;air.fill(false);peak.fill(0)}
 function tick(q,now){
   if(!q){if(current)reset();return}
   if(q!==current){reset();current=q}
   const entering=previous&&previous!=='post'&&q.mode==='post'
   if(entering){
     const material=q.box.kind==='crate'?'wallTimber':q.low?'wallConcrete':'wallPanel'
     play(material,previous==='corner'?.246:.47,q.side*.09,q.low?.93:1.02)
     free=now+.113
   }
   if((q.mode!==previous&&q.mode!=='post'||q.exposure>.27&&exposure<=.27)&&now>=cloth){
     play('wallCloth',q.mode==='post'?.227:.381,.06*q.side,q.mode==='rush'?1.21:1)
     cloth=now+.261
   }
   // Measure heel, ball and toe in the final corrected foot orientation.
   // A knee tuck or a held idle must never loop a walking sample.
   const p=hero.pose
   for(let j=0;j<2;j++){
     const leg=j?p.left:p.right
     let floor=Infinity
     for(const [z,y] of hero.profile.soleMM){
        pt.set(0,-y*.001,z*.001).applyQuaternion(leg.q)
        floor=Math.min(floor,leg.ankle.y+pt.y)
     }
     if(floor>.018)air[j]=true
     peak[j]=Math.max(peak[j],floor)
     if(air[j]&&floor<.009){
       if(now>=free&&Math.max(speed,a.speed)>.37&&floor<ground[j]){
         const power=clamp(.227+.059*a.speed+peak[j]*.52,.222,.61)
         play('sole',power*(q.low&&q.mode==='post'?.72:1),j?-.112:.112,j?.983:1.087)
         free=now+.119
       }
       air[j]=false;peak[j]=0
     }
     ground[j]=floor
   }
   previous=q.mode;speed=a.speed;exposure=q.exposure
 }
 return {tick,reset}
}