// A small open-air stage on the clock piazza. Its solid deck, stage
// equipment and wing supports do not reach the through route to the east.
import {P,T,sin,cos,lerp,blend,plus,white,navy,pearl,satin,stone,tube,membrane} from './form.js'
import {letters} from './retail.js'

const walnut=0xaf7558,cream=0xffedcf,blue=0x125385,bronze=0xd08a51
const pad=.553
function deck(m,w){
 const {b,lod}=m
 const stairs=w.offset(-.347)
 m.solid(w.loop,0,.168,0x40617b,stone,true,false)
 m.solid(stairs,.163,.363,0xf8e8d3,stone,true,false)
 m.solid(w.offset(-.692),.354,pad,0xbc875d,stone,true,false)
 for(let j=0;j<3;j++){
    const inset=j*.347,top=[.168,.363,pad][j]
    b.solid(0,0,14.781,5.98-2*inset,top,0,'sunset.riser')
    b.solid(0,0,17.841-2*inset,2.801,top,0,'sunset.end')
    for(const k of [-1,1])for(const v of [-1,1]){
       const x=k*(7.935-.346*j),z=v*(2.077-.252*j)
       b.solid(x,z,1.026-.192*j,1.009-.204*j,top,0,'sunset.corner')
    }
 }
 if(lod===2)return
 for(let i=0;i<3;i++){
   const high=[.168,.363,pad][i]
   w.panel(m.page(satin),-.346*i+.014,high-.041,.044,bronze)
   if(!lod)w.panel(m.page(tube),-.346*i+.013,high-.11,.029,0xffd58e)
 }
 if(!lod){
    for(let j=-9;j<=9;j++)b.box(0,pad+.005,j*.232,15.26,.008,.012,walnut,'coat')
 }
}
function shell(m){
 const {b,lod}=m
 const g=m.page(),sky=m.page(membrane),rim=m.page(satin)
 const n=[34,18,9][lod],depth=[6,3,1][lod]
 // A ruled lower chord and a lifted upper edge form an acoustic shell
 // which returns to the pair of braced piers at the downstage corners.
 const station=(u,v,shift=0)=>{
   const x=(u-.5)*(15.154+1.069*v)
   const z=-2.633+v*(4.263+.918*sin(P*u))
   const y=4.527+.367*sin(P*u)+(.654+.878*sin(P*u))*v*v+.324*sin(T*u-.682)+shift
   return [x,y,z]
 }
 for(let i=0;i<n;i++){
    const a=i/n,c=(i+1)/n
    for(let j=0;j<depth;j++){
       const r=j/depth,t=(j+1)/depth
       const top=j===depth-1,shade=i%6<2?0xffaa38:0xff7667
       const material=top&&lod!==2?sky:g
       material.quad(station(a,t),station(c,t),station(c,r),station(a,r),top?shade:white)
       const lower=(u,v)=>station(u,v,-.208)
       g.quad(lower(a,r),lower(c,r),lower(c,t),lower(a,t),i%2===0?cream:0xffdeb0)
       if(!i||i===n-1){
          const u=i?1:0,A=lower(u,r),B=lower(u,t),C=station(u,t),D=station(u,r)
          if(!i)rim.quad(A,B,C,D,white)
          else rim.quad(B,A,D,C,white)
       }
       if(!lod&&i%2===0)m.pipe(lower(a,r),lower(a,t),.043,bronze,satin,5)
    }
    for(const v of [0,1]){
       const l=station(a,v,-.208),r=station(c,v,-.208),p=station(a,v),q=station(c,v)
       if(v)g.quad(l,r,q,p,white)
       else g.quad(r,l,p,q,blue)
       if(lod<2)m.pipe(l,r,.054,v?0x73ffe4:0xffcc80,tube,4)
    }
 }
 for(let k of [-1,1]){
    const u=k<0?.067:.933,x=k*6.734
    const toe=[x,pad,-1.273]
    m.pipe(toe,station(u,.04,-.066),.22,white,pearl,lod?4:7,.129)
    m.pipe(toe,station(u,.847,-.072),.19,white,pearl,lod?4:7,.108)
    b.solid(x,-1.061,.614,.874,3.996,pad,'sunset.pier')
    if(!lod){
       m.pipe(plus(toe,[0,.017,0]),plus(toe,[0,.387,0]),.298,blue,satin,8,.244,true)
       for(let j=0;j<3;j++){
          const a=.26+j*.218
          const shoulder=blend(toe,station(u,.847,-.072),a)
          m.pipe(shoulder,blend(toe,station(u,.04,-.066),a+.177),.049,bronze,satin,5)
       }
    }
 }
 b.solid(0,-1.934,14.119,.392,3.738,pad,'sunset.shell')
 b.solid(0,.043,15.436,4.393,.337,4.914,'sunset.canopy')
 b.box(0,2.484,-1.963,13.887,3.869,.281,blue,'ribs')
 for(const side of [-1,1])b.solid(side*5.466,.487,1.044,.681,1.537,pad,'sunset.speaker',-.094*side)
 if(lod===2)return
 for(let j=-13;j<=13;j++){
   const x=j*.494
   const top=station(x/15.154+.5,.126,-.174)[1]
   const y=pad+.381+.775*(.5+.5*cos(x*1.121))
   b.box(x,(top+y)*.5,-1.732,.294,top-y,.319,j%3===1?0xd88c4f:0xffcb8a,'coat')
 }
 const title=b.at(0,3.401,-1.377)
 title.box(0,0,.0,6.323,1.271,.294,navy,'coat')
 title.box(0,.676,.024,6.416,.064,.214,0xffc548,'lit')
 letters(title,'落潮舞台',0,.028,.234,4.527,.817,white,.129,lod)
 for(const side of [-1,1]){
   const q=b.at(side*5.466,0,.487,-.094*side)
   q.box(0,1.323,0,1.044,1.537,.681,0x15293b,'ribs')
   if(!lod)for(let j=0;j<2;j++){
      q.rod(0,.993+j*.684,.352,.292,.077,0x0d1525,'metal',P*.5,0,true)
      q.put('ring',0,.993+j*.684,.404,.669,.669,.891,0x516b78,'metal')
      q.rod(0,.993+j*.684,.423,.098,.049,0x506176,'coat',P*.5)
   }
 }
 if(lod===0){
   for(let j=0;j<8;j++){
     const u=(j+.5)/8,p=station(u,.838,-.268),v=plus(p,[0,-.383,.103])
     m.pipe(p,v,.124,navy,satin,6,.17)
     m.pipe(v,plus(v,[0,-.043,.027]),.145,j%2?0xffcd8f:0x8ff6ff,tube,6,.14,true)
   }
 }
}
function guitar(m){
 const {b,lod}=m
 const g=m.page()
 const cx=-3.603,y=pad+.631,z=.258
 const body=(u,d)=>{
    const a=T*u,v=sin(a)
    const waist=.916-.211*v-.283*Math.exp(-((v-.112)**2)/.067)
    return [cx+.449*cos(a)*waist+.071*v,y+.462*v,z+d]
 }
 const n=lod?14:32
 for(let j=0;j<n;j++){
   const l=body(j/n,.105),r=body((j+1)/n,.105),A=body(j/n,-.078),B=body((j+1)/n,-.078)
   g.tri(l,r,[cx,y,z+.105],0xf0a053)
   g.tri(B,A,[cx,y,z-.078],0xa2532d)
   g.quad(A,B,r,l,0x85452b)
   if(!lod)m.pipe(l,r,.015,cream,satin,4)
 }
 const q=b.at(cx,y,z)
 q.box(.139,.922,0,.137,1.171,.105,0x6b3f31,'coat',0,-.151)
 q.box(.236,1.521,0,.163,.271,.092,0xc08552,'coat',0,-.151)
 q.rod(.012,.081,.113,.13,.029,0x362832,'coat',P*.5,0,true)
 q.box(-.022,-.193,.118,.265,.061,.058,0x4d3030,'coat',0,-.151)
 if(!lod){
   q.put('ring',.012,.081,.138,.292,.292,.46,cream,'brass')
   for(let j=-2;j<=2;j++)q.line([-.028+.017*j,-.194,.144],[.213+.014*j,1.423,.063],.0035,cream,'brass',true)
   for(let i=0;i<12;i++)q.box(.055+i*.011,.407+i*.073,.064,.132,.006,.021,cream,'metal',0,-.151)
   for(let k of [-1,1])for(let i=0;i<3;i++){
     q.rod(k*.104+.218+.012*i,1.438+i*.085,.013,.028,.062,bronze,'brass',0,P*.5)
   }
 }
 q.line([-.04,-.598,-.167],[.174,.933,-.141],.029,navy,'metal')
 for(let k of [-1,1]){
   q.line([0,-.326,-.171],[k*.287,-.62,.124],.026,navy,'metal')
   q.line([k*.161,-.451,-.093],[k*.161,-.412,.147],.022,navy,'metal')
 }
}
function equipment(m){
 const {b,lod}=m
 b.solid(-1.604,-.248,1.797,1.381,1.42,pad,'sunset.drums')
 b.solid(.316,1.215,.131,.131,1.582,pad,'sunset.mic')
 b.solid(2.729,-.098,2.172,.622,1.083,pad,'sunset.keys')
 b.solid(-3.603,.241,.815,.368,1.775,pad,'sunset.guitar')
 if(lod===2)return
 guitar(m)
 const q=b.at(-1.634,pad,-.322,-.099)
 q.rod(0,.546,0,.527,.663,0xbd4544,'coat',P*.5,0,true)
 q.rod(0,.546,.34,.528,.073,0x1b3749,'coat',P*.5,0,true)
 const keyboard=b.at(2.729,pad,-.098,.137)
 keyboard.box(0,.948,0,2.081,.223,.523,0x152235,'coat')
 keyboard.box(0,1.076,.088,2.019,.036,.296,white,'coat')
 for(const k of [-1,1]){
    keyboard.line([-.724*k,0,0],[.724*k,.876,.021*k],.041,navy,'metal',true)
    q.rod(k*.364,1.14,-.093,.314,.366,0xc4483b,'coat')
    q.rod(k*.364,1.322,-.093,.326,.043,cream,'coat')
    q.rod(1.049*k,.793,-.037,.025,1.572,0xbecfd5,'metal')
    q.rod(1.049*k,1.554,-.037,.363,.041,0xe4ac52,'brass',0,k*.11,true)
 }
 if(lod)return
 q.put('ring',0,.546,.391,1.071,1.071,1.16,white,'metal')
 q.rod(0,.726,-.268,.046,1.157,0xd4cbc4,'metal')
 q.line([-.421,1.039,-.174],[.421,1.039,-.174],.043,0xd4cbc4,'metal')
 q.rod(0,.293,-.736,.053,.448,navy,'metal')
 q.rod(0,.532,-.736,.294,.125,navy,'coat',0,0,true)
 for(let i=0;i<3;i++){
   const a=T*i/3
   for(let k of [-1,1])q.line([k*1.049,.438,-.037],
      [k*1.049+.284*cos(a),.014,-.037+.284*sin(a)],.017,0xc9dbdf,'metal')
 }
 for(let i=0;i<9;i++){
   const a=T*i/9
   q.line([.528*cos(a),.547+.528*sin(a),-.28],[.528*cos(a),.547+.528*sin(a),.34],.021,0xcbd6d6,'metal')
 }
 for(const k of [-1,1]){
   q.line([k*.426,.397,.177],[k*.608,.036,.327],.027,0x628aa5,'metal')
   q.rod(k*.364,1.318,-.093,.274,.065,0xe4c695,'brass')
 }
 const snare=q.at(.771,.0,-.308)
 snare.rod(0,.347,.0,.038,.709,0x62798a,'metal')
 snare.rod(0,.753,.0,.293,.247,0x9a5147,'coat',0,0,true)
 snare.rod(0,.895,.0,.306,.041,white,'metal',0,0,true)
 for(let j=0;j<22;j++){
   const x=-.928+j*.088
   keyboard.box(x,1.098,.11,.006,.014,.237,navy,'coat')
   if(j%7!==2&&j%7!==6)keyboard.box(x+.044,1.114,.013,.043,.049,.188,navy,'coat')
 }
 const mic=b.at(.316,pad,1.215)
 mic.rod(0,.044,0,.193,.082,0x21303e,'metal')
 mic.rod(0,.737,0,.023,1.437,navy,'metal')
 mic.line([0,1.318,0],[.246,1.509,-.197],.019,0xcacbdb,'metal')
 mic.line([.242,1.502,-.191],[.281,1.564,-.29],.047,navy,'metal')
 mic.put('ball',.281,1.564,-.292,.124,.138,.12,0x627585,'metal')
 }
export function sunset(m,w){
 deck(m,w)
 shell(m)
 equipment(m)
}
