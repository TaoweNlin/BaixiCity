import {clamp,lerp,damp,smoothstep as ramp} from '@arcforge2/core'

// Bound an alternating support polygon in a moving pelvis frame. Enforce
// width while selecting the next footprint, not by pushing apart a pair
// of feet after the player has stepped on them. The underlying controller
// keeps its existing support phase as velocity and facing diverge.
export function planSupportWidth(p,a,dt){
   const move=p.stride
   const cs=Math.cos(a.yaw),sn=Math.sin(a.yaw)
   const dx=a.vx*cs-a.vz*sn,dz=a.vz*cs+a.vx*sn
   const planned=move?.directed&&!move.brake
   const across=Math.abs(dx)/Math.max(.05,Math.hypot(dx,dz))
   const wanted=planned?ramp(.42,.84,Math.max(across,move.cross||0))*ramp(.27,1.35,Math.max(Math.abs(dx),a.stance?.match?.effort||0)):0
   const weight=a.sideTravel=lerp(a.sideTravel||0,wanted,damp(wanted>.1?37:19,dt))
   const vx=a.sideGlide=lerp(a.sideGlide||0,dx,damp(37,dt))
   const vz=a.alongGlide=lerp(a.alongGlide||0,dz,damp(34,dt))
   a.crossStep=0
   if(!planned||weight<.001)return
   const L=a.legLength||.91
   const period=clamp(a.stance?.period||.49,.362,.764)
   const speed=Math.abs(vx),span=Math.abs(vx)*period
   const duty=clamp(Math.min(.463,L*.271/Math.max(.012,span),.435/Math.max(.01,Math.abs(vz)*period)),.13,.463)
   const phase=move.cycle
   const power=ramp(.58,3.42,speed)
   const width=L*(.201+.065*power)
   const stagger=(move.front||1)*L*(.061+.035*power)
   const lean=ramp(.25,1.2,Math.abs(a.turnRate||0))
   const lift=.5-.5*Math.cos((phase-.5*duty)*Math.PI*4)
   const wave=Math.cos(2*Math.PI*(phase-.5*duty))
   const balance=lerp(.012,.028,power)*(lift-.5)
   const height=L+.054-.047*power+balance
   p[0]=lerp(p[0],100*height,weight)
   p[1]=lerp(p[1],wave*4.45-1.26*vx-10.7*Math.sign(stagger)-2.4*lean,weight)
   let margin=Infinity
   for(let i=0;i<2;i++){
      const sign=i?1:-1,j=7+i*6
      const t=phase+i*.5-Math.floor(phase+i*.5)
      const u=clamp((t-duty)/(1-duty),0,1)
      // Continuous trapezoidal velocity in world space. The length of
      // the ramps is set by the available width of the support polygon.
      const rampTime=clamp(.144/Math.max(.015,span),.069,.218)
      const end=Math.min(u,1-u)
      const start=(end<rampTime?.5*end*end/rampTime:end-.5*rampTime)/(1-rampTime)
      const advance=period*(duty*.5-t+(u<=.5?start:1-start))
      const bell=Math.sin(Math.PI*u)**1.46
      const x=sign*width+vx*advance
      const z=sign*stagger+vz*advance+.025*bell
      const groundRise=L*bell*(.049+.044*power)
      const flex=bell*(9.1+4.5*power)-2.2*ramp(.79,.98,u)
      p[j]=lerp(p[j],100*x-(move.x||0),weight)
      p[j+1]=lerp(p[j+1],100*z-(move.z||0),weight)
      p[j+2]=lerp(p[j+2],100*groundRise,weight)
      p[j+3]=lerp(p[j+3],sign*7.7-6*Math.sign(stagger)+vx*1.93,weight)
      p[j+4]=lerp(p[j+4],flex,weight)
      p[j+5]=lerp(p[j+5],sign*9.6,weight)
      const f=move.feet[i]
      if(weight>.5)f.contact=t<duty
      f.soleGap=(f.soleGap||0)*(1-weight)
      f.sweepClearance=(f.sweepClearance||0)*(1-weight)
      margin=Math.min(margin,sign*x)
   }
   a.crossStep=weight*(1-ramp(.048,.164,margin))
}

// Base of support for a carried load. Aim, inventory and the type of
// object are external to the locomotion model. Widen from the lead foot
// first and settle onto the trailing leg before taking weight on both.
// The underlying step clock is still free to respond on the first input.
export function distributeLoad(p,a,h,load){
   const level=clamp(load||0,0,1)
   const old=a.stanceLoad||0
   const t=a.stanceLoad=old+clamp(level-old,-h*2.84,h*2.63)
   if(!t||!a.grounded)return
   const move=1-ramp(.122,1.47,a.moveSpeed)
   const free=1-ramp(.51,2.81,Math.abs(a.turnRate))
   const w=move*free
   if(w<.0001)return
   const L=100*(a.legLength||.905)
   const full=ramp(.02,.94,t)
   const sway=Math.sin(1.61*a.clock)*.55
   // Preserve the input pose's breathing and the original leg lengths.
   p[0]-=(L*.034+.24*sway)*w*full
   p[1]=lerp(p[1],-10.3+.42*sway,.62*w*full)
   p[3]+=w*full*(2.9+.4*sway)
   for(let i=0;i<2;i++){
     const k=7+i*6,sign=i?1:-1
     const step=i?ramp(.02,.54,t):ramp(.49,1,t)
     const amount=step*w
     const swing=Math.sin(Math.PI*step)
     p[k]=lerp(p[k],L*(i?.147:-.163),amount)
     p[k+1]=lerp(p[k+1],L*(i?.142:-.132),amount)
     p[k+2]+=w*L*.044*swing
     p[k+3]=lerp(p[k+3],i?3.7:-18.6,amount)
     p[k+4]=lerp(p[k+4],i?.55:2.28,amount)
     p[k+5]=lerp(p[k+5],sign*(i?7:12),amount)
   }
}