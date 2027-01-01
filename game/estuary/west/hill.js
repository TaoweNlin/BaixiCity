import {grade} from '../../world/datum.js'
import {silver,steel,white,carbon} from './envelope.js'

// Match the visible toe to the sampled hillside instead of burying glazing
// in the slope. Shop floors remain level. A recessed room starts above each
// stone course. Return corners use the same grade as the adjoining bay.
export function steppedPlinth(g,h,top,span=2.567,col=silver){
 const stone=g.mat('stone'),glass=g.mat('curtain'),cap=g.mat('paint')
 let cell=0
 for(const s of g.sides){
   const {a,c,L}=s,n=Math.max(1,Math.round(L/span))
   const point=(u,y,z=0)=>[a[0]+(c[0]-a[0])*u+s.nx*z,y,a[1]+(c[1]-a[1])*u+s.nz*z]
   const datum=u=>{
      const [x,,z]=point(u,0)
      return Math.min(top,Math.max(.298,grade(x+h.x,z+h.z)-h.y+.317))
   }
   for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n
      const base=Math.max(datum(u),datum(v),datum((u+v)/2))
      const y=top-base<.805?top:base
      stone.face(point(u,0),point(v,0),point(v,y),point(u,y),col)
      if(y===top)continue
      glass.face(point(u,y),point(v,y),point(v,top),point(u,top),carbon,[1,1,cell++,0])
      if(g.lod)continue
      cap.face(point(u,y-.095,.066),point(v,y-.095,.066),point(v,y,.066),point(u,y,.066),white)
      cap.face(point(u,y,.066),point(v,y,.066),point(v,y),point(u,y),steel)
      if(L/n>1.339)s.f.box((u-.5)*L,(y+top)*.5,.047,.092,top-y,.162,white,'metal')
   }
 }
}
