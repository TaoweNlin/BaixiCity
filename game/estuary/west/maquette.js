import {Build,PI,TAU} from '../../library/kit.js'
import {drawing} from '../plan.js'
import {ride,sample,railLine} from '../track.js'
import {garden,radius,cars} from '../wheel/layout.js'

// The model uses public positions from the actual two-car service and
// the harbour wheel. No second timer, including during express boarding.
const ocean=0x184479,aqua=0x47deff,milk=0xfff8e2,amber=0xff7228,coal=0x213558
function car(sign){
 const b=new Build()
 b.box(0,.245,0,6.057,3.431,15.211,milk,'coat')
 b.box(0,.476,0,6.29,2.117,15.461,ocean,'coat')
 b.box(0,2.488,0,6.468,1.071,15.416,aqua,'lit')
 b.box(0,-1.956,0,5.959,1.106,14.411,amber,'lit')
 b.box(0,.074,7.832*sign,4.126,1.317,.664,0xffdb55,'lit')
 for(const z of [-4,0,4])b.box(0,.371,z,6.496,2.117,.471,milk,'coat')
 return b.finish({name:'云湾线 · 微缩电车'}).root
}
function links(table){
 const a=new Build()
 const rail=p=>[p.x,p.y+1.254,p.z]
 let last=sample(0)
 for(let k=1;k<=Math.ceil(railLine.length/7.771);k++){
    const p=sample(k*7.771)
    a.line(rail(last),rail(p),1.408,coal,'metal',true)
    if(k%6===1)a.rod(p.x,p.y*.5,p.z,1.348,p.y,coal,'metal')
    last=p
 }
 for(const [x,z]of drawing.stations){
    const v=sample(railLine.measure(x,z).s,5.327)
    a.at(v.x,v.y,v.z,v.yaw).box(0,0,0,6.784,2.419,29.454,aqua,'lit')
 }
 for(const [z,hue]of [[-72,0x337cff],[64,0xffac37]]){
    a.box(207.5,3.946,z,94,2,6,hue,'coat')
    for(const k of [-1,1]){
       let last
       for(let i=0;i<=16;i++){
          const x=i/16
          const u=[160.5+x*94,3.934+10.256*Math.sin(PI*x),z+k*3.562]
          if(last)a.line(last,u,.814,hue,'lit')
          last=u
       }
    }
 }
 const q=a.at(garden.x,0,garden.z,garden.yaw)
 for(const s of [-1,1])q.line([s*9.513,0,0],[0,radius+1.78,0],1.023,ocean,'metal')
 table.add(a.finish({name:'云湾线与回声桥'}).root)
}
export function pageant(town,root,origin,s){
 const stage=new Build().root
 stage.position.set(origin.x-175*s,origin.y,origin.z+306*s)
 stage.scale.setScalar(s)
 root.add(stage)
 links(stage)
 const tram=[car(-1),car(1)]
 const axle=new Build()
 axle.put('ring',0,0,0,2.11*radius,2.11*radius,29,amber,'lit')
 for(let i=0;i<cars;i++){
    const a=TAU*i/cars,x=radius*Math.sin(a),y=radius*Math.cos(a)
    axle.put('ball',x,y,0,3.211,3.211,3.211,i%2?milk:amber,'lit')
    if(i%3===0)axle.line([0,0,0],[x,y,0],.393,ocean,'metal')
 }
 axle.rod(0,0,0,2.997,4.09,amber,'lit',PI*.5)
 const wheel=axle.finish({name:'海风公园 · 微缩摩天轮'}).root
 wheel.position.set(garden.x,radius+1.78,garden.z);wheel.rotation.order='YXZ'
 wheel.rotation.y=garden.yaw
 stage.add(...tram,wheel)
 const rig=town.diorama={tram,wheel,root,position:0}
 town.syncTable=(rail,source)=>{
    if(!root.parent||!Number.isFinite(rail?.s))return
    for(let k=0;k<2;k++){
       const p=ride(rail.s+(k?8.16:-8.16))
       tram[k].position.set(p.x,p.y+5.69,p.z)
       tram[k].rotation.set(p.pitch,p.yaw,0,'YXZ')
    }
    wheel.rotation.z=source?.angle??0
    rig.position=rail.s
 }
}
