import * as T from 'three'
import {districtLight,evening} from '../pipeline/sky-state.js'
import {NativeSurface} from '../library/native-surface.js'

// Optical cores at the measured lamp positions. A shared centre makes the
// small fixtures depth tested even on kilometre-long views across the river.
const positions=[[-1,-1],[1,-1],[1,1],[-1,1]]
function lensGroup(points){
 const n=points.length
 if(!n)return
 const g=new T.BufferGeometry(),p=new Float32Array(12*n),c=new Float32Array(12*n),uv=new Float32Array(8*n)
 const indices=new (n>=16384?Uint32Array:Uint16Array)(6*n)
 const color=new T.Color()
 for(let i=0;i<n;i++){
    const [x,y,z,tint,power,beam]=points[i]
    color.setHex(tint)
    for(let j=0;j<4;j++){
       const v=4*i+j,u=v*3
       p[u]=x;p[u+1]=y;p[u+2]=z
       color.toArray(c,u)
       uv[2*v]=positions[j][0]*power;uv[2*v+1]=positions[j][1]*beam
    }
    const k=i*4;indices.set([k,k+1,k+2,k,k+2,k+3],i*6)
 }
 g.setIndex(new T.BufferAttribute(indices,1))
 g.setAttribute('position',new T.BufferAttribute(p,3))
 g.setAttribute('color',new T.BufferAttribute(c,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.computeBoundingSphere();g.boundingSphere.radius+=22
 return g
}
export function makeLuminaries(scene,road,shore,routes,roof,streets=[]){
 const groups=new Map()
 let total=0
 function add(x,y,z,hex,power=1,width=1){
    const key=Math.floor(x/1030)*16+Math.floor(z/1030)
    let a=groups.get(key)
    if(!a)groups.set(key,a=[])
    a.push([x,y,z,hex,power,width]);total++
 }
 for(const p of road){
   const avenue=p.wide,bridge=!!p.road.bridge
   const hex=bridge?0xfff6e1:avenue?0xffe5bc:0xd4e4ff
   add(p.x,p.y+.228,p.z,hex,bridge?1.631:avenue?1.169:.469,bridge?1.371:avenue?1.175:.782)
 }
 for(const p of shore){
    if(p.reach<12)continue
    add(p.x,p.y+.157,p.z,p.color===0x9be0ff?0xc7e1ff:0xffe0b8,.78,.919)
 }
 for(const route of routes){
    const step=route.length/route.intervals
    for(let j=4;j<route.intervals;j+=7)for(const side of [-1,1]){
       const p=route.sample(j*step,2.29*side,7.102)
       add(p.x,p.y,p.z,0xffe2af,1.261,1.003)
    }
 }
 for(const p of streets){
    if(p.name==='navLamp'){
       add(p.x,p.y,p.z,p.color,p.energy,p.scale)
       continue
    }
    if(p.name!=='light'||p.y<3.58||!p.power)continue
    const main=p.fixture==='arterial',publicWay=p.fixture==='street'
    if(main||publicWay)add(p.x,p.y+.142,p.z,p.color,main?1.212:.719,main?1.131:.896)
 }
 for(const p of roof)add(...p)
 const mat=new NativeSurface({
   name:'夜航 · 灯具镜片',vertexColors:true,transparent:true,blending:T.AdditiveBlending,
   depthTest:true,depthWrite:false,side:T.DoubleSide
 })
 mat.userData.citySignals=true
 const root=new T.Group()
 root.name='夜航 · 桥梁、道路和屋顶航空灯'
 for(const q of groups.values()){
    const mesh=new T.Mesh(lensGroup(q),mat)
    mesh.name=mat.name;mesh.userData.skipTide=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=8
    root.add(mesh)
 }
 scene.add(root)
 return {count:total,update(){root.visible=districtLight.night.value>0||evening.value>0}}
}
