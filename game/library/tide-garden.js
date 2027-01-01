import * as T from 'three'
import {PI,TAU,seeded,foot} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {arbor,scatter} from './arbor.js'
import {plantBed} from '../pipeline/understory.js'
import {Forge,streetMaterial} from '../actors/streetside/forge.js'
const umber=0x50352e,soil=0x5a4133,green=0x5d8943,ink=0x223949
const petal=new T.BufferGeometry()
{
 const vertices=[],triangles=[]
 for(let j=0;j<7;j++){
  const t=j/6,w=.023*Math.pow(Math.sin(Math.PI*t),.516)+.002
  for(let i=-1;i<=1;i++){
    vertices.push(w*i,.121*t,.019*Math.sin(t*Math.PI)+Math.abs(i)*w*.413-.026*t*t)
  }
  if(j>0)for(let u=0;u<2;u++){
    const k=(j-1)*3+u
    triangles.push(k,k+1,k+3,k+3,k+1,k+4)
  }
 }
 petal.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 petal.setIndex(triangles);petal.computeVertexNormals()
}
const bright=0xffc326,centre=0x73381c
const bouquet=new Map()
function sunflower(detailed){
 const b=new Forge(false,1),seed=seeded(104)
 const heads=[[.01,1.18,.08,.988,-.23],[-.216,.936,.192,.856,.26],[.221,.841,.157,.733,-.6]]
 for(const [x,h,z,size,yaw] of heads){
   b.cable([[0,.002,0],[x*.487,h*.466,-.015],[x-.036,h*.888,.013],[x,h,z-.037]],.0144,green,'plant',9,7)
   const t=b.at(x,h,z,yaw)
   for(let k=0;k<(detailed?31:14);k++){
     const a=TAU*k/(detailed?31:14)
     const r=size*(.037+.01*(k%2)),flex=-.338+seed()*.292
     t.piece(petal,r*Math.sin(a),r*Math.cos(a),-.02,size*(.88+.24*seed()),size*(.85+.37*seed()),size,
      k%4?bright:0xff9d14,'plant',[flex,.167*Math.sin(k),-a])
   }
   t.ball(0,0,.001,.139*size,.139*size,.064*size,centre,'plant')
   if(detailed)for(let j=0;j<51;j++){
     const a=j*2.399963,r=Math.sqrt(j/51)
     t.ball(.061*size*r*Math.cos(a),.061*size*r*Math.sin(a),.011+.024*Math.sqrt(1-r*r),.015,.014,.014,
       j>34?0xcc7232:0x4e2d1d,'plant',0,true)
   }
   for(let k=0;k<6;k++){
    const angle=k*2.31+z
    const s=b.at(x*.527,h*(.21+.088*k),.007,angle)
    s.line([0,0,0],[0,.063,.101],.006,green,'plant')
    const leaf=(u,v)=>[u*.082*Math.sin(v*PI),.061+.068*Math.sin(v*1.16*PI)+.031*(1-Math.abs(u))-.024*v*v,.092+.164*v]
    for(const m of [-1,1])for(let j=0;j<3;j++){
      const a=j/3,q=(j+1)/3
      s.face([leaf(0,a),leaf(m,a),leaf(m,q),leaf(0,q)],m>0?0x467633:0x618a3b,'plant')
    }
   }
 }
 const geo=b.done().main;geo.name='堤岸 · 向日葵'
 return geo
}
export function sunflowers(b,lod=0){
 const key=lod===0
 if(!bouquet.has(key))bouquet.set(key,sunflower(key))
 b.put(bouquet.get(key),0,0,0,1,1,1,0xffffff,streetMaterial(false,lod))
}
export function pierGarden(b,{seed=541,lod=0}={}){
 // Keep the wet timber and the painted rim in separate material channels.
 const w=6.254,d=2.274
 b.box(0,.174,0,w,.346,d,umber,'wood')
 b.box(0,.343,0,w-.091,.021,d-.091,soil,'solid')
 for(const s of [-1,1]){
    for(const j of [0,1]){
      b.box(0,.099+j*.167,s*d*.5,w+.079,.152,.084,j?0xbb7952:0x98603f,'wood')
      b.box(s*w*.5,.099+j*.167,0,.087,.152,d,j?0xb47749:0x996345,'wood')
    }
    b.box(0,.359,s*d*.5,w+.105,.057,.119,0xc8946a,'wood')
    b.box(s*w*.5,.359,0,.114,.057,d,0xcd8c5a,'wood')
    if(!lod)for(const u of [-2.988,-1.543,0,1.533,2.967]){
      b.box(u,.181,s*(.5*d+.047),.084,.357,.019,ink,'metal')
      for(const h of [.081,.249])b.rod(u,h,s*(.5*d+.067),.016,.021,0x7e8996,'metal',PI*.5)
    }
 }
 b.solid(0,0,w+.06,d+.044,.579,0,'plant')
 arbor(b.at(.292,.342,.147,.533),{kind:'weeping',size:1.035,seed,lod,collision:true,pit:false})
 if(lod>1)return
 for(const s of [-1,1]){
    plantBed(b.at(0,.351,s*.775),{kind:'wild',length:5.993,depth:.55,size:.807,seed:seed+17*s,lod})
    plantBed(b.at(2.28*s,.346,-.015),{kind:'flower',length:1.371,depth:1.064,size:.432,seed:seed+7*s,lod})
 }
 sunflowers(b.at(-2.41,.36,.341,-2.886),lod)
 if(lod===0){
   const r=seeded(seed+374)
   for(let i=0;i<46;i++){
    const x=(r()-.5)*(w-.287),z=(r()-.5)*(d-.228),h=.031+.066*r()
    b.put('frond',x,.35,z,h*2.211,h,h*1.673,r.pick([0x855c46,0x575a4f,0x939789,0x534746]),'stone',0,r()*PI)
   }
   scatter(b,{kind:'cherry',seed:seed+13,count:263,rx:3.433,rz:1.571,y:.012,off:1.814})
   scatter(b,{kind:'cherry',seed:seed+638,count:228,rx:3.13,rz:1.266,y:.012,off:-1.867})
 }
 foot(b,0,0,w*1.24,d*1.576)
}
