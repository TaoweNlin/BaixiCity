// A three-level circulation problem at the north side of the bookshops.
// Each stair is a pair of eighteen risers with a level landing. Render,
// body support, foot planting and the map use the same dimensions.
export const skywalk=Object.freeze({
 x:384.536,z:-104.64,h:5.94,span:25.8,half:2.319,stair:1.327,flight:.316*18,landing:1.529
})
export const stairRun=skywalk.flight*2+skywalk.landing
const {x:X,z:Z,h:H,span,half,stair,flight,landing}=skywalk
const low=half+stairRun,step=H/36
export function edgeHeight(u,foot=false){
 const run=low-u
 const height=run<flight?run:run<=flight+landing?flight:run-landing
 const index=Math.min(36,Math.max(0,height*18/flight))
 return (foot?Math.ceil(index-.001):index)*step
}
export function bridgeAt(x,z,fromY=0,foot=false){
 const u=x-X,k=z-Z
 if(Math.abs(k)>span*.5+stair+.11||Math.abs(u)>low+.22)return null
 const n=Math.abs(u)
 if(n<half+.015)return fromY>H-1.84?H:null
 if(Math.abs(k-Math.sign(u)*span*.5)>stair+.094)return null
 const y=edgeHeight(n,foot)
 return y>fromY+1.638?null:y
}
export const climbPoint={x:X+low+1.859,z:Z+span*.5,yaw:-Math.PI*.5}
export function stairApron(x,z){
 const dx=x-X
 return Math.abs(dx)>low-.02&&Math.abs(dx)<low+8.84&&Math.abs(z-Z-Math.sign(dx)*span*.5)<stair+1.13
}
export const crossingBox=(x,z)=>x>X-15.5&&x<X+15.5&&z>Z-14.59&&z<Z+14.59
