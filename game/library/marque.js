// Shared commercial art. Sign lettering is laid out in physical aspect ratios.
// Illustration, text, extruded lettering and trim can be updated independently.
import {drawSeal,words,sheet} from '../../assets/street/seal.js'
const TAU=2*Math.PI
export const identities=[
 {code:'drift',name:'澄湾咖啡',short:'手冲咖啡',en:'DRIFT',small:'BAY ROASTERS',face:'#173f3e',ink:'#f8edca',foil:'#ecac56',tone:'#c2693d',family:'Georgia',cn:'楷体',art:0,amp:.478},
 {code:'brickyard',name:'砖巷工造',short:'手作工坊',en:'BRICKYARD',small:'MADE IN BAIXI',face:'#a73921',ink:'#fff2d8',foil:'#ffbd55',tone:'#19272d',family:'Impact',cn:'黑体',art:1,amp:.347},
 {code:'morning',name:'海风里',short:'鲜果直送',en:'Marè',small:'FRESH  MARKET',face:'#255e50',ink:'#fff8dc',foil:'#ffc936',tone:'#c74023',family:'Georgia',cn:'幼圆',art:2,amp:.537},
 {code:'iris',name:'弧光影社',short:'摄影冲印',en:'IRIS',small:'PHOTO   STUDIO',face:'#1c3045',ink:'#f3ebd9',foil:'#8cd6ff',tone:'#e74c2e',family:'Arial',cn:'等线',art:3,amp:.356},
 {code:'loop',name:'回声唱片',short:'黑胶唱片',en:'LOOP',small:'VINYL & MUSIC',face:'#222334',ink:'#ffede2',foil:'#ff6851',tone:'#fccc46',family:'Arial Black',cn:'黑体',art:3,amp:.962},
 {code:'line',name:'白汐地铁',short:'地铁入口',en:'BAIXI',small:'METRO',face:'#114868',ink:'#f1fbec',foil:'#53e0c3',tone:'#eeae43',family:'Arial',cn:'黑体',art:2,amp:.52},
 {code:'harumi',name:'晴海书房',short:'晴海书房',en:'HARUMI',small:'BOOKS & GIFTS',face:'#153745',ink:'#ffeac5',foil:'#e4b873',tone:'#a5462f',family:'Georgia',cn:'方正书宋',art:1,amp:.711},
 {code:'volt',name:'闪点',short:'数码器材',en:'VOLT',small:'CAMERA  LAB',face:'#212934',ink:'#efeff3',foil:'#fb9550',tone:'#d74431',family:'Impact',cn:'黑体',art:3,amp:.817}
]
let picture
export const campaignImage=im=>{picture=im}
export function seal(g,k,x,y,size,positive=true){
 drawSeal(g,k,x,y,size,identities[k],positive)
}
function fascia(g,k,co){
 const {fill,ring,dot,text,path,line}=sheet(g),{ink,foil,face,tone,family,cn,en,name,small}=co
 const W=960,H=128
 fill(0,0,W,H,face)
 if(k===0){
  for(let j=0;j<2;j++){line(12,6+j*116,948,6+j*116,1.7,foil);line(13,12+j*104,946,12+j*104,1,foil)}
  seal(g,k,83,64,97);text(en,297,60,94,ink,309,'Georgia',800)
  text(name,743,58,61,ink,317,'楷体',900);text('S P E C I A L T Y    ·    C O F F E E',736,101,13,foil,274)
  text('19',498,47,18,foil,45);text('89',498,81,18,foil,45);line(477,64,520,64,1.5,ink)
 }else if(k===1){
  fill(0,0,960,128,'#24313b');fill(0,0,428,128,face)
  seal(g,k,72,64,108)
  text(name,267,67,62,ink,281,cn)
  text(en,649,64,78,ink,391,family)
  for(let i=0;i<4;i++)path('M'+(914+i*18)+' 20l-43 88h11l43 -88Z',foil)
 }else if(k===2){
  fill(0,0,W,128,ink)
  for(let i=0;i<3;i++)fill(0,105+i*8,W,8,[face,foil,tone][i])
  fill(0,0,165,105,face);seal(g,k,85,52,90)
  text(name,322,56,82,face,272,'幼圆',900)
  line(486,24,486,80,2,'#8fb291')
  text('F r e s h   M a r k e t',650,53,28,face,276,'Georgia',800)
  dot(864,52,46,tone);text('24',863,45,49,ink,75,'Arial Black')
  text('OPEN',864,77,13,ink,66)
 }else if(k===3){
  fill(0,0,W,H,face)
  text('I R I S',188,66,78,ink,308,'Arial',400)
  fill(381,20,1.5,89,foil)
  text(name,526,68,47,ink,238,'等线',500)
  text('STUDIO  /  04',764,69,20,foil,154,family,600)
  seal(g,k,890,64,91);dot(941,20,5,tone)
 }else if(k===4){
  fill(0,0,W,H,'#171927');fill(0,0,40,H,foil);fill(40,0,13,H,tone)
  seal(g,k,136,66,124)
  g.save();g.transform(1,0,-.16,1,17,0)
  text(en,358,66,107,ink,346,family,900)
  text(name,706,53,61,foil,294,cn)
  text('V I N Y L    +    A U D I O',709,96,21,ink,278)
  for(let i=0;i<4;i++)fill(885+i*17,20,9,H-40,i===2?tone:foil)
  g.restore()
 }else if(k===5){
  fill(0,108,W,20,foil);seal(g,k,78,54,88)
  text(name,298,57,63,ink,319,cn)
  text('BAIXI METRO',621,55,34,ink,286,family,700)
  fill(804,0,156,108,'#fac743')
  text('02',853,56,54,face,69,family)
  path('M898 54H936M919 37L936 54L919 71',face,6)
 }else if(k===6){
  fill(0,0,W,H,face)
  for(let j=0;j<2;j++){
    const y=7+j*111;line(11,y,949,y,1.8,foil);line(11,64,96,64,1.7,foil);line(865,64,949,64,1.7,foil)
  }
  seal(g,k,158,64,101)
  text('晴  海  书  房',385,63,62,ink,317,'宋体',900)
  text('H A R U M I',689,51,38,ink,270,'Georgia',500)
  text('B O O K S    &    G I F T S',689,91,15,foil,239)
  fill(832,36,26,58,tone);text('书',845,51,17,ink,24);text('店',845,77,17,ink,24)
 }else{
  fill(0,0,W,H,foil)
  text(en,262,65,113,face,461,family)
  fill(493,0,467,128,face);seal(g,k,558,65,81)
  text('数码影像',761,65,58,ink,317,cn)
 }
}
export function poster(g,k,x,y,w,h,caption=true){
 const co=identities[k]
 g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
 g.fillStyle=co.face;g.fillRect(0,0,w,h)
 if(picture){
   const art=picture[k],sx=art.width,sy=art.height
   const section=sx-6,sh=Math.min(sy,section*h/w),sw=Math.min(section,sh*w/h)
   g.drawImage(art,(sx-sw)/2,(sy-sh)*.51,sw,sh,0,0,w,h)
 }else seal(g,k,w/2,h*.376,w*.519)
 if(caption){
   const fade=g.createLinearGradient(0,.53*h,0,h)
   fade.addColorStop(0,co.face+'00');fade.addColorStop(1,co.face+'fc')
   g.fillStyle=fade;g.fillRect(0,h*.53,w,h*.47)
   const slogan=['海盐冰拿铁','创作市集','柚子汽水','夜色留影','黑胶之夜','一路向海','月下书展','人像计划'][k]
   words(g,slogan,.5*w,.812*h,h*.139,co.ink,w*.858,co.cn,900)
   words(g,co.small,.5*w,.925*h,h*.047,co.foil,w*.734,'Arial',800)
 }
 g.restore()
}
export function paintIdentity(g,id,w){
 const k=id%8,co=identities[k],{fill,text,line}=sheet(g,co)
 g.save()
 if(id<8){
  g.scale(w/960,2);fascia(g,k,co)
 }else if(id<16){
  fill(0,0,256,256,co.face);seal(g,k,128,111,197)
  text(co.en,128,226,29,co.ink,219,co.family)
 }else if(id<24){
  g.scale(1,.25);fill(0,0,256,1024,co.face);seal(g,k,128,134,206)
  const vertical=Array.from(co.short)
  vertical.forEach((a,i)=>text(a,128,311+i*170,163,co.ink,201,co.cn))
  line(24,962,232,962,6,co.foil)
 }else poster(g,k,0,0,w,256,true)
 g.restore()
}
