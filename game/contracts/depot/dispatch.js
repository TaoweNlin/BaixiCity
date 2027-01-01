import {Forge,both,PI,bake,profile,bolt,slats,bevelRect,swatch,stamped,label,ink,
  graphite,iron,slate,white,orange,gold,ice,alloy,steel,Z} from '../craft/assembly.js'
import {doorZ} from './layout.js'

export function arch(b,w,h,cut,thickness,z,depth,tint,finish='paint'){
 const a=w*.5,t=thickness
 const points=[[-a,0],[-a,h-cut],[-a+cut,h],[a-cut,h],[a,h-cut],[a,0],
  [a-t,0],[a-t,h-cut-.414*t],[a-cut-.414*t,h-t],[-a+cut+.414*t,h-t],[-a+t,h-cut-.414*t],[-a+t,0]]
 profile(b,points,z,depth,Math.min(.023,t*.2),tint,finish)
}
export function header(){
 return swatch(640,336,(g,w,h)=>{
   g.fillStyle='#272933';g.fillRect(0,0,w,h)
   g.save();g.translate(w*.5,h*.5);g.transform(1,0,-.196,1,0,0)
   label(g,'04',0,-6,297,'#ffe6ad','center',980)
   g.restore()
   for(const k of [-1,1]){
     g.fillStyle='#996853'
     for(let i=0;i<5;i++)g.fillRect(k<0?18:w-37,72+i*43,19,9)
   }
 },'Dock number / 04')
}
export function dispatch(scene,b,solid,light){
 const q=b.at(0,0,doorZ,PI)
 for(const s of both){
   solid(s*7.54,doorZ,8.716,.481,12,'gateframe')
   q.box(s*7.54,5.136,-.368,8.716,10.25,.514,0x3a4856,'metal')
   for(let i=0;i<9;i++){
     const x=s*(3.48+i*.984)
     q.box(x,5.13,-.031,.967,10.25,.163,i%2?iron:0x495667,'metal')
     q.box(x-.361,5.19,.064,.074,10.17,.053,graphite,'metal')
     if(i%2===0)for(const h of [2.87,5.84,8.982])q.box(x,h,.079,.89,.069,.041,trim,'metal')
   }
   q.box(s*5.505,5.25,.172,.394,10.5,.466,ink,'metal')
   q.box(s*5.505,5.25,.422,.699,10.5,.139,iron,'metal')
   q.box(s*5.505,1,.524,.727,2,.203,orange,'paint',.067)
   for(const h of [2.16,5.322,8.782]){
     q.box(s*5.505,h,.521,.75,.553,.091,slate,'metal')
     for(const j of both)for(const k of both)bolt(q,s*5.505+.274*j,h+.188*k,.579,.042,steel,false)
   }
 }
 q.box(0,8.63,-.13,7.65,4.53,.521,iron,'metal')
 q.box(0,8.45,.172,10.5,.232,.44,ink,'metal')
 for(let k=-5;k<=5;k++)q.box(k*.94,9.573,.088,.103,2.53,.167,slate,'metal')
 arch(q,9.84,7.136,1.741,2.146,.332,.684,ink,'metal')
 arch(q,9.51,7.043,1.653,1.644,.699,.613,0xb64319)
 arch(q,9.27,6.94,1.534,1.286,.846,.452,orange)
 arch(q,9.02,6.79,1.46,.694,1.045,.133,0xf4e5c9)
 arch(q,7.63,6.1,1.102,.095,1.083,.083,0x343943,'rubber')
 arch(q,7.336,5.955,.961,.285,.936,.128,0xf5802c)
 arch(q,6.742,5.648,.87,.388,.533,.228,graphite,'metal')
 arch(q,5.931,5.24,.674,.117,.34,.145,steel,'metal')
 for(const s of both){
   // Structural seams and locks at the forward chamfer.
   for(const y of [1.48,3.76,5.067]){
     q.box(s*4.168,y,1.121,.739,.023,.028,graphite,'rubber')
     for(const n of both)bolt(q,s*4.22+n*.206,y+.107,1.137,.031,steel,false)
   }
   for(const y of [.862,3.759]){
     bevelRect(q,s*3.239,y,.902,.484,1.363,.409,.094,ink,'metal')
     q.box(s*3.239,y,1.11,.184,1.141,.091,0x184558,'paint',.037)
     q.box(s*3.239,y,1.174,.109,1.011,.062,0x75f8ff,'neon',.026)
   }
   q.box(s*4.037,.506,1.023,1.248,1.013,.636,ink,'rubber',.067)
   q.box(s*4.061,.526,1.333,1.137,.943,.146,orange,'paint',.048)
   slats(q,s*4.083,.465,1.41,.76,.359,4)
   q.box(s*4.511,2.81,1.142,.232,2.069,.135,orange,'metal',.02)
   for(let j=0;j<4;j++){
     q.box(s*4.105,2.276+j*.126,1.155,.494,.053,.012,iron,'paint',0,[0,0,-.071])
   }
   profile(q,[[s*3.306,5.542],[s*3.977,6.108],[s*3.145,6.862],[s*2.624,6.862],[s*2.246,6.566]],1.137,.087,.018,orange)
   for(const y of [5.77,6.544])bolt(q,s*(y<6?3.37:2.995),y,1.218,.045)
   q.box(s*2.185,6.819,1.145,1.31,.404,.214,ink,'paint',.043)
   q.box(s*2.185,6.798,1.27,.99,.115,.049,ice,'neon')
   // Armoured conduit risers flanking the portal.
   for(let j=0;j<3;j++){
      const x=s*(4.97+.132*j)
      q.cylinder(x,4.41,.666,.051,8.68,j===2?orange:ink,'metal')
      for(const h of [1.613,3.68,6.056,7.63])q.cylinder(x,h,.666,.075,.115,steel,'metal')
   }
   bevelRect(q,s*5.421,2.618,.66,.668,.943,.342,.073,0x9eabae)
   slats(q,s*5.43,2.465,.851,.394,.301,4)
   for(const j of both)q.box(s*5.42+.091*j,2.838,.859,.091,.062,.052,j===1?gold:ice,'neon')
   for(let i=0;i<4;i++)q.box(s*(3.274+i*.27),.156,1.783,.164,.289,.289,gold,'paint',.033)
 }
 bevelRect(q,0,6.463,1.19,3.438,2.049,.654,.474,ink,'metal',.041)
 bevelRect(q,0,6.463,1.469,3.344,1.953,.459,.458,orange,'paint',.031)
 bevelRect(q,0,6.463,1.68,3.046,1.637,.246,.403,graphite,'metal',.02)
 bevelRect(q,0,6.463,1.808,2.959,1.514,.073,.379,ink,'metal',.012)
 for(const s of both)for(const v of both)bolt(q,s*1.186,6.462+v*.653,1.732,.051,alloy)
 q.box(0,7.442,1.588,1.166,.099,.217,ice,'neon')
 q.box(0,5.377,1.394,1.18,.139,.163,ice,'neon')
 stamped(scene,header(),0,6.478,doorZ-1.854,2.219,1.173,PI,0,.47,1.191)
 const moving=new Forge(),panel=moving.at(0,0,0,PI)
 panel.box(0,2.849,-.089,5.94,5.826,.212,ink,'rubber')
 for(let i=0;i<17;i++){
   const y=.161+i*.332
   panel.box(0,y,.026,5.86,.313,.131,i%4?0x536273:0x526170,'metal',.019)
   panel.box(0,y+.136,.099,5.681,.021,.018,steel,'metal')
   for(const side of both)bolt(panel,side*2.606,y,.097,.022,iron,false)
 }
 for(const x of [-1.376,0,1.376]){
   const chevron=[[x-.781,1.699],[x-.029,2.651],[x-.781,3.603],[x+.017,3.603],[x+.776,2.651],[x+.017,1.699]]
   profile(panel,chevron,.113,.014,.002,0xd8d6ca,'paint')
 }
 for(let j=0;j<6;j++)panel.box(0,1.826+.329*j,.124,4.642,.017,.012,0x475867,'metal')
 panel.box(0,.274,.135,5.697,.481,.163,ink,'rubber')
 for(let i=-5;i<=5;i++){
   const x=.492*i
   profile(panel,[[x-.257,.073],[x-.026,.073],[x+.254,.449],[x+.015,.449]],.222,.026,.002,0xff942d)
 }
 panel.box(0,.044,.183,5.704,.083,.214,rubber,'rubber')
 const shutter=paintShutter(scene,moving)
 light(0,5.033,doorZ-1.11,0x87f3ff,14,7)
 light(0,3.604,14.23,0xffe3b1,53,8)
 // Door pocket with a recessed orange threshold and an illuminated exit.
 for(const s of both){
   b.box(3.19*s,2.91,13.703,.318,6.227,4.131,iron,'metal')
   b.box(2.939*s,2.5,14.73,.1,4.8,.148,white,'neon')
   for(let i=0;i<5;i++)b.box(1.965*s,.018,11.3+.88*i,.424,.024,.097,ice,'led')
 }
 b.box(0,5.177,13.781,6.279,.433,4.174,iron,'metal')
 for(const s of both){
   solid(2.835*s,14.189,1.037,3.27,5.721,'chute.'+s)
   b.box(2.93*s,2.383,15.319,.223,4.791,.372,orange,'paint')
   b.cylinder(2.759*s,.402,13.612,.072,3.841,gold,'paint',Z)
   for(const z of [12.419,13.943,15.329])b.cylinder(2.757*s,.268,z,.068,.527,graphite,'metal')
 }
 b.box(0,4.75,15.167,5.51,.111,.243,0xb1f4f8,'neon')
 return shutter
}
const trim=0x626d7a,rubber=0x171d27
function paintShutter(scene,b){
 const part=bake(scene,b,'04 / segmented roller shutter')
 part.position.z=doorZ
 return part
}
