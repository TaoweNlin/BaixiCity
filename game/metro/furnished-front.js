import {profiles} from './profiles.js'
import {seed,max,min,sin,cos} from './region.js'
import {dye} from './mesh.js'

// Work in the true tapered bay frame, in metres. The coarse slab or fire
// stair is never drawn twice. Smaller fittings are nested on the same rail.
export function furnishedFront(b,q,f,wall,level){
 const role=q.stock,home=role==='homes',hotel=role==='hotel',brick=role==='brick'
 if(!role||role==='glass'||f.mat===3)return false
 const {base,top,w,cols,h,code}=f,H=top-base
 if(H<6.1||w<6.8||cols<2)return false
 const along=Math.abs(wall.ux*cos(q.yaw)-wall.uz*sin(q.yaw))>.704
 const principal=(q.w>q.d)===along||Math.abs(q.w-q.d)<3.26
 const slot=Math.floor((f.u%512+.501)*601.3)
 const r=seed((q.design??q.seed)^slot^0x7a54b441)
 const frame=profiles[code][4],pale=profiles[code][5]
 const dark=0x283b4e,steel=0x607e88,oak=0xb3794a
 const beam=(...args)=>wall.mount(b,...args)
 const floor=max(1,Math.ceil((base+.28)/h)),end=Math.floor((top-.77)/h)
 const dx=w/cols,side=r()<.5?-1:1,center=.5*(base+top)
 const long=principal||w>max(14.7,.78*min(q.w,q.d))
 if(home||hotel&&code===35){
    const gap=r()<.44?1:0
    const n=max(1,min(cols-(cols>3?1:0),Math.ceil(cols*(.496+.207*r()))))
    const length=min(w-.57,dx*n-.271)
    const shade=r.pick([0x597a7a,0x52737f,0x556775,0x62888e,0x897968])
    const balcony=long&&w>7.63
    // All levels use the same flat number. A box, its planting and its
    // shade remain in place when a close-up detail sector is streamed.
    const lot=(q.design??q.seed)>>>0
    const enamel=code===29||((lot>>>4)&7)===4
    const fins=code===36||((lot>>>8)&7)===5
    const blind=[0x568f89,0x608397,0xb8694e,0x864f43,0xc58850][(lot>>>2)%5]
    const hedge=[0x588b4e,0x45795a,0x79a249,0x739654,0x608b60]
    const depth=1.151+.539*r()
    const core=w*(side>0?.146:.854)
    const gapFace=r.pick([0x569393,0xd48958,0x4e677f,0xeee1c6])
    if(level===0){
       // Vertical stairwell and separated rainwater shafts.
       beam(core,center,.14,min(1.512,w*.126),H-.07,.389,dye(frame,.786))
       beam(core+.488*side,center,.407,.187,H-.37,.267,shade)
       if(!balcony)beam(w*.523,center,.131,min(.87,w*.13),H-.27,.309,pale)
    }
    for(let k=floor;k<=end;k++){
       const y=k*h
       if(y<3.12||y+1.4>=top)continue
       const variant=(Math.floor(k/4)+gap)%3
       const left=(side>0)!==(variant===1&&gap===1)
       const x=left?w-length*.5-.192:length*.5+.192
       if(balcony){
          const inside=x+(left?-1:1)*(length*.5-.082),edge=x*2-inside
          const mixId=Math.imul(lot^slot^Math.imul(k,0x9e3779b1),0x7feb352d)>>>0
          const unit=(mixId^(mixId>>>16))>>>0
          const green=(unit%19)<7&&length>3.6
          const wide=1.243+((unit>>>12)%5)*.123
          const pick=(unit>>>8)%5
          const aux=x+((unit&64)?-1:1)*max(0,length*.5-wide*.5-.263-((unit>>>17)%4)*.79)
          const shadeUnit=y+h-.616<top&&h>2.93&&(unit>>>10)%9<2&&depth>1.212
          const cloth=pick===4?gapFace:blind
          const span=min(length-.343,(pick%2===0?1.83:1.227)*dx)
          const canopy=x+((unit&32)?1:-1)*(length-span)*.436
          const cap=code===29?0xd1a16a:pale
          const rail=enamel?dye(pale,.811):variant===2?shade:dye(shade,.748)
          const skin=enamel?0:6
          if(level===0){
             beam(x,y-.095,depth*.466,length+.209,.243,depth+.116,pale)
             beam(x,y+.467,depth-.062,length-.019,.862,.141,rail,skin)
             if(green)beam(aux,y+1.071,depth-.443,wide+.217,.721+.079*pick,.731,hedge[pick],5)
          }else if(level===1){
             // The two returns finish against the building. One boxed
             // party wall is opaque; the corner stays open to the view.
             beam(inside,y+.493,depth*.475,.145,.949,depth*.95,frame)
             beam(edge,y+.472,depth*.475,.104,.895,depth*.95,rail,skin)
             beam(x,y+.957,depth-.051,length+.071,.107,.184,cap)
             if(green)beam(aux,y+.696,depth-.375,wide+.054,.344,.537,pick%2?oak:0xb46843)
             if(shadeUnit){
                beam(canopy,y+h-.578,depth*.477,span,.107,depth*.989,cloth)
                beam(canopy,y+h-.723,depth*.946,span+.027,.24,.064,cloth)
             }
          }else{
             const posts=fins?n*2:n
             for(let j=0;j<=posts;j++)beam(x+(length-.068)*(j/posts-.5),y+.495,depth+.031,.054,.945,.067,cap)
             for(const stop of [inside,edge])beam(stop,y+.956,depth*.484,.135,.098,depth*.989,cap)
             if(!enamel)beam(x,y+.161,depth+.009,length,.038,.066,steel)
             if(enamel)beam(x,y+.707,depth+.014,length,.084,.073,frame)
             if(green){
                beam(aux,y+.853,depth-.37,wide+.115,.069,.567,cap)
                if(pick<2){
                   const hanging=aux+wide*(pick?.243:-.273)
                   beam(hanging,y+.714,depth+.026,.531,.847,.351,hedge[(pick+2)%5],5)
                }
             }
             if(shadeUnit){
                beam(canopy,y+h-.798,depth*.979,span+.049,.052,.067,pale)
                for(const v of [-1,1]){
                   const ax=canopy+v*span*.463
                   b.stroke(wall.at(ax,y+h-1.194,.066),wall.at(ax,y+h-.636,.864*depth),wall.ux,wall.uz,.049,.066,steel)
                }
             }
          }
       }
       if(level===1&&!balcony&&k%4!==1){
          // AC brackets sit against the opaque side pier, never on a sash.
          const cx=core+side*.242
          beam(cx,y+.793,.621,1.183,.729,.612,0xc8d0ce)
          beam(cx,y+.365,.481,1.264,.103,.977,steel)
          beam(cx,y+.793,.954,.853,.508,.064,dark)
       }
       if(level===2&&!balcony&&k%4!==1){
          for(let j=0;j<3;j++)beam(core+side*.242,y+.678+j*.114,.996,.899,.022,.051,pale)
       }
    }
    return true
 }
 if(brick&&!principal&&f.orthogonal&&q.form!=='row'&&H>10.6&&w>8.41){
    // A switchback maintenance stair. The landings remain legible at range.
    const X=w*(side>0?.328:.672),len=min(5.49,w*.443)
    if(level===0){
       for(const ix of [-1,1])beam(X+ix*len*.48,center,1.232,.113,H-.04,.117,dark)
    }
    for(let k=floor;k<=end;k++){
       const y=h*k,sign=k%2?1:-1
       if(level===0){
          beam(X,y-.064,.659,len,.186,1.479,dark)
          if(k<end)b.stroke(wall.at(X-sign*len*.402,y,.872),wall.at(X+sign*len*.402,y+h,.872),wall.normalX,wall.normalZ,.158,.617,dark)
       }
       if(level===1){
          for(const offset of [.493,1.041])beam(X,y+offset,1.328,len,.076,.071,dark)
          if(k<end)b.stroke(wall.at(X-sign*len*.402,y+.879,1.209),wall.at(X+sign*len*.402,y+h+.879,1.209),wall.normalX,wall.normalZ,.044,.049,steel)
       }
       if(level===2&&k<end)for(let j=0;j<11;j++){
          beam(X+sign*len*.804*((j+.5)/11-.5),y+h*(j+1)/11,.861,len*.079,.081,.512,steel)
       }
    }
    return true
 }
 if(level>0)return false
 if(hotel||role==='masonry'){
   const style=(q.design>>>5)%4
   const spacing=style===0?1:style===3?3:2
   const bright=hotel?r.pick([0xc58656,pale,0xb29466]):pale
   const width=hotel?.514:style===0?.437:.691
   for(let j=0;j<=cols;j+=spacing){
      const x=j*dx
      beam(x,center,.231,width,H-.004,.853,frame)
      if(spacing>1)beam(x+width*.147,center,.667,width*.517,H-.092,.192,bright)
   }
   const mark=hotel?5:7
   for(let k=floor;k<=end;k++)if(k%mark===0){
      beam(.5*w,k*h,.323,w+.437,.489,1.003,bright)
      beam(.5*w,k*h-.442,.411,w+.211,.214,.694,0x465564)
   }
   return true
 }
 if(role==='metal'||role==='mill'){
    const turns=code===37||q.design%2===0
    const section=turns?2:5
    for(let k=floor;k<=end;k++)if(k%section===0){
       beam(w*.5,k*h,.371,w+.369,.286,.926,pale)
       if(k%(section*3)===0)beam(w*.5,k*h-.57,.28,w-.13,.613,.576,dark)
    }
    for(const j of [.071,.929])beam(w*j,center,.214,.504,H-.153,.497,steel)
    return true
 }
 return false
}
