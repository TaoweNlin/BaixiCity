// Offline contact fitter. Does not modify the game or its authored keys.
// Project the rendered sleeves against the actual receiver/stock hull.
// Run per carry side, then check the continuous transition separately.
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
import {shell} from '../output/wallmotion/hull.mjs'
import {carryKeys} from '../game/raid/rig/carry.js'
import {writeFileSync,mkdirSync} from 'node:fs'
const [name='highRight',id='02',iter='120',variant='run',edge='1.9']=process.argv.slice(2)
const moving=name.startsWith('walk'),low=moving||name.startsWith('low'),side=name.endsWith('Left')?-1:1
await equip(id)
const hull=shell(s.prop),key=carryKeys[name]
const panel={...base,side,low,slide:moving?side*1.85:0,dist:low?.553:.476,height:low?1.063:2.28,edge:Number(edge)}
step({cover:panel,speed:Math.abs(panel.slide),side:-panel.slide},68)
let arm
hero.root.traverseVisible(m=>{if(m.name==='relay.Q07.paint'&&m.geometry.attributes.position.count>22000)arm=m})
const v=V(),u=V(),m=s.prop.root,inv=m.matrixWorld.clone()
const max=Math.max,min=Math.min,abs=Math.abs
const amplitude=[.17,.121,.191,.393,.49,.546,.631,1.08,1.28,.99,.89,.92,1.01]
const fmt=n=>Number(n.toFixed(4))
const init=key.slice(),x=V(),y=V(),Z=V()
const radius=(p,a,b)=>{
 x.subVectors(b,a);y.subVectors(p,a)
 return Z.copy(a).addScaledVector(x,min(1,max(0,x.dot(y)/x.lengthSq()))).distanceTo(p)
}
let salt=Number(process.argv[7]||949451)
const rand=()=>{salt=16807*salt%2147483647;return salt/2147483647}
function evaluate(arr,ticks=10,stride=7){
 for(let j=0;j<arr.length;j++)key[j]=arr[j]
 const p=step({},ticks)
 arm.skeleton.update()
 inv.copy(m.matrixWorld).invert().multiply(arm.matrixWorld)
 const stock=s.prop.stock.clone().applyQuaternion(m.quaternion).add(m.position)
 const tip=s.prop.muzzle.clone().applyQuaternion(m.quaternion).add(m.position)
 const head=radius(p.head,stock,tip),chest=radius(p.chest,stock,tip)
 const stats=[]
 let amount=0,stress=0
 for(let j=0;j<3;j++){
    const start=j<2?10371+j*5700:0
    let n=0,worst=0,near=0
    for(let i=start;i<start+(j<2?5700:1812);i+=stride){
      arm.getVertexPosition(i,v);v.applyMatrix4(inv)
      if(abs(v.x)>.096||abs(v.y)>.224||v.z<-.354||v.z>.776)continue
      const depth=1000*hull(v)
      if(depth>0){
        n++
        amount+=.46+.038*depth**1.3
        worst=max(worst,depth)
      }else{
        u.copy(v);u.x-=Math.sign(v.x)*.009
        if(hull(u))near++
      }
    }
    stats.push([n,fmt(worst),near])
    stress+=worst*.402+near*.084
 }
 const gap=p.contacts.reduce((sum,k)=>sum+k.gap,0)
 const penalty=arr.reduce((sum,n,j)=>sum+(n/amplitude[j])**2,0)
 const clearance=2e4*(max(0,.184-chest)**2+max(0,.209-head)**2+max(0,tip.z-panel.dist+.07)**2+max(0,stock.z-panel.dist+.063)**2)
 let near=Infinity
 for(const k of p.contacts)for(const leg of [p.left,p.right]){
    const p0=k.elbow.clone().lerp(k.wrist,.28)
    near=min(near,radius(k.elbow,leg.hip,leg.knee),radius(p0,leg.hip,leg.knee),radius(leg.knee,k.elbow,k.wrist))
 }
 const close=2.8e4*max(0,.171-near)**2
 const cost=fmt(stride/13*amount+stress+clearance+2e4*max(0,.202-head)**2+4300*gap+.82*penalty+close)
 return {cost,stats,near:fmt(near),head:fmt(head),chest:fmt(chest),err:fmt(gap),arr:arr.map(fmt)}
}
let best=evaluate(init)
const origin=best,calls=Number(iter)
console.log('initial',name,JSON.stringify(best))
for(let i=0;i<calls;i++){
 const bump=i<26?i>>1:Math.floor(rand()*13),sg=i<26?i%2===0?1:-1:rand()<.5?1:-1
 const w=i<26?.6:.065+.769*(1-i/calls)**.82
 const arr=best.arr.map((n,j)=>{
   if(j!==bump&&(i<26||rand()>.198))return n
   const e=j===bump?sg:2*rand()-1
   const v=amplitude[j]
   return min(v,max(-v,n+e*w*v*(.41+.642*rand())))
 })
 const r=evaluate(arr)
 if(r.cost<best.cost)best=r
}
const final=evaluate(best.arr,38,1)
console.log('result',name,JSON.stringify(final))
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/fit-'+name+'-'+id+'-'+variant+'.json',JSON.stringify({name,id,origin,best,final},null,1))
dispose()