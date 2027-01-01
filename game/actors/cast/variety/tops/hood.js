import {pi,mix,ramp,bell,signs,tint,ring,grid,stroke,cord,torso,skin} from '../../tops/cut.js'

// A loose hood drapes over the back yoke. The rolled rim turns into the
// throat band at either end, leaving a separate darker lining visible.
function cowl(d){
 const {F,lod,size,piece,main,accent,top,sample}=d
 const fabric=piece('hood shell',1)
 const lip=piece('hood binding',2,'detail')
 const hood=(u,t,h=0)=>{
    const s=u*2-1,m=s*s
    const start=F?190.6:156.7
    const y=mix(start+10*m,(F?270:267)-(F?38:47)*m,t)
    const width=(F?34.71:43.17)+(F?16.9:21.5)*Math.sin(pi*t)-(F?3.6:5)*t
    const dart=2.8*bell((t-.48-.26*s)/.078)-1.91*bell((t-.62+.29*s)/.059)
    const depth=(F?24.1:26.3)+(F?15.4:16.1)*ramp(0,.56,t)
       +(F?18.36:24.7)*Math.sin(pi*t)+dart
    const z=-depth*(1-.817*m)-h
    const w=skin('neck',torso(F,y),ramp(top-8,top+22,y))
    return [[s*width,y,z],w,.79+.14*Math.cos(pi*t)+.076*dart-.21*bell((s-.08)/.22)]
 }
 const cols=size(38,22,12)
 grid(fabric,cols,size(24,15,7),(u,v)=>{
    const [p,w,k]=hood(u,v)
    return [p,tint(main,k),w]
 },true)
 // Binding folds towards the back of the neck, closing the top edge.
 const controls=lod===0?[[.082,.34],[.029,.77],[0,.08],[.008,-1.6],[.054,-4.7],[.124,-7.8],[.208,-10.4]]:
    [[.101,.53],[0,.12],[.037,-3.6],[.211,-10.2]]
 grid(lip,cols,controls.length-1,(u,v,i,j)=>{
    const [t,h]=controls[j],[p,w]=hood(u,t,h)
    return [p,tint(accent,.96-.71*v),w]
 })
 if(lod<2){
   for(const side of signs)stroke(fabric,size(21,13,7),(t,u)=>{
      const [p,w]=hood(.5+.021*side+.0062*u,.028+.914*t,.84)
      return [p,w]
   },tint(main,.47),true)
 }
 // Broad folded collar wraps continuously around the front and sides.
 const rims=lod?[[0,.01],[.145,3.8],[.53,5.9],[1,.26]]:
     [[0,.1],[.086,1.65],[.16,3.8],[.47,6.3],[.67,6.9],[.83,5.92],[.97,1.17],[1,.21]]
 ring(fabric,size(58,34,18),rims.length-1,(a,t,i,j)=>{
    const [q,r]=rims[j],c=Math.cos(a)
    const y=mix(top-(F?5.8:6.34)+c*1.3,top+7.14+4.65*c,q)
    const [p,w]=sample(a,y,r)
    return [p,tint(main,.73+.26*Math.sin(q*pi)+.15*c),w]
 })
}
function pouch(d,sew){
 const {F,lod,piece,size,main,accent,surface,rib}=d
 const {face,trace}=sew
 const cloth=piece('kangaroo pocket',1,'detail')
 const binding=piece('pocket binding',2,'detail')
 const h=F?33.67:61.35
 const y1=rib-2.4,y0=y1-h
 function point(u,t,z=0){
    const w=mix(F?24.5:34,F?47.5:62.8,ramp(.02,.86,t))
    const x=(u*2-1)*w
    const y=mix(y0,y1,t)-.56*Math.cos(2*pi*u)
    return [x,y,1.31+z+2.7*Math.sin(pi*t)*Math.sin(pi*u)]
 }
 face(cloth,size(24,14,8),size(13,9,5),(u,t)=>{
    const [x,y,z]=point(u,t)
    return [x,y,z,(u===0||u===1||t===0?.53:.91)+.11*Math.sin(pi*t)]
 },main,false,-.09)
 for(const side of signs){
    const rim=(t,q,z)=>point(.5+side*(.5-.034*q),t*.81,z)
    face(binding,3,size(14,8,4),(u,v)=>{
      const [x,y,z]=rim(v,u,1.2)
      return [x,y,z,u===1?.41:.84]
    },accent,side>0)
    if(!lod)trace(cloth,13,(v,u)=>rim(v,1.71+.19*u,.88),tint(main,.51),.69,side>0)
 }
 if(lod<2)trace(cloth,size(22,13,4),(t,u)=>point(t,.086+u/h,.8),tint(main,.63),.82,true)
}
function cords(d,sew){
 const {F,piece,top,surface,size,lod,accent}=d
 const {pins,button}=sew
 const laces=piece('drawcords',2,'detail')
 for(const side of signs){
   const x0=F?13.1:16.8,y=top+9.6,len=(F?41.6:67.1)+side*(F?3.42:4.78)
   const path=t=>{
      const [p,w]=surface(side*(x0+3.12*Math.sin(t*pi)-1.84*t),y+len*t,3.74+3.02*Math.sin(t*pi)+3.86*bell(t/.21))
      return [p,w]
   }
   button(side*x0,y,3.39,7.41,0x947253)
   cord(laces,size(20,11,7),size(7,5,3),path,F?1.52:1.74,accent)
   cord(pins,size(4,3,2),size(7,5,3),t=>path(.89+.13*t),F?1.96:2.08,0xd1ac75)
 }
}
function print(d,sew){
 const {F,piece,top,lod,size,accent}=d
 const {face,trace}=sew
 const patch=piece('chest embroidery',2,'detail')
 const Y=F?273:302,R=F?11.8:18.1
 // Three embroidered peaks above a short horizon.
 for(let j=0;j<3;j++){
   const cx=(j-1)*R*.98,cy=Y+(j===1?-5:1.5)
   face(patch,size(7,5,3),2,(u,v)=>{
      const x=cx+(u-.5)*R*1.37,y=cy+Math.abs(u-.5)*R*.92+v*R*.23
      return [x,y,1.47+.17*j,1-.16*v]
   },accent)
 }
 if(lod<2){
    for(const sign of signs)trace(patch,9,(t,u)=>[sign*(.1+R*1.6*t),Y+R*1.08+u,1.47],accent,R*.125,sign>0)
    for(let i=0;i<4;i++)face(patch,2,2,(u,v)=>[(i-1.5)*R*.256+(u-.5)*1.01,Y+R*1.35+v*(2+i%2),1.5],accent)
 }
}
export function hoodie(d,sew){
 cowl(d)
 pouch(d,sew)
 cords(d,sew)
 print(d,sew)
 const {F,lod,top,size,surface,piece,main}=d
 if(lod<2){
   const rib=piece('raglan seam',1,'detail')
   for(const side of signs)for(const facing of signs)for(const band of [0,1]){
     stroke(rib,size(22,12,6),(t,u)=>{
       const y=top+8.15+(F?53:61)*t
       const x=(F?18:22)+(F?36:51)*t+(F?3.3:5.2)*Math.sin(pi*t)
       return surface(side*(x+2.13*band+u*.92),y,.86,facing<0)
     },tint(main,band?.884:.592),side!==facing)
   }
 }
}
