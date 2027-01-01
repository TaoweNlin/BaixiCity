import {Vector3} from 'three'
import {smoothstep as ramp,lerp,clamp} from '@arcforge2/core'
// Continuous garment coordinates from the two hip sockets and lumbar
// anchor. Shell, pocket trim, inner facing and the duplicated hem have
// the same field. A high knee cannot pull the waistband off the trunk.
export function hipField(g,rig){
 const sk=rig.skeleton
 const bone=name=>sk.bones.findIndex(b=>b.name===name)
 const bind=i=>new Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert())
 const hip=bone('Hips'),spine=bone('Spine'),r=bone('RightUpperLeg'),l=bone('LeftUpperLeg')
 const a=bind(r),b=bind(l),axle=a.clone().lerp(b,.5)
 const radius=.5*(b.x-a.x),rise=bind(spine).y-axle.y
 const {position:p,skinWeight:w,skinIndex:j}=g.attributes
 for(let i=0;i<p.count;i++){
    const h=(p.getY(i)-axle.y)/rise
    if(h<-.64||h>1.28)continue
    let left=0,right=0,body=0
    for(let k=0;k<4;k++){
       const id=j.getComponent(i,k),m=w.getComponent(i,k)
       if(id===l)left+=m
       if(id===r)right+=m
       if(id===hip||id===spine)body+=m
    }
    if(body+left+right<.9999||left+right<.000001)continue
    const x=(p.getX(i)-axle.x)/radius,z=(p.getZ(i)-axle.z)/radius
    const face=ramp(-.83,.77,z)
    const top=.96+.057*face,bottom=-.45+.18*face
    const line=clamp((h-bottom)/(top-bottom),0,1)
    const t=lerp(line,ramp(0,1,line),.32+.68*face)
    const crotch=ramp(-.43,-.018,h)*ramp(.77,.24,h)*ramp(.97,0,Math.abs(x))
    const mass=(1-t)*(1-.21*crotch*face)
    const width=.54+.515*ramp(-.43,.14,h)
    const u=clamp(.5+.5*x/width,0,1)
    const balance=lerp(u,u*u*(3-2*u),.412)
    const side=lerp(left/(left+right),balance,ramp(-.481,-.197,h)*ramp(1.12,.68,Math.abs(x)))
    const edge=ramp(-.536,-.217,h)
    const amount=lerp(left+right,mass,edge)
    const pair=Math.round(255*clamp(amount,0,1))
    const share=Math.round(pair*clamp(side,0,1))
    j.setXYZW(i,hip,r,l,0)
    w.setXYZW(i,(255-pair)/255,(pair-share)/255,share/255,0)
 }
}