import {clamp,lerp,wrap,mixAngle} from '@arcforge2/core'
import {soft} from './forge.js'
// Board normally runs from the outside (0) to the seat (1). A second
// interaction is reversible even while the leg is in the air.
export function makeTransfer(a,foot,dir,view,cam,inside=false){
 const sign=foot.side
 const start=inside?a.yaw:view.yaw
 const heading=wrap(a.yaw-start)
 const bias=Math.cos(heading)>0?.57:-.38
 const turn=wrap(a.yaw-sign*(Math.PI*.5-bias))
 const source={yaw:start,pitch:inside?.131:view.pitch,length:inside?4.65:view.length,fov:inside?37:cam.fov}
 const keepOrbit=!inside&&Math.sin(heading)*sign>.675&&source.pitch<.44&&source.pitch>-.1
 const board={dir,foot,t:dir<0?1:0,elapsed:0,turn:keepOrbit?start:turn}
 board.advance=dt=>{
   board.elapsed+=dt
   board.t=clamp(board.t+board.dir*dt/(board.dir>0?1.522:1.477),0,1)
   return board.t
 }
 board.camera=(target,far)=>{
   const t=board.t,follow=1-soft(.01,.348,t)
   const pan=soft(0,keepOrbit?.513:.864,board.elapsed)
   const yaw=mixAngle(source.yaw,board.turn,pan)
   view.yaw=yaw
   view.pitch=lerp(source.pitch,.189-.051*follow,pan)
   view.length=lerp(source.length,4.61-.70*follow,pan)
   const dx=foot.x-a.x,dz=foot.z-a.z
   const weight=.125*(1-t)+.875*follow
   target.set(a.x+weight*dx-.165*Math.cos(yaw)*follow,a.y+.763+follow*(foot.y-a.y+.507),a.z+weight*dz+.165*Math.sin(yaw)*follow)
   const lens=31.8+follow*(22.2+(cam.aspect<.93?13:0))+(far>1?3.3:0)
   return board.dir>0?lens+(source.fov-54)*(1-pan)*follow:lerp(source.fov,lens,soft(0,.381,board.elapsed))
 }
 return board
}

// Keep the last frame of the transfer in world space until the ground
// solver takes the weight. Never feed these corrections into its history.
export function landBlend(hero){
 const p=hero.pose,root=hero.root
 const pos=root.position.clone(),q=root.quaternion.clone()
 const samples=[]
 function grab(path,src,vec,rot,axes=''){
   const list=[]
   for(const [keys,kind] of [[vec,0],[rot,1],[axes,2]])for(const k of keys.split(' ')){
     if(!k||!src?.[k])continue
     let v=src[k].clone()
     if(kind===1)v.premultiply(q)
     else {v.applyQuaternion(q);if(kind===0)v.add(pos)}
     list.push({k,kind,v})
   }
   samples.push({path,list})
 }
 grab([],p,'base waist chest neck head','hipsQ spineQ bodyQ neckQ headQ')
 grab(['frames'],p.frames,'',Object.keys(p.frames).join(' '))
 for(const k of ['a','o'])grab([k],p[k],'sh elbow hand','')
 for(const k of ['left','right'])grab([k],p[k],'ankle knee hip','q')
 for(let i=0;i<2;i++)grab(['contacts',i],p.contacts[i],'wrist elbow centre goal','palm radial','axis fore')
 let elapsed=0
 return (pose,dt)=>{
    elapsed+=dt
    if(elapsed>=.132)return true
    const t=1-soft(0,.132,elapsed)
    const inv=root.quaternion.clone().invert()
    for(const {path,list} of samples){
       const target=path.reduce((obj,k)=>obj?.[k],pose)
       if(!target)continue
       for(const {k,kind,v} of list){
         const a=target[k]
         if(!a)continue
         const value=v.clone()
         if(kind===1)target[k]=a.clone().slerp(value.premultiply(inv),t)
         else {
            if(kind===0)value.sub(root.position)
            target[k]=a.clone().lerp(value.applyQuaternion(inv),t)
            if(kind===2)target[k].normalize()
         }
       }
    }
    return false
 }
}

