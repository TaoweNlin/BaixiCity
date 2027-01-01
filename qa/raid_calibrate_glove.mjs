import{hero,V,equip,dispose,s}from'../output/wallmotion/harness.mjs'
import{shell}from'../output/wallmotion/hull.mjs'
import{trigger}from'../game/raid/rig/grips.js'
import{trainingTool}from'../game/raid/motion/tool.js'
import{Quaternion,Euler}from'three'
const live=hero.articulate({cloth:false})
// Independent of gait or camera. Reset all tendons before each fit.
const seeds=[[0,0,0,0,0,0],[-4,2,0,0,0,0],[1,-5,4,0,0,0],[1,4,-2,-5,4,0],[-4,0,4,0,4,3],[-12,0,2,0,0,0],[-15,-3,2,2,0,-2],[-9,-2,1,5,-5,0]]
const v=V(),check=V()
const masks=['Thumb','Index','Middle','Ring','Little'].map(n=>new RegExp('Right'+n))
const arrays=[]
hero.root.traverseVisible(m=>{
   if(!m.isSkinnedMesh||m.name.includes('edge'))return
   const {position:P,skinIndex:J}=m.geometry.attributes,I=[],ids=[]
   const digit=m.skeleton.bones.map(b=>masks.findIndex(r=>r.test(b.name)))
   for(let i=0;i<P.count;i++){
      const j=digit[J.getX(i)]
      if(j>=0){I.push(i);ids.push(j)}
   }
   if(I.length)arrays.push({m,I,ids})
})
for(let n=0;n<43;n++)live.drive({},1/120)
const args=process.argv.slice(2)
for(const id of args.length?args:['02','08','09','36']){
 await equip(id)
 const prop=s.prop,inside=shell(prop)
 const scale=(v,i)=>i<3?.001:.0174533
 const original=[-2,-54,36,0,0,-12.4]
 function evaluate(values){
    const [x,y,z,a,b,c]=values.map((v,i)=>scale(v,i)*v)
    const handle={local:V(x,y,z),rotation:trigger.clone().multiply(new Quaternion().setFromEuler(new Euler(a,b,c,'YXZ')))}
    const test=trainingTool(prop,{handle})
    Object.assign(test.tool.status,{active:true,weight:1,closure:0,gap:1})
    hero.rig.hands.reset()
    for(let i=0;i<4;i++)test.present(live,.049)
    const inv=prop.root.matrixWorld.clone().invert()
    const hits=new Array(5).fill(0),near=hits.slice(),tally=hits.slice()
    let penalty=0
    for(const {m,I,ids} of arrays){
       m.skeleton.update()
       for(let j=0;j<I.length;j++){
          const u=m.getVertexPosition(I[j],v).applyMatrix4(m.matrixWorld).applyMatrix4(inv),t=ids[j]
          const depth=inside(u)*1000
          if(depth>0){
             tally[t]++;hits[t]=Math.max(hits[t],depth)
             penalty+=depth*depth*.033
             continue
          }
          for(const axis of ['x','y','z']){
             check.copy(u)
             check[axis]+=.0025
             if(inside(check)>0){near[t]++;break}
             check[axis]-=.005
             if(inside(check)>0){near[t]++;break}
          }
       }
    }
    const score=penalty+hits.reduce((s,v)=>s+v*v,0)+near.reduce((s,v,i)=>s+Math.max(0,(i===1?0:6)-v)*1.01,0)+values.reduce((s,v,i)=>s+(i===0?.075:i<3?.123:i===5?.407:.121)*(original[i]-v)**2,0)
    return {score:+score.toFixed(3),values,hit:hits.map(Math.round),contacts:near,count:tally}
 }
 let best=evaluate(original)
 console.log(id,'before',JSON.stringify(best))
 const baseline=best
 for(const start of seeds){
   const prev=best
   best=evaluate(original.map((x,i)=>x+start[i]))
   for(const step of [4,2,1,1]){
      for(const i of [0,1,2,5,3,4]){
         const v=best.values
         for(const dir of [-1,1]){
            const candidate=v.slice()
            candidate[i]+=dir*step*(i<3?1:1.5)
            if(Math.abs(candidate[i]-original[i])>(i===0?18:i<3?9:13))continue
            const result=evaluate(candidate)
            if(result.score<best.score)best=result
         }
      }
   }
   if(prev.score<best.score)best=prev
 }
 const checked=evaluate(best.values)
 if(checked.score>baseline.score+.01)throw Error('Glove fit regressed')
 console.log(id,'after',JSON.stringify(checked))
}
dispose()