import {Matrix4} from 'three'
import {PI} from '../kit.js'
import {coal,corner,cream,brass,steel,teak,soft,pane,plate,rev,light,pendant,half,halves,die,panel,bulb} from '../quarters/craft.js'
import {awning,goods} from '../quarters/tackle.js'
import {identity,stalls} from './labels.js'

const {ink,tint,edge,name,front}=stalls[6]
const lemon=0xffbc33,rose=0xea6432
const cup=rev([[0,0],[.266,0],[.295,.022],[.371,.864],[.399,.892],[.39,.914],[0,.914]],28)
const sleeve=rev([[.305,.182],[.349,.188],[.374,.646],[.349,.676]],28)
const cap=rev([[.412,.873],[.436,.875],[.447,.919],[.445,.942],[.425,.959],[.366,.963],[.353,1.012],[.332,1.026],[0,1.026]],28)
function soda(t,c,close=true){
 t.put(cup,0,0,0,1,1,1,front,'coat')
 t.put(sleeve,0,0,0,1,1,1,c,'coat')
 t.put(cap,0,0,0,1,1,1,ink,'coat')
 t.line([.032,1,0],[.142,1.358,0],.043,rose,'coat')
 t.line([.136,1.351,0],[.349,1.466,0],.043,rose,'coat')
 t.line([.066,1.116,0],[.108,1.249,0],.046,cream,'coat')
 if(!close)return
 for(const side of halves){
    const v=t.at(0,0,0,side>0?0:PI)
    v.rod(0,.417,.353,.17,.026,cream,'coat',half,0,true)
    v.rod(0,.416,.373,.121,.022,tint,'paint',half,0,true)
    v.line([-.064,.431,.395],[-.007,.473,.395],.017,lemon)
    v.line([-.007,.473,.395],[.081,.415,.395],.017,lemon)
 }
 // A fresh citrus wheel on the rim, visible in silhouette from both sides.
 const a=t.at(-.407,.993,.147,.29)
 a.rod(0,0,0,.237,.057,lemon,'coat',half,0,true)
 a.rod(0,0,0,.212,.066,front,'coat',half,0,true)
 a.rod(0,0,0,.188,.076,edge,'coat',half,0,true)
 for(let j=0;j<4;j++)a.box(0,0,0,.017,.391,.079,front,'paint',0,j*PI/4)
}
function roundPlan(key,w,d,r){
 const v=[]
 for(let i=0;i<4;i++){
    const dx=i===0||i===3?1:-1,dy=i<2?1:-1
    for(let k=0;k<=7;k++){
       const a=(i+k/7)*half
       v.push([dx*(w*.5-r)+Math.cos(a)*r,dy*(d*.5-r)+Math.sin(a)*r])
    }
 }
 return panel('海盐冰室/'+key,v)
}
const canopy=roundPlan('遮檐',5.976,3.95,.759),counter=roundPlan('吧台',5.09,3.206,.497)
function chiller(b,lod){
 b.put(corner,0,.184,0,1.026,.364,.572,ink,'coat')
 b.put(soft,0,.362,0,1.044,.094,.56,steel,'metal')
 b.put(corner,0,.053,.291,1.016,.087,.297,steel,'metal')
 for(let k=0;k<3;k++){
    const q=b.at((k-1)*.321,.4,0)
    q.put(soft,0,.224,0,.304,.466,.454,[0xb2cb63,0xff9435,0xfcbe79][k],'coat')
    q.put(soft,0,.455,0,.318,.084,.466,ink,'coat')
    q.rod(0,.509,0,.052,.079,brass,'metal')
    q.box(0,.038,.222,.077,.11,.176,coal,'solid')
    q.rod(0,-.054,.299,.031,.115,brass,'brass')
    if(lod)continue
    q.rod(0,.229,.23,.066,.016,cream,'paint',half,0,true)
    q.rod(0,.037,.319,.047,.056,rose,'coat',half)
    q.box(0,-.292,.294,.216,.014,.185,coal,'grate')
    for(let j=0;j<5;j++)q.box(-.069,.121+.049*j,.232,j===4?.069:.044,.01,.012,front,'paint')
 }
}

function ticket(p){
 p.put(soft,0,.062,0,.291,.116,.249,ink,'coat')
 p.put(corner,0,.217,0,.277,.314,.129,front,'coat',-.29)
 p.put(corner,0,.218,.069,.237,.219,.02,coal,'glass',-.29)
 p.box(0,.246,.08,.143,.011,.015,0x9ce5bf,'lit')
 p.box(0,.189,.097,.088,.021,.015,edge,'lit')
 p.rod(0,.123,.117,.019,.026,0xa1d5cd,'paint',half)
}
function business(p,lod){
 // Tiled backsplash and a lit niche behind the pair of bar taps.
 p.box(0,1.651,-1.472,4.382,1.667,.11,0xffddad,'tile')
 p.box(0,.98,-.992,4.38,.117,.918,teak,'wood')
 p.box(0,1.16,-1.375,4.326,.141,.054,ink,'metal')
 for(const s of halves){
    const h=p.at(s*1.56,0,-1.266)
    for(let i=0;i<3;i++){
       const y=1.114+i*.402
       h.box(0,y,0,1.147,.067,.392,teak,'wood')
       h.box(0,y-.027,.133,1.117,.031,.057,0xffcd98,'lit')
       goods(h.at(0,y+.035,.063),{w:1.035,n:i===0?5:7,key:i===0?'citrus':'shoal',seed:108+i+s,lod})
    }
    h.box(s*.57,1.672,0,.054,1.647,.31,ink,'coat')
    pendant(p,s*1.329,2.69,.917,.296,rose,.841,lod)
 }
 chiller(p.at(-.291,1.049,-.938),lod)
 plate(p,.661,1.85,-1.372,.547,.801,identity(6,'poster'),ink,ink,.018)
 const o=p.at(1.451,1.011,1.295,-.102)
 o.put(soft,0,.113,0,1.01,.19,.521,ink,'coat')
 o.box(0,.199,0,.972,.073,.512,steel,'metal')
 for(const side of halves)o.box(side*.465,.444,0,.038,.489,.49,cream,'metal')
 o.put(corner,0,.695,0,1.009,.104,.524,front,'paint')
 o.plane(0,.442,.247,.906,.438,0xbbe9ef,pane)
 if(!lod){
    for(let j=0;j<4;j++){
       const t=o.at((j-1.5)*.215,.237,.063,.346*j)
       t.xf.scale({x:.217,y:.221,z:.217})
       soda(t,[lemon,0xd8663e,0x70a04f,tint][j],false)
    }
    ticket(p.at(-1.023,1.029,1.531,.239))
    for(let j=0;j<3;j++){
       const t=p.at(.284+j*.178,1.024,1.422+.089*Math.sin(j*2.7),j*.58)
       t.xf.scale({x:.177,y:.189,z:.177})
       soda(t,j===1?edge:tint,false)
    }
    const r=p.at(-1.751,1.035,1.573,.152)
    r.box(0,.292,0,.049,.621,.081,teak,'wood')
    r.box(0,.018,0,.537,.048,.284,ink,'coat')
    plate(r,0,.395,.063,.527,.654,identity(6,'menu'),brass,cream,.021)
 }
}
export function sodaKiosk(b,lod){
 const band=(g,y,h,w,d,c,mat='coat')=>b.put(g,0,y,0,w,d,h,c,mat,-half)
 // Round corners with two nested footprints rather than a large invisible railing.
 b.solid(0,0,4.871,2.769,2.885,0,'bay.ice')
 b.solid(0,0,4.299,3.303,2.885,0,'bay.ice')
 b.anchor('soda',-.156,0,2.318,PI,{action:'drink',title:'晴浪冰室 · 海盐苏打',vendor:name,product:'海盐苏打'})
 light(b,0,2.664,.947,0xffcd90,12.49,3.044,4.462)
 light(b,0,3.362,2.077,0xffdb96,6.45,2.889,3.737,'sign')
 band(counter,.473,.928,1,1,tint)
 band(counter,.096,.162,1.016,1.023,ink,'metal')
 band(counter,.934,.153,1.043,1.091,front,'stone')
 b.box(0,1.692,-1.541,4.57,1.942,.128,ink,'tile')
 for(const s of halves){
    b.box(2.422*s,1.746,-.769,.142,1.748,1.089,ink,'paint')
    b.rod(2.079*s,1.8,1.34,.118,1.821,front,'coat',0,0,true)
    b.rod(2.266*s,1.81,-1.23,.228,1.823,tint,'coat',0,0,true)
    b.box(s*2.42,1.785,.542,.063,1.652,1.586,0x4c858a,lod===2?'glass':pane)
 }
 band(canopy,2.689,.229,.981,.969,lemon)
 band(canopy,3.178,.833,1,1,ink)
 band(canopy,3.647,.146,1.018,1.025,front)
 band(canopy,3.748,.12,.953,.912,tint,'metal')
 const a=b.at(1.158,3.874,-.033,.426)
 a.rod(0,-.039,0,.727,.164,ink,'metal',0,0,true)
 a.rod(0,.092,0,.616,.104,lemon,'paint',0,0,true)
 // Oversized enamel soda sculpture, tilted on a small plinth.
 const m=a.at(0,.143,.021)
 m.xf.multiply(new Matrix4().makeRotationZ(-.151))
 m.xf.scale({x:1.322,y:1.309,z:1.322})
 soda(m,edge,lod<2)
 if(lod===2){
    b.box(0,1.704,.014,4.371,1.551,2.207,0x204051,'glass')
    b.box(0,3.202,1.985,3.093,.517,.064,cream,'paint')
    return
 }
 band(counter,.167,.043,1.025,1.038,brass,'brass')
 band(counter,.87,.048,1.024,1.045,ink,'metal')
 band(canopy,2.824,.041,1.012,1.014,lemon,bulb)
 band(canopy,3.55,.057,1.017,1.019,edge,'paint')
 band(canopy,3.759,.031,.957,.924,brass,'brass')
 for(const s of halves){
    const t=b.at(2.55*s,0,.027,s*half)
    plate(t,0,3.206,.503,2.211,.56,identity(6),brass,ink,.012)
    t.box(.876*s,1.744,-.107,.162,1.606,.176,tint,'coat')
    t.box(-.323*s,1.741,-.123,.043,1.505,.083,ink,'metal')
    t.box(0,2.411,-.107,2.424,.095,.073,ink,'metal')
    t.box(0,.531,.024,2.133,.051,.066,front,'paint')
    plate(t,.883*s,1.722,.006,.673,1.031,identity(6,'poster',s>0?1:0),brass,ink,.017)
    b.rod(2.079*s,1.076,1.34,.143,.157,brass,'brass',0,0,true)
    b.rod(2.079*s,2.544,1.34,.153,.108,brass,'brass')
    b.box(1.893*s,3.187,1.992,.448,.05,.067,lemon,bulb)
    b.box(1.893*s,3.079,1.992,.214,.037,.067,edge,'paint')
    b.box(1.893*s,3.295,1.992,.214,.037,.067,edge,'paint')
    if(!lod)for(let j=0;j<9;j++)b.box(s*(.893+.139*j),.503,1.612,.046,.528,.019,front,'paint')
 }
 if(!lod)die(b,name,0,3.186,2.016,2.838,.581,front,.119)
 else b.plane(0,3.188,2.05,2.879,.666,0xffffff,identity(6,'word'))
 awning(b.at(0,0,1.475),4.658,2.313,.839,edge,lod,13,front)
 plate(b,0,.535,1.629,1.547,.414,identity(6),brass,ink,.019)
 const back=b.at(0,0,-1.656,PI)
 plate(back,0,3.186,.347,2.561,.64,identity(6),ink,ink,.016)
 plate(back,.957,1.763,.001,1.271,1.457,identity(6,'menu'),brass,ink,.03)
 plate(back,-.812,1.761,0,.976,1.432,identity(6,'poster'),brass,ink,.029)
 business(b,lod)
}
