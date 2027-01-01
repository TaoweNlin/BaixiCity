import {pi,mix,bell,tint,signs,stroke} from '../../tops/cut.js'
import {bone,gold} from './finish.js'

export function shirt(d,sew){
 const {F,size,lod,piece,top,end,main,accent,surface}=d
 const {face,trace,line,button,band,shirtCollar,welt}=sew
 const cotton=piece('placket',1,'detail'),edge=piece('piped collar',2,'detail')
 const collar=piece('folded collar',F?0:1,'detail')
 const y0=top+3,y1=F?342.8:end-2.8
 band(F?edge:cotton,F?accent:main,F?8.1:6.1,1.55)
 face(cotton,5,size(36,21,12),(u,v)=>[8.2*(u-.5),mix(y0,y1,v),
    1.15+Math.sin(pi*u)*.88,u===0||u===1?.58:1.04],main,false,-.09)
 if(!lod)for(const side of signs)trace(cotton,37,(t,u)=>[side*3.34+u,mix(y0+2,y1-1,t),2.15],tint(main,.71),.48)
 shirtCollar(collar,F?bone:main,F?1:1.11)
 if(!F)button(0,top+7.32,2.51,2.76,bone)
 const count=F?4:7
 for(let i=0;i<count;i++)button(.22,mix(top+(F?51:38),y1-(F?9:14),i/(count-1)),F?2.21:2.78,2.39,F?gold:bone)
 // The back yoke is curved towards the centre pleat.
 const rearY=(F?234:215)
 if(lod<2)for(const z of [0,2.3]){
    stroke(cotton,size(34,20,8),(u,v)=>{
       const x=(u-.5)*(F?103:141)
       return surface(x,rearY+z+v*.78-5.8*(u*2-1)**2,1.1,true)
    },tint(main,z?.73:.47))
 }
 if(lod<2)for(const side of signs){
    stroke(cotton,size(25,14,8),(v,u)=>{
       const x=side*(5.7+3.9*v)+u*.67
       return surface(x,mix(rearY+2.65,F?333:413,v),1.04,true)
    },tint(main,.68),true)
 }
 if(F){
    const bow=piece('ribbon knot',2,'detail')
    for(const side of signs){
      // Bias cut tails lie below the gathered bow wings.
      face(bow,size(5,4,2),size(12,8,4),(u,v)=>{
        const x=side*(2.9+7.47*v+9.53*(u-.5)+2.79*Math.sin(v*pi))
        const y=top+17+v*(31.6+4.8*Math.abs(u-.5)+side*1.9)
        return [x,y,6.6+1.25*Math.sin(pi*u)-4.45*v,.81+.26*Math.sin(pi*u)]
      },accent,side<0,.53)
      face(bow,size(11,7,4),size(8,5,3),(u,v)=>{
        const x=side*(1.93+u*19.81-.79*Math.cos(pi*v*2)*u)
        const y=top+17.5+(v-.5)*(8.8+12.53*u)-2.6*u
        const valley=bell((v-.52-.093*Math.cos(u*pi))/.14)
        return [x,y,7.7+2.6*Math.sin(pi*v)+1.2*u-.89*valley,.81+.31*Math.sin(pi*v)-.44*valley]
      },accent,side<0,3.47)
    }
    button(0,top+17.66,4.67,11.2)
    welt(cotton,37,254,21.6,18.4,1,main,1.45,3.21)
    face(edge,size(7,5,3),2,(u,v)=>[37+(u-.5)*21.9,254+2.85*v,2.4,.98-.28*v],accent)
    button(37.2,259.9,1.73,3.1)
 }else{
    for(const side of signs){
       welt(cotton,40.2,237,34.6,37.5,side,main,1.49,3.7)
       face(edge,size(10,6,3),4,(u,v)=>{
          const y=236.4+v*(8.57+2.23*Math.sin(pi*u))
          return [side*(40.2+(u-.5)*36.7),y,2.56+1.43*Math.sin(pi*v),1.1-.31*v]
       },accent,side<0,1.21)
       button(side*40.2,242,2.7,4.1,bone)
    }
    if(lod<2){
       face(edge,4,3,(u,v)=>[46.5+u*6.2,268.3+12*v,3.31,1-.2*v],accent)
       for(let i=0;i<2;i++)trace(line,3,(t,u)=>[47.9+3.5*t,272.3+i*2.13-.48*t+u,3.95],bone,.73,true)
    }
 }
}
