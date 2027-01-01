import {Q,pm,blend,ramp,ease,gauss,metal,ink,lens,cream,gold,navy,dark,face,paintTone,woven,leather,stretch,rubber,shell,resin} from './tailor.js'
import {form,patch,line,welt,band} from './form.js'
// Cross-sections at wrist, extensor mass, olecranon, deltoid and shoulder
// seam. The inside of the shoulder stays on the yoke as the arm is raised.
function skinBind(q,s){
 const f='fore'+s,e='elbow'+s,u='upper'+s
 if(q.y<.873)return ['wristRoll'+s,f,ramp(.837,.873,q.y)]
 if(q.y<1.042)return [f,e,ramp(.876,1.024,q.y)]
 if(q.y<1.155)return [e,u,ramp(1.041,1.149,q.y)]
 const near=Math.max(0,-q.sin*s)
 const shoulder=ramp(1.289,1.417,q.y)*(.374+.412*near)
 return [u,'collar'+s,shoulder]
}
function forearm(b,s){
 const {p}=b,x=s*p.shoulder
 const map=[
  [.825,.0174,.023,.0],[.84,.019,.024,.001],[.86,.022,.025,.002],
  [.914,.027,.03,.003],[.973,.034,.037,.002],[1.014,.037,.038,.001],
  [1.069,.034,.035,-.002],[1.081,.033,.036,-.003],[1.091,.032,.037,-.0041],
  [1.101,.0318,.036,-.003],[1.111,.032,.034,.0],
  [1.148,.036,.037,.002],[1.197,.042,.046,.002],[1.258,.039,.046,-.003]
 ]
 const top=p.field?1.019:p.sailor||p.clerk&&!p.feminine?1.127:1.171
 const sections=map.filter(row=>row[0]<top+.073).map(([y,w,d,z])=>{
    const cover=1.-.441*ramp(top-.053,top+.044,y)
    return [y,w*p.arm*cover,d*p.arm*cover,z,x]
 })
 return form(b,sections,{
   n:b.size(16,9,6),steps:1,node:q=>skinBind(q,s),color:p.skin,material:face,
   shape:q=>{
     q.x+=s*(.0039*gauss(q.y-1.009,.046)-.00156*gauss(q.y-.879,.023))
     q.c=blend(p.skin,p.flush,.167*gauss(q.y-1.09,.039)*(.811-.461*q.cos))
   }
 })
}
function cuffButtons(b,sleeve,s){
 for(let i=0;i<3;i++){
   const p=sleeve.fit(s*(1.83+.015*i),.896+i*.014,.0016)
   b.oval(p.bone,i===2?gold:0x322b38,[p.x,p.y,p.z],[.0027,.00514,.0054],Q(0,-.218*s),metal,.833,8,4,.311)
 }
}
const plain=[
 [.871,.037,.038,.001],[.876,.041,.043,.001],[.889,.041,.044,.0],
 [.908,.04,.045,.001],[.95,.042,.047,.001],[.983,.044,.048,.0],[1.026,.048,.05,.001],
 [1.078,.047,.052,-.001],[1.089,.044,.05,-.003],[1.103,.045,.048,-.002],
 [1.122,.049,.05,.0],[1.168,.052,.056,.0],[1.245,.052,.06,-.001],[1.295,.055,.065,-.002],
 [1.328,.059,.069,-.003],[1.363,.061,.072,-.004],[1.379,.055,.069,-.004],
 [1.394,.042,.056,-.005],[1.402,.023,.038,-.004],[1.407,.005,.009,-.002]
]
const loose=[
 [.847,.028,.032,.001],[.854,.035,.037,.001],[.891,.038,.04,.001],[.902,.043,.046,.0],
 [.909,.055,.054,.0],[.93,.061,.06,.0],[.954,.056,.057,.0],[1.004,.06,.066,.0],
 [1.027,.057,.067,-.001],[1.056,.057,.061,-.002],[1.087,.057,.062,-.004],
 [1.104,.053,.056,-.002],[1.123,.058,.06,-.001],[1.143,.063,.064,-.001],
 [1.186,.062,.068,-.002],[1.223,.065,.071,-.002],[1.297,.069,.075,-.004],
 [1.333,.071,.079,-.005],[1.363,.069,.078,-.006],[1.385,.058,.072,-.005],
 [1.401,.036,.049,-.004],[1.407,.009,.022,-.001]
]
const pressed=[
 [1.127,.042,.046,.0],[1.132,.05,.053,.0],[1.151,.051,.055,.001],[1.159,.048,.052,.001],
 [1.166,.052,.057,.001],[1.176,.054,.059,.002],[1.203,.053,.058,.002],
 [1.244,.056,.062,.0],[1.289,.057,.065,-.003],[1.332,.062,.072,-.004],
 [1.359,.062,.071,-.005],[1.379,.054,.068,-.005],[1.394,.037,.047,-.004],
 [1.4,.019,.032,-.004],[1.401,.001,.003,-.004]
]
const rollup=[
 [1.019,.038,.044,.002],[1.026,.05,.053,.002],[1.039,.05,.052,.001],
 [1.054,.054,.057,.002],[1.063,.053,.056,.002],[1.07,.048,.052,.001],
 [1.082,.055,.056,.0],[1.095,.056,.057,-.001],[1.104,.053,.056,-.003],
 [1.114,.059,.065,-.002],[1.134,.061,.063,.001],[1.166,.059,.063,.001],
 ...pressed.slice(6)
]
const athletic=[
  [1.165,.039,.043,.001],[1.17,.044,.046,.001],[1.181,.044,.047,.001],
  [1.202,.046,.049,.001],[1.211,.045,.049,.001],
  [1.252,.049,.056,-.001],[1.307,.056,.061,-.003],
  [1.34,.061,.07,-.004],[1.362,.061,.071,-.004],[1.382,.052,.065,-.004],
  [1.397,.038,.051,-.004],[1.405,.008,.017,-.004]
]
const short=[
 [1.171,.043,.046,.0],[1.176,.049,.052,.0],[1.184,.05,.053,.0],[1.203,.049,.053,.0],
 [1.213,.053,.056,.0],[1.231,.064,.064,.0],[1.259,.065,.069,.0],[1.305,.064,.071,-.003],
 [1.338,.065,.074,-.004],[1.366,.061,.072,-.004],[1.385,.049,.065,-.004],
 [1.397,.035,.047,-.003],[1.404,.012,.024,-.002],[1.405,.005,.007,-.002]
]
export function sleeves({body:b,trim:t},s){
 const p=b.p,service=p.clerk||p.runner||p.sailor||p.field,work=p.courier&&!p.runner,office=p.commuter&&!p.runner
 const outer=work||p.passenger
 const skin=service?forearm(b,s):null
 const waiter=p.clerk&&!p.feminine
 const rows=p.field?rollup:p.runner?athletic:(waiter||p.sailor)?pressed:service?short:office?plain:loose
 const x=s*p.shoulder
 const cloth=work?shell:p.runner?stretch:woven
 const shape=p.trench?1.067:office?.941:work?.878:p.runner?.964:waiter?.948:1.
 const garment=form(b,rows.map(([y,w,d,z])=>{
   const shoulder=ramp(1.309,1.407,y)
   const taper=shape*p.arm*(1.-.11*shoulder)
   return [y,w*taper,d*taper,z,x-s*.057*shoulder]
 }),{color:p.coat,n:b.size(19,10,6),steps:1,material:cloth,node:q=>skinBind(q,s),
    shape:q=>{
      const under=s*q.sin<0,face=Math.max(0,q.cos)
      const fold=(.00347*Math.cos(q.a*3.+q.y*26.+s)+.00244*Math.sin(q.a*7.+q.y*19.))
      const flex=gauss(q.y-1.112,.068)
      const wrist=gauss(q.y-.923,.039)
      const hang=p.runner?.26*gauss(q.y-1.233,.056):service?gauss(q.y-1.241,.053):wrist
      const bulge=fold*(flex+hang*1.41+gauss(q.y-1.318,.068)*.603)
      const pleat=(.0067*gauss(q.y-1.089-.009*s*q.sin,.009)+.0034*gauss(q.y-1.119+.011*s*q.sin,.007))*flex*face
      const drift=q.y>=1.303?0:service?.0035:office?.0038:.0059
      q.x+=s*drift+q.sin*bulge
      q.z+=q.cos*bulge-pleat
      q.y+=.0047*flex*q.sin+.0069*hang*Math.sin(q.a*3.+s)
      q.y-=ramp(1.335,1.398,q.y)*(.0078+.0049*s*q.sin)
      const join=ramp(1.365,1.394,q.y)
      const slope=1.433-.316*Math.abs(q.x)-.047*Math.abs(q.z)
      q.y-=join*Math.max(0,q.y-slope+.0016)
      if(work&&q.y>1.307)q.c=navy
      if(p.passenger&&!service&&q.y>1.355)q.c=blend(p.coat,p.accent,.257)
      if(service&&q.y<(p.field?1.068:waiter||p.sailor?1.157:1.205))q.c=p.field?0x9fbcaa:cream
      if(p.sailor&&q.y>1.338)q.c=cream
      if(p.runner&&q.y<1.208)q.c=navy
      if(outer&&!service&&q.y<.906)q.c=blend(p.pants,navy,.483)
      q.grain=Math.max(under?.036:0,18*pleat+.219*hang*gauss(bulge+.004,.0031))
      q.c=paintTone(q.c,1.+Math.min(.086,13*bulge)-.046*(+under))
    }
 })
 if(service){
    // A turned-back hem covers the inside of the cuff as the wearer
    // raises a forearm. The exposed arm underneath remains continuous.
    const end=rows[0][0]
    patch(b,blend(p.coat,navy,.452),b.size(19,10),1,(u,v)=>{
       const arc=u*2*Math.PI
       const edge=garment.fit(arc,end)
       const inner=skin.fit(arc,end+.008,-.0021)
       return v?edge:inner
    },woven)
    const trim=p.field?0x31564f:p.accent
    const hem=p.field?1.027:waiter||p.sailor?1.136:1.182
    band(b,garment,hem,hem+.008,trim,stretch,{n:b.size(22,10)})
    if(b.full){
      const thread=blend(trim,p.coat,.357)
      line(b,trim,27,t=>garment.fit(t*Math.PI*2,hem-.006,.0011),.00158,woven,4)
      line(b,thread,27,t=>garment.fit(t*Math.PI*2,hem+.015,.0011),.00126,woven,4)
      if(waiter||p.field){
         const rail=p.field?1.17:1.244,edge=p.field?.017:.012
         patch(b,blend(trim,p.coat,.731),3,8,(u,v)=>{
            const y=hem+.009+v*(rail-hem-.009)
            return garment.fit(s*1.467+(u-.5)*edge*2./.069,y,.00332)
         },woven)
         const pin=garment.fit(s*1.461,rail-.011,.0068)
         b.oval(pin.bone,gold,[pin.x,pin.y,pin.z],[.0023,.0044,.0044],Q(),metal,.834,9,4)
      }
    }
    if(p.runner&&s<0){
       const y=1.267
       band(b,garment,y-.026,y+.029,navy,stretch,{n:b.size(19,10),lift:.0038})
       const q=garment.fit(-1.514,y,.0069)
       b.box(q.bone,0x20324b,[q.x,q.y,q.z],[.008,.039,.031],Q(-.082,.038),rubber,.416,b.size(9,6),5)
       if(b.full){
          b.box(q.bone,0x141d30,[q.x-.0067,q.y,q.z],[.004,.032,.024],Q(-.082,.038),resin,.534,9,4)
          for(let i=0;i<3;i++){
            t.box(q.bone,i===0?cream:p.accent,[q.x-.011,q.y+.008-i*.011,q.z+.004*i],[.0014,.00238,.0134-i*.0031],Q(.04,.014),lens,.371,7,3)
          }
       }
    }
    if(p.sailor){
       band(b,garment,1.321,1.344,cream,woven,{n:b.size(21,9)})
       if(b.full)line(t,p.coat,24,u=>garment.fit(u*2*Math.PI,1.332,.00216),.00212,ink,4)
    }
    if(s>0&&!b.small){
      const node='fore'+s
      const wrist=form(b,[[.871,.0262,.0294,.002,x],[.873,.0277,.0312,.002,x],
        [.892,.0291,.0324,.002,x],[.894,.0273,.0308,.002,x]]
       .map(([y,w,h,z,x])=>[y,w*p.arm,h*p.arm,z,x]),{
       node,color:p.runner?navy:0x3e2c31,n:b.size(19,10),steps:1,material:leather})
      const pos=wrist.fit(1.571,.883,.0031)
      b.box(node,0x998263,[pos.x,pos.y,pos.z],[.004,.015,.014],null,metal,.594,10,5)
      b.box(node,dark,[pos.x+.003,pos.y,pos.z],[.002,.013,.012],null,resin,.651,10,5)
      if(b.full){
         t.line(node,0xa1dddc,[[pos.x+.0052,pos.y+.007,pos.z],[pos.x+.0052,pos.y,pos.z],[pos.x+.0052,pos.y-.004,pos.z+.004]],.0009,lens)
         t.oval(node,gold,[pos.x+.0053,pos.y,pos.z],[.0009,.00151,.00152],null,metal,1,7,3,0)
         line(t,0x906847,18,u=>wrist.fit(u*Math.PI*2,.876,.00081),.00073,ink,3)
      }
    }
 }else if(office){
    if(p.trench){
      const leatherTone=0x9a623e
      band(b,garment,.906,.942,0xbf8e5e,woven,{lift:.00326,n:b.size(23,11)})
      const A=garment.fit(s*1.388,.923,.007)
      b.box(A.bone,gold,[A.x,A.y,A.z],[.004,.016,.016],Q(.031,.114*s),metal,.42,8,5)
      b.box(A.bone,leatherTone,[A.x+s*.002,A.y,A.z],[.0039,.011,.012],Q(.031,.114*s),leather,.34,8,5)
    }
    const cuff=form(b,[[.851,.024,.028,0,x],[.854,.031,.033,0,x],[.88,.032,.034,0,x],[.89,.03,.03,0,x]],{
       n:b.size(16,8,6),steps:1,node:q=>skinBind(q,s),color:cream,material:woven})
    if(b.full){
      if(!p.trench)cuffButtons(b,garment,s)
      welt(b,cuff,.858,0xe2d0ba,.00106,ink)
      welt(b,garment,.881,blend(p.coat,navy,.257),.00119,woven)
    }
 }else{
   const strip=work?p.accent:blend(p.coat,cream,.229)
   band(b,garment,.865,.874,strip,stretch)
   if(work)band(b,garment,1.263,1.281,p.accent,resin)
   if(b.full){
     for(const h of [.857,.881,.89])welt(b,garment,h,blend(dark,p.coat,.217),.00119,stretch)
     band(b,garment,1.291,1.297,cream,woven)
     const pos=garment.fit(s*1.65,1.217,.0032)
     b.box(pos.bone,navy,[pos.x,pos.y,pos.z],[.0065,.031,.027],Q(.071,0,.06),rubber,.436,12,5)
     for(let j=0;j<3;j++)t.box(pos.bone,j===2?p.accent:cream,[pos.x+s*.0065,pos.y+.013-j*.012,pos.z],[.00134,.0029,.0161-j*.003],Q(.164),ink,.39,7,3)
   }
 }
 if(b.full){
   const thread=blend(p.coat,cream,.149)
   line(b,thread,22,u=>garment.fit(s*(1.912+.087*Math.cos(u*2)),ease(service?1.218:.925,1.361,u),.00096),.00089,woven)
 }
}
