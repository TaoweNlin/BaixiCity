import {box,rayBox,pointAt,penetration} from '@arcforge2/physics'
import {FLOOR,X0,Z0,point} from './plan.js'

// A section is only visited if the ArcForge broad phase actually reaches
// its envelope. A loose round near a barrel must not hit a square corner.
function drum(ref){
 const body={...box(ref),ref,kind:ref.kind},radius=.337
 return {
   disc(x,z,r){
     const dx=x-ref.x,dz=z-ref.z,d=Math.hypot(dx,dz)
     if(d>=r+radius)return null
     return {x:d?dx/d:1,z:d?dz/d:0,depth:r+radius-d}
   },
   trace(o,dir,max,pad=0){
     const dx=o.x-ref.x,dz=o.z-ref.z,R=radius+pad
     const a=dir.x*dir.x+dir.z*dir.z,c=dx*dx+dz*dz-R*R
     let lo=0,hi=max,cap=false
     if(a>1e-12){
        const b=dx*dir.x+dz*dir.z,v=b*b-a*c
        if(v<0)return null
        const r=Math.sqrt(v)
        lo=Math.max(0,(-b-r)/a);hi=Math.min(max,(-b+r)/a)
     }else if(c>0)return null
     if(Math.abs(dir.y)>1e-9){
        const t=(ref.y-pad-o.y)/dir.y,u=(ref.y+ref.h+pad-o.y)/dir.y
        if(Math.min(t,u)>lo){lo=Math.min(t,u);cap=true}
        hi=Math.min(hi,Math.max(t,u))
     }else if(o.y<ref.y-pad||o.y>ref.y+ref.h+pad)return null
     if(lo>hi)return null
     const p=pointAt(o,dir,lo),normal=cap?{x:0,y:-Math.sign(dir.y),z:0}:{x:(p.x-ref.x)/R,y:0,z:(p.z-ref.z)/R}
     return {t:lo,body,point:p,normal}
   }
 }
}

// Movement must remain blocked until clearance, but sight and projectile
// tests follow the steel shutter from the very first animation frame. An
// additional overhead proxy catches the camera while the leaf retracts.
// The blue container is a moving overhead hull. Traversability changes
// once per lift, while sight and rounds get the exact steel face every frame.
// No frame-by-frame invalidation of squad paths or of unrelated cover rails.
function trackCargo(solids,b){
 const body={...box(b),ref:b,kind:b.kind}
 const cargo={...body}
 function trace(o,dir,max,pad){
   cargo.y=FLOOR+(b.lift||0)
   return rayBox(o,dir,cargo,max,pad)
 }
 b.section={disc:(x,z,r,y)=>penetration(x,z,r,body,y),trace}
 solids.push({...point(b.s,b.r,0),id:b.id+'.overhead',w:b.w,d:b.d,y:FLOOR+1.926,h:b.h+1.54,
   kind:'wall',style:'lifted',active:true,cover:false,zone:b.zone,rayOnly:true,
   section:{disc:()=>null,trace}})
}
function track(solids,gate){
 const body={...box(gate),ref:gate,kind:'gate'}
 const narrow={...body}
 function trace(o,dir,max,pad=0){
   const lift=gate.lift||0
   narrow.y=FLOOR+lift
   narrow.h=5.213*(1-Math.max(0,lift/5.162-.29)*.907)
   return rayBox(o,dir,narrow,max,pad)
 }
 gate.section={disc:(x,z,r,y)=>penetration(x,z,r,body,y),trace}
 solids.push({
  ...point(gate.s,gate.r,0),id:gate.id+'.lift',w:gate.w,d:gate.d,y:FLOOR+1.926,h:5.205,
  kind:'wall',style:'fly',active:true,cover:false,zone:gate.zone,rayOnly:true,
  section:{disc:()=>null,trace:(...args)=>gate.active?null:trace(...args)}
 })
}

// Convert only substantial steelwork to oriented boxes. The source meshes
// carry the actual brace and roof angles, so the slots between them stay
// open to daylight and fire. No queries against a visual scene graph.
function piece(M){
 const x=M[12]+X0,y=M[13]+FLOOR,z=M[14]+Z0
 const axis=new Float32Array(12)
 for(let i=0;i<12;i+=4){
   const len=Math.hypot(M[i],M[i+1],M[i+2])
   if(!len)return null
   axis[i]=M[i]/len;axis[i+1]=M[i+1]/len;axis[i+2]=M[i+2]/len;axis[i+3]=len*.5
 }
 const ex=(Math.abs(M[0])+Math.abs(M[4])+Math.abs(M[8]))*.5
 const ey=(Math.abs(M[1])+Math.abs(M[5])+Math.abs(M[9]))*.5
 const ez=(Math.abs(M[2])+Math.abs(M[6])+Math.abs(M[10]))*.5
 const a=axis[3],b=axis[7],c=axis[11]
 if(Math.min(a,b,c)<.024||Math.max(a*b,a*c,b*c)<.11)return null
 if(x-X0<122.25&&y-ey<FLOOR+2.68&&Math.abs(z-Z0)<15.65)return null
 return {x,y,z,ex,ey,ez,axis}
}
function tree(parts){
 let xm=Infinity,ym=Infinity,zm=Infinity,xp=-Infinity,yp=-Infinity,zp=-Infinity
 for(const p of parts){
    xm=Math.min(xm,p.x-p.ex);ym=Math.min(ym,p.y-p.ey);zm=Math.min(zm,p.z-p.ez)
    xp=Math.max(xp,p.x+p.ex);yp=Math.max(yp,p.y+p.ey);zp=Math.max(zp,p.z+p.ez)
 }
 const x=(xm+xp)/2,y=(ym+yp)/2,z=(zm+zp)/2,ex=(xp-xm)/2,ey=(yp-ym)/2,ez=(zp-zm)/2
 if(parts.length<=6)return {x,y,z,ex,ey,ez,parts}
 const axis=ex>ey&&ex>ez?'x':ey>ez?'y':'z'
 const half=parts.length>>1
 parts.sort((a,b)=>a[axis]-b[axis])
 return {x,y,z,ex,ey,ez,left:tree(parts.slice(0,half)),right:tree(parts.slice(half))}
}
function structure(solids,parts,name,zone){
 if(!parts.length)return
 const node=tree(parts)
 const proxy={...point(node.x-X0,node.z-Z0,0),y:node.y-node.ey,
   id:'quay.shell.'+name,h:2*node.ey,w:2*node.ex,d:2*node.ez,
   active:true,kind:'wall',style:'steel',cover:false,rayOnly:true,zone}
 const body={...box(proxy),ref:proxy,kind:proxy.kind}
 function trace(o,dir,max,pad=0){
    let distance=max,hit=false,nx=0,ny=0,nz=0
    const rx=Math.abs(dir.x)>1e-10?1/dir.x:1e12
    const ry=Math.abs(dir.y)>1e-10?1/dir.y:1e12
    const rz=Math.abs(dir.z)>1e-10?1/dir.z:1e12
    function visit(n){
       const tx=(n.x-o.x)*rx,ty=(n.y-o.y)*ry,tz=(n.z-o.z)*rz
       const hx=(n.ex+pad)*Math.abs(rx),hy=(n.ey+pad)*Math.abs(ry),hz=(n.ez+pad)*Math.abs(rz)
       if(Math.max(0,tx-hx,ty-hy,tz-hz)>Math.min(distance,tx+hx,ty+hy,tz+hz))return
       if(!n.parts){visit(n.left);visit(n.right);return}
       next:for(const p of n.parts){
         const x=p.x-o.x,y=p.y-o.y,z=p.z-o.z,a=p.axis
         let lo=0,hi=distance,face=0,sign=0
         for(let k=0;k<12;k+=4){
           const u=x*a[k]+y*a[k+1]+z*a[k+2],r=a[k+3]+pad
           const v=dir.x*a[k]+dir.y*a[k+1]+dir.z*a[k+2]
           if(Math.abs(v)<1e-9){if(Math.abs(u)>r)continue next;continue}
           const t=u/v,d=r/Math.abs(v)
           if(t-d>lo){lo=t-d;face=k;sign=v<0?1:-1}
           hi=Math.min(hi,t+d)
           if(lo>hi)continue next
         }
         hit=true;distance=lo;nx=a[face]*sign;ny=a[face+1]*sign;nz=a[face+2]*sign
       }
    }
    visit(node)
    return hit?{body,t:distance,point:pointAt(o,dir,distance),normal:{x:nx,y:ny,z:nz}}:null
 }
 proxy.section={trace,disc:()=>null}
 solids.push(proxy)
}

export function sections(solids,staticGroup){
 for(const o of solids){
   if(o.kind==='gate')track(solids,o)
   if(o.hoist)trackCargo(solids,o)
   if(o.kind==='barrel')o.section=drum(o)
 }
 const shed=[],crane=[],ship=[],apron=[],offshore=[],traveller=[]
 for(const m of staticGroup.children){
    if(!m.isInstancedMesh||!['BoxGeometry','CylinderGeometry'].includes(m.geometry.type))continue
    const matrix=m.instanceMatrix.array
    for(let i=0;i<m.count;i++){
       const r=matrix[i*16+14],y=matrix[i*16+13]
       if(y<1.15||y<2.675&&matrix[i*16+12]<122.25&&Math.abs(r)<15.65)continue
       const p=piece(matrix.subarray(i*16,i*16+16))
       if(!p)continue
       const s=p.x-X0
       if(s>122.25)ship.push(p)
       else if(Math.abs(r)>15.65&&(s<37||s>81))(r<0?apron:offshore).push(p)
       else if(s>94)crane.push(p)
       else if(s>=37&&s<81)shed.push(p)
       else if(s>16&&s<20&&r>3&&r<12)traveller.push(p)
    }
 }
 // The custom swept hull and pilothouse use their own waterline profiles.
 for(const [s,y,r,w,h,d] of [[128.2,.22,-1.04,9.48,2.7,25.48],[128.2,.66,13.59,7.14,2.37,4.22],
      [128.2,1.14,16.76,4.13,1.564,2.31],[128.2,2.901,-7.661,7.342,2.719,9.652],
      [128.2,5.765,-6.781,6.349,3.016,8.175]]){
   ship.push(piece([w,0,0,0,0,h,0,0,0,0,d,0,s,y,r,1]))
 }
 structure(solids,traveller,'hoist',0)
 structure(solids,shed,'shed',1)
 structure(solids,crane,'crane',2)
 structure(solids,ship,'bridge',2)
 structure(solids,apron,'mast',0)
 structure(solids,offshore,'antenna',0)
}

