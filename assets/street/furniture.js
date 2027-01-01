// Centred at ground level. Optional posters bind to the host's local campaign.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PI,TAU,drawOnce,decalText as text,foot} from './kit.js'
const defaultPosters={
 board:()=>drawOnce('soda/menu-head',512,96,(g,w,h)=>{
   g.fillStyle='#fff7c9';g.fillRect(0,0,w,h)
   text(g,'SODA   /   24 H',w*.5,h*.5,58,'#167482',w*.9,900,'Arial')
 }),
 streetAd:()=>drawOnce('soda/street-banner',256,416,(g,w,h)=>{
   g.fillStyle='#19465c';g.fillRect(0,0,w,h)
   for(let j=0;j<6;j++){
      g.fillStyle=j%2?'#faf0ca':'#eb914c'
      g.beginPath();g.arc(42+j*34,102+j*38,48,0,TAU);g.fill()
   }
   text(g,'F R E S H',w*.5,h-54,39,'#faf0ca',w*.86,900,'Arial')
 })
}
const ink=0x243449,metal=0x465c6d,rust=0xb67441,silver=0xa9b8c6,cyan=0x59f9ed,amber=0xffac3b
export const shell=new RoundedBoxGeometry(1,1,1,1,.062)
export function bench(b,{shade=0,interact=true,title='坐下休息'}={}){
 const wood=[0xba7951,0x995138,0xd7a979][((shade%3)+3)%3]
 for(const i of [-1,1]){
  const x=.78*i
  b.box(x,.21,0,.09,.41,.4,metal,'metal')
  b.box(x,.044,0,.24,.069,.57,ink,'coat')
  b.line([x,.4,-.2],[x,.97,-.33],.037,metal,'coat',true)
  b.line([x,.44,.208],[x,.65,.14],.023,metal)
  b.line([x,.65,.14],[x,.65,-.239],.023,metal)
  for(const z of [-.18,.18])b.rod(x,.083,z,.035,.027,silver)
 }
 for(let j=0;j<5;j++)b.put(shell,0,.428,-.197+.1*j,2.05,.067,.092,wood,'wood')
 for(let j=0;j<3;j++)b.put(shell,0,.661+.112*j,-.239-j*.021,2.05,.101,.057,wood,'wood',-.18)
 b.box(0,.37,.178,1.9,.023,.018,0xffb877,'neon')
 b.solid(0,0,2,.56,.94,0,'bench')
 if(interact)b.anchor('bench',0,0,-.011,0,{action:'sit',title})
 foot(b,0,0,2.9,1.19)
}
export function bollard(b,{stripe=amber}={}){
 b.rod(0,.041,0,.146,.08,ink,'rubber')
 b.rod(0,.409,0,.069,.801,metal,'metal',0,0,true)
 b.rod(0,.77,0,.076,.134,ink)
 b.rod(0,.723,0,.078,.042,stripe,'lit')
 b.rod(0,.832,0,.069,.012,silver)
 b.solid(0,0,.16,.16,.85,0,'bollard')
 foot(b,0,0,.59,.54)
}
export function guardRail(b,{length=3,paint=0x69949c}={}){
 for(const i of [-1,1]){
  const x=i*(length*.5-.03)
  b.rod(x,.43,0,.057,.864,ink)
  b.rod(x,.066,0,.095,.121,metal,'metal')
  b.rod(x,.812,0,.065,.077,0xffbd45,'lit')
 }
 for(const y of [.195,.698])b.line([-length*.5,y,0],[length*.5,y,0],.024,paint)
 for(let i=0;i<6;i++){
  const x=((i+.5)/6-.5)*length
  b.line([x-.17,.2,0],[x+.17,.68,0],.016,paint)
 }
 b.solid(0,0,length,.106,.79,0,'fence')
}
function menu(){
 return drawOnce('vending/menu',512,600,(g,w,h)=>{
  const colors=['#0e6598','#ea4128','#e4860f','#178967','#942e4c','#eee7dc']
  g.fillStyle='#237f87';g.fillRect(0,0,w,h)
  for(let j=0;j<3;j++){
   const y=200*j,grad=g.createLinearGradient(0,y,0,y+200)
   grad.addColorStop(0,'#8eb3ce');grad.addColorStop(.56,'#fcf8e3');grad.addColorStop(.9,'#647692')
   g.fillStyle=grad;g.fillRect(0,y,w,200)
   for(let i=0;i<7;i++){
    const x=43+71*i,c=colors[(i%4+j*2)%6]
    g.fillStyle='#35334f';g.beginPath();g.ellipse(x,y+141,33,9,0,0,TAU);g.fill()
    g.fillStyle=c;g.beginPath();g.roundRect(x-26,y+31,52,111,9);g.fill()
    g.fillStyle='#c1c4cd';g.fillRect(x-21,y+25,42,8);g.fillRect(x-22,y+137,44,5)
    g.fillStyle='#fffffbbd';g.fillRect(x-21,y+39,7,85)
    g.fillStyle='#1a264942';g.fillRect(x+13,y+34,11,99)
    text(g,['橘','泉','蜜','茶','汐','柠'][(j*2+i)%6],x,y+80,36,c==='#eee7dc'?'#22324b':'#fff',40)
    text(g,'SODA',x,y+113,11,'#fff',37,900,'Arial')
    g.fillStyle='#122541';g.fillRect(x-35,y+149,70,46)
    g.fillStyle='#71ded3';g.fillRect(x-24,y+157,48,4)
    text(g,'¥ '+(3+i%4)+'.00',x,y+178,14,'#effdf8',53)
   }
  }
 },{bright:1.44})
}
export function vending(b,{tint=0x0a9993,title='取一罐汽水'}={},posters=defaultPosters){
 b.put(shell,0,.993,0,1.19,1.89,.745,tint,'paint')
 b.box(0,1.245,.373,1.087,.937,.033,ink,'coat')
 b.plane(0,1.27,.394,1.006,.859,0xffffff,menu())
 b.plane(0,1.817,.379,.94,.157,0xffffff,posters.board('milk'))
 for(const s of [-1,1]){
   b.box(.556*s,1.26,.37,.011,1.03,.009,cyan,'neon')
   b.plane(.603*s,1,0,.58,.979,0xffffff,posters.streetAd(2),s*PI/2)
   b.box(.442*s,.069,0,.12,.134,.54,ink,'rubber')
 }
 b.put(shell,-.137,.363,.372,.766,.301,.036,ink,'rubber')
 b.box(-.137,.356,.396,.703,.2,.021,metal,'coat')
 b.box(-.136,.46,.416,.671,.031,.024,cyan,'neon')
 b.box(.348,.659,.385,.288,.48,.05,ink)
 b.box(.345,.752,.419,.19,.112,.018,0x65f2e5,'lit')
 b.box(.345,.63,.42,.14,.017,.018,silver,'metal')
 b.rod(.341,.531,.414,.05,.052,amber,'lit',PI/2)
 b.box(-.192,.643,.384,.587,.147,.02,silver,'grate')
 b.solid(0,0,1.2,.77,1.96,0,'vending');foot(b,0,0,1.94,1.12)
 b.anchor('vending',0,0,.932,PI,{action:'drink',title})
}
export function streetlight(b,{height=5.42,flag=true,color=0xffd9ad}={},posters=defaultPosters){
 const h=height
 b.rod(0,h*.5,0,.069,h,metal,'metal')
 b.rod(0,.515,0,.104,1.03,ink,'coat')
 b.rod(0,.162,0,.149,.324,ink,'metal')
 b.rod(0,1.018,0,.11,.037,amber,'lit')
 b.line([0,h-.69,0],[0,h+.01,1.28],.045,metal,'coat')
 b.line([0,h,0],[0,h,1.63],.069,ink,'coat',true)
 b.put(shell,0,h-.025,1.63,.447,.162,1.16,ink,'coat')
 b.box(0,h-.113,1.65,.383,.032,1,color,'neon')
 if(flag){
  const x=.372
  for(const dy of [-1.05,-2.08])b.line([0,h+dy,0],[.748,h+dy,0],.022,metal)
  b.plane(x,h-1.57,.019,.604,.968,0xffffff,posters.streetAd(1))
  b.plane(x,h-1.57,-.019,.604,.968,0xffffff,posters.streetAd(1),PI)
 }
 b.solid(0,0,.198,.198,h,0,'lamp')
 foot(b,0,0,.8,.74)
 b.anchor('light',0,h-.35,1.6,0,{color,power:12.5,reach:h*1.762,fixture:'street',tilt:.146})
}
export function bin(b){
 b.put(shell,0,.485,0,.635,.953,.501,metal,'paint');b.put(shell,0,.97,0,.67,.11,.548,ink,'coat')
 b.box(0,.795,.251,.497,.151,.012,ink,'rubber');b.box(0,.693,.262,.502,.023,.012,cyan,'lit')
 b.box(0,.38,.253,.494,.417,.016,0x3a5159,'ribs');b.solid(0,0,.63,.499,1,0,'bin');foot(b,0,0,.884,.772)
}
const lamps={}
function diode(k){
 if(!lamps[k]){lamps[k]=new T.MeshBasicMaterial({color:0x3d3d42});lamps[k].userData.dynamicColor=true}
 return lamps[k]
}
export function signalColors(signal){
 for(const id of ['ns','ew'])for(const [name,c] of [['red',0xff4022],['yellow',0xffcc23],['green',0x26ffab]]){
   const mat=diode(id+name),active=signal[id]===name
   mat.color.set(active?c:0x334151).multiplyScalar(active?4:.44)
 }
}
export function trafficLight(b,{axis='ns'}={}){
 b.rod(0,2.41,0,.075,4.82,ink,'metal')
 b.rod(0,.47,0,.112,.94,metal,'coat')
 b.line([0,4.53,0],[2.7,4.53,0],.062,ink,'coat',true)
 b.line([0,4.116,0],[1.52,4.52,0],.043,metal,'metal')
 b.put(shell,2.03,4.53,.02,1.37,.56,.302,ink,'coat')
 b.put(shell,2.03,4.53,.174,1.28,.463,.018,0x101725,'rubber')
 for(const [i,k] of ['red','yellow','green'].entries()){
  const x=1.616+.417*i
  b.rod(x,4.53,.227,.182,.114,ink,'coat',PI/2,0,true)
  b.rod(x,4.53,.291,.145,.022,0xffffff,diode(axis+k),PI/2,0,true)
  b.box(x,4.69,.33,.342,.028,.212,ink)
 }
 b.box(0,2.04,0,.46,.81,.335,ink,'metal')
 for(let i=0;i<2;i++)b.rod(0,2.234-i*.36,.178,.126,.038,0xffffff,diode(axis+(i?'green':'red')),PI/2,0,true)
 b.solid(0,0,.25,.25,4.8,0,'signal')
 foot(b,0,0,.74,.78)
}

export function catenary(b,from,to,dip=.51,n=9,r=.012,color=0x192939){
 let prev=from
 for(let k=1;k<=n;k++){
  const u=k/n,pt=from.map((v,i)=>v*(1-u)+to[i]*u-(i===1?4*dip*u*(1-u):0))
  b.line(prev,pt,r,color,'solid');prev=pt
 }
}
