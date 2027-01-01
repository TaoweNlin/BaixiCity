// Run directly with Node 22.12+ in an ArcForge 2.1 workspace.
import {bakeChannels,bindChannels,compilePosePalette,bakeContactCloud,bindContactCloud}
  from '@arcforge2/animation/baked'

// The cache contains portable samples. Per-character solver state stays private.
const cache=new Map()
function walkingTrack(lift,steps=256){
  const key=JSON.stringify(['walk',2,1,steps,5,[1],0,1,true,lift])
  const old=cache.get(key)
  if(old){
    try{return bindChannels(old)}catch{cache.delete(key)}
  }
  const clip=bakeChannels({
    steps,width:5,loop:true,quaternions:[1],
    evaluate(phase,out){
      const s=Math.sin(phase*2*Math.PI)
      out.set([lift*s,0,0,Math.sin(.2*s),Math.cos(.2*s)])
    }
  })
  cache.set(key,clip)
  return bindChannels(clip)
}
function inverse(y=0){
  return [1,0,0,0,0,1,0,0,0,0,1,0,0,y,0,1]
}
const track=walkingTrack(.03),sample=new Float64Array(5)
const rotation=sample.subarray(1)
const skeleton=compilePosePalette([
  {parent:-1,mode:'absolute',offset:{x:0,y:0,z:0},inverse:inverse()},
  {parent:0,mode:'local',offset:{x:0,y:.5,z:0},inverse:inverse(-.5)}
])
// A single point and probe make the contact convention easy to inspect.
const matrix=new Float64Array(inverse())
const chart=bakeContactCloud([[.08,0,0,{root:1}]])
const field=bindContactCloud(chart,()=>({matrix,origin:{x:0,y:0,z:0}}),1)
const sphere=new Float64Array([.10,0,0,.04])
try{
  for(const phase of [0,.25,.5,.75,1]){
    track.sample(phase,sample)
    const t=skeleton.transforms
    t[1]=sample[0]
    t.set(rotation,8+4)
    const skin=skeleton.solve()
    matrix[13]=sample[0]
    field.deform(1)
    const shift=field.query(sphere)[0]
    console.log(JSON.stringify({phase,rootY:skin[13],childX:skin[16+12],shift}))
  }
}finally{
  skeleton.dispose()
  field.dispose()
}
