import {plan,pi,tau,signs,bar,samples,lineRun,vents,white,pale,porcelain,silver,steel,ink,carbon,
  foam,turquoise,aqua,blue,deep,orange,lemon,rose,honey} from './envelope.js'
import {portal,entry,screen,canopy,fins,sill,mullions,ribbon} from './fronts.js'
import {garden,louvers,vault,solar,wheel} from './roofkit.js'
import {board,badge} from './art.js'

function club(g){
 const {b,lod}=g
 g.wall(0,.358,porcelain,'stone')
 g.windows(.358,3.774,1,2.42)
 sill(g,3.774,.311,.46,white)
 g.windows(4.085,7.136,1,1.704)
 g.deck(7.136,.341,.621,white,'paint',porcelain)
 if(lod<2){
    g.lip(.282,.406,.118,deep)
    g.lip(7.022,7.133,.489,blue)
    mullions(g,.393,3.739,2.42,.212,white)
    mullions(g,4.111,7.11,1.704,.119,silver)
 }
 ribbon(g,(x,z)=>4.407+.247*Math.sin(x*.378+z*.11),.184,.581,lemon)
 portal(g,'roller',blue,7.673,1.84,3.533)
 const f=g.door.f
 // An 11 m inline skate marque projects toward the crossing. The axle
 // beam and round hubs have independent silhouettes, even at middle range.
 f.box(-11.372,5.822,.364,13.942,2.413,.543,deep,'coat')
 f.box(-11.372,6.98,.599,14.086,.114,.234,white,'paint')
 const curve=u=>[-18.26+u*13.72,6.201+.536*(2*u-1)**4,.87]
 lineRun(f,samples(lod===2?4:14,curve),.127,turquoise,'paint')
 if(lod<2){
   for(let i=0;i<4;i++)wheel(f,lod,(i-1.5)*2.65-11.406,5.535,.898,.836,[orange,lemon,turquoise,rose][i])
   screen(f,lod,'flight',11.031,5.799,.578,6.35,2.327)
   fins(f,lod,17.428,5.771,3.746,2.376,.48,blue,.34,-1)
   for(const s of signs){
      const t=f.at(11.221*s,0,0)
      t.box(0,.458,.13,12.04,.226,.377,white,'metal')
      canopy(t,lod,0,4.08,11.71,1.021,s>0?orange:blue)
   }
   for(const s of g.sides){
      if(s.nz>-.8||s.L<9.5)continue
      if(s.x<0)screen(s.f,lod,'race',0,5.756,.637,7.655,1.879)
      else{
        screen(s.f,lod,'roller',0,5.749,.614,8.002,1.932)
        louvers(s.f,lod,-8.26,5.86,4.082,2.18,aqua,.667)
      }
   }
 }else{
   for(let i=0;i<4;i++)wheel(f,lod,(i-1.5)*2.65-11.406,5.535,.898,.836,[orange,lemon,turquoise,rose][i])
   screen(f,lod,'flight',11.031,5.8,.616,6.35,2.327)
 }
 vault(g,{x:-8.137,z:.25,y:8.183,w:24.686,d:9.149,rise:1.312,skew:.72,lanes:9,
    colours:[white,0x76d8e2,turquoise,white,0xff8940],curve:.293})
 if(lod<2){
   garden(g,11.86,7.468,2.904,6.156,1.065,pale,14)
   vents(b,7.18,7.463,-1.64,2.746,1.182,!lod)
   vents(b,10.42,7.463,-.855,2.747,1.183,!lod)
 }
}

// Wall/room registration is shared by the training and teaching blocks.
// Floor rings are always at the same height as the window cells.
function moduleBay(g,n,h,col){
 g.wall(0,.336,silver,'stone')
 g.windows(.336,3.846,1,2.058)
 sill(g,3.846,.451,.706,white,col)
 g.windows(4.297,h,n,1.82)
 g.deck(h,.51,.67,white,'paint',porcelain)
 const stride=(h-4.297)/n
 if(g.lod===2)return stride
 g.lip(h-.161,h-.012,.456,col)
 for(let j=1;j<n;j++){
   const y=4.297+j*stride
   g.lip(y-.15,y+.19,j%2?.382:.661,white)
   if(!g.lod)g.lip(y-.224,y-.171,.31,col)
 }
 mullions(g,.376,3.816,2.058,.252)
 mullions(g,4.34,h-.076,1.82,.175,silver)
 for(const s of g.sides)if(s.L>6){
   for(let j=0;j<n;j++){
      const y=4.297+(j+.799)*stride
      s.f.box(0,y,.204,s.L-.138,.105,.58,white,'paint')
   }
 }
 return stride
}

function main(g){
 const {b,lod}=g,h=18.652
 moduleBay(g,4,h,turquoise)
 const front=g.sides.find(s=>s.nz<-.96&&s.L>34)
 if(front){
   const f=front.f
   // Recessed digital campus mural, with a white winged frame.
   screen(f,lod,'flight',7.34,11.21,1.042,16.831,8.231)
   if(lod<2){
     louvers(f,lod,-10.247,12.203,11.84,10.716,turquoise,1.21,.935,-.72)
     for(const s of signs){
       f.box(7.34+s*8.667,11.25,.684,.508,9.217,1.273,white,'paint')
       f.box(7.34+s*8.718,11.27,1.345,.203,8.885,.097,s>0?blue:lemon,'paint')
     }
     f.box(7.34,15.733,.661,17.77,.29,1.352,white,'paint')
     f.box(7.34,6.845,.661,17.77,.29,1.352,white,'paint')
   }
   screen(f,lod,'school',-9.454,5.582,.796,8.502,1.86)
 }
 for(const s of g.sides){
   if(s.nz>.97&&s.L>10){
     louvers(s.f,lod,0,11.394,s.L-2.335,12.864,s.x>0?orange:blue,.923,1.19)
     if(lod<2)canopy(s.f,lod,0,4.199,s.L-2.56,.926,blue)
   }
   if(s.nx<-.89&&s.L>8){
     if(lod<2)fins(s.f,lod,-1.063,11.247,6.247,13.34,1.093,white,.411)
   }
 }
 const door=entry(g)
 portal(g,'school',blue,5.869,2.113,3.564)
 for(const s of signs){
   const x=1.482+s*3.03
   door.box(x,11.435,.64,.429,14.566,1.092,white,'paint')
   door.box(x,11.411,1.221,.142,14.047,.097,s===1?lemon:blue,'paint')
 }
 vault(g,{x:7.801,z:-4.903,y:19.971,w:21.835,d:11.92,rise:1.297,skew:.862,
    lanes:7,colours:[porcelain,0x44bad1,white,turquoise,white,0x319bb8,pale],curve:.74})
 if(lod<2){
   garden(g,-11.283,19.153,-7.553,7.314,2.2,white,18)
   garden(g,-6.13,19.153,9.62,6.274,1.892,pale,12)
   solar(b,lod,-7.26,19.149,1.491,14.249,8.456,4)
   vents(b,-15.783,19.16,1.423,1.809,2.366,!lod)
 }
}
function labs(g){
 const {b,lod}=g,h=14.601
 moduleBay(g,3,h,orange)
 portal(g,'labs',aqua,6.671,1.865,3.543)
 for(const s of g.sides){
   if(s.nz<-.98&&s.L>36){
     const f=s.f
     if(lod<2){
       for(const u of signs){
         const x=u*12.064
         louvers(f,lod,x,9.323,10.664,8.856,u>0?turquoise:blue,.906,1.017,u*.431)
         f.box(x,4.672,.574,11.142,.449,1.143,white,'paint')
         f.box(x,13.914,.574,11.142,.449,1.143,white,'paint')
       }
     }
     screen(f,lod,'flight',0,10.827,.929,10.571,5.286)
   }
   if(s.nx>.98&&s.L>15)louvers(s.f,lod,1.122,9.273,s.L*.763,8.18,orange,.771)
   if(s.nz>.99&&s.L>20){
      screen(s.f,lod,'labs',2.071,6.129,.827,8.559,2.042)
      if(lod<2)fins(s.f,lod,-7.388,9.344,3.283,8.751,.817,white)
   }
 }
 const p=b.at(8.49,15.107,.314)
 p.box(0,.902,0,13.751,1.81,6.924,steel,'ribs')
 p.box(0,1.873,0,14.087,.202,7.578,white,'paint')
 if(lod<2){
   solar(b,lod,-8.726,15.105,-3.015,16.786,9.758,4)
   for(let j=0;j<4;j++)vents(b,3.751+3.526*j,15.106,6.526,2.763,1.812,!lod)
   garden(g,8.175,15.101,-8.289,8.891,1.449,pale,15)
   for(const s of signs)fins(p.at(0,0,3.476*s,s<0?pi:0),lod,0,.879,12.444,1.3,.246,porcelain,.494)
 }
}

function gym(g){
 const {b,lod}=g
 g.wall(0,.604,porcelain,'stone')
 g.windows(.604,3.774,1,2.411)
 sill(g,3.774,.522,.673,white)
 g.windows(4.296,8.767,1,1.648)
 g.deck(8.767,.459,.761,pale,'paint',porcelain)
 ribbon(g,(x,z)=>5.477+.622*Math.cos(x*.357+z*.189),.391,.629,white,turquoise)
 portal(g,'gym',blue,7.313,2.062,3.547)
 if(lod<2){
   mullions(g,.659,3.709,2.411,.22)
   mullions(g,4.289,8.694,1.648,.173)
   for(const s of g.sides)if(Math.abs(s.nx)>.91&&s.L>7)louvers(s.f,lod,0,6.519,s.L-1.027,4.418,white,.896,.911,s.nx)
 }
 const north=g.sides.find(s=>s.nz<-.9&&s.L>9)
 if(north)screen(north.f,lod,'gym',0,7.428,.713,8.351,1.987)
 vault(g,{x:0,z:0,y:9.902,w:26.573,d:19.773,rise:1.793,skew:.838,lanes:12,
    colours:[blue,turquoise,white,white,white,white,white,turquoise,white,white,white,blue],curve:.317})
 if(lod<2){
   for(const x of [-13.264,13.234])for(const z of [-7.332,.018,6.587]){
      const p=b.at(x,9.204,z)
      p.box(0,.427,0,1.428,.871,1.441,white,'paint')
      p.box(0,.452,0,1.461,.196,1.475,carbon,'ribs')
   }
 }
}

// The auditorium uses a radial folded roof instead of a box on an
// irregular plot. The underside terminates on the exact curved plan.
function forum(g){
 const {b,lod,loop}=g
 g.wall(0,.367,silver,'stone')
 g.windows(.367,3.646,1,1.667)
 sill(g,3.646,.49,.563,white)
 g.wall(4.136,6.426,blue,'ribs')
 g.deck(6.426,.318,.543,pale,'paint',porcelain)
 portal(g,'stage',rose,4.003,1.413,3.511)
 const sheet=g.mat('paint'),outer=g.rim(.427)
 // Rays meet on the high acoustic cone, giving the metal panels a fan
 // texture which remains legible looking down from the hill school.
 const peak=[-3.31,9.206,-.694]
 const datum=([x,z])=>7.116+.204*Math.sin(x*.7+z*.35)+.331*(z+14)/29
 for(let i=0;i<outer.length;i++){
   const a=outer[i],c=outer[(i+1)%outer.length],n=Math.max(1,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/2.904))
   const at=t=>{
     const x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t
     return [x,datum([x,z]),z]
   }
   for(let j=0;j<n;j++){
     const p=at(j/n),q=at((j+1)/n)
     sheet.face(p,q,peak,null,[0x49c9cb,0x8de0e7,white,0xd1eafa][(i+j)%4])
     sheet.face([p[0],6.681,p[2]],[q[0],6.681,q[2]],q,p,white)
     if(!lod&&n>1)bar(b,p,peak,.058,white)
   }
 }
 if(lod<2){
   g.lip(6.198,6.333,.323,orange)
   mullions(g,.406,3.604,1.667,.195)
   for(const s of g.sides){
     if(s.L<=10)continue
     if(s.nz>.9)screen(s.f,lod,'stage',0,5.184,.268,7.196,1.748)
     else louvers(s.f,lod,0,5.184,s.L-.779,2.031,white,.45,.725)
   }
 }
}

function clinic(g){
 const {b,lod}=g
 g.wall(0,.54,silver,'stone')
 g.windows(.54,3.74,1,1.874);g.wall(3.74,4.395,pale)
 g.deck(4.395,.461,.55,white,'paint',porcelain)
 g.lip(4.181,4.363,.438,rose)
 portal(g,'rescue',rose,3.584,1.103,3.472)
 if(lod<2){
   mullions(g,.567,3.727,1.874,.21)
   for(const s of g.sides)if(s.nx<-.8||s.nz<-.8){
      const f=s.f
      f.box(0,2.238,.371,2.661,2.661,.351,rose,'paint')
      f.box(0,2.238,.593,1.881,.563,.157,white,'lit')
      f.box(0,2.238,.655,.563,1.842,.147,white,'lit')
   }
   solar(b,lod,0,4.846,0,7.615,5.709,3,.119)
 }
}
const clubs={'白帆轮滑基地':club,'帆翼教学楼':main,'风帆学院实验楼':labs,'风翼体能馆':gym,'风帆学院礼堂':forum,'海上急救室':clinic}
export function sports(b,h,lod){
 const fn=clubs[h.name]
 if(!fn)return false
 const g=plan(b,h,lod)
 fn(g);g.close();return true
}
