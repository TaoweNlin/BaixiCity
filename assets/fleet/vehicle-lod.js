import {handoff,reveal} from '../geometry/lod.js'

// The door leaves, brake discs, steering and sprung body must change levels
// as a single vehicle. Never choose levels by the bound of each moving part.
export const lensScale=cam=>Math.max(1,cam.zoom||1,Math.min(1.48,.445*cam.projectionMatrix.elements[5]))
export const portion63=t=>Math.floor(Math.max(0,Math.min(1,t))*63+.5)/63

export function rideUpdate(camera){
 const a=camera.matrixWorld.elements,b=this.matrixWorld.elements,levels=this.levels
 const d=Math.sqrt((a[12]-b[12])**2+(a[13]-b[13])**2+(a[14]-b[14])**2)/lensScale(camera)
 // A slot being handed to the instanced fleet owns [0,cap). The two
 // independently tessellated levels divide that interval, never the screen.
 const cap=this.userData.bxShare??1
 let level=0,weight=1
 while(level+1<levels.length){
    const t=levels[level+1].distance
    if(d<=t)break
    const end=Math.min(t*1.184+1.85,levels[level+2]?.distance??Infinity)
    if(d<end){weight=portion63(1-reveal((d-t)/(end-t)));break}
    level++
 }
 this._currentLevel=level+(weight<.5?1:0)
 for(let i=0;i<levels.length;i++){
    const root=levels[i].object
    const left=i===level&&weight>0,right=i===level+1&&weight<1
    root.visible=cap>0&&(left||right)
    if(root.visible)handoff(root,left?weight:-weight,cap)
 }
}
