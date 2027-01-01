// Skinned shoulders, jacket, face and hands measured with a moving
// magazine. Static receiver, detachable magazine and hand anchor are
// separate objects. Millimetres; positive numbers indicate overlap.
import {V,s,hero,step,equip,dispose} from '../output/wallmotion/harness.mjs'
import {base} from '../output/wallmotion/mesh.mjs'
import {shell} from '../output/wallmotion/hull.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const args=process.argv.slice(2),ids=args.filter(n=>/^\d\d$/.test(n))
const history=[],groups={}
const {min,max,abs}=Math
const per=Number(args.find(n=>n.startsWith('s='))?.slice(2)||13)
const x=V(),y=V(),z=V(),w=V(),v=V()
const mm=t=>t.toArray().map(x=>Math.round(1000*x))
const fmt=x=>Math.round(x*1e4)/10
const inv=hero.root.matrixWorld.clone()
for(const id of ids.length?ids:['02','08','09','36','41']){
 await equip(id)
 const g=s.prop,gun=g.root,empty=g.mag.clone()
 empty.position.set(10,100,0)
 const body=shell({body:g.body,mag:empty})
 const meshes=[]
 hero.root.traverseVisible(m=>{
    if(!m.isSkinnedMesh)return
    const n=m.geometry.attributes.position.count
    if(m.name==='relay.Q07.paint'&&n>22000)meshes.push([m,[[0,1812,'body'],[10371,16071,'right'],[16071,21771,'left']]])
    if(m.name==='Q07.face')meshes.push([m,[[0,n,'face']]])
    if(m.name==='Q07.hair')meshes.push([m,[[0,n,'hair']]])
 })
 for(const low of [true,false])for(const side of [1,-1]){
   const q={...base,low,side,dist:low?.554:.476,height:low?1.063:2.28,edge:1.786,port:low?'top':'side'}
   step({cover:q,draw:1,reload:-1},57)
   for(const kind of args.includes('reload')?['reload']:args.includes('draw')?['draw']:['reload','draw']){
    const tag=id+(low?'low':'high')+(side>0?'R':'L')+kind
    const peaks=groups[tag]={}
    const N=kind==='reload'?72:28
    for(let i=0;i<=N;i++){
      const t=i/N
      const p=step({reload:kind==='reload'?t:-1,draw:kind==='reload'?1:1-t})
      const row={i,tag,t,mag:s.magHand?mm(s.magHand):null,grip:mm(gun.position),l:mm(p.contacts[1].centre)}
      function take(n,d){
        row[n]=fmt(d)
        if(!(n in peaks)||peaks[n][0]<row[n])peaks[n]=[row[n],i]
      }
      if(s.magHand){
        const offset=g.mag.geometry.attributes.position
        let peak=-1,core=-1
        let height=1
        for(let j=0;j<offset.count;j+=5){
          v.fromBufferAttribute(offset,j).applyMatrix4(g.mag.matrixWorld)
          height=min(height,v.y)
          for(const leg of [p.left,p.right]){
             x.subVectors(leg.knee,leg.hip)
             const a=min(1,max(0,x.dot(y.subVectors(v,leg.hip))/max(1e-9,x.lengthSq())))
             peak=max(peak,.112-.042*a-z.copy(leg.hip).addScaledVector(x,a).distanceTo(v))
          }
          core=max(core,.111-v.distanceTo(p.waist),.126-v.distanceTo(p.chest))
        }
        take('thigh',peak);take('ribs',core);take('floor',-height)
        take('palm',p.contacts[1].centre.distanceTo(s.magHand))
        take('fingers',p.contacts[1].gap)
      }
      if(!args.includes('quick')){
        for(const [m,pieces] of meshes){
          m.skeleton.update()
          inv.copy(gun.matrixWorld).invert().multiply(m.matrixWorld)
          for(const [start,end,name] of pieces){
             let depth=0,count=0
             for(let j=start;j<end;j+=per*(name==='hair'?6:1)){
                m.getVertexPosition(j,w)
                w.applyMatrix4(inv)
                if(abs(w.x)>.094||abs(w.y)>.234||w.z<-.342||w.z>1)continue
                const d=body(w)
                if(d>.002)count++
                if(d>depth){depth=d;row[name+'At']=[j,...mm(w)]}
             }
             take(name,depth)
             row[name+'Count']=count
          }
        }
      }
      history.push(row)
    }
    console.log(tag,...Object.entries(peaks).map(([k,v])=>k+'='+v.join('@')))
    step({draw:1,reload:-1},48)
   }
 }
}
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/'+(args.find(n=>n.startsWith('tag='))?.slice(4)||'stow')+'.json',JSON.stringify({history,groups}))
dispose()


if(args.includes('gate'))for(const [id,record] of Object.entries(groups)){
  for(const [region,bound] of [['face',1],['thigh',0],['ribs',0],['floor',0],['fingers',3]]){
    const p=record[region]
    if(p&&p[0]>bound)throw Error(JSON.stringify({id,region,bound,p}))
  }
}
