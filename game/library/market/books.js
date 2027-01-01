import * as T from 'three'
import {pm,pi,tau,top,X,Z,ink,deep,rubber,chrome,steel,cream,teal,orange,oak,wood,enamel,screw,stamp,seeded,wheel,casewood} from './fittings.js'
const spines=[0x28516f,0xce573e,0xdddac2,0xffd362,0x007d76,0xffe1b2,0xaf4134,0xef833a,0x6caac1]
const covers=['coversC','coversA','coversD','blue','coversB','papers','coversD','coversA']
const paper=0xe6dec4
function volume(b,x,y,z,w,h,d,shade,angle=0,cover=null){
 const p=b.at(x,y,z,angle)
 if(p.low){p.box(0,h/2,0,w,h,d,shade);return}
 p.box(0,h*.5,0,w-.002,h-.007,d-.009,paper,'canvas')
 for(const s of pm)p.box(s*(w*.5-.001),h*.5,0,.002,h,d,shade,'paint')
 p.box(0,h*.5,d*.5,w,h,.007,shade,'canvas')
 p.box(0,h*.737,d*.5+.004,w*.69,.045,.002,cream,'body')
 for(let i=0;i<3;i++)p.box(0,h*.734-.011*i,d*.5+.0055,w*.43,.003,.001,ink,'paint')
 p.box(0,.035,d*.5+.004,w*.883,.009,.002,ink,'paint')
 if(cover)p.label(cover,w*.5+.0009,h*.5,0,d*.947,h*.934,pi/2,'label')
}
function publication(b,x,y,z,w,h,id,r,angle=0){
 const xrot=-.127,rough=(r()-.5)*.043
 const p=b.at(x,y,z,angle)
 p.box(0,h*.5,0,w+.003,h,.037,cream,'canvas',0,[xrot,0,rough])
 p.label(id,0,h*.5,.02,w,h,[xrot,0,rough],'label')
 if(!b.low){
  p.box(-w*.488,h*.5,.022,.005,h,.005,ink,'canvas',0,[xrot,0,rough])
  p.box(0,.047,.03,w+.011,.008,.011,chrome,'alloy')
 }
}
function pile(b,x,y,z,r,count){
 const w=.211+r()*.048,d=.272+r()*.041
 for(let k=0;k<count;k++){
   const t=b.at(x+r()*.013,y+k*.037,z+(r()-.5)*.038,r()*.33-.172)
   const c=r.pick(spines)
   t.box(0,.017,0,w,.034,d,paper,'canvas')
   t.box(0,.017,d*.5,w,.034,.006,c,'canvas')
   if(k===count-1)t.label(r.pick(covers),0,.036,0,w,d,top,'label')
   if(!b.low){
     t.box(0,.034,0,w+.003,.002,d,c,'body')
     t.box(-w*.115,.016,d*.5+.004,w*.412,.006,.002,cream,'canvas')
   }
 }
}
function posterBoard(b,x,y,z,kind){
 const p=b.at(x,y,z,-.19)
 const rot=[-.14,0,0]
 for(const s of pm){
    p.box(.276*s,.559,-.104,.041,1.12,.047,oak,'wood',0,[.25,0,0])
    p.box(.276*s,.573,.097,.041,1.142,.042,wood,'wood',0,rot)
    p.line([.276*s,.31,-.166],[.276*s,.31,.136],.005,ink)
    p.cylinder(.3*s,1.096,.026,.019,.018,chrome,'alloy',X)
 }
 p.box(0,.648,.103,.559,.867,.024,cream,'wood',.006,rot)
 p.label(kind,0,.649,.122,.487,.759,rot,'label')
 p.box(0,.18,.171,.549,.059,.038,oak,'wood',.006,rot)
 p.box(0,1.086,.056,.591,.064,.024,wood,'wood',0,rot)
}
export function books(b){
 const r=seeded(17)
 const c=b.variant?0x207c70:0xa64041
 const p=b.at(.034,0,-.141,.043)
 p.box(0,.166,0,1.328,.048,.628,ink,'metal',.012)
 for(const s of pm)for(const v of pm){
  p.cylinder(s*.544,.121,v*.253,.034,.078,chrome,'alloy',0,.857,10)
  p.cylinder(s*.544,.062,v*.254,.06,.039,rubber,'rubber',X,1,14)
  p.cylinder(s*.544,.062,v*.254,.024,.048,chrome,'metal',X,1,12)
 }
 for(const s of pm){
   p.box(s*.613,.994,-.117,.041,1.63,.051,c,'metal',.008,[-.13,0,0])
   p.box(s*.619,.53,-.207,.042,.753,.032,c,'metal',0,[.11,0,0])
   p.line([s*.618,.197,.311],[s*.618,.976,-.097],.023,ink,'metal')
   p.cable([[s*.631,.83,-.193],[s*.664,.83,-.119],[s*.703,.82,.063],[s*.702,.787,.127]],.017,c,'paint')
 }
 p.box(0,.678,-.069,1.209,1.102,.024,oak,'wood',0,[-.106,0,0])
 p.box(0,1.422,-.142,1.177,.514,.035,c,'wood')
 for(let i=0;i<4;i++){
   const y=.206+.317*i,z=.17-.067*i
   p.box(0,y,z,1.226,.034,.377,wood,'wood',.007)
   p.box(0,y+.031,z+.182,1.232,.066,.022,c,'paint')
   if(!i){
     let cursor=-.564
     for(let j=0;j<29&&cursor<.51;j++){
       const w=.032+r()*.042
       volume(p,cursor+w*.5,y+.019,z-.013,w,.201+r()*.084,.181+.042*r(),r.pick(spines))
       cursor+=w+.003
     }
   }else{
     for(let j=0;j<6;j++)publication(p,(j-2.5)*.194,y+.017,z+.062,.174,.268+r()*.04,covers[(i*5+j)%covers.length],r)
     for(const side of pm)p.cylinder(side*.598,y+.07,z+.164,.008,.106,steel)
     p.cylinder(0,y+.114,z+.166,.006,1.201,chrome,'alloy',X)
   }
   if(!b.low){
    for(let k=0;k<6;k++)p.label('ticket'+'ABCD'[(i+3*k)%4],(k-2.5)*.19,y+.033,z+.195,.104,.028,0,'label')
    for(const s of pm)screw(p,.595*s,y+.029,z+.194,.009)
   }
 }
 p.box(0,1.643,-.132,1.299,.394,.065,c,'metal',.024)
 p.label('paper',0,1.643,-.094,1.252,.343,0,'print')
 p.box(0,1.855,-.096,1.339,.047,.238,cream,'paint',.012)
 p.box(0,1.824,-.016,1.218,.014,.042,0xffda86,'led')
 posterBoard(b,.991,0,.08,'blue')
 const side=casewood(b,-1,.007,-.198,{w:.529,d:.38,h:.316,yaw:.186})
 pile(side,-.112,.317,0,r,8);pile(side,.125,.317,.027,r,5)
 pile(b,-.991,.012,.341,r,6)
 if(!b.low){
   const t=b.at(-.991,.016,.331,.034)
   t.cable([[-.01,.012,.197],[0,.193,.183],[.005,.239,0],[.003,.216,-.172],[.004,0,-.168]],.0034,cream,'canvas',12)
   t.ring(0,.233,.012,.032,.0021,cream,'canvas',[pi/2,0,.29],9,4)
 }
 b.solid(-.027,.005,2.65,.869,1.86,0,'rack');b.ao(0,.028,3.167,1.416)
}
