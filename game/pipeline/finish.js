/** Metric finishes for the public realm.
 * Each entry generates a tileable sRGB base, packed linear ORMH (occlusion,
 * roughness, metalness, height) and a tangent normal derived from relief in m.
 * No source photographs, atlas downloads or rasterised reference frames.
 */
import * as T from 'three'
import {takeTile} from './city-tiles.js'
const f=(label,repeat,tint,baseRough,metal,relief,samples=512)=>Object.freeze({label,repeat,tint,baseRough,metal,relief,samples})
export const finishes=Object.freeze({
 aggregate:f('玄武岩沥青',2.8,0x63646e,.735,.015,.0016),
 bricks:f('滨河联锁砖',2.4,0xc6bcb3,.692,.013,.0078),
 granite:f('拉槽花岗石',3.6,0xbbb9b5,.713,.014,.006),
 facade:f('外墙小口砖',1.8,0xe4e0d9,.423,.045,.0056),
 guide:f('导向盲道',.6,0xf0be45,.59,.03,.0058,256),
 alert:f('点状盲道',.6,0xffbf38,.612,.03,.0059,256),
 quay:f('细缝木平台',2.16,0xb57345,.552,.016,.0053),
 fairface:f('清水混凝土',3.6,0xbabdc0,.822,.016,.0045),
 patina:f('氟碳喷涂钢',1.45,0x437568,.36,.519,.00123,256),
 curb:f('烧面路缘石',1.83,0xb5aeaa,.77,.005,.0031),
 sandstone:f('砂岩步道',2.88,0xc0ad94,.783,.021,.0068),
 roof:f('直立锁边金属屋面',2,0x4a726d,.45,.53,.017)
})
export const exposure={damp:{value:0},clock:{value:0}}
const atlases=new Map(),materials=new Map()
const fract=u=>u-Math.floor(u)
const one=u=>u<0?0:u>1?1:u
const sat=u=>one(u)*255+.5|0
const ramp=t=>(t=one(t),t*t*(3-2*t))
const hash=(i,j,seed=33)=>{
 let v=Math.imul(i+seed,12221879)^Math.imul(27341,j+211)
 v=Math.imul(v^(v>>>16),373716437);v=Math.imul(v^(v>>>13),667273421);return ((v^v>>>15)>>>0)/4294967296
}
function cloud(u,v,n){
 const px=u*n,py=v*n,i=Math.floor(px),j=Math.floor(py),k=(i+1)%n,l=(j+1)%n,x=ramp(px-i),y=ramp(py-j)
 return (hash(i,j)*(1-x)+hash(k,j)*x)*(1-y)+(hash(i,l)*(1-x)+hash(k,l)*x)*y
}
const pebble=[ [1.01,1.015,1.06],[.89,.928,.968],[1.055,.965,.872],[.914,.842,.827],[.78,.828,.893],[1.116,1.116,1.1],[.974,.946,.943],[1.072,1.012,.938] ]
export function finishPixels(id){
 const spec=finishes[id]
 if(!spec)throw Error('未登记材质 '+id)
 const {samples:n,repeat:span,metal,baseRough,relief}=spec
 const H=new Float32Array(n*n),color=new Uint8Array(n*n*4),ormh=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4)
 const pre=new T.Color(spec.tint).convertLinearToSRGB()
 const brick=id==='bricks',fineWall=id==='facade',wood=id==='quay',fair=id==='fairface',rock=id==='granite'
 const grit=id==='aggregate'||id==='curb',smooth=id==='guide'||id==='alert'
 const sx=brick?7:rock||fair?6:fineWall?14:wood?2:smooth?2:3
 const sy=brick?15:rock?6:fair?3:fineWall?8:wood?16:smooth?2:6
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,u=i/n,v=j/n,d=4*k
  const a=hash(i,j,3745),b=cloud(u,v,55)-.5,q=cloud(u,v,6)-.5
  const rough=(a-.5)*.9+b*.44
  let h=.51+rough*.054,occlusion=1,r=baseRough+rough*.153+q*.13,m=metal
  let raw=1+rough*.076+q*.087+b*.073,red=1,green=1,blue=1
  if(grit){
    const grain=cloud(u,v,224),dirty=cloud(u,v,12)-.5
    h+=rough*.369+(grain-.5)*.23
    raw*=.947+(grain-.5)*.206+dirty*.134+rough*.16
    if(a>.966){raw*=1.305;r*=.864}if(a<.036)raw*=.648
    if(id==='aggregate'){
     const line=Math.abs(Math.sin(u*93.3+b*.51+7*q))
     raw*=1-.044*(1-line)**6
     r+=dirty*.2
    }
  }else if(id==='patina'){
    const stain=cloud(u,v,13)+.4*b+.15*rough
    if(stain>.871&&a>.77){
     m=.24;r=.89;red=.98;green=.68;blue=.43;raw*=.91;h-=.26
    }
    h+=rough*.21;raw+=.023*Math.sin(v*948.)+.041*q
  }else if(id==='roof'){
    const seam=Math.min(fract(u*8),1-fract(u*8))
    const ridge=1-ramp((seam-.017)*28)
    raw+=ridge*.16;h=.27+ridge*.709+rough*.022
    occlusion=1-.226*(1-ramp(seam*9))*(1-ridge)
  }else{
    const row=Math.floor(v*sy),offset=(brick||wood||id==='sandstone')?.5*(row%2):0
    const ix=Math.floor(u*sx+offset)%sx,U=fract(u*sx+offset),V=fract(v*sy)
    const sc=hash(ix,row,341)
    const D=Math.min(Math.min(U,1-U)*span/sx,Math.min(V,1-V)*span/sy)
    const gap=(fineWall?.002:brick?.00315:wood?.004:fair?.00175:.003)+.00085*b
    const face=ramp((D-gap*.422+rough*.001)/(gap+.0038))
    const lip=1-ramp(Math.abs(D-.008)/.004)
    occlusion*=.459+.541*face;h+=.46*(face-1)+.077*lip
    r=one(r+.195*(1-face)+.075*(sc-.54))
    raw*=.742+.258*face+lip*.037+(sc-.5)*.136
    if(brick||rock||id==='sandstone'){
      const j=pebble[(hash(ix,row,199)*pebble.length)|0],w=brick?.94:.37
      red=1+w*(j[0]-1);green=1+w*(j[1]-1);blue=1+w*(j[2]-1)
      raw*=1-.12*(a<.04)+.15*(a>.967)
      if(rock)h+=rough*.126
    }
    if(smooth){
     const dx=fract(U*6)-.5,dy=fract(V*6)-.5
     const bump=id==='guide'?Math.max(Math.abs(dy)-.145,(Math.abs(U-.5)-.394)*6):Math.hypot(dx,dy)-.184
     const e=1-ramp((bump+.036)/.074)
     h+=e*.385;raw+=.081*e;r-=e*.139
    }
    if(fair){
     const hole=Math.hypot((U-.5)*.6,(fract(V*2)-.5)*.6)
     const t=1-ramp((hole-.013)*156)
     h-=t*.393;occlusion*=1-t*.64;raw+=rough*.067
    }
    if(wood){
     const grain=Math.sin(946*v+7.86*b+16.23*q+sc*23.821)
     raw+=.063*grain+.046*Math.sin(1642*v+q*42)+.107*q
     h+=.045*grain
     if(Math.hypot(Math.min(U,1-U)*1.08-.023,Math.abs(V-.5)*.135-.036)<.0058){h-=.27;raw*=.43;m=.94}
    }
  }
  H[k]=h
  // Soft crevice tint is duplicated into base colour for direct sun.
  const gain=raw*Math.sqrt(occlusion)
  color[d]=sat(gain*red*pre.r);color[d+1]=sat(gain*green*pre.g);color[d+2]=sat(gain*blue*pre.b);color[d+3]=255
  ormh[d]=sat(occlusion);ormh[d+1]=sat(r);ormh[d+2]=sat(m);ormh[d+3]=sat(h)
 }
 const delta=.5*relief*n/span
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const ix=j*n+i,d=ix*4
  const dx=delta*(H[j*n+(i+n-1)%n]-H[j*n+(i+1)%n]),dy=delta*(H[(ix+n*n-n)%(n*n)]-H[(ix+n)%(n*n)])
  const inv=.5/Math.sqrt(1+dx*dx+dy*dy)
  normal[d]=sat(.5+dx*inv);normal[d+1]=sat(.5+dy*inv);normal[d+2]=sat(.5+inv);normal[d+3]=255
 }
 return [color,ormh,normal]
}
export function bakeFinish(id){
 if(atlases.has(id))return atlases.get(id)
 const [color,ormh,normal]=takeTile(id)??finishPixels(id)
 const n=finishes[id].samples
 function texture(data,tag,srgb=false){
  const t=new T.DataTexture(data,n,n)
  t.name=id+'/'+tag;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=6
  t.wrapS=t.wrapT=T.RepeatWrapping
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true;return t
 }
 const atlas={color:texture(color,'base',true),orm:texture(ormh,'ormh'),normal:texture(normal,'tangent')}
 atlases.set(id,atlas);return atlas
}
export function finish(id,{projection='metric',vertexColors=false}={}){
 const key=id+projection+vertexColors
 if(materials.has(key))return materials.get(key)
 const maps=bakeFinish(id),spec=finishes[id]
 const m=new T.MeshStandardMaterial({map:maps.color,normalMap:maps.normal,roughnessMap:maps.orm,metalnessMap:maps.orm,roughness:1,metalness:1,vertexColors})
 m.name='bx.'+id;m.envMapIntensity=.78
 m.userData.finish=id;m.userData.repeat=spec.repeat
 materials.set(key,m);return m
}
export function finishStats(){return {tiles:atlases.size,materials:materials.size,bytes:[...atlases.values()].reduce((n,o)=>n+o.color.image.data.byteLength*3,0)}}
