import {pi,mix,bell,signs,tint,stroke} from '../../tops/cut.js'
import {bone,gold,ink} from './finish.js'

export function cardigan(d,sew){
 const {F,lod,piece,top,rib,size,main,accent,surface}=d
 const {face,line,trace,band,shirtCollar,welt,button}=sew
 const shirt=piece('poplin inset',0,'detail'),tape=piece('rib border',2,'detail')
 const cotton=piece('turned placket',1,'detail')
 const detail=lod<2?piece('crest',0,'metal'):null
 const y0=top+.3,y1=F?276.6:267.8
 const height=y1-y0
 const width=t=>mix(F?19.3:24.6,2.13,t)+Math.sin(pi*t)*(F?5.7:8.9)
 band(shirt,bone,F?5.35:5.7,.72)
 face(shirt,size(16,10,6),size(18,11,7),(u,v)=>{
    const x=width(v)*(u*2-1),y=y0+v*height
    return [x,y,1.58,.97-.24*(2*u-1)**6-.094*bell((v-.13)/.074)]
 },bone,false,-.04)
 shirtCollar(shirt,bone,F?.89:1.08)
 if(F){
    face(shirt,4,size(13,8,5),(u,v)=>[5.02*(u-.5),top+4+v*49,2.66,.52+.43*Math.sin(pi*u)],bone)
    for(let i=0;i<3;i++)button(0,top+17.4+i*14.2,2.43,3.45)
 }else{
    const tie=piece('neck tie',2,'detail')
    face(tie,size(7,5,3),size(18,11,6),(u,v)=>{
       const w=3.82+Math.sin(pi*v)*3.74
       return [(u*2-1)*w,top+12+88.8*v,3.2+1.76*Math.sin(pi*u),.82-.46*bell((v-.14)/.053)+.26*Math.sin(pi*u)]
    },accent,false,1.47)
    face(tie,6,5,(u,v)=>[(u-.5)*(15-5.38*v),top+8.3+11.04*v,5.67+2.44*Math.sin(pi*u),1-.29*v],accent)
    if(lod<2)for(const i of [0,1,2])trace(tie,6,(t,u)=>[(t-.5)*11.71,top+43+16*i-6*t+u,5.66],tint(accent,.45),1.63,true)
 }
 for(const s of signs){
   const V=(u,v,z)=>{
      const y=y0+v*height
      const w=F?8.92-3.1*v:13.34+3.7*Math.sin(v*pi)
      const x=width(v)-1.45+u*w
      return [s*x,y,z+2.7*Math.sin(pi*u)+.59*Math.sin(pi*v)]
   }
   face(F?tape:cotton,size(8,5,3),size(21,12,7),(u,v)=>{
       const [x,y,z]=V(u,v,3.26)
       return [x,y,z,.81+.24*Math.sin(pi*u)-.24*bell((u-.91)/.131)]
   },F?accent:main,s<0,.29)
   if(lod<2){
      for(const u0 of [.19,.82])trace(F?cotton:tape,22,(t,q)=>V(u0+q/(F?7.7:14.5),t,4.01),F?main:accent,F?1.21:.87,s<0)
   }
   if(!F){
      // The lapel folds back above the pocket. Both ends are
      // underturned rather than ending at a zero-area point.
      face(cotton,size(8,5,3),size(14,9,6),(u,v)=>{
          const y=mix(top+11.4,top+84,v)+7.24*u*(1-v)
          const h=mix(9.51,1.98,v)+10.47*bell((v-.23)/.235)
          const x=width(v*.68+.14)+5.51+u*h
          return [s*x,y,5.74+2.51*Math.sin(pi*u),1.26-.51*u]
      },main,s<0,.47)
   }
 }
 const lower=rib+.82*(d.end-rib)
 face(cotton,6,size(20,12,6),(u,v)=>[13.2*(u-.5),mix(y1-1.7,lower,v),2.71+.74*Math.sin(pi*u),.48+.42*Math.sin(pi*u)],main,false,.11)
 for(const s of signs){
   face(tape,2,size(18,10,6),(u,v)=>[s*(4.42+u*(F?1.81:.92)),mix(y1-1.5,lower,v),3.48,.92-.28*u],accent,s<0)
 }
 const n=F?3:5
 for(let i=0;i<n;i++)button(.86,mix(y1+5.13,lower-8.25,i/(n-1)),F?3.78:4.31,3.91)
 const Y=F?300:348
 for(const s of signs){
    const x=F?32.74:42.71,W=F?22.81:32.4,H=F?24.72:46.44
    welt(cotton,x,Y,W,H,s,main,1.89,F?1.25:3.6)
    face(tape,size(7,4,3),3,(u,v)=>[s*(x+(u-.5)*(W+.72)),Y+v*(F?4.14:5.07),2.94,.96-.32*v],accent,s<0)
    if(!lod)trace(cotton,9,(t,u)=>[s*(x+(t-.5)*(W-.71)),Y+u+2.28,3.64],tint(main,.76),.78,s>0)
 }
 const x=F?35.5:48.5,y=F?251:248,r=F?6.91:8.85
 // Woven shield and two crossed bars. The chevron is small but legible
 // on a turned upper body and has its own metal edge at close range.
 face(tape,6,5,(u,v)=>{
    const w=r*(1-.32*v*v)
    return [x+(u*2-1)*w,y+r*1.66*v-r*.23*Math.abs(u*2-1),1.49,.86+.19*Math.sin(pi*u)]
 },accent)
 if(lod<2)for(const k of [-1,1]){
    face(detail,5,2,(u,v)=>[x+(u-.5)*r*1.1,y+r*(.69+k*(u-.5)*.85)+v*1.21,2.64],k<0?ink:gold)
 }
 if(lod<2){
    for(const s of signs)stroke(cotton,size(29,17,8),(t,u)=>{
       const y=mix(F?214:191,F?322:413,t)
       return surface(s*(F?23:37)+u*.93,y,.72,true)
    },tint(main,.67),true)
 }
}
