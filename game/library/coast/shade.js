import {PI,foot,seeded} from '../kit.js'
import {bench} from '../street.js'
import {lifebelt} from '../veranda.js'
import {halves,cream,brass,coal,panel,curve,plate,light,corner} from '../quarters/craft.js'
import {identity} from './labels.js'

// The curved stringers and all the individual louvres share one profile.
// The gaps are open to sunlight and not baked into a texture.
const crown=x=>3.41+.41*Math.cos(x*.621)+.076*Math.sin(x*1.17)
const bridge=(height,n)=>{
 const xs=Array.from({length:n+1},(_,k)=>(k/n-.5)*9.18)
 return panel('南岸 / 波梁 '+height+'/'+n,[...xs.map(x=>[x,crown(x)]),...xs.reverse().map(x=>[x,crown(x)-height])],1,0)
}
const brace=curve('南岸 / 挑臂',[[0,0,0],[.024,.246,0],[.214,.524,0],[.436,.681,0],[.9,.865,0]],.042,14,9)
const colors=[0x156372,0x1b5454,0x215783]
const timber=[0xca8151,0xc37948,0xe8a86a,0xe19a58,0xd5874e]
export function shadeDeck(b,i,lod){
 const c=colors[i],r=seeded(i*127+418)
 const cap=lod===2?12:36
 // Keep contact, seats and lights on the coarse representation as well.
 for(const s of halves){
    const x=3.676*s
    for(const side of halves){
       const z=side*1.336, y=crown(x)
       const t=b.at(x,0,z)
       t.solid(0,0,.318,.318,y,0,'bay.colonnade')
       t.rod(0,(y-.14)*.5,0,.103,y-.14,cream,'coat',0,0,!lod)
       t.rod(0,.339,0,.141,.659,c,'coat')
       t.box(0,.109,0,.345,.199,.345,coal,'stone')
       if(lod<2){
          t.rod(0,.671,0,.15,.048,brass,'brass',0,0,true)
          t.rod(0,y-.346,0,.134,.287,c,'coat',0,0,true)
          t.box(0,y-.273,0,.536,.086,.233,brass,'brass')
          t.put(brace,0,y-.916,0,1,1,1,c,'coat',0,s>0?PI:0)
          t.put(brace,0,y-1.172,0,.711,1,1,c,'coat',0,side*PI/2)
          if(!lod){
            for(const a of halves)for(const d of halves)t.rod(.121*a,.214,.121*d,.022,.035,brass,'metal')
            for(const yy of [.26,.607,y-.502])t.rod(0,yy,0,.147,.019,cream,'paint',0,0,true)
            foot(t,0,0,.937,.877,.89,.041)
          }
       }
    }
    const z=1.335*s
    b.put(bridge(.215,cap),0,0,z,1,1,.201,cream,'coat')
    b.box(x,crown(x)-.309,0,.162,.166,3.573,c,'coat')
    if(lod<2){
       b.put(bridge(.107,cap),0,-.047,z+s*.113,1,1,.039,c,'coat')
       b.put(bridge(.028,cap),0,-.172,z+s*.112,1,1,.023,brass,'brass')
       b.box(x,crown(x)-.392,0,.038,.017,2.364,0xffd088,'lit')
    }
    bench(b.at(s*1.688,.031,-.341),{shade:(i+1)%3})
    light(b,s*1.655,2.962,.011,0xffd99d,6.21,2.842,4.722)
 }
 // Honey-coloured laths cantilever out over both paths.
 const count=lod===2?21:39
 for(let j=0;j<count;j++){
    const x=(j/(count-1)-.5)*8.877
    const tilt=Math.atan((crown(x+.051)-crown(x-.051))/.102)
    const len=4.627+.244*Math.sin(x*.871)+.144*Math.cos(x*.92)
    const w=lod===2?.261:.133
    b.box(x,crown(x)+.068,0,w,.178,len,r.pick(timber),'wood',0,tilt)
    if(!lod)for(const side of halves){
       b.box(x,crown(x)+.068,side*(len*.5-.029),w+.009,.184,.055,c,'coat',0,tilt)
       b.rod(x,crown(x)-.232,side*1.335,.021,.041,coal,'metal')
    }
 }
 b.box(0,.016,0,8.179,.018,3.746,0x7a4934,'wood')
 if(lod<2){
    for(let a=0;a<22;a++){
       const z=(a-10.5)*.167
       for(let j=-1;j<=1;j++)b.box(j*2.646,.027,z,2.636,.018,.16,r.pick(timber),'wood')
    }
    for(const s of halves){
       b.box(4.009*s,.029,0,.151,.021,3.75,c,'coat')
       b.box(0,.027,1.843*s,8.169,.019,.057,brass,'brass')
    }
    const f=b.at(0,0,-1.367,PI)
    f.put(corner,0,3.247,0,2.294,.669,.122,c,'coat')
    for(const s of halves)f.box(.849*s,3.559,0,.044,.336,.054,brass,'metal')
    plate(f,0,3.247,.077,2.172,.579,identity(7),brass,c,.019)
 }
 lifebelt(b.at(i===1?-3.01:3.003,.03,-1.248,PI),{seed:i,lod})
}
