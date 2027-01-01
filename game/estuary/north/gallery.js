import {roofFace} from './upper-skin.js'
// The former foundry is an open gallery, with a street entrance, a river
// entrance and two art bays. Only the upper floor is filled by a solid.
import {PI,TAU,seeded,drawOnce,decalText} from '../../library/kit.js'
import {Mill,Walk,pearl,bronze,white,navy,aqua,satin,lit,tube,stone,clearPane,membrane} from '../heart/form.js'
import {letters,cutGlass,door} from '../heart/retail.js'
import {printSill,exhibition,insideContacts} from './interior.js'
import {brick,vessel} from './fireclay.js'
import {terraceBox} from './podium.js'
import {arc,ellipse,sheet,radiusRect} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {pipe} from './loft.js'
const {sin,cos,abs,min,max,hypot}=Math
const cast=0x324765,bluestone=0x496079,cream=0xfff5d7,sand=0xe0d2ba,bronzed=0xe2a55b,
   copper=0xb86637,orange=0xe4542c,ice=0x88d5df,flame=0xffac41,oxide=0x28857a,night=0x192c43
const southDoor=231.073,northDoor=204.331
function shell(m){
 const {b,h,lod}=m,w=new Walk(h.outline)
 const wall=m.page(brick),skin=m.page(stone),frame=m.page(satin)
 const front=w.nearest(southDoor,-404),back=w.nearest(northDoor,-421)
 const closed=[[0,front-1.914],[front+1.914,back-2.045],[back+2.045,w.L]]
 for(const [start,end]of closed){
    w.panel(wall,0,-.214,6.416,white,start,end)
    w.panel(frame,-.391,6.224,-6.433,0x9b7761,start,end)
    w.profile(skin,[[.035,-.21],[.035,.238,cast],[.106,.316,cast],[.106,.589,bluestone],[.01,.672,sand]],start,end)
    w.panel(frame,-.423,.342,-.341,night,start,end)
 }
 // Doors are open on both sides of the through route.
 for(const [s,x,z,face]of [[front,southDoor,-404,0],[back,northDoor,-421,PI]]){
    const d=s===front?1.911:2.041
    w.panel(wall,0,4.43,1.711,white,s-d-.012,s+d+.012)
    const p=b.at(x,0,z,face)
    p.box(0,4.866,-.191,d*2+.04,1.278,.596,0xa06645,'ribs')
    p.box(0,4.428,-.081,2*d+.36,.362,.933,cast,'metal')
    p.box(0,.054,-.081,2*d-.039,.063,1.387,0x867461,'grate')
    p.box(0,4.259,-.085,d*1.871,.071,.332,0xffe486,'lit')
    for(const k of [-1,1]){
       p.box(k*d,2.201,-.134,.24,4.41,.727,night,'metal')
       p.box(k*(d-.109),2.134,.145,.09,4.183,.156,bronze,'metal')
       const side=p.at(d*k*.837,0,.278)
       side.box(0,2.124,.104,.416,4.163,.088,0x82bed8,clearPane)
       side.box(0,1.31,.179,.422,.081,.069,bronzed,'metal')
       p.rod(k*(d+.396),2.761,.265,.121,.644,flame,'lit')
       p.rod(k*(d+.396),3.119,.228,.201,.092,navy,'metal')
       if(!lod)for(const y of [.818,1.771,3.113])side.box(0,y,.161,.411,.054,.044,cast,'metal')
    }
 }
 w.profile(frame,[[0,5.387],[.37,5.486,cast],[.331,5.697,bronze],[.049,5.697,navy],[.019,6.199,navy]])
 const W=w.L
 const nr=28
 for(let i=0;i<nr;i++){
    const s=(i+.14)*W/nr
    if(abs(w.delta(s,front))<3.48||abs(w.delta(s,back))<2.717)continue
    const p=w.base(b,s,.104)
    p.box(0,2.982,0,.339,5.94,.226,0x904734,'tile')
    p.box(0,.382,.06,.437,.786,.345,cast,'stone')
    p.box(0,5.489,.091,.571,.318,.354,bluestone,'metal')
    if(!lod){
       p.box(0,3.274,.112,.173,4.093,.117,night,'metal')
       p.box(0,2.422,.189,.064,2.152,.063,0xffc770,'lit')
       for(const y of [1.791,3.119,4.76])p.box(0,y,.151,.294,.123,.11,bronze,'metal')
    }
 }
 return w
}
function archedWindows(m,w){
 const {b,lod}=m
 const windows=[[1.922,15.355,3],[20.88,41.341,4],[55.649,68.059,2],[73.69,93.41,4],[105.893,127.311,4]]
 const frame=m.page(satin),trim=m.page(pearl)
 for(const [from,to,num]of windows){
    const l=(to-from)/num
    for(let k=0;k<num;k++){
       const s=from+l*(k+.5),q=w.base(b,s,.093)
       const r=min(1.714,l*.367),Z=.165,Y=3.116,n=lod===2?7:13
       q.box(0,1.897,.052,r*2,2.556,.161,0x186080,'glass')
       q.rod(0,Y,.041,r,.174,0x1c617d,'glass',PI*.5,0,true)
       q.box(0,.697,.121,r*2+.477,.246,.427,sand,'stone')
       for(const side of [-1,1])q.box(r*side,1.842,Z,.176,2.621,.248,cream,'tile')
       for(let i=0;i<n;i++){
          const t=PI*(i+.5)/n
          q.box((r+.05)*cos(t),Y+(r+.05)*sin(t),Z,.183,(r+.058)*PI/n+.016,.256,i%3===2?bronzed:cream,'stone',0,t)
          if(!lod&&i%2===0)q.line([0,Y,Z],[r*cos(t),Y+r*sin(t),Z],.024,night,'metal')
       }
       q.box(0,Y,Z,r*2,.108,.191,navy,'metal')
       q.box(0,1.883,Z,.124,2.479,.198,navy,'metal')
       if(!lod){
          q.box(0,2.254,Z,r*2,.054,.117,navy,'metal')
          q.box(0,.847,Z+.097,r*1.784,.031,.049,flame,'lit')
          q.rod(0,Y,Z+.154,.168,.077,bronze,'brass',PI*.5,0,true)
       }
    }
 }
}
function glassLoft(m,w){
 const {b,lod}=m
 const stage=m.page(pearl),metal=m.page(satin)
 w.profile(stage,[[0,5.707],[.927,5.863,navy],[1.058,6.141,white],[.916,6.417,cream],[-.211,6.431,sand]])
 w.panel(m.page(lit),1.03,6.119,.068,0xffc174)
 m.cap(w.loop,6.344,0x87785e,stone)
 const glass=new Walk(w.offset(-.581))
 cutGlass(m,glass,0,6.33,12.569,2,2.146,0x2a7999,0,glass.L,823)
 glass.panel(metal,.057,9.347,.201,night)
 glass.panel(metal,.106,9.439,.085,bronze)
 glass.panel(stage,.106,12.441,.163,white)
 const cnt=64
 for(let k=0;k<cnt;k++){
    const s=k*glass.L/cnt,p=glass.base(b,s,.131)
    const old=s>16.8&&s<45.113
    const prominent=k%4===0
    p.box(0,9.36,-.013,prominent?.234:.081,6.217,prominent?.534:.193,old?bronze:night,'metal')
    if(lod<2&&prominent){
       p.line([0,6.348,.231],[1.448,12.583,.171],.079,cream,'metal',true)
       p.line([0,6.348,.231],[-1.448,12.583,.121],.079,cream,'metal',true)
    }
 }
 // Splayed battens and horizontal reveals continue through the corner.
 for(let side=0;side<2;side++){
   const start=side?88.167:2.711,end=side?116.069:22.962
   const n=lod===2?18:45
   for(let i=0;i<n;i++){
      const s=start+(end-start)*(i+.5)/n
      const q=glass.base(b,s,.489)
      const y=9.393+.211*sin(i*.288)
      q.box(0,y,0,lod===2?.238:.139,6.019-.443*cos(i*.218),.662,i%4?copper:bronze,'metal',.612*sin(s*.34))
      if(!lod&&i%6===3)q.box(-.016,y,.341,.031,4.999,.041,flame,'lit')
   }
 }
 // A gallery of rolled metal vaults. Width, thrust and the glazed vertical
 // clerestory are generated from the same floor-plan ray intersections.
 const roof=m.page(satin),glassTop=m.page(pearl),ceiling=12.693
 w.profile(stage,[[-.69,12.31],[.426,12.381,night],[.599,12.578,white],[.551,ceiling,cream],[-.721,ceiling,cream]])
 m.cap(w.loop,ceiling,0x456880,stone)
 const edgeAt=x=>{
    const cuts=[]
    for(const p of w.frames)if((p.x>x)!==(p.next.x>x))cuts.push(p.z+(x-p.x)*p.v/p.u)
    return [min(...cuts)+.272,max(...cuts)-.271]
 }
 const count=7,step=58.34/count,contact=roofFace(m.h.id,lod)
 for(let j=0;j<count;j++){
    const x0=184.302+step*j
    const pos=(t,k,e=0)=>{
      const x=x0+step*t,[a,c]=edgeAt(x)
      const y=ceiling+.1+(3.144-.168*cos(j*1.487))*sin(t*PI)**.805
      return [x,y+e,a+(c-a)*k]
    }
    const T=lod===2?7:16
    for(let k=0;k<T;k++){
       const a=k/T,c=(k+1)/T
       const top=k/T>.521&&k/T<.733
       const sheet=top?glassTop:roof
       const A=pos(a,0),B=pos(a,1),C=pos(c,1),D=pos(c,0)
       contact(A,B,C,D)
       sheet.quad(A,B,C,D,top?0x70e4f7:j%2?0x668f98:0x328a8c)
       if(top&&lod!==2)m.pipe(pos(a,0,.053),pos(a,1,.053),.046,night,satin,5)
       for(const d of [0,1]){
          const p=pos(a,d),q=pos(c,d),r=[q[0],ceiling,q[2]],u=[p[0],ceiling,p[2]]
          if(d)glassTop.quad(u,r,q,p,j%2?cream:0x9bd7e4)
          else glassTop.quad(r,u,p,q,j%2?cream:0x9bd7e4)
          m.pipe(p,q,.116,white,satin,6)
       }
       if(lod<2)for(let k=1;k<5;k++)m.pipe(pos(a,k*.2,.037),pos(c,k*.2,.037),.042,0x335d70,satin,5)
    }
 }
}
function streetFace(m){
 const {b,lod}=m
 const p=b.at(229.1,0,-404)
 p.box(0,7.314,.304,12.082,2.373,.694,night,'metal')
 p.box(0,8.498,.347,12.347,.18,.828,copper,'metal')
 p.box(0,6.146,.444,12.332,.194,1.353,bronze,'brass')
 letters(p,'炉 光 美 术 馆',0,7.596,.714,9.815,1.036,cream,.104,lod)
 letters(p,'KILN   /   MUSEUM OF ART',0,6.721,.719,7.969,.368,ice,.063,lod)
 const head=p.at(1.498,4.434,0)
 head.box(0,0,1.269,8.373,.331,2.773,night,'metal')
 head.box(0,.119,1.277,8.429,.099,2.828,0xcc693f,'metal')
 head.box(0,-.178,2.517,8.27,.07,.12,0xffde8d,'lit')
 for(const s of [-1,1]){
    head.line([s*3.543,.16,2.397],[s*3.543,1.363,0],.046,cast,'metal')
    const q=p.at(1.886+s*2.674,0,1.148)
    q.box(0,.634,0,.849,1.299,.162,night,'metal',0,0,.074)
    q.box(0,1.221,.062,.792,.095,.087,bronze,'brass')
    if(!lod){
      q.put('ring',0,.903,.099,.388,.38,.587,cream,'lit')
      for(let j=0;j<6;j++)q.box(-.077,.663-j*.066,.084,.477-j*.044,.022,.024,j%2?bronze:cream,'paint')
    }
 }
 // A copper disc suspended on the long side of the retained factory wall.
 const disc=b.at(219.23,9.311,-403.294)
 disc.rod(0,0,0,2.703,.18,cast,'metal',PI*.5,0,true)
 disc.put('ring',0,0,.137,5.544,5.544,1.761,bronze,'brass')
 for(let i=0;i<19;i++){
    const a=TAU*i/19
    disc.box(1.713*sin(a),1.713*cos(a),.186,.216,1.113,.246,i%3?bronze:gilt,'metal',0,-a-.612)
 }
 disc.put('ring',0,0,.331,2.296,2.295,1.651,0xffc476,'lit')
 disc.put('ring',0,.004,.379,1.808,1.808,1.023,0xc8692e,'metal')
 const signs=[[-12.2,'展厅','GALLERY'],[-5.16,'入口','OPEN']]
 for(const [u,title,n]of signs){
    const q=p.at(u,0,.385)
    q.box(0,4.857,.077,2.719,.634,.164,cast,'metal')
    if(lod<2)waypanel(q,title,n,2.584,.554,4.866,.171,1,'G')
 }
}
const gilt=0xefaa54
function yards(m){
 const {b,lod}=m
 const pad=sheet(b)
 pad.paint([[182,-423],[244,-423],[248,-416],[247,-401],[240,-398.6],[180,-398.6]],0xdec9aa,.016,'stone')
 // A blue inset runs through the avenue in the direction of the quay.
 pad.block(231.06,-401.774,4.374,4.619,0xe9e3cf,.035,'tile')
 pad.block(204.31,-422.614,4.165,4.453,0xc79575,.027,'stone')
 for(const x of [229.064,233.074])pad.block(x,-401.759,.093,4.377,0xe7a143,.042)
 for(const [x,z,n]of [[190.76,-402.661,4.216],[214.46,-401.767,3.78],[240.24,-402.713,3.477]]){
    const p=b.at(x,0,z)
    terraceBox(p,n,lod,Math.floor(x),.929,.492,0x956e57)
    for(const i of [-1,1])p.rod(i*n*.505,.379,0,.108,.746,cast,'metal')
 }
 for(let i=0;i<15;i++){
    const u=187+i*2.71
    pad.block(u,-399.254,2.321,.088,i%3===0?0xc8623d:0xf0e9cf,.032)
 }
 pad.flush()
}
export function gallery(b,h,lod){
 const m=new Mill(b,h,lod)
 const w=shell(m)
 archedWindows(m,w)
 glassLoft(m,w)
 streetFace(m)
 if(lod!==2)exhibition(m)
 yards(m)
 m.put()
}
export function galleryWalls(t,h,contact){
 const w=new Walk(h.outline)
 // Keep a continuous body above the gallery ceiling. At street level
 // the wall strips are genuinely open, so the entrance casts no false hit.
 contact(t,{...h,lo:6.06,y:6.06,h:6.712})
 const a=w.nearest(southDoor,-404),b=w.nearest(northDoor,-421)
 for(const [s,e]of [[0,a-1.528],[a+1.528,b-1.739],[b+1.739,w.L]]){
   w.span(s,e,(f,lo,hi)=>{
      const v=w.sample(f,(lo+hi)*.5,-.09)
      t.contacts.push({x:v[0],z:v[2],yaw:Math.atan2(-f.v,f.u),y:-.035,h:6.161,d:.811,w:hi-lo+.061,id:'foundry'})
   })
 }
 for(const [x,z,w]of [[southDoor,-404,3.229],[northDoor,-421,3.67]])
   t.contacts.push({x,z,w,d:.92,y:4.293,h:1.802,id:'foundry.lintel',yaw:0})
 for(const s of [-1,1])t.contacts.push({x:southDoor+s*2.674,z:-402.852,w:.921,d:.264,yaw:0,y:0,h:1.31,id:'board'})
 for(const [x,z,w]of [[190.76,-402.661,4.41],[214.46,-401.767,4.1],[240.24,-402.713,3.68]])t.contacts.push({x,y:0,z,w,d:.95,yaw:0,h:.96,id:'planter'})
 insideContacts(t,h)
}
