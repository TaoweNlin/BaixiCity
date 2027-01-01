// Tidal Gallery: a permanent lenticular artwork at the meeting of the
// harbour and the art walk. Looking north shows a citron sun; approaching
// from the opposite shore reveals the indigo and pink face of each fin.
import {Walk,P,T,cos,sin,lerp,clamp,scale,oval,point,plus,pearl,satin,tube,lit,white,navy,aqua,bronze} from './form.js'
import {lobby,entrance,offset} from './concourse.js'
import {cutGlass,letters} from './retail.js'

const galleryFloor=4.758,roof=11.914
function chromatic(m,w){
 const {lod}=m
 const frame=m.page(),spectrum=m.page(lit)
 const begin=3.327,end=24.874
 const base=t=>5.218+.321*sin(2.781*P*t+.198)
 const crest=t=>11.16+.294*cos(T*t+.45)
 const width=end-begin
 const fins=lod===2?13:lod?32:62
 // The painted intervals are clipped at the projected disc profile on
 // each individual aluminium blade. No moving optics or video surface.
 const band=t=>{
    const m=1-((t-.44)/.164)**2
    const spread=.376*Math.sqrt(Math.max(0,m))
    const crest=.556+.07*cos(3.25*P*t-.32)
    const wave=.195+.138*sin(T*t*1.36+.637)+.102*t
    const other=.71+.12*sin(T*t*1.708)
    const keys=[0,wave*.531,wave,wave+.076,crest-spread,crest+spread,other,1]
       .filter(u=>u>=0&&u<=1).sort((a,b)=>a-b)
    const hue=(k,v)=>{
      if(k<wave*.531)return v?0x3034ba:0x078fc7
      if(k<wave)return v?0xff337c:0x174fd8
      if(k<wave+.076)return v?0xffb54b:0xfefff4
      if(k>crest-spread&&k<crest+spread)return v?0xff2c7f:0xffe223
      if(k>other)return v?0x2051dc:0x00d9da
      return v?0x00b2f7:0x038bf4
    }
    return {keys:keys.filter((x,j)=>j===0||keys[j-1]<x-.0003),hue}
 }
 const step=width/fins
 for(let j=0;j<fins;j++){
    const u=(j+.5)/fins
    const center=begin+u*width
    const low=base(u),height=crest(u)-low
    const {keys,hue}=band(u)
    const marks=lod===2?[0,.41,1]:lod===1?[0,.142,.326,.451,.76,1]:keys
    const q=(h,v)=>w.pos(center+step*.456*h,h===0?.721:.411,low+height*v)
    for(let i=1;i<marks.length;i++){
       const a=marks[i-1],b=marks[i],mid=(a+b)*.5
       spectrum.quad(q(-1,a),q(0,a),q(0,b),q(-1,b),hue(mid,false))
       spectrum.quad(q(0,a),q(1,a),q(1,b),q(0,b),hue(mid,true))
    }
    if(lod<2){
       frame.tri(q(-1,0),q(1,0),q(0,0),navy)
       frame.tri(q(-1,1),q(0,1),q(1,1),white)
       if(!lod&&j%3===0){
         m.pipe(q(0,0),q(0,1),.012,white,satin,4)
         m.pipe(q(0,0),w.pos(center,.042,low),.049,bronze,satin,4)
       }
    }
 }
 const opt={arcStep:lod?3.871:1.227}
 const T0=s=>base((s-begin)/width),T1=s=>crest((s-begin)/width)
 w.band(m.page(satin),.209,T0,.209,T1,0x172a59,begin,end,opt)
 w.band(frame,.771,offset(T0,-.237),.771,T0,white,begin,end,opt)
 w.band(frame,.745,T1,.745,offset(T1,.154),white,begin,end,opt)
 if(lod<2){
   w.band(frame,.016,offset(T0,-.237),.771,offset(T0,-.237),0xa4bcd8,begin,end,opt)
   w.band(frame,.745,offset(T1,.154),.016,offset(T1,.154),white,begin,end,opt)
 }
}
function eaves(m,w){
 const {lod}=m
 const g=m.page()
 const t=s=>T*s/w.L
 const lift=s=>.803+1.904*(.5+.5*cos(t(s)-.61))**3+.607*(.5+.5*sin(3*t(s)-.18))
 const outer=s=>1.271+.571*sin(t(s)*2+.254)+.369*lift(s)
 const top=s=>roof+lift(s)
 const edge=s=>roof-.886+.619*sin(2*t(s)-.83)
 const sections={arcStep:lod===2?6.22:lod?4.92:1.426}
 if(lod===2)w.band(g,.411,edge,.411,top,white,0,w.L,sections)
 else {
   w.profile(g,[[0,edge],[offset(outer,-.186),edge,0xc9e7ee],[outer,offset(edge,.211),white],
      [outer,offset(top,-.286),white],[offset(outer,-.114),top,white],
      [.085,offset(top,-.026),0xe2f2ec],[0,roof,0xabcdda]],0,w.L,sections)
   const inner=m.page(satin)
   w.band(inner,offset(outer,.021),offset(top,-.467),offset(outer,.021),offset(top,-.387),0x79aab5,0,w.L,sections)
   if(!lod){
      w.band(m.page(tube),offset(outer,.017),offset(edge,.281),offset(outer,.017),offset(edge,.354),aqua,0,w.L,sections)
      for(let i=0;i<79;i++){
        const s=w.L*(i+.568)/79
        w.band(inner,offset(outer,.012),offset(edge,.439),offset(outer,.012),offset(top,-.517),0xc0d6d9,s,s+.031)
      }
   }
 }
 m.cap(w.loop,roof,0xe7e9dc)
 const n=lod===2?14:lod?22:32
 const side=oval(292.83,-139.448,6.931,3.619,n).reverse()
 const heart=oval(292.83,-139.448,3.477,1.945,n).reverse()
 g.loft(side,side,roof,roof+.423,white)
 m.page(satin).loft(side,heart,roof+.423,roof+1.636,0x369db9)
 g.cap(heart,roof+1.636,white)
 if(!lod){
   for(let i=0;i<side.length;i++){
      m.pipe(point(side[i],roof+.476),point(heart[i],roof+1.665),.063,white,pearl,4)
   }
 }
}
function orbits(m,w,s,y){
 const {b,lod}=m
 const o=w.pos(s,.124,y)
 const f=w.frame(s),q=w.base(b,s,.098,y)
 q.box(0,0,.128,6.84,5.832,.302,0x174e78,'coat')
 if(lod===2)return
 const point=(x,t,d)=>[o[0]+f.u*x-f.v*d,y+t,o[2]+f.v*x+f.u*d]
 const n=lod?16:39
 for(let i=0;i<3;i++){
   const a=P*i/3
   const p=t=>{
     const x=2.695*cos(t),v=1.234*sin(t)
     return point(x*cos(a)-v*sin(a),x*sin(a)+v*cos(a),.472+.178*i+.115*cos(t))
   }
   for(let j=0;j<n;j++){
     const A=p(T*j/n),B=p(T*(j+1)/n)
     m.pipe(A,B,.074,i===1?0xffc662:white,pearl,lod?4:6)
   }
 }
 q.put('ball',0,0,.516,1.032,1.032,.739,0xff9137,'brass')
 for(const side of [-1,1])q.box(0,2.831*side,.276,6.739,.111,.182,0x63eef1,'lit')
}
export function artMuseum(m){
 const {b,lod,h}=m,w=new Walk(h.outline)
 const core=new Walk(scale(w.loop,292.376,-139.831,.946,.916))
 const entry=lobby(m,w,galleryFloor,0x2b849d,0xffaa56,white,34.948,2.471)
 entrance(m,w,entry,0,3.581,'潮音美术馆',0xffa452,3.658)
 entrance(m,w,34.948,0,2.437,'海湾馆',0x3ad7ea,3.622)
 m.cap(w.loop,galleryFloor,white)
 cutGlass(m,core,0,galleryFloor,roof,2,1.882,0x2a79be)
 if(lod<2){
   for(let j=0;j<33;j++){
      const s=core.L*j/33
      if(s>3.31&&s<25.06)continue
      const frame=core.base(b,s,.078)
      frame.box(0,8.251,.091,.139,7.128,.215,white,'coat')
   }
   const flap=core.base(b,65.113,.487)
   flap.box(0,8.342,0,8.816,2.547,.256,0x184871,'coat')
   for(const k of [-1,1])flap.box(2.791*k,8.342,-.295,.193,1.918,.607,white,'metal')
   letters(flap,'潮音美术馆',0,8.375,.216,6.811,1.233,white,.142,lod)
 }
 chromatic(m,core)
 eaves(m,core)
 orbits(m,core,32.485,8.006)
}
