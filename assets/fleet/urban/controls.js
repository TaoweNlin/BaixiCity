import {Batch,K,pi,tau} from '../surface.js'
import {fender} from '../axles.js'
import {seq,shift,mix,cubic,mirrorPod} from '../detail.js'

const {paint,metal,chrome,black,rubber,slate,graphite,accent,marker,rim,vinyl}=K
export function handlebars(b,g,bar,fit){
 const {front,radius,tire,pivot,cargo}=fit,far=b.far
 const fork=far?b:new Batch(false,false,b.detail)
 const offset=(cargo?.029:.021)+tire*.5
 const column=y=>mix(front,pivot[2],(y-radius)/(pivot[1]-radius))
 const axle=(x,y)=>[x,y,column(y)]
 const [p,y,z]=fit.grip
 const n=b.high?14:7
 const capY=cargo?.792:.867
 fender(fork,0,front,radius,radius+(cargo?.044:.029),offset-.009,cargo?-1.144:-1.593,cargo?.923:.774,cargo?paint:graphite)
 fork.rod(axle(0,capY-.047),pivot,cargo?.036:.02,metal,n)
 fork.rod(axle(0,pivot[1]-.08),pivot,cargo?.041:.025,graphite,n)
 fork.rod(axle(-offset,capY),axle(offset,capY),cargo?.023:.017,graphite,n)
 fork.rod(axle(-offset,radius),axle(offset,radius),.014,metal,n)
 if(!cargo)fork.rod(axle(0,capY),axle(0,capY+.064),.021,chrome,n)
 for(const s of [-1,1]){
  const k=y=>axle(offset*s,y)
  const brake=p=>[s*p[0],p[1],p[2]]
  fork.rod(k(radius),k(capY),cargo?.021:.014,chrome,n)
  fork.rod(k(radius-.023),k(radius+.241),cargo?.03:.021,cargo?graphite:paint,n)
  fork.rod(k(radius+.221),k(radius+.247),cargo?.032:.023,metal,n)
  fork.rod(k(radius+.257),k(radius+.309),cargo?.026:.018,black,n)
  if(!far){
   const endY=cargo?.688:.749
   fork.rod(k(endY-.019),k(endY+.054),cargo?.024:.018,graphite,n)
   fork.rod(k(radius+.104),k(radius+.157),cargo?.031:.022,accent,n)
   const angle=t=>mix(-.986,.75,t)
   const bead=(t,a)=>[s*(offset-.009),radius+(radius+a)*Math.cos(angle(t)),front+(radius+a)*Math.sin(angle(t))]
   fork.wire(seq(b.high?29:11,t=>bead(t,cargo?.034:.018)),.004,chrome,6)
   if(cargo){
    const lower=k(radius+.028)
    fork.wire([lower,shift(lower,0,.044,.196),bead(.941,.041)],.0063,metal,6)
    for(let j=0;j<4;j++){
     const x=radius+.264+j*.018
     fork.rod(k(x),k(x+.008),.027,graphite,7)
    }
   }
   const stud=shift(k(radius),s*(cargo?.036:.019))
   fork.rod(k(radius),stud,.015,metal,8)
   fork.rod(stud,shift(stud,s*.004),.011,chrome,6)
   const caliper=brake([.472*tire,radius+.043,front-.139])
   fork.box(...caliper,.037,.106,.046,graphite,.009,[.206,0,0])
   fork.box(...shift(caliper,.013*s,.004,-.007),.017,.081,.043,accent,.006,[.206,0,0])
   fork.wire([caliper,shift(k(radius+.21),0,0,-.037),k(radius+.313),k(endY+.053)],.0048,black,5)
  }
  const grip=[s*p,y,z]
  const base=shift(pivot,.086*s,.007)
  const bend=shift(grip,-s*.091,0,.003)
  const tube=t=>cubic(base,shift(base,s*.073,.008,.012),shift(bend,-.049*s,0,.067),bend,t)
  bar.rod(pivot,base,.014,chrome,n)
  bar.wire(seq(far?3:b.high?19:9,tube),.0126,cargo?chrome:metal,n)
  bar.rod(shift(grip,-.067*s),shift(grip,s*(cargo?.069:.055)),.0185,rubber,n)
  bar.rod(shift(grip,-.093*s),shift(grip,-.054*s),.026,graphite,n)
  const anchor=shift(grip,-s*.097,.003,.011)
  const head=shift(grip,s*(cargo?-.016:-.032),cargo?.216:.157,cargo?.074:.071)
  bar.wire([anchor,shift(anchor,.021*s,.103,.017),shift(head,-s*.034,-.029,.007),head],cargo?.0086:.0064,metal,far?4:8)
  if(far){
   bar.box(...head,cargo?.136:.108,cargo?.126:.066,.049,graphite)
   continue
  }
  const barEnd=shift(grip,s*(cargo?.069:.055))
  bar.rod(barEnd,shift(barEnd,.007*s),.021,metal,13)
  bar.rod(shift(barEnd,.007*s),shift(barEnd,.011*s),.014,black,9)
  bar.rod(shift(grip,-s*.096),shift(grip,-s*.087),.027,accent,n)
  bar.box(...shift(grip,-s*.078,.012,-.009),.035,.048,.036,graphite,.007)
  bar.box(...shift(grip,-s*.078,.032,-.024),.025,.016,.029,s>0?marker:accent,.005)
  const lever=t=>cubic(anchor,shift(anchor,.01*s,0,.047),shift(grip,.038*s,0,.073),shift(grip,.047*s,-.011,.058),t)
  bar.wire(seq(b.high?16:8,lever),.0068,metal,b.high?9:5)
  bar.rod(shift(lever(1),-.006*s),shift(lever(1),.008*s),.008,black,7)
  const cable=t=>cubic(anchor,shift(anchor,-.011*s,-.027,.134),shift(pivot,.106*s,-.113,.106),shift(pivot,.017*s,-.184,.043),t)
  bar.wire(seq(b.high?17:9,cable),.0041,black,6)
  if(cargo){
   const yaw=.21*s
   const mirror=(r,z,a)=>shift(head,r*Math.cos(a)*Math.cos(yaw)+z*Math.sin(yaw),r*Math.sin(a),z*Math.cos(yaw)-r*Math.cos(a)*Math.sin(yaw))
   const ring=(row,col)=>bar.grid(seq(b.high?36:15,t=>row.map(([r,z])=>mirror(r,z,t*tau))),col)
   ring([[0,.032],[.036,.026],[.049,.019],[.059,.009],[.063,.002],[.063,-.017],[.059,-.021],[.055,-.02],[.049,-.017]],chrome)
   ring([[.054,-.014],[.05,-.019],[.039,-.019],[0,-.021]],K.mirror)
   ring([[.063,.003],[.064,-.002],[.064,-.009]],black)
  }else mirrorPod(bar,s,shift(head,-.04*s,-.043),head,{paint:graphite,scale:.437,sport:true})
 }
 if(cargo){
  const a=shift(pivot,0,.049,-.061),d=shift(pivot,0,.011,.021)
  bar.rod(d,a,.078,graphite,b.high?30:15,.062)
  bar.rod(a,shift(a,0,.008,-.006),.064,chrome,b.high?32:15)
  const Q=(x,y,h)=>shift(a,x,.008+.791*y+.611*h,-.006+.611*y-.791*h)
  bar.rod(Q(0,0,.001),Q(0,0,.005),.055,slate,b.high?29:12)
  if(!far){
   for(let j=0;j<17;j++){
    const u=-.441+j*.254
    const ray=(r,h)=>Q(-r*Math.cos(u),r*Math.sin(u),h)
    bar.rod(ray(.048,.005),ray(j%4?.039:.033,.005),.0017,j>13?accent:chrome,5)
   }
   bar.rod(Q(.001,0,.008),Q(.019,.022,.008),.0024,K.red,5)
   bar.sticker('speed',[Q(.035,-.03,.006),Q(-.035,-.03,.006),Q(-.035,-.009,.006),Q(.035,-.009,.006)],true)
  }
 }else{
  bar.box(...shift(pivot,0,.021),.144,.069,.106,graphite,.015,[.528,0,0])
  bar.box(...shift(pivot,0,.049,-.031),.111,.019,.061,metal,.008,[.528,0,0])
  if(!far)bar.sticker('speed',[[.053,.05,-.063],[-.053,.05,-.063],[-.053,.079,-.011],[.053,.079,-.011]].map(a=>shift(pivot,...a)),true)
 }
 return far?null:fork.geometry()
}
