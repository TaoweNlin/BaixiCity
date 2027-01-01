import {finish} from '../../pipeline/finish.js'
import {navy,blue,azure,tide,frost,bright,silver,steel,coal,seal,amber,orange,ice,cream,oak,plank} from './roof.js'
import {pi,tau,pm,top,X,Z} from '../streetside/forge.js'
const chrome=0xc8d7dc
const floorSign=[-pi/2,pi,0]
// The walking surface is at zero. The alerts, granite and stone nosing
// are adjacent solids and never compete for the same depth sample.
export function pavement(b,lod){
 const slab=(z0,z1,material,tint=0xffffff)=>{
   b.box(0,-.116,(z0+z1)/2,36,.232,z1-z0,tint,finish(material))
 }
 slab(-4,3.272,'granite');slab(3.272,3.574,'alert');slab(3.574,4,'curb',0xf2f4f5)
 b.box(0,-.385,-.018,35.963,.306,7.938,0xe1ebec,finish('fairface'))
 if(lod===2)return
 b.box(0,-.012,-1.147,5.166,.027,.298,0xffffff,finish('guide'),pi/2)
 b.box(0,-.012,1.436,8.074,.027,.296,0xffffff,finish('guide'))
 for(const x of [-3.8,0,3.8])b.box(x,-.011,1.436,.301,.028,.304,0xffffff,finish('alert'))
}
export function deck(b,signs,lod){
 for(const s of pm){
  const z=s*3.912
  b.box(0,-.264,z,35.967,.192,.164,bright,'metal',.027)
  b.box(0,-.42,z,35.924,.127,.163,blue,'metal',.024)
  b.box(0,-.569,z,35.931,.208,.153,navy,'metal')
  b.box(0,-.705,z,35.883,.066,.174,silver,'metal')
  b.box(0,-.051,z,35.94,.037,.167,0xbae0db,'metal')
  if(lod===2)continue
  for(let j=0;j<15;j++){
   const x=-16.8+j*2.4
   b.box(x,-.429,z+.042*s,.127,.539,.088,steel,'metal',.012)
   if(!lod){
    b.box(x,-.621,z+s*.071,.177,.058,.027,bright,'alloy')
    for(const y of [-.175,-.297,-.59])b.cylinder(x,y,z+.082*s,.022,.011,chrome,'alloy',Z,1,6)
    if(j<14)b.box(x+1.133,-.409,z+s*.082,1.382,.021,.007,ice,'led')
    b.box(x-.918,-.407,z+s*.084,.046,.041,.005,amber,'led')
   }
  }
 }
 for(const x of [-17.918,17.918]){
  b.box(x,-.408,0,.148,.536,7.979,blue,'metal',.019)
  b.box(x,-.599,0,.161,.063,7.961,silver,'alloy')
 }
 for(let j=0;j<12;j++){
   const x=-16.5+3*j
   b.box(x,-.704,0,.329,.283,7.746,steel,'metal')
   if(lod===2)continue
   b.box(x,-.857,0,.501,.044,7.746,coal,'metal')
   for(const s of pm)b.line([x,-.78,s*3.681],[x,-.934,s*2.71],.046,coal,'metal',true)
 }
 b.box(0,.0018,3.817,35.986,.0036,.056,amber,'paint')
 b.box(0,.0017,3.953,35.986,.0034,.061,coal,'rubber')
 b.box(0,.0011,3.177,35.974,.0022,.031,blue,'paint')
 b.box(0,.0012,-3.931,35.904,.0024,.049,steel,'alloy')
 for(const s of pm){
   const x=s*3.8
   b.box(x,.003,2.877,1.822,.006,.511,navy,'paint')
   signs.add(s<0?'wait1':'wait2',x,.0065,2.877,1.772,.451,floorSign)
   b.box(x,.0024,3.661,1.884,.0048,.121,tide,'paint')
   if(lod===2)continue
   for(const q of pm){
     b.box(x+.976*q,.0022,2.334,.059,.0044,1.676,frost,'paint')
     b.box(x+q*1.038,.0021,2.121,.039,.0042,1.161,azure,'paint')
     const arrow=(x,z,sign)=>{
      b.box(x,.0028,z,.048,.0056,.384,frost,'paint')
      for(const dir of pm)b.box(x+.054*dir,.0028,z+sign*.137,.038,.0056,.164,frost,'paint',-.742*dir*sign)
     }
     arrow(x+.568*q,2.096,1)
   }
   for(const i of [-1,0,1])b.box(x+i*.231,.0037,3.893,.142,.0073,.053,ice,'led')
 }
 if(lod===2)return
 signs.add('access',-5.449,.0041,2.677,.541,.542,floorSign)
 signs.add('exitFloor',.036,.0041,2.33,1.197,.365,top)
 for(const x of [-14.481,-9.001,-.66,7.591])signs.add('edge',x,.003,3.663,1.149,.157,floorSign)
 for(const s of pm){
   b.box(s*1.635,.003,-3.814,2.911,.006,.16,steel,'metal')
   if(!lod)for(let j=0;j<21;j++)b.box(s*(.25+j*.141),.0068,-3.815,.098,.001,.128,navy,'rubber')
 }
 if(lod)return
 // Deck expansion joints, nosing fasteners, drains and stainless hatches.
 for(const x of [-15.008,-9.016,-3.009,2.997,9.017,15.009]){
   b.box(x,.0008,-.37,.031,.0016,7.101,0x71808d,'rubber')
   for(const s of pm)b.box(x+s*.019,.0011,-.37,.006,.002,7.099,0xadbdc4,'metal')
 }
 for(let j=0;j<60;j++){
  const x=-17.699+.6*j
  b.box(x,.001,3.807,.009,.002,.374,steel,'metal')
  b.cylinder(x+.083,.002,3.731,.014,.003,0x6d7b81,'metal',0,1,6)
  if(j%4===0)b.box(x+.241,.0033,3.929,.16,.005,.029,ice,'led')
 }
 for(const x of [-13.31,-8.171,-4.8,4.774,9.662]){
   b.box(x,.002,-1.714,.498,.004,.487,steel,'metal')
   b.box(x,.0045,-1.714,.43,.002,.412,coal,'rubber')
   for(let q=-5;q<=5;q++)b.box(x+.037*q,.006,-1.714,.019,.002,.417,silver,'alloy')
   b.box(x,.0065,-1.711,.415,.003,.035,silver,'metal')
 }
}
function handrail(b,x0,x1,z,count,lod){
 const width=x1-x0
 b.box((x0+x1)/2,.137,z,width,.125,.083,navy,'metal')
 b.cylinder((x0+x1)/2,1.079,z,.037,width,bright,'metal',X)
 if(lod<2)for(const y of [.47,.745])b.cylinder((x0+x1)/2,y,z,.017,width,silver,'alloy',X)
 for(let j=0;j<=count;j++){
   const x=x0+j*width/count
   b.box(x,.556,z,.074,1.096,.091,blue,'metal',.013)
   if(lod===2)continue
   b.box(x,.072,z,.131,.143,.147,navy,'metal',.013)
   b.box(x,1.067,z,.085,.098,.094,blue,'paint',.013)
   if(j===0||j===count||j%4===0){
     b.box(x,1.128,z,.079,.046,.082,ice,'neon',.009)
     b.box(x,1.159,z,.094,.018,.097,navy,'metal',.007)
   }
   if(!lod){
    for(const y of [.47,.745])b.cylinder(x,y,z,.031,.139,blue,'paint',X)
    for(const s of pm)b.cylinder(x+.049*s,.149,z+.019,.012,.012,chrome,'metal',0,1,6)
    if(j<count)b.box(x+width/count*.5,.467,z,width/count-.093,.547,.018,0xa7e5ed,'glass')
   }
 }
 b.solid((x0+x1)/2,z,width+.066,.108,1.133,0,'rail')
}
export function fence(b,lod){
 handrail(b,-17.849,-3.474,-3.826,9,lod)
 handrail(b,3.474,10.66,-3.826,5,lod)
 handrail(b.at(-17.849,0,-.087,-pi/2),-3.734,3.244,0,5,lod)
}

