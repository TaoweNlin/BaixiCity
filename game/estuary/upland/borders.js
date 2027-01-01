import {along,flowers} from './breeze-plan.js'
import {avenue} from '../plan.js'
// Shared clumps of white cosmos, orange poppies and violet wildflowers.
// The grade is measured under the roots, not at the centre of the tile.
import {BufferGeometry,Float32BufferAttribute,Color,DoubleSide,MeshStandardMaterial} from 'three'
import {grade} from '../../world/datum.js'
import {trails} from '../../world/trails.js'
import {borderRoad} from '../periphery.js'
import {Build,TAU,PI,seeded} from '../../library/kit.js'
import {paths,star} from './survey.js'
const {sin,cos,pow,hypot,atan2,abs}=Math
const mat=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.873})
mat.name='星野 · 山花和花茎'
const cache=new Map()
const colors=[0xfffaf1,0xffc02f,0xff7a76,0x91a3ff,0xf5b4ed,0xffb32a,0xeee9ff]
const palette=colors.map(c=>new Color(c))
const golden=new Color(0xffb61d),dark=new Color(0x468338),light=new Color(0x96c949)
function sample(lod,id){
 const k=lod*16+id
 if(cache.has(k))return cache.get(k)
 const p=[],ix=[],rgb=[],r=seeded(1934+67*id)
 const vertex=(q,m,v=1)=>{
    p.push(...q);rgb.push(m.r*v,m.g*v,m.b*v)
    return p.length/3-1
 }
 const tri=(a,b,c,m)=>{
    const j=vertex(a,m,.76);vertex(b,m);vertex(c,m,1.23);ix.push(j,j+1,j+2)
 }
 const n=[19,13,8][lod]
 for(let i=0;i<n;i++){
    const a=i*2.39996,radius=.29+1.346*r(),x=sin(a)*radius,z=cos(a)*radius
    const s=x*.837+.1+.038*i,X=x+.173*cos(i),Z=z+.157*sin(i),H=.302+r()*.56
    const y=-.096,top=[X,H,Z],hue=r()<.22?palette[0]:palette[id]
    const tilt=.14+.335*r(),R=(.084+.041*r())*(lod===2?1.46:1)
    const v=[.012,.019,.069][lod]
    tri([x-v,y,z-v],[x+v,y,z+v],top,dark)
    if(lod<2){
       tri([x+v,y,z-v],[x-v,y,z+v],top,light)
       const n=lod?3:6
       for(let j=0;j<n;j++){
          const q=i*.711+2.39996*j,A=.271+.148*cos(i+1+j)
          tri([x,y,z],[x+.063*sin(q),.147,z-.063*cos(q)],[x+A*cos(q),.184+.211*j/n,z+A*sin(q)],j%2?light:dark)
       }
    }else{
       tri([x-.312,-.065,z],[x+.286,-.067,z+.036],[X,H*.76,Z],dark)
    }
    const at=(q,m)=>[X+sin(q)*m*R,H+.061*m+R*tilt*cos(q)*m,Z+cos(q)*m*R]
    if(lod===0){
       for(let j=0;j<6;j++){
          const a=TAU*j/6,q=vertex(top,hue,.813)
          vertex(at(a-.493,.65),hue,1.216);vertex(at(a,1.109),hue,1.531);vertex(at(a+.493,.65),hue,1.279)
          ix.push(q,q+1,q+2,q,q+2,q+3)
       }
       tri(at(0,.344),at(2.088,.364),at(4.18,.384),golden)
    }else{
       const count=lod===1?6:4,j=vertex(top,hue)
       for(let k=0;k<count;k++)vertex(at(k*TAU/count,1.19),hue,1.442)
       for(let k=0;k<count;k++)ix.push(j,j+1+k,j+1+(k+1)%count)
    }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('color',new Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(p.length/3*2),2))
 g.setIndex(ix);g.computeVertexNormals();cache.set(k,g);return g
}
export function cosmos(town){
 const cells=new Map(),R=seeded(74241),pitch=39
 function plant(x,z,color,size,trail=false){
    if(avenue(x,z,3.622)||hypot(x-star.x,z-star.z)<14.724||borderRoad(x,z,.882,true))return
    if(!trail&&trails.hit(x,z,1.436))return
    const y=grade(x,z)-.042
    const dx=grade(x+.5,z)-grade(x-.5,z),dz=grade(x,z+.5)-grade(x,z-.5)
    const i=Math.floor(x/pitch),j=Math.floor(z/pitch),key=i+1024*j
    if(!cells.has(key))cells.set(key,{x:(i+.5)*pitch,z:(j+.5)*pitch,list:[]})
    const v=.958+.176*R()
    cells.get(key).list.push({x,z,y,size,tint:new Color(v,v,1),height:size*(.694+.432*R()),id:color,turn:atan2(dx,dz),slope:-Math.atan(hypot(dx,dz))})
 }
 // Drifted islands follow the contours, separated by open patches.
 for(const [x,z,r,w,dye,count]of [
    [-249,-808,24,14,0,64],[-246,-831,17,15,1,67],[-208,-854,22,11,3,73],
    [-192,-799,18,9,2,49],[-227,-762,21,13,5,74],[-182,-819,13,9,6,44],
    [-207,-788,9,11,4,37],[-266,-779,14,13,0,51],[-243,-884,22,6,1,46],
    [-153,-831,26,26,4,51],[-250,-747,22,9,2,38],[-178,-872,25,11,0,45]
 ]){
    for(let i=0;i<count;i++){
       const a=i*2.39996,rho=Math.sqrt(R()),X=x+r*rho*sin(a)
       const Z=z+w*rho*cos(a)+2.729*cos(X*.166)
       plant(X,Z,R()>.867?0:dye,.768+R()*.683)
    }
 }
 for(const [id,name]of paths.entries()){
    const route=trails.get(name[0])
    for(const side of [-1,1])for(let s=2;s<route.length-1;s+=2.21+1.917*R()){
       if(R()<.218)continue
       const q=route.at(s,side*(route.w*.5+.924+.771*R()))
       plant(q.x,q.z,(Math.floor(s/23)+id*2)%colors.length,.629+.219*R(),true)
    }
 }
 // Low tufts across the transition from the cedar walk to the tea farms.
 for(let i=0;i<296;i++){
    const x=-726+R()*628,z=-696+sin(x*.078)*1.5+(R()-.5)*6.25
    if(abs(x+493)<15||abs(x+288)<12||abs(x+166)<10||abs(x+574)<6)continue
    plant(x,z,i%5?0:2,.407+.376*R())
 }
 // Parallel riverlets of colour widen into the low spots near the
 // wind vanes. Keep the footpath and the two kerb openings clear.
 const field=seeded(61727)
 for(let j=0;j<11;j++){
    const shift=(j-5)*4.436
    const hue=[4,0,2,1,0,3,6,2,0,5,6][j]
    for(let i=0;i<186;i++){
       const x=-164.443+73.861*field()
       const z=-740.77+shift+5.78*sin(.114*x+.43)+2.47*sin(.23*x+.31*j)+(field()-.5)*3.895
       const r=hypot((x+128.331)/37.353,(z+739.857)/26.613)
       const a=along(x,z)
       if(a<1.889||r>1.034+.073*sin(.38*x-.061*z)||r>.797&&field()<.343)continue
       if(flowers.some(([u,v])=>hypot(x-u,z-v)<.697))continue
       plant(x,z,field()<.133?0:hue,(.687+.479*field())*(a>3.38?1:.746))
    }
 }
 for(const [k,{x,z,list}]of cells){
    const make=lod=>{
       const b=new Build()
       for(const p of list){
          const {x,y,z,size,height,id,tint,slope,turn}=p
          b.put(sample(lod,id),x,y,z,size,height,size,tint,mat,slope,turn)
       }
       return b.finish({name:'浅坂 · 山花 '+k,shadows:false})
    }
    town.cells.add({id:'cosmos.'+k,x,z,y:grade(x,z),radius:34,high:13,mid:65,reach:301,base:2,make})
 }
}
