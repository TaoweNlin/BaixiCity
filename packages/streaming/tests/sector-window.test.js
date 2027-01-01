import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Frustum,Matrix4,PerspectiveCamera,Sphere,Vector3} from 'three'
import {SectorWindow,SectorBoxes} from '../src/sector-window.js'

const pad=(r,k)=>Math.max(38,Math.min(164,r*.305))*(1+k*.313)
test('stable window retains exact optics, edge padding, guard, horizon and candidate order',()=>{
 const size=701
 const cells=Array.from({length:size},(_,i)=>({
    x:Math.sin(i*17.9)*1280,z:Math.cos(i*29.2)*1320,radius:i%170,mid:17+i%151,
    reach:i%25?41+i%442:Infinity,base:i%3,advance:(i*.517)%1,
    active:i%11===1,versions:Array(i%3+1),skyline:i%9===0,outer:i%9!==0&&!!(i%25)
 }))
 const window=new SectorWindow(cells,pad,78),masks=new Uint8Array(Math.ceil(size/4))
 const live=cells.map(c=>c.active)
 for(let t=0;t<110;t++){
   const x=Math.sin((t>>1)*.074)*330,z=Math.cos((t>>1)*.19)*490
   const lod=[1,.66,.79,.91][(t>>3)%4],guard=t%4?121:68
   const horizon=t%6?13980:832,scope=t%9<5
   const optical=t<55?1:1.36,m=Math.max(Math.sqrt(optical),scope?1.38:1)
   const sky=Math.max(optical,scope?1.38:1),density=t%8?.801:1
   for(let j=0;j<masks.length;j++)masks[j]=(t*7+j*11)&15
   for(let j=t%7;j<cells.length;j+=7){
     const c=cells[j]
     if(c.base)c.versions[c.base-1]=t%9>4?{}:null
   }
   window.update(x,z,horizon,guard,lod,m,sky,density)
   const retired=t>=12,kept=window.collect(masks,retired)
   const exact=[]
   for(let i=0;i<size;i++){
      const c=cells[i],d=Math.max(0,Math.sqrt((x-c.x)**2+(z-c.z)**2)-c.radius)
      const reach=c.reach*lod*(c.skyline?sky:m)*density
      const slack=c.outer?pad(reach,c.advance):0
      const shown=!!(masks[i>>2]&(1<<(i&3)))
      assert.equal(window.edge[i],d);assert.equal(window.range[i],reach);assert.equal(window.pad[i],slack)
      if(d>horizon||d>reach&&!c.skyline&&d>=reach+slack||!shown&&d>guard){
        if(live[i]||retired&&d>c.mid+78&&c.versions.slice(0,c.base).some(Boolean))exact.push(~i)
        live[i]=false
      }else{
        exact.push(i);live[i]=true
        assert.equal(!!(window.state[i]&4),d>reach)
      }
   }
   assert.deepEqual([...window.indices.subarray(0,kept)],exact)
 }
})

test('cold-completed variants stay eligible for retirement and unmodified cells do not churn',()=>{
 const c={x:0,z:0,mid:20,reach:150,radius:0,advance:0,base:2,versions:[null,null,{}],outer:true}
 const win=new SectorWindow([c],pad,78),mask=new Uint8Array([1])
 const step=x=>{
   win.update(x,0,1000,121,1,1,1,1)
   return [...win.indices.subarray(0,win.collect(mask,true))]
 }
 assert.deepEqual(step(150),[0])
 assert.equal(win.state[0]&4,0)
 assert.deepEqual(step(150+pad(150,0)),[~0])
 assert.deepEqual(step(150+pad(150,0)),[])
 c.versions[1]={}
 assert.deepEqual(step(150+pad(150,0)),[~0])
 c.versions[1]=null
 mask[0]=0
 assert.deepEqual(step(121),[0])
 assert.deepEqual(step(121.00000000000001),[~0])
 assert.deepEqual(step(121.00000000000001),[])
 mask[0]=1
 assert.deepEqual(step(121.00000000000001),[0])
})

test('binary64 box tests match the camera including tangencies, degenerate boxes and detached eyes',()=>{
 const entries=Array.from({length:239},(_,i)=>{
   const x=Math.cos(i*14.2)*3700,z=Math.sin(i*31.2)*3700
   const min=new Vector3(x,0,z)
   const bounds=new Box3(min,new Vector3(x+i%13,i%421,z+i%29))
   return {bounds,sphere:bounds.getBoundingSphere(new Sphere())}
 })
 const index=new SectorBoxes(entries)
 const camera=new PerspectiveCamera(64,1.7,.03,13980),frustum=new Frustum(),m=new Matrix4()
 for(let j=0;j<47;j++){
   const p=camera.position.set(Math.cos(j*.12)*521,45+j*2,1137*Math.sin(j*.31))
   camera.lookAt(0,0,0);camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(let i=0;i<entries.length;i++){
     const {bounds,sphere}=entries[i]
     assert.equal(index.distance(i,p),bounds.distanceToPoint(p))
     assert.equal(index.farthest(i,p),sphere.center.distanceTo(p)+sphere.radius)
     assert.equal(index.intersects(i,frustum.planes),frustum.intersectsBox(bounds))
     assert.equal(index.distance(i,bounds.min),0)
   }
 }
})
