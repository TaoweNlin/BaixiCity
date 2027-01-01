// Build tower groups on large sections in polycentric wards. Do not
// change lot positions (or the random sequence for their neighbours).
import {influence,step,noise,min,max} from './region.js'
export function mountainBands(p){
 for(const q of p.sites){
  if(q.name||q.arcade||q.y>9)continue
  const {x,z,w,d,plot}=q,{h,density}=influence(x,z)
  const pier=min(w,d),D=noise(plot,plot>>3,153),v=noise(q.seed,plot,943)
  const full=step(.216,.795,density)*step(12,23,pier)
  const clump=step(.131,.683,D*.747+.253*v)
  const high=(.329+.685*v)*(.651+.431*clump)*full
  const goal=max(q.h,(46+h*.597+density*31)*(.443+.557*clump)*high+q.h*.475)
  q.h=max(q.h,min(goal,309,pier*(5.33+v*2.765)))
 }
}
