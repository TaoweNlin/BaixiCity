import {Panels,ellipse,bar,signs,pi,tau,white,pale,carbon,deep,cedar,honey,rose,lemon,orange} from './envelope.js'

const plant=[0x005955,0x047565,0x098555,0x249664,0x5aab4c,0x8eb739,0xcbdd62]
const bloom=[0xff4365,0xff9ab8,0xffebba,0xfff7d1,0xf13463]
function blade(mesh,a,c,d,tone,back){
 mesh.face(a,c,d,null,tone)
 mesh.face(a,d,c,null,back)
}

// Three concentric rosettes. Each leaf has a pitched rib and curved tip, with
// brighter faces high in the crown. No crossed billboard or opacity sorting.
export function rosette(mesh,x,y,z,r,seed,lod,flower=true){
 const n=lod?8:23
 for(let i=0;i<n;i++){
   const k=i/n,theta=seed*.9687+i*2.39996,s=Math.sin(theta),c=Math.cos(theta)
   const q=(.61+.42*Math.cos(i*4.1))*.2,L=r*(.86-.49*k+q),w=L*(lod?.51:.25)
   const h=(.21+.72*k+.071*Math.sin(i*3.184))*r
   const A=[x,y,z],B=[x+s*L*.49+c*w,y+h*.812,z+c*L*.49-s*w]
   const C=[x+s*L,y+h,z+c*L],D=[x+s*L*.49-c*w,y+h*.812,z+c*L*.49+s*w]
   const E=[x+s*L*.611,y+h*.91+r*.078,z+c*L*.611]
   const tint=plant[(i+seed)%3+1+Math.floor(2.4*k)]
   const sun=plant[(i+seed+1)%3+2+Math.floor(2.4*k)]
   if(lod){
      mesh.face(A,D,C,B,tint);mesh.face(A,B,C,D,plant[0]);continue
   }
   blade(mesh,A,D,E,tint,plant[0]);blade(mesh,D,C,E,sun,tint)
   blade(mesh,A,E,B,sun,plant[1]);blade(mesh,B,E,C,tint,sun)
 }
 if(!flower||lod)return
 for(let i=0;i<4;i++){
   const a=1.51*i+seed*.516,x0=x+Math.sin(a)*r*.321,z0=z+Math.cos(a)*r*.361
   const y0=y+(.766+.271*Math.cos(seed+i))*r,sz=r*.232
   const base=[x0,y0,z0]
   for(let j=0;j<5;j++){
      const angle=tau*j/5+seed
      const pt=q=>[x0+sz*Math.sin(angle+q),y0+sz*(.485+.24*Math.sin(i*2.31+j)),z0+sz*Math.cos(angle+q)]
      blade(mesh,base,pt(-.514),pt(.514),bloom[(i+seed)%5],bloom[(i+1+seed)%5])
   }
   const Q=q=>[x0+sz*.39*Math.sin(q),y0+.031,z0+sz*.39*Math.cos(q)]
   mesh.face(Q(0),Q(1.571),Q(3.142),Q(4.713),lemon)
 }
}

function planter(g,lod,tint,diam){
 const n=lod===2?8:lod?12:24,D=diam*.5
 const cir=r=>ellipse(0,0,r*D,r*D,n)
 g.sweep(cir(.67),0,cir(.77),.141,carbon,'metal')
 g.sweep(cir(.77),.141,cir(.961),.653,white,'ceramic')
 g.sweep(cir(.96),.653,cir(1),.786,tint,'paint')
 g.cap(cir(1),.786,pale,'ceramic')
 if(lod===2)return
 g.cap(cir(.88),.802,0x67463a,'stone')
 const leaf=g.mat('green')
 for(let i=0;i<(lod?4:7);i++){
    const a=tau*i/(lod?4:7)
    rosette(leaf,D*.603*Math.sin(a),.797,D*.603*Math.cos(a),D*.468,2+i,lod,i%2===1)
 }
 if(!lod){
    g.sweep(cir(.843),.293,cir(.852),.322,tint,'paint')
    g.sweep(cir(.896),.449,cir(.91),.486,tint,'paint')
    g.sweep(cir(.985),.717,cir(.993),.758,pale,'ceramic')
 }
}

function crown(g,H,seed,lod){
 const leaf=g.mat('green'),n=lod===2?9:lod?10:17
 const bend=a=>[.163*Math.sin(2.284*a+seed),H*a,.071*Math.cos(2.3*a+seed*.57)]
 const ringAt=(t,r)=>{
    const [u,,v]=bend(t)
    return ellipse(u,v,r,r,lod?6:9,.277*t)
 }
 const p=lod===2?3:lod?6:17
 for(let i=0;i<p;i++){
   const a=i/p,c=(i+1)/p,y=.77+a*(H-.77),Y=.77+c*(H-.77)
   const radius=t=>.152-.058*t+.017*Math.cos(t*5.21)
   const r=radius(a),next=radius(c)
   g.sweep(ringAt(a,r),y,ringAt(c,next),Y,i%3===0?0x80512e:0xa26834,'wood')
   if(!lod&&i>0){
      const tip=ringAt(a,r+.016)
      g.sweep(ringAt(a,r-.001),y-.018,tip,y+.012,0x7b4c2b,'wood')
      g.sweep(tip,y+.012,ringAt(a,r-.004),y+.028,0xd89557,'wood')
   }
 }
 const [ox,,oz]=bend(1)
 for(let i=0;i<n;i++){
   const k=i/n,a=i*2.399963+seed*.64,u=Math.sin(a),v=Math.cos(a)
   const r=1.955-.78*k+.171*Math.sin(7.91*i+seed)
   const h=k*2.69-1.113+.133*Math.sin(i*5+seed*.3),w=.37+.064*Math.cos(i*.963+seed)
   const tip=(t,side=0,drop=0)=>{
      const s=t*r+.043*t*t*Math.sin(a*5.712)
      return [ox+u*s+v*side,H+.856*Math.sin(pi*t*.78)+t*t*h-drop,oz+v*s-u*side]
   }
   const span=lod===2?2:lod?4:17
   for(let j=0;j<span;j++){
     const t=j/span,T=(j+1)/span
     const A=tip(t),B=tip(T)
     const size=q=>w*(.105+1.07*Math.pow(Math.sin(q*pi),.58))
     const C=plant[(j+seed+i)%2+2+Math.floor(k*2.36)],c=plant[(i+seed)%2+1+Math.floor(k*2.27)]
     for(const side of signs){
       if(lod){
         const D=tip(t,side*size(t),size(t)*.411)
         const E=tip(T,side*size(T),size(T)*.411)
         if(side>0){leaf.face(A,B,E,D,C);leaf.face(A,D,E,B,c)}
         else{leaf.face(A,D,E,B,c);leaf.face(A,B,E,D,plant[0])}
         continue
       }
       if(!j)continue
       // Each pinna narrows beyond its fold and points downwind, leaving
       // a slit at the adjacent rib. The tip leans forward on both sides.
       const wind=.921+.106*Math.sin(i*4.13+j*1.811+side)
       const d=wind*size(t+.5/span)
       const feather=(progress,edge)=>{
          const anchor=t+edge*(T-t)*.964
          const spread=d*progress
          const along=(.244+.46*anchor)*d/r*progress
          const drop=spread*(.254+.457*progress+.113*Math.sin(1.37*j))
          return tip(anchor+along,side*spread,drop)
       }
       const D=feather(.612,.071),E=feather(.605,.931),F=feather(1,.467)
       const front=(a,b,d,tint)=>blade(leaf,a,side>0?b:d,side>0?d:b,tint,plant[Math.max(0,Math.floor(k*2))])
       front(A,B,E,C);front(A,E,D,c);front(D,E,F,j%3?C:plant[5])
     }
     if(!lod)bar(g.b,A,B,.018-.011*t,t<.213?0x63864b:0xacbd5e,'green')
   }
 }
}

export function portPalm(b,lod,seed,height,tint,diam=1.33){
 const g=new Panels(b)
 planter(g,lod,tint,diam)
 crown(g,height,seed,lod)
 g.close()
}
