import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {contacts} from '../catalog.js'
import {Forge,X,both,PI,ink,navy,alloy,graphite,steel,rubber,stamped,tube,
  bolt} from './assembly.js'
import {travelSeals} from './press.js'
import {keepsake,leather} from './finish.js'
const orange=0xff701a,cherry=0xd8430f,trim=0xf47a26,brass=0xf7b958
const base=.327
// Shallow moulded diagonal valleys follow the face but taper out before
// the perimeter. The decal samples the identical surface, with no flat air gap.
function corrugate(x,y){
 const u=(x-y)*PI/.044
 const wave=.5+.5*Math.cos(u*2)
 const fade=Math.min(1,Math.max(0,Math.min(.169-Math.abs(x),.226-Math.abs(y))/.027))
 return fade*(.0017-.005*wave*wave*wave*wave)
}
function shell(b){
 for(const d of both){
    const g=new RoundedBoxGeometry(.384,.501,.129,3,.044)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
       const z=p.getZ(i)
       if(z*d<-.022)p.setZ(i,z+(z*d+.022)*d*(-.43))
    }
    g.computeVertexNormals()
    b.mesh(g,0,base,.058*d,d===1?orange:cherry,'paint')
    g.dispose()
    for(const y of both)for(const s of both){
       b.box(s*.15,base+y*.204,d*.089,.086,.091,.087,y===1?trim:ink,y===1?'paint':'rubber',.024)
       b.box(s*.18,base+y*.199,d*.067,.023,.071,.085,y===1?orange:graphite,'paint',.011)
    }
 }
 const ridges=new T.PlaneGeometry(.334,.449,64,80)
 const p=ridges.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    const edge=Math.hypot(Math.max(0,Math.abs(x)-.106),Math.max(0,Math.abs(y)-.158))
    p.setZ(i,corrugate(x,y)-Math.max(0,edge-.056)*.272)
 }
 ridges.computeVertexNormals()
 b.mesh(ridges,0,base,.1266,orange,'paint')
 ridges.dispose()
 // Sleeved zipper with separate welt, track and bronze double pulls.
 const belts=[[-.018,cherry,.383],[-.011,ink,.385],[0,navy,.388],[.012,ink,.385],[.02,trim,.383]]
 for(const [z,color,w] of belts){
    const g=new RoundedBoxGeometry(w,.499,.073,3,.035)
    g.scale(1,1,.216)
    b.mesh(g,0,base,z,color,color===ink?'rubber':'paint')
    g.dispose()
 }
 for(let k=0;k<46;k++)b.box(-.194,base-.175+k*.0082,0,.003,.0039,.012,graphite,'metal')
 for(const s of both){
   const h=base+.101+.029*s
   b.box(-.198,h,.004,.014,.032,.028,brass,'alloy',.0034)
   b.ring(-.209,h-.014,.003,.011,.0029,brass,'alloy',[0,PI*.5,0],14)
   b.box(-.212,h-.041,.018*s,.006,.047,.017,brass,'alloy',.0028,[-.411*s,0,0])
   b.box(-.216,h-.051,.022*s,.001,.015,.007,cherry,'paint',0,[-.411*s,0,0])
 }
}
function rollers(b){
 for(const s of both)for(const d of both){
    const x=.151*s,z=.081*d
    b.box(x,.090,z,.089,.049,.099,ink,'rubber',.0176)
    b.cylinder(x,.072,z,.028,.019,steel,'metal',0,1,18)
    b.cylinder(x,.056,z,.033,.03,graphite,'rubber',0,1,18)
    const q=b.at(x,.031,z,s*d*.102)
    for(const k of both){
       q.cylinder(k*.016,0,0,.031,.023,rubber,'rubber',X,1,22)
       q.cylinder(k*.029,0,0,.023,.005,steel,'metal',X,1,22)
       q.ring(k*.033,0,0,.019,.0023,trim,'metal',[0,PI*.5,0])
       q.cylinder(k*.033,0,0,.016,.0038,ink,'metal',X,1,18)
       q.cylinder(k*.036,0,0,.005,.003,alloy,'alloy',X,1,10)
    }
 }
}
function grip(b){
 const silver=0xc6bcb3
 for(const k of both){
    b.box(k*.091,.581,-.065,.063,.038,.06,ink,'rubber',.011)
    b.box(k*.091,.595,-.065,.044,.015,.037,orange,'paint',.005)
    b.box(k*.091,.656,-.065,.027,.136,.024,silver,'alloy',.004)
    b.box(k*.091,.788,-.065,.022,.132,.02,alloy,'alloy',.004)
    b.box(k*.091,.726,-.065,.03,.009,.027,graphite,'metal',.003)
    b.box(k*.091,.845,-.065,.031,.025,.03,ink,'rubber',.004)
    b.box(k*.09,.86,-.065,.038,.047,.041,trim,'paint',.012)
    b.box(k*.086,.58,.04,.051,.017,.042,orange,'paint',.005)
    bolt(b,k*.085,.585,.062,.0042,brass)
    b.box(k*.091,.657,-.052,.013,.129,.0012,0xe8ddd2,'alloy')
 }
 b.box(0,.867,-.065,.188,.038,.041,graphite,leather,.012)
 b.box(0,.859,-.065,.149,.034,.037,ink,leather,.012)
 b.box(0,.886,-.064,.056,.007,.023,steel,'metal',.003)
 tube(b,[[-.087,.585,.036],[-.058,.602,.036],[0,.612,.036],[.058,.602,.036],[.087,.585,.036]],.009,ink,leather)
}
export function trunk(root){
 const group=new T.Group(),b=new Forge()
 root.add(group)
 group.position.set(contacts.dispatch.x+.441,.003,contacts.dispatch.z+.138)
 group.rotation.y=PI+.104
 shell(b);rollers(b);grip(b)
 keepsake(group,b,'Whitewater / carry-on')
 const sticker=stamped(group,travelSeals(),0,base+.006,.1279,.302,.397,0,0,.534,.114)
 const geo=new T.PlaneGeometry(.302,.397,61,73)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,corrugate(p.getX(i),p.getY(i)+.006))
 geo.computeVertexNormals()
 sticker.geometry.dispose();sticker.geometry=geo
 sticker.material.alphaTest=.49
 return group
}
