// One physical prop. Dimensions and the rim contact are in the same
// metre-based coordinate system as the character's hand solver.
import * as T from 'three'
import {smoothstep,lerp,clamp} from '@arcforge2/core'
import {Pattern,Q,V,TAU,blend} from './weave.js'
const H='can',radius=.0268,cap=.0228
const rim=V(0,.0567,-cap),lift=V(0,.014,0)
const mouth=V(0,-.084,.105)
const silver=0xd5dfec,navy=0x1b3144,orange=0xfd5724,citrus=0xffb831,cream=0xfff4cb,jade=0x00a987
function makeCan(){
 const b=new Pattern({detail:true},{[H]:{i:0}})
 // Slightly inset base, rolled aluminium seams, shoulders and lid recess.
 const rings=[[-.057,0,navy],[-.057,.02,navy],[-.0567,.0227,silver],[-.055,.0232,0x6d859d],
  [-.052,.0247,cream],[-.048,radius,citrus],[-.029,radius,0xf97f27],[.026,radius,orange],
  [.045,radius,0xe64521],[.048,.0263,cream],[.0523,.0232,cream],[.053,.0227,0x678193],
  [.055,.0234,silver],[.056,.0234,0x758fa5],[.0567,cap,0xffffff],[.0565,.0218,0xffffff],
  [.0556,.0214,0x617790],[.054,.0211,0x8da0b5],[.054,.0198,silver],[.054,0,silver]]
 b.loft(H,silver,rings.map(([y,d,c])=>[y,d,d,0,0,H,c]),40)
 b.oval(H,navy,[0,.0543,-.0107],[.0065,.0008,.0087],null,0,.82,16,5)
 b.oval(H,0x849ab2,[0,.0546,.0054],[.0058,.0011,.0114],null,0,.68,16,5)
 b.oval(H,0xd7e2e8,[0,.0554,.0058],[.0056,.0007,.0113],null,0,.71,16,4)
 b.oval(H,0x516577,[0,.056,.0094],[.0031,.0004,.0039],null,0,1,10,4)
 b.oval(H,0x6a8998,[0,.0562,.0007],[.0019,.0005,.0019],null,0,1,10,4)
 const on=(a,y,bias=0)=>[Math.sin(a)*(radius+bias),y,Math.cos(a)*(radius+bias)]
 const stripe=(y,d,c,tilt)=>b.patch(H,c,46,1,(u,v)=>{
   const a=u*TAU
   return on(a,y+v*d+tilt*Math.sin(a-.36),.00021)
 })
 stripe(-.047,.013,jade,.0009);stripe(-.036,.0026,cream,.0032)
 stripe(.031,.0028,cream,.009);stripe(.035,.002,jade,.009)
 // Two citrus wheels printed directly onto the cylinder, with a raised
 // ivory rind, eight pulp segments and leaves on the outer rim.
 for(const front of [1.19,1.19-Math.PI]){
  const piece=(start,end,r0,r1,c,z)=>b.patch(H,c,Math.max(4,Math.ceil((end-start)*6)),1,(u,v)=>{
    const a=lerp(start,end,u),r=lerp(r0,r1,v)
    return on(front+Math.sin(a)*r/radius,Math.cos(a)*r+.001,z)
  })
  piece(0,TAU,0,.0198,cream,.00032)
  for(let i=0;i<8;i++)piece((i+.066)*TAU/8,(i+.93)*TAU/8,.0021,.0172,i%2?0xff8527:citrus,.00051)
  for(const s of [-1,1])b.patch(H,jade,7,1,(u,v)=>on(front+s*(.08+u*.476),.0205+.0065*u+.0046*(v*2-1)*Math.sin(Math.PI*u),.0006))
  for(let j=0;j<3;j++)b.patch(H,cream,4,1,(u,v)=>on(front-.43+.318*j+.164*u+.109*v,-.028+.0053*v+.001*j,.00073))
 }
 for(let i=0;i<18;i++){
   const a=(i*2.39996)%TAU,y=.035-.069*((i*.618034)%1),r=.00047+.00029*(i%3)
   b.oval(H,0xfff5d6,on(a,y,.00046),[r,r*1.39,r],null,0,1,6,4)
 }
 const g=b.geometry()
 for(const k of ['skinIndex','skinWeight','weave'])g.deleteAttribute(k)
 const m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
 const mesh=new T.Mesh(g,m)
 mesh.name='冰橘汽水 / 240 mL';mesh.visible=false
 return mesh
}
function hotDrink(kind){
 const dark=kind==='coffee',body=dark?0xeee8d6:0xfaf2df,band=dark?0x206258:0xb84e30
 const ink=dark?0xf5c66e:0xffdfa6,lid=dark?0x333945:0xffeee3
 const p=new Pattern({detail:true},{[H]:{i:0}})
 // Tapered paperboard, sleeve, two pressed lid beads and a sipping aperture.
 const profile=[
  [-.059,0,body],[-.059,.0213,body],[-.058,.0227,0xc2af98],[-.055,.0229,body],
  [-.037,.0243,body],[-.032,.0247,body],[-.0317,.0256,band],[-.0308,.0258,band],
  [.0166,.0289,band],[.017,.0288,ink],[.0173,.0278,body],
  [.041,.0294,body],[.042,.0308,lid],[.043,.0311,lid],[.046,.0311,lid],[.0474,.0302,lid],
  [.048,.0271,lid],[.053,.0265,lid],[.0557,.0263,lid],[.0567,.0239,lid],[.0567,.0209,lid],
  [.051,.0195,lid],[.0505,0,lid]]
 p.loft(H,body,profile.map(([y,r,c])=>[y,r,r,0,0,H,c]),40)
 p.oval(H,navy,[0,.0567,-.0228],[.00531,.00023,.00127],null,0,1,14,4)
 p.oval(H,navy,[0,.05071,.011],[.00064,.0002,.00064],null,0,1,8,4)
 for(const side of [1,-1]){
  for(let j=0;j<3;j++){
   p.patch(H,ink,14,1,(u,v)=>{
    const a=side*PI*.5+1.079*(u-.5)
    const y=-.017+j*.0068+Math.sin((u-.5)*5.67)*.00457+.00191*v
    const r=.02823+.0655*y
    return [Math.sin(a)*r,y,Math.cos(a)*r]
   })
  }
 }
 const geo=p.geometry()
 for(const k of ['skinIndex','skinWeight','weave'])geo.deleteAttribute(k)
 return geo
}
const PI=Math.PI
const ramp=smoothstep
export function createSoda(root){
 const prop=makeCan();root.add(prop)
 const variants={can:prop.geometry}
 let phase=0,raise=0,sip=0,show=0,down=0
 const q=new T.Quaternion(),lip=V(),contact=V(),centre=V()
 const state={raise,sip,show,down,phase}
 function sample(dt,input){
  if(input.mode!=='drink'){
   phase=0;show=raise=sip=down=0;prop.visible=false
  }else{
   const kind=input.product==='coffee'||input.product==='bakery'?input.product:'can'
   prop.geometry=variants[kind]??(variants[kind]=hotDrink(kind))
   prop.name=kind==='coffee'?'潮汐焙所 · 海盐拿铁':kind==='bakery'?'灯塔面包 · 热牛奶':'冰橘汽水 / 240 mL'
   phase=Math.min(1.82,input.phase??(phase+dt))
   raise=ramp(.279,.886,phase)*(1-ramp(1.252,1.711,phase))
   sip=ramp(.82,1.086,phase)*(1-ramp(1.217,1.447,phase))
   show=ramp(.172,.224,phase)*(1-ramp(1.637,1.768,phase))
   down=ramp(1.27,1.79,phase)
  }
  Object.assign(state,{raise,sip,show,down,phase})
 }
 function aim(pose,target){
  const amount=state.raise
  const tilt=.032+.425*amount+.318*state.sip
  q.copy(pose.headQ).multiply(Q(-tilt))
  lip.copy(mouth).applyQuaternion(pose.headQ).add(pose.head)
  centre.copy(rim).add(lift).applyQuaternion(q).negate().add(lip)
  const reach=V(-.217,1.157,.465).lerp(V(-.267,.981,.201),state.down)
  target.point.lerp(reach.lerp(centre,amount),state.weight)
  const arc=Math.sin(Math.PI*amount)*state.weight
  target.point.x-=.067*arc;target.point.z+=.014*arc
  target.axis.lerp(V(0,1,0).applyQuaternion(q),state.weight).normalize()
  target.pole.lerp(V(-.673,-1.11,-.47).lerp(V(-.84,-1.371,.393),amount),state.weight)
  target.away*=1-state.weight
  target.close=lerp(target.close,.899,state.weight*state.show)
 }
 function place(pose,rig){
  prop.visible=show>.01
  if(!prop.visible){state.gap=null;return}
  const grasp=pose.contacts[0]
  prop.position.copy(lift).applyQuaternion(q).add(grasp.centre)
  prop.quaternion.copy(q)
  prop.scale.setScalar(clamp(show,.001,1))
  grasp.fingerPose={curl:[1,.91,.89,.91,.948],spread:.035,thumb:-.05}
  contact.copy(rim).applyQuaternion(q).add(prop.position)
  state.gap=contact.distanceTo(lip)
 }
 return {prop,state,sample,aim,place,dispose(){prop.removeFromParent();for(const g of Object.values(variants))g.dispose();prop.material.dispose()}}
}
