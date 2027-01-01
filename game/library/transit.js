// A station is a reusable elevated platform with boarding and lift sockets.
// All coordinates are relative to track centre at grade. The car runs East / West.
import {PI,foot,drawOnce,decalText as text} from './kit.js'
import {sign,streetAd} from './signals.js'
import {catenary} from './street.js'
const metal=0x657f90,paper=0xc8d6db,ink=0x1c3149,green=0x157776,cyan=0x4ef9ee,gold=0xffbb39
export const stops={A:'霓湾西环',B:'海风商街'}
export function guide(id,platform=false){
 return drawOnce('metro/'+id+platform,768,160,(g,w,h)=>{
  g.fillStyle=platform?'#f7f7e9':'#152639';g.fillRect(0,0,w,h)
  const c=platform?'#142731':'#fbfbfc',ink=platform?'#0b846e':'#56efdd'
  g.fillStyle=ink;g.fillRect(0,0,145,h);g.fillRect(0,143,w,17)
  text(g,id==='A'?'01':'02',74,79,87,platform?'#fff':'#102a3b',126,950,'Arial')
  text(g,stops[id],367,57,77,c,356)
  text(g,id==='A'?'NEON BAY WEST':'BAY WALK',367,116,24,ink,340,800,'Arial')
  g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.moveTo(586,19);g.lineTo(586,128);g.stroke()
  text(g,platform?'出站':'上行',678,45,35,c,136)
  text(g,platform?'↓':'↑',676,96,61,ink,115,900,'Arial')
 },{bright:1.22})
}
export function track(b,{length=156,railHeight=7.4}={}){
 const h=railHeight,N=Math.round(length/2)
 b.box(0,h-.754,0,length,1.079,3.58,0x6d7c89,'concrete')
 b.box(0,h-1.312,0,length,.27,2.24,metal,'ribs')
 b.box(0,h-.35,0,length,.284,3.84,ink,'metal')
 b.solid(0,0,length,3.84,1.4,h-1.47,'track')
 for(const s of [-1,1]){
  b.box(0,h-.095,s*.786,length,.19,.104,silver(),'metal')
  b.box(0,h-.17,s*1.735,length,.39,.08,metal,'metal')
  b.box(0,h-.562,s*1.855,length,.038,.115,cyan,'neon')
  b.box(0,h-1.22,s*1.796,length,.047,.071,gold,'lit')
  b.line([-length/2,h-1.45,s*.77],[length/2,h-1.45,s*.77],.074,ink)
 }
 for(let i=0;i<N;i++){
  const x=length*((i+.5)/N-.5)
  b.box(x,h-.184,0,.22,.083,2.8,0x655b55,'wood')
  for(const s of [-1,1])b.box(x,h-.848,1.811*s,.13,.91,.112,ink,'metal')
 }
 for(let k=-5;k<=5;k++){
  if(!k)continue
  const x=Math.sign(k)*(8+(Math.abs(k)-1)*14)
  const p=b.at(x,0,0)
  p.box(0,2.59,0,1.24,5.27,1.27,0x98a5a6,'concrete')
  p.box(0,.35,0,1.59,.7,1.58,ink,'concrete')
  p.box(0,5.72,0,1.48,.63,3.22,metal,'paint')
  p.box(0,6.095,0,1.64,.147,3.5,ink,'metal')
  for(const j of [-1,1]){
   p.line([0,4.51,j*.36],[0,5.72,j*1.49],.297,paper,'concrete',true)
   p.box(0,2.35,j*.654,.89,3.18,.08,ink,'ribs')
   p.box(-.4,2.38,j*.703,.047,3.04,.016,cyan,'neon')
   p.plane(0,1.92,j*.713,.73,1.115,0xffffff,streetAd(k&1?1:2),j>0?0:PI)
  }
  p.solid(0,0,1.63,1.62,6,0,'bridge.pier');foot(p,0,0,3.2,3.2)
 }
}
const silver=()=>0xafbac4
export function station(b,{id='A'}={}){
 const h=8.35,p=b.at(0,h,-1.48),color=id==='A'?cyan:gold
 // Clear deck width 4.46m, height 3.28m
 p.box(0,-.214,-2.23,20,.428,4.46,0xa2adb7,'stone')
 p.box(0,-.565,-2.32,20,.44,4.28,ink,'metal')
 p.box(0,-.248,-.041,20,.373,.098,metal,'metal')
 p.box(0,-.098,-.009,20,.087,.019,color,'neon')
 p.box(0,.006,-.294,19.97,.012,.281,0xf5bd3e,'tactile')
 p.box(0,.012,-.074,19.97,.022,.092,0xfff5e2,'lit')
 // Movement on the platform is constrained in the traveller controller.
 p.solid(0,-2.23,20,4.46,.8,-.8,'platform')
 p.box(0,3.3,-2.067,20.52,.258,5.06,ink,'ribs')
 p.box(0,3.452,-2.067,20.69,.123,5.16,green,'coat')
 p.box(0,3.361,.49,20.51,.132,.082,color,'neon')
 p.box(0,3.131,-2.87,20.29,.045,.269,0xfff2ce,'neon')
 p.box(0,3.131,-.63,20.29,.045,.169,0xbcffff,'neon')
 p.solid(0,-2.067,20.52,5.06,.41,3.17,'station.roof')
 p.box(0,.543,-4.39,20,1.08,.14,ink,'ribs')
 p.box(0,1.108,-4.38,20,.064,.17,silver(),'metal')
 p.solid(0,-4.39,20,.14,3,0,'station.wall')
 for(const j of [-1,1]){
  p.box(j*9.94,.515,-2.12,.123,1.03,4.25,metal,'metal')
  p.box(j*9.94,1.082,-2.12,.14,.045,4.25,green,'coat')
  p.solid(j*9.94,-2.12,.123,4.25,2,0,'station.rail')
  const x=j*3.8
  for(const side of [-1,1])p.box(x+side*.875,.013,-.67,.056,.016,.76,gold,'lit')
  p.anchor('board',x,0,-.896,0,{stop:id,action:'board',title:'搭乘电车',offset:x})
 }
 for(let i=0;i<7;i++){
  const x=(i-3)*3.241
  p.box(x,1.59,-4.28,.189,3.18,.18,metal,'metal')
  p.line([x,1.46,-4.28],[x,3.21,-2.39],.099,metal,'coat',true)
  p.box(x,3.072,-2.14,.145,.137,4.65,paper,'metal')
  if(i===0||i===6)continue
  if(i%2){
   p.plane(x,1.86,-4.11,1.05,1.54,0xffffff,streetAd(i===1?1:2))
  }else{
   p.box(x,2.126,-2.742,2.603,.616,.134,ink)
   p.plane(x,2.126,-2.661,2.56,.566,0xffffff,guide(id,true))
   for(const s of [-1,1])p.box(x+s*.998,2.8,-2.756,.043,.8,.043,metal,'metal')
  }
 }
 // Two glass and steel lift banks on opposite ends of the two docks.
 const x=id==='A'?-8.36:8.36
 const q=b.at(x,0,-4.58)
 q.box(0,5.783,0,2.78,11.566,2.34,metal,'ribs')
 for(const side of [-1,1]){
  q.box(side*1.337,5.87,0,.156,11.74,2.58,ink,'metal')
  q.box(side*1.324,5.82,1.31,.061,11.5,.057,color,'neon')
  q.box(side*1.42,5.64,0,.075,10.63,1.675,0x2c6070,'glass')
  for(let j=0;j<4;j++)q.box(side*1.44,1.95+2.27*j,0,.14,.098,2.02,ink,'coat')
 }
 q.solid(0,0,2.96,2.55,11.61,0,'lift.shaft')
 for(const y of [0,h]){
  const u=q.at(0,y,1.18)
  u.box(0,1.3,0,2.38,2.6,.09,ink,'coat')
  for(const s of [-1,1]){
   u.box(s*.516,1.19,.072,1.012,2.38,.071,0x8299a5,'metal')
   u.box(s*.52,1.53,.119,.341,.785,.034,0x283950,'glass')
   u.box(s*1.1,1.24,.092,.042,2.48,.044,color,'neon')
  }
  u.box(1.204,1.149,.084,.128,.338,.057,ink,'metal')
  u.rod(1.206,1.18,.147,.047,.066,color,'neon',PI/2)
  u.box(0,2.83,.057,2.59,.57,.24,ink,'coat')
  u.plane(0,2.83,.192,2.57,.541,0xffffff,guide(id,y>0))
  u.anchor('lift',0,0,.954,PI,{stop:id,platform:!!y,action:'lift',title:y?'乘电梯下楼':'上站台 · '+stops[id]})
 }
 q.box(0,11.732,0,3,.37,2.71,green,'coat')
 sign(q,0,6.02,1.34,1.51,4.63,'line')
 for(const s of [-1,1]){
  b.box(s*6.7,3.824,-5.35,.5,7.65,.716,metal,'concrete')
  b.solid(s*6.7,-5.35,.5,.716,7.65,0,'support')
  b.line([s*6.7,5.32,-5.31],[s*6.7,7.56,-2.12],.187,ink,'metal',true)
 }
}
