import {packedPacket} from '../actors/research/ecology/packed.js'
import {bladeSurface} from '../actors/research/ecology/materials.js'
import {trailside,schist,rockGarden} from './upland-soil.js'
import {scatter} from '../actors/research/ecology/scatter.js'
import {makeSite,noise} from '../actors/research/ecology/site.js'
import * as T from 'three'
import {plantBed} from '../pipeline/understory.js'
import {drawCrown} from '../actors/research/canopy/index.js'
import {seed,PI,sin,cos,step} from './region.js'
// The western stop is a weathered basalt shelf. Its level top shares the
// collision datum of a survey point, with the irregular talus outside it.
export function outcrop(t,q){
 const r=seed(214544),R=q.r,N=236
 const positions=[],indices=[],tones=[],uv=[]
 const slate=new T.Color(0x807778),moss=new T.Color(0x738743),clay=new T.Color(0xcaa779),straw=new T.Color(0xb5b563),shade=new T.Color(0x485d33)
 const tau=2*PI,dist=a=>R+1.061+.302*sin(7*a+.155)+.353*cos(13*a-1.42)+.364*sin(6*a)
 function path(x,z){
    const v=x+sin(.396*z)*.492+.371*sin(z*.825)-.366
    const tread=.69+.124*sin(z*1.342)+.106*cos(z*.358)
    const broken=noise(x*2.69,z*2.69,356)-.5
    return step(tread-.247,tread+.718,Math.abs(v)+.097*sin(z*2.43-x*3.16)+.134*cos(z*3.31+x)+.398*broken)
 }
 const height=(x,z)=>{
   const verge=path(x,z)
   return -.007+(noise(x*1.43,z*1.43,997)-.5)*.012+.003*sin(1.97*x+z)+(.006+.048*noise(x*.752,z*.752,531))*verge
 }
 const vert=(x,y,z,col,f)=>{
    const n=positions.length/3
    positions.push(x,y,z);tones.push(col.r*f,col.g*f,col.b*f)
    uv.push((x+.36*y)/4.41,(z+.6*y)/4.41)
    return n
 }
 const col=new T.Color()
 const J=94
 vert(0,height(0,0),0,clay,1)
 function ring(id,k){
    const next=k===N-1?id-N+1:id+1
    if(id<=N)indices.push(0,id,next)
    else indices.push(id-N,id,next,next,next-N,id-N)
 }
 for(let j=1;j<=J;j++)for(let i=0;i<N;i++){
    const a=i*tau/N,v=j/J,l=dist(a)*v
    const x=sin(a)*l,z=cos(a)*l
    const forest=path(x,z),worn=noise(x*.631,z*.751,351)
    const grit=noise(x*3.121,z*3.121,846)
    const shadeAmt=step(.363,.89,noise(x*.527,z*.463,16))
    const over=step(.0,1,forest+.657*(grit-.5)+.452*(worn-.5))
    col.copy(clay).lerp(slate,.367*step(.24,.74,worn)+.436*step(.898,.994,v))
       .lerp(moss,over).lerp(shade,shadeAmt*over).lerp(straw,step(.521,.778,worn)*over*.626)
       .lerp(slate,step(.942,1,v)*.74)
    const gain=.891+.271*noise(x*.344,z*.344,244)+.396*(grit-.5)+.193*(r()-.5)
    ring(vert(x,height(x,z),z,col,gain),i)
 }
 const cap=indices.length
 for(let j=1;j<=6;j++)for(let i=0;i<N;i++){
    const a=i*tau/N+(j>1?.043*sin(j):0)
    const l=dist(a)+.547*j+.421*sin(3*a+j)
    const y=j===1?-.794-r()*.945:-j*j*2.295-6*r()
    ring(vert(l*sin(a),y,l*cos(a),slate,.591+.465*r()),i)
 }
 const built=new T.BufferGeometry()
 built.setIndex(indices);built.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 built.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 built.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 built.computeVertexNormals()
 built.addGroup(0,cap,0);built.addGroup(cap,indices.length-cap,1)
 const obj=new T.Mesh(built,[trailside(),schist()]);obj.name='松岚 · 林地土与层岩';obj.castShadow=obj.receiveShadow=true
 t.attach(obj)
 rockGarden(t,height,path,dist)
 for(let i=0;i<49;i++){
    const a=i*tau/49,l=dist(a)-1.667,w=2.337+r()*1.965
    if(Math.abs(a-PI)<.251)continue
    const b=t.at(l*sin(a),0,l*cos(a),a)
    if(a>.32&&a<tau-.31){
       if(i%3===0)plantBed(b.at(0,.017,-.311),{kind:'wild',length:w,depth:1.79,size:.926,seed:i*33,lod:1})
    }
    if(i%13===6)drawCrown(b,{kind:'elm',seed:975*i,x:1.11,z:.83,y:-.16,size:1.367})
 }
 for(const [x,z,w,s,kind]of [[3.392,14.472,3.672,.694,'flower'],[-5.917,13.029,6.29,.846,'wild'],[-6.331,14.68,5.34,.733,'flower'],[1.998,16.542,2.592,.456,'wild'],[-2.778,16.554,3.58,.427,'wild'],[6.541,10.82,6.131,.884,'wild'],[-5.71,7.141,4.736,.714,'flower']]){
    plantBed(t.at(x,0,z,x*.067),{length:w,kind,size:s,depth:.991,seed:r()*16157|0})
 }
 // Share the physical blade packets with the foothills. The same path
 // field drives the substrate colour, root density and individual height.
 const mask=(x,z)=>{
    const k=path(x,z),u=dist(Math.atan2(x,z))-Math.hypot(x,z)
    return step(.381,1.04,u)*step(.218,.927,k)*(.812+.188*noise(x*.721,z*.721,37))
 }
 const area=makeSite({x:0,z:0,w:38,d:38,seed:79971,kind:'meadow',lod:0,grade:height,ground:false,density:1.34,mask})
 scatter({put(g,x,y,z,w,h,d,color,m,angle){
    if(m.name!=='ecology.grass')return
    const u=path(x,z)
    if(g.name.startsWith('ecology/grass')){
       const hue=noise(x*.731,z*.731,356)
       color.r*=1.116+.56*hue;color.g*=.841+.13*hue;color.b*=1.128-.373*hue
    }
    t.put(g,x,y-.012,z,w*(.846+.164*u),h*(.542+.296*u),d*(.846+.164*u),color,m,angle)
 }},area,{add(){}})

 // Wind-leaning seed heads and short annual flowers in pockets of shelter.
 for(const [x,z,k] of [[1.48,14.31,3],[-1.629,15.429,0],[2.819,13.59,2],[-2.14,13.06,1],[2.87,8.38,3],[-1.63,7.32,0],[-3.221,1.77,2],[2.77,-9.62,2],[-3.16,-12,0]]){
    for(let i=0;i<8;i++){
       const s=x+(r()-.5)*1.44,v=z+(r()-.5)*1.001
       if(path(s,v)<.52)continue
       const airy=i%4===0
       t.put(packedPacket(airy?'feather':'bloom',k,0),s,height(s,v)-.009,v,.764,.581+.429*r(),.764,0xfff4e6,bladeSurface(),0,r()*6.28)
    }
 }
 for(const [x,z] of [[-1.598,13.824],[1.472,5.713],[-1.78,-2.64],[1.69,-10.138]]){
    const at=t.at(x,height(x,z),z,-Math.sign(x)*1.571)
    at.box(0,.19,0,.16,.507,.174,0x5f4536,'wood')
    at.box(0,.091,0,.193,.22,.218,0x354149,'metal')
    at.box(0,.451,0,.205,.094,.211,0x38424a,'metal')
    at.box(0,.527,0,.178,.108,.19,0xffd694,'lit')
    for(const i of [-1,1])at.box(.069*i,.528,.081,.032,.143,.056,0x403634,'metal')
    at.box(0,.599,0,.235,.043,.247,0x292c35,'metal')
    at.box(0,.634,0,.154,.027,.179,0x9f7046,'metal')
    at.anchor('light',0,.54,.195,0,{color:0xffbd70,power:2.331,reach:3.98})
    at.solid(0,0,.185,.195,.69,0,'trail.light')
 }
}
