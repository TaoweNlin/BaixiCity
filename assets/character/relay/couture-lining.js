import {Vector3} from 'three'
import {lerp,smoothstep as ramp} from '@arcforge2/core'
import {surface} from './legs.js'

const cutAt=12,bottom=19,steps=40
const theta=k=>(k-20)*Math.PI/20
// Both the cut line and its facing turn down under the side vent.
// Ease that return over the top of the thigh during deep hip flexion.
function top(a){
  const s=Math.sin(a)
  const edge=925+21.6*s+2.2*Math.cos(a)+1.7*s*s+1.55*ramp(.897,.999,s)
  return edge-13.2*Math.exp(-(((a-1.18)/.34)**2))
             -4.6*Math.exp(-(((a-1.57)/.27)**2))
             -2.85*Math.exp(-(((a-2.355)/.298)**2))
}
const contact=a=>-5.1*ramp(.43,.91,Math.sin(a))-4.64*ramp(-.41,-.87,Math.sin(a))
const point=(side,k)=>{
  const a=theta(k)
  return new Vector3(...surface(side,top(a)+2.15,a,contact(a)))
}

// The leg mesh ends under the turned edge instead of extending unseen
// into the waistband. Its last ring is sewn to a separate facing.
export function hideUnderShorts(g,side){
  const {position:p,skinWeight:w,skinIndex:j,color:c}=g.attributes
  const lower=p.getY(steps*bottom)*1000,bone=side<0?9:17
  for(let k=0;k<steps;k++){
    const a=theta(k),y0=top(a)+2.15,run=Math.min(24,y0-lower)
    for(let row=cutAt;row<bottom;row++){
      const i=row*steps+k,t=(row-cutAt)/(bottom-cutAt)
      const y=lerp(y0,lower,t)
      const [x,,z]=surface(side,y,a,contact(a)*ramp(run,0,y0-y))
      p.setXYZ(i,x*.001,y*.001,z*.001)
      const shadow=ramp(0,16,y0-y)
      c.setXYZ(i,.91+.11*shadow,.544+.206*shadow,.509+.174*shadow)
      j.setXYZW(i,bone,0,0,0);w.setXYZW(i,1,0,0,0)
      for(const target of g.morphAttributes.position)target.setXYZ(i,0,0,0)
      for(const target of g.morphAttributes.normal)target.setXYZ(i,0,0,0)
    }
  }
  const id=g.index.array
  const kept=[]
  for(let i=0;i<id.length;i+=3)if(Math.min(id[i],id[i+1],id[i+2])>=steps*cutAt)kept.push(id[i],id[i+1],id[i+2])
  g.setIndex(kept);g.computeVertexNormals()
  return g
}

// 240 samples line up exactly with both the 48-vertex opening and the
// 40-vertex limb, down to the irregular inner turn. Keep the hidden cap
// opaque even for a low-angle camera during the vehicle transfer.
export function sewLining(cut,g){
  const p=g.attributes.position
  for(const [start,side,bone] of [[23101,-1,9],[24076,1,17]]){
    cut.bone=bone
    const edge=k=>new Vector3().fromBufferAttribute(p,start+k%48).multiplyScalar(1000)
    const waist=new Vector3(side*87,955,12)
    const {skinIndex:jointIds,skinWeight:jointWeights}=g.attributes
    const support=(i,joint)=>{
      const index=start+i%48
      for(let t=0;t<4;t++)if(jointIds.getComponent(index,t)===joint)return jointWeights.array[4*index+t]
      return 0
    }
    const since=cut.p.length/3
    cut.patch(240,3,(u,v,k)=>{
      const h=48*u,q=40*u+10,i=Math.floor(h),j=Math.floor(q)
      const a=edge(i).lerp(edge(i+1),h-i)
      const b=point(side,j%40).lerp(point(side,(j+1)%40),q-j)
      let at
      if(k===0)at=a
      if(k===1)at=a.lerp(b,.68).add(new Vector3(0,3.6,0))
      if(k===2)at=b
      if(k===3)at=b.lerp(waist,.43)
      if(k<2)cut.seams?.push({index:cut.p.length/3,type:k?'lining':'edge',
        width:240,weights:[[start+i%48,1-h+i],[start+(i+1)%48,h-i]]})
      cut.vertex(at,[0x26283e,0x323453,0x202137,0x25253d][k])
      // Copy the eased hem at the outside of the facing. The inner
      // ring remains a precise match to the unblended skin edge.
      if(k<2){
        const opposite=bone===9?17:9
        const load=id=>Math.round(lerp(support(i,id),support(i+1,id),h-i)*(k ? .32 : 1))
        const n=cut.w.length-4,hip=load(1),across=load(opposite)
        cut.j[n+1]=1;cut.j[n+2]=opposite
        cut.w[n]=255-hip-across;cut.w[n+1]=hip;cut.w[n+2]=across
      }
    },side>0)
    const centre=cut.p.length/3
    cut.vertex(waist,0x242339)
    for(let i=0;i<240;i++){
      const a=since+720+i,b=since+720+(i+1)%240
      if(side>0)cut.index.push(a,centre,b)
      else cut.index.push(a,b,centre)
    }
  }
}
