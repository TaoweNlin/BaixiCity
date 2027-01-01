// Local junctions between the street mesh baker, manufactured profiles,
// printed labels and optical pieces. Author in metres, +Z out of the face.
import * as T from 'three'
import {Forge,streetMaterial,top,X,Z} from '../../actors/streetside/forge.js'
export {Forge,top,X,Z}
export const both=[-1,1], PI=Math.PI,turn=2*PI
export const ink=0x182637,graphite=0x354051,iron=0x475468,slate=0x616c77,
  enamel=0xfff0d5,white=0xedf2e8,orange=0xea5c18,gold=0xffb626,ice=0x55efff,
  alloy=0xb6b7b4,steel=0x8b9298,rubber=0x17202c,navy=0x1a3c5c,teal=0x18777c
export function bake(root,b,name='Assembly',shadows=true){
  const {main}=b.done()
  if(!main)throw Error('Empty assembly '+name)
  const part=new T.Mesh(main,streetMaterial())
  part.name=name
  part.castShadow=part.receiveShadow=shadows
  root.add(part)
  return part
}
// The profile is the front face. Chamfering occurs in the face plane
// and on the depth return. The specified z is the centre of the part.
export function profile(b,path,z,thickness,bevel,color,tag='paint'){
  const depth=thickness-2*bevel
  const pts=path.map(([x,y])=>new T.Vector2(x,y))
  const section=new T.Shape(pts)
  const shape=new T.ExtrudeGeometry(section,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,
    bevelSize:bevel,bevelSegments:2,curveSegments:3,steps:1})
  b.mesh(shape,0,0,z-depth*.5,color,tag)
  shape.dispose()
  return b
}
export function bevelRect(b,x,y,z,w,h,d,r,c,tag='paint',lip=.007){
 const a=w/2,o=h/2
 profile(b,[[-a+r,-o],[a-r,-o],[a,-o+r],[a,o-r],[a-r,o],[-a+r,o],[-a,o-r],[-a,-o+r]].map(([u,v])=>[x+u,y+v]),z,d,Math.min(d*.347,lip),c,tag)
 return b
}
export function bolt(b,x,y,z,r=.026,col=alloy,slot=true){
 b.cylinder(x,y,z,r*1.28,r*.426,ink,'rubber',Z,1,10)
 b.cylinder(x,y,z+r*.337,r,r*.594,col,'alloy',Z,.91,6)
 if(slot)b.box(x,y,z+r*.655,r*1.09,r*.178,.0023,ink,'rubber',0,[0,0,.624])
}
export function slats(b,x,y,z,w,h,n=6,c=iron){
 b.box(x,y,z,w,h,.026,rubber,'rubber',.01)
 for(let i=0;i<n;i++)b.box(x,y+h*((i+.5)/n-.5),z+.023,w*.917,h/n*.487,.05,c,'metal',0,[.42,0,0])
}
/** @param {string|number[]} [tag] Named coating or custom finish tuple. */
export function tube(b,pts,r,c,tag='rubber',n=18){
 b.cable(pts,r,c,tag,n,8)
}
export function swatch(width,height,draw,name='Enamel legend'){
 const surface=document.createElement('canvas')
 surface.width=width;surface.height=height
 const g=surface.getContext('2d')
 draw(g,width,height)
 const map=new T.CanvasTexture(surface)
 map.colorSpace=T.SRGBColorSpace
 map.name=name;map.anisotropy=4
 return map
}
export function stamped(root,map,x,y,z,w,h,yaw=PI,pitch=0,gloss=.458,glow=.162){
 const m=new T.MeshStandardMaterial({map,roughness:gloss,metalness:.058,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow})
 const q=new T.Mesh(new T.PlaneGeometry(w,h),m)
 q.position.set(x,y,z)
 q.rotation.set(pitch,yaw,0,'YXZ')
 q.name=map.name
 root.add(q)
 return q
}
export function label(g,s,x,y,size,fill='#fff4d8',align='center',weight=900,max){
 g.textAlign=align;g.textBaseline='middle';g.fillStyle=fill
 g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif'
 if(max)g.fillText(s,x,y,max);else g.fillText(s,x,y)
}
export const css=c=>'#'+c.toString(16).padStart(6,'0')
export function waveMark(g,x,y,w,fill){
  g.save();g.translate(x,y);g.scale(w/124,w/124)
  g.strokeStyle=fill;g.lineWidth=4
  for(const [u,v]of [[0,-14],[-29,5],[29,5]]){
    g.beginPath()
    for(let i=0;i<4;i++){const r=10+i*7;g.moveTo(u-r,v);g.arc(u,v,r,Math.PI,turn)}
    g.stroke()
  }
  g.restore()
}
export function barcode(g,x,y,w,h,fill='#173045',n=44){
 g.fillStyle=fill
 const scale=w/n
 for(let i=0;i<n;){const k=(i*i*3+i*7)%5*.33+.36;g.fillRect(x+i*scale,y,k*scale,h);i+=k+((i*12)%4)*.41+.53}
}
export function symbol(g,pts,color){
 g.fillStyle=color;g.beginPath()
 for(const p of pts)g.lineTo(...p)
 g.closePath();g.fill()
}
