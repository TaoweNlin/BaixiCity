import * as T from 'three'
import {PI,TAU,seeded,foot,drawOnce,decalText} from '../kit.js'
import {identities,print,strip} from './printshop.js'
import {brass,bronze,teak,oak,steel,coal,cream,ivory,soft,corner,halo,wire,halves,half,
  light,plate,rev,panel,pendant,sheet} from './craft.js'
const shell=rev([[0,-.462],[.041,-.419],[.056,-.379],[.054,-.31],[.111,-.21],[.167,-.063],[.19,.132],[.178,.222],[.146,.314],[.087,.403],[.017,.459],[0,.463]],16)
const tail=panel('caudal',[[-.328,0],[-.599,.212],[-.546,0],[-.614,-.212],[-.325,-.052]],.019,.006)
const crest=panel('dorsal',[[-.27,.076],[.067,.267],[.195,.144],[-.171,.029]],.025,.006)
const fin=panel('pectoral',[[.061,0],[-.151,-.142],[-.124,-.034]],.014,.007)
const flame=0xed6138,ink=0x243948,blue=0x386a81
export function catchFish(b,{length=1,lod=0,top=blue,bottom=0xafd4d1,accent=0xf9b648}={}){
 const s=length
 b.put(shell,0,0,0,s*.656,s,s*.938,bottom,'coat',0,0,-half)
 b.put(shell,-.017*s,.049*s,0,s*.624,s*.964,s*.71,top,'coat',0,0,-half)
 b.put(tail,0,.017*s,0,s,s,s,accent,'coat')
 b.put(crest,0,.011*s,0,s,s,s,top,'coat')
 if(lod===2)return
 for(const q of halves){
  b.put('ball',.305*s,.041*s,.088*s*q,.077*s,.077*s,.033*s,ivory,'coat')
  b.put('ball',.308*s,.041*s,.104*s*q,.05*s,.05*s,.011*s,coal,'rubber')
  b.put(fin,.113*s,-.029*s,.116*s*q,s,s,s,accent,'coat',0,q*.092)
  if(!lod&&s>.93){
   b.put('ball',.319*s,.054*s,.109*s*q,.012*s,.012*s,.008*s,ivory,'lit')
   for(let i=0;i<6;i++){
    const x=(.103-.062*i)*s
    b.put('ball',x,.077*s,(.117-.004*i)*s*q,.018*s,.059*s,.014*s,ivory,'coat',0,0,-.43)
   }
   for(let i=0;i<3;i++)b.put('ball',(.204+.014*i)*s,-.044*s,.108*s*q,.009*s,.078*s,.01*s,bronze,'coat',0,0,-.128)
  }
 }
}
export function crate(b,{w=.67,d=.438,h=.237,lod=0,color=teak}={}){
 b.box(0,.037,0,w-.027,.063,d-.02,color,'wood')
 if(lod){b.box(0,h*.5,0,w,h,d,color,'wood');return}
 for(const s of halves){
   for(const j of halves)b.box((w*.5-.035)*s,h*.5,(d*.5-.034)*j,.043,h+.017,.044,oak,'wood')
   for(let k=0;k<3;k++){
    b.box(0,(k+.5)*h/3,s*d*.5,w,h*.267,.018,color,'wood')
    b.box(s*(w*.5-.009),(k+.5)*h/3,0,.017,h*.267,d,color,'wood')
   }
   b.box(w*.5*s,h*.815,0,.021,.041,d*.382,0x553228,'wood')
   for(let i=0;i<2;i++)b.rod(s*(w*.5-.036),(.152+.691*i)*h,d*.5+.011,.007,.004,0x554e4c,'metal',half)
 }
 b.plane(0,h*.525,d*.5+.012,w*.477,.077,0xffffff,strip('白 帆 渔 协',0xf2d2a0,0x793f2f))
}
const tags=[['银鲳','24'],['红蟹','39'],['青口','16'],['金鲷','32'],['海虾','28'],['香橙','8']]
function price(b,index){
 const [name,cost]=tags[index]
 const tag=drawOnce('海棠价签'+index,246,137,(g,w,h)=>{
  g.fillStyle='#fff3c6';g.fillRect(0,0,w,h)
  g.strokeStyle='#1a4754';g.lineWidth=4;g.strokeRect(7,6,w-14,h-14)
  decalText(g,name,59,44,39,'#113744',82,850)
  decalText(g,'今晨到货',64,95,19,'#21515a',94)
  decalText(g,'¥'+cost,165,72,64,'#bd3822',122,900,'KaiTi')
 },{unlit:false})
 b.box(0,.098,0,.023,.201,.021,teak,'wood')
 b.box(0,.19,.016,.241,.138,.018,0x633627,'wood')
 b.plane(0,.191,.027,.233,.131,0xffffff,tag)
}
function crab(b,c){
 b.put('ball',0,.038,0,.187,.088,.126,c,'coat')
 for(const s of halves){
  for(let j=0;j<3;j++){
   b.line([s*.061,.042,j*.029-.053],[s*.129,.017,j*.052-.069],.009,c,'coat')
  }
  b.line([s*.064,.042,.024],[s*.114,.055,.069],.013,c,'coat')
  b.put('ball',s*.101,.056,.079,.076,.041,.042,c,'coat',0,.449*s)
  b.put('ball',s*.052,.069,.044,.013,.013,.013,ink,'coat')
 }
}
export function iced(b,{lod=0,seed=3,fruit=false,scale=.886,label=false,sort=seed%5}={}){
 const r=seeded(seed+671)
 crate(b,{w:.721,d:.494,h:.224,lod,color:0xc99056})
 b.box(0,.201,0,.65,.044,.422,fruit?0x758748:0xcbe8e8,'coat')
 if(lod>0)return
 if(fruit){
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=(i-1.5)*.149+(r()-.5)*.034,z=(j-1)*.136,p=r()*.035+.13
    b.put('ball',x,.249+r()*.022,z,p,p*.88,p,r.pick([0xfca129,0xea7514,0xffae21,0xe48b2c]),'coat')
    b.put('globe',x+.009,.324,z,.057,.016,.028,0x708636,'coat',.21,i*.34,.171)
  }
 }else{
  if(sort===0||sort===3){
   const n=sort===3?3:4
   for(let i=0;i<n;i++){
    const t=b.at(((i+.5)/n-.5)*.638,.267+.014*r(),.048*(r()-.5),(i%2?1.354:-1.62)+.378*r())
    catchFish(t,{length:scale*(.34+.084*r()),lod:1,top:sort===0?0x4f7080:0xe65b40,bottom:sort===0?0xd1e4ec:0xf7bf87,accent:0xbd6142})
   }
  }else if(sort===1){
   for(let j=0;j<2;j++)for(const s of halves)crab(b.at(s*.141,.234+.01*r(),j*.18-.089,.55*(r()-.5)),r.pick([0xcb391b,0xfb6424,0xea5122]))
  }else if(sort===2){
   for(let i=0;i<27;i++){
    const p=b.at((r()-.5)*.546,.224+r()*.074,(r()-.5)*.31,r()*TAU)
    p.put('ball',0,0,0,.071,.043,.146,0x223e47,'coat',-.23)
    p.put('ball',0,.014,0,.059,.037,.124,0x719c92,'coat',-.26)
   }
  }else{
   for(let i=0;i<18;i++)b.put(wire,(r()-.5)*.489,.241+.044*r(),(r()-.5)*.308,.128,.178,.703,0xff8762,'coat',half+r()*.45,r()*TAU)
  }
  for(let j=0;j<26;j++)b.put('globe',(r()-.5)*.659,.233+.046*r(),(r()-.5)*.413,.047,.056,.067,r.pick([0xf1fbff,0xb6e2f4,0xc0d8e7]),'coat',r(),r(),r())
 }
 if(label)price(b.at(.067,.191,.203,.262*(r()-.5)),fruit?5:sort)
}
const surf=rev([[0,-.5],[.132,-.469],[.211,-.322],[.248,-.133],[.253,.083],[.229,.232],[.161,.367],[.058,.47],[0,.5]],20)
const sash=panel('board-stripe',[[-.014,-.462],[.014,-.462],[.016,.443],[-.012,.443]])
export function boardStand(b,{seed=1,lod=0,count=4}={}){
 const width=count*.502+.177,r=seeded(seed+155)
 b.solid(0,0,width,.73,2.231,0,'surf.rack')
 if(lod===2)return
 for(const s of halves){
  b.box(s*(width*.5-.047),.61,0,.087,1.22,.133,teak,'wood')
  b.box(s*(width*.5-.047),.065,0,.114,.127,.612,oak,'wood')
 }
 for(const h of [.185,1.026])b.box(0,h,-.132,width,.124,.117,teak,'wood')
 for(let j=0;j<count;j++){
  const x=(j+.5-count*.5)*.502,h=2.091+r()*.407
  const c=[0x19a59b,0xffdc72,0xa4d3d6,0xf17a4b,0xe1e9ea][(j+seed)%5],inner=j%2?blue:ivory
  const q=b.at(x,.086+h*.495,.091,.171+r()*.077)
  q.put(surf,0,0,0,.945,h,.179,c,'coat',-.094,0,.038)
  if(lod)continue
  q.put(surf,0,0,.003,.845,h*.974,.183,inner,'coat',-.094,0,.038)
  q.put(sash,0,0,.052,.94,h,.006,c,'coat',-.094,0,.038)
  for(const s of halves){
   q.box(.004,h*.178+s*.098,.019,.378,.078,.018,c,'paint',0,.241,-.094)
   q.box(s*.243,.009,0,.034,.084,.389,0x744731,'wood')
  }
  q.put(halo,-.026,.637,-.008,.117,.119,.117,brass,'metal',-.094)
 }
}
const coffeepot=rev([[.048,0],[.058,.015],[.069,.157],[.069,.17],[.062,.175],[.046,.175],[.046,.161],[0,.161]],12)
const bottle=rev([[0,0],[.044,0],[.051,.021],[.051,.157],[.04,.187],[.021,.208],[.02,.264],[.025,.269],[.025,.291],[0,.294]],10)
const jar=rev([[.047,.002],[.084,.018],[.088,.156],[.069,.19],[.071,.218],[0,.226]],16)
export function goods(b,{key='coral',n=6,w=1.44,seed=0,lod=0}={}){
 const r=seeded(seed+788)
 if(lod)return
 for(let i=0;i<n;i++){
  const h=.88+r()*.33
  const x=(i+.5-n*.5)*w/n,z=.024*r(),q=b.at(x,0,z)
  const c=[0x355e61,0xc34c29,0xd69938,0x59855f,sky,0xb0623f][(i+seed)%6]
  if(key==='bean'||key==='diner'){
   q.put(coffeepot,0,0,0,h,h,h,i%2?ivory:c,'coat')
   q.rod(0,h*.175,0,.072*h,.017,coal,'coat')
   q.box(0,h*.102,.067,.072,.062,.009,i%2?c:ivory,'paint')
  }else if(key==='citrus'){
   q.put(jar,0,0,0,h,h,h,i%2?0xe47724:0xe6a440,'coat')
   q.rod(0,h*.219,0,.076*h,.033,brass,'metal')
   q.rod(0,h*.112,0,.089*h,.071,ivory,'paint')
  }else{
   q.put(bottle,0,0,0,h,h,h,c,'coat')
   q.rod(0,h*.289,0,.028*h,.017,brass,'metal')
   q.rod(0,h*.112,0,.052*h,.071,ivory,'paint')
  }
 }
}
const sky=0x5b9bab
const awn=new T.MeshStandardMaterial({roughness:.886,metalness:.043,side:T.DoubleSide})
awn.name='coast.canvas'
const hem=sheet('cloth-hem',10,3,(u,v)=>[u-.5,-(.319+.641*Math.pow(Math.max(0,Math.sin(u*PI)),.47))*v,.036*v+.028*Math.sin(u*PI)],true)
const fabric=sheet('folded-cloth',7,6,(u,v)=>[u-.5,1-v-.114*Math.sin(v*PI)+.021*Math.sin(u*PI),v],true)
export function awning(b,w,h,depth,c,lod,count=Math.ceil(w/.409),alt=cream){
 const ww=w/count,p=b.at(0,h,0)
 for(let j=0;j<count;j++){
  const x=(j+.5-count*.5)*ww,col=j%2?alt:c
  p.put(fabric,x,0,0,ww+.001,.508,depth,col,awn)
  p.put(hem,x,.004,depth,ww,.243,.245,col,awn)
 }
 for(const s of halves){
  p.line([s*w*.49,.48,0],[s*w*.49,-.04,depth],.02,coal,'metal')
  p.line([s*w*.49,-.479,0],[s*w*.49,-.056,depth*.964],.019,steel,'metal')
 }
 p.rod(0,-.044,depth-.028,.032,w+.029,steel,'metal',0,half)
 if(!lod)p.rod(0,.486,.024,.043,w+.047,teak,'wood',0,half)
}
export function tradeBar(b,{w=3.8,key='shoal',seed=2,lod=0}={}){
 const p=identities[key],n=Math.floor((w-.233)/.757)
 b.box(0,.492,0,w,.901,.827,p.main,'wood')
 b.box(0,.961,0,w+.114,.129,.981,0xc68751,'wood')
 if(lod===2)return
 b.box(0,.116,.419,w,.093,.059,brass,'metal')
 b.box(0,.877,.446,w+.036,.036,.049,brass,'metal')
 b.box(0,.841,.446,w-.107,.018,.035,0xffe4a9,'lit')
 for(let j=0;j<Math.ceil(w*5);j++)b.box((j+.5)/Math.ceil(w*5)*w-.5*w,.49,.431,.024,.676,.02,p.tint,'wood')
 plate(b,0,.494,.469,2.174,.528,print(key,'plate'),p.acid,p.main,.023)
 if(['shoal','citrus','coral'].includes(key)){
  const r=seeded(18311+seed)
  for(let j=0;j<n;j++){
   const q=b.at((j+.5-n*.5)*.769,1.026,.216*(r()-.24),.106*(r()-.5))
   const double=seed>10&&n>5&&(j===0||j===n-1)
   if(double&&!lod)crate(q,{w:.721,d:.494,h:.196})
   iced(q.at(0,double&&!lod?.209:0,0),{seed:j+seed,lod,fruit:key==='citrus',label:Math.abs(j+.5-n*.5)>.734&&(j%2===0||double||j===n-1),sort:key==='coral'?(j%2?1:2):(j+seed)%5})
  }
 }else{
  b.put(corner,-w*.273,1.291,-.143,.823,.551,.526,p.acid,'coat')
  b.box(-w*.273,1.289,.121,.751,.361,.046,coal,'metal')
  b.box(-w*.273,1.382,.141,.541,.062,.061,steel,'metal')
  if(!lod){
   for(const s of halves){
    b.rod(-w*.27+s*.148,1.271,.217,.055,.199,steel,'metal',half)
    b.rod(-w*.27+s*.148,1.112,.211,.057,.151,cream,'coat')
   }
   goods(b.at(w*.161,1.027,.13),{key,n:5,w:.997,seed,lod})
   b.put(soft,w*.333,1.202,.119,.334,.398,.168,coal,'coat',.109)
   b.box(w*.333,1.231,.212,.284,.17,.037,0x7ac1ac,'paint',0,0,.104)
  }
 }
}
export function marketBooth(b,{key='shoal',w=3.56,seed=11,lod=0}={}){
 const p=identities[key]
 b.solid(0,-.212,w+.172,2.071,2.523,0,'quarter.booth')
 light(b,0,2.276,.644,0xffd086,9.449,2.236,4.911)
 if(lod===2){
  b.box(0,.517,0,w,1.034,1.199,p.main,'wood')
  b.box(0,2.647,0,w+.464,.332,2.263,p.tint,'canvas')
  return
 }
 tradeBar(b.at(0,0,.327),{key,w,seed,lod})
 b.box(0,.473,-1.122,w,.947,.12,p.tint,'wood')
 for(const s of halves){
  for(const j of halves)b.box(s*(w*.5-.052),1.289,j*.886-.212,.092,2.573,.091,oak,'wood')
  b.box(w*.5*s,2.416,-.212,.127,.145,1.917,p.main,'wood')
  b.box(w*.5*s,.75,-.212,.087,.767,1.739,p.tint,'wood')
  b.box(0,2.439,s*.891-.212,w+.177,.169,.087,p.main,'wood')
  awning(b.at(0,0,-.212,s<0?PI:0),w+.378,2.433,1.321,key==='pearl'?p.acid:p.tint,lod)
  pendant(b,s*w*.28,2.448,.191,.249,p.main,.59,lod)
 }
 b.box(0,2.897,-.212,w+.532,.079,.134,oak,'wood')
 b.box(0,1.808,-1.116,w-.052,.102,.324,teak,'wood')
 if(!lod){
  goods(b.at(0,1.859,-1.126),{key,n:11,seed,lod,w:w-.421})
  goods(b.at(0,1.031,-1.116),{key,n:12,seed:seed+4,lod,w:w-.412})
  b.box(0,.982,-1.117,w-.054,.097,.302,teak,'wood')
  for(const j of halves)b.line([w*.341+j*.223,2.438,.698],[w*.341+j*.223,2.131,.698],.008,brass,'metal')
  plate(b,w*.341,1.724,.714,.573,.862,print(key,'poster'),brass,oak,.016)
  for(const s of halves){
   foot(b,s*w*.443,0,.788,2.17)
   b.rod(s*w*.391,.183,.697,.164,.106,coal,'rubber',half,0,true)
   b.rod(s*w*.391,.183,.753,.091,.037,steel,'metal',half,0,true)
  }
 }
 b.box(0,.493,-1.203,w-.124,.719,.066,p.main,'wood')
 b.plane(0,.529,-1.241,1.872,.458,0xffffff,print(key,'plate'),PI)
}
