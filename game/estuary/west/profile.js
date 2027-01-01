// S136 and S138 share these profiles with the player floor. The assembled
// bridge has a level crest and feathers to grade at both ramp toes.
export const jumpY=7.177,jumpWidth=4.947,jumpDepth=1.931
export const target={rx:3.419,rz:3.159,z:6.201,lift:.084}
export function jumpDeck(u,y){
 const t=Math.min(1,Math.max(0,(jumpWidth-Math.abs(u))/3.567))
 const w=t*t*(3-2*t)
 return y+.059+(jumpY-y-.059)*w
}
export const run=1.699,climb=.129,halfStairs=11.438
export const stairRun=[0,.257,.516,run]
export function standsAt(z){
 const v=Math.max(0,Math.min(4*run-.0001,2*run-z))
 const j=Math.floor(v/run),u=v-j*run
 return climb*(j*3+(u<stairRun[1]?1:u<stairRun[2]?2:3))
}
export function plaza(x,z,g){
 if(z>-569&&z<-557&&x>-336&&x<-326){
    const u=x+331,v=z+567
    if(Math.abs(u)<=jumpWidth&&Math.abs(v)<=jumpDepth)return jumpDeck(u,g)
    if((u/target.rx)**2+((v-target.z)/target.rz)**2<=1)return g+target.lift
 }else if(z>-452&&z<-445&&Math.abs(x+408.5)<=halfStairs&&Math.abs(z+448.5)<=2*run){
    return standsAt(z+448.5)
 }
 return g
}
