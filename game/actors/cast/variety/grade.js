// A piecewise metric grade. Shape and rest joint centres travel together.
// Multiplying the inverse binds leaves the immutable garment buffers shared.
import * as T from 'three'
import {patterns} from '../core.js'
export function grade(identity){
 const {body:g}=identity,p=patterns[identity.master],unit=p.unit
 const ankle=(p.floor-p.foot[1])*unit,hip=(p.floor-p.hip[1])*unit
 const neck=(p.floor-p.neck[1])*unit,top=(p.floor-p.crown)*unit
 const calf=g.legs,torso=1-(calf-1)*.46,head=g.head
 const hipY=ankle+(hip-ankle)*calf
 const neckY=hipY+(neck-hip)*torso
 const reference=neckY+(top-neck)*head
 const t=g.stature*.001/reference
 const y=v=>v<=ankle?v:v<=hip?ankle+(v-ankle)*calf:v<=neck?hipY+(v-hip)*torso:neckY+(v-neck)*head
 const point=(v,key)=>{
    const target=v.clone()
    if(/^(head|fringe|nape|sweep)/.test(key)){
        target.x*=head;target.y=neckY+(v.y-neck)*head;target.z*=head
    }else if(/^(foot|toe)/.test(key)){
        const dir=key.endsWith('-1')?-1:1
        target.x+=dir*p.foot[0]*unit*(g.hips-1)
    }else if(/^(thigh|knee|patella|hip)/.test(key)){
        target.x*=g.hips;target.y=y(v.y);target.z*=g.depth
    }else if(/^(meta|kn|ph|dip|thumb|thenar|hand|cuff)/.test(key)){
        const s=key.includes('-1')?-1:1
        const wristY=(p.floor-p.hand[1])*unit
        target.x+=s*(g.upper-1)*p.hand[0]*unit
        target.y=hipY+(wristY-hip)*torso+(v.y-wristY)
        target.z+=(g.depth-1)*p.hand[2]*unit
    }else{
        target.x*=g.upper;target.y=hipY+(v.y-hip)*torso;target.z*=g.depth
    }
    return target.multiplyScalar(t)
 }
 const shape=key=>{
    const d=/^(thigh|knee|patella|hip)/.test(key)?[g.hips,calf,g.depth]:
       /^(arm|elbow|joint|chest|spine)/.test(key)?[g.upper,torso,g.depth]:
       /^(head|sweep|nape|fringe)/.test(key)?[head,head,head]:
       key==='neck'?[.5*(head+g.upper),torso,.5*(head+g.depth)]:[1,1,1]
    return d.map(n=>n*t)
 }
 const spec={...p,unit:p.unit*t,seed:identity.seed}
 for(const [field,key] of Object.entries({hip:'thigh1',knee:'knee1',foot:'foot1',toe:'toe1',arm:'arm1',elbow:'elbow1',hand:'hand1',wrist:'hand1',head:'head',neck:'neck',spine:'spine',chest:'chest'})){
    const [x0,h,z]=p[field]
    const v=point(new T.Vector3(x0*unit,(p.floor-h)*unit,z*unit),key)
    spec[field]=[v.x/spec.unit,p.floor-v.y/spec.unit,v.z/spec.unit]
 }
 spec.eyes=p.floor-y((p.floor-p.eyes)*unit)/unit
 spec.crown=p.floor-reference/unit
 return {source:p,spec,t,point,shape}
}
export function scaleSole(s,t){
 return {tip:s.tip*t,top:s.top*t,values:s.values.map(({y,z,w})=>({y:y*t,z:z*t,w}))}
}

