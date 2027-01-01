import {pistons} from './pistons.js'
import {lerp,soft,sat,U} from './forge.js'
import {axles} from './wheels.js'
export const planeX=677,planeY=352,planeZ=407
function dock(node,x,y,z,sx=1,sy=1,sz=1){
 node.position.set(x*U,-y*U,z*U);node.scale.set(sx,sy,sz)
}
function show(node,t){
 node.visible=t>.0005
 return node.visible
}
const lock=x=>soft(.01,.96,x)+.027*Math.sin(Math.PI*soft(.79,1,x))
export function transform(s,rig){
 const {air,water,travel,steer,spin=0,roll=0,time=0}=s
 const {wheels,fins,sea,wings,rests}=rig
 const supported=s.mount==null?0:1-soft(.71,.985,s.mount)
 for(const {side,pad,stand} of rests){
   const hold=(s.mountSide??1)===side?soft(.17,.87,s.plant??0):0
   const slide=Math.max(s.mount==null?0:1-soft(.785,.907,s.mount),hold)
   pad.position.z=(100-53*slide)*U
   stand.rotation.z=-1.884*(1-supported)
   stand.scale.z=lerp(.185,1,supported)
   stand.visible=supported>.001
 }
 const float=sat(air+water),turn=soft(.24,.96,float)
 const {fold,sweep,wingLock:wing,canopyOpen:open,hydroDeploy:deploy,flapSlide:slide,noseBite:bite}=rig.aero.articulation(air,water)
 const frac=float>.001?air/float:0,fly=soft(0,1,frac)
 const boat=soft(.04,.67,water)
 // Withdraw the two bridged suspension modules before canting the tyres.
 for(let i=0;i<2;i++){
   const r=wheels[i],s=i?-1:1,[x,y,rad]=axles[i]
   r.wheel.rotation.z=travel/(rad*U)+s*spin*soft(.83,1,air)
   r.yaw.rotation.y=i?0:steer*(1-fold)
   const q=soft(0,.56,float)
   dock(r.strut,lerp(x,i?778:442,q),lerp(y,i?371:406,q),0,1-.42*q,1-.14*q,1-.44*q)
   const angle=-s*Math.PI*.5*fold
   const spread=fly*s*planeZ*(.82*soft(.07,.62,float)+.18*sweep)
   const x2=lerp(i?965:321,planeX,fly)
   const y2=lerp(i?391:417,planeY,fly)
   dock(r.hub,lerp(x,x2,sweep),lerp(y,y2,turn)+Math.sin(fold*Math.PI)*28,spread)
   r.hub.rotation.x=angle
   fins[i].rotation.x=-.156*open-.28*wing
   fins[i].rotation.z=.133*wing+.042*deploy
   fins[i].rotation.y=-.263*wing-.1*deploy
 }
 const k=sea.keel
 if(show(k,boat)){
    dock(k,558-2*boat,399+21*boat,0,.296+.704*deploy,.38+.62*boat,.38+.62*boat)
 }
 for(let i=0;i<2;i++){
   const {bow,rear,struts}=sea.halves[i]
   if(show(bow,open)){
     // A single tip spans the two configurations. Rotate about the root,
     // then run the nested chord extension out to meet the fan shroud.
     const u=soft(.246,.95,air)
     dock(bow,lerp(575,594,u),lerp(427,351,u),lerp(39,lerp(362,592,soft(.35,1,air)),open),
         .34+(.66-.087*u)*open,.57+open*(.43-.267*u),.31+.69*open)
     bow.rotation.y=u*Math.PI*.5
     bow.rotation.x=.006*u
   }
   if(show(rear,boat))dock(rear,lerp(566,589,deploy),lerp(397,427,deploy),lerp(49,362,deploy),.45+.55*deploy,.62+.38*boat,.52+.48*boat)
   struts.forEach((p,j)=>{
     if(show(p,boat)){
       dock(p,lerp(j?710:483,j?913:408,deploy),lerp(369,358,deploy),lerp(35,117,deploy),.82+.18*boat,.82+.18*boat,.282+.718*deploy)
       p.rotation.x=.54*(1-deploy)
     }
   })
 }
 const nose=wings.nose
 if(show(nose,bite))dock(nose,lerp(498,474,bite),371,0,.32+.68*bite,.47+.53*bite,.67+.33*bite)
 for(let i=0;i<2;i++){
   let {flap,root,case:c,fan}=wings.pair[i]
   const launch=lock(soft(.18,.958,air))
   let brace=soft(.05,.8,air)
   if(show(c,launch)){
     dock(c,planeX,lerp(405,planeY,launch),lerp(74,planeZ,soft(.11,.814,air)),.422+.578*launch,.45+.55*launch,.216+.784*launch)
     c.rotation.x=(1-launch)*.47
     fan.rotation.y=spin
   }
   if(show(root,brace))dock(root,620,lerp(378,360,brace),lerp(46,140,brace),.453+.547*brace,.71+.29*brace,.38+.62*brace)
   if(show(flap,slide)){
     dock(flap,lerp(586,663,slide),lerp(381,352,slide),lerp(102,593,slide),.42+.58*slide,.84+.16*slide,.35+.65*slide)
     flap.rotation.y=(1-slide)*.73
     flap.rotation.z=-(i?1:-1)*roll*.061
   }
 }
 pistons(rig.rods,wheels,sea,wings,float,air)
}

