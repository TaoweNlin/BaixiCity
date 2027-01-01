import {shrub} from './shrubs.js'
import {PI,TAU} from '../../library/kit.js'
import {bench} from '../../library/street.js'
import {Mill,Walk,white,navy,orange,bronze,pearl,satin,stone,lit,aqua,membrane,tube} from '../heart/form.js'
import {cutGlass,door,letters,displaySurface} from '../heart/retail.js'
import {radiusRect,sheet,ellipse} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {terraceBox} from '../north/podium.js'
import {pipe} from '../north/loft.js'
import {storeRack,sailWing,lifebuoy} from './boards.js'
const {sin,cos,abs,pow}=Math
const ivory=0xfff7dc,teal=0x008fa5,ice=0x9dffff,ink=0x152c4c,warm=0xffc54f,azure=0x167cc8,oat=0xdaad70
const surf=(m,k,t)=>{
 const x=-12.297+24.594*t
 const s=sin(t*PI)
 const l=2.121+.952*s+.462*cos(TAU*t*2-.6)
 const y=4.242+.197*cos(TAU*t+.93)+1.31*pow(abs(2*t-1),4)
 return [x,y+k*(.034+.467*cos(TAU*t*2))-.262*sin(k*PI),4.888+l*k]
}
function brow(m){
 const {b,lod}=m
 const n=lod===2?24:60
 const canvas=m.page(membrane)
 for(let i=0;i<n;i++){
    const a=i/n,t=(i+1)/n,band=i%(n/3)
    const c=(i%10===1||i%10===0)?ivory:i%10===2?warm:i%10===3?0xff9d20:0xff6238
    const at=k=>surf(m,k,a)
    for(let j=0;j<5;j++){
       const h=j/5,g=(j+1)/5
       const p=at(h),q=at(g),r=surf(m,g,t),s=surf(m,h,t)
       canvas.quad(p,q,r,s,c)
       canvas.quad(s,r,q,p,c)
    }
    if(i%(lod===2?3:5)===0)pipe(m,at,.068,navy,satin,8,6)
 }
 pipe(m,t=>surf(m,1,t),.107,ivory,pearl,n,8)
 pipe(m,t=>{const [x,y,z]=surf(m,.95,t);return [x,y-.08,z]},.062,0xffcf7c,lit,n,6)
 for(const t of [.083,.271,.752,.916]){
    const [x,y,z]=surf(m,.892,t)
    b.rod(x,(y-.089)*.5,z,.083,y-.122,white,'metal',0,0,true)
    b.rod(x,.37,z,.14,.738,navy,'metal',0,0,true)
    b.line([x,y-.84,z],surf(m,.145,t),.064,white,'metal')
    b.solid(x,z,.249,.249,y-.08,0,'club.stay')
    b.anchor('light',x,y-.39,z,0,{fixture:'canopy',color:0xffcd83,reach:5.21,power:7.66})
 }
}
function emblem(b,lod,side=1){
 b.rod(0,0,0,1.071,.191,white,'coat',PI*.5,0,true)
 b.rod(0,0,.105,.94,.043,0x167aca,'paint',PI*.5,0,true)
 b.rod(.289,.342,.148,.311,.031,warm,'lit',PI*.5,0,true)
 const m=new Mill(b,{name:'浪形珐琅徽记'},lod)
 for(let k=0;k<3;k++){
   const edge=t=>[-.787+1.558*t,.226*cos(4.89*t+.213)+.131-k*.219,.216]
   pipe(m,edge,.084-k*.013,k===0?white:k===1?aqua:ice,k===1?lit:pearl,18,7)
 }
 m.put()
}
function plinth(m){
 const {b,lod}=m
 const w=new Walk(radiusRect(0,-.376,18.711,10.741,1.712,7))
 cutGlass(m,w,.012,.177,4.539,1,2.199,0x4886c7,0,w.L,445)
 const alu=m.page(satin)
 w.profile(alu,[[0,-.218],[.1,-.18,ink],[.147,.268,teal],[.041,.347,white]])
 w.profile(alu,[[0,3.817],[.357,3.928,teal],[.497,4.139,white],[.165,4.518,white]])
 for(let j=0;j<24;j++){
    const t=(j+.478)*w.L/24
    const p=w.base(b,t,.054)
    p.box(0,2,0,.064,3.73,.108,navy,'metal')
 }
 b.solid(0,-.376,18.38,10.41,4.558,-.03,'club')
 const upper=new Walk(radiusRect(-.513,-.826,19.368,10.43,3.146,9))
 upper.profile(m.page(pearl),[[-.24,4.063],[1.251,4.094,navy],[1.489,4.22,white],[1.463,4.678,white],[1.163,4.814,salt],[.012,4.843,teal]])
 m.cap(upper.offset(1.431),4.206,0x55858b,satin,true)
 upper.panel(m.page(lit),1.494,4.366,.076,aqua)
 upper.panel(alu,1.512,4.541,.057,0x437a85)
 cutGlass(m,upper,.008,4.721,8.479,1,2.114,0x5eafd2,0,upper.L,189)
 upper.profile(m.page(pearl),[[.014,8.341],[1.182,8.368,navy],[1.406,8.456,white],[1.366,8.753,salt],[.871,9.038,white],[-.421,9.058,teal]])
 m.cap(upper.offset(.771),8.84,0x538294,stone)
 upper.panel(m.page(tube),1.369,8.515,.076,ice)
 upper.panel(alu,.94,8.889,.186,white)
 b.solid(-.513,-.826,19.52,10.51,4.396,4.467,'club.upper')
 const step=upper.L/52
 for(let i=0;i<52;i++){
    const p=upper.base(b,(i+.5)*step,.121)
    if(i%2===0)p.box(0,6.511,0,.089,3.803,.188,white,'metal')
    if(lod!==2&&i%2===1)p.box(0,6.501,.174,.068,3.637,.319,oat,'wood',.438)
    if(i%4===0&&lod<2){
       const r=upper.base(b,(i+.5)*step,.739,4.759)
       const L=step*3.916
       r.box(0,.167,0,L,.384,.619,salt,'stone')
       r.box(0,.324,.014,L+.077,.063,.662,ink,'metal')
       const n=6
       for(let j=0;j<n;j++)shrub(r,L*((j+.5)/n-.5),.337,.06,747+j+3*i,lod,.471)
    }
 }
 const logo=b.at(.046,6.869,5.259)
 logo.box(0,0,0,11.282,2.08,.277,navy,'metal')
 logo.box(0,.947,.143,11.333,.106,.216,orange,'coat')
 logo.box(0,-.997,.129,11.28,.084,.253,0x54dbec,'lit')
 letters(logo,'白浪桨板会馆',1,.226,.249,7.648,.899,white,.124,lod)
 if(lod<2)letters(logo,'WHITEWAVE   /   PADDLE CLUB',1,-.547,.243,7.703,.295,ice,.063,lod)
 emblem(logo.at(-4.305,.004,.211),lod)
 const entry=b.at(.603,0,5.061)
 door(entry,3.456,.024,navy,ice,3.391,lod)
 waypanel(entry,'前台接待','CLUBHOUSE   /   OFFICE',2.899,.526,3.625,.295,3,'01')
 const back=b.at(-.877,0,-5.801,PI)
 door(back,2.776,.014,navy,ice,3.374,lod)
 waypanel(back,'更衣室','LOCKER  ROOMS',2.56,.564,3.533,.147,2,'02')
 const fin=b.at(9.351,0,-.321,PI*.5)
 for(let i=-7;i<=7;i++)fin.box(i*.487,2.062,.115,.117,3.614,.337,i%2?bronze:oat,'wood',.417)
 if(lod<2){
    lifebuoy(fin.at(-1.411,2.243,.549),1.387)
    waypanel(fin.at(.765,0,.511),'风浪预报','WIND  /  4.3 m/s',2.29,.754,2.301,.027,0)
 }
}
const salt=0xe8eeeb
function patio(m){
 const {b,lod}=m
 const st=sheet(b)
 st.paint(radiusRect(0,6.986,24.9,5.631,1.632),0xcb9558,.031,'wood')
 st.paint(radiusRect(.256,6.763,24.125,5.21,1.33),0xf0cfa4,.036,'wood')
 st.stroke(radiusRect(.256,6.763,24.125,5.21,1.33),.109,white,.042,true)
 if(lod<2)for(let i=-23;i<=23;i++)st.stripe(i*.472,5.047,i*.472,9.254,.016,0x965c49,.04,'wood')
 st.flush()
 storeRack(b.at(5.56,.049,5.082),lod,[4,2,0,1,2])
 storeRack(b.at(-5.286,.049,5.082),lod,[2,3,1,4])
 const x=-10.31,z=2.737
 sailWing(b.at(x,.012,z,-.406),lod,10.137,3.082,-1,0xe53057)
 b.solid(-10.84,2.103,1.21,1.09,6.58,0,'club.sail')
 if(lod<2){
    lifebuoy(b.at(-2.338,1.937,5.166),.951)
    lifebuoy(b.at(-2.338,2.976,5.166),.856,azure)
    for(let k=0;k<3;k++){
       const p=b.at(8.36+k*.206,0,5.661)
       p.rod(0,1.203,0,.043,2.352,navy,'metal')
       p.box(0,2.447,0,.163,.104,.067,white,'rubber')
       p.put('frond',0,.459,.05,.189,.62,.122,k===1?warm:teal,'coat',.175,0,.136)
    }
 }
 for(const s of [-1,1]){
    const p=b.at(9.411*s,.047,6.406,-s*.238)
    bench(p,{shade:2})
    const q=b.at(10.66*s,.018,-2.552,PI*.5*s)
    terraceBox(q,4.6,lod,100+s,.944,.631,salt)
    q.solid(0,0,4.637,.982,.927,0,'pot')
 }
 // Two rows of framed collectors in the lee of the head-high parapet.
 for(const k of [-1,1]){
    const row=b.at(-.627,8.91,-.866+2.454*k)
    for(let j=-3;j<=3;j++){
       const p=row.at(j*2.25,0,0)
       p.box(0,.211,0,2.215,.131,2.226,white,'metal',0,0,.063)
       p.box(0,.296,0,2.089,.066,2.172,0x134475,'glass',0,0,.063)
       if(lod<2)for(let i=-3;i<=3;i++){
          p.box(i*.291,.342,0,.018,.019,2.123,0x72afcc,'paint',0,0,.063)
          p.box(0,.343-i*.018,i*.287,2.091,.017,.018,0x73aac8,'paint')
       }
    }
    row.solid(0,0,15.717,2.3,.408,-.053,'solar')
 }
}
export function club(b,lod){
 const m=new Mill(b,{name:'白浪桨板会馆'},lod)
 plinth(m)
 brow(m)
 patio(m)
 m.put()
}
