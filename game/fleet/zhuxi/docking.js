import {box,penetration} from '@arcforge2/physics'
import {wrap} from '@arcforge2/core'
export const parkedId='ZX.park'
export const moving=(x,z,yaw,side,forward)=>[x+Math.cos(yaw)*side+Math.sin(yaw)*forward,z-Math.sin(yaw)*side+Math.cos(yaw)*forward]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function dockZone(a,world,loc,wet){
  function canFit(x,y,z,yaw,r=.43){
    for(let off of [-.99,-.334,.333,.989]){
      const [u,v]=moving(x,z,yaw,0,off)
      if(!world.clear(u,y+.075,v,r,1.64,parkedId))return false
    }
    return true
  }
  function parkedBody(p){
    return box({...p,w:.578,d:2.556,h:1.082,id:parkedId,mask:5})
  }
  function spot(p,side){
    const [x,z]=moving(p.x,p.z,p.yaw,.71*side,-.223)
    const y=loc(x,z,p.y)
    if(wet(x,z)||Math.abs(y-p.y)>.292||!world.clear(x,y+.04,z,.314,1.76,parkedId))return null
    for(const [u,v,r,h] of [[.48,-.21,.32,1.76],[.41,-.86,.213,1.41],[-.41,-.86,.213,1.41]]){
      const [x,z]=moving(p.x,p.z,p.yaw,u*side,v)
      if(!world.clear(x,p.y+.063,z,r,h,parkedId))return null
    }
    return {x,y,z,side,yaw:p.yaw}
  }
  function summon(){
    // Keep the rider at her own feet. If a wall blocks her usual left
    // foot plant, approach the other side or rotate in the free space.
    for(const turn of [0,.41,-.41,.89,-.89,1.571,-1.571,Math.PI]){
      const yaw=wrap(a.yaw+turn)
      for(const side of [1,-1]){
        const [x,z]=moving(a.x,a.z,yaw,-.71*side,.223)
        const y=loc(x,z,a.y)
        if(wet(x,z)||Math.abs(y-a.y)>.295||!canFit(x,y,z,yaw))continue
        const anchor={x,y,z,yaw},foot=spot(anchor,side)
        if(foot)return {anchor,foot}
      }
    }
    return null
  }
  function backTo(p){
    if(!canFit(p.x,p.y,p.z,p.yaw,.342))return null
    const sign=Math.sign(Math.cos(p.yaw)*(a.x-p.x)-Math.sin(p.yaw)*(a.z-p.z))||1
    const obstacle=parkedBody(p)
    const clear=(a,b)=>{
      let n=Math.ceil(distance(a,b)/.16)
      for(let i=1;i<=n;i++){
        const t=i/n,x=a.x*(1-t)+b.x*t,z=a.z*(1-t)+b.z*t
        const y=loc(x,z,a.y)
        if(wet(x,z)||Math.abs(y-p.y)>.29||penetration(x,z,.283,obstacle,y+.58)||!world.clear(x,y+.045,z,.29,1.74,parkedId))return false
      }
      return true
    }
    for(const side of [sign,-sign]){
      const foot=spot(p,side)
      if(!foot)continue
      if(clear(a,foot))return {anchor:p,foot}
      // At the nose or tail, take a step around the wheel first.
      const far=Math.sin(p.yaw)*(a.x-p.x)+Math.cos(p.yaw)*(a.z-p.z)>0?1:-1
      const [x,z]=moving(p.x,p.z,p.yaw,.78*side,1.647*far)
      const via={x,z,y:loc(x,z,a.y),yaw:Math.atan2(foot.x-x,foot.z-z)}
      if(clear(a,via)&&clear(via,foot))return {anchor:p,foot,via}
    }
    return null
  }
  return {spot,canFit,summon,backTo,parkedBody}
}

