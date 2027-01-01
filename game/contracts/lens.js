import * as T from 'three'
import {prepareVisibility,probeVisibility} from '@arcforge2/gameplay'
import {locations} from './catalog.js'

// Estimate the subject size in the actual view, including photo crop, roll,
// pitch, and projection. Camera location alone never completes a frame.
export function composition(look,id) {
  if(!id)return {issue:'away'}
  const aim=locations[id].aim
  const v=new T.Vector3(aim.x,aim.y,aim.z).applyMatrix4(look.cam.matrixWorldInverse)
  const depth=-v.z
  if(depth<=.01)return {issue:'outside'}
  const p=v.applyMatrix4(look.cam.projectionMatrix)
  const centre=Math.hypot(p.x,p.y)
  const scale=aim.radius*look.cam.projectionMatrix.elements[5]/depth
  const size=scale/Math.min(1,look.cam.aspect)
  const issue=centre>.61?'outside':size<.165?'small':size>1.17?'close':null
  const ideal=id==='clock'?.44:id==='wheel'?.72:.56
  const score=Math.round(Math.max(15,100-centre*45-Math.abs(size-ideal)*41))
  return {id,issue,depth,x:p.x,y:p.y,score,size}
}

function thumbnail(canvas){
  const sheet=document.createElement('canvas')
  const ratio=Math.min(380/canvas.width,320/canvas.height,1)
  sheet.width=Math.max(1,Math.round(canvas.width*ratio))
  sheet.height=Math.max(1,Math.round(canvas.height*ratio))
  const context=sheet.getContext('2d',{alpha:false})
  context.imageSmoothingQuality='high'
  context.drawImage(canvas,0,0,sheet.width,sheet.height)
  return sheet.toDataURL('image/jpeg',.86)
}

// Read the swapchain synchronously before the browser presents this frame.
// Only the depth statistics cross the GPU/CPU boundary asynchronously.
export function expose({game,look},id){
  game.draw(1/60,true)
  const info=composition(look,id)
  if(info.issue)return Promise.resolve(info)
  const {device,targets,frame}=look.native,aim=locations[id].aim
  const p=new T.Vector3(aim.x,aim.y,aim.z).applyMatrix4(frame.vp)
  const z=d=>new T.Vector3(0,0,-Math.max(.052,d)).applyMatrix4(frame.proj).z
  const thickness=id==='wheel'?5.3:id==='clock'?4.53:1.57
  const area=id==='wheel'?.96:id==='clock'?.614:.675
  const rv=.5*area*aim.radius*frame.proj.elements[5]/info.depth
  const request={
    u:p.x*.5+.5,v:.5-p.y*.5,ru:rv*targets.h/targets.w,rv,
    near:z(info.depth-thickness),far:z(info.depth+thickness)
  }
  const pending=probeVisibility(device,targets.depth,request)
  const media=thumbnail(look.canvas)
  return pending.then(probe=>{
    const blocked=probe.samples<80||probe.blocked>(id==='clock'?.285:.514)||probe.coverage<(id==='wheel'?.055:.14)
    return {...info,issue:blocked?'obstructed':null,probe,media}
  })
}
export function warmLens(look){prepareVisibility(look.native.device)}
