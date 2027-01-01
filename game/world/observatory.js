import {observatory} from './datum.js'
import {buildUpland,uplandSpec,createUplandShutters} from '../shops/research/upland/index.js'
import {Build,atPoint,drawOnce,decalText as type} from '../library/kit.js'
import {finish} from '../pipeline/finish.js'
const label=()=>drawOnce('summit/door-control',512,384,(g,w,h)=>{
 g.fillStyle='#112639';g.fillRect(0,0,w,h)
 g.fillStyle='#7ff2eb';g.fillRect(27,34,78,9)
 type(g,'S  07   •   DOME',272,41,22,'#8bded9',294,760,'Arial')
 type(g,'穹顶控制',254,310,52,'#cde8ed',464,770)
 g.lineWidth=13;g.strokeStyle='#5bcac2'
 for(const i of [-1,1]){
  g.beginPath();g.arc(256,214,111,i>0?-1.381:-3.1415,i>0?0:-1.761);g.lineTo(i>0?277:235,i>0?214:222);g.stroke()
  g.beginPath();g.moveTo(256+i*57,175);g.lineTo(256+i*86,175);g.lineTo(256+i*73,161);g.stroke()
 }
 g.strokeStyle='#ffd37e';g.beginPath();g.moveTo(120,223);g.lineTo(390,223);g.stroke()
})
export function summit(town){
 const {x,y,z,yaw,seed}=observatory,id='public.upland'
 town.blocks.push({x,y,z,yaw,seed,w:uplandSpec.w,d:uplandSpec.d,h:uplandSpec.h,asset:id})
 const doors=createUplandShutters({lod:0,open:.17,rate:1.864})
 const pose=(dx,dy,dz)=>atPoint(x,y,z,yaw,{x:dx,y:dy,z:dz})
 function model(lod){
  const b=new Build(),r=b.at(x,y,z,yaw)
  r.box(0,-.139,0,52.682,.266,40.374,0xc5c9c3,finish('fairface'))
  buildUpland(r,{seed,lod,shutters:false})
  const panel=r.at(-4.619,0,18.74,.094)
  panel.box(0,.184,0,.621,.324,.42,0x386c72,'metal')
  panel.box(0,.661,0,.453,.884,.332,0x22515c,'coat')
  panel.box(0,.774,.169,.267,.059,.028,0x66d3cf,'lit')
  panel.box(0,1.182,0,.652,.534,.119,0xdce6df,'paint',0,0,-.417)
  panel.plane(0,1.216,.073,.604,.453,0xffffff,label(),0,-.417)
  panel.solid(0,0,.678,.479,1.524,0,'console')
  panel.anchor('dome',0,0,1.123,Math.PI,{action:'dome',title:'操作天文台穹顶'})
  return b.finish({name:'浅坂天文台 / '+lod})
 }
 const base=town.cells.add({id,x,z,y:y+12,radius:36.92,reach:745,base:2,high:69,mid:197,make:model,skyline:true})
 for(const p of base.anchors)if(p.name==='telescope'){p.action='look';p.title='眺望 · '+p.target}
 town.store(base)
 doors.root.position.set(x,y,z);doors.root.rotation.y=yaw
 town.cells.static(doors,{x,z,y:y+17,radius:23,reach:782,skyline:true,run:(m,dt)=>m.update(dt)})
 const camera={position:pose(3.921,11.969,25.176),target:pose(-10.673,16.93,-4.495)}
 const toggle=()=>doors.setOpening(doors.target>.5?0:1)
 return {doors,camera,toggle,position:observatory,anchors:base.anchors}
}
