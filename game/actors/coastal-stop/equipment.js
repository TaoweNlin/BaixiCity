import {pi,tau,pm,X,Z,top} from '../streetside/forge.js'
import {bench,corners,drink,vent} from '../streetside/bits.js'
import {columns,edges,navy,blue,azure,tide,frost,bright,silver,steel,coal,seal,amber,orange,ice,cream,oak,plank} from './roof.js'
const chrome=0xc1d5dd,green=0x4ef9ad,alarm=0xbd2d31
function gate(b,signs,x,n,lod){
 const z=-2.367,t=b.at(x,0,z)
 t.box(0,.051,0,.354,.102,1.219,navy,'metal',.028)
 t.box(0,.479,0,.278,.856,1.122,bright,'metal',.047)
 t.box(0,.916,0,.309,.207,1.197,blue,'paint',.046)
 t.box(0,1.01,0,.311,.072,1.147,coal,'metal',.029)
 t.solid(0,0,.345,1.218,1.104,0,'gate')
 t.ao(0,0,.871,1.826)
 for(const s of pm){
   const good=s<0?n===1||n===2:n===0||n===3
   signs.add(good?'entry':'out',x,.807,z+.604*s,.184,.168,s<0?pi:0,1.26)
   if(lod===2)continue
   t.box(0,.754,s*.564,.243,.343,.076,seal,'rubber',.036)
   t.box(0,.671,s*.606,.135,.033,.015,good?green:orange,'neon',.007)
   t.box(0,.411,s*.567,.182,.293,.013,frost,'paint',.018)
   t.box(0,1.044,s*.372,.239,.081,.294,navy,'paint',.019,[s*.109,0,0])
   signs.add('pad',x,1.088,z+s*.372,.198,.222,[-pi/2+.109*s,0,0])
   t.box(0,1.06,s*.173,.202,.021,.043,good?green:orange,'neon',.008)
   if(lod)continue
   t.box(.144*s,.609,-.142,.019,.423,.477,navy,'rubber',.008)
   t.box(.172*s,.625,-.165,.025,.402,.398,0x82bfe3,'glass')
   t.box(.171*s,.822,-.165,.022,.027,.374,tide,'paint',.006)
   t.box(.143*s,.627,.286,.017,.251,.163,steel,'alloy',.008)
   t.box(.166*s,.668,.294,.012,.08,.071,seal,'screen')
   t.cylinder(.174*s,.668,.299,.018,.016,0xa0e5f9,'led',X)
   t.box(.159*s,.267,-.143,.026,.105,.464,frost,'paint',.009)
   for(let i=0;i<7;i++)t.box(.174*s,.263,-.294+.05*i,.012,.067,.023,coal,'metal')
   t.box(0,.235,s*.568,.139,.031,.009,steel,'metal')
 }
 if(!lod){
  t.box(0,1.052,0,.18,.021,.189,deep,'screen',.007)
  t.label('code',0,1.063,0,.142,.143,top,'label')
  for(const z of [-.571,.571])for(const x of pm)t.cylinder(.139*x,.109,z,.014,.018,chrome,'metal',0,1,6)
 }
}
const deep=0x0f1a2a
function timetable(b,signs,x,z,lod){
 const t=b.at(x,0,z)
 t.box(0,1.397,0,2.215,1.779,.172,navy,'metal',.069)
 t.box(0,1.391,.087,2.106,1.691,.041,bright,'metal',.026)
 signs.add('routes',x-.516,1.39,z+.111,.971,1.564)
 signs.add('table',x+.516,1.39,z+.111,.973,1.564)
 for(const s of pm)t.box(.971*s,.317,0,.084,.617,.132,steel,'metal')
 t.solid(0,0,2.193,.246,2.29)
 if(lod===2)return
 t.box(0,2.279,.02,2.316,.087,.372,blue,'paint',.033)
 t.box(0,2.231,.156,2.157,.041,.041,ice,'neon')
 t.box(0,1.395,.132,2.029,1.602,.019,0xd0f5ff,'glass')
 for(const s of pm){
   t.box(.971*s,.056,0,.24,.103,.256,navy,'metal',.014)
   t.box(.969*s,1.39,-.107,.063,1.637,.067,silver,'alloy')
 }
 signs.add('sea',x,1.389,z-.091,.943,1.607,pi)
 if(!lod){
   corners(t,0,1.403,.115,2.054,1.624,chrome)
   t.box(0,1.39,.124,.027,1.658,.022,steel,'alloy')
   t.box(0,.513,.158,2.104,.025,.142,steel,'metal',.007)
 }
}
function fareMachine(b,signs,x,z,lod){
 const t=b.at(x,0,z)
 t.box(0,.938,0,1.036,1.876,.736,blue,'metal',.056)
 t.box(0,.098,0,1.101,.194,.786,navy,'metal',.036)
 t.box(0,1.161,.343,.921,1.266,.152,bright,'paint',.034)
 t.box(0,1.308,.435,.709,.688,.087,coal,'metal',.039)
 signs.add('fares',x,1.311,z+.483,.618,.599,0,1.094)
 t.box(0,1.911,.198,1.047,.292,.443,frost,'paint',.029)
 signs.add('ticket',x,1.907,z+.424,.969,.243)
 t.box(0,.869,.454,.881,.138,.254,navy,'rubber',.039)
 t.solid(0,.074,1.113,.936,2.07)
 t.ao(0,.065,1.618,1.152)
 if(lod===2)return
 t.box(0,.478,.389,.772,.596,.085,frost,'paint',.023)
 t.box(0,.629,.439,.693,.166,.076,seal,'rubber',.029)
 t.box(0,.656,.482,.536,.019,.031,mint,'led')
 t.box(0,.55,.479,.625,.044,.132,steel,'metal',.011)
 t.box(-.22,.917,.519,.283,.096,.165,blue,'paint',.019,[-.263,0,0])
 signs.add('pad',x-.22,.973,z+.519,.195,.122,[-1.796,0,0])
 t.box(.173,.873,.589,.296,.081,.033,steel,'alloy',.009)
 t.box(.172,.883,.609,.256,.026,.011,seal,'rubber')
 for(const s of pm)t.box(.422*s,1.323,.431,.014,.659,.011,ice,'neon')
 if(lod)return
 t.box(.249,1.709,.439,.172,.026,.044,seal,'rubber')
 t.box(.249,1.708,.463,.126,.009,.011,green,'neon')
 t.cylinder(-.263,1.698,.434,.046,.026,coal,'rubber',Z)
 t.cylinder(-.263,1.699,.453,.017,.022,0x15cbb9,'screen',Z)
 vent(t,.127,.333,.441,.401,5,.029)
 t.label('code',-.222,.324,.445,.142,.148)
 corners(t,0,1.308,.488,.663,.643,chrome)
 for(const s of pm){
  signs.add('access',x+.521*s,1.383,z,.251,.253,s*pi/2)
  t.box(s*.522,.684,.021,.024,.178,.416,coal,'metal')
  for(let i=0;i<5;i++)t.box(.534*s,.623+.031*i,.021,.014,.012,.389,steel,'alloy')
 }
}
const mint=0x67eec4
function vending(b,signs,x,z,lod){
 const t=b.at(x,0,z)
 t.box(0,.971,0,1.224,1.942,.809,azure,'paint',.062)
 t.box(0,.09,.007,1.294,.183,.834,deep,'rubber',.032)
 t.box(0,1.301,.387,1.132,1.129,.088,bright,'metal',.036)
 t.box(0,1.348,.438,1.037,.924,.04,navy,'rubber',.017)
 t.box(0,2.011,0,1.216,.272,.818,frost,'paint',.046)
 signs.add('drink',x,2.013,z+.414,1.087,.193)
 t.box(-.131,.387,.398,.683,.277,.089,seal,'rubber',.028)
 t.solid(0,.032,1.255,.872,2.144,0,'vending')
 t.ao(0,0,1.559,1.194)
 if(lod===2){
   signs.add('snack',x,1.362,z+.466,.751,.89);return
 }
 t.box(-.134,.407,.454,.572,.166,.04,coal,'metal',.012)
 t.box(-.134,.318,.473,.554,.042,.065,steel,'alloy',.009)
 t.box(.366,.611,.463,.237,.377,.083,navy,'metal',.021)
 t.label('code',.366,.637,.508,.162,.163)
 t.box(.366,.487,.511,.162,.021,.018,green,'neon')
 t.box(-.147,.661,.442,.529,.043,.029,ice,'neon')
 t.box(0,1.358,.556,1.079,.944,.014,0xb1e8ef,'glass')
 for(const s of pm){
   t.box(.536*s,1.348,.515,.041,.967,.113,frost,'alloy',.014)
   signs.add('snack',x+s*.615,1.186,z,.706,1.327,s*pi/2)
 }
 const cans=[0xf48831,0xf8eebe,0xe94b45,0x28688b,0xe1fbfe,0x49bcab,0x352c41]
 for(let row=0;row<3;row++){
   const y=.913+.291*row
   t.box(0,y,.512,1.053,.059,.164,bright,'alloy',.008)
   t.box(0,y+.249,.529,1.03,.014,.043,ice,'neon')
   for(let i=0;i<8;i++){
     const cx=(i-3.5)*.127,c=cans[(row*12+Math.floor(i*.69))%7]
     t.cylinder(cx,y+.121,.503,.046,.167,c,'paint',0,1,10)
     if(lod)continue
     t.cylinder(cx,y+.19,.504,.044,.031,c,'paint',0,.61,9)
     t.cylinder(cx,y+.214,.504,.028,.014,chrome,'metal',0,1,8)
     t.label('can',cx,y+.129,.551,.054,.08)
     t.box(cx,y,.599,.094,.031,.008,(i+3*row)%5?green:orange,'led',.004)
     signs.add('price',x+cx,y+.008,z+.604,.071,.024)
   }
 }
 if(!lod){
   t.label('id',.354,.297,.409,.213,.113,0,'label')
   t.cylinder(.266,.793,.443,.054,.034,steel,'metal',Z)
   t.box(.266,.795,.465,.008,.057,.01,deep,'rubber')
   t.box(-.393,.8,.444,.21,.063,.038,chrome,'alloy')
   t.box(-.392,.8,.468,.143,.015,.019,deep,'rubber')
 }
}
function departure(b,signs,x,z,lod){
 const t=b.at(x,0,z)
 for(const s of pm)t.box(.932*s,2.954,0,.061,.619,.074,steel,'metal',.013)
 t.box(0,2.588,0,2.836,.619,.137,coal,'metal',.063)
 t.box(0,2.59,.073,2.719,.524,.034,deep,'rubber',.019)
 signs.add('schedule',x,2.588,z+.091,2.608,.45,0,1.33)
 signs.add('bay',x,2.587,z-.071,2.61,.435,pi)
 if(lod)return
 corners(t,0,2.588,.096,2.713,.512,silver)
 t.box(0,2.879,.047,2.893,.058,.266,navy,'metal',.015)
 for(const s of pm){
   t.box(.932*s,3.128,0,.178,.131,.143,navy,'metal',.014)
   t.cylinder(.933*s,2.904,0,.06,.041,chrome)
 }
 t.cable([[-1.014,2.89,-.019],[-1.175,2.967,-.064],[-1.047,3.108,-.073],[-.97,3.159,0]],.013,deep,'rubber',9)
}
function hanging(b,signs,x,lod){
 const t=b.at(x,0,-.549,pi/2)
 t.box(0,2.593,0,2.384,.554,.154,navy,'metal',.05)
 for(const s of pm)t.box(.844*s,2.996,0,.041,.417,.056,steel,'metal')
 signs.add('schedule',x+.079,2.596,-.546,2.272,.447,pi/2,1.239)
 signs.add('east',x-.079,2.596,-.546,2.251,.444,-pi/2)
 if(lod)return
 t.box(0,2.844,0,2.341,.034,.17,tide,'metal',.015)
 for(const s of pm){
  t.box(.845*s,3.037,0,.141,.064,.132,ink,'alloy',.016)
  t.box(.845*s,2.869,0,.091,.086,.093,silver,'metal',.01)
 }
}
const ink=0x172d43
function callBox(b,signs,x,z,s,lod){
 const n=b.at(x,0,z)
 const px=s*.246
 n.box(px,1.186,0,.203,.735,.299,alarm,'paint',.032)
 n.box(px,1.537,0,.222,.084,.313,orange,'paint',.017)
 signs.add('sos',x+.351*s,1.361,z,.233,.188,s*pi/2)
 if(lod)return
 n.cylinder(.359*s,1.121,0,.062,.031,chrome,'metal',X)
 n.cylinder(.383*s,1.121,0,.041,.023,orange,'led',X)
 for(let j=0;j<4;j++)n.box(.351*s,.913+.029*j,0,.014,.01,.162,navy,'rubber')
 n.cable([[px,.872,.024],[px,.687,.024],[.193*s,.646,.029],[.137*s,.716,.019]],.017,seal,'rubber')
}
function waste(b,x,z,lod){
 const t=b.at(x,0,z)
 t.box(0,.443,0,.824,.877,.451,bright,'metal',.055)
 t.box(0,.084,0,.836,.166,.472,navy,'rubber',.024)
 t.box(0,.893,0,.856,.134,.495,steel,'alloy',.048)
 for(const s of pm){
  t.box(s*.196,.755,.233,.324,.132,.037,deep,'rubber',.036)
  t.box(s*.196,.84,.24,.327,.024,.096,s<0?azure:tide,'paint')
  if(!lod)t.label('brand',s*.196,.519,.233,.121,.106)
 }
 t.solid(0,0,.861,.517,.95,0,'bin')
}
function light(b,x,z,lod){
 const t=b.at(x,0,z)
 t.cylinder(0,1.632,0,.059,3.204,blue,'metal',0,.838)
 t.cylinder(0,.307,0,.102,.582,navy,'metal')
 t.box(0,.064,0,.311,.128,.299,bright,'metal',.02)
 t.box(0,3.255,0,.226,.123,1.348,frost,'paint',.045)
 for(const s of pm)t.box(0,3.164,.447*s,.172,.071,.389,cream,'neon',.024)
 t.solid(0,0,.264,.277,3.196,0,'lamp')
 if(lod)return
 t.cylinder(0,.587,0,.103,.054,tide,'metal')
 for(const s of pm)t.line([0,2.808,0],[0,3.17,.417*s],.023,steel)
 for(let i=0;i<4;i++)t.box(0,3.32,-.181+i*.119,.136,.012,.046,steel,'alloy')
}
export function equipment(b,signs,lod){
 for(let i=0;i<4;i++)gate(b,signs,[-1.997,-.795,.795,1.997][i],i,lod)
 fareMachine(b,signs,3.906,-3.157,lod)
 timetable(b,signs,5.829,-3.438,lod)
 vending(b,signs,-11.389,-3.116,lod)
 vending(b,signs,-10.015,-3.116,lod)
 timetable(b,signs,-8.079,-3.412,lod)
 for(const [x,z,w] of [[-15.616,-1.39,2.933],[-4.998,-2.631,3.601],[8.935,-2.662,2.876]]){
   bench(b,x,0,z,w,plank)
   b.solid(x,z,w,.57,.904,0,'bench').ao(x,z,w+.358,.963)
   if(!lod){
     drink(b,x+w*.33,.457,z,cream,true)
     b.label('coversC',x+.721,.457,z,.231,.311,[-pi/2,.32,0])
   }
 }
 waste(b,-13.16,-3.02,lod)
 light(b,-16.51,1.389,lod);light(b,-16.477,-2.928,lod)
 light(b,9.916,-1.923,lod)
 callBox(b,signs,-7.5,.932,-1,lod)
 callBox(b,signs,7.5,.932,1,lod)
 if(lod===2)return
 departure(b,signs,-5.149,-1.979,lod)
 departure(b,signs,5.028,-1.978,lod)
 hanging(b,signs,-7.5,lod)
 hanging(b,signs,2.5,lod)
 b.box(0,2.731,-3.233,3.382,.573,.127,blue,'metal',.034)
 signs.add('bound',0,2.738,-3.301,3.308,.477,pi)
 signs.add('map',0,2.736,-3.163,3.308,.477)
 for(const s of pm)b.box(s*1.128,3.088,-3.225,.064,.396,.069,steel,'metal')
 b.box(0,2.641,.941,3.696,.576,.124,navy,'metal',.028)
 signs.add('exit',0,2.643,1.007,3.593,.506)
 signs.add('side',0,2.642,.873,3.595,.492,pi)
 for(const s of pm)b.box(s*1.488,3.039,.938,.065,.378,.077,steel,'metal')
 if(lod)return
 // Small fixtures are grouped by station bay: cameras, speakers, a life ring
 // and a service conduit tucked beneath a slim safety panel.
 for(const x of [-12.5,-2.5,2.5,7.5]){
  for(const z of edges){
    const s=x>0?-1:1
    b.box(x+s*.194,2.701,z,.182,.041,.101,steel,'metal')
    b.box(x+s*.29,2.679,z,.119,.166,.178,coal,'rubber',.023)
    for(let i=0;i<4;i++)b.box(x+s*.352,2.638+.026*i,z,.011,.01,.143,silver,'metal')
  }
 }
 const x=-16.628,z=-3.699
 b.box(x,.748,z,.79,.887,.102,navy,'metal',.034)
 b.ring(x,.78,z+.131,.281,.058,orange,'rubber',0,29,8)
 for(const s of pm){
   b.cylinder(x,.78+.284*s,z+.132,.059,.086,cream,'canvas',X)
   b.cylinder(x+.284*s,.78,z+.132,.059,.086,cream,'canvas')
 }
 b.cable([[x-.281,.721,z+.121],[x-.338,.286,z+.089],[x,.196,z+.127],[x+.296,.281,z+.128],[x+.285,.688,z+.111]],.011,cream,'canvas')
 b.label('cam',x,.779,z+.058,.187,.147)
}

export function marquee(b,signs,lod){
 for(const s of pm){
   const z=s>0?3.118:-3.712
   const yaw=s>0?0:pi
   b.box(0,3.279,z,5.318,.716,.118,frost,'paint',.042)
   signs.add('title',0,3.286,z+.064*s,5.196,.638,yaw)
   b.box(-9.006,3.202,z,2.124,.564,.131,navy,'metal',.021)
   signs.add('berth',-9.006,3.204,z+.069*s,2.003,.493,yaw)
   if(lod===2)continue
   b.box(0,3.632,z,.54,.031,.13,tide,'metal')
   for(const x of [-2.499,2.499]){
    b.box(x,3.424,z-s*.154,.073,.307,.242,steel,'metal',.009)
    if(!lod)for(const shift of [-.22,.22])b.cylinder(x,3.262+shift,z+s*.063,.019,.013,chrome,'alloy',Z)
   }
   for(const x of [-5.672,5.347])b.box(x,3.279,z-s*.117,2.538,.047,.079,ice,'led')
 }
}

