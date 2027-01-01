import {TrainerMesh} from './trainers-mesh.js'
import {buildSole,soleHull} from './trainers-sole.js'
import {buildUpper} from './trainers-upper.js'
import {laceTrainer} from './trainers-laces.js'

// Source-bind foot axis and ankle in millimetres before the A-pose.
const cos=Math.cos(Math.PI/90),sin=Math.sin(Math.PI/90)
const ankleX=108.537111,ankleZ=-29.748831
let last
export function shoeLast(){
 if(last)return last
 const data=new TrainerMesh()
 buildSole(data)
 buildUpper(data)
 laceTrainer(data)
 data.finishNormals()
 data.hull=soleHull(data)
 return last=data
}
function stamp(g,start,end,side,indices){
 const data=shoeLast()
 const {position:p,skinIndex:j,skinWeight:w,normal:n,finish:f,color:c,drapeZone:d}=g.attributes
 const b=side<0?11:19
 if(data.count!==end-start)throw Error('Qinglan trainer needs '+data.count+' vertices for '+(end-start)+' slots')
 for(let i=start;i<end;i++){
    const id=i-start,k=3*id,m=4*id
    const x=data.p[k],z=data.p[k+2],nx=data.n[k],nz=data.n[k+2]
    p.setXYZ(i,side*(ankleX+cos*x+sin*z)*.001,data.p[k+1]*.001,(cos*z-sin*x+ankleZ)*.001)
    n.setXYZ(i,side*(cos*nx+sin*nz),data.n[k+1],cos*nz-sin*nx)
    c.setXYZ(i,data.rgb[k],data.rgb[k+1],data.rgb[k+2])
    f.setXYZW(i,data.finish[m],data.finish[m+1],data.finish[m+2],data.finish[m+3])
    d.setX(i,3)
    j.setXYZW(i,b,b-1,0,0)
    w.array[4*i]=255-data.weights[id];w.array[4*i+1]=data.weights[id];w.array[4*i+2]=w.array[4*i+3]=0
 }
 for(let i=0;i<data.index.length;i+=3){
    const idx=data.index
    indices.push(start+idx[i],start+idx[i+(side<0?2:1)],start+idx[i+(side<0?1:2)])
 }
 return {
    start,soleEnd:start+data.soleEnd,
    upperStart:start+data.layout.upper[0],lacesStart:start+data.layout.laces[0],
    end:start+data.count
 }
}
export function sizeTrainer(g){
 // Replace the old indexed islands in place. The neighboring wardrobe
 // and glove indices remain stable across the change of footwear.
 const d=g.attributes.drapeZone
 const indices=[],a=g.index.array
 for(let i=0;i<a.length;i+=3)if(d.getX(a[i])<250)indices.push(a[i],a[i+1],a[i+2])
 const start=d.array.indexOf(251),split=d.array.indexOf(252),end=d.array.lastIndexOf(252)+1
 if(start<0||split<start||end<split)throw Error('Missing shoe slots')
 g.userData.trainers={right:stamp(g,start,split,-1,indices),left:stamp(g,split,end,1,indices)}
 g.setIndex(indices)
}
