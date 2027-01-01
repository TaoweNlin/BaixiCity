import {strict as check} from 'node:assert'
import {Vector3,Scene,PerspectiveCamera} from 'three'
import {makeFeedback} from '../../game/raid/feedback.js'
import {makeBurst} from '../../game/raid/blast/index.js'
import {writeFileSync} from 'node:fs'
const scene=new Scene(),cam=new PerspectiveCamera(),city={}
const fx=makeFeedback(scene,city,cam)
cam.position.set(702,1.95,102)
const at=new Vector3(711.67,.813,103.37)
const report={}
for(const [name,count,kind] of [['fuel',1,'barrel'],['ordnance',1,'mortar'],['dual',2,'barrel'],['mixed',5,'mortar'],['stress',8,'barrel']]){
 let glow=0,flakes=0,volumes=0,light=0,dropped=0
 const t=performance.now()
 for(let j=0;j<count;j++)fx.blast(at,kind)
 const [hot,cold,cloud]=fx.group.children
 for(let n=0;n<108;n++){
   fx.start(1/60,n/60)
   fx.finish()
   glow=Math.max(glow,hot.visible?hot.geometry.attributes.position.array.findLastIndex(x=>x!==0)/24:0)
   flakes=Math.max(flakes,cold.visible?cold.geometry.attributes.position.array.findLastIndex(x=>x!==0)/24:0)
   volumes=Math.max(volumes,cloud.count)
   light=Math.max(light,city.raidEmitters.count)
   if(cloud.count===77)dropped++
   check.ok(cloud.instanceMatrix.array.every(Number.isFinite))
   check.ok(cloud.instanceColor.array.every(Number.isFinite))
 }
 check.equal(city.raidEmitters.count,0)
 check.equal(cloud.count,0)
 check.ok(fx.group.children.every(m=>!m.visible))
 fx.clear()
 check.equal(city.raidEmitters,null)
 report[name]={glow:Math.ceil(glow),flakes:Math.ceil(flakes),volumes,light,dropped,checkMs:performance.now()-t}
}
for(let j=0;j<8;j++)fx.blast(at,'barrel')
fx.start(.05,0)
for(let j=0;j<3;j++)fx.warning(at,.52,2.68)
fx.finish()
const usable=fx.group.children[0].geometry.attributes.position.array
const total=Math.ceil((usable.findLastIndex(v=>v!==0)+1)/24)
check.ok(total<=594&&total>=3*99)
report.warningStress={total,capacity:594,reserve:594-total}
fx.clear()
let calls=0
const glow={used:0,prism(a,b,w,h,c,e,f){check.ok([a.x,a.y,a.z,b.x,b.y,b.z,w,h,e,f].every(Number.isFinite));calls++}}
const burst=makeBurst({explosions:{write(p,d,w,h,r,k,t,n){
 check.ok([p.x,p.y,p.z,d.x,d.y,d.z,w,h,r,k,t,n].every(Number.isFinite))
 check.ok(Math.abs(d.lengthSq()-1)<.00001)
 check.ok(w>0&&h>0&&r>0&&n>=0&&t>=0&&t<=1)
}},glow,flakes:glow,emit(){},cam})
for(const distance of [.3,1,6,13,32])for(const kind of ['barrel','mortar']){
 cam.position.copy(at);cam.position.x-=distance
 for(let n=0;n<168;n++)burst({kind,key:319,pos:at,age:n*.01})
}
console.log(report,calls)
writeFileSync(new URL('blast-check.json',import.meta.url),JSON.stringify(report,null,2))

