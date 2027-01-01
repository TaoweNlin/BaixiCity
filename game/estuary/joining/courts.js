// A family of compact shade, refreshment and rain gardens. These sit on
// the wider parts of the footpaths where a full building would block views.
import {PI,TAU,seeded} from '../../library/kit.js'
import {bench,vending} from '../../library/street.js'
import {sodaKiosk} from '../../library/coast/soda.js'
import {Mill,Walk,white,navy,bronze,pearl,satin,lit,aqua,stone,membrane,orange,tube} from '../heart/form.js'
import {letters} from '../heart/retail.js'
import {Water,basin,surface} from '../heart/hydraulics.js'
import {sheet,ellipse,radiusRect} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {shrub} from './shrubs.js'
import {pipe} from '../north/loft.js'
import {lifebuoy} from './boards.js'
const {cos,sin,pow,abs}=Math
const tea=0x2a7365,ink=0x113652,coral=0xff694f,cloud=0xfff2de,gold=0xffc85e,harbor=0x167584
function pod(b,lod,L,shade){
 const m=new Mill(b,{name:'月牙花槽'},lod),loop=radiusRect(0,0,L,.941,.418,5)
 const w=new Walk(loop)
 w.profile(m.page(stone),[[-.12,-.072],[-.11,.123,ink],[.016,.414,cloud],[0,.557,white],[-.112,.561,white]])
 w.panel(m.page(satin),.017,.406,.083,bronze)
 m.cap(w.loop,.537,0x403930,stone)
 b.solid(0,0,L,.937,.751,0,'planter')
 for(let i=0;i<5;i++)shrub(b,L*(i-2)*.173,.553,0,shade+19*i,lod,.545)
 m.put()
}
// Cantilever in two curved halves. The lifted tip casts a different
// shadow over the seat from the hem of a conventional circular parasol.
function wing(m,side,length,offset,color){
 const g=m.page(membrane)
 const n=m.lod===2?8:16
 const point=(t,k)=>{
    const edge=sin(PI*t)**.726
    return [side*(t*length+.037),3.441+.543*t-.657*edge+.472*k*k*edge+offset+.077*sin(k*PI*2)*edge,1.774*k*edge+.61*t*side]
 }
 for(let i=0;i<n;i++)for(let k=-4;k<4;k++){
   const s=i/n,e=(i+1)/n
   const p=point(s,k/4),q=point(e,k/4),a=point(e,(k+1)/4),c=point(s,(k+1)/4)
   const tint=k===-4||k===3?cloud:k%2?color:side>0?0x38c68f:gold
   g.quad(p,q,a,c,tint);g.quad(c,a,q,p,tint)
 }
 for(const k of [-1,0,1])pipe(m,t=>point(t,k),k===0?.096:.054,k===0?bronze:white,satin,n,6)
 for(const h of [.22,.448,.676,.843]){
    if(m.lod===2&&h>.61)continue
    pipe(m,k=>point(h,2*k-1),.026,0xf4d790,satin,10,5)
 }
 pipe(m,t=>point(t,-.933),.037,0xffd593,lit,n,6)
 m.pipe([0,1.547,-.37],point(.407,0),.073,white,satin,7)
}
function leafStop(b,lod,kind){
 const m=new Mill(b,{name:'双叶休憩站'},lod)
 const cap=b.at(0,0,-.221)
 cap.rod(0,1.73,0,.147,3.493,ink,'metal',0,0,true)
 cap.rod(0,.318,0,.341,.642,white,'stone',0,0,true)
 cap.solid(0,0,.467,.467,3.711,0,'canopy')
 for(const side of [-1,1]){
    wing(m,side,side===1?4.44:3.72,side*.114,side===1?0x169983:kind==='hill'?0x76ac42:coral)
    bench(b.at(1.817*side,.016,.476+.227*side,-.141),{shade:kind==='hill'?1:2})
 }
 waypanel(b,kind==='hill'?'涌泉公园':'潮音小径',kind==='hill'?'SPRING GARDEN':'MURMUR WALK',2.362,.582,2.361,.216,4,kind==='hill'?'W':'E')
 pod(b.at(-1.417,0,-1.183),lod,3.708,31)
 if(kind==='cool'){
   vending(b.at(1.583,0,-1.14,PI),{tint:harbor})
   vending(b.at(2.858,0,-1.14,PI),{tint:coral})
 }
 cap.anchor('light',0,2.816,1.096,PI,{fixture:'canopy',color:0xffda9e,power:5.879,reach:4.996})
 m.put()
}
export function cool(b,lod){leafStop(b,lod,'cool')}
export function hills(b,lod){leafStop(b,lod,'hill')}
export function soda(b,lod){
 sodaKiosk(b,lod)
 const pad=sheet(b)
 pad.strokeArc(0,0,3.712,.365,PI-.365,.166,0x2ea6b3,.023)
 pad.strokeArc(0,0,4.052,.274,PI-.274,.067,0xf58247,.024)
 pad.flush()
 if(lod<2)lifebuoy(b.at(2.455,1.667,-.878,PI*.5),.846,coral)
 pod(b.at(-3.274,0,-.224,-PI*.5),lod,2.967,669)
 pod(b.at(3.374,0,-.224,PI*.5),lod,3.16,148)
}
export function drizzle(b,lod){
 const m=new Mill(b,{name:'雨庭'},lod),water=new Water(m,83)
 const ring=new Walk(ellipse(0,0,7.74,7.74,lod===2?38:70))
 basin(m,ring,3.871,3.871)
 b.rod(0,.473,0,.817,.537,0x216d98,'stone',0,0,true)
 b.rod(0,.718,0,.852,.108,bronze,'brass',0,0,true)
 b.rod(0,.796,0,.731,.052,white,'lit',0,0,true)
 b.solid(0,0,2.053,2.053,6.221,.089,'drip')
 const n=lod===2?29:74
 for(let i=0;i<3;i++){
    const a=TAU*i/3
    const section=(t,k)=>{
       const v=t*PI,d=a+2.734*t-.207*k*pow(sin(v),.81)
       const r=.071+(2.717-1.926*t)*sin(v)**.777
       return [r*cos(d),.794+t*5.711+.162*k*sin(v),r*sin(d)]
    }
    const g=m.page(satin)
    for(let j=0;j<n;j++){
       const u=j/n,v=(j+1)/n
       for(const k of [-1,1]){
          const A=section(u,0),B=section(v,0),C=section(v,k),D=section(u,k)
          const tint=k===-1?0x056894:0x469ebd
          g.quad(A,B,C,D,tint);g.quad(D,C,B,A,i===1?white:tint)
       }
    }
    for(const k of [-1,1])pipe(m,t=>section(t,k),.056,k>0?bronze:aqua,k>0?satin:lit,n,6)
    const P=section(.46,0)
    const src=[P[0],P[1]+.082,P[2]]
    water.stream(src,[P[0]*1.366,surface,P[2]*1.366],.25,.044)
 }
 b.put('globe',0,3.281,0,1.081,1.473,1.081,0xa9f8ff,'glass')
 for(let j=0;j<12;j++){
    const a=j*TAU/12
    const src=[cos(a)*2.824,surface+.102,sin(a)*2.824],target=[cos(a+.369)*1.656,surface,sin(a+.369)*1.656]
    water.nozzle(src)
    water.stream(src,target,.387+(.481+.471*cos(3*a)),.046)
 }
 b.anchor('light',0,2.06,0,0,{fixture:'canopy',color:0x56dfff,power:7.53,reach:4.637})
 m.put()
}
export function waymark(b,lod){
 const m=new Mill(b,{name:'白翼指路标'},lod)
 const l=new Walk(radiusRect(0,0,2.092,2.153,.617))
 l.profile(m.page(stone),[[0,-.142],[0,.217,ink],[-.218,.317,white],[-.338,.862,white]])
 b.rod(0,2.816,0,.283,5.641,0x163961,'metal',0,0,true)
 b.solid(0,0,1.899,2.018,5.722,0,'sign')
 for(let j=0;j<3;j++){
    const p=b.at(0,4.336-.715*j,0,[.194,-.423,-1.919][j])
    const c=[0x187986,0xd15432,0x2f6da0][j]
    p.box(1.304,0,0,3.771,.618,.191,c,'coat')
    p.box(1.327,-.318,0,3.721,.044,.204,aqua,'lit')
    if(lod!==2)for(const k of [-1,1]){
       const q=p.at(1.36,0,k*.111,k===1?0:PI)
       letters(q,['白翼花廊','旧港船坞','白鹭北岸'][j],.261*k,0,.021,2.197,.431,white,.048,lod)
       for(const r of [-1,1])q.line([k*1.312,.171*r,.088],[1.587*k,0,.088],.039,white,'lit')
    }
 }
 for(let i=0;i<4;i++){
    const p=b.at(0,0,0,i*PI*.5)
    p.rod(0,5.251,.231,.604,.397,cloud,'coat',PI*.5,0,true)
    p.rod(0,5.251,.467,.518,.104,ink,'metal',PI*.5,0,true)
    if(lod<2){
       for(let j=0;j<12;j++)p.at(0,5.251,.539).box(.425*sin(j*PI/6),.425*cos(j*PI/6),0,.035,.067,.035,white,'lit',0,-j*PI/6)
       p.line([-.3,5.248,.552],[0,5.251,.552],.032,gold,'lit')
       p.line([0,5.251,.552],[.112,5.481,.552],.035,aqua,'lit')
    }
 }
 b.rod(0,5.883,0,.537,.097,bronze,'brass')
 b.put('globe',0,6.072,0,.366,.368,.366,white,'lit')
 pod(b.at(-3.547,0,-1.245,-.723),lod,3.411,7337)
 m.put()
}
