// All signals are generated on the user's audio timeline. Nothing creates,
// connects to or resumes a hardware context in this module.
const tau=Math.PI*2
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const smooth=t=>(t=clamp(t),t*t*(3-2*t))
export const ramp=(from,to,x)=>smooth((x-from)/(to-from))
export const chase=(v,target,dt,tau)=>v+(target-v)*(1-Math.exp(-dt/tau))
function normalize(data,target){
 let mean=0,energy=0
 for(let i=0;i<data.length;i++){
  const q=data[i]
  mean+=q;energy+=q*q
 }
 mean/=data.length
 energy=Math.max(0,energy-data.length*mean*mean)
 const k=target/Math.max(.000001,Math.sqrt(energy/data.length))
 for(let i=0;i<data.length;i++)data[i]=clamp((data[i]-mean)*k,-.984,.984)
}

// One camshaft cycle covers two crank revolutions. Uneven ignition energy,
// slightly different valve times and intake turbulence prevent an oscillator
// from reading as a pitched musical note during steady-state cruising.
export const referenceRPM=2040
function camshaft(ctx,rng){
 const rate=ctx.sampleRate
 const cycles=41
 const seconds=cycles*120/referenceRPM
 const length=Math.round(seconds*rate)
 const exhaust=ctx.createBuffer(1,length,rate),intake=ctx.createBuffer(1,length,rate)
 const a=exhaust.getChannelData(0),b=intake.getChannelData(0)
 const n=Math.ceil(.047*rate),low=new Float32Array(n),high=new Float32Array(n)
 const pressure=new Float32Array(n)
 for(let i=0;i<n;i++){
  const t=i/rate
  const attack=1-Math.exp(-t*5637)
  const knock=Math.exp(-t*225)*Math.sin(tau*(151*t-1483*t*t))
  const chest=Math.exp(-t*111)*Math.sin(tau*(72*t-224*t*t))
  const vent=Math.exp(-t*346)*Math.sin(tau*(447*t-2900*t*t))
  low[i]=attack*(.709*knock+.53*chest+.147*vent)
  high[i]=attack*(.249*knock+.149*vent+.13*Math.exp(-396*t)*Math.sin(956*tau*t))
  pressure[i]=attack*Math.exp(-345*t)
 }
 const fire=[1.066,.393,.811,.721,.592,.473]
 const irregularity=[-.017,.062,-.049,.014,-.061,.026]
 let load=.87
 for(let j=0;j<cycles*6;j++){
  const k=j%6,travel=length/(cycles*6)
  load=.646*load+.354*(.86+.281*rng())
  const power=load*fire[k]*(.812+.371*rng())
  const index=Math.floor((j+.5+irregularity[k]+.103*(rng()-.5))*travel)
  let flutter=0
  for(let i=0;i<n;i++){
   const u=(index+i)%length
   flutter=.613*flutter+.387*(rng()*2-1)
   const puff=pressure[i]*flutter
   a[u]+=power*(low[i]+puff*.316)
   b[u]+=power*(high[i]+puff*.669)
  }
 }
 normalize(a,.24);normalize(b,.18)
 return {exhaust,intake}
}
function magnetic(ctx,rng){
 const n=ctx.sampleRate*3
 const result=ctx.createBuffer(1,n,ctx.sampleRate)
 const data=result.getChannelData(0)
 const modulation=new Float32Array(n)
 for(let i=0;i<n;i++)modulation[i]=rng()*2-1
 let buzz=0
 // Warm the stochastic filter with its own last samples across the wrap.
 for(let i=-192;i<n;i++){
  buzz=.928*buzz+.072*modulation[(i+n)%n]
  if(i<0)continue
  const t=tau*i/n
  const swing=.191*Math.sin(t*5)+.128*Math.sin(t*13)+.032*Math.sin(t*32)
  const phase=t*264+swing
  const rotor=.263*Math.sin(phase)+.227*Math.sin(phase*2+.17)+.095*Math.sin(phase*3+.38)
  const mesh=.041*Math.cos(phase*5.5+.132)+.014*Math.cos(phase*8.5)
  data[i]=(.872+.171*Math.sin(15*t)+.827*buzz)*(rotor+mesh)+buzz*.958
 }
 normalize(data,.237)
 return result
}
function airBuffer(ctx,rng,provided){
 const n=Math.round(ctx.sampleRate*3.781)
 const b=ctx.createBuffer(2,n,ctx.sampleRate)
 const shared=provided?.numberOfChannels?provided.getChannelData(0):null
 for(let channel=0;channel<2;channel++){
  const end=Math.ceil(ctx.sampleRate*.046)
  const d=new Float32Array(n+end)
  let x=0,y=0,z=0,w=1
  const ratio=provided?.sampleRate/ctx.sampleRate||1
  for(let i=0;i<d.length;i++){
   const u=shared&&!channel?shared[Math.floor(i*ratio)%shared.length]:rng()*2-1
   x=x*.978+u*.022
   y=y*.816+u*.184
   z=z*.374+u*.626
   if((i&127)===0)w=.911+.066*Math.sin(tau*(7*i/n+.37*channel))+.044*Math.sin(tau*(19*i/n+.61*channel))
   d[i]=(x*1.22+y*.713+z*.151)*w
  }
  // Crossfade the filter state over the seamless loop boundary.
  for(let i=0;i<end;i++){
   const a=smooth(i/end)
   d[i]=d[i]*a+d[n+i]*(1-a)
  }
  const out=b.getChannelData(channel)
  out.set(d.subarray(0,n));normalize(out,.217)
 }
 return b
}
function hit(ctx,rng,shape){
 const {duration,attack,release,lo,hi,noise,gain,cut}=shape
 const n=Math.round(duration*ctx.sampleRate)
 const b=ctx.createBuffer(1,n,ctx.sampleRate)
 const d=b.getChannelData(0)
 let colour=0,slow=0,phase=0
 const roll=1-Math.exp(-tau*cut/ctx.sampleRate)
 for(let i=0;i<n;i++){
  const t=i/ctx.sampleRate,u=i/n
  const rate=hi+(lo-hi)*Math.exp(-u*4.741)
  phase+=tau*rate/ctx.sampleRate
  const w=(1-Math.exp(-t/attack))*Math.exp(-t/release)*(1-smooth((u-.64)/.36))
  colour+=roll*(rng()*2-1-colour)
  slow+=.14*roll*(colour-slow)
  const pulse=(.696*Math.sin(phase)+.301*Math.sin(phase*1.91+.1))*Math.exp(-u*1.209)
  d[i]=w*(noise*(colour-slow)+pulse*gain)
 }
 return b
}
export function patches(host,opts){
 // The highest filter in the mix is 4.6 kHz. Use a lower source rate for
 // the generated beds, leaving the device and its output rate untouched.
 const ctx={sampleRate:Math.min(16000,host.sampleRate),createBuffer:(...args)=>host.createBuffer(...args)}
 let seed=(opts.seed??73)>>>0
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const base=camshaft(ctx,rnd)
 base.air=airBuffer(ctx,rnd,opts.noise)
 base.rotor=magnetic(ctx,rnd)
 const event=(duration,attack,release,lo,hi,noise,gain,cut)=>hit(ctx,rnd,{duration,attack,release,lo,hi,noise,gain,cut})
 base.clutch=event(.263,.0021,.056,116,47,.47,.687,1031)
 base.valve=event(.448,.017,.133,274,112,1.13,.036,3311)
 base.joint=event(.137,.0016,.031,137,74,.497,.688,1748)
 base.latch=event(.17,.0027,.039,207,88,.881,.543,1384)
 base.hiss=event(.668,.036,.209,185,164,1.077,.034,1626)
 base.wash=event(.874,.081,.326,82,53,1.346,.044,1139)
 return base
}
