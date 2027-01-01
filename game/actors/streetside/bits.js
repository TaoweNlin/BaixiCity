import {pi,pm,top,X,Z,ink,deep,rubber,enamel,steel,chrome,wood,concrete,oak,cream,orange,yellow,teal,mint,ice,sky,rose,olive} from './forge.js'
// Countersunk fasteners and soft contact on the receiver. The insert and
// slot remain legible at pedestrian eye height.
export function screw(b,x,y,z,r=.011,dir=0,c=chrome){
 if(b.low)return
 const t=b.at(x,y,z,dir)
 t.shade(0,-r*.14,.0008,r*3.74,r*3.68,0,.61,r*.81,1)
 t.cylinder(0,0,r*.17,r*1.21,r*.33,0x45515b,'metal',Z,1,9)
 t.cylinder(0,0,r*.427,r,r*.366,c,'alloy',Z,.92,6)
 t.sheet(0,0,r*.648,r*1.19,r*.262,deep,'rubber',[0,0,.471*Math.sin(78*x+47*y)])
}
export function stamp(b,key,x,y,z,w,h,angle=0){
 if(b.low)return
 const a=[0,0,angle]
 b.shade(x-.0013,y-.002,z+.00052,w+.011,h+.012,a,.437,.009)
 b.label(key,x,y,z+.00156,w,h,a,'label')
}
export function footing(b,x,z,base=0,span=.29){
 b.box(x,base+.043,z,span,.086,span,steel,'metal',.015)
 if(b.low)return
 b.shade(x,base+.0023,z,span+.132,span+.135,top,.52,.086)
 b.shade(x,base+.0874,z,span*.981,span*.982,top,.534,.043)
 b.box(x,base+.092,z,span*.75,.026,span*.75,ink,'metal',.012)
 for(const s of pm)for(const t of pm)b.cylinder(x+s*span*.371,base+.098,z+t*span*.371,.015,.025,chrome,'metal',0,1,6)
}
export function notice(b,label,x,y,z,w=.273,h=.319,turn=0){
 b.label(label,x,y,z,w,h,[0,0,turn],'label')
 if(b.low)return
 for(const s of pm)b.box(x+s*w*.28,y+h*.47+turn*w*s*.26,z+.0017,w*.234,.016,.001,0xdad5b1,'canvas',0,[0,0,turn+.18*s])
}
export function parcel(b,x,y,z,w=.316,h=.228,d=.264,angle=0){
 const t=b.at(x,y,z,angle)
 t.box(0,h*.5,0,w,h,d,0xbf8959,'body',.007)
 if(b.low)return
 t.box(0,h*.5,0,.054,h+.004,d+.005,0xecbb77,'canvas')
 t.label('parcel',-w*.174,h*.526,d*.5+.004,w*.365,h*.61,[0,0,-.061],'label')
 t.label('parcel',w*.19,h+.005,-d*.091,w*.321,d*.391,top,'label')
 t.box(0,h+.005,0,.002,.001,d,0x84613f,'body')
 for(let i=0;i<2;i++)t.box(w*.281+i*.032,h*.219,d*.5+.002,.009,h*.206,.003,ink,'body')
}
export function drink(b,x,y,z,c=milk,cold=false){
 if(b.low)return
 b.shade(x-.008,y+.0012,z+.002,.154,.146,top,.585,.044,1)
 b.cylinder(x,y+.073,z,.041,.143,c,'canvas',0,.96)
 b.cylinder(x,y+.069,z,.042,.079,cold?orange:teal,'paint')
 b.cylinder(x,y+.152,z,.043,.014,cold?chrome:rubber,'metal',0,.96)
 b.label(cold?'can':'coffee',x,y+.069,z+.043,.04,.048,0,'label')
 b.cylinder(x,y+.163,z,.027,.005,cold?steel:deep,'rubber',0,1,10)
 if(cold)b.line([x+.007,y+.155,z],[x-.024,y+.237,z],.004,cream,'paint')
}
const milk=0xfff6df
function sprig(b,x,y,z,j){
  // Fold each pair of blades about a midrib. Their specular breaks are
  // visible at eye height along the sea wall and in the shop planters.
  for(let i=0;i<7;i++){
   const a=j*1.728+i*2.39996,s=Math.sin(a),c=Math.cos(a)
   const len=.101+.044*Math.cos(i*1.483+j)
   const h=.178+.068*Math.cos(j*5.713+i)
   const w=.025+.007*Math.sin(1.319*j+i)
   const edge=u=>[x+s*len*.48+c*w*u,y+h*.719,z+c*len*.48-s*w*u]
   const root=[x,y,z],tip=[x+s*len,y+h,z+c*len],crest=[x+s*len*.376,y+h*.798,z+c*len*.376]
   const A=i%2?0x609953:0x3a8056,B=i%2?0x95b760:0x49905d
   b.face([root,edge(-1),crest],A,'plant');b.face([crest,edge(-1),tip],B,'plant')
   b.face([root,crest,edge(1)],B,'plant');b.face([crest,tip,edge(1)],A,'plant')
  }
  if(j%3===1)return
  const x0=x+.026*Math.cos(j*1.33),y0=y+.247+.047*Math.sin(j*3.42)
  const tone=[0xff8e83,0xffe8c9,0xff6766,0xf8b7ad,0xfffbeb][j%5]
  b.line([x,y+.101,z],[x0,y0,z],.0032,0x55915b,'plant',true)
  for(let n=0;n<5;n++){
    const a=n*pi*.4+j
    b.ball(x0+.022*Math.cos(a),y0+.012*Math.sin(a),z+.019*Math.sin(a),.045,.029,.044,tone,'plant',[.24,a,.3],true)
  }
  b.ball(x0,y0+.015,z,.032,.028,.032,yellow,'paint',0,true)
}
export function bed(b,x,y,z,w,d,h,kind='stone',tone=0xddd4bd){
 const t=b.at(x,y,z)
 if(b.low){
  t.box(0,h*.5,0,w,h,d,tone,kind)
  t.box(0,h+.098,0,w*.928,.216,d*.886,olive,'plant')
  return
 }
 t.box(0,h*.44,0,w*.938,h*.88,d*.897,ink,'stone',.034)
 t.box(0,h*.563,0,w-.013,h*.748,d-.012,tone,kind,.028)
 t.box(0,h-.016,0,w,.049,d,tone,kind,.021)
 t.shade(0,h+.0097,0,w-.054,d-.061,top,.523,.05)
 t.box(0,h+.009,0,w-.107,.022,d-.095,0x543827,'stone',.016)
 for(let j=0;j<Math.max(3,Math.round(w/.175));j++){
   const px=(j/(Math.round(w/.175)-1)-.5)*(w-.228)
   const pz=Math.sin(j*2.42)*d*.179
   if(j>0&&j<Math.round(w/.175)-1){
    sprig(t,px,h+.054,pz-.041,j)
    if(j%2===0)sprig(t,px+.03,h+.091,pz+.082,j+17)
   }
   t.ball(px,h+.079,pz,.245,.214,d*.473,olive,'plant',0,true)
   for(let k=0;k<4;k++){
     const a=j*5.773+k*1.58,lean=.431+.285*Math.sin(8.84*j+k*1.83)
     const lx=px+.061*Math.sin(a),lz=pz+.062*Math.cos(a)
     const stalk=.177+.081*Math.sin(j*4.38+k*.729)
     t.ball(lx,h+.127,lz,.071,stalk,.073,k%2?0x78a463:0x518c5d,'plant',[lean,a,.612*Math.sin(a)],true)
     if((j+2*k)%7===0)t.ball(lx,h+.135+stalk*.45,lz,.048,.052,.043,k%3?yellow:0xf4727e,'paint',0,true)
   }
 }
}
export function urn(b,x,y,z,c=0xbed2c8){
 if(b.low)return
 b.cylinder(x,y+.202,z,.136,.399,c,'paint',0,1.28,10)
 b.cylinder(x,y+.403,z,.177,.036,ink,'paint')
 sprig(b,x,y+.389,z,3)
 b.cylinder(x,y+.419,z,.154,.012,0x614734,'stone')
 for(let k=0;k<13;k++){
   const a=k*2.39996,len=.276+.17*Math.sin(k*8.126)
   b.ball(x+.094*Math.sin(a),y+.502+.082*Math.cos(k*.83),z+.094*Math.cos(a),.099,len,.074,
     [olive,0x527f52,0x759e57,0x387652][k%4],'plant',[.23+Math.abs(Math.sin(k*.79)),a,.085],true)
 }
}
export function bench(b,x,y,z,w,c=wood,back=true){
 const t=b.at(x,y,z)
 if(b.low){
  t.box(0,.435,0,w,.086,.456,c,'wood')
  if(back)t.box(0,.732,-.225,w,.297,.065,c,'wood')
  for(const s of pm)t.box(s*w*.377,.206,-.019,.106,.412,.39,ink)
  return
 }
 for(const s of pm){
   const rx=s*w*.377
   t.shade(rx,.003,0,.244,.588,top,.59,.091)
   t.box(rx,.033,0,.116,.066,.472,steel,'metal',.013)
   t.line([rx,.063,-.146],[rx,.412,.141],.036,ink,'metal',true)
   t.line([rx,.069,.163],[rx,.386,-.201],.038,ink,'metal',true)
   t.box(rx,.369,0,.095,.073,.494,ink,'metal',.014)
   for(const k of pm){
     t.cylinder(rx,.069,k*.174,.023,.009,deep,'rubber',0,1,9)
     t.cylinder(rx,.081,k*.174,.016,.018,chrome,'metal',0,1,6)
   }
   t.box(rx,.401,0,.121,.013,.451,deep,'rubber')
   t.cylinder(rx,.231,-.003,.039,.089,steel,'metal',X,1,9)
   t.cylinder(rx,.23,-.003,.026,.101,chrome,'alloy',X,1,6)
   if(back){
    t.shade(rx,.4549,.171,.103,.095,top,.681,.042,1)
    t.cylinder(rx,.46,.174,.036,.012,ink,'rubber')
    t.cylinder(rx,.471,.174,.029,.019,steel,'alloy')
    t.line([rx,.386,-.222],[rx,.893,-.304],.024,ink)
    t.cable([[rx,.393,.174],[rx,.611,.163],[rx,.636,.108],[rx,.635,-.136],[rx,.548,-.213]],.019,chrome,'metal',10)
   }
 }
 for(let j=0;j<5;j++){
  const dz=(j-2)*.094
  t.box(0,.426,dz,w,.056,.0817,j%2?c:0xba7950,'wood',.012)
  for(const s of pm){
    const px=s*w*.377
    if(j===4&&back)continue
    t.shade(px,.455,dz,.041,.04,top,.73,.012,1)
    t.cylinder(px,.4565,dz,.0098,.0043,steel,'metal',0,1,7)
    t.sheet(px,.459,dz,.0112,.0027,deep,'rubber',[-pi/2,.713*j,0])
  }
 }
 if(back)for(let j=0;j<3;j++){
   const y=.602+.108*j,z=-.218-.019*j
   t.box(0,y,z,w,.094,.039,j===1?oak:c,'wood',.009,[-.19,0,0])
   for(const s of pm)screw(t,s*w*.377,y,z+.0203,.0104)
 }
 if(back&&w>1.9){
   t.box(-w*.322,.599,-.195,.108,.039,.006,steel,'metal')
   stamp(t,'serial',-w*.322,.599,-.191,.098,.036)
 }
}
export function bin(b,x,y,z,c=teal){
 const t=b.at(x,y,z)
 t.box(0,.426,0,.427,.85,.411,c,'paint',.052)
 t.box(0,.873,0,.465,.112,.445,ink,'rubber',.036)
 t.box(0,.733,.214,.287,.119,.012,deep,'rubber',.028)
 if(!t.low){
  t.box(0,.049,0,.45,.09,.432,steel,'metal',.026)
  t.box(0,.81,.224,.302,.016,.056,chrome,'metal')
  t.label('brand',0,.483,.207,.116,.123)
  for(let i=-2;i<=2;i++)t.box(i*.047,.205,.209,.013,.064,.006,ink,'rubber')
 }
}
export function litter(b,x,z,stamp='papers'){
 if(b.low)return
 b.label(stamp,x,.007,z,.134,.197,[-pi/2,.391,0],'label')
 b.label('parcel',x+.086,.006,z-.053,.113,.058,[-pi/2,-.263,0],'label')
}
export function corners(b,x,y,z,w,h,c=chrome){
 for(const j of pm)for(const k of pm)b.cylinder(x+j*w*.5,y+k*h*.5,z,.011,.007,c,'metal',Z,1,6)
}
export function vent(b,x,y,z,w,n=7,step=.035,shade=ink){
 b.shade(x,y-.007,z-.004,w+.057,n*step+.067,0,.465,.05)
 b.box(x,y,z,w,n*step,.014,shade,'rubber')
 if(!b.low)for(let j=0;j<n;j++)b.box(x,y+(j-(n-1)*.5)*step,z+.011,w-.027,step*.39,.025,steel,'metal',0,[-.27,0,0])
}

