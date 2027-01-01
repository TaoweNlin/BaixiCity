import * as T from 'three'
import {broadcloth,fabrics} from './puffin-print.js'
const {PI,sin,cos,sqrt,abs,max,min}=Math
const TAU=PI*2
const skin=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.636})
skin.name='鲸翼 / 软鳍'
const lineMat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.734})
lineMat.name='鲸翼 / 牵引与飘带'
function sheet(){
 const pos=[],uv=[],col=[],indices=[],rgb=new T.Color()
 function grid(n,m,point,reverse=false){
    const start=pos.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
       const [x,y,z,color,u,v]=point(i/n,j/m)
       pos.push(x,y,z)
       if(u!=null)uv.push(u,v)
       if(color!=null)col.push(...rgb.set(color).toArray())
       if(i<n&&j<m){
          const k=start+(m+1)*i+j,l=k+m+1
          if(reverse)indices.push(k,l+1,l,k,k+1,l+1)
          else indices.push(k,l,l+1,k,l+1,k+1)
       }
    }
 }
 function mesh(mat,who){
   const g=new T.BufferGeometry()
   g.name='海棠湾 / '+who
   g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   if(col.length)g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.computeVertexNormals();g.computeBoundingSphere()
   const o=new T.Mesh(g,mat)
   o.name=g.name;o.castShadow=o.receiveShadow=true
   return o
 }
 return {pos,grid,mesh}
}
// Longitudinal stations. The rounded muzzle has more volume than the
// peduncle. Interpolating sections avoids hard creases at the lobes.
const hull=[
 [-5.25,-.025,.004,.005],[-5.204,.008,.36,.419],[-5.012,.055,.78,.845],
 [-4.578,.127,1.258,1.318],[-3.849,.163,1.658,1.748],[-2.712,.176,1.918,1.937],
 [-1.549,.179,1.924,1.922],[-.557,.138,1.795,1.781],[.663,.023,1.507,1.533],
 [1.84,-.089,1.117,1.092],[2.917,-.219,.776,.672],[3.858,-.309,.511,.387],
 [4.613,-.324,.347,.282],[4.975,-.331,.194,.209],[5.164,-.338,.004,.005]
]
function shape(t){
 const f=t*(hull.length-1),i=min(hull.length-2,Math.floor(f)),k=f-i
 const a=hull[max(0,i-1)],b=hull[i],c=hull[i+1],d=hull[min(hull.length-1,i+2)]
 return b.map((v,j)=>v+.5*k*(c[j]-a[j]+k*(2*a[j]-5*v+4*c[j]-d[j]+k*(3*(v-c[j])+d[j]-a[j]))))
}
function aerostat(index,lod){
 const [air,sea,deep,cyan,sun]=fabrics[index]
 const body=sheet(),fins=sheet()
 const n=[56,28,14][lod],m=[32,18,10][lod],p=[26,14,10][lod],q=[16,10,8][lod]
 const rows=Array.from({length:n+1},(_,i)=>shape(i/n))
 for(const s of [-1,1]){
    body.grid(n,m,(u,v)=>{
       const [x,y,a,b]=rows[Math.round(u*n)],t=(v-.5)*PI
       // Woven inflatable panels catch the light just off each weld.
       const l=1-.0094*cos(t*16)*sin(PI*u)
       return [x,y+a*sin(t)*l,s*b*cos(t)*l,null,(x+5.25)/10.414,v]
    },s<0)
    // Swept pectoral flippers. Upper and lower surfaces join at the rim.
    fins.grid(p,q,(u,v)=>{
       const a=v*TAU,l=sqrt(max(.00008,1-u**2.29))*(.881+.329*sin(u*PI))
       const edge=cos(a)*l
       return [-1.648+1.848*u-.177*sin(PI*u)+.758*edge,
          -.386-1.657*u-.336*sin(PI*u)+sin(a)*.291*l-.094*edge,
          s*(1.193+1.951*u+sin(a)*.23*l),
          u>.861?cyan:u>.791?'#fafffa':sin(a)<-.731?air:sea]
    },s<0)
    // The split flukes form a shallow crescent with a notch at the centre.
    fins.grid(p,q,(u,v)=>{
       const a=TAU*v,l=max(.006,(1-u**1.43)**.774)*(.58+.696*sin(PI*u))
       return [4.812+1.423*u+.882*cos(a)*l-.48*sin(PI*u),
          -.331+.404*u-.244*sin(u*PI)+.304*sin(a)*l,s*2.143*u,
          u>.824?cyan:u>.72?'#fef8e8':cos(a)<-.75?air:deep]
    },s<0)
 }
 // Curved dorsal fin, relatively tall and strongly tapered aft.
 fins.grid(p,q,(u,v)=>{
    const a=TAU*v,l=(1.009-u)**1.038
    return [.24+1.51*u*u+.914*l*cos(a)-.142*sin(u*PI),
       1.32+2.153*u,.271*l*sin(a),u>.914?sun:u>.839?'#fffdeb':cos(a)<-.849?air:sea]
 },true)
 const shell=body.mesh(broadcloth(index),'气囊'),flukes=fins.mesh(skin,'尾翼')
 const group=new T.Group()
 group.add(shell,flukes)
 return {group,shell,flukes}
}
// The leading edge is tied to the bridle. A small phase delay propagates
// into the flukes. The flutter amplitude tends to zero at the belly.
function pliant(m){
 const {geometry:g}=m,attr=g.attributes.position,ref=attr.array.slice(),xyz=attr.array
 g.boundingSphere.radius+=1.2
 attr.setUsage(T.DynamicDrawUsage)
 return t=>{
    const rise=.419*sin(t*1.729)+.129*cos(t*2.717)
    const sway=.352*sin(t*1.414+.237)
    const flipper=.097*sin(t*2.331)+.036*sin(t*4.798)
    for(let i=0;i<xyz.length;i+=3){
       const x=ref[i],a=max(0,(x-.413)*.181),b=x<1.4?max(0,abs(ref[i+2])-1.834):0
       xyz[i]=x-.063*a*a
       xyz[i+1]=ref[i+1]+a*a*rise+b*flipper
       xyz[i+2]=ref[i+2]+a*a*sway
    }
    attr.needsUpdate=true
 }
}
function cords(obj,model,lod){
 const {index}=model
 const cloth=sheet(),edits=[]
 const [,sea,,cyan,sun]=fabrics[index]
 const v=new T.Vector3()
 function length(anchor,end,n,w,tone){
    const base=cloth.pos.length
    cloth.grid(n,4,(u,m)=>[0,0,0,tone])
    const edge=anchor===null
    const remap=a=>v.set(...a).applyMatrix4(obj.matrix).toArray()
    edits.push((array,t)=>{
      const a=edge?[0,1.743,0]:remap(anchor),b=remap(end)
      for(let i=0;i<=n;i++){
         const u=i/n,k=4*u*(1-u)*(edge?1:.037)
         const x=a[0]+(b[0]-a[0])*u+.389*k,z=a[2]+(b[2]-a[2])*u+.386*k
         const y=a[1]+(b[1]-a[1])*u-k*(.483+.137*sin(t*.953))
         for(let j=0;j<=4;j++){
             const h=base+(i*5+j)*3
             array[h]=x+w*cos(j*PI/2);array[h+1]=y;array[h+2]=z+w*sin(j*PI/2)
         }
      }
    })
 }
 const knot=[-1.97,-3.934,0]
 length(null,knot,lod===2?8:24,.029,0x57607a)
 if(lod<2){
    for(const s of [-1,1]){
       length(knot,[-3.411,-1.113,.851*s],4,.014,0xdacebb)
       length(knot,[-.144,-1.016,1.041*s],4,.014,0xdacebb)
    }
 }
 for(const s of [-1,1]){
    const base=cloth.pos.length,n=[48,34,18][lod]
    cloth.grid(n,2,(u,m)=>[0,0,0,u>.923?'#fffcdf':m===.5?(s===1?sun:cyan):s===1?'#fd6d25':sea])
    edits.push((array,t)=>{
       for(let i=0;i<=n;i++){
          const u=i/n,a=4.467*t-16.468*u+.463*s,b=1.749*t-5.763*u+s*.637
          const x=4.774+u*(s===1?7.79:6.812)
          const z=s*(.454+.759*u)+(.352*sin(t*1.414+.237))*.62+.593*u*sin(b)
          const y=-.297-2.337*u+.832*u*sin(a*.92)+.372*u*cos(b)+.61*(.419*sin(t*1.729)+.129*cos(t*2.717))
          for(let j=0;j<=2;j++){
             const h=base+(i*3+j)*3
             const l=(j-1)*(.152-.069*u)
             v.set(x,y+l*cos(b*.717),z+l*sin(b*.717)).applyMatrix4(obj.matrix)
             array[h]=v.x;array[h+1]=v.y;array[h+2]=v.z
          }
       }
    })
 }
 const mesh=cloth.mesh(lineMat,'绳索与飘带'),g=mesh.geometry,p=g.attributes.position
 p.setUsage(T.DynamicDrawUsage)
 mesh.castShadow=false;mesh.frustumCulled=false
 g.boundingSphere.set(new T.Vector3(13,13,12),43)
 return {mesh,update(t){
    for(const k of edits)k(p.array,t)
    p.needsUpdate=true;g.computeVertexNormals()
 }}
}
export function harrier(spec,lod){
 const {index,x,z,size,h,dx,dz,phase}=spec
 const root=new T.Group()
 root.name='白帆 · 风筝 '+index;root.position.set(x,0,z)
 const {group,shell,flukes}=aerostat(index,lod)
 group.scale.setScalar(size)
 const veil=pliant(shell),tip=pliant(flukes),lines=cords(group,spec,lod)
 root.add(group,lines.mesh)
 let prev=-999
 function fly(clock,distance=0){
    if(distance>720||distance>158&&abs(clock-prev)<1/24)return
    prev=clock
    const t=clock+phase,drift=.119*sin(.596*clock)+.082*cos(t*.966)
    const sway=sin(t*.517)+.409*sin(t*1.281+.142)
    const bob=.737*sway+.337*cos(t*.839)
    group.position.set(dx+1.82*drift-.243*bob,h+bob,dz-2.93*drift-.316*bob)
    group.rotation.set(.127*sin(t*1.343),-.609+drift,-.182-.086*sin(t*1.229),'YXZ')
    group.updateMatrix()
    veil(t);tip(t);lines.update(t)
 }
 fly(0)
 return {root,fly}
}
