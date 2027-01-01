import {K,pi,hp,tau} from '../surface.js'
import {seq,mix,shift,slide,cubic} from '../detail.js'
import {faceAt,offset,plate,plaque,rolled,disk} from './trim.js'

const {black,dashboard,vinyl,graphite,inlay,metal,carbon,chrome,rubber,marker,accent}=K
const sides=[-1,1],thread=0xb57149

export function doorLiner(b,s,inner){
 const high=b.high
 // The entire pocket is local to this door's hinge mesh. The interior
 // handle retains its original contact centre (.715,.684,-.145).
 const innerPad=(u,t,d=0)=>shift(inner(u,t),-s*d)
 const ribbon=(u,t,d)=>innerPad(u,.596+.177*u+.138*t+.027*Math.sin(pi*u),d)
 const n=high?37:16
 const panel=seq(n,t=>{
  const u=.024+.946*t,v=.026+.052*Math.sin(pi*t)
  return [[-.081,.004],[0,.013],[.114,v],[.781,v],[.927,.041],[1,.028],[1.17,.004]].map(([k,d])=>ribbon(u,k,.003+d*.523))
 })
 b.grid(panel,carbon)
 const returnBand=seq(n,t=>{
  const u=.014+.973*t
  return [innerPad(u,.95,.005),innerPad(u,.978,.021),innerPad(u,.991,.025),innerPad(u,1,.011)]
 })
 b.grid(returnBand,dashboard)
 b.wire(returnBand.map(row=>row[1]),.0037,metal,high?7:5)
 b.wire(panel.map(row=>shift(row[4],-s*.001)),.0027,marker,high?7:4)
 b.wire(panel.map(row=>shift(row[1],-s*.014)),.0039,inlay,high?7:4)
 const local=(x,y,z)=>[s*x,y,z]
 const ctrl=(z,y,x)=>(u,v,d=0)=>local(x-d,y+v,z+s*u)
 // Armrest is a sculpted shelf with a rounded inboard edge and a switch tray.
 const arm=(t,k,d)=>{
  const z=mix(-.424,.379,t),end=(2*t-1)**6
  const y=.584+.014*t-.029*end
  const x=.796-.066*Math.sin(pi*t)**.49
  return local(mix(.809,x,k),y+d,z)
 }
 const strip=seq(n,t=>[[0,-.043],[.86,-.043],[.971,-.036],[1,-.018],[1,.013],[.966,.026],[.817,.033],[0,.033]].map(([k,d])=>arm(t,k,d)))
 b.grid(strip,dashboard)
 b.wire(strip.map(q=>q[5]),.0017,thread,high?6:4)
 const arch=seq(high?19:8,t=>local(.734-.019*Math.sin(pi*t),.627+.057*Math.sin(pi*t)**.59,mix(-.272,-.017,t)))
 b.wire(arch,.014,chrome,high?12:7)
 b.rod(local(.715,.684,-.211),local(.715,.684,-.079),.014,vinyl,high?16:8)
 for(const u of [-.27,-.022]){
  b.rod(local(.743,.627,u),local(.758,.599,u),.021,metal,high?11:7)
  b.rod(local(.717,.665,u<-.16?-.248:-.044),local(.746,.626,u),.016,chrome,high?11:7)
 }
 b.box(...local(.76,.621,.131),.064,.023,.19,graphite,.009,[.026,0,0])
 for(const z of [.078,.14]){
  b.box(...local(.759,.634,z),.037,.014,.043,metal,.004,[.313,0,0])
  b.box(...local(.759,.641,z),.013,.002,.009,marker)
 }
 b.rod(local(.761,.629,.201),local(.761,.643,.201),.014,inlay,high?17:8)
 // An inboard pull and a tapered recess ahead of the handhold.
 const recess=ctrl(.186,.718,.777)
 plate(b,recess,.268,.074,.01,.026,black)
 rolled(b,recess,.265,.073,.024,[[.002,0],[.001,.01],[-.003,.012],[-.007,.009]],inlay)
 const pull=t=>local(.765-.017*Math.sin(pi*t),.734-.018*t,.116+.151*t)
 b.wire(seq(11,pull),.0089,chrome,high?10:6)
 b.box(...local(.767,.711,.279),.021,.02,.027,graphite,.006)
 b.box(...local(.756,.712,.28),.004,.007,.014,K.red)
 const pocket=ctrl(-.077,.426,.8)
 plate(b,pocket,.786,.161,.036,.046,dashboard)
 rolled(b,pocket,.786,.16,.045,[[0,.027],[-.004,.036],[-.009,.036],[-.014,.034]],graphite)
 const grille=ctrl(.48,.458,.799)
 disk(b,grille,[[.119,0],[.116,.022],[.111,.038],[.108,.042],[.091,.043],[.087,.041],[0,.042]],graphite,high?41:17)
 disk(b,grille,[[.112,.035],[.108,.041],[.105,.043],[.101,.041]],inlay,high?36:16)
 disk(b,grille,[[.092,.041],[.079,.043],[0,.043]],black,high?38:15)
 if(high){
  for(let j=0;j<9;j++){
   const a=j*pi/9
   const point=k=>grille(.091*k*Math.cos(a),.091*k*Math.sin(a),.0434)
   b.rod(point(-1),point(1),.0012,metal,4)
  }
  for(let j=1;j<10;j++)b.grid(seq(j*3+12,t=>{
   const a=t*tau
   return [j*.009-.0012,j*.009+.0012].map(k=>grille(k*Math.cos(a),k*Math.sin(a),.044))
  }),metal)
  for(let j=0;j<34;j++){
   const t=(j+.311)/34
   b.rod(arm(t,.982,.024),arm(t+.016,.982,.024),.0011,thread,4)
  }
  const tweeter=ctrl(.481,.762,.764)
  disk(b,tweeter,[[.031,-.024],[.035,.0],[.031,.004],[0,.005]],inlay,24)
  disk(b,tweeter,[[.027,.006],[0,.006]],K.punched,24)
  for(const u of [.034,.961])for(const v of [.206,.528]){
   const q=inner(u,v)
   b.rod(q,shift(q,-s*.009),.01,metal,8)
  }
 }
}

export function centerTunnel(b){
 const P=faceAt(0,.453,.182,hp)
 plate(b,P,.237,.426,.009,.031,carbon,.003)
 rolled(b,P,.23,.414,.027,[[0,0],[0,.011],[-.003,.015],[-.007,.016],[-.009,.012]],inlay)
 const gate=offset(P,-.031,.056,.007)
 plate(b,gate,.118,.165,.008,.019,black)
 rolled(b,gate,.107,.16,.016,[[0,.006],[0,.009],[-.004,.011],[-.007,.009]],metal)
 // Electronic shift lever, bearing, hinge return and textured rocker.
 const pivot=[-.029,.486,.259]
 b.rod(shift(pivot,0,-.021),shift(pivot,0,.036,-.023),.023,metal,13,.031)
 b.box(-.029,.534,.218,.075,.044,.109,graphite,.018,[-.188,0,0])
 b.box(-.029,.556,.214,.068,.021,.097,inlay,.009,[-.188,0,0])
 b.box(-.029,.563,.211,.061,.014,.086,vinyl,.006,[-.188,0,0])
 for(const s of sides)b.rod([-.029+s*.037,.536,.193],[-.029+s*.037,.546,.246],.0022,chrome,6)
 for(let k=0;k<4;k++){
  const z=.307-k*.035
  const base=offset(P,.063,z-.182,.01)
  plate(b,base,.044,.028,.006,.006,graphite)
  b.sticker(['selP','selR','selN','selD'][k],plaque(base,.014,.019,.007),true)
  b.box(.085,.471,z,.007,.002,.014,-51-k)
 }
 const dial=offset(P,.006,-.097,.011)
 disk(b,dial,[[.051,0],[.053,.008],[.05,.011],[.049,.019],[.047,.022],[.04,.023],[.001,.023]],graphite,b.high?44:19)
 disk(b,dial,[[.047,.021],[.047,.024],[.043,.026],[.041,.025]],inlay)
 b.sticker('buttonKit',plaque(dial,.056,.018,.025),true)
 if(b.high){
  for(let j=0;j<17;j++){
   const a=tau*j/17,t=k=>dial(.05*Math.cos(a),.05*Math.sin(a),k)
   b.rod(t(.011),t(.019),.0018,metal,5)
  }
  for(const side of sides){
   const p=offset(P,.077*side,-.097,.012)
   plate(b,p,.023,.082,.008,.005,black)
   for(const k of [-1,0,1])plate(b,offset(p,0,.024*k,.009),.019,.017,.004,.003,graphite,.0011)
  }
  for(let j=0;j<10;j++)b.rod(P(-.099,.159+j*.003,.011),P(.101,.159+j*.003,.011),.0011,graphite,5)
 }
 b.box(0,.519,-.239,.201,.041,.341,dashboard,.018)
 for(const s of sides)b.wire([[s*.087,.54,-.373],[s*.089,.54,-.261],[s*.088,.539,-.091]],.0018,thread,5)
}

// Front seat frame in the authored driver coordinates. Keep the centre pad
// and backrest behind the original occupant contact surface. The bolsters
// fold toward the shoulders from the same curved cross-section.
export function bucketSeat(b,x,s){
 const high=b.high,n=high?29:13,k=high?27:13
 const smooth=t=>t*t*(3-2*t)
 const w=t=>.223+.014*Math.sin(pi*t)
 const shape=(u,t)=>{
  const ux=Math.abs(u),rim=Math.exp(-(((ux-.871)/.227)**2))
  const pass=t=>Math.max(0,Math.min(1,t))
  const lip=smooth(pass((t-.882)/.118))
  const y=.368+.019*t*t-.017*lip+.010*u*u+.062*rim*(.714+.286*Math.sin(t*pi))
  return [x+w(t)*u,y,-.359+.448*t-.025*Math.abs(u)**8]
 }
 const back=(u,t)=>{
  const y=.347+.681*t,constraint=1-.092*t*t*t
  const rim=Math.exp(-(((Math.abs(u)-.873)/.225)**2))
  const bolster=.122*rim*(.472+.528*Math.sin(pi*t))
  const curve=.012*Math.sin(2*pi*t)
  return [x+u*(.226+.014*Math.sin(2*pi*t))*constraint,y-.027*u*u*t**7,
   -.356-.14*(y-.703)+curve+bolster]
 }
 const skin=(q,tone,behind)=>{
  // Profile lines are concentrated around the narrow seam returns.
  b.grid(seq(k,t=>seq(n,u=>q(u*1.31-.655,t))),tone,behind)
  for(const u of sides){
   b.grid(seq(k,t=>seq(high?9:4,v=>q(u*mix(.655,1,v),t))),dashboard,behind)
   b.wire(seq(k,t=>q(u*.659,t)),.0027,thread,high?6:4)
   b.wire(seq(k,t=>q(u*.679,t)),.0015,dashboard,4)
   const edge=t=>q(u,t)
   b.grid(seq(k,t=>{
    const p=edge(t),d=behind?[0,-.112,0]:[0,0,-.146]
    return [p,shift(p,u*.006,d[1]*.128,d[2]*.128),shift(p,-u*.013,d[1]*.813,d[2]*.813),
     shift(p,-u*.042,d[1],d[2])]
   }),graphite)
  }
 }
 skin(shape,K.punched,true)
 skin(back,K.punched,false)
 b.grid(seq(k,t=>{
  const v=back(1,t),u=back(-1,t)
  return [shift(v,-.039,0,-.145),shift(v,-.073,0,-.153),[x,v[1],-.499-.119*(v[1]-.713)],shift(u,.073,0,-.153),shift(u,.039,0,-.145)]
 }),carbon)
 for(const t of [0,1]){
  b.grid(seq(n,j=>{
   const p=shape(2*j-1,t)
   return [p,shift(p,0,-.011,.009*t),shift(p,0,-.068,.008*t),shift(p,0,-.113)]
  }),dashboard)
  b.grid(seq(n,j=>{
   const p=back(2*j-1,t)
   return [p,shift(p,0,.019*t,-.023),shift(p,0,.021*t,-.098),shift(p,0,0,-.148)]
  }),dashboard)
 }
 for(let i=0;i<6;i++){
  const t=.181+.114*i
  b.wire(seq(15,j=>shift(back(.621*(2*j-1),t+.017*Math.sin(j*pi)),0,0,.001)),.0026,vinyl,6)
 }
 b.box(x,.244,-.164,.449,.141,.498,graphite,.033)
 b.box(x,.301,-.138,.397,.063,.423,dashboard,.024)
 for(const sign of sides){
  b.box(x+sign*.181,.21,-.154,.036,.058,.526,inlay,.009)
  b.rod([x+sign*.084,.996,-.477],[x+sign*.084,1.116,-.477],.011,chrome,11)
 }
 b.box(x,1.121,-.493,.26,.189,.104,dashboard,.047,[-.117,0,0])
 b.box(x,1.118,-.447,.218,.128,.038,K.punched,.017,[-.117,0,0])
 b.endSign('steerBadge',x,1.119,-.424,.102,.031,1,true)
 if(high){
  b.wire(seq(11,t=>[x+.201*(t-.5),1.079,-.424]),.0019,thread,5)
  b.rod([x+s*.201,.297,-.279],[x+s*.241,.297,-.279],.054,graphite,18)
  b.rod([x+s*.231,.297,-.279],[x+s*.246,.297,-.279],.036,inlay,17)
 }
}
