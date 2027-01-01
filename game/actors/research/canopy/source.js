// Read the production tree after its leaves and blossom cups have been
// modelled. A whole shoot belongs to exactly one primary bough. This keeps
// the original tree's holes, colour distribution and lean in every view.
import {Vector3} from 'three'
import {scaffold,cookTree,species} from '../../../pipeline/botany.js'
const V=(...args)=>new Vector3(...args)
const up=V(0,1,0)
export function speciesName(kind){
 const name=kind==='gold'?'golden':kind==='tea'?'camphor':kind
 if(!Object.hasOwn(species,name))throw new RangeError('No crown for '+kind)
 return name
}
export function sourceTree(kind,seed){
 const id=speciesName(kind)
 const {tips,wood,spec}=scaffold(id,seed)
 const {leaves,counts}=cookTree(id,seed,1)
 const attrs=leaves.attributes
 const stride=attrs.position.count/tips.length,step=leaves.index.count/tips.length
 if(!Number.isInteger(stride)||!Number.isInteger(step)||step%3!==0){
   throw new Error('Non-uniform shoot mesh in '+id)
 }
 const groups=[]
 let cursor=0
 while(cursor<tips.length){
   const start=cursor,arm=tips[cursor].arm
   while(cursor<tips.length&&tips[cursor].arm===arm)cursor++
   groups.push({arm,first:start*stride,last:cursor*stride,begin:start*step,end:cursor*step,
      order:tips[start].f,tipCount:cursor-start})
 }
 return {id,seed,tips,spec,wood,counts,groups,attrs,index:leaves.index.array}
}
// Principal axes are fitted separately, with a progressively steeper
// elevation towards the top of the canopy. The view camera is never used.
function basis(tree,group,layer){
 const {first,last,arm,order}=group
 const P=tree.attrs.position
 const centre=V(),p=V()
 const dt=1/(last-first)
 for(let i=first;i<last;i++)centre.add(p.fromBufferAttribute(P,i))
 centre.multiplyScalar(dt)
 let xx=0,xz=0,zz=0
 for(let i=first;i<last;i++){
    const x=P.getX(i)-centre.x,z=P.getZ(i)-centre.z
    xx+=x*x;xz+=x*z;zz+=z*z
 }
 const base=.5*Math.atan2(2*xz,xx-zz)
 const a=base+(layer===1?(arm%2?-1:1)*(1.162+.096*Math.cos(arm*3.14)):0)
 const lateral=V(Math.cos(a),0,Math.sin(a))
 const roof=layer===2?1.373:layer===1?.121+.184*Math.cos(arm*4.937):.187+order*.49+.127*(arm%3)
 const lift=Math.sin(roof),shelf=Math.cos(roof)
 const forward=V(-lateral.z,0,lateral.x)
 const off=centre.clone().sub(tree.tips[0].proxy.tree.c)
 if(forward.dot(off)<0){forward.negate();lateral.negate()}
 forward.multiplyScalar(shelf);forward.y=lift
 const rise=V().crossVectors(forward,lateral).normalize()
 return {centre,lateral,forward,rise}
}
export function project(tree,group,layer=0){
 const {first,last}=group,P=tree.attrs.position,C=tree.attrs.color
 const frame=basis(tree,group,layer)
 const {centre,lateral,forward,rise}=frame
 const n=last-first
 const u=new Float32Array(n),v=new Float32Array(n),depth=new Float32Array(n)
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 const p=V(),ink=V(),q=V()
 for(let i=first,j=0;i<last;i++,j++){
    p.fromBufferAttribute(P,i).sub(centre)
    const x=u[j]=p.dot(lateral)
    const y=v[j]=p.dot(rise)
    depth[j]=p.dot(forward)
    x0=Math.min(x0,x);x1=Math.max(x1,x)
    y0=Math.min(y0,y);y1=Math.max(y1,y)
    ink.add(q.fromBufferAttribute(C,i))
 }
 const width=x1-x0,height=y1-y0
 ink.multiplyScalar(1/n)
 for(let j=0;j<n;j++){
   u[j]=(u[j]-x0)/width
   v[j]=(v[j]-y0)/height
 }
 return {...frame,x0,y0,width,height,ink,u,v,depth,group,layer}
}
