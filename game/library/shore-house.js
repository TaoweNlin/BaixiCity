import {PI,TAU,seeded,decalText as txt,drawOnce} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {upper,condenser} from './architecture.js'
import {channelLetters,glowTube} from './letters.js'
import {market} from './market/index.js'
const coal=0x223447,steel=0x64777e,teak=0x985931,cream=0xffedc8,olive=0x28665f
const brands={
 coffee:['潮汐焙所','TIDAL COFFEE','#12474a','#f9b049','#fce6bb',0x1c514c,0xf3deba,0xf9c588],
 vinyl:['针跳唱片','NEEDLE CLUB','#291f49','#ee5e95','#efe7ad',0x35315b,0xdccebc,0xae83f7],
 bakery:['灯塔面包','PHARE BAKERY','#9e392b','#fdb544','#fff1c5',0x944331,0xf2caa9,0xff9e54]
}
function print(kind){
 const [name,sub,ink,sun,paper]=brands[kind]
 const music=kind==='vinyl',cafe=kind==='coffee'
 return drawOnce('白汐 · 城市丝网印刷 / '+kind,1280,576,(g,w,h)=>{
  const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()}
  const poly=(c,...v)=>{g.fillStyle=c;g.beginPath();for(const [x,y] of v)g.lineTo(x,y);g.closePath();g.fill()}
  const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
  box(0,0,w,h,ink)
  const blue=music?'#9a6edd':cafe?'#1b9788':'#409a90'
  const dark=music?'#192035':'#17404a'
  const size=827
  g.save();g.beginPath();g.rect(0,0,size,h);g.clip()
  box(0,0,size,h,music?'#373168':paper)
  const x=cafe?257:music?422:467
  circle(x,257,music?224:171,sun)
  if(music){
   for(let j=0;j<13;j++){
    g.strokeStyle=ink;g.lineWidth=j%3===0?6.2:2.51
    g.beginPath();g.arc(x,257,99+j*9.1,0,TAU);g.stroke()
   }
   circle(x,257,69,paper);circle(x,257,13,ink)
   poly(paper,[705,53],[761,53],[732,217],[627,286],[617,270],[685,203])
   circle(733,68,17,ink);poly(ink,[636,258],[654,281],[601,314],[580,286])
   for(let j=0;j<14;j++){
     const a=69*Math.sin(j*1.06)
     box(39+j*13,244+a,7,162-a,j%2?paper:sun)
   }
  }else{
   for(let j=0;j<6;j++)box(x-214,315+17*j,416,5+j*1.7,paper)
   for(const [x,y,s] of [[74,89,1.13],[422,169,.82],[563,104,.56],[488,198,.61],[769,89,.75]]){
    g.save();g.translate(x,y);g.scale(s,s)
    poly(ink,[-49,0],[-26,3],[0,15],[23,-5],[42,-9],[27,0],[3,29],[-21,14])
    g.restore()
   }
   if(cafe){
    poly(ink,[0,228],[129,278],[209,369],[270,443],[0,423])
    poly(dark,[790,174],[686,214],[655,305],[611,347],[572,391],[823,424],[843,124])
    poly(ink,[327,385],[542,376],[493,409],[368,411])
    box(425,105,8,291,ink)
    poly(sun,[417,145],[417,361],[317,357])
    poly(ink,[446,105],[446,358],[561,355])
    poly(paper,[456,184],[456,350],[539,345])
   }else{
    poly(ink,[0,383],[40,285],[118,291],[283,234],[424,377],[548,369],[709,257],[837,265],[837,421],[0,421])
    const path=[[304,363],[336,113],[395,113],[426,363]]
    poly(paper,...path)
    g.save();g.beginPath();for(const [x,y] of path)g.lineTo(x,y);g.clip()
    for(let j=0;j<4;j++)poly(ink,[275,117+j*77],[453,57+j*77],[453,95+j*77],[275,155+j*77])
    g.restore()
    box(315,111,101,16,dark);box(336,69,59,44,ink);box(349,72,27,36,sun)
    poly(dark,[318,69],[361,34],[411,69]);box(356,304,21,59,dark)
    poly(dark,[197,388],[247,365],[403,346],[617,376],[820,388],[810,465],[197,454])
   }
  }
  for(let j=0;j<7;j++){
    const y=371+j*32
    g.fillStyle=[blue,dark,paper,blue,dark,blue,dark][j]
    g.beginPath();g.moveTo(-6,h)
    for(let u=-6;u<839;u+=4)g.lineTo(u,y+Math.sin(.014*u+j*.3+.21)*22+Math.cos(.0078*u+j*.492)*12)
    g.lineTo(840,h);g.fill()
  }
  for(let j=0;j<11;j++)box(614+j*14,499,9,35+j%2*11,ink)
  g.restore()
  box(828,0,4,h,paper)
  g.lineWidth=4;g.strokeStyle=paper;g.strokeRect(16,16,w-32,h-32)
  txt(g,'Q I N G Y U    P I E R',1049,74,31,sun,339,800,'Arial')
  txt(g,name.slice(0,2),1044,191,158,paper,353,900)
  txt(g,name.slice(2),1044,355,158,paper,353,900)
  txt(g,sub,1049,484,53,sun,339,900,'Arial')
  box(892,525,311,5,paper)
  const r=seeded(99)
  g.globalAlpha=.16
  for(let j=0;j<16046;j++)box(r()*1280,r()*576,2.7*r(),1.93*r(),j%3===0?'#fff9d9':'#181638')
 },{unlit:false})
}
function roundel(a,kind,x,y,z){
 const [name,sub,ink,sun,paper,main,,,,]=brands[kind]
 const gold=kind==='vinyl'?0xe9509a:0xf8ba52
 a.rod(x,y,z,.708,.236,coal,'coat',PI*.5,0,true)
 for(const s of [-1,1]){
    const p=a.at(x,y,z,s>0?0:PI)
    p.rod(0,0,.126,.66,.036,main,'paint',PI*.5,0,true)
    p.put('ring',0,0,.158,1.223,1.223,.717,gold,glowTube())
    if(kind==='vinyl'){
      for(let i=0;i<3;i++)p.put('ring',0,0,.161,.793-i*.103,.793-i*.103,.4,cream,glowTube())
      p.rod(0,0,.15,.217,.041,gold,'coat',PI*.5,0,true)
      p.rod(0,0,.175,.037,.01,coal,'coat',PI*.5,0,true)
    }else{
      channelLetters(p,kind==='coffee'?'焙':'麦',0,0,.177,.648,.63,.05,0xffedbc)
    }
 }
}
function crown(p,entry){
 const {kind,floors,seed}=entry
 const [name,,,,,main,stone,glow]=brands[kind]
 // A different vertical profile for each shop. Rear walls and balcony
 // screens wrap the narrow upper glass from every public approach.
 const h=floors*3.16
 for(const s of [-1,1]){
   const side=p.at(s*6.011,4.51,-4.5,s*PI/2)
   for(const x of [-3.9,-3.386,-1.551,.976,2.861,4.1]){
    side.box(x,h*.5,.065,.128,h,.196,stone,'concrete')
   }
   for(let level=0;level<floors;level++){
    const y=level*3.16
    side.box(0,y+.42,.052,8.957,.778,.19,stone,finish('facade'))
    side.box(0,y+2.983,.067,9.22,.481,.234,stone,'paint')
   }
 }
 const back=p.at(0,4.51,-9.035,PI)
 for(let level=0;level<floors;level++){
   const y=level*3.16
   back.box(0,y+.525,.061,12,.982,.161,stone,finish('facade'))
   back.box(0,y+2.977,.076,11.976,.416,.17,stone,finish('facade'))
   for(let j=0;j<6;j++){
     const x=-5.415+j*2.068
     back.box(x,y+1.861,.054,.334,1.996,.196,main,'paint')
     back.box(x+.957,y+.954,.144,1.94,.113,.335,coal,'metal')
     if(j%2===level%2)back.box(x+.956,y+2.034,.067,.038,1.733,.124,coal,'metal')
   }
 }
 const outside=kind==='coffee'?1:-1
 const logo=p.at(outside*5.436,5.495,1.44,PI*.5*outside)
 roundel(logo,kind,0,0,0)
 for(const y of [-.236,.214])logo.box(outside*.881,y,0,1.074,.059,.066,coal,'metal')
 if(kind==='vinyl'){
   p.box(0,4.5+h+1.72,.085,9.082,2.327,.193,coal,'ribs')
   for(let x=-3.881;x<4.43;x+=1.554)p.box(x,4.5+h+.65,-.44,.092,2.633,1.22,coal,'metal')
   channelLetters(p,'NEEDLE  CLUB',0,4.5+h+1.76,.31,8.1,1.274,.231,0xffda6a,{font:'Arial'})
   p.box(0,4.5+h+.931,.239,8.61,.138,.167,0xf170aa,glowTube())
 }else{
   for(let j=0;j<2;j++){
     const side=p.at(0,4.5+h+.994,-4.52+(j?2:-2))
     side.box(0,0,0,12.715,.212,5.2,kind==='coffee'?0x43746e:0xba5836,finish('roof'),0,0,j?.254:-.254)
     side.box(0,-.142,j?2.541:-2.541,12.86,.234,.17,main,'paint')
   }
   p.rod(0,h+6.119,-4.52,.117,12.891,main,'coat',0,PI*.5)
 }
}
export function shoreHouse(b,entry){
 const {kind,seed,style,floors}=entry
 const [name,,,,,main,base,glow]=brands[kind]
 upper(b,{w:12,d:9,style,floors,seed,signage:false})
 const back=b.at(0,0,-9.041,PI)
 const side=kind==='coffee'?1:-1
 const wall=b.at(side*6.011,0,-4.5,side*PI*.5)
 for(const [panel,width] of [[wall,9.011],[back,11.993]]){
   panel.box(0,2.224,.036,width,4.512,.105,base,finish('facade'))
   panel.box(0,.239,.094,width,.524,.137,main,'ceramic')
   panel.box(0,4.103,.135,width,.492,.244,main,'ribs')
   panel.box(0,4.289,.278,width,.045,.087,glow,glowTube())
   for(const s of [-1,1])panel.box(s*(width*.5-.159),2.211,.079,.281,4.344,.242,base,'stone')
 }
 wall.box(0,2.211,.184,7.52,3.468,.079,coal,'metal')
 wall.plane(0,2.21,.227,7.39,3.327,0xffffff,print(kind))
 for(let i=0;i<3;i++){
   wall.box((i-1)*2.6,4.104,.491,.083,.063,.731,coal,'metal')
   wall.box((i-1)*2.6,4.083,.839,.603,.098,.197,coal,'coat',0,0,.272)
   wall.box((i-1)*2.6,4.022,.828,.571,.026,.157,0xffd485,glowTube(),0,0,.272)
 }
 wall.anchor('light',0,3.941,.764,0,{power:9.613,reach:5.214,color:glow,fixture:'canopy'})
 const unit=back.at(2.463*side,0,.124)
 unit.box(0,1.736,.055,5.426,2.971,.105,coal,'coat')
 unit.box(0,1.736,.113,5.218,2.858,.049,0x2e4145,'ribs')
 for(let i=-7;i<=7;i++)unit.box(i*.313,1.757,.188,.048,2.847,.168,teak,'wood')
 unit.box(0,1.739,.274,4.495,1.459,.106,main,'paint')
 channelLetters(unit,name,.0,1.946,.391,3.666,.706,.116,cream)
 unit.box(-.12,1.243,.374,3.457,.045,.027,glow,glowTube())
 unit.box(.0,3.33,.323,5.913,.188,.84,coal,'ribs')
 unit.box(.0,3.25,.79,5.984,.145,.176,main,'coat')
 unit.anchor('light',0,2.802,.837,0,{power:11.733,reach:4.861,color:glow,fixture:'canopy'})
 back.solid(2.463*side,.253,5.487,.423,3.313,0,'store.board')
 const delivery=back.at(-1.248*side,0,.163)
 delivery.box(0,1.328,0,1.484,2.658,.133,coal,'metal')
 delivery.box(0,1.348,.082,1.359,2.501,.055,main,'coat')
 delivery.box(-.39,1.837,.121,.194,1.29,.047,steel,'glass')
 delivery.box(.457,1.292,.181,.062,.359,.093,0xcab994,'metal')
 for(let i=0;i<5;i++)delivery.box(.107,.356+.054*i,.111,.764,.029,.056,coal,'grate')
 for(const i of [3.291,3.412,5.583]){
  const x=-side*i
  back.rod(x,2.213,.208,.045,4.364,steel,'metal')
  for(const y of [.629,2.191,3.701])back.rod(x,y,.208,.059,.067,coal,'coat')
 }
 condenser(back,-4.374*side,2.146,.241,1.19)
 const dry=b.at(-6.015*side,0,-4.501,-side*PI*.5)
 for(let j=0;j<5;j++){
   const x=-3.79+1.923*j
   dry.box(x,2.072,.067,1.56,1.171,.211,steel,'coat')
   dry.box(x,2.072,.176,1.36,1.003,.093,0x304354,'glass')
   dry.box(x,2.072,.249,.073,1.003,.048,coal,'coat')
   dry.box(x,1.516,.122,1.723,.117,.449,base,'stone')
 }
 crown(b,entry)
}

