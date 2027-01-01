import {Batch,K,pi,tau,hp} from '../surface.js'
import {seq,shift,cubic,mix,projectorUnit,lightCassette,lampAnchor} from '../detail.js'
import {fender} from '../axles.js'
import {mountCommuter,ebikeFit} from './rig.js'
import {handlebars} from './controls.js'

const {chrome,graphite,metal,slate,accent,paint,rubber,rim,tread,black,stop,front,vinyl}=K
const sides=[-1,1]
const aqua=0x99e8cc,navy=0x143b45,milk=0xfff7dd

// A hollow laced rim. The two spoke banks exchange sides on alternate
// holes. The large geared hub is only at the rear.
export function cycleWheel(r,w,detail,front){
 const b=new Batch(detail===0,false,detail),high=b.high,far=b.far
 const count=far?18:high?72:32
 const point=(a,R,x)=>[x,R*Math.cos(a),R*Math.sin(a)]
 const band=(profile,tone,n=count)=>{
  b.grid(seq(n,t=>profile.map(([x,R])=>point(t*tau,R,x))),tone)
 }
 const motor=front?.054:.116,hub=front?.063:.104
 const disc=(x,radius,d,tone,n=high?46:17)=>b.rod([x-d*.5,0,0],[x+d*.5,0,0],radius,tone,n)
 // Rolled rubber bead, lipped rim, valve channel, motor.
 const shoulder=seq(far?5:high?18:10,t=>{
  const a=1.885*(2*t-1)
  return [w*.506*Math.sin(a),r-.04*(1-Math.cos(a))]
 })
 band([[-.021,r-.061],...shoulder,[.021,r-.061]],rubber)
 band(far?[[-.026,r-.059],[-.021,r-.083],[.021,r-.083],[.026,r-.059]]:
  [[-.028,r-.051],[-.027,r-.061],[-.019,r-.074],[-.012,r-.085],[0,r-.088],[.012,r-.085],[.019,r-.074],[.027,r-.061],[.028,r-.051]],metal)
 disc(0,motor,.105,graphite,far?16:high?53:18)
 if(!far)disc(0,motor-.007,.118,metal)
 const spokes=far?7:13
 for(const s of sides){
  band([[s*.027,r-.053],[s*.031,r-.059],[s*.026,r-.066]],front?chrome:accent)
  if(!far){
   band([[s*.0338,r-.046],[s*.035,r-.041],[s*.035,r-.037]],tread)
   band([[s*.055,motor*.851],[s*.063,motor*.914],[s*.063,motor*.955],[s*.053,motor*.992]],rim,high?31:17)
   disc(s*.063,motor*.731,.011,slate)
   disc(s*.068,.022,.017,chrome,10)
   disc(s*.077,.013,.017,graphite,6)
  }
  for(let n=0;n<spokes;n++){
   const phi=(n+.25*s)*tau/spokes
   const a=point(phi,hub*.885,s*.047)
   const c=point(phi+.128*(n%2?1:-1),r-.08,s*.0081)
   if(far)b.face([a,c,shift(c,0,.009,-.006),shift(a,0,.009,-.006)],rim)
   else{
    b.rod(a,c,.0026,chrome,high?7:4)
    const cross=point(phi+.462,r-.079,s*.006)
    b.rod(a,cross,.0023,metal,high?6:4)
    if(high){
     b.rod(shift(a,-.003*s),shift(a,.009*s),.0058,chrome,8)
     b.rod(c,point(phi+.128*(n%2?1:-1),r-.098,s*.012),.004,graphite,6)
    }
   }
  }
  if(high){
   for(let j=0;j<44;j++){
    const a=tau*j/44+(s===1?.014:0)
    b.grid(seq(9,t=>{
     const k=.109+1.194*t,angle=a+.049*t+.017*t*t
     const x=.511*w*Math.sin(k)*s,y=r-.04*(1-Math.cos(k))+.0008
     return [point(angle,y,x),point(angle+.022,y,x)]
    }),black)
   }
  }
 }
 if(!far){
  if(front){
   band([[.045,.051],[.048,.107],[.053,.122],[.055,.121],[.059,.092],[.059,.052]],K.rotor)
   const n=high?31:14
   for(let i=0;i<n;i++){
    const a=tau*i/n
    b.face([point(a,.108,.058),point(a+.059,.106,.058),point(a+.089,.114,.058),point(a+.003,.116,.058)],black)
   }
  }else{
   for(let j=0;j<8;j++){
    const p=point(j*tau/8,.069,.071)
    b.rod(p,shift(p,.008),.0087,chrome,6)
   }
   disc(-.069,.057,.014,graphite,22)
  }
  const valve=point(.27,r-.081,.0)
  b.rod(valve,point(.27,r-.104,0),.0048,graphite,6)
 }
 return b.geometry()
}

function chassis(b,fit,variant){
 const far=b.far
 const curve=t=>cubic([0,.543,-.073],[0,.177,.178],[0,.354,.307],[0,.818,.461],t)
 const line=(t,a,d=0)=>{
  const p=curve(t),q=curve(Math.min(1,t+.0001)),prev=curve(Math.max(0,t-.0001))
  const dy=q[1]-prev[1],dz=q[2]-prev[2],s=Math.hypot(dy,dz)||1
  const w=.056+.029*Math.sin(pi*t),k=.047+.028*Math.sin(pi*t)
  return shift(p,(w+d)*Math.cos(a),(k+d)*Math.sin(a)*dz/s,-(k+d)*Math.sin(a)*dy/s)
 }
 const n=far?8:b.high?37:16
 b.grid(seq(far?11:b.high?44:17,t=>seq(n,u=>line(t,u*tau))),paint)
 b.rod([0,.264,.036],[0,.787,-.136],.047,paint,n)
 b.rod([0,.679,-.101],[0,.834,-.155],.029,chrome,n)
 b.rod([0,.728,-.117],[0,.779,-.134],.048,graphite,n)
 b.rod([0,.746,-.123],[0,.758,-.126],.05,accent,n)
 b.rod([0,.721,.488],[0,.879,.438],.046,paint,n)
 b.rod([0,.848,.447],[0,.889,.434],.048,black,n)
 b.rod([0,.761,.475],[0,.799,.462],.05,aqua,n)
 b.rod(shift(fit.crank,-.077),shift(fit.crank,.077),.052,slate,n)
 // Wide rear saddle with a narrow rounded waist. Leave clearance for the
 // thigh in the rising stroke of the pedal.
 b.loft([[-.339,.064,.811,.841],[-.286,.128,.792,.866],[-.236,.131,.783,.867],[-.163,.094,.778,.847],[-.075,.056,.781,.834],[-.038,.042,.782,.822]],rubber,2)
 b.loft([[-.726,.08,.673,.701],[-.683,.122,.663,.756],[-.425,.111,.687,.796],[-.318,.073,.704,.759]],graphite,2)
 b.box(0,.717,-.552,.251,.107,.297,paint,.022,[.083,0,0])
 b.box(0,.779,-.547,.211,.029,.281,navy,.014,[.093,0,0])
 fender(b,0,-fit.front,fit.radius,.349,.052,-1.107,1.582,graphite)
 for(const s of sides){
  const axle=[s*.068,fit.radius,-fit.front]
  const seat=[s*.033,.67,-.096]
  b.wire([axle,[s*.067,.305,-.234],[s*.062,.277,.038]],.019,paint,far?5:9)
  b.wire([axle,[s*.066,.508,-.376],seat],.021,paint,far?5:9)
  b.wire([[s*.085,.317,-.613],[s*.093,.549,-.712],[s*.091,.71,-.797]],.011,metal,6)
  b.wire([[s*.055,.593,-.249],[s*.1,.709,-.33],[s*.099,.805,-.399],[s*.101,.806,-.807],[s*.091,.76,-.877]],.015,metal,6)
  b.rod([s*.073,.32,-.62],[s*.069,.709,-.397],.012,metal,far?5:9)
  b.sideSign('shared',s*.13,.718,-.555,.265,.079)
  if(far)continue
  const X=s>0?0:pi
  b.grid(seq(b.high?21:9,u=>[-.417,-.076,.319].map(k=>line(.419+.489*u,X+k*s,.002))),navy)
  b.grid(seq(b.high?19:8,u=>[-.332,-.221].map(k=>line(.497+.387*u,X+k*s,.003))),accent)
  b.wire(seq(b.high?21:8,u=>line(.539+.429*u,X+.912*s,.003)),.0047,milk,6)
  b.rod([s*.088,.331,-.62],[s*.096,.325,-.621],.015,chrome,8)
  b.box(.087*s,.357,-.606,.018,.117,.111,graphite,.012)
  b.box(.099*s,.371,-.611,.012,.046,.072,metal,.006)
  b.wire([[s*.107,.809,-.307],[s*.119,.827,-.276],[s*.125,.825,-.232],[s*.086,.814,-.159],[s*.052,.814,-.072]],.0037,metal,5)
  for(const j of [0,1,2])b.box(.093*s,.793,-.449-.094*j,.022,.021,.023,metal)
  b.wire([[s*.039,.674,-.106],[s*.049,.723,-.22],[s*.096,.701,-.348]],.012,graphite,6)
  if(b.high){
   const at=[s*.111,.317,-.607]
   b.rod(shift(at,-.043*s),at,.016,chrome,8)
   b.rod(at,shift(at,.006*s),.01,slate,6)
   for(let j=0;j<5;j++)b.box(s*.122,.697,-.538+j*.023,.016,.027,.011,graphite,.003)
   b.wire([axle,[s*.059,.483,-.712],[s*.048,.554,-.871]],.0041,metal,6)
  }
 }
 if(!far){
  // Closed loop around the two sprockets. Decorative chain plates follow
  // the pitch line and are occluded by the upper stone guard.
  const c=shift(fit.crank,-.074),back=[-.074,fit.radius,-fit.front]
  const x=(p,t,r)=>shift(p,0,r*Math.cos(t),r*Math.sin(t))
  const path=[...seq(12,t=>x(c,t*pi,.087)),...seq(9,t=>x(back,pi+pi*t,.057)),x(c,0,.087)]
  b.wire(path,.0055,metal,6)
  b.wire([[0,.812,-.206],[0,.76,-.138],[0,.746,-.089]],.012,chrome,7)
  b.wire([[-.08,.368,-.649],[-.081,.39,-.586],[-.081,.397,.052],[-.081,.369,.101]],.014,paint,7)
  if(b.high)for(let i=0;i<29;i++){
   b.box(-.081,.266-.052*i/28,-.59+.021*i,.004,.008,.018,graphite,0,[.079,0,0])
  }
  // Cable lock and passenger rack.
  b.wire([[0,.736,-.738],[0,.81,-.749],[0,.833,-.741],[0,.842,-.632],[0,.838,-.541]],.011,accent,9)
  b.box(0,.824,-.542,.052,.029,.068,graphite,.011)
  for(const z of [-.746,-.529,-.413])b.rod([-.104,.811,z],[.104,.811,z],.012,metal,8)
 }
}

function basket(b,fit,variant){
 const far=b.far,high=b.high
 // The basket is carried on two stationary head tube brackets. Steering
 // turns the fork under it, so its centre stays with the frame.
 const rail=(t,side,high=1)=>{
  const u=Math.cos(t),v=Math.sin(t)
  const rounded=x=>Math.sign(x)*Math.abs(x)**.416
  return [(side+.015*high)*rounded(u),.736+.248*high,.693+(.149+.028*high)*rounded(v)]
 }
 for(const s of sides){
  const post=[s*.018,.73,.481]
  b.wire([post,[s*.099,.723,.551],[s*.107,.728,.796],[s*.112,.749,.827]],.012,graphite,6)
  b.wire([[s*.027,.848,.444],[s*.109,.866,.54],[s*.119,.866,.562]],.011,graphite,6)
 }
 const loop=t=>seq(far?12:high?37:19,u=>rail(u*tau,.17,t))
 b.wire(loop(1),.017,navy,far?4:9)
 b.wire(loop(.029),.011,metal,far?4:7)
 b.box(0,.744,.688,.292,.033,.257,slate,.016)
 if(!far){
  for(const t of [.17,.414,.671,.837])b.wire(loop(t),.0041,graphite,5)
  for(let j=0;j<(high?36:20);j++){
   const a=tau*j/(high?36:20)
   b.rod(rail(a,.17,.011),rail(a,.17,.982),.0043,graphite,high?8:5)
  }
  for(const s of sides){
   b.box(s*.176,.856,.686,.019,.073,.191,paint,.006)
   b.sideSign('deck',s*.187,.855,.692,.148,.043)
   b.box(s*.147,.934,.817,.021,.048,.021,metal)
   b.rod([s*.147,.934,.813],[s*.147,.934,.843],.015,s>0?K.turnL:K.turnR,8)
  }
  // Reusable tote with rolled handles. A parcel variant shares the rack.
  if(variant){
   b.loft([[.57,.052,.777,.882],[.603,.111,.75,.924],[.682,.137,.75,.939],[.776,.126,.75,.924],[.817,.084,.783,.91]],K.heather,2)
   for(const z of [.613,.772]){
    const handle=t=>[.061*Math.cos(pi*t),.92+.118*Math.sin(pi*t),z+.012*Math.sin(pi*t)]
    b.wire(seq(high?21:10,handle),.0074,K.canvas,6)
   }
   b.box(.082,.938,.746,.032,.056,.071,accent,.013,[0,.8,.92])
  }else{
   b.box(0,.811,.687,.242,.143,.193,K.paper,.012)
   b.box(0,.884,.687,.035,.007,.197,0xa16b49)
   b.box(0,.814,.782,.035,.139,.007,0xa16b49)
  }
 }
 b.box(0,.941,.858,.269,.097,.039,navy,.012)
 b.endSign('shared',0,.941,.882,.251,.081,1,true)
}
function lights(b,g){
 // Single centre optic, separate toroidal light guide and laminated dome.
 const p=(u,v,d)=>[u*.052,.811+v*.052,.898+d]
 b.rod([0,.811,.819],[0,.811,.883],.069,paint,b.high?32:14)
 b.rod([0,.811,.874],[0,.811,.907],.064,graphite,b.high?36:14)
 if(!b.far){
  projectorUnit(b,g,p,{back:.009,scale:.486})
  b.ring(0,.811,.913,.059,.0042,K.guide,[0,0,0],b.high?37:19,6)
  b.rod([0,.811,.902],[0,.811,.912],.063,metal,b.high?34:16)
  g.grid(seq(b.high?38:16,t=>seq(b.high?10:5,u=>{
   const a=t*tau,r=.063*Math.sin(u*hp)
   return [r*Math.sin(a),.811+r*Math.cos(a),.914+.027*Math.cos(u*hp)]
  })),K.cover)
 }else b.rod([0,.811,.906],[0,.811,.923],.048,front,14)
 for(const s of sides)lampAnchor(b,s,[s*.024,.81,.943])
 b.box(0,.713,-.874,.241,.114,.053,graphite,.022)
 b.box(0,.595,-.904,.181,.103,.019,navy,.007,[-.139,0,0])
 b.endSign('shared',0,.594,-.918,.168,.068,-1)
 if(b.far)b.box(0,.714,-.913,.206,.067,.019,stop)
 else {
  lightCassette(b,g,(u,v,d)=>[.192*(u-.5),.683+.07*v,-.9-d],{small:true,side:1,rows:4})
  for(const s of sides){
   b.wire([[s*.081,.707,-.885],[s*.073,.633,-.899],[s*.069,.578,-.903]],.009,graphite,6)
   b.box(s*.103,.719,-.911,.019,.046,.021,s>0?K.turnL:K.turnR,.005)
  }
 }
}
export function sharedCycle(b,g,bar,variant){
 const fit=ebikeFit
 const steering=handlebars(b,g,bar,fit)
 const rider=mountCommuter(b,g,bar,fit,variant)
 chassis(b,fit,variant)
 basket(b,fit,variant)
 lights(b,g)
 return {rider,steering,axles:sides.map(s=>({z:s*fit.front,r:fit.radius,w:fit.tire,bike:true,front:s>0}))}
}
