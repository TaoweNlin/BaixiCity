import {sample} from '../tps/sound.js'
import {soleClip} from './footfalls.js'
import {contactSound} from './cover/sound.js'

// Procedural field sounds and a single offline speech bank. Both have the
// same positional mix in real time and during frame-stepped QA captures.
export const rifles={rifleA:'08',rifleB:'09',rotor:'02',rail:'36',launcher:'36'}
const events={
  blast:[1.57,134,36,1.5],boom:[1.27,112,47,1.41],splinter:[.48,560,138,.93],
  gate:[1.34,131,250,.53],pass:[.145,2260,476,.43],fuse:[.17,145,838,.39],
  shield:[.24,1294,148,.37],tissue:[.172,363,98,.38],break:[.56,1460,110,.47],
  shatter:[.33,1847,857,.38],steel:[.55,978,444,.33],
  read:[1.19,363,951,.19],accept:[.56,491,1236,.31],
  lure:[1.2,481,946,.34],capacitor:[1.34,182,2574,.46],
  checkpoint:[.84,523,1177,.244],success:[2.56,294,1320,.42],
  fail:[1.29,413,56,.39],med:[.65,188,622,.33],repair:[.34,748,1202,.16],
  pause:[.2,1177,331,.18],resume:[.21,331,1177,.18]
}
const effects=['blast','boom','splinter','gate','pass','fuse','tissue','shield','steel','break','shatter']
export function clip(name,sr=24000,index=0){
 if(name.startsWith('wall'))return contactSound(name,sr,index)
 if(name==='sole'||name==='kit'||name==='plated')return soleClip(name,sr,index)
 const w=rifles[name]
 if(w){
   const src=sample(w,sr,index)
   const rate=name==='rotor'?.812:name==='rail'?.758:name==='launcher'?.674:1.066
   const out=new Float32Array(Math.floor(src.length/rate))
   let prev=0
   for(let i=0;i<out.length;i++){
     const j=i*rate,t=i/sr
     const a=src[Math.floor(j)],b=src[Math.ceil(j)]??0
     prev+=(a+(b-a)*(j%1)-prev)*.59
     out[i]=prev*(name==='rail'?.96:.76)
     if(name==='rail'){
       const y=out[i]+.31*Math.sin(6.283185*(210*t+834*t*Math.exp(-4*t)))*Math.exp(-t*4)
       // Preserve quiet overtones; soft-limit coincident rail and action peaks.
       out[i]=Math.abs(y)>.77?Math.sign(y)*(.77+.2*Math.tanh((Math.abs(y)-.77)*5)):y
     }
   }
   return out
 }
 const [duration,begin,end,level]=events[name]??[.088,493,740,.12]
 const arr=new Float32Array(Math.ceil(duration*sr)),impact=effects.includes(name),boom=name==='blast'||name==='boom'
 let k=441+begin+index,lp=0,hp=0,ph=0
 const rnd=()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/2147483648-1)
 const note=name==='success'||name==='checkpoint'
 for(let i=0;i<arr.length;i++){
    const t=i/sr,x=t/duration,attack=Math.min(1,t*(impact?800:110)),tail=Math.min(1,18*(1-x))
    const v=rnd(),p=impact&&!['pass','gate'].includes(name)?1-Math.exp(-6*x):x
    let f=begin*Math.pow(end/begin,p)
    if(note)f=begin*[1,1.5,2,2.5,3][Math.floor(x*5)]
    ph+=6.283185*f/sr
    lp+=(v-lp)*(boom?.059:name==='tissue'?.14:.26)
    hp+=(v-hp)*(boom?.41:.8)
    const tone=Math.sin(ph)
    let y
    if(boom){
      let echo=0
      for(const [delay,w] of [[.084,.179],[.186,.128],[.338,.107]])echo+=(arr[i-Math.floor(delay*sr)]||0)*w
      y=echo+Math.exp(-x*3.67)*(lp*1.81+.68*tone*Math.exp(-x*7.45)+hp*Math.exp(-x*31.62))
    }else if(name==='gate'){
      y=(.5*lp+.16*tone+.28*Math.sin(ph*1.995))*(.66+.34*Math.sin(128*t))
        +lp*2.4*(Math.exp(-t*9)+Math.exp(-Math.abs(t-.89)*22))
    }else if(impact){
      y=(lp*1.93+(hp-lp)*.49+.23*tone)*Math.exp(-3.64*x)
      if(name==='splinter')y+=lp*(1.76+.84*Math.cos(t*147))*Math.exp(-4*x)
      if(name==='pass')y=(lp+tone*.32)*Math.sin(x*Math.PI)
    }else{
      const pulse=name==='lure'||name==='read'?.43+.57*Math.sin(40*t):1
      const swell=['lure','read','capacitor'].includes(name)?.28+x:Math.exp(-2.85*x)
      y=(tone*.71+.211*Math.sin(ph*1.501)+.161*Math.sin(ph*2.007))*swell*pulse
      if(note)y+=.491*Math.sin(t*begin*6.283)*Math.sin(x*Math.PI)
    }
    arr[i]=Math.tanh(y*level)*attack*tail
 }
 return arr
}

