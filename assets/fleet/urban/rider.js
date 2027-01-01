import {K,pi,tau,hp} from '../surface.js'
import {seq,shift,cubic,mix} from '../detail.js'

const {skin,denim,canvas,safety,heather,vinyl,leather,paint,accent,metal,chrome,black,rubber,slate,graphite}=K
const sides=[-1,1]
const cream=0xf2e8cb,ink=0x192432,orange=0xff8843
const apparel=(cargo,variant)=>cargo?(variant?safety:canvas):variant?heather:0x5685b3
const res=(b,a,d,c)=>b.far?a:b.high?c:d

// Stations [height, half-width, half-depth, forward offset, side offset].
// A centripetal-looking cubic section through the cloth keeps seams attached
// without a second mesh for every crease.
function shell(b,origin,rows,tone,n=res(b,7,13,26),apply=null){
 const x=origin[0],y=origin[1],z=origin[2]
 const bands=[]
 const sample=(j,k)=>rows[Math.max(0,Math.min(rows.length-1,j))][k]||0
 for(let j=0;j<rows.length-1;j++){
  const steps=b.high&&Math.abs(rows[j+1][0]-rows[j][0])>.019?3:1
  for(let k=0;k<steps;k++){
   const t=k/steps
   const values=[]
   for(let h=0;h<5;h++){
    const a=sample(j-1,h),d=sample(j,h),c=sample(j+1,h),e=sample(j+2,h)
    values.push(h?d+.5*t*((c-a)+t*((2*a-5*d+4*c-e)+t*(3*(d-c)+e-a))):mix(d,c,t))
   }
   bands.push(values)
  }
 }
 bands.push(rows.at(-1))
 const profile=bands.map(([dy,w,d,u=0,v=0])=>seq(n,t=>{
  const c=Math.cos(t*tau),s=Math.sin(t*tau)
  const a=[x+v+w*c,y+dy,z+u+d*s]
  return apply?apply(a,c,s,dy):a
 }))
 b.grid(profile,tone,rows.at(-1)[0]>rows[0][0])
 return profile
}
const origin=[0,0,0]
function cuff(b,y,w,d,z,h,col){
 shell(b,origin,[[y+h*.61,w*.96,d*.96,z],[y+h*.5,w,d,z],[y-h*.5,w,d,z],[y-h*.57,w*.95,d*.95,z]],col,b.high?21:10)
}
export function garment(b,type,fit,variant,L){
 const cargo=fit.cargo,base=apparel(cargo,variant)
 const trousers=cargo?denim:variant?0x33475e:K.canvas
 if(type==='shoe'){
  shoe(b,cargo,variant)
  return
 }
 const arm=type==='sleeve'||type==='lower'
 const folds=(a,c,s,y)=>{
  const d=Math.sin(-y*(arm?64:47)+1.978*s)*Math.exp(-(((y+L*.723)/(L*.243))**2))
  const k=b.far?0:arm?.0037:.0046
  a[0]+=c*d*k;a[2]+=s*d*k
  return a
 }
 if(type==='sleeve'){
  const rows=b.far?[[.041,.051,.05],[0,.08,.089],[-.214,.076,.073],[-L,.062,.061],[-L-.022,.019,.029]]:
   [[.061,.014,.026,-.007],[.044,.051,.069,-.006],[.008,.072,.086],[-.031,.084,.089],[-.102,.087,.085,.007],[-.191,.073,.072],[-.236,.077,.069,-.009],[-.264,.071,.066,-.013],[-.298,.078,.073,-.011],[-L,.062,.069,-.009],[-L-.038,.042,.044],[-L-.051,.014,.028]]
  shell(b,origin,rows,base,undefined,folds)
  if(!b.far){
   cuff(b,-.161,.086,.084,.003,.036,cargo?cream:vinyl)
   cuff(b,-.181,.084,.082,.002,.008,metal)
   if(b.high)for(const s of sides){
    b.wire([[s*.076,.0,.029],[s*.077,-.058,.047],[s*.077,-.141,.043]],.0031,cargo?ink:0xb6bfc2,5)
   }
  }
 }else if(type==='lower'){
  const rows=b.far?[[.026,.051,.058],[-.058,.073,.069],[-L,.037,.033]]:
   [[.047,.016,.018],[.019,.056,.058],[-.045,.075,.071],[-.094,.068,.068,.003],[-.145,.062,.066,.003],[-.181,.058,.059],[-.192,.062,.063],[-.217,.053,.055],[-.249,.054,.05],[-.27,.047,.046],[-L,.034,.034]]
  shell(b,origin,rows,cargo?vinyl:base,undefined,folds)
  if(!b.far){
   cuff(b,-.273,.052,.049,0,.048,cargo?black:denim)
   cuff(b,-.256,.054,.051,0,.009,metal)
   if(cargo)cuff(b,-.122,.069,.07,.003,.031,base)
   if(b.high)for(const s of sides){
    b.rod([.047*s,-.266,.006],[.056*s,-.266,.006],.0087,metal,8)
   }
  }
 }else if(type==='thigh'){
  const rows=b.far?[[.047,.061,.062],[-.001,.087,.088],[-.217,.085,.076],[-L,.062,.069],[-L-.071,.021,.039]]:
   [[.081,.03,.054],[.053,.071,.088],[.008,.086,.102],[-.091,.094,.103],[-.171,.093,.099],[-.267,.072,.083],[-.306,.076,.074],[-.332,.068,.073],[-.381,.072,.079],[-L,.063,.073],[-L-.042,.047,.062],[-L-.066,.024,.037],[-L-.071,.005,.014]]
  shell(b,origin,rows,trousers,undefined,folds)
  if(b.high)for(const s of sides){
   const p=[[.083*s,-.056,.04],[.091*s,-.148,.031],[.079*s,-.242,.023],[.075*s,-.292,.022],[.07*s,-.388,.023]]
   b.wire(p,.0027,slate,5)
  }
 }else{
  const rows=b.far?[[.04,.032,.041],[-.008,.067,.069],[-.173,.072,.074,-.018],[-L,.047,.04]]:
   [[.05,.028,.031],[.018,.059,.062],[-.026,.069,.073],[-.069,.064,.064,-.005],[-.134,.072,.075,-.014],[-.168,.071,.073,-.012],[-.239,.057,.057,-.011],[-.259,.058,.056,-.008],[-.294,.046,.051],[-.344,.051,.054,.004],[-.359,.045,.044],[-.374,.048,.048],[-L,.039,.04]]
  shell(b,origin,rows,trousers,undefined,folds)
  if(!b.far){
   cuff(b,-.361,.052,.053,.001,.031,graphite)
   if(!cargo)cuff(b,-.351,.053,.058,.002,.008,chrome)
   if(b.high){
    const knee=seq(9,t=>{
     const u=t*2-1,y=-.083+.107*u
     return seq(16,t=>{
      const a=(t-.5)*pi
      return [.064*Math.sin(a),y,.012+.067*Math.cos(a)*(1-.147*u*u)]
     })
    })
    b.grid(knee,cargo?vinyl:trousers)
   }
  }
 }
}
function shoe(b,cargo,variant){
 const rubberBase=cargo?rubber:0xf6f1d9,col=cargo?leather:vinyl
 if(b.far){
  b.box(0,-.037,.045,.116,.089,.248,col)
  b.box(0,-.076,.044,.122,.022,.259,rubberBase)
  return
 }
 b.loft([[-.079,.042,-.078,-.052],[-.048,.055,-.08,-.044],[.033,.053,-.074,-.042],[.115,.058,-.08,-.048],[.164,.047,-.074,-.041],[.188,.019,-.053,-.03]],rubberBase,2)
 b.loft([[-.077,.029,-.063,.039],[-.057,.049,-.067,.057],[-.022,.053,-.06,.064],[.025,.052,-.059,.046],[.074,.055,-.063,.024],[.146,.051,-.057,.001],[.181,.022,-.048,-.022]],col,2)
 for(const s of sides){
  b.flank(.05*s,.054*s,[[-.041,-.042],[.012,.015],[.003,.034],[-.024,.021],[-.019,.123],[-.035,.077]],cargo?0xbd7440:heather)
  b.wire([[-.047*s,-.039,-.061],[-.058*s,-.043,-.032],[-.056*s,-.042,.09],[-.047*s,-.039,.158]],.0048,cargo?black:metal,6)
 }
 if(b.high){
  for(let j=0;j<4;j++){
   const z=.046+j*.016
   b.wire([[-.037,.052-.389*z,z-.004],[0,.061-.389*z,z],[.037,.052-.389*z,z+.003]],.0032,cargo?ink:cream,5)
  }
  b.box(0,.023,-.075,.039,.038,.017,cargo?black:accent,.005)
 }
 if(!cargo){
  b.box(0,-.088,.048,.112,.021,.079,graphite)
  for(const k of sides)b.box(0,-.089,.048+.041*k,.085,.008,.005,K.amber)
 }else b.box(0,-.075,-.031,.079,.022,.078,rubber)
}

function glove(bar,fit,s){
 const [x,y,z]=fit.grip
 const first=[s*x,y+.019,z-.019],palette=fit.cargo?vinyl:graphite
 shell(bar,first,[[-.037,.018,.031,-.013],[-.019,.038,.051,-.008],[.003,.047,.057,-.009],[.02,.046,.048,-.006],[.027,.017,.025,-.01]],palette,res(bar,7,10,19))
 if(bar.far)return
 bar.rod([s*(x-.011),y+.006,z-.075],[s*x,y+.019,z-.029],.035,black,12,.043)
 for(let k=0;k<4;k++){
  const X=s*(x-.028+.019*k)
  bar.wire([[X,y+.034,z-.008],[X,y+.023,z+.019],[X,y+.006,z+.027],[X,y-.013,z+.018],[X,y-.021,z+.006]],k===3?.0093:.01,palette,bar.high?9:5)
 }
 bar.wire([[s*(x-.026),y+.018,z-.058],[s*(x-.044),y+.018,z-.019],[s*(x-.047),y-.013,z],[s*(x-.034),y-.02,z+.016]],.013,palette,bar.high?10:6)
 if(bar.high){
  bar.box(s*x,y+.047,z-.017,.042,.007,.027,fit.cargo?orange:metal,.003)
  bar.wire([[s*(x-.033),y+.031,z-.052],[s*x,y+.041,z-.055],[s*(x+.029),y+.03,z-.051]],.0031,slate,5)
 }
}

function jacket(b,fit,variant){
 const cargo=fit.cargo,base=apparel(cargo,variant)
 const [x,y,z]=fit.pelvis,h=fit.shoulder[1]-y
 const bend=fit.shoulder[2]-z
 const rise=t=>bend*t*t
 const p=(u,t,d)=>[x+u,y+t*h,z+rise(t)+d]
 const stations=rows=>rows.map(([t,w,d,k=0])=>[t*h,w,d,rise(t)+k])
 shell(b,fit.pelvis,stations([[-.178,.119,.099,-.005],[-.113,.146,.121],[-.036,.158,.126],[.127,.154,.116],[.208,.139,.108]]),denim)
 const waist=b.far?[[.056,.172,.141],[.484,.154,.123],[.853,.208,.129],[1,.2,.102],[1.083,.069,.066]]:
 [[.036,.153,.13],[.059,.176,.146],[.097,.184,.15,-.003],[.143,.181,.151,-.013],[.186,.166,.137,-.01],
 [.231,.176,.148,-.007],[.266,.168,.137,-.003],[.383,.156,.129],[.444,.161,.131,.006],[.594,.166,.134],
 [.73,.188,.134,-.008],[.83,.208,.131,-.012],[.927,.214,.112,-.011],[1,.184,.098],[1.052,.121,.087],[1.101,.082,.063]]
 shell(b,fit.pelvis,stations(waist),base,undefined,(p,c,u,dy)=>{
  const f=(1-Math.abs(u))*.007*Math.sin(dy*78+u*3.62)
  p[0]+=c*f;p[2]+=u*f*.46;return p
 })
 shell(b,fit.pelvis,stations([[.968,.109,.101,-.015],[1.085,.121,.119,-.019],[1.146,.115,.094,-.006],[1.179,.088,.086,-.005]]),vinyl)
 shell(b,fit.pelvis,stations([[1.04,.078,.061],[1.19,.064,.066],[1.291,.073,.071]]),skin)
 if(!cargo){
  // Fold the hood around the nape and leave room for the backpack straps.
  const hood=(a,t)=>{
   const h=.811+.27*t+.026*Math.sin(3*a)-.047*Math.sin(a)
   return p((.132+.035*Math.sin(t*pi))*Math.cos(a),h,-.112+(.066+.034*Math.sin(t*pi))*Math.sin(a)-.022*t)
  }
  b.grid(seq(b.far?3:b.high?11:6,t=>seq(b.far?7:b.high?34:14,u=>hood(u*tau,t))),heather,true)
  if(!b.far){
   b.wire(seq(22,t=>hood(t*tau,.987)),.007,0xb3c4cb,7)
   b.wire(seq(23,t=>shift(hood(t*tau,.121),0,-.002,-.002)),.0037,0xc7d7d5,6)
  }
 }
 if(b.far){
  if(!cargo)b.box(...p(0,.489,-.176),.326,.374,.151,canvas)
  return
 }
 const coat=(u,t,extra=.004)=>{
  let k=1
  while(k<waist.length-1&&waist[k][0]<t)k++
  const a=waist[k-1],c=waist[k],v=Math.min(1,Math.max(0,(t-a[0])/(c[0]-a[0])))
  const w=mix(a[1],c[1],v),d=mix(a[2],c[2],v),offset=mix(a[3]||0,c[3]||0,v)
  return p(u,t,offset+d*Math.sqrt(Math.max(.006,1-(u/w)**2))+extra)
 }
 const ribbon=(path,col,hw=.017)=>{
  const profile=[[-1,0],[-.933,.003],[.866,.004],[1,0]]
  b.grid(path.map(([u,t])=>profile.map(([k,d])=>coat(u+k*hw,t,.006+d))),col)
  if(b.high)for(const s of sides)b.wire(path.map(([u,t])=>coat(u+s*.857*hw,t,.011)),.0012,slate,4)
 }
 const zip=seq(27,t=>.101+.943*t)
 b.wire(zip.map(t=>coat(0,t)),.0068,vinyl,b.high?8:4)
 b.wire(zip.map(t=>coat(.004,t,.009)),.0019,chrome,4)
 b.box(...coat(.008,.783,.011),.014,.032,.008,metal,.003,[0,.097,-.162])
 const waistline=(t,r)=>p(Math.cos(t*tau)*.19,r,.159*Math.sin(t*tau)-.008)
 b.grid(seq(b.high?37:16,t=>[waistline(t,.077),waistline(t,.153)]),vinyl)
 for(const s of sides){
  const chest=(u,t)=>coat(s*(.018+.141*u),.689+.14*t-.037*u)
  b.grid(seq(b.high?14:7,u=>[chest(u,.059),chest(u,.327)]),cargo?cream:0x92aecc)
  b.grid(seq(b.high?14:7,u=>[chest(u,.362),chest(u,.427)]),cargo?metal:denim)
  b.wire(seq(7,t=>coat(s*(.062+.066*t),.239+.216*t)),.0047,denim,6)
  if(!cargo){
   b.wire(seq(9,t=>coat(s*(.056+.01*t+.007*Math.sin(6*t)),1.051-.341*t,.016)),.0035,cream,5)
   b.rod(coat(.063*s,.721,.016),coat(.064*s,.685,.013),.005,metal,5)
  }
 }
 if(cargo){
  // A cross-body scanner pouch kept clear of the turning handlebars.
  const strap=seq(26,t=>[.137-.263*t,.982-.761*t])
  ribbon(strap,vinyl)
  b.box(...coat(.066,.773,.017),.051,.042,.013,black,.007,[.11,.17,-.652])
  if(b.high)b.box(...coat(.066,.773,.025),.023,.029,.007,metal,.003,[.11,.17,-.652])
  b.box(...p(-.143,.221,.079),.093,.111,.063,vinyl,.012,[-.16,-.584,0])
  b.box(...p(-.16,.241,.107),.061,.039,.009,metal,.006,[-.16,-.584,0])
 }else{
  for(const s of sides){
   const rail=[p(s*.136,.261,-.123),p(s*.177,.521,-.086),p(s*.142,.981,-.067),p(s*.108,1.021,.021),coat(.096*s,.997,.009)]
   b.grid(rail.map(p=>[shift(p,-.018),shift(p,.018)]),denim)
   const loop=seq(23,t=>[s*(.096+.034*t),.997-.647*t])
   ribbon(loop,denim)
   b.box(...coat(s*.106,.796,.018),.044,.032,.016,graphite,.004,[0,.531*s,.11*s])
   b.box(...coat(s*.106,.796,.027),.038,.008,.004,metal,.002,[0,.531*s,.11*s])
  }
  const pack=stations([[.081,.078,.041,-.14],[.137,.156,.064,-.161],[.207,.17,.071,-.169],[.671,.166,.082,-.186],[.859,.142,.076,-.174],[.933,.077,.048,-.134]])
  shell(b,fit.pelvis,pack,canvas,b.high?24:13)
  b.box(...p(0,.387,-.236),.234,.124,.057,vinyl,.026,[-.125,0,0])
  b.box(...p(0,.438,-.274),.196,.017,.014,accent,.004)
  b.endSign('deck',0,p(0,.303,0)[1],p(0,.387,-.275)[2],.107,.043,-1)
 }
}

function helmet(b,g,fit,variant){
 const cargo=fit.cargo,x=0,y=fit.shoulder[1]+.222,z=fit.shoulder[2]+.069
 const O=[x,y,z],p=(u,v,d)=>[x+u,y+v,z+d]
 const paintHelmet=cargo?(variant?0xff9e23:cream):(variant?0xe9f6ef:0x234975)
 const band=cargo?0x113a40:paint
 const hair=cargo?0x231d27:0x422e34
 const head=[[-.113,.011,.025,.049],[-.108,.034,.045,.047],[-.099,.052,.063,.032],[-.081,.069,.08,.022],[-.051,.083,.093,.016],[-.031,.088,.098,.017],
  [.012,.092,.104,.013],[.081,.095,.099,.009],[.116,.069,.068,.003],[.132,.017,.035,-.001]]
 shell(b,O,head,skin,res(b,7,16,34),(pt,c,s,v)=>{
  const nose=.009*Math.exp(-((c/.12)**2)-(((v+.044)/.034)**2))
  if(s>0)pt[2]+=nose
  return pt
 })
 shell(b,O,[[-.073,.087,.071,-.046],[-.036,.109,.093,-.038],[.058,.111,.102,-.014],[.114,.091,.076,.003]],hair)
 // Scalloped shell, deep enough at the nape to overlap the collar.
 const cap=(a,t,u=0)=>{
  const c=Math.cos(a),s=Math.sin(a),radius=Math.cos(t*hp)
  const base=-.031+.097*Math.max(0,s)**1.44+.018*Math.max(0,-s)
  return p((.142+u)*radius*c,base*(1-t)**1.45+(.185+u)*Math.sin(t*hp)-.017*t,
   (.163+u)*radius*s-.012-.017*t)
 }
 const n=res(b,11,21,48),m=res(b,4,9,21)
 b.grid(seq(m,u=>seq(n,t=>cap(t*tau,u))),paintHelmet,true)
 b.grid(seq(n,t=>[cap(t*tau,.043,.001),cap(t*tau,.017,.003),cap(t*tau,0,.001),shift(cap(t*tau,0,-.023),0,-.009)]),black)
 b.grid(seq(n,t=>[cap(t*tau,.066,.001),cap(t*tau,.099,.001)]),band)
 if(b.far){
  b.face([p(-.088,-.034,.107),p(.088,-.034,.107),p(.104,.031,.114),p(-.104,.031,.114)],ink)
  return
 }
 for(const side of sides){
  const passang=side>0?1:pi-1
  const peak=(u,v)=>{
   const a=mix(.101,1.178,u)
   const q=cap(side>0?a:pi-a,.094+.034*v,.004)
   return shift(q,side*.001,-.011,.006)
  }
  b.grid(seq(14,t=>[peak(t,0),peak(t,1)]),chrome)
  const strap=[p(side*.094,-.022,.024),p(side*.085,-.069,.012),p(side*.062,-.108,.018),p(side*.026,-.119,.036)]
  b.wire(strap,.009,black,7)
  b.wire([p(side*.051,-.127,.03),p(side*.077,-.093,.045),p(side*.108,-.01,.041)],.0057,metal,5)
  b.rod(p(side*.093,.001,.008),p(side*.134,-.004,.008),.052,black,b.high?24:12)
  b.rod(p(side*.131,-.004,.008),p(side*.143,-.004,.008),.041,band,b.high?22:10)
  b.rod(p(side*.14,-.004,.008),p(side*.146,-.004,.008),.022,metal,b.high?19:9)
  if(b.high){
   for(let i=0;i<3;i++){
    const a=passang-.174+.167*i
    const path=(u,q)=>cap(a+.032*q,.248+.234*u,.002)
    b.grid(seq(9,t=>[path(t,-1),path(t,1)]),slate)
   }
   b.rod(p(side*.144,-.004,.008),p(side*.147,-.004,.008),.009,black,6)
  }
 }
 // Narrow elliptical eyes with a separate folded lid and iris. The visor
 // uses real transmissive glazing, not a painted head decal.
 for(const sign of sides){
  const eye=(u,v,d=0)=>{
   const X=.039+.021*u,k=Math.sqrt(Math.max(.01,1-u*u))
   const h=(-.001+.0116*v)*k+.002*u
   return p(sign*X,-.014+h,.016+.101*Math.sqrt(Math.max(.007,1-(X/.091)**2))+.004+d)
  }
  b.grid(seq(b.high?19:8,t=>{
   const u=t*2-1
   return [eye(u,-.83),eye(u,1.037)]
  }),0xffeddf)
  b.wire(seq(b.high?13:6,u=>eye(u*2-1,1.041,.001)),.002,ink,5)
  b.wire(seq(6,u=>shift(eye(u*2-1,.629,.001),0,.012+.003*Math.sin(pi*u))),.0027,hair,6)
  const disc=(r,d,col)=>{
   const ori=eye(-.072,-.085,d)
   const rim=seq(b.high?15:7,t=>shift(ori,sign*r*Math.cos(t*tau),r*1.123*Math.sin(t*tau),-r*.413*Math.cos(t*tau)))
   b.face(rim.slice(0,-1),col)
  }
  disc(.0084,.0014,0x261b27);disc(.0067,.00165,cargo?0x4d2f2c:0x16666b);disc(.0041,.00185,ink)
  const p0=eye(-.213,.188,.004)
  b.rod(p0,shift(p0,0,0,.0008),.0023,0xfff0c9,8)
  b.wire([p(sign*.081,.039,.078),p(sign*.078,.014,.083),p(sign*.081,-.024,.061),p(sign*.088,-.037,.043)],.011,hair,7)
 }
 const nose=[p(-.006,-.053,.109),p(.006,-.053,.109),p(.001,-.024,.113),p(.002,-.053,.123)]
 b.face(nose,skin)
 b.wire([p(-.019,-.071,.102),p(.002,-.073,.105),p(.021,-.069,.101)],.0024,0x78433d,6)
 const shield=(u,t)=>{
  const a=1.423*u
  const d=.132-.01*t
  return p(.124*Math.sin(a),.054-.099*t+.022*u*u*t,d*Math.cos(a)+.02-.004*t)
 }
 const count=b.high?36:16
 g.grid(seq(b.high?14:6,t=>seq(count,u=>shield(u*2-1,t))),K.visor)
 for(const t of [0,1])b.wire(seq(count,u=>shield(u*2-1,t)),t?.0012:.0061,t?metal:graphite,6)
 for(const s of sides){
  b.grid(seq(8,u=>[shield(s,u),p(s*.119,.034-.061*u,.009)]),graphite)
  b.wire([p(.136*s,.011,.008),p(.126*s,-.004,.034),shield(s,.61)],.0084,graphite,6)
 }
 const beak=(u,k)=>{
  const a=u*1.087
  return p(.119*Math.sin(a),.069-.018*k-.013*u*u,.062+.082*Math.cos(a)+k*.055*(1-.713*u*u))
 }
 b.grid(seq(b.high?26:12,t=>[beak(2*t-1,0),beak(2*t-1,.861),beak(2*t-1,1)]),band)
 b.wire(seq(b.high?28:11,t=>beak(2*t-1,1)),.0041,graphite,6)
 if(cargo){
  shell(b,O,[[-.168,.098,.087,-.007],[-.143,.086,.082,.006],[-.115,.078,.089,.012],[-.088,.085,.098,.017],[-.058,.088,.098,.023]],canvas)
  b.wire(seq(18,t=>p(.089*Math.sin((t-.5)*pi),-.059-.009*(2*t-1)**2,.024+.099*Math.sin(t*pi))),.0038,vinyl,6)
  b.wire(seq(12,t=>p(.041*(2*t-1),-.092,.118-.012*(2*t-1)**2)),.0022,cream,6)
  for(const y of [-.133,-.114])b.wire(seq(15,t=>p(.065*(2*t-1),y-.009*Math.sin(pi*t),.017+.075*Math.sin(pi*t))),.003,0x12504c,5)
 }else{
  const strands=b.high?11:6
  for(let j=0;j<strands;j++){
   const s=2*j/(strands-1)-1
   const strand=t=>cubic(p(s*.079,-.009,-.083),p(s*.038,-.111,-.168),p(s*.059,-.127,-.182),p(s*.082+.027,-.216-.01*Math.sin(j*1.427),-.254+.017*Math.sin(j)),t)
   b.grid(seq(b.high?15:7,t=>{
    const h=.0147*(1-t**2.533),point=strand(t)
    return seq(b.high?9:5,u=>shift(point,h*Math.cos(u*tau),h*.441*Math.sin(u*tau),-h*.586*Math.sin(u*tau)))
   }),j%3?hair:0x51343c)
  }
  b.rod(p(-.047,-.08,-.132),p(.053,-.08,-.132),.018,ink,11)
  for(const s of sides)b.wire([p(s*.073,.037,.094),p(s*.058,.032,.111),p(s*.041,.022,.113)],.0067,hair,6)
 }
 b.box(0,y+.051,z-.158,.091,.026,.009,band,.003,[-.151,0,0])
 b.box(0,y+.052,z-.164,.064,.009,.006,chrome)
}
export function commuter(b,g,bar,fit,variant){
 jacket(b,fit,variant)
 helmet(b,g,fit,variant)
 for(const s of sides)glove(bar,fit,s)
}
