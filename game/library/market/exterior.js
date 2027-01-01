import {pm,pi,tau,top,X,Z,ink,deep,rubber,chrome,steel,cream,teal,orange,oak,wood,enamel,screw,stamp,seeded} from './fittings.js'
const tin=0x7e8984,zinc=0xa5a69c,rust=0x9c4e31,slate=0x33434c
const bar=(b,a,v,r=.023,c=slate)=>b.line(a,v,r,c,'metal',true)
function ramp(b,direction,h,z,c){
 const steps=10,start=-1.224*direction
 const run=-2*start,rise=h/steps,tread=run/steps
 for(const s of pm){
  const q=z+s*.459
  for(const [dy,r] of [[-.083,.073],[.986,.034]])bar(b,[start,dy,q],[-start,dy+h,q],r,c)
  if(!b.low){
   bar(b,[start,.529,q],[-start,.529+h,q],.015,c)
   for(let i=0;i<=steps;i+=2){
    b.box(start+i*tread,i*rise+.461,q,.034,1.052,.034,c,'metal')
   }
  }
 }
 if(b.low){
   b.box(0,.5*h,z,Math.hypot(run,h),.074,.91,slate,'metal',0,[0,0,Math.atan(h/run)])
   return
 }
 for(let i=0;i<steps;i++){
   const x=start+(i+.5)*tread,y=(i+1)*rise
   b.box(x,y,z,Math.abs(tread)+.016,.034,.928,slate,'metal')
   b.box(x-.119*direction,y+.012,z,.015,.028,.887,zinc,'alloy')
   b.box(x-.119*direction,y-.039,z,.024,.059,.926,c,'metal')
   for(let j=0;j<4;j++)b.box(x-.066+.042*j,y+.019,z,.013,.008,.859,tin,'metal')
 }
}
function landing(b,side,y,c){
 const x=side*1.771
 b.box(x,y-.061,1.142,1.136,.122,2.308,c,'metal')
 if(!b.low){
   for(let i=0;i<11;i++)b.box(x+(i-5)*.095,y+.004,1.141,.024,.014,2.207,tin,'metal')
   for(const u of pm)b.box(x+.494*u,y-.119,1.136,.075,.17,2.241,slate,'metal')
   bar(b,[x,y-.119,2.161],[x,y-1.248,.042],.063,c)
   b.box(x,y-.783,.044,.211,1.386,.066,c,'metal')
 }
 for(const q of [0,1,2,3,4]){
   const z=.062+.558*q
   if(b.low&&q%2)continue
   b.box(x+side*.519,y+.528,z,.042,1.107,.042,c,'metal')
 }
 for(const h of b.low?[1.047]:[.187,.612,1.062]){
   b.box(x+side*.519,y+h,1.178,.057,.043,2.274,c,'metal')
   b.box(x,y+h,2.283,1.07,.043,.057,c,'metal')
 }
 b.box(x-side*.506,y+.538,2.289,.054,1.091,.054,c,'metal')
}
function hatch(b,x,y,c){
 b.box(x,y+1.135,.061,1.022,2.258,.124,slate,'metal')
 b.box(x,y+1.102,.142,.917,2.171,.053,c,'paint')
 b.box(x,y+1.589,.179,.602,.623,.032,deep,'alloy')
 if(!b.low){
   for(let i=0;i<3;i++)b.box(x,y+.212+.046*i,.189,.688,.026,.033,ink,'metal')
   b.label('id',x,y+1.048,.19,.38,.202,0,'label')
   b.cylinder(x-.318,y+.916,.228,.019,.196,zinc,'alloy',X)
   b.box(x,y+2.29,.172,1.117,.061,.423,c,'paint',.018)
   b.box(x,y+2.242,.218,.71,.019,.057,0xffce83,'led')
 }
}
// One complete storey of a two-flight exterior stair. Repeat at 3.24 m
// without duplicating the landing. A top cap is a separate short assembly.
export function escape(b){
 const c=b.variant?0xa34d39:0x31565c,h=3.24
 landing(b,-1,0,c)
 landing(b,1,h*.5,c)
 ramp(b,1,h*.5,.584,c)
 ramp(b.at(0,h*.5,0),-1,h*.5,1.675,c)
 hatch(b,-1.833,.02,0x4f6868)
 for(const q of pm){
   const x=2.318*q
   b.box(x,h*.5,2.264,.124,h,.136,c,'metal')
   b.box(x,h*.5,.079,.124,h,.11,c,'metal')
   if(!b.low){
     b.box(x,h-.094,2.264,.174,.121,.183,tin,'metal')
     bar(b,[x,0,2.264],[x,h,.079],.019,c)
     bar(b,[x,0,.079],[x,h,2.264],.019,c)
   }
 }
 b.cylinder(2.611,h*.5,.205,.094,h+.012,c,'metal',0,1,14)
 for(const q of [.378,h-.71]){
   b.cylinder(2.611,q,.205,.127,.072,zinc,'alloy')
   b.box(2.611,q,.125,.317,.112,.296,slate,'metal')
 }
 b.cable([[2.62,1.786,.197],[2.631,1.773,.798],[2.446,1.785,1.34],[2.342,1.779,2.29]],.038,rust,'paint')
 if(!b.low){
   for(const i of pm){
     b.box(i*2.313,.664,2.356,.117,.371,.045,0xe9c574,'paint')
     b.box(i*2.313,.669,2.383,.122,.1,.009,ink,'paint',0,[0,0,.297])
   }
 }
 b.solid(.117,1.1,5.017,2.365,h,0,'egress')
}
export function steelDeck(b){
 const c=b.variant?0xa34d39:0x31565c
 landing(b,-1,0,c)
 b.box(.541,-.084,.538,3.586,.168,1.185,c,'metal')
 b.box(.541,1.108,1.106,3.588,.066,.061,c,'metal')
 for(let k=0;k<=12;k++)b.box(-1.201+.291*k,.538,1.106,.039,1.041,.039,c,'metal')
 b.box(2.316,.539,.528,.048,1.044,1.152,c,'metal')
 hatch(b,-1.815,0,0x35575a)
 b.solid(0,.661,4.74,1.425,1.264,-.16,'egress')
}
function condenser(b,x,y){
 const p=b.at(x,y,0),c=b.variant?0xe5d6ba:0xd0d9da
 p.box(0,0,.482,1.352,.923,.661,c,'paint',.061)
 p.box(.437,.016,.829,.329,.749,.037,0xa1aca9,'metal',.016)
 p.box(.436,-.16,.846,.285,.375,.033,cream,'paint',.016)
 p.cylinder(-.161,0,.836,.399,.066,0x172632,'metal',Z,1,28)
 if(!p.low){
   for(let j=0;j<6;j++){
     const a=j*tau/6
     p.ball(-.161+.191*Math.sin(a),.191*Math.cos(a),.881,.175,.348,.039,0x47545a,'paint',[.21,.054,-a-.43])
   }
   for(let i=0;i<8;i++)p.ring(-.161,0,.932,.099+i*.042,.006,steel,'metal',0,28,4)
   for(let i=0;i<8;i++)p.line([-.16,0,.944],[-.16+.399*Math.sin(i*pi/4),.399*Math.cos(i*pi/4),.944],.0058,zinc)
   p.cylinder(-.161,0,.941,.074,.031,slate,'metal',Z)
   p.label('serial',.434,-.165,.867,.259,.161,0,'label')
   for(let i=0;i<5;i++)p.box(.44,.114+i*.038,.858,.247,.014,.025,ink,'metal')
   for(let i=0;i<12;i++)p.box(-.681,.016,.175+.051*i,.02,.706,.017,slate,'metal')
 }
}
export function rack(b){
 for(let i=0;i<2;i++)condenser(b,-.831+i*1.625,.59)
 const c=b.variant?0x6b6253:0x516576
 b.box(0,.023,.595,3.466,.104,1.26,c,'metal')
 for(const x of [-1.647,0,1.647]){
   b.box(x,.626,1.184,.068,1.249,.069,c,'metal')
   b.box(x,-.297,.046,.163,.897,.104,c,'metal')
   bar(b,[x,-.721,.048],[x,-.052,1.181],.048,c)
   b.box(x,1.242,.588,.075,.065,1.21,c,'metal')
 }
 for(const y of [.429,.884,1.242])b.box(0,y,1.184,3.41,.043,.063,slate,'metal')
 if(!b.low){
   for(let j=0;j<21;j++)b.box(.158*(j-10),.629,1.192,.02,1.201,.024,tin,'metal')
   for(const s of pm){
     for(let k=1;k<7;k++)b.box(s*1.674,.615,.16*k,.024,1.214,.02,slate,'metal')
     b.cable([[1.362*s,.161,.572],[1.718*s,.047,.679],[1.943*s,-.144,.34],[1.912*s,.328,.157],[1.868*s,.57,.02]],.038,cream,'body')
   }
   b.box(.929,.692,1.216,.299,.28,.03,cream,'paint')
   b.label('danger',.929,.692,1.237,.28,.267,0,'label')
 }
 b.solid(0,.622,3.403,1.267,1.305,0,'air-unit')
}
