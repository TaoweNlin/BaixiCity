// CPU regression for the synchronous ArcForge 2.1 cloth path.
// --live runs the actual wardrobe and weapon fall/roll controls.
// --cached also replays the optional motion capture made by raid_cloth_verify.
import test from 'node:test'
import assert from 'node:assert/strict'
import {setPriority,constants} from 'node:os'
import {readFileSync} from 'node:fs'
import {Matrix4} from 'three'
import {compileClothFans,bakeStableNormals,moduleForCloth} from '@arcforge2/wasm/cloth'
import {nativeGarment} from '../assets/character/relay/elastic-kernel.js'
import {liveGarment} from '../assets/character/relay/elastic.js'
setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)
const U=Uint32Array,F=Float32Array
function rowsOf(fan,i){
 const p=fan.words[6*i+5]
 if(p)return Array.from(fan.extra.subarray(p,p+fan.extra[p-1]))
 return [...new Set(new Uint16Array(fan.words.buffer,24*i+4,8))]
}
test('inline incidence, empty panels and both overflow conditions',()=>{
 const none=compileClothFans(0,[],[])
 assert.equal(none.words.length+none.extra.length+none.begin+none.end,0)
 const plain=compileClothFans(4,[3,3,6],[9,6,3])
 assert.deepEqual(rowsOf(plain,1),[0])
 assert.deepEqual([plain.begin,plain.end],[3,12])
 assert.throws(()=>compileClothFans(3,[0],[1]))
 assert.throws(()=>compileClothFans(3,[0],[9]))
 assert.throws(()=>compileClothFans(3,[0],[]))
 const a=new U(8*65536+1),b=new U(a.length).fill(3)
 a[a.length-1]=6;b[b.length-1]=9
 const packed=compileClothFans(4,a,b)
 const fan=rowsOf(packed,0)
 assert.equal(fan.length,65536)
 for(let i=0;i<fan.length;i++)assert.equal(fan[i],i)
 assert.deepEqual(rowsOf(packed,2),[65536])
 assert.deepEqual(rowsOf(packed,3),[65536])
})
test('stable normals exclude authored negative or positive zero',()=>{
 const ineligible=F.of(.4,-0,.7,0,.1,-.6)
 const normal=F.of(-.4,.5,.1,.1,.2,.3)
 const a=bakeStableNormals(ineligible,normal)
 const b=bakeStableNormals(normal,ineligible)
 assert.deepEqual([a[3],a[7],b[3],b[7]],[0,0,0,0])
 assert.equal(bakeStableNormals(normal,normal)[3],1)
 assert.throws(()=>bakeStableNormals(F.of(1),F.of(1)))
})
test('empty topology, signed zeros and SIMD tail writes through the real Wasm ABI',()=>{
 assert(moduleForCloth())
 for(const n of [0,1,2,3,4,5,9]){
   const model=new F(n*3),normals=new F(n*3),weights=new Uint8Array(n*4)
   for(let i=0;i<n;i++){
     model.set(i%2?[.25,.1,-.8]:[-0,.2,0],3*i)
     normals.set(i%2?[.73,.6,-.55]:[-0,-.8,.6],3*i)
     weights[i*4]=255
   }
   const data={n,ids:U.from({length:n},(_,i)=>i),model,weights:new F(n),triangles:new U(0),stitch:[]}
   const attr={position:{array:model.slice()},normal:{array:normals.slice()},
     skinIndex:{array:new Uint16Array(4*n)},skinWeight:{array:weights}}
   const rig={world:[new Matrix4()],skeleton:{boneInverses:[new Matrix4()]}}
   const options={returnRate:10,compliance:.00002,travel:.05,guard:1.36,max:1.2,min:.7}
   const p=nativeGarment(rig,data,{attributes:attr},new F(n),options,options)
   assert(p);assert.equal(p.edges,0)
   p.update(1/60,false);p.update(1/60,true);p.reset();p.update(1/30,true)
   const want=model.slice(),base=normals.slice()
   for(let i=0;i<n*3;i+=3){
      const x=base[i]+0,y=base[i+1]+0,z=base[i+2]+0
      const r=1/Math.max(.00001,Math.sqrt(x*x+y*y+z*z))
      for(let k=i;k<i+3;k++){want[k]+=0;base[k]=(base[k]+0)*r}
   }
   assert.deepEqual(attr.position.array,want)
   assert.deepEqual(attr.normal.array,base)
 }
})
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
test('a high-valence seam remains live through stamp rollover and reset',()=>{
 const n=76,model=new F(3*n),triangles=[],skinIndex=new Uint16Array(n*4),skinWeight=new Uint8Array(n*4)
 for(let i=0;i<n;i++){
   skinIndex[4*i]=i&1;skinWeight[4*i]=255
   if(!i)continue
   const a=i*Math.PI*2/(n-1)
   model.set([.035*Math.cos(a),.035*Math.sin(a),.007],3*i)
   triangles.push(0,i,i===n-1?1:i+1)
 }
 const data={n,ids:U.from({length:n},(_,i)=>i),model,weights:new F(n).fill(1),triangles:U.from(triangles),stitch:[]}
 const rig={world:[new Matrix4(),new Matrix4()],skeleton:{boneInverses:[new Matrix4(),new Matrix4()]}}
 const options={returnRate:10,compliance:.00002,travel:.05,guard:1.36,max:1.2,min:.7}
 function make(){
   const a={position:{array:model.slice()},normal:{array:new F(3*n).fill(.57)},skinIndex:{array:skinIndex},skinWeight:{array:skinWeight}}
   const c=nativeGarment(rig,data,{attributes:a},new F(n),options,options)
   // Locate the Fabric header by its two actual output streams. This test
   // exercises an epoch wrap without running 268 million frames.
   const u=new U(a.position.array.buffer)
   const k=u.findIndex((v,i)=>v===n&&u[i+2]===triangles.length&&u[i+15]===a.position.array.byteOffset&&u[i+16]===a.normal.array.byteOffset)
   assert(k>=0)
   const panel=u[k+22]>>>2,fan=u[panel+7]>>>2
   assert(u[fan+5]>0,'centre joint needs the U32 table')
   return {a,c,u,panel,fan}
 }
 const first=make(),second=make()
 second.u[second.panel+12]=0xfffffff0
 for(let i=0;i<n;i++)second.u[second.fan+i*6]=1
 for(let j=0;j<10;j++){
   rig.world[1].makeTranslation(.09*Math.cos(.5*j),.065*Math.sin(.24*j),.03)
   if(j===5){first.c.reset();second.c.reset()}
   for(const x of [first,second])x.c.update(1/60,j%3!==1)
   for(const field of ['position','normal'])assert(bytes(first.a[field].array).equals(bytes(second.a[field].array)))
   if(!j)assert.equal(second.u[second.panel+12],0)
 }
 assert(!bytes(first.a.position.array).equals(bytes(model)))
})
const mainMesh=hero=>{
 let mesh
 hero.root.traverseVisible(m=>{
   if(m.isSkinnedMesh&&m.name==='relay.Q07.paint'&&!m.geometry.morphAttributes.position)mesh=m
 })
 assert(mesh)
 return mesh
}
function independent(source,rig,backend){
 const mesh={name:'relay.Q07.paint',isSkinnedMesh:true,geometry:source}
 const root={traverseVisible(fn){fn(mesh)},traverse(fn){fn(mesh)}}
 const cloth=liveGarment({root,rig},{backend})
 assert.equal(cloth.backend,backend)
 return {mesh,cloth}
}
function compare(a,b,id){
 for(const n of ['position','normal']){
   const x=a.geometry.attributes[n],y=b.geometry.attributes[n]
   assert(bytes(x.array).equals(bytes(y.array)),n+' stream diverged at '+id)
   assert.deepEqual(x.updateRanges,y.updateRanges)
 }
}
if(process.argv.includes('--live'))test('outfit rebind, moving pose, floor roll and suppressed uploads match the JS solver',async()=>{
 const [{createCityHero},{createInteraction},{makePose},{makeProps}]=await Promise.all([
   import('../game/actors/city-hero.js'),import('../assets/character/residents/interaction.js'),
   import('../game/tps/pose.js'),import('../game/tps/props.js')])
 const hero=createCityHero(),gestures=createInteraction(hero),pose=makePose(hero),props=makeProps(hero)
 let clock=0,rolls=0,compared=0,hidden=0
 try{
   const s={id:'02',active:true,draw:1,forming:1,grounded:true,clock,dt:1/60,fire:0,kick:0,
      aim:0,yaw:0,pitch:0,speed:0,forward:0,side:0,turn:0,sprint:0,reload:-1,down:0,hurt:0}
   s.prop=await props.show(s.id);props.root.visible=true
   const controls={field:{active:true,tool:true,load:1},beforeGrip:(p,t,dt)=>pose.before(p,t,dt,s),afterGrip:(p,dt)=>pose.after(p,dt,s)}
   for(const prior of [null,'tide','lune','festival','echo']){
     if(prior){
       hero.setOutfit(prior)
       assert.equal(hero.stride.cloth,null)
       gestures.update(1/60,{mode:'idle',clock:clock+=1/60})
       hero.setOutfit('relay')
     }
     const active=mainMesh(hero),source=active.geometry,ref=independent(source,hero.rig,'js')
     try{
       for(let i=0;i<28;i++){
         const dt=i%4===2?1/120:1/60,present=i===0||i%3!==1
         s.dt=dt;s.speed=s.forward=i<8?3.12:0
         s.clock=clock+=dt
         s.down=Math.max(0,Math.min(1,(i-7)/10,(27-i)/6))
         controls.field.present=present
         const version=active.geometry.attributes.position.version
         gestures.update(dt,{...controls,mode:i<8?'run':'idle',speed:s.speed,forward:s.forward,clock})
         props.tick(s)
         assert.equal(hero.stride.cloth?.backend,'wasm')
         assert.notEqual(active.geometry,source)
         if(hero.pose.roll?.weight>.5)rolls++
         ref.cloth.update(dt,true)
         if(present){compare(active,ref.mesh,String(prior)+'/'+i);compared++}
         else{assert.equal(active.geometry.attributes.position.version,version);hidden++}
       }
     }finally{ref.cloth.dispose()}
   }
   assert(rolls>=5&&compared&&hidden)
   console.log(JSON.stringify({rolls,compared,hidden}))
 }finally{props.dispose();gestures.dispose();hero.dispose()}
})
if(process.argv.includes('--cached'))test('complete captured movement and cover history',async()=>{
 const {createCityHero}=await import('../game/actors/city-hero.js')
 const hero=createCityHero()
 let js,native
 try{
   const source=mainMesh(hero).geometry
   const root=new URL('../work/cloth-inputs/',import.meta.url)
   const frames=JSON.parse(readFileSync(new URL('poses.json',root),'utf8'))
   const binary=readFileSync(new URL('poses.bin',root))
   const poses=new Float64Array(binary.buffer,binary.byteOffset,binary.byteLength/8)
   const count=hero.rig.world.length
   assert.equal(poses.length,frames.length*count*16)
   const rig={world:Array.from({length:count},()=>new Matrix4()),skeleton:hero.rig.skeleton}
   js=independent(source,rig,'js');native=independent(source,rig,'wasm')
   let i=0
   for(const [name,dt] of frames){
      for(let j=0;j<count;j++)rig.world[j].fromArray(poses,(i*count+j)*16)
      js.cloth.update(dt,true);native.cloth.update(dt,true)
      compare(js.mesh,native.mesh,name+'/'+i++)
   }
   console.log(JSON.stringify({poses:i,bones:count,edges:native.cloth.edges}))
 }finally{js?.cloth.dispose();native?.cloth.dispose();hero.dispose()}
})
