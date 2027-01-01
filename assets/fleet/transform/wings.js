import * as T from 'three'
import {TAU,lerp,mix,V,group,module,joint,bilateral,piece,ball,link,pin,ring,tube,hex,bolt,outline,sheet,grid,shell,pod,lathe,band,soft,rail,quad} from './forge.js'
import {planeX as X,planeY as Y,planeZ as Z} from './transform.js'
const vertical=[0,1,0],sky=[0,-1,0]
const point=(angle,r,y)=>[X+r*Math.cos(angle),y,Z+r*Math.sin(angle)]
function duct(h,m){
 const l=(mat,profile)=>lathe(h,mat,[X,0,Z],profile,72,[0,1,0])
 l(m.bore,[[421,121],[407,127],[289,127],[282,122],[282,114],[294,109],[404,113],[421,120],[421,121]])
 l(m.mach,[[304,143],[281,143],[274,138],[274,126],[277,123],[293,121],[299,121]])
 l(m.alu,[[282,146],[275,141],[272,136],[272,131],[274,130]])
 l(m.anod,[[422,141],[418,148],[410,148],[411,124],[418,119],[423,123],[423,140]])
 l(m.seal,[[295,107],[296,109],[300,108],[304,94],[306,75],[306,41],[307,36],[308,40],[308,108],[295,107]])
 ring(h,m.edge,[X,273,Z],138,1.8,80,vertical)
 ring(h,m.ocean,[X,276,Z],124,4,80,vertical)
 ring(h,m.cyan,[X,274,Z],124,2.7,80,vertical)
 ring(h,m.chalk,[X,274,Z],128,1.15,80,vertical)
 ring(h,m.laser,[X,422,Z],126,2.1,72,vertical)
 // The through-opening carries a circular race. The folded wheel occupies
 // the lower storey of the duct, leaving the upper rotor free to spin.
 for(let i=0;i<24;i++){
   let a=i*TAU/24
   bolt(h,m,point(a,134,272),sky,2.24)
   if(i%3===0)link(h,m.mach,point(a,122,422),point(a+.196,31,414),3.3)
 }
 const fan=joint(h,'涵道桨盘',X,Y,Z),d=fan.slot
 for(let i=0;i<11;i++){
    const a=i*TAU/11
    const blade=(u,v)=>{
      const r=21+u*94
      return point(a+.285*u-.093*Math.sin(u*3.13)+(v-.5)*(.46-u*.198),r,280+20*v+3.1*u-7.2*Math.sin(Math.PI*v))
    }
    grid(d,m.anod,7,4,blade)
    grid(d,m.spoke,7,3,(u,v)=>{let p=blade(u,v);p[1]+=3.82;return p},true)
    grid(d,m.edge,7,1,(u,v)=>{let p=blade(u,.065*v);p[1]-=.86;return p})
    for(let v of [0,1])grid(d,m.mach,7,1,(u,w)=>{let p=blade(u,v);p[1]+=3.81*w;return p},!!v)
 }
 const cyl=(a,b,r,q,c)=>link(d,c,[X,a,Z],[X,b,Z],r,q,36)
 cyl(323,278,21,32,m.seal);cyl(278,272,33,32,m.mach);cyl(272,268,31,28,m.alu)
 cyl(268,266,23,22,m.ocean);cyl(266,261,18,13,m.cyan);cyl(261,260,13,11,m.line)
 for(let i=0;i<10;i++)bolt(d,m,point(TAU*i/10,26,268),sky,1.7)
 return fan.pivot
}
function covers(g,m){
 // Map editable perimeter arcs to the circular throat. The tip panels share
 // the leading spar with the sides of the hydro-ski, keeping its orange chine.
 const path=[
 [940,349,407],[917,346,498],[859,349,586],[792,348,627],[694,348,656],
 [616,352,657],[537,356,621],[476,359,529],[426,366,453],[357,371,361],
 [332,375,272],[351,378,181],[526,381,163],[676,389,178],[854,367,180],
 [933,361,222],[956,352,289],[940,349,407]
 ]
 const sectors=[0,3,6,9,11,14,17]
 const surface=(u,v,lower=false)=>{
    let [x,y,z]=rail(path,u/17,.377),a=Math.atan2(z-Z,x-X)
    let inside=point(a,142,lower?412:279)
    let f=v
    return [lerp(inside[0],x,f),lerp(inside[1],y+(lower?17:-17),f*f*(2-f))+(lower?5:-1)*Math.sin(Math.PI*v),lerp(inside[2],z,f)]
 }
 for(let i=0;i<sectors.length-1;i++){
   let a=sectors[i],b=sectors[i+1],n=(b-a)*8,shape=(u,v,l=false)=>surface(lerp(a,b,u),v,l)
   grid(g,i===4?m.navy:m.milk,n,9,(u,v)=>shape(u,v))
   grid(g,i===4?m.seal:m.ash,n,6,(u,v)=>shape(u,v,true),true)
   grid(g,m.ink,n,2,(u,v)=>mix(shape(u,1),shape(u,1,true),v),true)
   tube(g,m.anod,Array.from({length:9},(_,j)=>shape(0,j/8)),.98,14,5)
   tube(g,m.edge,Array.from({length:n+1},(_,j)=>shape(j/n,1)),1.52,n,5)
   for(let j of [.15,.72]){
     let p=shape(.06,j)
     bolt(g,m,p,sky,2.67)
   }
 }
 // Ring seam and blue inboard stripe with inspection screws.
 const seam=[]
 for(let i=0;i<=96;i++){
    let u=i*17/96
    let v=surface(u,1)
    seam.push(surface(u,Math.min(.6,32/(Math.hypot(v[0]-X,v[2]-Z)-142))))
 }
 tube(g,m.mach,seam,1.18,110,6)
 for(let i=0;i<17;i++)bolt(g,m,surface(i+.24,.084),sky,2.49)
 for(let [a,b] of [[10.23,11.21],[14.21,14.91]]){
   grid(g,m.ink,12,5,(u,v)=>{
     let k=surface(lerp(a,b,u),.15+.849*v)
     k[1]-=1.72;return k
   })
 }
 // A separate ram inlet contains real blades, with a raised porcelain lip.
 const mouth=module(g,'进气口')
 const cut=[ [197,345],[292,343],[306,395],[216,400] ],hole=[[212,356],[281,353],[292,384],[225,388]]
 sheet(mouth,m.alu,cut,309,35,3,[hole],6,'zy')
 sheet(mouth,m.black,hole,320,2,1,[],4,'zy')
 for(let j=0;j<5;j++){
    let z=221+j*13
    link(mouth,m.anod,[315,356,z],[314,387,z+10],2.6)
 }
 tube(mouth,m.seal,[[334,371,304],[359,366,352],[425,362,455],[482,357,538],[545,355,629]],12,24)
 tube(mouth,m.cyan,[[398,361,439],[423,359,473],[451,356,512]],5.93)
 tube(mouth,m.line,[[395,359,440],[422,357,473],[447,354,510]],2.15)
 // Rear exhaust aperture and layered secondary skin.
 sheet(g,m.bore,[[237,334],[333,326],[315,371],[240,383]],932,33,3,[],5,'zy')
 sheet(g,m.alu,[[222,323],[338,318],[332,380],[232,394]],942,26,3,[[[237,334],[324,331],[316,368],[245,380]]],5,'zy')
 for(let j=0;j<5;j++){
   let z=248+j*14
   link(g,m.anod,[965,333,z],[965,379,z+6],3.4)
 }
}
function flap(g,m){
 let rig=joint(g,'副翼 · 折叠后段',663,352,593)
 const h=rig.slot
 const fore=[[612,327,553],[624,319,643],[634,329,789],[631,341,954],[613,357,1067]]
 const ridge=[[721,310,535],[744,314,643],[731,324,779],[709,337,948],[654,351,1060]]
 const edge=[[877,334,540],[862,338,649],[813,346,806],[748,352,965],[663,362,1067]]
 const down=[[874,363,540],[863,360,649],[811,365,806],[748,368,965],[661,372,1067]]
 const bottom=[[612,395,554],[604,394,642],[613,383,789],[612,373,954],[595,369,1067]]
 shell(h,m.milk,[fore,ridge],true,5,2)
 shell(h,m.navy,[ridge,edge],true,5,2)
 shell(h,m.anod,[edge,down],true,5,2)
 shell(h,m.ash,[bottom,down],false,5,2)
 tube(h,m.ink,edge,2.22,25)
 tube(h,m.bay,ridge,1.47,25)
 const back=(u,v)=>{
    const p=mix(rail(ridge,v),rail(edge,v),u)
    p[1]-=2.2;return p
 }
 for(let j=0;j<2;j++)grid(h,m.chalk,4,2,(u,v)=>back(.061+u*.85,.354+j*.052+u*.051+v*.037))
 for(let j of [1,2,3]){
   tube(h,m.anod,[fore[j],ridge[j],edge[j]],1.02,6)
   bolt(h,m,back(.72,j/4+.02),sky,2.45)
 }
 // Canted end plate. Its tangerine blade catches the rim light in top view.
 const tip=[[475,305,1030],[521,323,1054],[610,337,1078],[674,350,1089],[702,353,1083]]
 const bevel=[[472,310,1034],[523,332,1078],[617,347,1102],[680,356,1103],[703,355,1083]]
 const lip=[[471,314,1031],[511,351,1059],[603,379,1090],[672,374,1094],[701,359,1083]]
 shell(h,m.peel,[tip,bevel],false,5,6)
 shell(h,m.sun,[bevel,lip],true,5,7)
 tube(h,m.peel,bevel,1.62)
 shell(h,m.red,[lip,[[497,347,1027],[536,371,1027],[602,373,1044],[661,366,1064],[692,358,1076]]],false,4,4)
 return rig.pivot
}
function wingRoot(h,m){
 const r=joint(h,'翼梁 · 展开',620,360,140),g=r.slot
 // Support rails clear both boots. The boot remains on its machined peg.
 for(let [x,y] of [[410,383],[889,366]]){
   link(g,m.bore,[x,y,52],[x,y,308],36,36,16)
   for(let [z,w,c] of [[98,45,m.mach],[109,46,m.anod],[157,46,m.bore],[176,45,m.mach]]){
      pin(g,c,x,y,z,z+12,w,w,14)
   }
   // Shroud the outer end of the pintle, leaving only its inner collars exposed.
   const cover=[[x-40,157],[x-41,211],[x-24,236],[x+24,241],[x+40,185],[x+40,154]]
   sheet(g,m.ash,cover,-y-13,62,3.72,[],13,'xz')
   sheet(g,m.milk,cover,-y+48,8,1.6,[],12,'xz')
   for(let a of [-1,1])bolt(g,m,[x+27*a,y-58,188],sky,3.47)
   let anchor=x<620?x-34:x+34
   sheet(g,m.anod,[[84,y-47],[143,y-47],[179,y-28],[183,y+29],[159,y+44],[106,y+41],[83,y+27]],anchor-14,28,3,[],7,'zy')
   for(let z of [102,165]){
     let axis=x<620?-1:1
     link(g,m.brass,[anchor+axis*14,y,z],[anchor+axis*18,y,z],17,16,24)
     bolt(g,m,[anchor+axis*18,y,z],[axis,0,0],9)
   }
   link(g,m.gold,[anchor+(x<620?-22:22),y,101],[anchor+(x<620?-22:22),y,166],5.51)
 }
 sheet(g,m.bore,[[367,132],[470,119],[589,151],[766,167],[817,130],[907,119],[912,216],[351,238]],-418,42,4,[],8,'xz')
 sheet(g,m.mach,[[355,149],[472,128],[601,174],[718,185],[846,147],[908,143],[898,214],[348,218]],-375,12,1.8,[],4,'xz')
 return r.pivot
}
function kiteNose(h,m){
 const root=joint(h,'机腹 · 收轮舱',474,371,0),g=root.slot
 pod(g,m.ink,[[131,265,272,1],[164,264,309,32],[206,263,345,55],[314,249,444,70],[366,284,495,68],[443,306,470,52],[522,346,409,12]],5,24,.739)
 pod(g,m.ink,[[786,262,417,54],[857,237,382,72],[981,258,363,94],[1056,284,337,64],[1111,302,322,2]],4,24,.675)
 bilateral(g,'下颚',k=>{
   const top=[[125,273,4],[162,285,47],[216,287,79],[309,261,95],[380,279,95]]
   const chin=[[143,317,6],[191,344,51],[243,369,81],[316,389,103],[356,426,80]]
   shell(k,m.seal,[top,chin],true,4,2)
   shell(k,m.ink,[
     chin,
     [[145,325,12],[199,361,62],[240,403,86],[301,481,83],[322,486,80]],
     [[152,327,8],[231,381,29],[291,447,32],[325,484,50],[350,493,50]]
   ],true,4,4)
   const lip=[[127,276,0],[151,303,50],[185,332,71],[245,339,88],[285,334,92]]
   shell(k,m.milk,[lip,[[139,304,0],[164,333,57],[193,355,75],[265,375,90],[305,383,107]]],true,5,4)
   tube(k,m.anod,lip,1.84)
   sheet(k,m.milk,[[226,285],[289,275],[328,285],[356,311],[319,359],[294,454],[242,387],[282,366],[295,330]],96,8,1.9,[],4)
   sheet(k,m.seal,[[239,297],[278,303],[288,331],[259,358],[220,337]],98,5,1.62,[],5)
   for(let j=0;j<3;j++)tube(k,m.anod,[[230+j*12,302,104],[237+j*12,316,104],[251+j*12,347,104]],1.51)
   tube(k,m.navy,[[224,358,83],[254,407,92],[293,474,90],[319,503,82]],5.6)
 })
 return root.pivot
}
export function wingKit(g,m){
 const nose=kiteNose(g,m)
 const pair=bilateral(g,'燕翼',h=>{
   const r=joint(h,'主翼 · 涵道翼盒',X,Y,Z)
   covers(module(r.slot,'环形翼面'),m)
   const fan=duct(module(r.slot,'涵道风扇'),m)
   return {case:r.pivot,fan,flap:flap(h,m),root:wingRoot(h,m)}
 })
 return {nose,pair}
}

