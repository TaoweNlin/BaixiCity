import {K,pi,hp,tau} from '../surface.js'
import {seq,mix,shift,cubic} from '../detail.js'
import {faceAt,offset,rolled,plate,disk,display} from './trim.js'
const {black,graphite,dashboard,chrome,carbon,inlay,metal,rubber,paint,accent,rim,marker}=K
const sides=[-1,1]

export function s2Display(bar){
 const high=bar.high,P=faceAt(0,1.06,.451,.746)
 plate(bar,offset(P,0,0,-.027),.252,.118,.032,.021,graphite,.007)
 rolled(bar,P,.244,.113,.022,[[0,.001],[0,.009],[-.003,.014],[-.007,.014],[-.009,.012]],inlay)
 display(bar,null,offset(P,0,0,.002),.206,.073,'speedS2')
 const lip=(t,v)=>{
  const u=2*t-1
  return P(u*.112,.047+.005*(1-u*u)-.004*v,.011+.029*v*(1-.188*u*u))
 }
 bar.grid(seq(20,t=>[lip(t,0),lip(t,.89),lip(t,1),shift(lip(t,1),0,-.004)]),carbon)
 bar.wire(seq(18,t=>lip(t,1)),.0028,graphite,6)
 for(const s of sides){
  const socket=(u,v,d)=>P(s*(.121-.008*u),-.009+.077*v,d)
  bar.rod(socket(.77,.12,.011),socket(.77,.12,.024),.004,chrome,8)
  bar.rod(socket(.77,-.239,.011),socket(.77,-.239,.024),.004,chrome,8)
  bar.box(...P(.063*s,-.068,-.005),.037,.055,.071,graphite,.008,[.604,0,0])
  if(high){
   const y=1.007
   bar.rod([s*.055,y-.029,.461],[s*.055,y+.019,.462],.014,metal,13)
   bar.rod([s*.055,y+.019,.462],[s*.055,y+.021,.462],.008,black,6)
   bar.wire(seq(6,t=>P(.116*s,-.027+.054*t,.017)),.0016,marker,5)
  }
 }
 // A separate, visible column with a key bezel under the main screen.
 const key=faceAt(0,.973,.416,.361)
 bar.rod([0,.938,.467],[0,1.014,.459],.037,graphite,high?21:12)
 disk(bar,key,[[.029,-.027],[.031,.002],[.029,.006],[.02,.006],[0,.006]],inlay,high?37:14)
 disk(bar,key,[[.024,.006],[.022,.009],[0,.009]],black)
 disk(bar,key,[[.021,.009],[.02,.011],[.017,.011]],marker)
 bar.rod(key(-.009,.003,.011),key(.009,-.003,.011),.0022,metal,5)
}

export function s2Controls(bar,s){
 const high=bar.high
 const X=x=>s*x
 const p=(u,y=0,z=0)=>[X(u),1.047+y,.43-(u-.265)*.146+z]
 const control=faceAt(X(.219),1.041,.429,.547,s*.085)
 plate(bar,control,.064,.074,.026,.015,dashboard,.004)
 plate(bar,offset(control,0,.012,.023),.049,.027,.009,.007,inlay,.0029)
 plate(bar,offset(control,0,.012,.03),.034,.021,.006,.004,s>0?graphite:K.red,.0011)
 plate(bar,offset(control,0,-.017,.022),.038,.016,.008,.003,black,.0018)
 bar.rod(control(-.008,-.017,.031),control(.008,-.017,.031),.0018,s>0?marker:accent,5)
 if(s>0)for(const k of sides)bar.wire([control(.009*k,.007,.037),control(.013*k,.012,.037),control(.009*k,.017,.037)],.0012,chrome,4)
 else bar.rod(control(0,.007,.037),control(0,.016,.037),.0015,chrome,5)
 const line=t=>cubic(p(.047,-.035,.001),p(.115,-.021,.011),p(.145,-.009,.004),p(.22,0,0),t)
 bar.wire(seq(high?22:9,line),.019,inlay,high?14:7)
 bar.wire(seq(high?17:8,t=>shift(line(.132+.773*t),0,-.009,-.005)),.0174,graphite,high?12:6)
 for(const u of [.119,.157,.19]){
  bar.rod(line(u/.222),line((u+.01)/.222),.0235,u>.17?paint:graphite,high?14:8)
 }
 bar.rod(p(.258),p(.272),.023,black,high?16:8)
 bar.rod(p(.264),p(.272),.0237,accent,high?17:8)
 bar.rod(p(.375),p(.386),.021,metal,high?19:7)
 bar.rod(p(.387),p(.395),.022,graphite,16)
 const mirrorBase=p(.213,.044,.014)
 bar.rod(shift(mirrorBase,0,-.017),shift(mirrorBase,0,.014),.013,metal,high?13:7)
 bar.rod(shift(mirrorBase,0,.011),shift(mirrorBase,0,.017),.0138,black,6)
 if(high){
  // Knurling is cut into short alternating diagonal ribs. Keep a smooth
  // band at either end under the palm and the bar-end weight.
  for(let k=0;k<8;k++){
   const a=k*tau/8
   const q=t=>{
    const angle=a+.517*t
    return p(.273+.103*t,.0181*Math.cos(angle),.0181*Math.sin(angle))
   }
   bar.wire(seq(11,q),.00076,rubber,4)
  }
  const hose=t=>cubic(p(.203,-.021,.015),p(.163,-.029,.055),p(.097,-.029,.087),p(.032,-.134,.029),t)
  bar.wire(seq(17,hose),.0042,black,6)
  bar.rod(p(.198,-.018,.014),p(.177,-.021,.036),.0069,chrome,7)
  bar.rod(p(.231,.008,.026),p(.231,.018,.026),.009,inlay,8)
  bar.rod(p(.231,.018,.026),p(.231,.021,.026),.006,black,6)
 }
}
export function s2WindShield(b,g){
 const high=b.high
 const chart=(u,t)=>{
  const edge=1-.032*u*u-.044*u**10
  const w=.173-.014*t-.024*t**7-.024*(1-t)**4
  return [u*w,.827+.323*t*edge,.61+.059*t-.026*u*u-.021*(1-t)**3]
 }
 g.grid(seq(high?21:9,t=>seq(high?29:13,u=>chart(u*2-1,t))),K.visor)
 for(const s of sides){
  b.wire(seq(15,t=>chart(s,t)),.0042,graphite,high?8:5)
  const mount=t=>shift(chart(s*.753,t),0,0,-.017)
  b.wire([shift(mount(.037),0,-.029,-.032),mount(.138),mount(.391)],.0094,metal,high?12:7)
  for(const t of [.123,.339]){
   const p=chart(.753*s,t)
   b.rod(shift(p,0,-.006,-.031),shift(p,0,0,.004),.0079,chrome,10)
   b.rod(shift(p,0,-.004,-.012),shift(p,0,0,.001),.012,rubber,10)
  }
 }
 b.wire(seq(high?31:13,t=>chart(2*t-1,1)),.0034,inlay,high?9:5)
 b.grid(seq(22,t=>[chart(t*2-1,.977),chart(t*2-1,1)]),graphite)
 b.grid(seq(15,t=>[chart(t*2-1,0),chart(t*2-1,.094)]),graphite)
}
