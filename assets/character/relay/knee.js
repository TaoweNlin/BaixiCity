import {kneeLowering} from './proportions.js'
import {BufferGeometry,BufferAttribute,Vector3,Matrix3} from 'three'
import {smoothstep as ramp,lerp} from '@arcforge2/core'

// The old knee pads kept their sharp edges as they folded. For the bare
// leg, draw each longitudinal contour in the bisector frame of the hinge.
// The cap rolls onto the tibia, the inside folds round a smaller radius,
// and compressed flesh has space to move sideways at deep flexion.
function contour(out,x,y,z,pivot,axis,angle){
 const s=Math.sin(angle),c=Math.cos(angle),r=Math.abs(y)
 const behind=ramp(19,-68,pivot),front=1-behind
 const deep=ramp(.66,1.24,angle)
 const length=72+behind*(28+86*s*s+65*deep)
 const t=Math.min(1,r/length)
 const q=1-t*t*(3-2*t),end=t*t*(2-t)
 const closed=ramp(0,.68,angle)
 const depth=lerp(z,pivot,q*closed)+front*closed*(5.86+3.6*deep)*q
 const peak=depth+(front*7.9+behind*depth*(.8+.036*deep))*s*s
 const cap=peak*q+(1-q)*z*c-s*length*end
 const z1=r>length?z*c-s*r:cap
 const sign=y<0?-1:1
 let a=r*c+s*z*t*(1.5-.5*t*t)
 // Soft contact between the calf and the back of the thigh. In full
 // flexion this still leaves a little curvature either side of the fold.
 const slide=.176*ramp(.84,1.32,angle)*ramp(-84,-9,pivot)
 const floor=(.31-.157*deep+slide)*r/Math.sqrt(1+(r/86)**2)
 const soft=.115*r/Math.sqrt(1+(r/68)**2)+.00001
 const gap=floor-a
 const press=gap<=-soft?0:gap>=soft?gap:(gap+soft)**2/(4*soft)
 a+=press*ramp(342,272,r)
 // In deep flexion the skin on the front of the knee travels along
 // the patella. Spread it farther on the tibial side and cap the peak.
 const roll=ramp(-50,15,pivot)*ramp(.59,1.03,angle)*(1+.31*ramp(1.06,1.32,angle))*ramp(162,105,r)
 a+=roll*r*(.32-.095*Math.tanh(y/24))*Math.exp(-((r/61)**2))
 const capDelta=-8.8*roll*Math.exp(-((r/30)**2))
 const bulge=1+q*(.028*s+.038*deep)*(.39+.61*behind)
 const straighten=ramp(.27,.98,angle)*ramp(183,37,r)
 out.set((x-axis)*bulge+axis*(1-.88*straighten),sign*a,z1+capDelta)
}

// Bare legs use a patella and a soft posterior fold. Work in the
// hinge-bisector frame. The anterior edge rolls on a broad arc, while
// the two facing surfaces of the back fold keep a small positive gap.
// The cross section comes from the authored ring, not the old pad pivot.
function flexionPatch(out,y,u,angle,radius,z){
 const d=Math.abs(y)
 const deep=ramp(.51,1.174,angle)*ramp(252,78,d)
 // The skin glide has a longer support than the cap. Do not truncate it
 // at the cap boundary: that would cut a step across both calves.
 if(d>=285||angle<=.51)return
 const front=.5+.5*u
 const arc=radius*.867
 const cap=radius*1.154-1.47*(Math.hypot(d,arc)-arc)
 const crease=-1.877*radius-.811*(Math.hypot(d,1.966*radius)-1.966*radius)
 const face=radius*1.11*Math.tanh(d/(radius*1.134))+.183*d
 const contact=.114*d+.047*d*Math.exp(-d/81)
 const along=lerp(contact,face,front)*(y<0?-1:1)
 const depth=lerp(crease,cap,front)
 const flesh=ramp(.63,1.13,angle)*ramp(26,106,d)*ramp(285,164,d)
 out.y=lerp(out.y,along,deep)+(y<0?-14.2:6.1)*flesh*front
 out.z=lerp(out.z,depth,deep)
 // Extend the posterior line along each measured shaft. Skin on the
 // inside first rolls into the fold then compresses against the opposing
 // surface. Give the tibial crest its own, firmer outgoing tangent.
 const s=Math.sin(angle),c=Math.cos(angle),sign=y<0?-1:1
 const w=ramp(.685,1.085,angle)*ramp(285,193,d)
 const allow=3.6*Math.tanh(d/26)
 const soft=12
 const free=d*c+z*s-allow
 const y2=allow+(free>soft?free:free< -soft?0:(free+soft)**2/(4*soft))
 const z2=z*c-d*s
 const side=ramp(-.06,-.94,u)
 const roll=ramp(2,95,d)
 const posterior=w*side
 const edge=w*ramp(.16,.91,u)*ramp(8,128,d)*(y<0?.73:.46)
 const cushion=d*(.071+.065*Math.exp(-d/38))
 const back=lerp(cushion,y2,roll)
 out.y=lerp(out.y,sign*back,posterior)
 out.z=lerp(out.z,z2,posterior*ramp(49,193,d))
 out.y=lerp(out.y,sign*y2,edge)
 out.z=lerp(out.z,z2,edge)
}

// The patella guide shares the load with either shaft. Quantise once,
// leaving an exact byte sum and no discontinuities around a ring.
function paintHinge(j,w,i,joint,y){
 const d=Math.abs(y)
 if(d>=103)return
 const t=ramp(103,68,d)
 const v=1-ramp(0,81,d)
 const src=Array.from({length:4},(_,k)=>[j.getComponent(i,k),w.getComponent(i,k)])
 const old=src.find(p=>p[0]===joint+3)?.[1]||0
 const guide=Math.round(255*lerp(old,v,t))
 j.setXYZW(i,joint+(y<0?1:0),joint+3,0,0)
 w.setXYZW(i,1-guide/255,guide/255,0,0)
}

// Fit a real oval through the tibial crest and the posterior fold.
// Separate front/back profiles can look smooth from the side yet leave
// two flat facets and a square edge when viewed along the bent shin.
function fitRings(buffer,local,angle,rows){
 const amount=ramp(.412,.992,angle)
 if(!amount)return
 for(let i=0;i<buffer.length;i+=3*rows){
   const front=i+rows*3/2
   const y=(local[i+1]+local[front+1])*.5
   const w=amount*ramp(263,125,-y)*ramp(218,70,y)
   if(!w)continue
   const center=.5*(buffer[i]+buffer[front])
   const lateral=i+rows*3/4
   const span=.5*Math.abs(buffer[lateral]-buffer[lateral+rows*3/2])
   const radius=47.57+1.4*ramp(-78,24,y)+2.89*ramp(37,171,y)
   const width=lerp(1,radius/Math.max(1,span),w)
   const axis=center*(1-w*.836)
   for(let k=0;k<rows;k++){
      const j=i+3*k,f=.5-.5*Math.cos(k*Math.PI*2/rows)
      buffer[j]=axis+(buffer[j]-center)*width
      for(let n=1;n<=2;n++){
         const oval=lerp(buffer[i+n],buffer[front+n],f)
         buffer[j+n]=lerp(buffer[j+n],oval,w*.987)
      }
   }
 }
}

// Work in the actual femoral frame, not in the rotating bisector.
// The patella rises in flexion but the anterior shaft must not follow
// the calf toward the crease. Join the cap to the measured upper thigh
// with one convex arc, then distribute its lift around the whole ring.
// No vertex on the posterior fold, shorts, strap or shin is displaced.
function supportThigh(points,angle,rows){
 const pose=ramp(.193,.728,angle)
 if(pose<=0)return
 const s=Math.sin(angle),c=Math.cos(angle),n=points.length/(rows*3)
 const stations=new Float64Array(n),profile=new Float64Array(n)
 let last=0
 for(let r=0;r<n;r++){
    const j=(r*rows+rows/2)*3
    const y=points[j+1],z=points[j+2]
    stations[r]=c*y-s*z
    profile[r]=s*y+c*z
    last=r
    if(stations[r]<-14)break
 }
 function sample(d){
    for(let i=1;i<=last;i++){
       if(stations[i]>d)continue
       const u=(d-stations[i])/(stations[i-1]-stations[i])
       return lerp(profile[i],profile[i-1],u)
    }
    return profile[last]
 }
 const top=294,cap=sample(0),thigh=sample(top)
 const bow=4.92+1.15*ramp(.663,1.126,angle)
 for(let r=0;r<=last;r++){
    const d=stations[r]
    if(d<=0||d>=top)continue
    const u=d/top
    const target=lerp(cap,thigh,u)+4*bow*u*(1-u)*(.51+.982*u)
    const diff=target-profile[r]
    if(diff<=0)continue
    const lift=pose*diff*ramp(0,9,d)*ramp(top,242,d)
    for(let i=0;i<rows;i++){
       const j=3*(r*rows+i),w=.5-.5*Math.cos(i*2*Math.PI/rows)
       const push=lift*w*w*w*Math.sqrt(w)
       points[j+1]+=s*push
       points[j+2]+=c*push
    }
 }
}

// Compare real transverse sections, not topological rows. Rows shear
// around the knee and are no longer perpendicular to the femur.
// Redistribute the displaced muscle along the shaft, anchoring its
// anterior surface and leaving both the lateral profile and calf intact.
function shareVolume(points,rest,angle,rows){
 if(angle<.33)return
 const s=Math.sin(angle),c=Math.cos(angle),stride=3*rows
 const low=125,step=10,count=20
 const change=new Float64Array(count),front=new Float64Array(count),copy=new Float64Array(count)
 function section(p,d,ca,si,i){
    let area=0,px=0,pz=0,ax=0,az=0
    for(let t=0;t<rows;t++){
       let j=t*3
       let y=ca*p[j+1]-si*p[j+2]
       while(j+stride<p.length){
          const k=j+stride,v=ca*p[k+1]-si*p[k+2]
          if(v>d){j=k;y=v;continue}
          const u=(d-y)/(v-y)
          const x=lerp(p[j],p[k],u)
          const z=si*lerp(p[j+1],p[k+1],u)+ca*lerp(p[j+2],p[k+2],u)
          if(t===rows/2&&p===points)front[i]=z
          if(!t){ax=x;az=z}
          else area+=px*z-pz*x
          px=x;pz=z;break
       }
    }
    return Math.abs(area+px*az-pz*ax)*.5
 }
 for(let i=0;i<count;i++){
    const d=low+step*i
    const base=section(rest,d,1,0,i),now=section(points,d,c,s,i)
    const excess=1-base/Math.max(1,now)
    change[i]=(Math.max(0,excess-.017)*1.08+Math.min(0,excess+.066)*.162)*ramp(310,231,d)
 }
 for(let k=0;k<6;k++){
    copy.set(change)
    for(let i=1;i<count-1;i++)change[i]=.25*(copy[i-1]+2*copy[i]+copy[i+1])
    change[0]=.87*change[0]+.13*copy[1]
 }
 for(let j=0;j<points.length;j+=3){
    if(rest[j+1]<=0)continue
    const d=c*points[j+1]-s*points[j+2],z=s*points[j+1]+c*points[j+2]
    if(d<=65||d>=315)continue
    const u=Math.max(0,(d-low)/step),i=Math.floor(u)
    const rear=.5+.5*Math.cos((j/3%rows)*2*Math.PI/rows)
    const retain=1-.464*ramp(.69,.994,rear)*ramp(209,119,d)
    const offset=lerp(change[i],change[i+1],u-i)*ramp(0,85,rest[j+1])*ramp(61,137,d)*retain
    const shift=offset*(lerp(front[i],front[i+1],u-i)-z)
    points[j+1]+=s*shift
    points[j+2]+=c*shift
 }
}

// Bake through the inverse of the actual skin blend. Only the existing
// eight angle targets change. Playback and the wardrobe keep the same rig.
export function kneeShapes(g,side,inverse){
 const {position:p,normal:n,skinIndex:j,skinWeight:w}=g.attributes
 const joint=side<0?9:17,bind=new Matrix3().setFromMatrix4(inverse).transpose()
 const rows=40,v=new Vector3(),shape=new Vector3(),local=new Float64Array(3*p.count)
 const posed=new BufferGeometry(),at=new BufferAttribute(new Float32Array(3*p.count),3)
 posed.setIndex(g.index);posed.setAttribute('position',at)
 let mid=0
 const level=.5989-.001*kneeLowering
 const upper=new Float64Array(p.count),lower=new Float64Array(p.count)
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(inverse).multiplyScalar(1000)
   v.toArray(local,i*3)
   paintHinge(j,w,i,joint,v.y)
   if(i%rows===0&&Math.abs(p.getY(i)-level)<Math.abs(p.getY(mid)-level))mid=i
   for(let k=0;k<4;k++){
     if(j.getComponent(i,k)===joint)upper[i]+=w.getComponent(i,k)
     if(j.getComponent(i,k)===joint+1)lower[i]+=w.getComponent(i,k)
   }
 }
 const behind=local[3*mid+2],tip=local[3*(mid+20)+2]
 const radius=(tip-behind)*.5,centre=(tip+behind)*.5
 const aa=new Float64Array(p.count),bb=new Float64Array(p.count)
 for(const [key,target] of g.morphAttributes.position.entries()){
   const angle=Number(target.name.slice(-3))*Math.PI/360
   const s=Math.sin(angle),c=Math.cos(angle),normal=g.morphAttributes.normal[key]
   for(let i=0;i<p.count;i++){
     const x=local[3*i],y=local[3*i+1],z=local[3*i+2]
     const a=aa[i]=1-(upper[i]+lower[i])*(1-c),b=bb[i]=s*(lower[i]-upper[i])
     if(Math.abs(y)>347){
        at.setXYZ(i,x,a*y-b*z,b*y+a*z);target.setXYZ(i,0,0,0);continue
     }
     const row=i-i%rows
     const axis=.5*(local[3*row]+local[3*(row+20)])
     const pivot=local[3*(mid+i%rows)+2]
     contour(shape,x,y,z,pivot,axis,angle)
     flexionPatch(shape,y,Math.max(-1,Math.min(1,(pivot-centre)/radius)),angle,radius,z)
     at.setXYZ(i,shape.x,shape.y,shape.z)
   }
   // Filter the posed surface, then invert. Filtering the bind pose here
   // would pull the two sides into one another on the following frame.
   const bfr=at.array,copy=new Float32Array(bfr.length)
   fitRings(bfr,local,angle,rows)
   const k=ramp(.06,.96,angle)
   for(let iter=0;iter<8;iter++){
     copy.set(bfr)
     for(let i=rows;i<p.count-rows;i++){
        const w=k*ramp(229,79,Math.abs(local[3*i+1]))
        if(w===0)continue
        const prev=(i%rows===0?i+rows-1:i-1)*3,next=(i%rows===rows-1?i-rows+1:i+1)*3
        for(let c=0;c<3;c++){
           const j=3*i+c
           bfr[j]+=w*(.187*(copy[j-3*rows]+copy[j+3*rows]-2*copy[j])+.079*(copy[prev+c]+copy[next+c]-2*copy[j]))
        }
     }
   }
   supportThigh(bfr,angle,rows)
   shareVolume(bfr,local,angle,rows)
   for(let i=0;i<p.count;i++){
     const x=local[3*i],y=local[3*i+1],z=local[3*i+2]
     if(Math.abs(y)>347)continue
     shape.fromBufferAttribute(at,i)
     const a=aa[i],b=bb[i],norm=a*a+b*b
     v.set(shape.x-x,(a*shape.y+b*shape.z)/norm-y,(a*shape.z-b*shape.y)/norm-z)
       .applyMatrix3(bind).multiplyScalar(.001)
     target.setXYZ(i,v.x,v.y,v.z)
   }
   posed.computeVertexNormals()
   for(let i=0;i<p.count;i++){
     if(Math.abs(local[3*i+1])>347){normal.setXYZ(i,0,0,0);continue}
     const a=aa[i],b=bb[i],norm=a*a+b*b
     v.fromBufferAttribute(posed.attributes.normal,i)
     v.set(v.x,(a*v.y+b*v.z)/norm,(a*v.z-b*v.y)/norm).normalize().applyMatrix3(bind)
     normal.setXYZ(i,v.x-n.getX(i),v.y-n.getY(i),v.z-n.getZ(i))
   }
 }
}
