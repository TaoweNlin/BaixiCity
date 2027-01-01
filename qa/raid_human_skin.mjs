// Validate the rendered mesh rather than only driver coordinates.
import {createCityHero} from '../game/actors/city-hero.js'
import {createSession} from '../anatomy/protocol.js'
import {readHuman} from '@arcforge2/animation'
import {Vector3 as V,Quaternion as Q} from 'three'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const a=createCityHero(),s=createSession(a),k=s.body.rig,m=s.body.sim,sk=a.rig.skeleton
const mapping={Hips:'pelvis',Spine:'lumbar',Chest:'chest',Neck:'neck',Head:'head'}
for(const [side,id] of [['Right','R'],['Left','L']])
 for(const [tag,name] of Object.entries({UpperArm:'arm',LowerArm:'fore',Hand:'hand',UpperLeg:'thigh',LowerLeg:'shin',Foot:'foot'}))
    mapping[side+tag]=name+id
const aliases=Object.entries(mapping).map(([name,id])=>[sk.bones.find(b=>b.name===name),k.byName[id]])
const meshes=[]
a.root.traverseVisible(m=>{if(m.isSkinnedMesh&&m.name==='relay.Q07.paint'&&!meshes.some(o=>o.geometry===m.geometry))meshes.push(m)})
const stats={bones:sk.bones.length,frames:0,rigCount:aliases.length,weights:0,weight:0,joints:0,angles:0,round:0,air:0,ground:1,kneelingSkinMin:1,kneelingSkinMax:-1,kneeFrames:0,groups:{},bad:0,stable:true}
const loc=new V(),rot=new Q(),inv=new Q(),prior=k.zeros()
const pt=a=>a.toArray().map(v=>Math.round(v*1000))
const fmt=n=>+n.toFixed(4)
const separate=(names,v,r)=>{
 if(r>0)return v.y>.382&&v.y<.66?'patella':v.y<.382?'shin':'thigh'
 if(names.includes('Deltoid')||/UpperArm/.test(names)&&names.includes('Chest'))return 'shoulder'
 if(/HipFold|UpperLeg/.test(names)&&v.y>.74)return 'shorts'
 if(/Forearm|Radius|LowerArm|Elbow/.test(names))return 'sleeve'
 if(/Spine|Thoracic|Lumbar|Chest/.test(names))return 'jacket'
 if(/Hand|Index|Ring|Middle|Little|Thumb/.test(names))return 'glove'
 if(/Foot/.test(names)&&v.y<.212)return 'trainer'
 return 'misc'
}
const skin=meshes.map((mesh,r)=>{
 const g=mesh.geometry,{position:p,skinWeight:w,skinIndex:j}=g.attributes
 const points=[],groups=[],edges=[],shoes=[],seen=new Set(),labels=[]
 for(let i=0;i<p.count;i++){
   let sum=0,names=[]
   for(let n=0;n<4;n++){
     const a=w.getComponent(i,n),b=j.getComponent(i,n)
     if(!a)continue
     assert.ok(b<sk.bones.length&&a>0)
     names.push(sk.bones[b].name);sum+=a
   }
   stats.weights++
   stats.weight=Math.max(stats.weight,Math.abs(1-sum))
   const q=new V().fromBufferAttribute(p,i)
   labels.push(names.join(' '))
   groups.push(separate(labels[i],q,r));points.push(q)
   if(groups[i]==='trainer'&&q.y<.095)shoes.push(i)
 }
 for(let k=0;k<g.index.count;k+=3)for(let j=0;j<3;j++){
   const x=g.index.getX(k+j),y=g.index.getX(k+(j+1)%3)
   const u=Math.min(x,y),v=Math.max(x,y),id=u*p.count+v
   if(seen.has(id))continue
   seen.add(id)
   const rest=points[u].distanceTo(points[v])
   if(rest<.00385||rest>.088)continue
   const label=['shoulder','shorts','patella','sleeve','jacket','trainer'].find(key=>groups[u]===key||groups[v]===key)||groups[u]
   const store=stats.groups[label]??={small:100,large:0,samples:0,extended:0,pinched:0,hist:new Uint32Array(200)}
   if(label==='misc')continue
   edges.push({u,v,rest,store})
 }
 return {mesh,rest:points.map(v=>v.clone()),points,labels,edges,shoes}
})
function sample(name,t){
 const tag=[name,t]
 sk.update()
 stats.frames++
 readHuman(k,s.pose,prior)
 for(let i=0;i<prior.length;i++){
   const delta=m.state.q[i]-prior[i]
   stats.round=Math.max(stats.round,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))))
 }
 for(const [bone,link] of aliases){
   loc.setFromMatrixPosition(bone.matrixWorld);rot.setFromRotationMatrix(bone.matrixWorld)
   const target=link.id.startsWith('fore')?s.pose.frames[link.id]:link.q
   stats.joints=Math.max(stats.joints,loc.distanceTo(link.pos))
   stats.angles=Math.max(stats.angles,rot.angleTo(target))
 }
 for(const {mesh,points,rest,labels,edges,shoes} of skin){
   for(let i=0;i<points.length;i++)mesh.getVertexPosition(i,points[i])
   if(name==='knee'&&s.state().kneeLoad>50&&s.live.intent?.lowering===1&&!shoes.length){
      const side=s.live.intent.kneel==='R'?'Right':'Left'
      if(labels.some(v=>v.includes(side+'KneeVolume'))){
         let min=Infinity
         const used=mesh.geometry.index.array
         for(let i=0;i<used.length;i++)min=Math.min(min,points[used[i]].y)
         stats.kneelingSkinMin=Math.min(stats.kneelingSkinMin,min)
         stats.kneelingSkinMax=Math.max(stats.kneelingSkinMax,min)
         stats.kneeFrames++
      }
   }
   if(shoes.length){
     let min=Infinity
     for(const id of shoes)min=Math.min(min,points[id].y)
     if(!Number.isFinite(min))stats.bad++
     if(stats.ground>min){stats.ground=min;stats.low=tag}
     if(stats.air<min){stats.air=min;stats.high=tag}
   }
   for(let i=0;i<edges.length;i++){
      const {u,v,rest:length,store:b}=edges[i]
      const ratio=points[u].distanceTo(points[v])/length
      if(!Number.isFinite(ratio)){stats.bad++;continue}
      b.samples++;b.hist[Math.min(199,Math.floor(50*ratio))]++
      if(ratio<.38)b.pinched++
      if(ratio>1.8)b.extended++
      if(ratio>=b.small&&ratio<=b.large)continue
      const detail={tag,indices:[u,v],at:[pt(rest[u]),pt(rest[v])],bones:[labels[u],labels[v]],physical:[pt(points[u]),pt(points[v])],mm:fmt(1000*length)}
      if(b.small>ratio){b.small=ratio;b.smallAt=detail}
      if(b.large<ratio){b.large=ratio;b.largeAt=detail}
   }
 }
}
for(const [action,length] of [['squat',540],['low',1056],['stride',865],['turn',780],['hand',1790],['force',700],['free',315],['walk',1940],['knee',1560],['weight',1650]]){
 s.select(action);s.reset()
 for(let t=0;t<length;t+=+process.argv[3]||38){
    if(action==='free'&&t<54)s.free.target.set(-.624,.776,1.021)
    if(t>0)s.advance(+process.argv[3]||38)
    stats.stable&&=s.state().stable
    sample(action,t)
 }
}
for(const [key,b] of Object.entries(stats.groups)){
 if(!b.samples){delete stats.groups[key];continue}
 let sum=0
 for(let i=0;i<200;i++){
    sum+=b.hist[i]
    if(b.p1==null&&sum>=b.samples*.01)b.p1=i*.02
    if(b.p99==null&&sum>=b.samples*.99)b.p99=i*.02
 }
 delete b.hist
 console.log(key,fmt(b.small),fmt(b.large),fmt(b.p1),fmt(b.p99),b.pinched,b.extended,b.largeAt.indices,b.largeAt.tag)
}
console.log(JSON.stringify({...stats,groups:undefined}))
mkdirSync('output/raid10',{recursive:true})
writeFileSync('output/raid10/skin-'+(process.argv[2]||'articulation')+'.json',JSON.stringify(stats,null,2))
a.dispose()
assert.ok(stats.bad===0&&stats.weight<.00001&&stats.round<1e-5&&stats.angles<.0001&&stats.joints<1e-5&&stats.stable)
assert.ok(stats.kneeFrames>0&&stats.kneelingSkinMin>-.002&&stats.kneelingSkinMax<.005)
assert.ok(stats.air<.006&&stats.ground>-.004)
assert.ok(stats.groups.shorts.large<2.3&&stats.groups.shorts.p99<1.58)
assert.ok(stats.groups.shoulder.large<1.78&&stats.groups.jacket.large<1.85)