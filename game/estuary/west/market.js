import {plan,ellipse,outlineRail,pi,signs,bar,samples,lineRun,vents,white,pale,porcelain,
 silver,steel,ink,carbon,foam,turquoise,aqua,blue,deep,orange,lemon,rose,pink,honey,cedar} from './envelope.js'
import {board,badge} from './art.js'
import {portal,entry,screen,canopy,fins,sill,mullions,shutter,ribbon} from './fronts.js'

// Three independently suspended tensile foils. The cables land on the white
// V frames, so the alternating lifted corners can also be read from the pier.
function wing(g,x,z,w,d,i){
 const {lod,b}=g,high=!lod,top=g.mat('canvas'),hem=g.mat('paint')
 const palette=[[0xfc542e,0xff8b29,0xffbf39,0xffecb2],[0xeb3263,0xff7254,0xffa147,0xffd869],[0xff8420,0xffbf2c,0xffda75,0xff7141]][i]
 const s=i===1?-1:1
 function p(u,v,dy=0){
   const a=u*2-1,c=1-2*v
   const y=10.306+1.027*a*c*s+.39*c*c+.287*a*a+.26*c
   return [x+a*w*(.41+.087*c*c),y+dy,z+c*d*(.436+.057*a*a)]
 }
 const nx=lod===2?4:8,ny=lod===2?3:lod?6:14
 for(let j=0;j<4;j++){
   top.grid(nx/4,ny,(u,v)=>p((u+j)*.25,v),palette[j])
   if(lod<2)top.grid(nx/4,ny,(u,v)=>p((u+j)*.25,v,-.086),palette[j],true)
 }
 for(const [k,c]of [[0,white],[1,white],[2,pale],[3,white]]){
   const f=(t,y)=>k===0?p(t,0,y):k===1?p(1,t,y):k===2?p(1-t,1,y):p(0,1-t,y)
   const n=k%2?ny:nx
   for(let j=0;j<n;j++){
     const lo=j/n,hi=(j+1)/n
     hem.face(f(lo,-.171),f(hi,-.171),f(hi,.053),f(lo,.053),c)
   }
   if(lod<2)lineRun(b,samples(n,t=>f(t,.046)),.058,white)
 }
 for(const side of signs){
   const stem=[x+w*.117*side,9.319,z]
   bar(b,[x+w*.054*side,8.12,z],stem,.149,white,'paint')
   for(const dir of [0,1]){
      const far=p(side>0?.977:.023,dir,-.106)
      bar(b,stem,far,.084,white,'paint')
      if(high){
        const tip=p(side>0?.905:.095,dir===1?.833:.167,-.069)
        bar(b,[stem[0],8.957,stem[2]],tip,.038,silver)
        b.rod(far[0],far[1],far[2],.118,.286,white,'paint')
      }
   }
 }
 if(!high)return
 for(let j=1;j<4;j++){
    lineRun(b,samples(ny,t=>p(j/4,t,-.102)),.037,pale)
    lineRun(b,samples(ny,t=>p(j/4,t,.019)),.023,white)
 }
 for(const v of [.25,.5,.75])lineRun(b,samples(nx,t=>p(t,v,-.138)),.042,white)
 b.rod(x,9.52,z,.122,1.13,white,'paint')
 b.rod(x,9.462,z,.385,.153,0xffe3a7,'lit')
}

// Fish counters behind a row of raised louvres. Swappable chalkboards and
// the fish mural fill the public side; the cold docks load from the north.
function shopWindows(f,x,n,step,lod,col){
 for(let j=0;j<n;j++){
   const t=f.at(x+j*step,0,0)
   t.box(0,.726,.275,step-.14,1.151,.445,porcelain,'ceramic')
   t.box(0,1.319,.281,step-.045,.103,.565,pale,'paint')
   t.box(0,.792,.505,step-.29,.764,.042,col,'paint')
   if(lod)continue
   for(let pair=0;pair<2;pair++){
     const p=t.at((pair-.5)*step*.472,1.488,.332)
     p.box(0,0,0,step*.419,.111,.342,steel,'metal',0,0,.116)
     for(let k=0;k<5;k++){
       const dx=step*.084*(k-2)
       p.put('globe',dx,.079,.006,.137,.109,.281,(pair+j)%2?0xffb149:0xa1cad6,'coat',.151,.252)
     }
   }
   t.box(0,2.759,.163,step*.803,.293,.097,cedar,'wood')
   for(let k=0;k<3;k++)t.box(step*(k-1)*.257,2.744,.224,step*.217,.124,.035,k===1?0xffedba:0xffd295,'lit')
   t.rod(.023,2.397,.314,.086,.126,lemon,'lit')
   t.rod(.023,2.543,.314,.022,.177,ink,'metal')
 }
}

function west(g){
 const b=g.b,lod=g.lod
 g.wall(0,.336,silver,'stone')
 g.windows(.336,3.564,1,2.38)
 sill(g,3.564, .596,.68,white,foam)
 g.windows(4.16,7.813,1,1.53)
 g.deck(7.813,.38,.76,white,'paint',porcelain)
 g.lip(7.604,7.808,.344,turquoise,'paint')
 if(lod<2){
   g.lip(.253,.414,.122,steel,'metal')
   g.lip(4.191,4.291,.36,deep)
   g.lip(7.512,7.595,.413,silver,'metal')
   mullions(g,.37,3.554,2.38,.21,white)
   mullions(g,4.232,7.56,1.53,.141,silver)
   outlineRail(b,g.rim(-.31),8.181,.783,steel,lod?3.12:1.559)
 }
 wing(g,-11.14,0,10.96,13.864,0)
 wing(g,.247,-.43,11.051,13.886,1)
 wing(g,11.688,1.31,10.82,9.517,2)
 const main=g.door.f,x=g.door.shift
 screen(main,lod,'shoal',-6.173,5.918,.44,8.197,3.166)
 screen(main,lod,'open',-13.673,5.934,.408,5.17,1.201)
 canopy(main,lod,-7.681,3.625,16.14,1.28,aqua)
 if(lod<2){
    shopWindows(main,-14.22,6,2.61,lod,deep)
    fins(main,lod,2.326,6.017,5.608,2.915,.421,porcelain,.55)
    fins(main,lod,15.514,5.942,2.73,3.05,.36,orange,.42)
 }
 portal(g,'mart',deep,7.456,1.869,3.556)
 const side=g.sides.find(s=>s.nx>.998)
 if(side){
   screen(side.f,lod,'open',0,5.973,.462,7.47,1.825)
   canopy(side.f,lod,0,3.567,side.L-.73,1.317,orange)
   if(lod<2)shopWindows(side.f,-2.53,3,2.55,lod,blue)
 }
 for(const q of g.sides){
   if(q.nz<-.9&&q.L>20){
     screen(q.f,lod,'mart',-5.568,6.083,.539,9.368,2.234)
     if(lod<2){
       shutter(q.f,lod,7.411,4.465,3.308)
       fins(q.f,lod,6.167,6.12,8.71,2.71,.563,silver)
       badge(q.f,'fare',-7.927,2.423,.312,5.052,1.267)
     }
   }else if(q.nx<-.9&&q.L>10){
     if(lod<2)fins(q.f,lod,0,5.937,q.L-1.516,3.251,.49,blue,.387)
     canopy(q.f,lod,0,3.528,q.L-1.118,1.002,deep)
   }else if(q.nx>.32&&q.nz<-.537){
     screen(q.f,lod,'shoal',0,5.968,.32,6.352,3.084)
   }
 }
 if(!lod){
   vents(b,11.87,8.196,-3.58,2.983,1.37)
   vents(b,-14.24,8.196,-5.68,3.16,1.34)
   const p=entry(g)
   for(const m of signs){
      bar(p,[m*2.872,4.138,.581],[m*2.822,5.102,1.652],.049,silver)
      p.box(m*3.48,5.759,.183,.143,2.821,.397,white,'paint')
   }
   for(let j=0;j<8;j++)main.box(-15.1+j*2.14,.565,.518,1.742,.055,.045,foam,'lit')
 }
}

// A glazed shell of staggered radial panels over the round-ended food court.
// Every rib and leading edge follows the same analytic datum as the skin.
function collector(g){
 const {b,lod}=g,n=lod===2?20:lod?34:56
 const mid=[-.6,-.747]
 const xy=(u,t)=>{
   const a=u*2*pi,dx=Math.cos(a)*13.905,dz=-Math.sin(a)*7.337
   return [mid[0]+dx*t,mid[1]+dz*t-.102*dx*t]
 }
 const at=(u,t,dy=0)=>{
   const [x,z]=xy(u,t)
   return [x,8.337+1.409*(1-t*t)+.328*Math.cos(2*pi*u*3)*t*t+dy,z]
 }
 const panes=g.mat('glass'),rims=g.mat('paint'),bands=lod===2?2:lod?4:8
 for(let j=0;j<n;j++){
   const a=j/n,c=(j+1)/n
   for(let v=0;v<bands;v++){
      const r=.119+.881*v/bands,R=.119+.881*(v+1)/bands
      panes.face(at(a,R),at(c,R),at(c,r),at(a,r),[0x07a3c3,0x1492c4,0x54c7da,0x007ab2][j%4])
   }
   rims.face(at(a,1,7.632-at(a,1)[1]),at(c,1,7.632-at(c,1)[1]),at(c,1,.024),at(a,1,.024),white)
   rims.face(at(a,.119),at(c,.119),at(c,.119,9.982-at(c,.119)[1]),at(a,.119,9.982-at(a,.119)[1]),orange)
   if(lod<2){
     bar(b,at(a,1,.035),at(c,1,.035),.052,white,'paint')
     if(!(j%(lod?3:2)))lineRun(b,samples(bands,t=>at(a,.119+t*.881,.046)),.047,pale)
   }
 }
 if(!lod)for(const t of [.118,.396,.711])lineRun(b,samples(n,u=>at(u,t,.041)),.041,pale)
 const centre=Array.from({length:n},(_,j)=>xy(j/n,.119))
 g.cap(centre,9.982,lemon,'lit')
}
function east(g){
 const {b,lod}=g
 g.wall(0,.284,porcelain,'stone')
 g.windows(.284,3.527,1,2.14)
 sill(g,3.527,.512,.59,white,lemon)
 g.windows(4.039,7.256,1,1.82)
 g.deck(7.256,.398,.763,white,'paint',porcelain)
 ribbon(g,(x,z)=>6.455+.328*Math.cos(x*.235+z*.201),.28,.515,orange,orange)
 collector(g)
 if(lod<2){
   g.lip(.248,.373,.154,steel,'metal')
   mullions(g,.29,3.54,2.14,.191)
   mullions(g,4.09,7.187,1.819,.167)
   g.lip(7.16,7.233,.502,silver,'metal')
 }
 portal(g,'table',orange,6.166,1.307,3.532)
 for(const s of g.sides){
   if(s.L<5.2||s===g.door)continue
   const f=s.f
   if(s.nz>.8){
      screen(f,lod,'bowl',-5.352,5.373,.381,8.108,1.896)
      screen(f,lod,'ice',6.177,5.369,.381,7.448,1.829)
      canopy(f,lod,-6.49,3.419,12.2,1.198,orange)
      canopy(f,lod,6.048,3.419,12.075,1.198,rose)
      if(lod<2){
        shopWindows(f,-10.81,4,2.752,lod,orange)
        shopWindows(f,1.982,4,2.762,lod,rose)
      }
   }else if(s.nz<-.78&&s.L>10){
      screen(f,lod,'table',.017,5.486,.643,8.527,1.941)
      if(lod<2){
        shutter(f,lod,-6.489,4.298,3.151)
        fins(f,lod,5.972,1.956,6.733,2.688,.361,honey,.411)
      }
   }else if(s.nx>.88){
      canopy(f,lod,0,3.362,s.L-.513,1.073,lemon)
      if(lod<2)fins(f,lod,0,5.276,s.L-.348,2.141,.226,white,.412,-1)
   }
 }
 if(!lod){
   vents(b,-10.416,7.665,7.13,3.184,1.364)
   vents(b,10.916,7.665,7.137,2.923,1.263)
 }
}

export function market(b,h,lod){
 const g=plan(b,h,lod)
 if(h.name==='海棠市集西厅')west(g)
 else east(g)
 g.close()
}
