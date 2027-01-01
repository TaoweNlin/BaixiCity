import {createDisplayWGSL, Bloom, Meter} from '@arcforge2/post'
import {districtGradeWGSL} from '../../pipeline/district-light.js'
import {triangle,passColor,set} from './device.js'
import {ColorVolume} from './color.js'
export const tone=createDisplayWGSL({linearGrade:districtGradeWGSL(13)})

// This grade adds the city's hue-dependent vibrance and skin protection.
// Meter, bloom, lens response, sharpening and tone mapping use engine shaders.
export class Display{
 constructor(d,fmt,bank,resources){
  this.d=d;this.pipeline=triangle(d,'Output curve · 原色与调试',tone,fmt)
  this.bank=bank
  this.tints=new ColorVolume(d)
  this.glare=new Bloom(d,bank)
  this.meter=new Meter(d,{resources})
 }
 resize(t,f){
  const inputs=[t.air,t.present,t.past]
  this.meter.resize(t,f,inputs)
  const bloom=this.glare.resize(t,inputs,f.uniform)
  this.groups={}
  for(const [grade,volume] of Object.entries(this.tints.views)){
   this.groups[grade]=inputs.map(hdr=>set(this.d,this.pipeline.getBindGroupLayout(0),[f.uniform,hdr,t.base,t.normal,t.emission,t.flow,t.direct,t.depth,bloom,this.bank.regular,this.meter.buffer,volume,t.distortion,f.districtUniform]))
  }
 }
 encode(e,t,canvas,timer,frame,current=0){
  if(((frame.settings.bloom||frame.settings.adapt)&&frame.settings.debug===0)||frame.settings.debug===17)this.glare.encode(e,t,current,timer)
  if(frame.settings.adapt&&frame.settings.debug===0)this.meter.encode(e,t,current,timer)
  const q=e.beginRenderPass({label:'Display',colorAttachments:[passColor(canvas)],timestampWrites:timer.stamp('output')})
  q.setPipeline(this.pipeline);q.setBindGroup(0,this.groups[frame.grade][current]);q.draw(3);q.end()
 }
 dispose(){this.tints.dispose();this.glare.dispose();this.meter.dispose()}
}
