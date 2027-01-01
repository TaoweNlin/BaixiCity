// All geometry, collision and light sockets share one measured facade frame.
// Builders passed to these functions are already aligned to the outside edge.
import {PI} from './kit.js'
import {aperture,facing,recess,overlap} from './threshold.js'
import {marquee,streetFloorSteps} from './fixtures.js'

export function frontage(q,p,e,lod=0){
 for(const _ of frontageSteps(q,p,e,lod)){}
}
export function* frontageSteps(q,p,e,lod=0){
 const {brand:a,base}=p
 if(lod===2){
    q.box(0,1.641,-.113,e.L+.026,3.34,.232,0x284359,'glass')
    marquee(q,p,e,2)
 }else yield* streetFloorSteps(q,p,e,lod)
 q.box(0,(4.077+base)*.5,.016,e.L+.069,base-4.064,.263,a.structure,'paint')
}

// All detail levels use this exact aperture, even if the backing pane is culled.
export function wallContacts(q,p,e){
 const wall=(lo,hi)=>{
   if(hi-lo<.01)return
   const d=e.shop?recess:.311
   q.solid((lo+hi)*.5,-.5*d+facing,hi-lo+2*overlap,d,p.base,-.184,'avenue.wall')
 }
 if(!e.open)wall(-e.L/2,e.L/2)
 else{
   const gap=aperture(e)
   wall(-e.L/2,e.center-gap)
   wall(e.center+gap,e.L/2)
   q.solid(e.center,-.259,2*gap,1.143,p.base-2.714,2.714,'avenue.lintel')
 }
}

export function retailContacts(q,p,e){
 const w=e.L
 q.solid(0,.666,w,1.519,.395,2.814,'avenue.canopy')
 if(!e.open)q.solid(0,-.108,w,.667,2.791,0,'avenue.front')
 if(p.brand.drink)for(const item of e.bays){
    if(item.show!=='serve')continue
    const product=p.brand.drink
    q.anchor('juice',item.x,.013,1.089,PI,{action:'drink',title:'点一杯'+product,vendor:p.name,product})
 }
 if(!e.full)return
 const amt=Math.ceil(w/9)
 for(let i=0;i<amt;i++){
    const x=w*((i+.5)/amt-.5)
    q.anchor('light',x,2.874,.829,0,{power:10.7,reach:5.642,color:0xffd79a,fixture:'canopy',width:3.226})
 }
}
