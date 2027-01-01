import {PI,TAU,foot} from '../kit.js'
import {finish} from '../../pipeline/finish.js'
import {identities,print,strip} from './printshop.js'
import {awning,goods,tradeBar,boardStand,catchFish} from './tackle.js'
import {bulb,brass,warm,teak,oak,steel,coal,cream,ivory,corner,halo,halves,half,light,
  plate,panel,pendant,pane,loop,boxWindow,panelDoor,sconce,rails,balconyBox,die} from './craft.js'
const clay=0xc85637,ink=0x214252,patina=0x458884,grey=0x75848a
const salons={
 coral:{wall:0xffd2a4,color:0xa6452f,roof:0x91432a,floors:1,shape:'gable',side:-1},
 shoal:{wall:0x547c8a,color:0x163854,roof:0x427780,floors:1,shape:'twin',side:1},
 inn:{wall:0xffeac4,color:0x237c7b,roof:0xc16039,floors:2,shape:'eave',side:-1},
 surf:{wall:0x62a6c1,color:0x21467b,roof:0x1c617e,floors:1,shape:'gable',side:1},
 bean:{wall:0xe1ae84,color:0x5d4234,roof:0x508c89,floors:2,shape:'gable',side:-1},
 citrus:{wall:0xf4d08b,color:0x38624f,roof:0xb85835,floors:1,shape:'eave',side:1}
}
function finial(p,y,c,lod){
 p.rod(0,y+.613,0,.057,1.574,c,'metal')
 p.put('ball',0,y+1.464,0,.158,.158,.158,brass,'metal')
 if(!lod){
  p.box(.291,y+1.119,0,.567,.279,.021,ivory,'canvas')
  p.box(.289,y+1.071,.017,.577,.099,.019,clay,'canvas')
 }
}
function gable(b,w,d,rise,wall,color,c,lod){
 const angle=Math.atan2(rise,w*.5),run=Math.hypot(w*.5,rise)
 const gable=panel('harbor-gable',[[-.5,0],[.5,0],[0,1]])
 b.put(gable,0,-.012,-d*.5,w,rise,d,wall,'stucco')
 for(const s of halves){
   b.box(w*.25*s,rise*.5,-d*.5,run+.646,.169,d+.985,c,'ribs',0,-s*angle)
   for(const k of halves)b.box(w*.25*s,rise*.5-.012,-d*.5+k*(d*.5+.536),run+.714,.277,.127,color,'wood',0,-s*angle)
   if(lod===2)continue
   b.box(w*.25*s,rise*.5-.075,.613,run+.736,.064,.077,cream,'wood',0,-s*angle)
   b.box(.5*w*s,-.047,-d*.5,.235,.242,d+.979,c,'metal')
   b.line([.157*s,rise*.749,.099],[w*.344*s,.114,.099],.074,color,'wood',true)
   if(!lod)for(let i=0;i<Math.floor(d/.414);i++){
    b.box(w*.25*s,rise*.5+.117,i*.418-d-.176,run+.564,.058,.038,c,'coat',0,-s*angle)
   }
 }
 b.rod(0,rise+.058,-d*.5,.122,d+1.18,c,'coat',half,0,true)
 if(lod===2)return
 const y=rise*.406,R=Math.min(rise*.217,.54)
 for(const q of halves){
   const t=b.at(0,y,q>0?.061:-d-.061,q<0?PI:0)
   t.rod(0,0,.061,R,.174,ink,'glass',half,0,true)
   t.put(loop,0,0,.157,R*2.3,R*2.3,R*1.27,cream,'coat')
   t.put(halo,0,0,.229,R*1.917,R*1.917,R,brass,'metal')
   for(let k=0;k<2;k++)t.box(0,0,.183,R*1.789,.047,.054,cream,'coat',0,k*half)
 }
 if(!lod)for(const s of halves){
  b.box(s*w*.486,-.42,.117,.151,.911,.163,color,'wood')
  b.line([s*w*.471,-.699,.087],[s*w*.471,-.156,.499],.052,color,'wood',true)
 }
}
function eave(b,w,d,c,color,lod){
 const rise=2.084,a=Math.atan2(rise,d*.5),run=Math.hypot(d*.5,rise)
 b.put(panel('harbor-gable',[[-.5,0],[.5,0],[0,1]]),0,0,-d*.5,d,rise,w,color,'stucco',0,half)
 for(const s of halves){
  b.box(0,rise*.5,-d*.5+d*.25*s,w+1.127,.226,run+.837,c,'ribs',0,0,a*s)
  b.box(0,-.113,-d*.5+(d*.5+.327)*s,w+1.155,.208,.14,color,'wood')
  b.box(0,-.217,-d*.5+(d*.5+.401)*s,w+1.192,.046,.038,cream,'wood')
 }
 b.rod(0,rise+.071,-d*.5,.163,w+1.19,c,'coat',0,half,true)
 if(!lod){
  for(let k=0;k<Math.ceil(w/.377);k++){
   const x=(k+.5)*.377-w*.5
   b.rod(x,rise*.5+.107,-d*.25,.056,run+.757,c,'coat',half+a)
   b.box(x,-.187,.13,.067,.161,.522,color,'wood')
  }
 }
}
function blade(b,key,x,y,lod){
 const p=identities[key],t=b.at(x,y,.151)
 const z=1.198
 t.box(0,0,z,.194,2.819,.887,p.main,'coat')
 if(lod===2)return
 for(const s of halves){
  t.box(0,s*1.077,z*.591,.113,.079,1.344,ink,'metal')
  t.box(0,s*1.081,.063,.216,.387,.174,p.acid,'metal')
  t.box(0,s*1.399,z,.217,.07,.893,brass,'metal')
  t.plane(s*.102,0,z,.749,2.622,ivory,print(key,'flag'),s*half)
  if(!lod){
   t.box(s*.106,0,z+.407,.018,2.66,.027,p.acid,'lit')
   t.line([0,s*.678,.069],[0,s*1.043,.913],.024,brass,'brass')
   t.rod(s*.112,s*1.178,.117,.022,.034,steel,'metal',0,half)
  }
 }
}
function upper(b,{shape,color,wall,roof,floors},p,key,w,d,lod,seed){
 const span=2.98,y0=4.123,H=floors*span,h=H+y0,coast=shape==='twin'||shape==='gable'
 b.box(0,y0+.5*H,-d*.5,w,H,d,wall,'stucco')
 for(const side of halves){
  const face=side<0?b.at(0,0,-d,PI):b
  const n=shape==='twin'?4:w>10.92?4:3,gap=(w-.737)/n
  if(!lod&&coast)for(let j=0;j<Math.floor(H/.23);j++){
   face.box(0,y0+.126+j*.23,.013,w-.119,.218,.041,j%4?wall:cream,'wood',0,0,-.107)
  }
  for(const s of halves){
   face.box(s*(w*.5-.119),y0+.5*H,.042,.181,H,.128,color,'wood')
   if(!lod){
    face.box(s*(w*.5-.223),y0+.5*H,.123,.056,H,.044,cream,'wood')
    face.rod(s*(w*.5-.111),h*.5,.181,.052,h,grey,'metal')
    for(let j=0;j<h-.321;j+=1.58)face.rod(s*(w*.5-.111),.211+j,.181,.069,.071,coal,'metal')
   }
  }
  for(let j=0;j<floors;j++){
   const y=y0+span*j+1.519
   face.box(0,y+1.414,.065,w+.132,.176,.238,color,'wood')
   for(let i=0;i<n;i++){
    const x=gap*(i+.5-n*.5),c=(i+seed+j*3)%7,
      tint=c===2?0x9c7f52:c===1?0x7f9da3:0x304d61
    boxWindow(face,x,y,.054,gap*.563,1.702,lod,{frame:ivory,back:tint,blind:c>2?ink:0x926c46,trim:color})
    if(!lod){
     for(const s of halves){
      const sx=x+s*gap*.355
      face.box(sx,y,.162,gap*.127,1.753,.082,color,'wood')
      for(let k=0;k<7;k++)face.box(sx,y-.689+k*.218,.207,gap*.113,.133,.041,color,'wood',0,0,.384)
     }
     if(side>0&&j===floors-1&&c%3===1)balconyBox(face,x,y-1.057,.492,gap*.593,seed+i,lod)
     if(side<0&&c%3===0){
       face.box(x,y-.909,.363,1.024,.673,.474,0xc0c2b5,'coat')
       face.rod(x-.156,y-.902,.612,.264,.071,0x455261,'grate',half,0,true)
       face.put(halo,x-.156,y-.902,.65,.485,.485,.47,steel,'metal')
     }
    }
   }
   if(lod<2&&side>0&&(!j||shape==='eave')){
    const len=shape==='eave'?w-.927:w*.633
    const offset=shape==='eave'?0:(seed%2?.117:-.117)*w
    face.box(offset,y-1.11,.521,len,.151,1.051,teak,'wood')
    rails(face,offset,y-1.022,1.018,len,.821,ink,brass,lod)
    for(const s of halves){
     const sx=offset+s*len*.5
     face.box(sx,y-.618,.561,.061,.058,.87,ink,'metal')
     face.box(sx,y-.207,.561,.069,.071,.911,brass,'metal')
     face.line([sx,y-1.556,.113],[sx,y-1.171,.893],.057,coal,'metal',true)
    }
   }
  }
 }
 if(shape==='eave')eave(b.at(0,h),w,d,roof,color,lod)
 else if(shape==='twin')for(const s of halves)gable(b.at(s*w*.25,h),w*.487,d,2.23,wall,color,roof,lod)
 else gable(b.at(0,h),w,d,2.553+(seed%3)*.262,wall,color,roof,lod)
 if(lod===2)return
 if(key==='surf')finial(b.at(0,0,-d*.5),h+2.951,coal,lod)
 if(key==='bean'||key==='inn'||key==='coral'){
  const t=b.at(-w*.223,h,-d*.707)
  t.box(0,1.293,0,.834,2.917,.773,clay,finish('bricks'))
  t.box(0,2.718,0,.999,.131,.913,cream,'stucco')
  for(const s of halves)t.rod(.198*s,2.971,0,.144,.409,clay,'coat')
 }
 for(const side of halves){
  const end=b.at(side*w*.5,0,-d*.5,side*half)
  for(let k=0;k<3;k++)boxWindow(end,(k-1)*2.422,5.569,0,1.347,1.455,lod,{frame:cream,trim:color})
  end.box(0,3.989,.06,d,.199,.243,color,'wood')
  end.box(0,.353,.072,d,.657,.149,coal,'stone')
  if(!lod){
    for(let k=0;k<4;k++)end.box((k-1.5)*2.138,1.854,.103,.11,3.579,.171,color,'wood')
    end.plane(0,1.948,.101,1.373,1.999,0xffffff,print(key,'poster',1))
  }
 }
}
function rear(b,key,w,d,lod){
 const p=identities[key],t=b.at(0,0,-d,PI)
 t.box(0,2.087,.04,w,4.16,.13,p.tint,'stucco')
 t.box(0,.349,.103,w,.658,.154,p.main,'stone')
 t.box(0,3.78,.339,w-.22,.164,.917,p.main,'ribs')
 if(lod===2)return
 for(const s of halves){
  boxWindow(t,s*w*.288,1.904,.116,w*.254,1.899,lod,{frame:ivory,back:0x325263,trim:p.main})
  sconce(t,s*w*.187,3.417,.117,p.main,lod)
 }
 panelDoor(t,0,.03,.153,1.464,2.561,lod,p.main)
 plate(t,0,3.115,.177,2.417,.61,print(key,'plate'),brass)
 if(!lod){
  t.box(w*.45,1.144,.27,.447,.735,.318,steel,'metal')
  t.box(w*.45,1.233,.44,.256,.191,.053,ink,'glass')
  t.rod(w*.451,2.441,.302,.027,2.112,steel,'metal')
 }
}
function windowRoom(b,{key,w,seed,lod}){
 const p=identities[key],lightWall=['inn','surf','bean'].includes(key)
 const open=['coral','shoal','bean','citrus'].includes(key)
 b.box(0,1.577,-3.679,w+.028,3.161,.141,lightWall?0xdeb890:p.tint,'wood')
 b.box(0,3.068,-1.417,w,.131,4.549,0xc69e76,'wood')
 b.box(0,.088,-1.716,w,.176,3.847,0xa6744d,'wood')
 b.box(0,2.981,-.711,w-.171,.034,.096,0xffde9c,'lit')
 for(const s of halves)b.box((w*.5-.06)*s,1.563,-1.701,.126,3.113,3.969,p.main,'wood')
 if(lod===2)return
 if(key==='surf'){
  boardStand(b.at(-w*.209,.176,-1.014),{count:4,seed,lod})
  b.box(w*.251,.663,-1.018,w*.411,1.029,1.056,p.tint,'ribs')
  b.box(w*.251,1.197,-1.018,w*.428,.093,1.113,teak,'wood')
  b.put(loop,w*.256,1.782,-.89,1.109,1.109,1.066,clay,'coat')
  b.put(halo,w*.256,1.782,-.82,.944,.944,.914,ivory,'coat')
 }else if(key==='inn'){
  b.box(0,.641,-.886,w-.267,.946,.854,p.main,'wood')
  b.box(0,1.13,-.879,w-.165,.086,.931,teak,'wood')
  b.box(0,.557,-.413,w-.408,.067,.063,brass,'brass')
  b.box(0,.988,-.409,w-.407,.051,.076,brass,'brass')
  if(!lod){
   const q=b.at(0,1.859,-3.496)
   q.box(0,0,.081,2.588,1.335,.147,oak,'wood')
   for(let j=0;j<=4;j++)q.box(0,(j-2)*.329,.218,2.681,.037,.181,teak,'wood')
   for(let i=0;i<=8;i++){
    q.box((i-4)*.323,0,.217,.031,1.331,.181,teak,'wood')
    for(let j=0;j<4&&i<8;j++){
     if((i*5+j*7)%11<3)continue
     const x=(i-3.5)*.323,y=(j-1.5)*.329
     q.put(halo,x,y+.016,.214,.086,.086,.171,brass,'brass')
     q.box(x,y-.042,.223,.066,.101,.017,(i+j)%4?0xfacf8e:0xb3461f,'coat',0,.165)
    }
   }
   q.plane(0,.893,.215,2.399,.318,0xffffff,strip('RECEPTION   •   前 台',p.main,p.paper))
   const bell=b.at(w*.116,1.171,-.701)
   bell.rod(0,.028,0,.124,.056,coal,'coat',0,0,true)
   bell.put('ball',0,.054,0,.214,.187,.214,brass,'brass')
   bell.rod(0,.153,0,.016,.077,steel,'metal')
   bell.rod(0,.188,0,.044,.018,brass,'brass')
   for(const k of halves){
    for(let j=0;j<5;j++)b.box(k*(w*.31+j*.239),.749,-.404,.024,.624,.038,teak,'wood')
    b.box(k*w*.397,1.576,-.297,.046,2.808,.053,brass,'brass')
   }
  }
  for(let i=-1;i<=1;i++){
   b.put(corner,i*w*.266,1.566,-.793,.647,.73,.334,[0xb99852,0x954332,0x4b6e70][i+1],'coat')
   if(!lod){
    for(const s of halves)b.box(i*w*.266+s*.199,1.563,-.609,.046,.721,.03,0x653a2a,'wood')
    b.put(halo,i*w*.266,1.946,-.751,.226,.166,.244,brass,'metal')
    b.plane(i*w*.266,1.563,-.62,.217,.213,0xffffff,print(key,'seal'))
   }
  }
 }else{
  tradeBar(b.at(0,.176,-.213),{key,w:w-.283,seed,lod})
  b.box(0,.76,-3.079,w-.276,1.166,.771,p.main,'wood')
  b.box(0,1.362,-3.099,w-.249,.073,.922,teak,'wood')
  goods(b.at(0,1.406,-2.836),{key,n:16,w:w-.521,seed,lod})
  if(!lod){
   for(let i=0;i<3;i++){
    b.box(0,1.738+.334*i,-3.273,w*.387,.051,.438,oak,'wood')
    goods(b.at(0,1.774+i*.334,-3.271),{key,n:8,w:w*.347,seed:seed+3*i,lod})
   }
   if(key==='shoal'||key==='coral'){
    for(const s of halves){
     const t=b.at(w*.323*s,0,-.074)
     t.rod(0,2.946,0,.037,.279,brass,'metal')
     t.rod(0,2.691,0,.165,.109,teak,'wood',half,0,true)
     t.rod(0,2.691,.064,.143,.031,cream,'coat',half,0,true)
     t.box(.017,2.73,.087,.01,.111,.014,clay,'coat',0,-.389)
     for(const j of halves)t.line([0,2.511,0],[.161*j,2.128,0],.007,steel,'metal')
     t.put('ball',0,2.101,0,.394,.116,.356,steel,'metal')
    }
   }
  }
 }
 if(lod<2){
  for(const s of halves){
   pendant(b,s*w*.286,3.018,-.501,.387,p.main,.859,lod)
   plate(b,s*w*.313,2.153,-3.542,1.036,1.437,print(key,'poster',s<0?1:0),brass,coal,.028)
  }
  const n=Math.ceil(w/1.448),cw=(w-.163)/n
  for(let k=0;k<n;k++){
   const x=(k+.5-n*.5)*cw
   b.plane(x,2.759,.074,cw-.038,.408,0xaecee1,pane)
   b.box(x,2.771,.089,.029,.493,.063,brass,'metal')
   if(!open){
    b.plane(x,1.398,.072,cw-.057,2.214,0x92a998,pane)
    b.box(x,.555,.114,cw,.033,.063,brass,'brass')
    if(!lod)b.box(x,.519,.091,cw,.029,.046,p.main,'metal')
   }
  }
  for(let k=0;k<=n;k++){
   const x=(k-n*.5)*cw
   if(open&&k>0&&k<n)b.box(x,2.759,.092,.083,.469,.134,p.main,'coat')
   else{
    b.box(x,1.52,.097,.087,2.899,.131,p.main,'coat')
    b.box(x,1.519,.168,.017,2.911,.024,brass,'metal')
   }
  }
  b.box(0,2.518,.127,w,.091,.126,p.main,'coat')
  b.box(0,2.494,.207,w,.039,.046,brass,'brass')
  b.box(0,.165,.117,w,.219,.413,p.main,'coat')
 }
}
export function fisherHouse(b,{key='shoal',w=9.2,d=9.13,lod=0,seed=36}={}){
 const theme=salons[key],{wall,color,floors,side}=theme,p=identities[key]
 const door=2.331,display=w-door-.177,cx=-side*door*.5,dx=side*(w*.5-door*.5-.084)
 b.solid(0,-d*.5+.116,w,d+.261,4.11+2.98*floors,0,'quarter.house')
 b.solid(0,.829,w,1.737,.23+1.25,2.738,'quarter.eaves')
 light(b,cx,2.36,-.476,0xffd18c,9.91,display*.744,4.43,'showcase')
 light(b,cx,2.824,-2.162,0xffd9ac,12.615,display*.586,4.117)
 light(b,dx,2.691,1.231,0xffbe7f,9.71,2.73,5.561)
 light(b,cx,2.681,1.248,key==='surf'?0xb1e4fb:0xffc792,8.317,3.335,6.462)
 light(b,0,3.021,-d-.557,warm,6,1.815,4.714,'canopy',PI)
 b.box(0,2.021,-d*.5-1.864,w,4.042,d-3.728,wall,'wood')
 b.box(0,3.59,-.97,w,1.076,3.714,p.main,'wood')
 b.box(0,4.076,-d*.5+.341,w+.159,.214,d+1.142,color,'metal')
 b.box(0,3.034,.478,w+.096,.157,1.018,color,'metal')
 b.box(0,.083,-d*.5,w+.393,.165,d+.701,0xffefe1,finish('curb'))
 upper(b,theme,p,key,w,d,lod,seed)
 rear(b,key,w,d,lod)
 if(lod===2){
  b.box(0,1.521,-1.212,w,3.013,2.886,0x2e4852,'glass')
  b.box(cx,2.941,.389,display,.193,2.298,p.tint,'canvas')
  return
 }
 b.box(dx,1.523,-1.941,door,3.047,3.758,color,'wood')
 panelDoor(b,dx,.13,.047,door*.697,2.672,lod,p.tint)
 windowRoom(b.at(cx),{key,w:display,seed,lod})
 b.box(0,3.61,.897,w-.174,.847,.109,p.main,'wood')
 for(const s of halves){
  b.box(s*(w*.5-.166),1.601,.197,.237,3.112,.533,p.main,'wood')
  b.box(s*(w*.5-.166),.402,.197,.31,.799,.616,0x945b3e,'wood')
  b.box(s*(w*.5-.166),.807,.197,.362,.051,.675,brass,'brass')
  b.box(0,3.601+s*.42,.982,w+.021,.052,.068,brass,'brass')
 }
 const wordW=Math.min(display*.67,p.cn.length*.699)
 if(!lod)die(b,p.cn,cx,3.602,1.024,wordW,.596,ivory,.097,{font:key==='bean'?'SimSun':'Microsoft YaHei'})
 else b.plane(cx,3.602,.959,wordW+.82,.658,cream,strip(p.cn,p.main,p.paper))
 plate(b,dx,3.59,1.027,2.161,.588,print(key,'plate'),p.acid,coal,.018)
 blade(b,key,(w*.5-.564)*side,4.995+(seed%4)*.263,lod)
 if(key==='shoal'||key==='coral'||key==='bean'||key==='citrus'){
   awning(b.at(cx,0,.021),display-.099,2.629,1.574,p.tint,lod)
 }else{
   b.box(cx,2.906,.833,display,.121,1.869,teak,'wood')
   for(let j=0;j<12;j++)b.box(cx+display*((j+.5)/12-.5),2.818,.884,.061,.127,1.886,oak,'wood')
   for(const s of halves)b.line([cx+display*.421*s,3.091,.762],[cx+display*.411*s,2.911,1.765],.027,steel,'metal')
 }
 b.box(dx,2.912,.799,door,.109,1.619,p.tint,'ribs')
 pendant(b,dx,2.871,.727,.116,p.main,.742,lod)
 for(const s of halves)sconce(b,cx+s*display*.332,4.028,1.002,p.main,lod)
 if(!lod){
  b.box(0,2.81,.727,w-.119,.038,.077,0xffda86,'lit')
  b.box(dx,.08,.483,door-.087,.167,.799,0xffefd2,finish('sandstone'))
  b.box(dx,.173,.49,1.071,.026,.524,color,'canvas')
  b.plane(dx,1.948,.082,.459,.641,0xffffff,print(key,'poster'))
  for(const s of halves)b.rod(s*(w*.5-.163),1.911,.469,.027,.037,brass,'metal',half)
  foot(b,0,.387,w+.441,2.113)
 }
 if(key==='shoal'){
   catchFish(b.at(-.422,5.724,1.512),{length:3.171,lod,top:0x2f8495,bottom:0xb3e2d4,accent:0xffaa46})
   for(const s of halves)b.line([s*.771-.422,5.875,.329],[s*.771-.422,5.661,1.51],.044,steel,'metal')
 }
}
export function landingArch(b,{w=5.62,lod=0,seed=5}={}){
 const arch=panel('maris-arch',Array.from({length:33},(_,i)=>[.5*Math.cos(i/32*PI),Math.sin(i/32*PI)]).concat([[-.5,-.079],[.5,-.079]]))
 const hw=w*.5,band=0x195664
 for(const s of halves){
   b.solid(s*(hw-.16),0,.418,.53,5.83,0,'pier.post')
   b.box(s*(hw-.16),2.911,0,.319,5.82,.352,band,'metal')
   b.box(s*(hw-.16),.401,0,.489,.824,.564,0xd1b394,'stone')
   b.box(s*(hw-.16),4.622,0,.351,.177,.431,brass,'brass')
   b.rod(s*(hw-.16),6.421,0,.061,2.396,steel,'metal')
   b.put('ball',s*(hw-.16),7.611,0,.218,.224,.223,brass,'metal')
   if(lod===2)continue
   b.box(s*(hw-.16),2.683,.181,.037,3.158,.037,0xffcf89,'lit')
   b.box(s*(hw-.16),2.683,-.181,.037,3.158,.037,0xffcf89,'lit')
   b.line([s*(hw-.158),3.949,0],[s*(hw-1.073),4.882,0],.089,ink,'metal',true)
   for(let j=0;j<4;j++)b.rod(s*(hw-.16),1.246+j*.161,0,.261,.073,brass,'brass')
 }
 b.put(arch,0,5.506,0,w,1.914,.384,band,'coat')
 b.box(0,5.211,0,w+.082,.969,.412,band,'coat')
 b.box(0,4.702,0,w+.277,.151,.589,brass,'metal')
 b.solid(0,0,w,.498,2.741,4.623,'quarter.arch')
 light(b,0,4.416,0,0xffd495,19.666,3.876,8.915)
 if(lod===2)return
 for(const s of halves){
  const t=b.at(0,0,0,s<0?PI:0)
  for(let j=0;j<24;j++){
   const at=i=>[hw*Math.cos(i*PI/24),5.51+1.914*Math.sin(i*PI/24),.197]
   t.line(at(j),at(j+1),.055,brass,'metal')
   if(!lod)t.put('ball',...at(j),.084,.084,.128,0xffcc85,bulb)
  }
  if(!lod)die(t,s===1?'海棠市集':'白帆渡口',0,5.314,.287,w*.666,.784,ivory,.123)
  else t.plane(0,5.329,.226,w*.784,.761,ivory,strip(s===1?'海 棠 市 集':'白 帆 渡 口',band))
  t.plane(0,5.982,.206,2.642,.321,0xffffff,strip(s===1?'BAIFAN   /   MARKET':'FERRY   /   WHARF',band,0xffcd76))
  t.rod(0,6.814,.32,.557,.312,brass,'metal',half,0,true)
  t.rod(0,6.814,.498,.511,.067,0xffeecf,'coat',half,0,true)
  if(!lod){
    for(let j=0;j<12;j++){
     const a=j*TAU/12
     t.box(.407*Math.sin(a),6.814+.407*Math.cos(a),.552,.034,j%3?.063:.119,.034,ink,'coat',0,-a)
    }
    t.line([0,6.814,.568],[-.272,7.068,.568],.019,ink,'metal',true)
    t.line([0,6.814,.571],[.244,6.928,.571],.027,ink,'metal',true)
    t.rod(0,6.814,.597,.049,.069,clay,'metal',half)
   }
 }
}
