import * as T from 'three'
import {pm,pi,tau,top,X,Z,ink,deep,rubber,chrome,steel,cream,teal,orange,oak,wood,enamel} from '../../actors/streetside/forge.js'
import {screw,stamp} from '../../actors/streetside/bits.js'
export {pm,pi,tau,top,X,Z,ink,deep,rubber,chrome,steel,cream,teal,orange,oak,wood,enamel,screw,stamp}
export {seeded} from '../kit.js'
// Local x runs across the face. Positive z is the customer side.
export function wheel(b,x,y,z,r=.26,{axis=0,metal=steel,spokes=18}={}){
 const p=b.at(x,y,z,axis)
 p.ring(0,0,0,r*.913,r*.087,rubber,'rubber',0,40,8)
 p.ring(0,0,0,r*.806,r*.042,chrome,'alloy',0,34)
 p.cylinder(0,0,0,r*.149,.097,metal,'paint',Z,.86,20)
 if(!p.low){
  p.ring(0,0,0,r*.854,r*.011,cream,'rubber',0,40,4)
  for(let i=0;i<spokes;i++){
   const theta=i*tau/spokes
   p.line([.019*Math.sin(theta-.716),.019*Math.cos(theta-.716),i%2?-.031:.031],
    [r*.813*Math.sin(theta),r*.813*Math.cos(theta),0],.00215,steel,'metal')
  }
  for(const q of pm){
    p.cylinder(0,0,q*.046,.021,.019,chrome,'alloy',Z,.912,10)
    p.cylinder(0,0,q*.057,.012,.016,ink,'metal',Z,.83,6)
  }
 }
}
export function casewood(b,x,y,z,{w=.49,h=.263,d=.368,yaw=0,base=wood,paint=0xc58b4c}={}){
 const t=b.at(x,y,z,yaw)
 if(t.low){t.box(0,h*.5,0,w,h,d,paint,'wood');return t}
 t.box(0,.013,0,w-.019,.025,d-.02,oak,'wood')
 for(const s of pm){
   for(const j of pm)t.box(s*(w*.5-.037),h*.5,j*(d*.5-.037),.046,h,.046,base,'wood')
   for(let k=0;k<3;k++){
     const y=(k+.536)*h/3
     const c=[base,paint,base][k]
     t.box(0,y,s*d*.5,w,h*.266,.017,c,'wood')
     t.box(s*(w*.5-.009),y,0,.017,h*.266,d-.01,c,'wood')
   }
   t.box(s*(w*.5-.019),h*.82,0,.026,.04,d*.414,0x472d29,'wood',.009)
   for(const j of [0,1,2])t.cylinder(s*(w*.5-.041),(j+.521)*h/3,.5*d+.009,.004,.003,0x574638,'alloy',Z,1,6)
 }
 t.label('seal',-.048,h*.565,.5*d+.0096,.103,h*.468,[0,0,.042],'label')
 return t
}
export function leaf(b,x,y,z,yaw,L=.1,W=.034,c=0x52704c){
 if(b.low)return
 const p=b.at(x,y,z,yaw)
 const root=[0,0,0],mid=[0,.24*L,.478*L],tip=[0,.14*L,L]
 const left=[-.5*W,.136*L,.364*L],right=[.5*W,.149*L,.408*L]
 p.face([root,left,mid],c,'plant');p.face([mid,left,tip],c,'plant')
 p.face([root,mid,right],c,'plant');p.face([mid,tip,right],c,'plant')
}
export {lathe} from '../../../assets/street/fittings.js'
export function ribbon(b,points,width,tint=cream,tag='canvas'){
 if(b.low)return
 const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))).getPoints(15)
 const fresh=new T.BufferGeometry(),positions=[],uv=[],index=[]
 for(let i=0;i<line.length;i++){
   const p=line[i],d=width*.5,ang=.77*Math.sin(i*.36),x=d*Math.cos(ang),z=d*Math.sin(ang)
   positions.push(p.x-x,p.y,p.z-z,p.x+x,p.y,p.z+z)
   uv.push(0,i/15,1,i/15)
   const j=i*2
   if(i>0)index.push(j-2,j,j+1,j-2,j+1,j-1)
 }
 fresh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 fresh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 fresh.setIndex(index);fresh.computeVertexNormals();b.mesh(fresh,0,0,0,tint,tag)
}
export function shade(b,w,d,y,{seams=7,canvas=teal,ivory=cream,drop=.17,rise=.241}={}){
 const m=w/seams
 for(let j=0;j<seams;j++){
   const c=j%2?ivory:canvas
   const x=m*(j-seams*.5)
   for(const dir of pm){
     const rows=b.low?1:5,cols=b.low?1:8
     const P=(r,k)=>{
      const u=k/cols,v=r/rows
      return [x+m*u,y+rise*(1-v)-.038*Math.sin(v*pi)+.011*Math.sin(pi*u),dir*d*.5*v]
     }
     for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
       const face=[P(r,k),P(r+1,k),P(r+1,k+1),P(r,k+1)]
       b.face(dir>0?face:face.reverse(),c,'canvas')
     }
     if(!b.low){
       const lip=(k,low)=>{
         const u=k/cols,sag=Math.pow(Math.max(0,Math.sin(pi*u)),.55)
         return [x+m*u,y+(low?-.071-drop*sag:.011*sag),dir*(.5*d+.009*sag+.007*low)]
       }
       for(let k=0;k<cols;k++){
         const pts=[lip(k,0),lip(k,1),lip(k+1,1),lip(k+1,0)]
         b.face(dir>0?pts:pts.reverse(),c,'canvas')
         b.line(lip(k,1),lip(k+1,1),.0036,ivory,'canvas')
       }
     }
   }
 }
 for(const s of pm){
  b.cylinder(0,y-.021,d*.5*s,.018,w+.054,ink,'coat',X)
  for(const i of pm)b.line([i*w*.496,y-.014,d*.5*s],[i*w*.496,y+rise-.017,0],.012,steel,'metal')
 }
 b.cylinder(0,y+rise-.025,0,.021,w+.046,ink,'metal',X)
}
