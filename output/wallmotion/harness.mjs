import {Vector3,Euler,Quaternion,Matrix4} from 'three'
import {makePose} from '../../game/tps/pose.js'
import {makeProps} from '../../game/tps/props.js'
import {createInteraction} from '../../assets/character/residents/interaction.js'
import {createCityHero} from '../../game/actors/city-hero.js'
const {sin,cos,PI,max,min,abs}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const a=v=>v?.isVector3?v.toArray().map(q=>+q.toFixed(3)):v?.isQuaternion?new Euler().setFromQuaternion(v,'YXZ').toArray().slice(0,3).map(q=>+(q*180/PI).toFixed(2)):v
const hero=createCityHero(),gestures=createInteraction(hero),pose=makePose(hero),props=makeProps(hero)
const s={id:'02',active:true,draw:1,forming:1,grounded:true,clock:0,dt:1/60,fire:0,kick:0,aim:0,yaw:0,pitch:0,speed:0,forward:0,side:0,turn:0,sprint:0,reload:-1,down:0,hurt:0}
const state={field:{active:true,tool:true,load:1},beforeGrip:(p,t,dt)=>pose.before(p,t,dt,s),afterGrip:(p,dt)=>pose.after(p,dt,s)}
async function equip(id){
 s.id=id; s.prop=await props.show(id);props.root.visible=true
}
function step(change={},ticks=1,dt=1/60){
 Object.assign(s,change); s.dt=dt
 while(ticks--){
   s.clock+=dt
   Object.assign(state,{mode:s.speed>.1?s.sprint?'sprint':'walk':'idle',clock:s.clock,speed:s.speed,side:s.side,forward:s.forward,turn:s.turn})
   if(Number.isFinite(s.actorX+s.actorZ+s.heading)){
     const yaw=s.heading,cs=Math.cos(yaw),sn=Math.sin(yaw)
     state.physics={enabled:false,x:s.actorX,z:s.actorZ,y:0,yaw,ground:true,vx:cs*s.side+sn*s.forward,vz:cs*s.forward-sn*s.side}
   }
   gestures.update(dt,state)
   props.tick(s)
 }
 hero.root.updateMatrixWorld(true)
 return hero.pose
}
function log(){
 const p=hero.pose
 console.log('head',a(p.head),a(p.headQ),'chest',a(p.chest),a(p.bodyQ),'neck',a(p.neck),'waist',a(p.waist),a(p.spineQ),'base',a(p.base),a(p.hipsQ))
 console.log('legs',...['right','left'].map(k=>['hip','knee','ankle','q'].map(j=>a(p[k][j]))))
 console.log('arms',...['a','o'].map((k,i)=>[a(p[k].sh),a(p[k].elbow),a(p.contacts[i].wrist),a(p.contacts[i].centre),+p.contacts[i].gap.toFixed(4)]))
 const mat=s.prop.root.matrixWorld
 console.log('gun',a(s.prop.root.position),a(s.prop.root.quaternion),...['stock','muzzle','magazine','support'].map(k=>a(s.prop[k].clone().applyMatrix4(mat))))
}
function dispose(){props.dispose();gestures.dispose();hero.dispose()}
if(process.argv[1].endsWith('harness.mjs')){
 await equip('02')
 console.log('profile',Object.fromEntries(Object.entries(hero.profile).filter(([k,v])=>typeof v==='number')))
 step({},80);console.log(Object.keys(hero.pose));log()
 step({aim:1,fire:1},45);log()
 step({wallBlend:1},22);log()
 dispose()
}
export {V,a,s,hero,props,step,log,equip,dispose}
