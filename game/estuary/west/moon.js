import {Panels,plan,ellipse,pi,tau,signs,samples,lineRun,bar,vents,silver,pale,white,porcelain,
  carbon,ink,deep,foam,aqua,turquoise,lemon,honey,cedar,steel,glass} from './envelope.js'
import {sill,mullions,portal,ribbon,screen,canopy,fins,entry} from './fronts.js'
import {garden,solar,louvers} from './roofkit.js'
import {steppedPlinth} from './hill.js'
const azure=0x16728a,moss=0x5b896a,copper=0xe99b58,aurum=0xffcd6a,gold=0xffe9a5

// The crescent is folded brass with an illuminated inside bevel. The same
// contour appears on the tea house, the resort gate and the low pavilions.
function crescent(f,lod,x,y,z,r){
 const b=f.at(x,y,z)
 const g=new Panels(b),tile=g.mat('paint')
 const n=lod===2?10:lod?18:42
 const curve=(t,inset,depth=0)=>{
    const a=pi*(.224+1.454*t),k=r*(1-inset*Math.pow(Math.sin(pi*t),.715))
    return [k*Math.cos(a),-k*Math.sin(a),depth]
 }
 for(let i=0;i<n;i++){
   const lo=i/n,hi=(i+1)/n
   const a=curve(lo,0),q=curve(hi,0),s=curve(lo,.416),t=curve(hi,.416)
   if(i===0)tile.face(a,t,q,null,aurum)
   else if(i===n-1)tile.face(a,s,q,null,aurum)
   else tile.face(a,s,t,q,aurum)
   if(lod===2)continue
   tile.face(a,q,curve(hi,0,-.26),curve(lo,0,-.26),copper)
   tile.face(s,curve(lo,.416,-.26),curve(hi,.416,-.26),t,gold)
 }
 for(const [j,k,sz]of [[.264,.264,.206],[.701,.027,.13],[.17,-.39,.086]]){
    const P=[r*j,r*k,.147]
    for(let m=0;m<8;m++){
       const star=t=>[r*j+sz*r*Math.cos(t*pi*.25)*(t%2?.277:.851),r*k+sz*r*Math.sin(t*pi*.25)*(t%2?.314:1.41),-.075]
       tile.face(star(m),star(m+1),P,null,m%2?white:lemon)
    }
 }
 g.close()
}

// Independent brass edge, recessed glazing and projecting balcony screen.
// Full-depth bays are only placed on the low, sea-facing side.
function bays(f,lod,width,y,h,n,step){
 const span=width/n
 f.box(0,y,.423,width,.166,.891,pale,'paint')
 f.box(0,y+.588,.863,width,.849,.063,azure,'glass')
 f.box(0,y+1.039,.86,width+.016,.061,.064,copper,'metal')
 if(lod)return
 for(let j=0;j<=n;j++){
    const x=(j-n/2)*span
    f.box(x,y+.586,.905,.044,.929,.043,white,'metal')
    if(j>0&&j<n){
       f.box(x,y+h*.474,.427,.129,h*.864,.856,white,'paint')
       for(let k=0;k<3;k++)f.box(x-.087,y+2.072,.293+.184*k,.057,1.38,.072,honey,'wood')
    }
    if(j===n)continue
    f.box(x+span*.5,y+h-.349,.236,span*.731,.052,.26,0xffeeca,'lit')
    if((j+step)%3===0){
       const p=f.at(x+span*.347,y+.133,.953)
       p.box(0,.105,0,span*.5,.217,.442,porcelain,'paint')
       for(let k=-2;k<3;k++)p.put('globe',span*k*.081,.352+.096*Math.cos(k),0,.431,.499,.349,k===1?0xe78b9b:0x76a550,'green')
    }
 }
}
function cliffBody(g,h,split,top,n,accent){
 steppedPlinth(g,h,split-.361,2.114,0xbeced2)
 sill(g,split-.361,.361,.685,pale,accent)
 g.windows(split,top,n,1.759)
 g.deck(top,.398,.587,white,'paint',0xd6e3df)
 g.lip(top-.149,top-.024,.335,accent,'metal')
 const T=(top-split)/n
 if(g.lod<2){
   for(let k=1;k<n;k++){
      const y=split+k*T
      g.lip(y-.127,y+.113,.465,white)
      if(!g.lod)g.lip(y-.183,y-.144,.346,copper,'metal')
   }
   mullions(g,split+.04,top-.042,1.759,.149,pale)
 }
 return T
}
function resort(g,h){
 const {b,lod}=g,top=16.495
 const dy=cliffBody(g,h,4.246,top,4,azure)
 const f=g.door.f
 if(lod<2){
   for(let k=0;k<4;k++){
      const y=4.444+dy*k
      bays(f.at(7.901,0,0),lod,31.576,y,dy,8,k)
      bays(f.at(-20.61,0,0),lod,6.448,y,dy,2,k)
   }
   for(const s of g.sides){
      if(s.nz<-.93&&s.L>10.4)louvers(s.f,lod,0,10.273,s.L-.957,10.937,honey,.722,.672,s.x<0?-.692:.73)
   }
 }
 const p=entry(g)
 portal(g,null,azure,7.627,2.179,3.788)
 p.box(0,4.049,2.067,8.144,.219,.263,copper,'metal')
 p.box(0,3.926,2.204,7.942,.082,.054,gold,'lit')
 p.box(0,10.516,.51,7.936,11.772,1.093,deep,'paint')
 for(const s of signs){
   p.box(s*3.857,10.411,.792,.238,11.991,1.133,white,'paint')
   p.box(s*3.588,10.427,1.16,.057,11.886,.099,gold,'lit')
 }
 crescent(p,lod,0,12.911,1.282,2.392)
 screen(p,lod,'hotel',0,8.033,1.245,6.475,1.681)
 if(!lod){
   for(let i=0;i<11;i++){
      const w=2.7+.41*Math.cos(i*.807)
      p.box(Math.sin(i*.834)*.382,5.384+i*.107,1.085,w,.04,.079,copper,'metal')
   }
   canopy(f,lod,10.441,4.173,15.76,1.27,azure)
 }
 // Low planted roof and private infinity pool, within the roof height cap.
 const y=top+.398
 const outer=ellipse(9.621,.94,13.741,3.963,lod===2?18:44,-.015)
 const inner=ellipse(9.621,.94,13.337,3.619,lod===2?18:44,-.015)
 g.sweep(outer,y-.014,outer,y+.411,pale)
 g.sweep(outer,y+.411,inner,y+.411,white)
 g.sweep(inner,y+.312,inner,y+.411,steel,'metal',true)
 g.cap(inner,y+.334,0x24c0c7,'glass')
 if(lod<2){
   garden(g,-16.541,y-.013,3.919,8.037,3.292,white,17)
   garden(g,11.754,y-.013,7.433,10.259,.885,white,16)
   solar(b,lod,.631,y-.031,-6.146,10.354,3.81,2)
   for(let i=0;i<7;i++){
     const c=b.at(1.578+i*2.951,y,5.416,.084)
     c.box(0,.133,0,1.633,.27,.47,honey,'wood')
     c.box(0,.284,0,1.584,.113,.482,pale,'canvas')
   }
 }
}

function lodge(g,h){
 const {b,lod}=g,top=9.775,y=top+.399
 const t=cliffBody(g,h,3.702,top,2,moss)
 portal(g,'lodge',moss,3.267,1.166,3.488)
 if(lod<2){
   for(const s of g.sides){
     if(s.nz>.927&&s.L>10.621){
       const baysCount=Math.floor((s.L-1.015)/3.53)
       const p=s.f.at(s===g.door?-3.197:0,0,0)
       const span=s===g.door?s.L-6.974:s.L-1.273
       for(let j=0;j<2;j++)bays(p,lod,span,3.926+j*t,t,baysCount,j)
     }
     if(s.nx<-.8&&s.L>7.153)fins(s.f,lod,0,6.903,s.L-2,5.101,.543,cedar)
   }
   garden(g,-9.69,y,1.121,5.581,4.642,pale,11)
   solar(b,lod,8.961,y-.014,-4.432,12.491,6.265,4,.066)
 }
}

function spa(g,h){
 const {b,lod}=g,top=6.336
 cliffBody(g,h,3.76,top,1,moss)
 portal(g,'bath',moss,4.742,1.138,3.479)
 if(lod<2){
   for(const s of g.sides)if(s.L>6.13&&s!==g.door){
     louvers(s.f,lod,0,4.8,s.L-.644,2.631,honey,.52,.505)
   }
   garden(g,-4.116,top+.382,-6.814,6.115,3.336,pale,12)
   garden(g,4.086,top+.382,7.246,5.052,3.242,pale,10)
   b.box(4.951,7.092,-2.674,11.153,.692,4.264,0x8adac8,'glass',-.131)
   b.box(4.951,7.52,-2.674,11.354,.157,4.437,pale,'paint',-.131)
 }
}

function dining(g,h){
 const {b,lod}=g,top=8.484
 steppedPlinth(g,h,4.105,1.953)
 sill(g,4.105,.347,.633,white)
 g.windows(4.452,top,1,1.546)
 g.deck(top,.472,.841,white,'paint',0xc8dfd1)
 ribbon(g,(x,z)=>7.57+.29*Math.sin(.519*x+z*.282),.237,.454,pale,copper)
 portal(g,'cafe',copper,5.715,1.382,3.562)
 if(lod<2){
   mullions(g,4.452,8.171,1.546,.209,white)
   for(const s of g.sides)if(s.L>4.778&&s.nz<.811)louvers(s.f,lod,0,6.214,s.L-.472,3.191,cedar,.463,.483,-.551)
   garden(g,0,8.929,3.876,7.438,2.871,white,14)
   solar(b,lod,0,8.932,-3.416,12.422,5.628,4)
 }
}
const inns={'月池设计酒店':resort,'山月院别馆':lodge,'松风水疗馆':spa,'白檐餐厅':dining}
export function moon(b,h,lod){
 const fn=inns[h.name]
 if(!fn)return false
 const g=plan(b,h,lod)
 fn(g,h);g.close();return true
}
