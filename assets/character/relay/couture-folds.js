import {bell,patch,V} from './couture-tools.js'
import {smoothstep as ramp} from '@arcforge2/core'

// Subdivide only where two lines of tension meet. Reuse the vertices
// vacated by the old piping so the wardrobe's original sections and the
// vertex offsets of all other parts remain stable.
function bisect(g,base,end,pool,limit,weight){
  const {position:p,skinIndex:j,skinWeight:w}=g.attributes
  const a=V(),b=V(),cuts=new Map(),prepared=[]
  const id=(x,y)=>Math.min(x,y)*65536+Math.max(x,y)
  let at=pool
  const cloth=[],all=g.index.array,other=[]
  for(let i=0;i<all.length;i+=3){
    if(all[i]>=base&&all[i]<end)cloth.push(all[i],all[i+1],all[i+2])
    else other.push(all[i],all[i+1],all[i+2])
  }
  let part=cloth
  for(let pass=0;pass<3&&at<limit;pass++){
    prepared.length=0;cuts.clear()
    for(let k=0;k<part.length;k+=3)for(let n=0;n<3;n++){
      const x=part[k+n],y=part[k+(n+1)%3],key=id(x,y)
      if(cuts.has(key))continue
      cuts.set(key,0)
      a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y)
      const d=a.distanceTo(b)*1000
      a.lerp(b,.5).multiplyScalar(1000)
      const priority=d*weight(a)
      if(priority>1)prepared.push({x,y,key,priority})
    }
    prepared.sort((u,v)=>v.priority-u.priority)
    if(!prepared.length)break
    for(const {x,y,key} of prepared){
      if(at>=limit)break
      cuts.set(key,at)
      for(const field of [p,g.attributes.normal,g.attributes.color,g.attributes.finish,g.attributes.drapeZone]){
        for(let k=0;k<field.itemSize;k++)field.setComponent(at,k,.5*(field.getComponent(x,k)+field.getComponent(y,k)))
      }
      const weights=new Map()
      for(const corner of [x,y])for(let k=0;k<4;k++){
        const bone=j.getComponent(corner,k),amount=w.array[4*corner+k]
        if(amount>0)weights.set(bone,(weights.get(bone)||0)+amount*.5)
      }
      const palette=[...weights].sort((u,v)=>v[1]-u[1])
      let rest=255
      for(let k=3;k>=0;k--){
        j.setComponent(at,k,palette[k]?.[0]||0)
        const amount=k?Math.min(rest,Math.round(palette[k]?.[1]||0)):rest
        w.array[at*4+k]=amount;rest-=amount
      }
      at++
    }
    const out=[]
    const half=(a,b,c,ab)=>out.push(a,ab,c,ab,b,c)
    const double=(a,b,c,ab,bc)=>out.push(a,ab,c,ab,bc,c,ab,b,bc)
    for(let i=0;i<part.length;i+=3){
      const u=part[i],v=part[i+1],s=part[i+2]
      const uv=cuts.get(id(u,v)),vs=cuts.get(id(v,s)),su=cuts.get(id(s,u))
      if(uv&&vs&&su)out.push(u,uv,su,uv,v,vs,vs,s,su,uv,vs,su)
      else if(uv&&vs)double(u,v,s,uv,vs)
      else if(vs&&su)double(v,s,u,vs,su)
      else if(su&&uv)double(s,u,v,su,uv)
      else if(uv)half(u,v,s,uv)
      else if(vs)half(v,s,u,vs)
      else if(su)half(s,u,v,su)
      else out.push(u,v,s)
    }
    part=out
  }
  g.setIndex(other.concat(part))
  return at
}

export function hipFolds(g){
  const {position:p,color:c}=g.attributes
  const stop=bisect(g,22131,24124,24124,25606,v=>{
    const y=v.y,u=Math.abs(v.x)
    if(y>1041||y<937||u>141||v.z<61)return 0
    return 1/(4.6+5*ramp(74,139,u)+3*ramp(1009,1042,y))
  })
  for(let i=22131;i<stop;i++){
    const x=1000*p.getX(i),y=1000*p.getY(i),z=1000*p.getZ(i),u=Math.abs(x)
    if(y>1080||z<48||u>171)continue
    const weight=ramp(52,104,z)*ramp(933,954,y)*ramp(1071,1035,y)
    const bias=x<0?0:1.5
    const high=973+.369*u+bias+.00043*u*u
    const low=974-.258*u-.00041*u*u-bias
    const tension=patch(u-39,y-high,41,4.8)
    const diagonal=patch(u-43,y-high+7.1,43,8.7)
    const lowlight=patch(u-35,y-low,34,4.7)
    const lip=patch(u-48,y-low-6.8,40,6.5)
    const shadow=patch(u-19,y-981,45,36)
    const edge=patch(u-128,y-1002-.38*(u-116),23,6.3)
    const centre=patch(u,y-981,9.2,25)
    const amount=weight*(-1.23*tension+.83*diagonal-1.31*lowlight+.81*lip-1.54*centre-.72*edge)
    const light=1+weight*(-.38*tension+.096*diagonal-.267*lowlight+.069*lip-.367*shadow-.14*edge-.232*centre)
    c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light)
    p.setZ(i,(z+amount)*.001)
  }
}
