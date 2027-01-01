import {seed,min,max,sin,cos,PI} from './region.js'
import {profiles} from './profiles.js'
import {dye} from './mesh.js'

// Family decisions use the immutable site seed. Street, reflection, shadow
// and flight geometry all consume the same permanent structural rings.
export function chooseTower(q){
 if(q.mass)q.form=q.elevation=q.mass
 return q.mass||null
}
const tints=[0x43c4c9,0xa6fff5,0xffad72,0x92cdfa,0xff8a57,0xbca6ee,0xffcc7c,0x6a99f7]
const roofTones=[0x8a9dac,0x688384,0xa8a398,0xa1adb8,0x63788e,0x857e96,0xc0b595,0x758c96]
const slate=0x21334a,porcelain=0xe8f0ed,aluminium=0xb6cfda
const grove=[0x477555,0x42654e,0x679356,0x819150]
const umber=0xa2734b
export function articulate(b,q,type,start){
 const {h}=q
 const r=seed(q.seed^0x335d40ac)
 const [,pitch,,,steel,pearl,wall,glass]=profiles[q.skinCode]
 const wide=q.w>=q.d,W=max(q.w,q.d)*.921,D=min(q.w,q.d)*.921
 const hand=r()<.5?-1:1
 const eave=r()<.634?pearl:r.pick([aluminium,porcelain,steel])
 const trim=dye(steel,.771+r()*.338),ink=dye(steel,.437)
 const face=dye(wall,.756+r()*.298)
 const spandrel=dye(glass,.692)
 const use=q.stock,mode=use==='homes'||use==='hotel'?2:1
 const signal=dye(tints[(q.seed>>>6)&7],use==='glass'?.598:.338)
 const deck=dye(roofTones[q.pal&7],.875+r()*.171)
 const garden=r.pick(grove)
 const y=f=>min(h-2*pitch,max(start+pitch,Math.round((start+(h-start)*f)/pitch)*pitch))
 // Work along the long axis so that narrow lots still have a usable roof.
 const angle=q.yaw+(wide?0:PI*.5)
 b.frame(q.x,q.z,angle,q.y)
 q.roofTurn=wide?0:PI*.5
 q.capInset=.84
 const mass=(x,z,w,d,lo,hi,color=face,s=.104,cap=deck,kind=mode)=>
    b.solid(x,lo,z,w,hi-lo,d,color,kind,s,cap)
 const band=(x,z,w,d,at,thickness,color,s=.104,kind=-1,cap=color)=>
    b.solid(x,at-thickness,z,w,thickness,d,color,kind,s,cap,0,ink)
 const collar=(x,z,w,d,at,s=.104,lit=true)=>{
    band(x,z,w+.351,d+.351,at-.03,.917,trim,s)
    band(x,z,w+.677,d+.677,at-.823,.363,eave,s)
    if(lit&&h>107&&use!=='homes')band(x,z,w+.392,d+.392,at-1.21,.136,signal,s,-2)
 }
 const spine=(x,z,w,d,lo,hi,col=pearl)=>{
    const core=max(w,d)>4.26&&min(w,d)>1.12&&hi-lo>5.37
    mass(x,z,w,d,lo,hi,col,0,aluminium,core?-1.124:-1)
 }
 const rail=(a,c,radius,col=pearl)=>b.tube(a,c,radius,col,-1,4)
 function edge(a,c,radius,col){
   const {x,z,y,sn,cs}=b
   function local(p){return [(p[0]-x)*cs-(p[2]-z)*sn,p[1]-y,(p[0]-x)*sn+(p[2]-z)*cs]}
   rail(local(a),local(c),radius,col)
 }
 // Split tenements on long low plots. Hips, ridges and modest changes of
 // eaves follow the party walls, not the spacing of the city blocks.
 if(type==='row'){
   q.pitched=true
   const n=min(4,max(2,Math.round(W/11.8))),u=W/n
   const ridge=use==='brick'?r.pick([0x894339,0xbe6540,0x575466,0x613e36]):r.pick([0x92604a,0x536873,0x994638,0x587679])
   for(let j=0;j<n;j++){
      const center=u*(j+.5-n*.5),last=j===n-1
      const Z=D*(.083*(j%2)-.049),depth=D*(.844+.015*r())
      const height=j===0?h:h-min(pitch*1.1,h*.183)*(.21+.703*r())
      const rise=min(4.28,h*.19,u*(.247+.106*r())),Y=height-rise
      const tile=dye(ridge,.713+.546*r())
      mass(center,Z,u-.149,depth,start,Y,dye(face,.646+.476*r()),0,ink)
      const a=b.ring(center,Y-.044,Z,u+.064,depth+.719,0)
      const c=b.ring(center,height,Z,u*.064,depth*(.59+r()*.342),0)
      b.skin(a,c,tile,-1.109)
      b.polygon(c,trim,-1.109)
      for(const side of [-1,1]){
         spine(center,Z+side*(depth*.5+.101),u+.064,.436,Y-.317,Y-.027,eave)
         if(j===0||last)spine(center+(last?1:-1)*(u*.5-.362),Z+side*depth*.5,.549,.592,start,Y-.226,trim)
      }
      if(j===0||j%2===1)spine(center-u*.264,Z-depth*.236,.731,.62,Y-.038,height-.267,steel)
   }
 }else if(type==='lattice'){
   // The steel sash and exposed transfer trusses belong to the business
   // quarter. Pockets below each set-back read as dark intermediate floors.
   const crown=y(.834),a=-hand*W*.114
   const web=r.pick([0x9eb9cb,0xc1bdac,0xc68247,0x67a6a5])
   mass(0,0,W*.901,D*.821,start,crown,face,.079,trim)
   mass(a,0,W*.62,D*.68,crown,h,face,.074)
   for(const side of [-1,1]){
      const z=side*D*.442
      const n=max(2,Math.round((crown-start)/min(34,W*1.107)))
      const X=W*.372
      for(const u of [-1,1])spine(u*X,z,1.06,D*.139,start,crown,trim)
      for(let j=0;j<n;j++){
         const lo=start+(crown-start)*j/n,hi=start+(crown-start)*(j+1)/n
         const thick=min(1.11,.61+W*.007)
         rail([-X,lo+.52,z],[X,hi-.64,z],thick,web)
         rail([-X,hi-.64,z],[X,lo+.52,z],thick*.671,steel)
         if(j>0)spine(0,z,W*.894,D*.109,lo-.572,lo+.497,eave)
         spine(0,z,.967,D*.129,(lo+hi)*.5-.838,(lo+hi)*.5+.838,pearl)
      }
   }
   band(0,0,W*.989,D*.949,crown,1.337,trim,.083)
   collar(a,0,W*.621,D*.681,h,.071)
 }else if(type==='pergola'){
   const top=h-min(9.67,pitch*2.18),step=y(.704),x=hand*W*.108
   mass(0,0,W*.981,D*.934,start,step,face,.136,trim)
   mass(x,0,W*.702,D*.776,step,top,face,.088,garden)
   const wide=W*.864,depth=D*.914
   mass(x*.571,0,W*.432,D*.512,top,h,spandrel,.056,deck)
   // An open belvedere between a sheltered loggia and its projecting roof.
   for(const side of [-1,1]){
      const n=min(8,max(3,Math.ceil(W/5.41)))
      for(let j=0;j<=n;j++)spine(x*.493+wide*.913*(j/n-.5),side*depth*.467,.55,.711,top-.338,h-.412,eave)
      for(const u of [-1,1])spine(x+u*W*.3,side*D*.38,.827,.931,step-.614,top,eave)
      const offset=(q.seed%5)*.041
      for(const v of [-1,1]){
         spine(v*W*.429,side*D*.44,1.111,1.193,start,step-.321,trim)
         spine(v*W*(.31-offset),side*D*.468,W*.041,.949,start,step-.449,pearl)
      }
   }
   band(0,0,W,D*.978,step,.898,pearl,.139)
   band(x*.691,0,W*.771,D*.858,top,.918,eave,.113)
   band(x*.493,0,wide+.711,depth+.511,h-.013,.876,trim,.044)
   band(x*.493,0,wide+.471,depth+.374,h-1.034,.256,pearl,.044)
   q.capInset=.732
 }else if(type==='campanile'){
   // A masonry corner tower held by pilasters, with a copper attic.
   const color=use==='brick'?0x7d3931:steel
   const cap=r.pick([0x498582,0x6c807e,0xb2714d,0x536d7a])
   const Y=y(.764),x=hand*W*.231,z=-D*.074,lantern=h-min(h*.108,16.7)
   mass(0,0,W*.948,D*.921,start,Y,face,.033)
   mass(x,z,W*.447,D*.651,Y,h,face,.039)
   for(let k of [-1,1]){
      for(const t of [-1,1]){
         spine(x+k*W*.207,z+t*D*.319,1.042,.992,Y-.426,h-.25,eave)
         spine(k*W*.421,t*D*.458,1.14,.963,start,Y-.155,eave)
      }
      spine(x+k*W*.226,z,W*.04,D*.297,Y-.461,lantern,color)
   }
   band(0,0,W*.992,D*.971,Y-.07,.787,pearl,.032)
   band(0,0,W*.979,D*.966,Y-1.593,.627,color,.032)
   band(x,z,W*.497,D*.708,lantern,.839,color,.064)
   band(x,z,W*.498,D*.696,h-1.49,1.101,cap,.064)
   band(x,z,W*.463,D*.674,h-.02,1.642,cap,.067)
   q.capInset=.929
 }else if(type==='loggia'){
   const side=hand,W1=W*.816,Y=y(.657)
   for(const k of [-1,1]){
      spine(k*W*.411,0,W*.105,D*.711,start,Y-.031,trim)
      spine(k*W*.432,D*.016,W*.099,D*.515,start,Y-.052,eave)
   }
   mass(0,0,W1,D*.927,start,Y,face,0,garden)
   mass(-side*W*.098,D*.008,W*.647,D*.738,Y,h,face,0)
   const step=4+((q.seed>>>9)%3)
   for(let k=1;k*pitch<Y-1.1;k++)if(k%step===0&&k*pitch>start+1){
      band(0,0,W1+.48,D*.977,k*pitch,.379,eave,0)
   }
   band(0,0,W1+.88,D*.959,Y,.534,trim,0)
   band(-side*W*.098,D*.008,W*.678,D*.804,h,.418,eave,0)
   q.capInset=.937
 }else if(type==='cascade'){
   // Asymmetric steps with a planted edge and a full-height ceramic spine.
   const tiers=h>132?4:3
   for(let i=0;i<tiers;i++){
     const u=i/(tiers-1),w=W*(1.-u*.479),d=D*(.985-u*.232)
     const x=hand*(W-w)*.448,z=-u*.079*D
     const base=i?y(.35+.595*i/tiers):start
     const high=i===tiers-1?h:y(.35+.595*(i+1)/tiers)
     const t=i===tiers-1?.158:.084
     mass(x,z,w,d,base,high,i%2?spandrel:face,t,i===tiers-1?deck:garden)
     collar(x,z,w,d,high,t,i===0||i===tiers-1)
     if(i!==tiers-1)spine(x-hand*w*.395,z,w*.048,d*.748,high-.361,high+.732,trim)
   }
   spine(hand*W*.471,-D*.183,W*.069,D*.302,start,h-.062,eave)
   spine(hand*W*.509,-D*.214,.27,D*.135,start+pitch,h-.619,trim)
 }else if(type==='twinbay'){
   // Two independently roofed wings share a sloping public sky gallery.
   const shoulder=y(.684+r()*.128),a=hand*W*.237,z=-D*.061
   const main=W*.474,secondary=W*.329
   mass(a,z,main,D*.831,start,h,face,.18)
   mass(-hand*.31*W,D*.103,secondary,D*.789,start,shoulder,spandrel,.154,garden)
   for(const Y of h>143?[y(.278),shoulder-pitch*.812]:[shoulder-pitch*.812]){
      const x=-hand*W*.051
      mass(x,.042*D,.284*W,.345*D,Y-pitch*1.63,Y,spandrel,.082,trim)
      band(x,.042*D,.312*W,.403*D,Y+.211,.524,eave,.104)
      band(x,.042*D,.329*W,.432*D,Y-1.612*pitch,.519,ink,.104)
   }
   for(const side of [-1,1]){
      spine(a+hand*main*.34,z+side*D*.412,.92,.721,start,h-.157)
      spine(-hand*.382*W,D*.103+side*D*.392,.849,.881,start,shoulder,eave)
   }
   collar(a,z,main,D*.831,h,.18)
   collar(-hand*.31*W,D*.103,secondary,D*.789,shoulder,.154,false)
   q.capInset=.796
 }else if(type==='oval'){
   // Ringed curtain around a recessed mechanical throat.
   const n=h>146?16:12,step=y(.691+r()*.086),width=W*.974
   const topW=width*.893,topD=D*.928
   mass(0,0,width,D,start,step,face,n,garden)
   mass(0,0,width*.831,D*.887,step,step+pitch*1.37,ink,n,trim,-1)
   mass(0,0,topW,topD,step+pitch*1.37,h,spandrel,n)
   band(0,0,width+.378,D+.39,step,.891,eave,n)
   band(0,0,topW+.452,topD+.452,step+pitch*1.39,.763,trim,n)
   if(h>139)band(0,0,width+.39,D+.397,y(.37),.627,pearl,n)
   collar(0,0,topW,topD,h,n)
   q.capInset=.66;q.roofFit=.823
 }else if(type==='kite'){
   // Faceted crystal with offset knees and a ribbed narrow lantern.
   const knee=y(.47+r()*.171),shoulder=y(.843),slant=.118*W*hand
   const A=b.ring(0,start,0,W*.861,D*.911,.312)
   const B=b.ring(-slant*.253,knee,.018*D,W*.944,D*.95,.286)
   const C=b.ring(slant,shoulder,-D*.058,W*.673,D*.786,.346)
   const E=b.ring(slant,h,-D*.058,W*.527,D*.614,.337)
   b.skin(A,B,face,1,47);b.skin(B,C,spandrel,1,76)
   b.skin(C,E,face,1,61);b.polygon(E,deck)
   for(const i of [0,2,4,6]){
      edge(A[i],B[i],.377,steel);edge(B[i],C[i],.419,eave)
   }
   band(slant,-D*.058,W*.673+.38,D*.786+.47,shoulder,.762,eave,.346)
   collar(slant,-D*.058,W*.527,D*.614,h,.337)
   q.capInset=.724;q.roofFit=.917
 }else if(type==='prism'){
   const swing=hand*(.328+.309*r()),sides=h>154?8:5
   let prev
   for(let j=0;j<=sides;j++){
     const t=j/sides,Y=start+(h-start)*t
     const angle=swing*t
     const a=W*(.951-.343*t+.036*sin(PI*t)),d=D*(.971-.381*t)
     const current=b.ring(0,Y,0,a,d,.409,angle)
     if(prev){
        b.skin(prev,current,face,1,13)
        for(let k=0;k<8;k+=2){
          if(j!==sides)edge(prev[k],current[k],.236+.144*t,eave)
          else{
             const end=current[k].map((v,i)=>v*.944+prev[k][i]*.056)
             edge(prev[k],end,.252,eave)
          }
        }
     }
     prev=current
   }
   b.polygon(prev,deck)
   q.roofTurn+=swing;q.roofFit=.869;q.capInset=.71
 }else if(type==='windward'){
   // Offset vertical core and a folded penthouse. The sloping metal
   // shoulder ends below a separate, level, fully usable service roof.
   const low=y(.577),drop=min(31,h*.139),high=h-drop
   const x=hand*W*.264
   mass(0,0,W*.98,D*.914,start,low,face,.151)
   const A=b.ring(-hand*W*.173,low,0,W*.605,D*.894,.19)
   const B=b.ring(-hand*W*.156,high,0,W*.533,D*.681,.19,0,hand*drop*.711)
   b.skin(A,B,face,mode,71);b.polygon(B,trim)
   for(let j=0;j<8;j++){
      const next=(j+1)%8
      edge(B[j],B[next],.407,eave)
      if(j%2===0)edge(A[j],B[j],.327,eave)
   }
   mass(x,0,W*.411,D*.752,low,h,face,.131)
   spine(x+hand*W*.164,0,W*.099,D*.822,low,h-.388,trim)
   band(0,0,W*.997,D*.933,low,1.52,pearl,.151)
   collar(x,0,W*.411,D*.752,h,.131)
 }else if(type==='courtwing'){
   // Two flats per landing flank a set-back lift/stair core. Leave real
   // side returns for the rooms, balcony slabs and shaded service shafts.
   const lower=y(.757+.132*r()),u=W*.546,v=W*.374
   const a=-hand*W*.217,c=hand*W*.304
   mass(a,D*.057,u,D*.851,start,h,face,0)
   mass(c,-D*.081,v,D*.762,start,lower,dye(face,.83),0,garden)
   const core=hand*W*.074
   spine(core,-D*.198,W*.178,D*.588,start,h-.277,pearl)
   spine(core,-D*.491,W*.089,.467,start,h-.327,trim)
   for(const side of [-1,1])spine(a+u*.492*side,D*.143,.557,D*.736,start,h-.204,eave)
   band(a,D*.057,u+.591,D*.847,h,.526,eave,0)
   band(c,-D*.081,v+.564,D*.814,lower,.49,trim,0)
   for(let Y=start+3*pitch;Y<lower-.65;Y+=pitch*5)band(core,-D*.489,W*.087,.538,Y,.449,pearl,0)
   q.capInset=.901
 }else if(type==='garden'||type==='terraced'){
   // Setbacks face the water. Deep garden recesses separate wings rather
   // than changing the material at every floor.
   const gardenTower=type==='garden',runs=1+(gardenTower?2:h>93?2:1)
   const side=q.z>0?1:hand
   let base=start
   for(let j=0;j<runs;j++){
      const k=j/(runs-1),last=j===runs-1
      const top=last?h:y((j+1)/runs+.117)
      const width=W*(.957-k*.162),depth=D*(.944-k*(gardenTower?.324:.459))
      const z=-side*(D-depth)*.442,x=hand*W*.053*k
      const notch=base+(j&&gardenTower?min(pitch*1.243,(top-base)*.21):0)
      if(notch!==base){
         mass(x,z,width*.713,depth*.773,base,notch,ink,.112,trim,-1)
         for(const v of [-1,1])for(const l of [-1,1])spine(x+v*width*.41,z+l*depth*.417,.529,.637,base,notch,steel)
         band(x,z,width+.922,depth+.817,notch+.192,.663,pearl,.095)
      }
      mass(x,z,width,depth,notch,top,face,0,last?deck:garden)
      band(x,z,width+.601,depth+.359,top-.018,.49,pearl,0)
      if(!last){
         const d=depth*.5-.711
         spine(x,z+side*d,width*.661,.64,top-.047,top+.43,garden)
         spine(x-hand*width*.331,z+side*d,width*.109,.757,top-.027,top+.832,umber)
      }
      base=top
   }
   q.capInset=.886
 }else if(type==='clasp'){
   // A solid street wall, recessed window bays and a smaller copper cap.
   const q1=y(.759),q2=y(.934),ribs=min(9,max(3,Math.floor(W/6.11)))
   mass(0,0,W,D*.884,start,q1,face,.036,trim)
   mass(0,0,W*.782,D*.762,q1,q2,face,.073,deck)
   mass(0,0,W*.561,D*.636,q2,h,dye(face,.846),.144)
   const trimHue=use==='brick'?0x824432:use==='hotel'?0xdca566:steel
   for(const side of [-1,1]){
      for(let j=0;j<=ribs;j++){
        const x=W*(.91*j/ribs-.455)
        const wide=j===0||j===ribs
        spine(x,side*D*.443,wide?1.136:.543,.816,start,q1-.177,wide?pearl:trimHue)
      }
      spine(side*W*.399,0,W*.097,D*.672,q1-1.469,q2-1.12,trimHue)
   }
   band(0,0,W+.512,D*.934,q1,.749,pearl,.04)
   band(0,0,W*.812,D*.791,q2,1.04,trimHue,.082)
   collar(0,0,W*.561,D*.636,h,.141,false)
 }else if(type==='foundry'){
   // North-light workshops: staggered opaque roof pitches with upright
   // clerestories. The raised eaves leave space for the upper floor.
   const rise=min(3.426,h*.137),low=h-rise
   mass(0,0,W,D,start,low,face,0,ink)
   const count=max(3,Math.ceil(W/7.4)),step=W/count
   for(let k=0;k<count;k++){
      const x=W*-.5+k*step
      const a=b.point(x,low,-D*.501),c=b.point(x+step,h,-D*.501)
      const d=b.point(x+step,h,D*.501),p=b.point(x,low,D*.501)
      const X=b.point(x+step,low,-D*.501),Z=b.point(x+step,low,D*.501)
      b.quad(p,d,c,a,k%3===1?0x738996:trim,-1.113)
      b.quad(Z,X,c,d,0x558baa)
      b.polygon([a,c,X],trim);b.polygon([p,Z,d],face)
   }
   q.pitched=true
 }else if(type==='loft'){
   const step=y(.767),Z=D*.062
   mass(0,Z,W,D*.862,start,step,face,0,trim)
   mass(hand*W*.146,Z,W*.597,D*.679,step,h,face,0)
   const fire=-hand*W*.376
   mass(fire,-D*.173,W*.207,D*.606,start,h-pitch,trim,.06,ink)
   const n=max(3,Math.round(W/5.667))
   for(const s of [-1,1])for(let j=0;j<=n;j++){
      spine(W*(j/n-.5)*.96,Z+s*.436*D,.541,.679,start,step-.124,steel)
   }
   band(0,Z,W+.477,D*.884,step,.534,pearl,.014)
   band(hand*W*.146,Z,W*.623,D*.693,h,.747,trim,0)
 }else{
   // White precast shoulder with an exposed opaque service core.
   const Y=y(.596+.152*r()),x=-hand*W*.171
   mass(0,0,W,D*.938,start,Y,face,.083,garden)
   mass(x,-D*.02,W*.642,D*.778,Y,h,face,.149)
   const bx=hand*W*.195
   spine(bx,-D*.076,.175*W,.569*D,Y-pitch,h-1.26,steel)
   spine(bx+hand*W*.076,-D*.066,.037*W,.372*D,Y-pitch,h-.56,eave)
   for(let i=1;i<=3;i++){
     const u=start+(Y-start)*i/4
     band(0,0,W+.541,D*.96,u,.699,trim,.087)
   }
   collar(x,-D*.02,W*.642,D*.778,h,.149,r()>.34)
   band(0,0,W+.492,D*.983,Y-.039,.84,pearl,.08)
 }
 b.frame(q.x,q.z,q.yaw,q.y)
}
