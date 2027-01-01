import * as T from 'three'
// Vectorise the actual installed glyphs once. Raster coverage determines the
// outlines, but sides, rounded returns and front caps are real 3D geometry.
// This works with the local Chinese fonts and embeds no third-party font file.
const vectorCache=new Map()
function simplify(points,limit){
 const mark=new Uint8Array(points.length);mark[0]=mark[mark.length-1]=1
 function walk(a,b){
   const v=points[a],w=points[b],x=w[0]-v[0],y=w[1]-v[1],uu=x*x+y*y
   let index=-1,best=limit*limit
   for(let i=a+1;i<b;i++){
     const dx=points[i][0]-v[0],dy=points[i][1]-v[1]
     const t=uu===0?0:Math.max(0,Math.min(1,(dx*x+dy*y)/uu))
     const d=(dx-t*x)**2+(dy-t*y)**2
     if(d>best){best=d;index=i}
   }
   if(index>0){mark[index]=1;walk(a,index);walk(index,b)}
 }
 walk(0,points.length-1)
 return points.filter((p,i)=>mark[i])
}
function contains(v,path){
 let inside=false
 const {x,y}=v
 for(let i=0,j=path.length-1;i<path.length;j=i++){
   const a=path[i],b=path[j]
   if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside
 }
 return inside
}
export function vectorize(c){
 const g=c.getContext('2d'),width=c.width,height=c.height
 const coverage=g.getImageData(0,0,width,height).data
 const fg=(x,y)=>coverage[(y*width+x)*4+3]>122
 const border=width+1,runs=new Map()
 const emit=(a,b)=>{
   const stack=runs.get(a)
   if(stack)stack.push(b)
   else runs.set(a,[b])
 }
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
   if(!fg(x,y))continue
   const k=y*border+x
   if(!fg(x,y-1))emit(k,k+1)
   if(!fg(x+1,y))emit(k+1,k+1+border)
   if(!fg(x,y+1))emit(k+1+border,k+border)
   if(!fg(x-1,y))emit(k+border,k)
 }
 const shells=[],holes=[]
 for(const [start,links] of runs)while(links.length){
   const points=[]
   let step=start
   do{
     points.push([step%border,Math.floor(step/border)])
     step=runs.get(step)?.pop()
   }while(step!=null&&step!==start)
   if(points.length<8)continue
   // Split the loop at the farthest point before fitting closed contours.
   const [x,y]=points[0]
   let max=0,splitIndex=1
   for(let i=1;i<points.length;i++){
     const v=points[i],l=(v[0]-x)**2+(v[1]-y)**2
     if(l>max){max=l;splitIndex=i}
   }
   const fit=[...simplify(points.slice(0,splitIndex+1),.982).slice(0,-1),...simplify(points.slice(splitIndex).concat([points[0]]),.982).slice(0,-1)]
   if(fit.length<3)continue
   const path=fit.map(([x,y])=>new T.Vector2((x-width*.5)/132,(height*.5-y)/132))
   const area=T.ShapeUtils.area(path)
   if(Math.abs(area)<.000196)continue
   if(area<0)shells.push({shape:new T.Shape(path),area:-area,points:path})
   else holes.push(path)
 }
 shells.sort((a,b)=>a.area-b.area)
 for(const h of holes){
   const parent=shells.find(s=>contains(h[0],s.points))
   if(parent)parent.shape.holes.push(new T.Path(h))
 }
 return shells.map(v=>v.shape)
}
function makeString(text,vertical,font,weight){
 const canvas=document.createElement('canvas')
 const length=Array.from(text).length
 canvas.width=vertical?168:Math.ceil(150*length+90)
 canvas.height=vertical?148*length+34:175
 const g=canvas.getContext('2d',{willReadFrequently:true})
 g.font=weight+' 135px "'+font+'","Microsoft YaHei","SimHei",sans-serif'
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff'
 if(vertical)Array.from(text).forEach((v,i)=>g.fillText(v,84,(i+.5)*148+21,144))
 else g.fillText(text,canvas.width/2,canvas.height/2+3,canvas.width-30)
 const shapes=vectorize(canvas)
 if(!shapes.length)throw Error('无可用字形 '+text)
 const geometry=new T.ExtrudeGeometry(shapes,{depth:.158,bevelEnabled:true,bevelSize:.0041,bevelThickness:.0048,bevelSegments:1,curveSegments:1})
 geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new T.Vector3())
 geometry.center().scale(1/size.x,1/size.y,1/size.z)
 geometry.afRigid=true
 geometry.computeBoundingSphere();geometry.name='槽型字 · '+text
 return geometry
}
export function letterSet(text,{vertical=false,font='Microsoft YaHei',weight=900}={}){
 const key=JSON.stringify([text,vertical,font,weight])
 if(!vectorCache.has(key))vectorCache.set(key,makeString(text,vertical,font,weight))
 return vectorCache.get(key)
}
const face=new T.MeshStandardMaterial({color:0xffffff,roughness:.341,metalness:.224,emissive:0x41311e,emissiveIntensity:.34})
face.name='signage.channel'
export const channelFace=face
const tube=new T.MeshStandardMaterial({color:0xffffff,roughness:.223,metalness:.12,emissive:0xffd9c3,emissiveIntensity:.42})
tube.name='signage.neon'
export const glowTube=()=>tube
export function channelLetters(b,text,x,y,z,w,h,depth,tint,opt={}){
 const g=b.root?.afWorld?.glyph?.(text,opt)??letterSet(text,opt)
 b.put(g,x,y,z,w,h,depth,tint,face)
}
