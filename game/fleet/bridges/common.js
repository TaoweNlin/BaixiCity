import * as THREE from 'three'
import {finish} from '../../pipeline/finish.js'
import {drawOnce,decalText} from '../../library/kit.js'
export const H=Math.PI*.5,PI=Math.PI,T=Math.PI*2,S=[-1,1]
export const P={
 asphalt:0xe3e9f1,walk:0xf7efdd,curb:0xededdb,roadline:0xf2f2df,median:0xf1b649,
 steel:0x94a3aa,alloy:0xd3dedd,graphite:0x233346,rubber:0x111d2d,ink:0x132532,
 red:0xd2432b,scarlet:0xfe5631,crimson:0x8d291f,orange:0xfc8332,brass:0xffb337,
 jade:0x318773,evergreen:0x145d55,mint:0x5cb99b,old:0x1c4648,joint:0x507475,
 porcelain:0xf0eee1,sea:0x166275,ocean:0x19425c,glass:0x285778,azure:0x2f93af,
 glow:0xffca75,aqua:0x51dfd7,concrete:0xe9edff
}
export const design={
 cable:{dark:P.crimson,side:P.red,edge:P.brass,lit:P.glow,rail:P.graphite,cap:0xcf8f38,name:'熠潮桥'},
 iron:{dark:P.old,side:P.evergreen,edge:P.jade,lit:P.glow,rail:P.jade,cap:P.mint,name:'柳汀桥'},
 arch:{dark:P.ocean,side:P.sea,edge:P.azure,lit:P.aqua,rail:P.ocean,cap:P.porcelain,name:'月帆桥'}
}
export const mix=(a,d,k)=>a+(d-a)*k
export const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export function bar(b,a,d,r,c,mat='paint'){return b.line(a,d,r,c,mat,true)}
export function pier(b,x,y,z,w,h,d){b.solid(x,z,w,d,h,y,'bridge-pier')}
export const surface=(kind,lod)=>lod===2?'solid':finish(kind)
const cache=new Map()
// Extrude smooth custom sections once. Interior faces are not created
// between successive stations, so the cable pylon stays continuous.
export function sweep(key,rows){
 if(cache.has(key))return cache.get(key)
 const g=new THREE.BufferGeometry(),v=[],uv=[],index=[],N=rows[0].length
 for(let j=0;j<rows.length;j++)for(let i=0;i<N;i++){
  v.push(...rows[j][i]);uv.push(i/N,j/(rows.length-1))
  if(j){
   const a=(j-1)*N+i,d=(j-1)*N+(i+1)%N
   index.push(a,d,d+N,a,d+N,a+N)
  }
 }
 for(let j=1;j<N-1;j++){
  const e=(rows.length-1)*N
  index.push(0,j+1,j,e,e+j,e+j+1)
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 cache.set(key,g);return g
}
export function section(w,d,r=.065){
 return [[w-r,d],[-w+r,d],[-w,d-r],[-w,-d+r],[-w+r,-d],[w-r,-d],[w,-d+r],[w,d-r]]
}
const mark=new Map()
function panel(kind,vertical){
 const id='bridge.'+kind+(vertical?'.banner':'.name')
 if(mark.has(id))return mark.get(id)
 if(typeof document==='undefined')return 'paint'
 const m=drawOnce(id,vertical?256:640,vertical?640:174,(g,w,h)=>{
  const rect=(t,x=0,y=0,a=w,d=h)=>{g.fillStyle=t;g.fillRect(x,y,a,d)}
  const wave=(x,y,gain,t)=>{
   g.save();g.translate(x,y);g.scale(gain,gain);g.fillStyle=t
   for(let j=0;j<3;j++){
    g.beginPath();g.moveTo(0,58+j*22);g.lineTo(39,11+j*22);g.lineTo(77,58+j*22)
    g.lineTo(58,58+j*22);g.lineTo(39,35+j*22);g.lineTo(19,58+j*22);g.fill()
   }
   g.restore()
  }
  if(vertical){
   rect('#2363b6');rect('#f0aa36',19,0,16,640)
   wave(65,6,2.028,'#f4ead7')
   for(const [i,c] of [...'河岸漫游'].entries())decalText(g,c,138,255+i*73,66,'#fff9dd',165)
   rect('#164482',0,553,256,92);decalText(g,'R I V E R',129,575,28,'#f9bd3b',196)
   decalText(g,'白 汐 城 市 线',128,609,22,'#e1fcff',195)
  }else{
   rect(kind==='cable'?'#8b2d29':kind==='arch'?'#115268':'#215853')
   g.strokeStyle='#eac588';g.lineWidth=6;g.strokeRect(9,9,w-18,h-18)
   wave(41,21,1.279,'#ffd483')
   decalText(g,design[kind].name,352,75,88,'#fff1ce',278)
   decalText(g,'白  汐    /    B A I X I     C I T Y',352,136,21,'#b7dfdc',358)
   decalText(g,kind==='arch'?'03':kind==='iron'?'02':'01',547,85,57,'#ffc768',90)
  }
 },{unlit:false})
 m.roughness=.547;m.emissive.setHex(0x070704);mark.set(id,m);return m
}
export function nameplate(b,kind,x,y,z,yaw,w=2.012){
 const f=b.at(x,y,z,yaw)
 f.box(0,0,0,w+.107,w*.294+.081,.062,P.graphite,'metal')
 f.plane(0,0,.034,w,w*.286,0xffffff,panel(kind,false))
}
export function banner(b,s,z){
 const p=b.at(s*9.611,0,z,s===1?0:PI)
 p.box(0,.126,0,.344,.252,.41,P.joint,'metal')
 p.rod(0,2.184,0,.037,4.171,P.steel,'metal')
 p.box(-.309,4.173,0,.771,.05,.057,P.steel,'metal')
 p.box(-.309,2.066,0,.769,.036,.047,P.steel,'metal')
 for(const d of S)p.plane(-.338,3.119,.017*d,.578,2.029,0xffffff,panel('iron',true),d===1?0:PI)
 p.solid(-.19,0,.54,.22,4.17,0,'bridge-post')
}
export function lamp(b,x,z,kind,n){
 const s=Math.sign(x),m=design[kind]
 b.solid(x,z,.359,.422,6.563,0,'bridge-post')
 b.box(x,.274,z,.352,.548,.41,m.rail,'paint')
 b.box(x,.571,z,.382,.091,.421,m.cap,'paint')
 b.rod(x,3.451,z,.082,5.876,m.rail,'paint')
 bar(b,[x,5.807,z],[x-.531*s,6.454,z],.071,m.rail)
 b.box(x-1.124*s,6.463,z,1.323,.139,.215,m.rail,'paint')
 b.box(x-1.669*s,6.386,z,.942,.142,.363,m.dark,'paint')
 b.box(x-1.669*s,6.309,z,.874,.034,.326,m.lit,'neon')
 if(!n){
  for(const h of [1.007,5.613])b.rod(x,h,z,.096,.175,m.cap,'paint')
  bar(b,[x-.067*s,5.707,z],[x-1.13*s,6.437,z],.026,m.cap)
 }
}
export function pierSet(b,kind,n,z,x){
 const m=design[kind],concrete=surface('fairface',n)
 for(const s of S){
  const X=x*s
  b.box(X,-4.227,z,2.277,1.546,3.693,P.concrete,concrete)
  b.box(X,-2.551,z,1.416,2.768,2.742,P.concrete,concrete)
  b.box(X,-1.374,z,1.904,.454,3.136,m.dark,'paint')
  pier(b,X,-5,z,2.24,3.657,4.392)
  if(!n){
   b.box(X,-2.796,z,1.552,.206,2.804,m.edge,'paint')
   for(const d of S)b.box(X,-2.165,z+d*1.382,1.152,1.215,.074,m.side,'paint')
   b.box(X,-1.151,z,1.704,.158,2.573,P.ink,'rubber')
  }
 }
 b.box(0,-1.266,z,Math.min(20.296,2*x+2.722),.53,3.079,P.concrete,concrete)
}
export function bridgeFloor(b,kind,n){
 const m=design[kind]
 b.box(0,-.306,0,20.386,.383,100,n===2?m.side:P.concrete,surface('fairface',n))
 b.box(0,-.063,0,14,.126,100,n===2?0x5d6571:P.asphalt,surface('aggregate',n))
 for(const s of S){
  b.box(8.6*s,-.063,0,3.2,.126,100,n===2?0xb2b5b3:P.walk,surface('granite',n))
  b.box(10.044*s,-.452,0,.309,.655,100,m.side,'paint')
  b.box(10.071*s,-.063,0,.247,.187,100,m.edge,'paint')
  b.box(9.996*s,1.039,0,.142,.125,99.994,m.cap,'paint')
  b.solid(9.997*s,0,.354,100,1.332,-.141,'bridge-rail')
  if(n===2){
   b.box(.109*s,.006,0,.128,.012,100,P.median,'solid')
   b.box(6.846*s,.005,0,.136,.01,100,P.roadline,'solid')
   for(let i=-6;i<=6;i++)b.box(9.992*s,.55,i*8.239,.154,1.104,.175,m.rail,'solid')
   continue
  }
  b.box(.094*s,.004,0,.091,.008,100,P.median,'paint')
  b.box(6.827*s,.004,0,.132,.008,100,P.roadline,'paint')
  b.box(7.081*s,.003,0,.146,.006,100,0x9da5a7,'concrete')
  b.box(8.064*s,.003,0,.336,.006,99.963,0xffe39e,surface('guide',n))
  b.box(9.987*s,.142,0,.116,.161,99.987,m.rail,'paint')
  b.box(9.983*s,.739,0,.086,.076,99.999,m.rail,'paint')
  b.box(10.179*s,-.241,0,.027,.043,99.991,m.lit,'lit')
  for(let j=-8;j<=8;j++)b.box(3.502*s,.004,.02+j*6,.116,.008,2.827,P.roadline,'paint')
  for(let j=-16;j<=16;j++)b.box(9.984*s,.581,3.116*j,.166,1.153,.153,m.rail,'paint')
  if(n===1)continue
  for(let j=-15;j<=15;j++){
   if(j%3===0){
    const z=j*3.143
    b.box(7.289*s,.006,z,.248,.012,.664,P.joint,'grate')
    b.box(7.289*s,.013,z+.339,.294,.009,.051,P.graphite,'metal')
   }
   b.box(9.674*s,.006,j*3.143,.239,.012,.437,P.joint,'grate')
   b.box(s*.091,.015,3.143*j,.119,.031,.093,P.median,'lit')
  }
  const count=kind==='iron'?278:132
  for(let j=0;j<count;j++)b.box(9.993*s,.554,(j+.5)*99.91/count-49.955,.046,.871,.039,m.rail,'paint')
  for(const z of [-35.71,5.44,31.94])for(const x of [1.731,5.253]){
   const p=b.at(-x*s,0,z*s,s>0?0:PI)
   p.box(0,.009,0,.133,.008,2.386,P.roadline,'paint')
   for(const q of S)p.box(q*.203,.009,.887,.137,.007,.983,P.roadline,'paint',-.413*q)
  }
  for(const z of [-49.721,-24.225,24.225,49.721]){
   b.box(3.488*s,.006,z,6.982,.012,.097,P.ink,'rubber')
   for(const d of S)b.box(3.488*s,.011,z+d*.066,6.982,.011,.027,P.steel,'metal')
  }
 }
}
