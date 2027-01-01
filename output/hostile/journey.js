const pi=Math.PI
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const window=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))
export const cast=['guard','guard','elite','elite','boss']
export const names=['u0w0n0','u0w0n1','u1w0n2','u1w1n0','u2w0n0']
export function actor(i=0){
 const rank=cast[i]
 return {id:names[i],rank,x:0,y:0,z:0,alive:true,vx:0,vz:0,speed:0,yaw:0,gaze:0,aimYaw:0,gait:'idle',
   pitch:0,aim:0,charge:0,armor:80,maxArmor:80,hp:300,maxHp:300,crouch:0,lean:0,gaitPower:0}
}
export function route(a,t,dt){
 const boss=a.rank==='boss',pace=boss?2.26:a.rank==='elite'?3.29:2.913
 const go=window(.47,.82,2.81,3.107,t)
 const cut=.68*window(1.97,2.43,2.84,3.212,t)
 const away=window(4.18,4.396,4.826,5.02,t)
 const back=window(7.07,7.227,7.579,7.776,t)
 const turn=ease(7.791,boss?8.825:8.513,t)
 const sprint=window(8.891,9.148,9.96,10.303,t)
 const injury=window(9.32,9.39,10.04,10.55,t)
 const travel=go*pace,reverse=sprint*pace*(1-.59*injury)
 const heading=pi*turn
 a.yaw=cut*.758+heading+(t>=10.947?pi:0)
 a.gaze=heading+.83*window(2.51,2.915,4.651,5.301,t)+.44*window(5.808,6.32,6.771,7.011,t)
    +.59*window(7.534,7.85,8.11,8.58,t)+(t>=10.947?pi:0)
 a.aimYaw=heading+.707*window(2.66,3.15,4.787,5.32,t)+.38*window(5.871,6.14,6.791,7.17,t)+(t>=10.947?pi:0)
 a.vx=travel*Math.sin(cut)+(boss?1.046:1.64)*away
 a.vz=travel*Math.cos(cut)-back*(boss?.81:1.2)-reverse
 a.x+=dt*a.vx;a.z+=dt*a.vz;a.speed=Math.hypot(a.vx,a.vz)
 a.gait=away>.04?'strafe':back>.021?'walk':(t>2.81&&t<3.27||t>9.96&&t<10.44)?'brake':
   a.speed>1.77?'run':a.speed>.04?'walk':'idle'
 a.gaitPower=clamp(a.speed/pace)
 a.aim=window(2.84,3.17,4.848,5.24,t)+window(5.85,6.19,6.807,7.18,t)
 a.crouch=window(5.274,5.527,5.854,6.082,t)
 a.lean=.93*window(6.111,6.34,6.714,7.029,t)
 a.legInjury=injury;a.injurySide=-1
 a.armInjury=window(3.72,3.81,4.049,4.288,t)
 a.firing=[3.33,3.51,3.67,6.42,6.61].some(x=>t>=x&&t<x+dt)
 return t<.469?'rest':t<1.947?'run':t<2.81?'cut':t<3.31?'brake':t<4.151?'ads':t<5.194?'strafe':t<6.125?'crouch':
  t<7.065?'peek':t<7.78?'retreat':t<8.869?'turn':t<10.498?'injury':t<10.947?'stop':'pivot'
}
