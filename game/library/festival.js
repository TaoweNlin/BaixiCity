import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {seeded,TAU,PI,foot,drawOnce,decalText} from './kit.js'
import {channelLetters,glowTube} from './letters.js'
const ink=0x212538,silver=0x97adbb,red=0xc7352a,gold=0xf7b86c,cream=0xffe4c8,wood=0x9b5933,green=0x296253
const round=new RoundedBoxGeometry(1,1,1,2,.094)
const rib=new T.SphereGeometry(.5,18,10)
const tray=new T.CylinderGeometry(.144,.083,.083,15)
const paper=glowTube()
function lantern(b,x,y,z,s,col,lod){
 const p=b.at(x,y,z)
 p.rod(0,.306*s,0,.013,.296*s,ink,'coat')
 p.rod(0,.231*s,0,.104*s,.073*s,ink,'coat')
 p.put(rib,0,0,0,.446*s,.566*s,.446*s,col,paper)
 p.rod(0,-.235*s,0,.128*s,.083*s,ink,'coat')
 if(!lod){
   for(let i=-3;i<=3;i++){
     const v=i*.059
     const r=Math.sqrt(1-(v/.283)**2)*.221
     p.rod(0,v*s,0,r*s,.005*s,0xbc5031,'coat',0,0,true)
   }
   p.rod(0,-.33*s,0,.031*s,.132*s,col,'cloth')
   p.rod(0,-.273*s,0,.036*s,.028*s,gold,'metal')
 }
}
export function festivalString(b,{width=11,h=4.34,sag=.72,seed=92,lod=0}={}){
 const n=Math.round(width/1.224)
 const at=t=>[(t-.5)*width,h-sag*4*t*(1-t),.127*Math.sin(t*PI)]
 for(const s of [-1,1]){
   const p=b.at(width*.5*s,0,0)
   p.rod(0,h*.5,0,.071,h,ink,'metal')
   p.rod(0,.147,0,.271,.294,silver,'concrete')
   p.rod(0,.351,0,.113,.173,ink,'coat')
   for(let i=0;i<3;i++)p.rod(0,.729+.14*i,0,.076,.064,gold,'coat')
   p.rod(0,h-.231,0,.099,.032,gold,'metal')
   p.put('ball',0,h,0,.19,.205,.19,cream,paper)
   p.solid(0,0,.446,.446,h,0,'lamp')
 }
 for(let i=0;i<n;i++){
   const f=(i+.5)/n
   const [x,y,z]=at(f)
   b.line(at(i/n),at((i+1)/n),.016,ink,'coat')
   lantern(b,x,y-.379,z,.937,(i+seed)%3===0?0xffc97e:0xfc4934,lod)
   if(i%4===1)b.anchor('light',x,y-.554,z,0,{power:6.636,reach:5.223,color:0xff9954,fixture:'canopy'})
 }
}
const menu=(juice)=>drawOnce('night.cart.'+(+juice),512,690,(g,w,h)=>{
 const bg=juice?'#174440':'#331f2d',fill=juice?'#ffe99a':'#fca271'
 g.fillStyle=bg;g.fillRect(0,0,w,h)
 g.strokeStyle=fill;g.lineWidth=5;g.strokeRect(14,14,w-28,h-28)
 g.fillStyle=fill;g.fillRect(32,34,w-64,148)
 decalText(g,juice?'小 满 冰 室':'海 街 烧 鸟',w*.5,87,63,bg,421,870)
 decalText(g,juice?'SHAVED ICE   /   SODA':'GRILL    •    TAKE OUT',w*.5,147,27,bg,349)
 const items=juice?['柚子苏打','冰橘特调','抹茶牛乳','红豆刨冰','焦糖布丁']:['盐烧鸡腿','竹轮鱼饼','烤青花鱼','七味鸡翅','味噌豆腐']
 items.forEach((q,i)=>{
    const y=237+77*i
    decalText(g,q,61,y,42,'#fff6dc',282,740,'Microsoft YaHei','left')
    decalText(g,String((juice?[12,16,14,16,9]:[16,8,19,14,8])[i]),414,y,42,fill,57,730)
    g.fillStyle=fill;g.fillRect(51,y+34,404,2)
 })
 decalText(g,'杏花里   /    夜市限定',256,631,35,fill,379,740)
},{bright:1.047})
function kitchen(b,lod,juice){
 const top=.957
 if(juice){
  b.box(-.927,top+.206,-.011,1.064,.394,.59,silver,'coat')
  b.box(-.927,top+.221,.294,.939,.241,.032,ink,'coat')
  for(const x of [-1.23,-.965,-.704]){
    b.box(x,top+.237,.324,.162,.057,.026,cream,'lit')
    b.rod(x,top+.581,0,.118,.331,0xf7c069,'glass')
    b.rod(x,top+.759,0,.131,.031,green,'coat')
    b.rod(x,top+.411,0,.129,.039,green,'coat')
  }
  if(!lod)for(let k=0;k<4;k++){
    const x=.085+k*.271,z=.133+(k%2)*.071
    b.rod(x,1.061,z,.086,.211,[0xf7ae33,0xe38c2e,0xe6c381,0x91bb71][k],'ceramic',0,0,true)
    b.rod(x,1.181,z,.092,.032,cream,'ceramic')
    b.rod(x,1.273,z,.011,.235,red,'coat',.173,.101*k)
    b.box(x,1.067,z+.077,.103,.086,.022,green,'coat')
  }
 }else{
  b.box(-.428,1.021,-.013,1.496,.133,.557,silver,'metal')
  b.box(-.427,1.094,.002,1.342,.041,.464,0x171722,'coat')
  if(!lod){
   for(let i=0;i<17;i++){
      const x=-1.071+i*.079
      b.box(x,1.142,.041,.017,.019,.514,silver,'metal')
      b.box(x+.041,1.116,.073,.021,.013,.387,red,'lit')
   }
   for(let j=0;j<10;j++){
     const p=b.at(-1+j*.125,1.136,.032,Math.sin(j)*.035)
     p.rod(0,.048,.047,.006,.482,0xffd08c,'wood',PI*.5)
     for(let i=0;i<4;i++)p.put(round,0,.047,-.136+.073*i,.101,.089,.072,[0xca6b25,0xda8e29,0x8b460f,0xe3af69][(i+j)%4],'ceramic',j*.188,0,.191*i)
   }
   for(let j=0;j<3;j++){
     const p=b.at(.596+j*.323,.96,.006,-.079*j)
     p.put(tray,0,.052,.035,1,1,1,0x253046,'ceramic')
     p.rod(0,.094,.035,.131,.013,0x964726,'solid')
     p.rod(0,.101,.035,.108,.019,0xffce86,'solid')
     p.rod(-.024,.109,.036,.005,.359,wood,'wood',PI*.5,.177)
     p.rod(.004,.109,.036,.005,.359,wood,'wood',PI*.5,.135)
   }
  }
 }
 if(lod)return
 for(let i=0;i<5;i++){
    const x=1.368-i*.031
    b.rod(x,.99+i*.038,.279,.105,.034,cream,'ceramic')
 }
}
export function booth(b,{kind='grill',lod=0,seed=1}={}){
 const juice=kind==='ice',col=juice?green:red,dye=juice?0x39a594:0xcf5035
 const r=seeded(seed)
 const roof=2.732
 b.box(0,.451,.673,3.781,.921,.551,wood,'wood')
 b.box(0,1.201,-.806,3.794,2.386,.137,0x6a4032,'wood')
 b.solid(0,.824,3.944,.894,1.241,0,'kiosk')
 for(const s of [-1,1])b.solid(1.803*s,0,.159,1.649,2.373,0,'booth.side')
 b.solid(0,-.822,3.919,.163,2.491,0,'booth.wall')
 b.solid(0,.08,4.181,2.512,.34,2.389,'booth.roof')
 for(const x of [-1.784,1.784])for(const z of [-.847,.827]){
   b.box(x,1.329,z,.127,2.647,.127,wood,'wood')
   b.box(x,.171,z,.169,.299,.174,ink,'coat')
   b.solid(x,z,.152,.157,2.58,0,'booth.post')
 }
 for(const s of [-1,1]){
    b.box(0,roof-.135,s*.639,4.141,.102,1.361,col,'cloth',0,0,.293*s)
    b.box(0,2.363,s*1.281,4.177,.141,.126,cream,'coat')
    b.box(0,2.35,s*.83,3.762,.112,.221,wood,'wood')
    if(lod===0)for(let j=0;j<12;j++){
       b.box((j-5.5)*.339,roof-.079,s*.639,.304,.027,1.376,j%2?dye:col,'cloth',0,0,s*.293)
    }
    const side=b.at(s*1.851,1.221,-.014,s*PI*.5)
    side.box(0,0,0,1.477,2.215,.049,col,'cloth')
    if(lod!==2)side.plane(0,.186,.033,1.046,1.476,0xffffff,menu(juice))
    b.rod(s*1.711,2.096,1.186,.023,.774,ink,'metal',PI*.5)
    lantern(b,s*1.706,1.921,1.264,1.094,juice?0xffe3a1:0xf0432a,lod)
    b.anchor('light',s*1.476,1.923,1.428,0,{color:juice?0xffd88f:0xff793f,fixture:'neon',power:2.641,reach:3.653})
 }
 b.box(0,.911,.896,3.919,.097,.794,0xd49956,'wood')
 b.box(0,.812,1.027,3.783,.106,.119,col,'metal')
 b.box(0,2.691,1.231,2.636,.686,.134,ink,'coat')
 b.box(0,2.688,1.306,2.491,.574,.033,juice?0x245944:0xa52728,'coat')
 if(lod<2){
    channelLetters(b,juice?'小 满 冰 室':'海 街 烧 鸟',0,2.681,1.331,2.246,.374,.037,0xffe3b1,{weight:640})
    b.box(0,2.312,1.203,2.573,.046,.082,lemon,'lit')
    for(let i=0;i<8;i++){
       const x=(i-3.5)*.376,h=.353+(i%2?.024:0)
       const f=b.at(x,2.254,1.209,r()*.065-.033)
       f.box(0,-h*.5,0,.362,h,.029,i%2?col:dye,'cloth',0,.084*r()-.042,-.052-r()*.144)
       f.box(0,-h+.045,.046,.36,.016,.029,cream,'cloth')
       if(!lod){
          f.put('ring',0,-.148,.034,.148,.148,.148,cream,'coat')
          f.rod(.004,-.149,.044,.046,.016,cream,'coat',PI*.5)
       }
    }
    const body=b.at(0,0,.938)
    kitchen(body,lod,juice)
    for(let i=0;i<13;i++)body.box((i-6)*.282,.494,.029,.264,.692,.067,i%4?0xbc7a43:0xad6533,'wood')
    for(let k=0;k<6;k++){
       const p=b.at((k-2.5)*.496,1.812,-.719,.061*Math.cos(k))
       p.box(0,0,0,.438,.636,.031,0xffd29c,'wood')
       if(!lod){
          p.rod(0,.264,.032,.021,.011,ink,'coat',PI*.5)
          p.box(0,.166,.021,.293,.041,.033,red,'coat')
          for(let j=0;j<3;j++)p.box(0,-.036-.053*j,.021,.221+r()*.097,.016,.024,ink,'coat')
          p.box(-.094,-.212,.021,.109,.035,.029,red,'coat')
       }
    }
 }
 const stand=b.at(2.19,0,1.138,.377)
 stand.box(0,.679,0,.757,1.023,.111,0x6c4032,'wood')
 stand.plane(0,.678,.06,.681,.936,0xffffff,menu(juice))
 for(const side of [-1,1]){
   stand.box(side*.298,.329,0,.074,.691,.076,wood,'wood')
   stand.box(side*.298,.361,-.188,.074,.791,.076,wood,'wood',0,0,.497)
 }
 stand.solid(0,-.081,.779,.507,1.144,0,'city.board')
 b.box(0,2.241,.137,2.918,.056,.129,0xffe5b6,'lit')
 b.anchor('light',0,2.122,.454,0,{fixture:'canopy',color:0xffdc96,power:6.876,reach:3.834})
 if(juice)b.anchor('drink',0,0,1.795,PI,{action:'drink',title:'来一杯 · 冰橘特调',vendor:'小满冰室',product:'冰橘特调'})
 foot(b,0,0,5.754,2.879)
}
const lemon=0xffd977
