// One datum for the cabin sill, loading platform and public path.
export const garden={x:117.5,z:58.5,yaw:Math.PI/20,y:.184}
export const radius=20.25,cars=24,bottom=2.384,platform=garden.y+3.74-bottom
const c=Math.cos(garden.yaw),s=Math.sin(garden.yaw)
export function around(x,z,y=platform){return {x:garden.x+x*c+z*s,z:garden.z+z*c-x*s,y,yaw:garden.yaw}}
export function crest(z){
 const l=Math.min(1,Math.max(0,(z+12.68)/8.69))
 return platform*l
}
export function wheelFloor(x,z,y){
 if(x<109||x>124||z<44||z>59)return y
 const a=x-garden.x,b=z-garden.z
 const u=a*c-b*s,v=a*s+b*c
 return Math.abs(u)<3.365&&v>=-12.723&&v<=-1.206?crest(v):y
}
