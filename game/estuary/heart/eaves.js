// The department store's outer skin is a developed curtain wall, with a
// raised white parapet riding above it. Bay positions are measured along
// the surveyed outline. Roof structure behind the parapet stays level.
import {P,T,sin,cos,abs,curtain,white,satin,tube} from './form.js'

const shift=(v,d)=>s=>v(s)+d
const ice=0x89ecfd,gold=0xffd894
function crownLine(w,north,roof){
 const hills=north?[[33.17,26.51,1.254],[95.42,22.66,1.824],[146.07,27.18,1.418]]:
                    [[37.24,25.38,1.792],[110.23,25.18,2.372],[168.68,32.12,1.661]]
 const swell=s=>{
   let h=0
   for(const [centre,span,lift]of hills){
      const t=w.delta(s,centre)/span
      if(abs(t)<1)h+=lift*(.5+.5*cos(P*t))
   }
   return h
 }
 const shoulder=u=>.5+.5*cos(T*3*u/w.L-.739)
 const low=s=>roof-.824+.364*shoulder(s)+swell(s)
 const upper=s=>low(s)+1.236+.217*sin(T*2*s/w.L+.317)
 const depth=s=>1.492+.394*shoulder(s)+.384*swell(s)
 return {low,upper,depth}
}
export function highGallery(m,w,north,floor,roof,levels){
 const {lod}=m
 const {low,upper,depth}=crownLine(w,north,roof)
 const arcStep=[2.042,4.468,8.64][lod],opt={arcStep}
 const repeats=Math.round(w.L/(north?2.51:2.62))
 // Terminate each pane on the actual underside of the eave. V counts real
 // floors so the window heads, intermediate ribbons and interior still line up.
 const glazing=m.page(curtain,north?0x398fb7:0x2989af)
 w.band(glazing,0,floor,0,low,white,0,w.L,{smooth:true,arcStep,
    uv:(s,row)=>[s/w.L*repeats,row*levels*(low(s)-floor)/(roof-floor)]})
 const skin=m.page(),metal=m.page(satin)
 if(lod===2){
   w.profile(skin,[[0,low],[depth,low,0x9bbbc9],[depth,upper,white],[-.072,roof,white]],0,w.L,opt)
   return low
 }
 const under=shift(depth,-.197)
 const finish=shift(upper,-.147)
 const rise=shift(low,.139)
 if(lod===1){
   w.profile(skin,[[0,low],[under,low,0x94b4c8],[depth,rise,0xcce0e8],[depth,upper,white],
     [-.076,shift(upper,-.072),white],[-.076,roof+.011,0xe1ecee]],0,w.L,opt)
 }else{
   w.profile(skin,[[0,low],[under,low,0x93b8c7],
     [shift(depth,-.069),shift(low,.036),0xd2ecf4],[depth,rise,white],[depth,finish,white],
     [shift(depth,-.053),shift(upper,-.052),white],[shift(depth,-.171),upper,white],
     [-.076,shift(upper,-.072),white],[-.076,roof+.011,0xdbedf0]],0,w.L,opt)
   w.band(metal,shift(depth,-.369),shift(low,-.014),shift(depth,-.299),shift(low,-.014),
     0x5a87a7,0,w.L,opt)
   const count=north?43:48
   for(let i=0;i<count;i++){
     const s=w.L*(i+.561)/count
     w.band(metal,shift(depth,.032),shift(low,.326),shift(depth,.032),shift(upper,-.161),
       0xc4d2d8,s,s+.019)
   }
 }
 w.band(m.page(tube),shift(depth,.019),shift(low,.21),shift(depth,.019),shift(low,.293),
    north?gold:ice,0,w.L,opt)
 return low
}

// Below the moving screen the white lip makes a shallow wave. It turns
// the corners and rises around the other elevations to become a sunshade.
// Both pieces share their sections at the two edges of the screen.
export function sill(m,w,a,b,base,north){
 const {lod}=m,skin=m.page(),lamps=m.page(tube)
 const opt={arcStep:[1.928,4.112,8.61][lod]}
 for(const front of [true,false]){
    const left=front?a:b,right=front?b:w.L+a
    const t=s=>(s-left)/(right-left)
    const ease=s=>sin(P*t(s))**2
    const shiftY=front?s=>-.417*ease(s)*(.86+.414*sin(2*T*t(s)-1.22)):
      s=>ease(s)*((north?2.191:6.496)+(north?1.148:2.183)*sin(T*2*t(s)-.526))
    const low=s=>base-1.038+shiftY(s)
    const top=s=>low(s)+.741+ease(s)*(front?.126:.078)
    const extent=front?s=>ease(s)*(1.271+.376*sin(2*T*t(s)+.837)):
      s=>ease(s)*(.273+.716*sin(3*P*t(s)+.116))
    const depth=s=>(north?1.225:1.731)+extent(s)
    if(lod===2){
       w.band(skin,depth,low,depth,top,white,left,right,opt)
       continue
    }
    const rim=shift(depth,-.125)
    const head=shift(top,-.123)
    if(lod)w.profile(skin,[[-.041,low],[depth,low,0x99b4cb],
       [depth,top,white],[-.041,top,white]],left,right,opt)
    else w.profile(skin,[[-.041,low],[rim,low,0x99b4cb],[depth,shift(low,.126),0xe1eff7],
       [depth,head,white],[rim,top,white],[-.041,top,white]],left,right,opt)
    w.band(lamps,shift(depth,.018),shift(low,.156),shift(depth,.018),shift(low,.218),
      north?gold:ice,left,right,opt)
    if(!lod&&front){
       w.band(m.page(satin),shift(depth,-.376),shift(low,-.023),
          shift(depth,-.246),shift(low,-.023),0xe7ac64,left,right,opt)
    }
 }
}
