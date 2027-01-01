import {acquirePCM} from './sound-cache.js'
// Authored offline foley. One small bank of deterministic one-shots per
// AudioContext, shared by rifle bursts, impacts, magazines and synth layers.
import {report,confirmation,shots as voices} from './impact-sound.js'
const clicks={
 draw:[515,.134,.48],open:[758,.071,.45],out:[640,.144,.41],insert:[336,.158,.65],
 close:[1630,.12,.65],tick:[3681,.041,.19],away:[447,.18,.31],empty:[1325,.056,.34]
}
const materials={
 brass:[.56,.31,2345,3897,5240],metal:[.4,.41,443,1210,2715],stone:[.28,.46,213,338,1560],
 wood:[.31,.41,173,224,678],glass:[.51,.44,1340,3711,5963],sea:[.52,.47,105,294,904]
}
const tones={form:[430,1350,.46]}
export function sample(name,sr=44100,variation=0){
 if(voices[name])return report(name,sr,variation)
 const mark=confirmation(name,sr)
 if(mark)return mark
 const c=clicks[name],e=tones[name],surface=materials[name]
 const size=c?c[1]+.02:e?e[2]+.09:surface?surface[0]+.042:.01
 const data=new Float32Array(Math.ceil(size*sr))
 let key=12347+variation*39071+name.charCodeAt(0)*57341+name.length*871
 const rnd=()=>{key=(Math.imul(1664525,key)+1013904223)>>>0;return key/2147483648-1}
 const phase=2*Math.PI
 const bend=.984+.018*(1+rnd())
 let lo=0,hi=0,mid=0,air=0
 for(let i=0;i<data.length;i++){
   const t=i/sr,j=t*bend,n=rnd()
   lo+=.036*(n-lo);mid+=.192*(n-mid);hi+=.71*(n-hi);air+=.009*(n-air)
   let y=0
   if(c){
    const [f,d,v]=c
    for(const [at,hz,g] of [[0,f,v],[d*.23,1.82*f,v*.67],[d*.41,.48*f,v*.24]]){
      const k=t-at
      if(k<0)continue
      y+=g*((hi-mid)*2.03+.28*Math.sin(phase*hz*k)+lo*1.25)*Math.exp(-k*12/d)
    }
    if(name==='draw'||name==='away')y+=(mid-lo)*.38*Math.sin(Math.PI*Math.min(t/d,1))
   }else if(surface){
    const [duration,level,a,b,f]=surface
    const l=t-(name==='brass'?.002:.039)
    if(l<0)continue
    const drop=Math.max(0,1-l/duration)
    const N=name==='stone'||name==='sea',P=name==='brass'||name==='glass'
    const delta=name==='brass'?.083:.046
    let grain=.0
    for(let k=0;k<(P?3:2);k++){
     const time=l-delta*(k===2?1.62:k)
     if(time<0)continue
     const life=time/duration,peak=Math.pow(.37,k)
     const ring=Math.sin(a*bend*phase*time)+.67*Math.sin(b*phase*time)+.49*Math.sin(f*phase*time)
     grain+=(N?(mid+lo*2.13+air*2.7)*.88:(hi-mid)*.59)*Math.exp(-life*(N?10:38))*peak
     grain+=ring*(P?.23:N?.038:.115)*peak*Math.exp(-life*(P?9:18))
    }
    if(name==='sea'){
      grain+=(.76*mid+1.16*lo+.22*hi)*Math.min(1,l*24)*drop*drop
      for(let h=1;h<=5;h++){
       const u=l-h*.049
       if(u>=0)grain+=Math.sin(phase*(668+h*109+u*1160)*u)*.19*Math.exp(-78*u)
      }
    }
    y=grain*level*drop
   }else if(e){
    const [a,b,d]=e
    const q=Math.min(1,t/d),p=phase*(a*j+.5*(b-a)*j*j/d)
    y=(.09*Math.sin(p)+.045*Math.sin(p*1.5)+(mid-lo)*.29)*Math.pow(Math.sin(Math.PI*q),1.3)
    if(t>.32)y+=.24*Math.sin((j-.32)*phase*430)*Math.exp(-34*(t-.32))
   }
   data[i]=Math.tanh(1.33*y)*.91
 }
 return data
}
const banks=new WeakMap()
export function equipmentSound(ctx,bus,name){
 let bank=banks.get(ctx)
 if(!bank){bank={byKey:new Map(),serial:Object.create(null),lastBurst:-Infinity};banks.set(ctx,bank)}
 // The third 08 take includes the closing catch. If a wall interrupted
 // a burst, restart on the light take after the inter-burst pause.
 if(name==='08'){
  if(ctx.currentTime-bank.lastBurst>.2)bank.serial[name]=0
  bank.lastBurst=ctx.currentTime
 }
 const variation=bank.serial[name]||0
 if(voices[name])bank.serial[name]=(variation+1)%3
 const key=name+' '+variation
 let buffer=bank.byKey.get(key)
 if(!buffer){
  buffer=acquirePCM(ctx,'player',name,variation,sample)
  bank.byKey.set(key,buffer)
 }
 const src=ctx.createBufferSource()
 src.buffer=buffer;src.connect(bus);src.onended=()=>src.disconnect()
 src.start()
}
