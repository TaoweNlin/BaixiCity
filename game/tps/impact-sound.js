// Deterministic, mono pressure transients for the offline game. Each take
// has separate gas, action and harbour reflection timings, not just pitch.
const tau=Math.PI*2
const voice=(body,tail,crack,gas,caseHz,unlock,close,reflect,duration,level)=>({
 body,tail,crack,gas,caseHz,unlock,close,reflect,duration,level
})
export const shots={
 '02':voice(133,.086,1.02,1.06,1820,.023,.056,.107,.56,.82),
 '08':voice(167,.059,1.12,.84,2620,.015,.042,.079,.43,.74),
 '09':voice(104,.118,.88,1.28,1380,.034,.082,.139,.68,.87),
 '36':voice(81,.179,1.08,1.34,1130,.205,.394,.198,1.04,.95),
 '41':voice(195,.054,1.18,.71,2130,.018,.047,.062,.37,.72)
}
function random(seed){
 let k=seed|0
 return ()=>{k=(Math.imul(1664525,k)+1013904223)>>>0;return k/2147483648-1}
}
function edge(data,sr,at,frequency,decay,level,rng){
 const start=Math.floor(at*sr),count=Math.min(data.length-start,Math.ceil(6*decay*sr))
 const phase=tau*frequency/sr,d=Math.exp(-1/(decay*sr))
 let y=0,k=level
 for(let i=0;i<count;i++,k*=d){
   const v=rng(),x=i*phase
   y+=.47*(v-y)
   data[start+i]+=(.56*(v-y)+.27*Math.sin(x)+.14*Math.sin(1.63*x))*k*Math.min(1,i/(.0006*sr))
 }
}
export function report(name,sr,take){
 const p=shots[name],rng=random(74119*Number(name)+60781*take+841)
 const wave=new Float32Array(Math.ceil(p.duration*sr))
 const lp=f=>1-Math.exp(-tau*f/sr)
 const a=lp(122),b=lp(643),c=lp(3197),d=lp(9380)
 const shape=1+.035*rng(),frequency=tau*p.body*shape/sr
 const close=name==='41',bolt=name==='36',rapid=name==='08'
 const recoil=p.gas*(rapid?[.94,.98,1.08][take%3]:1)
 const broad=Math.exp(-1/(p.tail*sr)),quick=Math.exp(-1/(.217*p.tail*sr))
 const fast=Math.exp(-1/(sr*(.0056+.002*p.crack))),bend=Math.exp(-1/(.0087*sr))
 let low=0,body=0,high=0,air=0,phase=0,load=1,hit=1,snap=1,pitch=1
 for(let i=0;i<wave.length;i++){
   const n=rng(),t=i/sr
   low+=a*(n-low);body+=b*(n-body);high+=c*(n-high);air+=d*(n-air)
   const edge=(air-high)*1.53+(high-body)*.84
   const blast=p.crack*(edge*2.1+.79*(body-low))*snap*Math.min(1,3500*t)
   phase+=frequency*(.57+.96*pitch+.014*low)
   const cone=(.62*Math.sin(phase)+.17*Math.sin(1.71*phase))*Math.min(1,t*715)
   const shell=(.73*(high-body)+1.81*(body-low)+low*2.62)*hit
   const pressure=cone*(.58*hit+.51*load*load)
   const exhaust=(body*.73+low*1.96)*load*Math.min(1,t*93)
   wave[i]=(blast+recoil*(shell+pressure+exhaust))*Math.min(1,t*9600)
   load*=broad;hit*=quick;snap*=fast;pitch*=bend
 }
 // Sliding mass leaves the breech, then returns under spring tension.
 // The long rifle has a separate, audible bolt stroke late in the decay.
 const open=p.unlock*(1+.042*rng()),shut=p.close*(1+.026*rng())
 edge(wave,sr,open,p.caseHz*shape,.0065,close?.65:.39,rng)
 edge(wave,sr,shut,p.caseHz*.63,.009,close?.78:bolt?.49:.39,rng)
 edge(wave,sr,shut+.006,p.caseHz*1.12,.0051,.19,rng)
 if(bolt)edge(wave,sr,open+.033,p.caseHz*.45,.023,.28,rng)
 if(rapid&&take===2)edge(wave,sr,shut+.027,3277,.011,.28,rng)
 const early=Math.floor(sr*(.033+.006*rng())),mid=Math.floor(sr*(.092+.009*rng()))
 const far=Math.floor(sr*(.171+.013*rng())),last=Math.floor(sr*(.267+.016*rng()))
 let echo=0,hp=0
 const room=lp(2470),dc=lp(28)
 for(let i=0;i<wave.length;i++){
   const inRoom=(i>=early?wave[i-early]:0)+(i>=mid?wave[i-mid]*.86:0)
      +(i>=far?wave[i-far]*.63:0)+(i>=last?wave[i-last]*.36:0)
   echo+=room*(inRoom-echo)
   const value=wave[i]+echo*p.reflect
   hp+=dc*(value-hp)
   wave[i]=.938*Math.tanh(1.47*p.level*(value-hp))*Math.min(1,(wave.length-1-i)/(sr*.018))
 }
 return wave
}

const contacts={
 hit:[.113,1010,.009,.38],armor:[.17,2560,.026,.36],crit:[.192,1940,.018,.41],
 break:[.32,1760,.023,.47],interrupt:[.313,1160,.026,.45],kill:[.304,846,.024,.54]
}
export function confirmation(name,sr){
 const config=contacts[name]
 if(!config)return null
 const [duration,frequency,life,gain]=config
 const wave=new Float32Array(Math.ceil(duration*sr)),rng=random(frequency+2011)
 const hard=name==='break'||name==='armor',cut=name==='interrupt',finish=name==='kill'
 const delay=.009
 edge(wave,sr,delay,frequency,life,gain*1.55,rng)
 edge(wave,sr,delay+.004,frequency*.51,life*.83,gain,rng)
 if(hard){
   edge(wave,sr,delay+.012,frequency*1.34,.026,.33,rng)
   if(name==='break'){
     // A short spray of individual brittle fractures, followed by a latch.
     for(let j=0;j<7;j++)edge(wave,sr,.025+.011*j+.004*rng(),2380+1410*rng(),.01+.006*rng(),.42-.036*j,rng)
     edge(wave,sr,.107,666,.021,.29,rng)
   }
 }else if(cut||finish){
   edge(wave,sr,.056,cut?2320:1470,.023,.61,rng)
   edge(wave,sr,.063,cut?1250:364,.037,.47,rng)
   if(cut)edge(wave,sr,.111,727,.023,.43,rng)
 }else if(name==='crit')edge(wave,sr,.032,2840,.025,.42,rng)
 const span=finish?.11:cut?.085:.047
 for(let i=0;i<wave.length;i++){
   const t=i/sr-delay
   const punch=t<=0?0:Math.sin(t*tau*(finish?103:hard?259:164))*Math.exp(-t*3.17/span)*.19
   wave[i]=Math.tanh((wave[i]+punch)*1.26)*.81
 }
 return wave
}
