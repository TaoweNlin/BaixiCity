import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PI,TAU,Build,drawOnce,decalText,foot} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {channelLetters} from './letters.js'
import {streetAd} from './signals.js'
const ink=0x191d35,night=0x122034,steel=0x738490,salmon=0xef533e,brass=0xdd924d,lemon=0xffdc83,mint=0x75f4dc
const blue=0x246c87,bone=0xffedd4,punch=0xf9526e,silver=0xc6d3d6
const rim=new RoundedBoxGeometry(1,1,1,2,.053)
const wide=new RoundedBoxGeometry(1,1,1,3,.215)
const ring=new T.TorusGeometry(.49,.012,7,52)
const disc=(b,x,y,z,r,d,c,k='coat')=>b.rod(x,y,z,r,d,c,k,PI*.5,0,true)
function truss(b,a,v,lod){
 const axis=new T.Vector3(...v).sub(new T.Vector3(...a)),n=Math.max(2,Math.ceil(axis.length()/.407))
 const up=Math.abs(axis.y)>Math.abs(axis.x)
 const p=(t,i,j)=>[a[0]+axis.x*t+(up?i:0)*.108,a[1]+axis.y*t+(up?0:i)*.108,a[2]+axis.z*t+j*.108]
 for(const i of [-1,1])for(const j of [-1,1])b.line(p(0,i,j),p(1,i,j),.029,silver,'metal')
 if(lod===2)return
 for(let i=0;i<n;i++){
   const j=i%2?1:-1
   b.line(p(i/n,j,1),p((i+1)/n,-j,1),.015,steel,'metal')
   if(!lod){
      b.line(p(i/n,j,-1),p((i+1)/n,-j,-1),.015,steel,'metal')
      b.line(p(i/n,1,j),p((i+1)/n,1,-j),.013,silver,'metal')
      b.line(p(i/n,-1,j),p((i+1)/n,-1,-j),.013,silver,'metal')
      if(i%3===1)b.line(p(i/n,1,1),p(i/n,1,-1),.015,steel,'metal')
   }
 }
}
function speaker(b,lod,dye){
 b.put(lod?'box':rim,0,1.101,0,.915,2.206,.823,ink,'coat')
 b.box(0,1.085,.402,.842,2.089,.107,0x14141d,'coat')
 for(const y of [.546,1.338]){
    disc(b,0,y,.463,.376,.046,steel,'metal')
    disc(b,0,y,.487,.345,.069,0x0c111d)
    if(!lod){
      for(const j of [0,1,2])disc(b,0,y,.524+j*.008,.297-.047*j,.021,j%2?0x171d33:0x2d364d)
      b.put('ball',0,y,.531,.287,.281,.128,0x10182a,'coat')
      for(let i=0;i<8;i++)disc(b,.357*Math.cos(i*.25*PI),y+.356*Math.sin(i*.25*PI),.492,.012,.019,silver)
    }
    b.put(ring,0,y,.511,.657,.657,.747,dye,'lit')
 }
 b.box(0,1.906,.449,.674,.297,.058,steel,'metal')
 b.box(0,1.901,.489,.632,.249,.046,night,'coat')
 if(!lod){
   b.box(0,1.913,.513,.392,.114,.031,0x0d0f1d,'coat')
   for(const side of [-1,1]){
      b.box(side*.438,1.06,0,.055,.416,.212,0x101527,'coat')
      b.line([side*.476,.924,0],[side*.476,1.219,0],.044,steel,'metal')
      b.box(side*.361,.115,.451,.113,.032,.022,brass,'metal')
   }
 }
 b.box(0,.073,.481,.211,.067,.009,lemon,'coat')
}
function consoleUnit(b,lod){
 b.box(0,.321,0,3.886,.672,.852,salmon,'coat')
 b.put(rim,0,.69,0,4.043,.209,.921,night,'coat')
 b.box(0,.83,0,3.448,.161,.753,ink,'metal')
 b.box(0,.831,.423,3.784,.078,.023,mint,'lit')
 for(const s of [-1,1]){
   const q=b.at(s*1.11,.914,0,s*.173)
   q.rod(0,.021,0,.316,.055,steel,'metal',0,0,true)
   q.rod(0,.058,0,.296,.033,0x101426,'coat',0,0,true)
   q.rod(0,.082,0,.103,.024,s>0?salmon:mint,'coat',0,0,true)
   if(!lod){
     q.rod(0,.105,0,.011,.028,silver,'metal')
     q.rod(.313,.073,-.233,.065,.145,silver,'metal')
     q.line([.31,.139,-.232],[.244,.153,.019],.008,silver,'metal')
     q.line([.244,.153,.019],[.145,.124,.143],.008,silver,'metal')
     q.box(.14,.109,.141,.029,.038,.044,salmon,'coat')
     for(let i=0;i<15;i++){
        const r=.308,a=i*TAU/15
        q.box(Math.cos(a)*r,.05,Math.sin(a)*r,.014,.008,.012,0xbfcad3,'solid')
     }
   }
 }
 if(lod)return
 for(let j=0;j<9;j++){
   const x=(j-4)*.127
   b.box(x,.926,0,.016,.013,.306,0x101420,'coat')
   b.box(x,.939,.106*Math.sin(j),.076,.042,.043,j===2||j===5?salmon:silver,'metal')
   for(let k=0;k<2;k++)b.rod(x,.958,-.194-.086*k,.026,.088,k?steel:ink,'coat')
   b.box(x,.932,.212,.068,.023,.063,j%3?mint:lemon,'lit')
 }
 const rack=b.at(-1.338,.815,-.281,-.531)
 rack.line([0,0,0],[0,.634,0],.026,steel,'metal')
 rack.line([0,.578,0],[.462,.578,0],.033,night,'coat')
 rack.put(rim,.239,.752,.038,.722,.431,.057,0x38374e,'metal',-.149)
 rack.put('ring',.239,.751,.067,.194,.194,.177,mint,'lit',-.149)
}
function label(){
 return drawOnce('baixi-radio/backdrop',1536,768,(g,w,h)=>{
   const bg=g.createLinearGradient(0,0,w,h)
   bg.addColorStop(0,'#212747');bg.addColorStop(.63,'#43214a');bg.addColorStop(1,'#122343')
   g.fillStyle=bg;g.fillRect(0,0,w,h)
   g.strokeStyle='#ff9774';g.lineWidth=5
   for(let i=0;i<16;i++){
     g.beginPath()
     for(let x=0;x<w+5;x+=5)g.lineTo(x,260+i*19+92*Math.sin(x*.0062+i*.097)+44*Math.sin(x*.026-i*.24))
     g.stroke()
   }
   const stripe=['#ec484c','#fa7757','#ffc97c','#f7d7ad','#68b1b8','#2883a8']
   for(const x of [0,w-235])for(let i=0;i<6;i++){g.fillStyle=stripe[i];g.fillRect(x,56+i*18,235,15)}
   g.fillStyle='#131b33';g.fillRect(0,610,w,158)
   for(let i=0;i<76;i++){
     g.fillStyle=i%4?'#795474':'#ffd0b1'
     g.fillRect(17+i*20,688,9,i%4?27:61)
   }
   decalText(g,'FM   88.7     /     W A V E     R A D I O',w*.5,97,47,'#ffdfb6',975,700,'Segoe UI')
   decalText(g,'BAIXI     •     ON     AIR',w*.5,649,42,'#f8e5d2',1061,800,'Segoe UI')
 },{bright:.941})
}
function radioSign(b,lod){
 const p=b.at(0,3.531,.845)
 p.put(lod?'box':wide,0,0,0,5.414,1.026,.342,0x132341,'coat')
 p.box(0,-.484,.079,4.963,.059,.171,lemon,'lit')
 if(lod<2){
   channelLetters(p,'折 潮  电 台',.447,.033,.218,3.711,.553,.054,0xffe5af,{weight:700})
   for(let i=0;i<5;i++){
     p.put(lod?'box':wide,-1.983+(i-2)*.11,0,.224,.076,[.204,.543,.323,.427,.153][i],.085,i===2?salmon:mint,'lit')
   }
   p.anchor('light',.25,-.117,.445,0,{power:3.331,reach:4.57,color:0xff8760,fixture:'neon'})
 }
}
export function outdoorRadio(b,{lod=0}={}){
 const alloy=finish('patina')
 b.box(0,.251,0,7.614,.511,3.021,night,'coat')
 b.box(0,.511,0,7.497,.061,2.961,0xffffff,finish('quay'))
 b.box(0,.193,1.494,7.641,.337,.114,salmon,'coat')
 b.box(0,.383,1.554,7.667,.032,.04,mint,'lit')
 b.solid(0,0,7.623,3.119,.534,0,'radio.stage')
 b.solid(0,.873,4.233,.931,1.134,.52,'radio.console')
 b.solid(0,-1.324,7.404,.314,3.166,.528,'radio.back')
 b.solid(0,0,7.93,3.274,.329,3.931,'radio.roof')
 b.box(0,2.143,-1.333,6.429,3.216,.179,night,'coat')
 b.plane(0,2.142,-1.228,6.316,3.153,0xffffff,label())
 for(const s of [-1,1]){
   const x=3.564*s
   truss(b,[x,.464,-1.31],[x,4.118,-1.31],lod)
   truss(b,[x,.465,1.103],[x,4.118,1.103],lod)
   b.box(x,2.371,-.277,.219,3.446,1.461,salmon,'coat')
   b.solid(x,0,.591,2.769,3.83,.39,'radio.truss')
   if(lod<2){
     const p=b.at(x+.124*s,2.217,-.248,s*PI*.5)
     p.plane(0,0,0,1.336,2.606,0xffffff,streetAd(5))
     p.box(0,-1.421,.014,1.361,.089,.056,lemon,'lit')
   }
   speaker(b.at(2.716*s,.511,.761,-s*.204),lod,s>0?salmon:mint)
   if(lod<2){
     b.box(2.716*s,2.814,.781,.938,.164,.837,steel,'metal')
     for(let j=-1;j<=1;j++){
       const p=b.at(2.716*s+j*.283,2.979,.784,-s*.372)
       p.rod(0,0,0,.117,.412,ink,'metal',PI*.5+.123)
       disc(p,0,-.026,.216,.089,.022,j?mint:lemon,'lit')
     }
   }
   b.anchor('light',s*2.57,2.758,1.687,0,{power:7.224,reach:5.173,color:s<0?0x5cdeff:0xff775f,fixture:'neon'})
 }
 b.box(0,4.221,-.001,7.983,.211,3.36,0xf9ffff,alloy,0,0,.046)
 b.box(0,4.212,1.674,8.05,.185,.112,salmon,'coat')
 truss(b,[-3.61,3.986,1.102],[3.621,3.986,1.102],lod)
 consoleUnit(b.at(0,.544,.869),lod)
 radioSign(b,lod)
 if(lod<2){
   const sign=b.at(0,1.004,1.342)
   sign.box(0,0,0,3.739,.503,.062,night,'coat')
   channelLetters(sign,'W  A  V  E',-.896,.038,.054,1.528,.229,.034,mint)
   channelLetters(sign,'FM   88.7',.92,.027,.062,1.487,.227,.021,bone)
   for(const s of [-1,1]){
      const p=b.at(s*3.86,.026,1.356,s*.17)
      p.box(0,.256,0,.61,.528,.793,0x29364c,'coat')
      p.box(0,.257,.403,.559,.044,.028,silver,'metal')
      p.solid(0,0,.64,.834,.503,0,'audio.case')
      for(const x of [-.269,.269])p.box(x,.264,.411,.043,.513,.018,silver,'metal')
      p.box(0,.429,.413,.197,.109,.029,darkMetal,'metal')
   }
 }
 b.anchor('radio',.089,0,2.408,PI,{action:'broadcast',title:'点播一首'})
 b.anchor('light',0,3.074,.093,0,{power:8.875,reach:3.81,color:0xffbc81,fixture:'canopy'})
 b.anchor('light',0,1.413,1.707,0,{power:3.619,reach:3.32,color:0x74e8db,fixture:'neon'})
 foot(b,0,0,10.181,4.117)
}
const darkMetal=0x13263b
export function visualizer(){
 const b=new Build()
 const c=b.at(0,2.032,-1.094)
 disc(c,0,0,0,1.111,.137,0x0d172a,'coat')
 for(const d of [2.21,1.966,1.694,1.445,1.416,1.106]){
   c.put(ring,0,0,.076,d,d,.43,d>2.2?lemon:steel,d>2.2?'lit':'coat')
 }
 disc(c,0,0,.089,.488,.047,punch,'coat');disc(c,0,0,.111,.152,.044,lemon,'coat')
 disc(c,0,0,.144,.054,.026,silver,'metal')
 const {root}=b.finish({name:'折潮 / 唱片'})
 const rotation=new T.Group();rotation.position.set(0,2.032,-.917);root.add(rotation)
 const mark=new Build()
 mark.box(0,.251,0,.086,.196,.025,mint,'lit')
 mark.box(.102,.217,0,.073,.139,.025,mint,'lit')
 mark.box(.204,.25,0,.075,.189,.025,mint,'lit')
 rotation.add(mark.finish({name:'转标'}).root)
 const bars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({name:'lit',color:0xffffff}),24)
 bars.name='频谱 / 电台';bars.frustumCulled=false;bars.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const tmp=new T.Matrix4(),tint=new T.Color()
 root.add(bars)
 for(let j=0;j<24;j++)bars.setColorAt(j,tint.set(j%5===3?punch:j%3?mint:lemon))
 let old=-1
 function beat(t,playing){
    const k=Math.floor(t*30)
    if(old===k)return
    old=k
    rotation.rotation.z=-t*(playing?1.82:.26)
    for(let i=0;i<24;i++){
      const s=i<12?-1:1,j=i%12
      const x=(1.317+j*.124)*s,h=.073+(.16+.19*Math.sin(j))*Math.sin(j*.818)**2+
        (playing?.838:.325)*(.58+.42*Math.sin(t*5+2.43*j+s))*(1+.332*Math.cos(t*3.17+j))
      tmp.makeScale(.073,h,.036)
      tmp.setPosition(x,2.144,-1.026)
      bars.setMatrixAt(i,tmp)
    }
    bars.instanceMatrix.needsUpdate=true
 }
 return {root,beat}
}
