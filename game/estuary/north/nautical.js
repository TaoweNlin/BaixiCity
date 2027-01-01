import {PI,TAU,seeded} from '../../library/kit.js'
import {Walk,Mill,bronze,white,navy,aqua,satin,pearl,lit,stone,tube,clearPane} from '../heart/form.js'
import {cutGlass,letters,door} from '../heart/retail.js'
import {terraceBox} from './podium.js'
import {around} from '../wheel/layout.js'
import {panel} from './azure.js'
import {waypanel} from '../civic/stationery.js'
import {sheet,radiusRect,ellipse} from '../civic/stencil.js'
const {sin,cos,max,min,abs,hypot}=Math
const ice=0xc6e5e6,gun=0x254267,deck=0xe5e5df,linen=0xfff7e7,saffron=0xffc468,cyan=0x36cde7,baltic=0x224c7d
function compass(p,lod){
 p.rod(0,0,.075,3.167,.32,gun,'metal',PI*.5,0,true)
 p.rod(0,0,.266,2.954,.09,0x15668c,'glass',PI*.5,0,true)
 p.put('ring',0,0,.423,6.387,6.387,2.641,white,'coat')
 p.put('ring',0,0,.481,5.711,5.711,1.051,bronze,'brass')
 for(let k=0;k<32;k++){
    const a=k*PI/16
    const r=k%4===0?2.28:2.431
    if(k%4===0||lod<2)p.box(r*sin(a),r*cos(a),.468,k%4===0?.104:.049,k%4===0?.421:.187,.115,k%4===0?0xf9d884:ice,'lit',0,-a)
 }
 const m=new Mill(p,{name:'南向航标'},lod)
 for(let i=0;i<8;i++){
    const a=TAU*i/8,l=i%4===0?2.254:i%2===0?1.778:1.296
    const T=[sin(a)*l,cos(a)*l,.671],O=[0,0,.872]
    for(const s of [-1,1]){
       const v=a*s,ref=a+s*PI/4,U=[sin(ref)*.442,cos(ref)*.442,.451]
       const c=i===0?0xff693d:s===1?white:0x78bedf
       const p=m.page(pearl)
       p.tri(O,T,U,c)
       p.tri(O,U,T,c)
    }
 }
 m.put()
 p.rod(0,0,.884,.265,.133,saffron,'lit',PI*.5,0,true)
}
export function mission(b,h,lod){
 const m=new Mill(b,h,lod),w=new Walk(h.outline),entry=w.nearest(...h.entry)
 const Y=27.039
 const curb=m.page(stone),warm=m.page(satin),cool=m.page(pearl),strips=m.page(lit)
 w.profile(curb,[[-.03,-.275],[-.03,.433,gun],[.176,.589,deck],[.172,.775,white],[-.047,.78,ice]])
 cutGlass(m,w,.017,.767,5.071,1,3.471,0x6ec9de,0,w.L,224)
 cutGlass(m,w,.017,5.072,Y,5,2.618,0x428eaf,0,w.L,184)
 w.profile(cool,[[.03,4.786],[1.236,4.797,gun],[1.371,5.224,linen],[1.229,5.441,linen],[.014,5.598,ice]])
 w.panel(strips,1.365,5.068,.069,aqua)
 for(let i=1;i<5;i++){
    const y=5.113+i*4.361
    w.profile(warm,[[0,y-.217],[.307,y-.217,gun],[.308,y+.028,ice],[-.061,y+.028,white]])
 }
 w.profile(warm,[[0,Y-.417],[.746,Y-.347,gun],[.748,Y+.26,linen],[.429,Y+.592,white],[-.081,Y+.592,white]])
 w.panel(strips,.753,Y-.063,.094,cyan)
 w.panel(warm,.368,Y+.58,.358,navy)
 m.cap(w.loop,Y+.594,0x78939e,stone)
 const n=74
 for(let k=0;k<n;k++){
    const s=w.L*(k+.5)/n,r=w.base(b,s,.124)
    if(abs(w.delta(s,entry))<4.66)continue
    const tall=k%5===0,open=abs(w.delta(s,entry))<13.4
    const y=5.581,d=tall?.727:.453
    const tilt=.25*sin(s*.326)
    if(lod===2&&!tall&&k%3===1)continue
    r.box(0,(Y+y)*.5,0,tall?.344:.176,Y-y,d*1.54,open?white:tall?ice:deck,'coat',tilt)
    r.box(.034,(Y+y)*.5,d*.726,.058,Y-y,.089,open?bronze:slate,'metal',tilt)
    if(k%4===0&&lod<2)r.box(.024,(Y+y)*.5,d*.769,.071,Y-y-.272,.048,open?0xffe493:aqua,'lit')
    if(k%2===0){
       r.box(0,2.612,.361,.282,4.494,.617,white,'tile')
       r.box(0,.69,.363,.449,1.293,.927,gun,'stone')
       if(!lod)r.box(-.03,2.386,.673,.084,2.31,.053,bronze,'metal')
    }
 }
 const a=b.at(...[400,0,-472.5,-PI*.5])
 a.box(0,15.91,.426,9.421,20.901,.751,0xebe7dc,'stone')
 for(let i=0;i<14;i++){
    const x=(i-6.5)*.673
    a.box(x,15.941,.829,.116,20.87,.186,0xfbf7ec,'tile')
    if(lod<2)a.box(x+.121,15.924,.828,.041,20.734,.056,0x80a7c2,'paint')
 }
 for(const s of [-1,1]){
    a.box(4.619*s,15.923,1.019,.198,20.978,.582,gun,'metal')
    a.box(4.644*s,15.66,1.317,.057,20.418,.043,0x91f8ff,'lit')
    a.box(3.961*s,2.338,.694,.854,4.951,1.731,linen,'stone')
    a.box(3.982*s,.31,.711,.918,.701,1.797,gun,'stone')
 }
 compass(a.at(0,19.137,.816),lod)
 a.box(0,11.894,1.044,8.513,2.644,.342,gun,'metal')
 letters(a,'白汐海事',0,12.279,1.319,6.477,1.068,white,.096,lod)
 if(lod<2)letters(a,'MARINE OFFICE',0,11.214,1.294,6.128,.482,ice,.061,lod)
 door(a,6.024,0,navy,cyan,4.164,lod)
 a.box(0,4.392,1.594,10.223,.422,3.54,gun,'metal')
 a.box(0,4.418,1.594,10.318,.144,3.614,white,'coat')
 a.box(0,.029,1.188,9.92,.082,3.74,0xd7ddd8,'stone')
 for(let i=0;i<8;i++)a.box((i-3.5)*1.089,4.127,2.259,.851,.129,1.563,0xffe4be,'lit')
 for(const z of [6.74,-6.74])terraceBox(a.at(z,0,1.222),3.412,lod,12+Math.round(z),1.157,.621)
 const canopy=b.at(407,Y+.609,-471.82)
 for(let k=0;k<13;k++){
    const row=canopy.at(0,.035,((k-6)*2.939))
    for(const side of [-1,1]){
       row.box(side*3.082,.157,0,5.986,.149,2.652,gun,'metal',0,-side*.032)
       row.box(side*3.082,.241,0,5.711,.036,2.372,0x215a85,'glass',0,-side*.032)
       if(lod===0)for(const j of [-1,0,1])row.box(side*3.082+1.341*j,.266,0,.044,.042,2.391,0xb1d1d8,'metal',0,-side*.032)
    }
 }
 m.put()
}
const slate=0x5f93b6
export function bureau(t){
 for(const z of [-465.76,-479.24]){
   t.contacts.push({x:398.778,z,y:0,yaw:0,w:1.158,d:3.435,id:'planter',h:.994})
 }
 for(const z of [-476.47,-468.53]){
   t.contacts.push({x:399.31,z,y:0,yaw:0,w:1.819,d:.954,id:'column',h:4.928})
 }
}
export function sailCourt(b,lod){
 const p=sheet(b)
 for(const [x,z,w,d] of [[387.5,-538,18.7,26.76],[388,-522,16,8.34],[384.7,-473.59,22.762,6.774]]){
   p.paint(radiusRect(x,z,w,d,2.743),0xdacdb4,.031,'tile')
   p.stroke(radiusRect(x,z,w-.378,d-.392,2.61),.06,0x786955,.048,true)
   p.stroke(radiusRect(x,z,w-.79,d-.791,2.48),.105,0xf8e383,.041,true)
 }
 const ink=[0xdea853,0xb8864c,0x396c8c]
 function compassRose(x,z,r,turn){
   for(let i=0;i<4;i++)p.strokeArc(x,z,r-i*.116,0,TAU,i===1?.065:.042,i===1?0xffffff:0x455d6d,.051,64)
   p.paint(ellipse(x,z,r*1.81,r*1.81,48),0x426887,.048)
   for(let i=0;i<16;i++){
      const a=i*TAU/16+turn,len=r*(i%2?.316:i%4?.662:.817)
      const q=(t,l)=>[x+l*sin(a+t),z+l*cos(a+t)]
      p.paint([[x,z],q(0,len),q(.421,r*.173)],ink[i%2],.052)
      p.paint([[x,z],q(0,len),q(-.421,r*.173)],linen,.052)
      if(lod===0)p.stripe(...q(0,r*.785),...q(0,r*.848),.047,white,.058)
   }
 }
 compassRose(388.84,-528.116,3.091,.118)
 compassRose(388.824,-473.473,2.693,.291)
 p.flush()
 const walls=[[378.422,-529.938,-.837],[398.43,-528.17,.682],[391.92,-458.173,1.783],[381.991,-453.251,-1.129],[375.245,-483.11,.011]]
 for(const [x,z,yaw]of walls){
    const q=b.at(x,.039,z,yaw)
    terraceBox(q,3.369,lod,204,1.246,.539)
    q.solid(0,0,3.389,1.316,.896,0,'planter')
    for(const d of [-1,1]){
       q.box(1.671*d,.473,0,.191,.93,1.352,baltic,'metal')
       q.box(1.671*d,.94,0,.239,.047,1.364,0xffd793,'lit')
    }
 }
}
