import {V,Q,pm,TAU,blend,ramp,ease,gauss,ink,metal,lens,cream,navy,dark,leather,rubber,shell,stretch,woven,resin,paintTone} from './tailor.js'
import {table,form,patch,line,strip,welt,band} from './form.js'
// Longitudinal shoe last. Each station contains horizontal distance,
// half-breadth, rocking contact height, crown height, and transverse offset.
// The ball and heel share contact points with the motion solver.
export const last=table([
 [-.095,.000012,.016,.069,.0],[-.092,.021,.009,.094,.0],[-.086,.037,.004,.126,.0],
 [-.076,.047,.001,.161,.001],[-.057,.052,.0,.177,.001],[-.031,.053,.0,.176,.0],
 [-.009,.052,.001,.17,-.001],[.021,.048,.004,.166,-.001],[.048,.049,.002,.146,.0],
 [.074,.053,.0008,.121,.001],[.096,.059,0,.1,.002],[.116,.061,.0002,.092,.001],
 [.142,.057,.003,.085,-.002],[.165,.044,.009,.079,-.008],[.182,.026,.017,.064,-.015],
 [.191,.007,.022,.047,-.016],[.192,.000012,.023,.045,-.017]
])
const ground=0x191e2c,midsole=0xf1eee6,leatherTone=0x583339
const double=(node,toe,k)=>k<.0001?node:[node,toe,k]
// Upper profile y in metres. Separate the vamp and heel from the contact
// surface so a leather shoe does not inherit a trainer's padded high ankle.
const dressHeight=table([
 [-.095,.048],[-.092,.064],[-.085,.092],[-.073,.116],[-.053,.114],
 [-.024,.104],[-.008,.099],[.018,.110],[.034,.121],[.058,.108],
 [.077,.091],[.105,.077],[.142,.066],[.164,.060],[.181,.054],[.192,.039]
])
const sneakerHeight=table([
 [-.095,.062],[-.092,.081],[-.085,.124],[-.073,.15],[-.053,.149],
 [-.024,.138],[-.008,.131],[.018,.146],[.034,.158],[.058,.141],
 [.077,.119],[.105,.096],[.142,.079],[.164,.073],[.181,.062],[.192,.043]
])
const distance=u=>.0485+.1435*Math.sin(Math.PI*(u-.5))
const across=u=>Math.sin((u-.5)*Math.PI)
const trajectory=z=>ramp(.081,.152,z)*.976
const leatherShadow=0x211b27
export function shoes({body:b,trim:t},s){
 const p=b.p,formal=p.commuter&&!p.runner
 const loafer=formal&&p.feminine,derby=formal&&!p.feminine
 const k='foot'+s,toe='toe'+s,x=s*p.hip
 const width=(p.feminine?.931:1.019)*(formal?.94:1.)
 const sole=formal?.0211:p.runner?.034:.0336
 const darkShoe=formal?(loafer?leatherTone:0x262536):p.courier?navy:blend(p.pants,0x111a34,.378)
 const cushion=formal?(loafer?0x7b5146:0x513735):p.courier?0xcbd0d2:midsole
 const stripe=formal?0xce915a:p.clerk?p.accent:p.coat
 const joint=z=>double(k,toe,trajectory(z))
 const soleDye=formal?leatherShadow:ground
 const throat=formal?dressHeight:sneakerHeight
 // The outer-sole centreline is always at the 38 stations in support.js.
 // Offset only the waist of the shoe, the side channels and outer bevels.
 const pad=(z,u,v)=>{
   const [,w,y,,c]=last(z)
   const heel=1.-ramp(-.013,.0025,z)
   const notch=(formal?.012:.0039)*ramp(-.019,.0008,z)*(1.-ramp(.018,.073,z))
   const drop=(formal?.011:.0056)*(1.-ramp(.005,.081,z))
   const rise=(1.-.483*ramp(.112,.192,z))*sole+drop
   const bevel=.00331*ramp(.682,1.,Math.abs(u))
   const centre=notch+bevel
   const r=width*w*(.921+.068*Math.sin(v*Math.PI*.643)+.014*v)*(1.-.046*heel*(1.-v))
   const top=rise+.00171*gauss(z-.064,.061)
   return {x:x+s*c+u*r,y:y+ease(centre,top,v),z,bone:joint(z)}
 }
 // All reinforcement panels, stitches and eyelets are evaluated on the
 // same lifted surface, including the changing normal over the instep.
 const top=(z,u=0,lift=0)=>{
   const [,w,,,c]=last(z),base=pad(z,1,1).y
   const us=Math.max(-1.,Math.min(1.,u))
   const dome=(1.-us*us)**(formal?.412:.366)
   const rear=ramp(-.093,-.052,z)*(1.-ramp(.001,.033,z))
   const peak=throat(z)[1]-(formal?.027:.023)*rear*gauss(us,.655)
   const xx=w*width*(.99633-(.038+.079*gauss(z+.014,.089))*dome)
   const arch=.0046*Math.max(0,-u*s)*gauss(z-.042,.038)*dome
   const crease=(.0019*gauss(z-.11-.007*u,.0064)+.0013*gauss(z-.124-.008*u,.0036))*dome
   return {x:x+s*c+xx*u+lift*u*(1.-.845*ramp(.926,1.,Math.abs(u))),y:ease(base,peak,dome)+lift*dome-arch-crease,z,bone:joint(z)}
 }
 const long=b.size(37,15,9),wide=b.size(14,8,6)
 const phases=formal?[0,.214,.351,.462,.803,1.]:[0,.177,.263,.757,.884,1.]
 const segments=b.full?phases:[0,.313,1.]
 for(const a of pm){
   const tones=formal?[soleDye,0x322632,cushion,0x50333a,0x372833]:
      [soleDye,blend(cushion,navy,.694),cushion,blend(cushion,navy,.228),midsole]
   for(let j=0;j<segments.length-1;j++){
     const tint=b.full?tones[j]:j?cushion:soleDye
     patch(b,tint,long,1,(u,v)=>{
       const z=distance(u),q=pad(z,a,ease(segments[j],segments[j+1],v))
       if(formal&&z<-.009&&j<2)q.ink=soleDye
       if(!formal&&j===0&&z<-.022)q.ink=blend(stripe,soleDye,.461)
       return q
     },j<2?rubber:formal?leather:stretch,a>0)
   }
   if(b.full&&formal){
      line(b,blend(cushion,cream,.257),24,u=>pad(ease(-.089,.187,u),a*1.012,.638),.00092,ink,3)
   }
 }
 tread(b,pad,soleDye,stripe,cushion,derby,loafer,long)
 patch(b,darkShoe,wide,long,(u,v)=>{
   const z=distance(v),l=across(u)
   const pt=top(z,l)
   const shade=.084*gauss(z-.06,.024)*gauss(l,.591)+.104*gauss(z+.031,.058)
   pt.ink=paintTone(darkShoe,1.-shade+.158*Math.max(0,1.-l*l))
   if(!formal&&z>(b.full?.148:.135))pt.ink=p.courier?0x323849:midsole
   return pt
 },formal?leather:woven,true)
 const collarY=formal?.107:.14
 const tights=p.runner||p.feminine&&p.passenger
 const sock=tights?blend(p.pants,0x18213d,.598):loafer?0x392936:p.clerk?cream:dark
 const collar=form(b,[
   [collarY-.052,.032,.041,-.013,x],[collarY-.021,.037,.047,-.012,x],
   [collarY+.007,.038,.045,-.013,x],[.169,.035,.04,-.012,x],
   [.194,.035,.039,-.011,x],[.217,.034,.036,-.011,x],[.227,.032,.034,-.011,x]
 ].map(([y,r,h,z,x])=>{
   const taper=tights?1.-.314*ramp(.108,.143,y):1.
   return [y,r*taper,h*taper,z,x]
 }),{node:z=>[k,'knee'+s,ramp(.103,.203,z.y)],color:sock,n:b.size(15,8,7),steps:1,material:stretch})
 const trim=form(b,[
   [collarY-.041,.0428,.054,-.016,x],[collarY-.016,.047,.061,-.015,x],
   [collarY-.005,.047,.06,-.018,x],[collarY+.004,.043,.0537,-.015,x],[collarY+.007,.034,.042,-.014,x]
 ],{node:k,color:darkShoe,material:formal?leather:shell,n:b.size(20,9,7),steps:1,
   shape:q=>{
      const slope=(formal?.008:.011)*q.cos-.0099*gauss(q.cos,.474)
      const lip=ramp(collarY-.013,collarY+.004,q.y)
      q.y+=slope-.0014*q.sin*s
      q.c=blend(darkShoe,formal?leatherShadow:stripe,.319*lip)
      q.grain=.261*lip
   }})
 if(b.full){
   const trimColor=formal?blend(cushion,cream,.154):stripe
   line(b,trimColor,26,u=>trim.fit(TAU*u,collarY+.004,.00103),formal?.00148:.00211,leather)
   if(p.clerk)band(b,collar,.185,.191,blend(stripe,ground,.419),stretch,{n:18})
 }
 const toeEdge=u=>(formal?.126:.118)+.018*(1.-u*u)
 if(loafer){
    dressSaddle(b,k,top,darkShoe)
 }else{
    const toecap=derby?blend(darkShoe,cushion,.101):p.courier?0x323849:midsole
    if(b.full)patch(b,toecap,wide,8,(u,v)=>{
      const a=across(u)
      return top(ease(toeEdge(a),.191999,Math.sin(v*Math.PI*.5)),a,.00214*(1-v*v))
    },formal?leather:rubber,true)
    line(b,derby?0x8c6a5a:0x8998ad,b.size(18,8),u=>{
      const a=across(u);return top(toeEdge(a)+.001,a,.00237)
    },.00089,ink)
    if(derby)oxford(b,k,top,darkShoe)
    else sneaker(b,t,k,top,x,darkShoe,stripe)
 }
}
function tread(b,pad,sole,stripe,cushion,derby,loafer,long){
 const dress=derby||loafer
 const recess=dress?0x49323a:0x343d55
 patch(b,sole,b.full?6:2,long,(u,v)=>{
   const x=2*u-1,z=distance(v),q=pad(z,x,0)
   if(b.full){
      const gutter=ramp(.017,.32,Math.abs(x))*(1.-ramp(.77,.97,Math.abs(x)))
      q.y+=.0037*gutter
      q.ink=blend(sole,recess,.874*gutter)
   }
   return q
 },rubber)
 if(!b.full)return
 // Keep one continuous support rib. Recess the rest and lay in pads
 // either side in mirrored chevrons, with separate heel and forefoot.
 const shoulder=dress?0x322631:blend(sole,stripe,.212)
 for(const s of pm){
   for(let i=0;i<9;i++){
     const heel=i<3
     const z=heel?-.078+i*.018:.055+(i-3)*.0192
     const dye=i===0||i===7?shoulder:sole
     patch(b,dye,3,3,(x,v)=>{
       const u=.133+x*(.69+.046*(i%2))
       const y=z+.0123*v+(heel?.012:-.008)*x
       const q=pad(y,s*u,0)
       q.y+=.00021+.0022*(1.-Math.sin(v*Math.PI))
       return q
     },rubber,s<0)
   }
 }
 const coat=dress?blend(cushion,sole,.44):blend(cushion,stripe,.614)
 patch(b,coat,4,4,(u,v)=>{
   const z=ease(-.007,.037,v)
   const q=pad(z,(u-.5)*(.756+.251*Math.sin(v*Math.PI)),0)
   q.y-=.00039
   return q
 },rubber)
 for(let i=0;i<3;i++){
   patch(b,sole,2,1,(u,v)=>{
     const q=pad(.0003+i*.009+.0053*v-.004*u,(u-.5)*(.542-.091*i),0)
     q.y-=.001
     return q
   },rubber)
 }
}
// Almond-toe loafer with rolled apron seam, strap and a surface-fitted
// brass bit. Nothing is parented to a floating rectangular accessory.
function dressSaddle(b,k,top,color){
 const apron=blend(color,0xaa624d,.118)
 const curve=t=>{
   const a=(t-.5)*Math.PI
   return top(.057+.109*Math.cos(a),.718*Math.sin(a),.00369)
 }
 if(b.full){
   patch(b,apron,12,7,(u,v)=>{
      const a=(u-.5)*Math.PI
      return top(.053+.113*v*Math.cos(a),.717*Math.sin(a),.00288)
   },leather,true)
 }
 line(b,0x81524b,b.size(21,10),curve,b.full?.00218:.00117,leather)
 patch(b,blend(color,0x945746,.192),b.size(14,7),b.size(3,1),(u,v)=>{
    const a=across(u)*.998
    return top(.058+.029*v-.023*a*a,a,.00457)
 },leather,true)
 if(!b.full)return
 line(b,0xb48a70,27,t=>{
   const a=(t-.5)*Math.PI
   return top(.057+.103*Math.cos(a),.673*Math.sin(a),.00341)
 },.00083,ink,3)
 for(const a of pm){
   const pts=[]
   for(let j=0;j<=12;j++){
      const r=j*TAU/12
      const u=.416*a+.193*Math.cos(r)
      const z=.073-.0077*Math.sin(r)-.023*u*u
      pts.push(top(z,u,.00743))
   }
   strip(b,k,0xd1a259,pts,.00161,metal,5)
   line(b,0x7a4542,6,t=>top(.067-.018*t,a*(.588+.291*t),.0072),.00407,leather)
   const end=top(.066,a*.657,.0117)
   b.oval(end.bone,0xe7bc73,[end.x,end.y,end.z],[.0034,.0027,.0034],Q(.274,0,-a*.617),metal,.834,7,4)
 }
 line(b,0xe9c67f,6,t=>top(.073,(t-.5)*.612,.00711),.00254,metal,6)
}
function oxford(b,k,top,color){
 const face=blend(color,0x754736,.133)
 for(const s of pm){
   patch(b,face,b.size(13,7),b.size(4,2),(u,v)=>{
      const z=ease(.018,.085,u)-.029*(1.-v)**2
      return top(z,s*ease(.986,.112+.034*u,v),.00194)
   },leather,s>0)
   line(b,0x72524a,b.size(12,6),f=>top(.085-.029*(1-f)**2,s*ease(.931,.171,f),.00283),.00088,ink,3)
 }
 const cord=blend(color,0x946551,.157)
 for(let i=0;i<(b.full?4:3);i++){
   const z=.039+.0127*i
   line(b,cord,b.full?7:4,u=>top(z+u*.0024,.634*(u-.5),.00423),.00191,woven)
   if(b.full){
     for(const side of pm){
        const a=top(z,.314*side,.0037)
        b.oval(a.bone,0x69504b,[a.x,a.y,a.z],[.0037,.0014,.0034],Q(-.549,0,-.286*side),metal,.734,6,3)
     }
   }
 }
}
function sneaker(b,t,k,top,x,base,stripe){
 const p=b.p,liner=blend(base,midsole,.51)
 const tongue=blend(p.coat,ground,p.courier?.29:.523)
 patch(b,tongue,8,7,(u,v)=>{
   const z=.023+v*.089,pt=top(z,(2*u-1.)*.501,.005)
   pt.y+=.0091*gauss(z-.035,.027)
   return pt
 },shell,true)
 for(const side of pm){
   const rear=(u,v)=>{
      const z=ease(-.081,.039,u)-.032*v*u
      return top(z,side*ease(.968,.463+.303*u,v),.00371+.00237*(1.-u)*(1.-v))
   }
   patch(b,blend(base,stripe,.643),b.size(12,6),3,rear,leather,side>0)
   const support=(u,v)=>{
      const z=ease(-.043,.111,u)-.023*Math.sin(v*1.687)*u
      const angle=ease(.967,.714+.161*Math.sin(u*6.51),v)
      return top(z,side*angle,.00361)
   }
   patch(b,stripe,b.size(15,8),b.size(4,2),support,leather,side>0)
   const stay=(u,v)=>{
      const z=ease(.026,.109,u)-.0067*(1.-v)
      return top(z,side*ease(.779,.386+.129*u,v),.00563)
   }
   patch(b,blend(base,ground,.159),b.size(9,5),3,stay,leather,side>0)
   line(t,blend(midsole,stripe,.438),b.size(15,8),u=>stay(u,.174),.00087,ink,3)
   const dart=(u,v)=>{
     const a=.374+.123*u+.179*v+.051*Math.sin(v*Math.PI)
     const q=support(a,.08+.901*v)
     q.x+=side*.00293
     q.y+=.00086
     return q
   }
   patch(b,blend(midsole,p.accent,.213),b.size(5,3),4,dart,resin,side>0)
   if(b.full){
     line(t,blend(stripe,navy,.336),4,t=>dart(t,.189),.00108,ink)
     line(t,liner,12,u=>rear(u,.377),.00088,ink,3)
     for(let i=0;i<4;i++){
       const z=.0395+.0154*i
       const m=top(z,.482*side,.0075)
       t.oval(m.bone,0x9998a3,[m.x,m.y,m.z],[.0039,.0016,.0041],Q(-.496,0,-side*.573),metal,1,7,3,0)
     }
   }
 }
 const laces=b.full?4:3
 for(let i=0;i<laces;i++)for(const side of pm){
   const z=.035+.0154*i
   line(t,midsole,b.full?7:4,u=>{
      const v=side*(u*2.-1.),pt=top(z+u*.013,v*.483,.0086)
      pt.y+=.0092*gauss(z-.033,.026)+.0031*(1.-v*v)+.00123*side
      return pt
   },.00232,woven,b.full?5:4)
 }
 if(b.full){
   const v=top(.032,0,.0164)
   b.box(k,cream,[x,v.y,v.z],[.014,.0023,.008],Q(.318),woven,.5)
   t.box(k,stripe,[x,v.y+.0024,v.z+.0022],[.009,.002,.0029],Q(.318),resin,.5)
   b.tube(k,stripe,[[x,.078,-.091,.007,.0013],[x,.115,-.089,.009,.002],
     [x,.146,-.083,.009,.0019],[x,.155,-.078,.009,.0018],
     [x,.155,-.065,.009,.0018],[x,.138,-.064,.009,.0017]],8,shell,V(1,0,0),.478,.3)
   for(const h of [.122,.128])t.line(k,liner,[[x-.009,h,-.0897],[x+.009,h,-.0897]],.00086,ink,4)
 }
}
