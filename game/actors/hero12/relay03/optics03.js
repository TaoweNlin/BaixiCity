import {Vector3} from 'three'
import {curves} from '@arcforge2/animation'
import {lerp,smoothstep as ramp} from '@arcforge2/core'

const V=(...a)=>new Vector3(...a)
const from=(attr,i)=>V().fromBufferAttribute(attr,i).multiplyScalar(1000)
const v3=(a,i,v)=>a.setXYZ(i,v.x*.001,v.y*.001,v.z*.001)
const bell=x=>Math.exp(-x*x)

// The eye axis sits 129 pixels behind the tip in drawing 07. Fit
// the missing depth in the profile key, carrying liner, cornea and
// socket with the same head-local falloff. Never shift the open front.
export function orbitDepth(face,ink){
 for(const g of [face,ink]){
   const p=g.attributes.position,key=g.morphAttributes.position[5]
   for(let i=g===ink?128:0;i<p.count;i++){
     const {x,y,z}=from(p,i),u=Math.abs(x)
     const fall=ramp(6,25,u)*ramp(108,77,u)*ramp(1589,1621,y)*ramp(1700,1662,y)*ramp(64,97,z)
     key.setZ(i,key.getZ(i)-.00645*fall)
     if(g!==ink||i>=18826)continue
     const id=i>=9477?i-9349:i
     if(id>=7299&&id<8900){
       const c=g.attributes.color
       const a=ramp(1644,1626,y)
       c.setXYZ(i,c.getX(i)*(1-.164*a),c.getY(i)*(1-.287*a),c.getZ(i)*(1-.355*a))
     }
   }
 }
}
// Front drawing 05 and the earlier 00 share the same lower cheek
// contour. Heights below are on the 1024 px sheet, not UV positions.
const jawWidth=curves([[138,1],[145,.996],[148,1.012],[150,1.032],
 [152,1.059],[154,1.087],[156,1.107],[158,1.119],[160,1.129],
 [162,1.132],[164,1.11],[166,1.076],[168,1.026],[170,.944],
 [172,.827],[174.4,.682],[175,.658]])
function frontal(x,y,z,id,turn){
 const u=Math.abs(x),s=Math.sign(x)
 let a=x,b=y,c=z
 if(z>30&&y<1618){
   const sy=(1888.5-y)/1.975
   const t=ramp(30,79,z)*ramp(1618,1599,y)
   const scale=(jawWidth(sy)[0]-1)*t
   a*=1+scale*Math.max(ramp(165,170,sy),ramp(11,43,u))*(1-.21*turn)
   if(id===-1&&z>91){
     const d=Math.abs(a)-10.48
     a+=s*.238*Math.tanh(d/.762)*bell(d/3.9)*bell((y-1552.78)/1.57)*ramp(120,125,z)
   }
   if(id>=18826||id===-1&&z>104){
      const zone=ramp(29,20,u)*ramp(1561,1574,y)*ramp(1596,1586,y)
      b+=(1.84+1.47*ramp(3,18,u))*zone*(1-.92*turn)
      a*=1+.038*(1-turn)*zone
   }
 }
 if(y>1596&&y<1693&&z>63){
   const t=ramp(63,99,z)*ramp(1596,1620,y)*ramp(1693,1677,y)
   const outer=ramp(42,69,u)
   const upper=ramp(1630,1650,y)
   const eyes=ramp(7,23,u)*ramp(104,79,u)
   const soft=1-.67*turn
   const lidWeight=eyes*t*soft
   a-=s*(.8+.07*(u-43)-.23*outer)*lidWeight
   b-=lidWeight*(upper*(-.20+1.96*outer)*ramp(1681,1663,y)
        +1.58*bell((u-44)/8)*bell((y-1624)/10))
   if(id>=880&&id<1466){
     const tip=ramp(68,82,u)
     a-=s*3.72*tip*soft
     b+=(8.22*tip-.382*(y-1652.62))*soft
   }
   if(id>=6146&&id<9477){
      // Round the lower limbus on the sclera during a front view.
      const rise=ramp(1638,1621,y)*soft
      b+=1.43*rise
      c+=.4*rise
   }
   if(id>=8900&&id<9195){
      a-=s*(u-44.08)*.041*soft
      b+=(.58-.205*(y-1641.15))*soft
      c+=.24*soft
   }
   if(id>=1168&&id<1312)b-=1.23*soft
   if(id>=1756&&id<2012){
     b+=soft*(-.15+.012*(u-43))
   }
 }
 if(id===-1&&y>1543&&y<1660){
    // Rear mandibular arch, transition to the temple and the cheek pad.
    // Close the narrowing below the ears without displacing the lips.
    const h=(1888.5-y)/1.975
    const pad=bell((h-148.4)/10.18)
    const temporal=bell((h-141.7)/6.21)
    const root=ramp(-28,23,z)*ramp(93,50,z)*ramp(34,57,u)
    a+=s*root*(4.23*pad-1.86*temporal)
    const low=ramp(14,34,u)*ramp(149,157,h)*ramp(173,160,h)
    a+=s*(2.63*bell((h-152.3)/7.52)*ramp(42,61,u)+2.17*low)*ramp(48,87,z)
    a+=s*(1.92*bell((h-169.9)/4.4)*ramp(0,11,u))*ramp(85,98,z)
 }
 return V(a,b,c)
}
function colourEyes(c,i,id,x,y){
 const u=Math.abs(x)
 if(id>=9336&&id<9477){c.setXYZ(i,.292,.09,.015)}
 else if(id>=128&&id<656||id>=880&&id<1466){
   const w=bell((y-1660)/6)
   c.setXYZ(i,.016+.004*w,.004+.001*w,.003+.001*w)
 }else if(id>=656&&id<880||id>=1466&&id<1574){
   c.setXYZ(i,.897,.618,.545)
 }else if(id>=1756&&id<2012){
   c.setXYZ(i,.053,.019,.023)
 }else if(id>=2012&&id<6146){
   const light=.52*bell((y-1645)/7.5)
   c.setXYZ(i,lerp(c.getX(i),1.03,light),lerp(c.getY(i),.971,light),lerp(c.getZ(i),.976,light))
 }else if(id>=6146&&id<7299){
   const k=ramp(1637,1625,y)
   c.setXYZ(i,.048+.314*k,.013+.067*k,.006+.024*k)
 }else if(id>=7299&&id<8900){
   const dx=(u-44.18)/13.76,dy=(y-1640.67)/18.1,r=Math.hypot(dx,dy)
   const top=ramp(1,.01,dy),wave=ramp(.33,-.45,dy),bottom=ramp(.11,-.67,dy)
   const spark=bell((r-.704)/.067)*bell((dy+.4)/.43)
   const ray=.057*Math.cos(Math.atan2(dy,dx)*18.)*ramp(.45,.94,r)*bottom
   const dark=.393*ramp(.81,1.04,r)
   const hilite=.087*bell((r-.574)/.13)*bell((dy+.48)/.243)+.041*bell((r-.63)/.078)
   const tone=1-dark+ray
   c.setXYZ(i,tone*(.057+.168*top+.269*wave+.673*bottom+.208*spark+hilite),
     tone*(.012+.031*top+.082*wave+.545*bottom+.126*spark+hilite),
     tone*(.005+.003*top+.001*wave+.125*bottom+.028*spark+hilite*.65))
 }else if(id>=8900&&id<9195){
   const edge=ramp(1648,1634,y)
   c.setXYZ(i,.019+.062*edge,.004+.009*edge,.002+.003*edge)
 }else if(id>=18826&&id<19354){
   const soft=ramp(17,1,u)
   c.setXYZ(i,.55+.42*soft,.127+.462*soft,.082+.418*soft)
 }
}

// The two orbit margins have 84 corners each. The lash tubes sample
// those exact vertex positions in every shape, including blinks and
// asymmetric quarter turns. All lengths are in the head's rest frame.
export function rimLashes(face,ink){
 const p=ink.attributes.position,colour=ink.attributes.color
 for(const side of [-1,1]){
   const root=side<0?6368:7292,delta=side<0?0:9349
   for(let m=-1;m<6;m++){
     const blink=m<0||m>2?0:(m+1)/3
     const points=Array.from({length:84},(_,j)=>{
       const v=from(face.attributes.position,root+j)
       if(m>=0)v.add(from(face.morphAttributes.position[m],root+j))
       return v
     })
     const rim=q=>{
        const i=Math.floor(q)
        return points[i].clone().lerp(points[i+1],q-i)
     }
     function stamp(k,t,h,r,d,slope=0){
        const angle=t*2*Math.PI
        const a=Math.cos(angle),b=Math.sin(angle),v=h.clone()
        v.y-=a*r;v.z+=b*d;v.x+=a*slope*side
        const i=k+delta
        if(m<0)v3(p,i,v)
        else v3(ink.morphAttributes.position[m],i,v.sub(from(p,i)))
     }
     const height=q=>(.09+ramp(.1,11,q)*(5.47+1.14*bell((q-26)/10)-2.31*ramp(34,43,q)))*(1-.4*blink)
     // Upper line, from tear duct to outer corner.
     for(let j=0;j<=42;j++){
        const h=rim(j),w=height(j)
        h.z+=1.38;h.y+=.424*w
        for(let k=0;k<10;k++)stamp(128+10*j+k,k/10,h,w*.5,.94+.72*ramp(0,9,j))
     }
     // Tapered outer wing, with the root resting on the upper line.
     const wing=curves([[0,0,3.81,.11],[.19,.2,4.14,1.83],[.39,.63,4.35,2.97],
             [.52,1.49,3.87,3.96],[.62,2.66,4.09,3.26],[.78,5.09,5.21,1.98],
             [.91,7.17,6.31,.84],[1,9.31,7.14,.086]])
     for(let j=0;j<32;j++){
        const t=j/31,u=ramp(.46,1,t)
        const q=31+11*Math.min(1,t/.54)
        const h=rim(q),w=height(q)
        const [x,y,width]=wing(t)
        h.x+=side*x
        h.z+=2.46-.74*x
        h.y+=lerp(y,w*.52+3.06*u,blink)
        const r=width*(1-.736*blink)
        for(let k=0;k<9;k++)stamp(880+9*j+k,k/9,h,r,.72+.54*ramp(0,.34,t))
     }
     for(let j=0;j<18;j++){
        const t=j/17,h=rim(50.2-8.2*t)
        const radius=.054+(1.68-1.44*blink)*t**1.67
        h.x+=side*radius*.64;h.z+=1.62
        h.y+=radius*1.32
        for(let k=0;k<8;k++){
           const a=k*Math.PI/4,i=1168+8*j+k,v=h.clone()
           v.x+=side*radius*Math.cos(a)
           v.y-=radius*.68*Math.cos(a)
           v.z+=.887*Math.sin(a)
           if(m<0){
             v3(p,i+delta,v)
             colour.setXYZ(i+delta,.057+.53*(1-t)**3,.013+.18*(1-t)**3,.008+.127*(1-t)**3)
           }else v3(ink.morphAttributes.position[m],i+delta,v.sub(from(p,i+delta)))
        }
     }
     // The two short flicks are rooted in the same upper ring.
     for(let j=0;j<2;j++)for(let n=0;n<11;n++){
        const t=n/10,q=(j?34.3:28.2)+t*4.3,h=rim(q)
        h.y+=height(q)*(.55+.36*t)+(2.4-2.23*blink)*t*t
        h.x+=side*t*t*1.18
        h.z+=1.88
        for(let k=0;k<7;k++)stamp(1312+77*j+7*n+k,k/7,h,.041+1.19*(1-t),.64-.49*t)
     }
   }
 }
}

// Reuse the original vertex slots so the facial shape keys and the
// replaceable jacket trim keep their addresses. All four patches have
// (w-1)(h-1) = exactly the number of points on their old polar rings.
export function opticalCells(ink){
 const p=ink.attributes.position,c=ink.attributes.color,keys=ink.morphAttributes.position
 const maps=new Map(),drop=new Set(),patches=[]
 function domain(w,h){
   if(maps.has(w))return maps.get(w)
   const id=(i,j)=>j*(w+1)+i
   const ring=[],rows=[],grid=[]
   for(let i=0;i<w;i++)ring.push(id(i,0))
   for(let i=0;i<h;i++)ring.push(id(w,i))
   for(let i=w;i>0;i--)ring.push(id(i,h))
   for(let i=h;i>0;i--)ring.push(id(0,i))
   const m=(w+1)*(h+1),x=new Float64Array(m),z=new Float64Array(m)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      grid.push([id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1)])
      if(j&&i)rows.push(id(i,j))
   }
   const N=ring.length
   ring.unshift(...ring.splice(N-Math.round(h*.5)))
   ring.forEach((k,i)=>{
      x[k]=Math.cos(Math.PI*2*i/N)
      z[k]=Math.sin(Math.PI*2*i/N)
   })
   for(let iter=0;iter<81;iter++)for(const j of rows)for(const f of [x,z]){
      f[j]+=1.67*((f[j-1]+f[j+1]+f[j-w-1]+f[j+w+1])*.25-f[j])
   }
   const obj={ring,rows,grid,x,z}
   maps.set(w,obj)
   return obj
 }
 function seal(start,w,h,up){
   const {ring,rows,grid,x,z}=domain(w,h),N=ring.length
   const indices=[]
   ring.forEach((i,k)=>{indices[i]=start+k})
   const begin=start+(up?N:-rows.length)
   rows.forEach((i,k)=>{indices[i]=begin+k;drop.add(begin+k)})
   const end=start+(up?rows.length:-rows.length)
   for(const f of [p,c,...keys]){
     const rim=Array.from({length:N},(_,k)=>V().fromBufferAttribute(f,start+k))
     const A=V(),B=V(),C=V(),U=V(),W=V(),pole=V()
     for(let j=0;j<N;j++){
       const co=x[ring[j]],si=z[ring[j]]
       A.addScaledVector(rim[j],2*co/N)
       B.addScaledVector(rim[j],2*si/N)
       U.addScaledVector(rim[j],2*(co*co-si*si)/N)
       W.addScaledVector(rim[j],4*co*si/N)
       C.addScaledVector(rim[j],1/N)
       pole.addScaledVector(V().fromBufferAttribute(f,end+j),1/N)
     }
     const evaluate=(a,b)=>C.clone().addScaledVector(A,a).addScaledVector(B,b)
        .addScaledVector(U,a*a-b*b).addScaledVector(W,2*a*b).addScaledVector(pole.clone().sub(C),1-a*a-b*b)
     for(const k of [...ring,...rows]){
        const v=evaluate(x[k],z[k])
        f.setXYZ(indices[k],v.x,v.y,v.z)
     }
   }
   patches.push({start,faces:grid.map(F=>F.map(k=>indices[k]))})
 }
 for(const off of [0,9349]){
   seal(off+2012+4*78,14,25,false)
   seal(off+2012+48*78,14,25,true)
   seal(off+6146+11*72,17,19,true)
   seal(off+7299+16*80,9,31,true)
   seal(off+8900+4*42,8,13,true)
 }
 // Reconstruct the fine lash, lower lid and brow sections lost to
 // rounding in the original stream. Fit each cross-section in its
 // own plane and preserve its centre and the rig's deformation space.
 const tubes=[[558,7,14],[656,8,28],[1466,6,6],[1502,6,6],[1538,6,6],[1574,7,26],[1756,8,32],[9307,28,1],[9448,28,1]]
 for(const off of [0,9349])for(const [start,n,rows] of tubes){
   for(let j=0;j<rows;j++){
      const k=start+off+j*n,A=V(),B=V(),C=V()
      for(let i=0;i<n;i++){
         const a=i*Math.PI*2/n,u=from(p,k+i)
         A.addScaledVector(u,2*Math.cos(a)/n)
         B.addScaledVector(u,2*Math.sin(a)/n)
         C.addScaledVector(u,1/n)
      }
      if(A.lengthSq()<.0025)A.set(0,-.051,0)
      if(B.lengthSq()<.0025)B.set(0,0,.062)
      if(A.clone().cross(B).length()<.001)A.set(.013,-.066,0)
      for(let i=0;i<n;i++){
         const a=i*Math.PI*2/n
         v3(p,k+i,C.clone().addScaledVector(A,Math.cos(a)).addScaledVector(B,Math.sin(a)))
      }
   }
 }
 const old=ink.index.array,faces=[],order=new Set()
 const stride=p.count
 for(let i=0;i<old.length;i+=3){
   const a=old[i],b=old[i+1],v=old[i+2]
   if(drop.has(a)||drop.has(b)||drop.has(v))continue
   faces.push(a,b,v)
   order.add(a*stride+b);order.add(b*stride+v);order.add(v*stride+a)
 }
 for(const patch of patches){
   const {start,faces:cells}=patch
   if(!order.has(start*stride+start+1)&&!order.has((start+1)*stride+start))throw Error('Missing eye rim')
   const flip=order.has(start*stride+start+1)
   for(const [a,b,c,d] of cells){
     if(flip)faces.push(a,d,c,a,c,b)
     else faces.push(a,b,c,a,c,d)
   }
 }
 ink.setIndex(faces)
}

export function frontalFit(face,ink){
 for(const g of [face,ink]){
   const p=g.attributes.position,c=g.attributes.color,shapes=g.morphAttributes.position
   for(let i=g===ink?128:0;i<p.count;i++){
     const orig=from(p,i)
     const id=g===face?-1:i>=9477&&i<18826?i-9349:i
     const rest=frontal(orig.x,orig.y,orig.z,id,0)
     for(let m=0;m<6;m++){
       const a=shapes[m],v=from(a,i).add(orig)
       const t=m<3?0:m===5?1:.58
       v3(a,i,frontal(v.x,v.y,v.z,id,t).sub(rest))
     }
     v3(p,i,rest)
     if(g===ink)colourEyes(c,i,id,orig.x,orig.y)
   }
 }
 face.computeVertexNormals()
 face.computeBoundingSphere()
}
