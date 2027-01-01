import * as T from 'three'
import {finish} from '../pipeline/finish.js'
import {sin,cos,PI} from './region.js'
const steel=0x62747e,frame=0x243545,shadow=0x14212d,sand=0xb0a28a,copper=0xba7249
export function riverTerrace(t,R,span){
 const N=64
 const glass=new T.MeshStandardMaterial({transparent:true,opacity:.077,color:0x7eaacb,depthWrite:false,roughness:.117,metalness:.21})
 glass.name='观景夹层玻璃'
 const floor=new T.CircleGeometry(R+.31,96)
 const uv=floor.attributes.uv,p=floor.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i),p.getY(i))
 floor.rotateX(-PI/2)
 const panel=finish('granite',{projection:'meterUV'}).clone()
 panel.name='云台 · 露骨料水磨石';panel.color.setHex(0x8594a9)
 const paving=new T.Mesh(floor,panel)
 paving.name=panel.name;paving.receiveShadow=true;t.attach(paving)
 t.rod(0,-.827,0,R+.54,1.59,frame,'metal',0,0,true)
 t.rod(0,-1.718,0,R+.169,.429,copper,'metal',0,0,true)
 t.rod(0,-1.99,0,R+.07,.125,0xff995e,'lit',0,0,true)
 t.rod(0,-3.514,0,R-2.417,3.725,steel,'metal',0,0,true)
 for(let i=0;i<N;i++){
   const a=(i+.5)*2*PI/N,l=2*R*sin(PI/N),z=R*cos(PI/N),s=t.at(z*sin(a),0,z*cos(a),a)
   if(i<4||i>=N-4)continue
   const facing=cos(a)>.681
   s.solid(0,-.025,l+.049,.117,2.645,0,'skyline.rail')
   s.boxes.at(-1).mask=5
   s.box(0,.023,-.012,l+.027,.068,.227,shadow,'metal')
   s.box(0,.059,-.111,l,.023,.045,steel,'metal')
   s.box(0,.623,0,l-.009,1.167,.019,0xffffff,glass)
   s.box(0,1.211,.001,l+.013,.011,.019,facing?0x9eafa9:frame,'metal')
   s.box(0,.011,-.348,l-.013,.036,.061,sand,'metal')
   if(!facing){
      s.box(-l*.5,.604,.002,.057,1.198,.084,steel,'metal')
      s.box(0,1.219,0,l+.021,.076,.108,frame,'metal')
      s.box(0,1.171,0,l-.017,.013,.09,0xffbc72,'lit')
   }
   for(const x of [-.354,.354]){
      s.box(x,.092,-.015,.089,.152,.07,steel,'metal')
      s.box(x,.112,-.058,.043,.038,.017,shadow,'metal')
   }
   if(!(i%2)){
      s.box(0,-.783,.401,.118,1.454,.253,copper,'metal')
      s.line([0,-1.621,.024],[0,-4.05,-3.671],.181,shadow,'metal',true)
      s.box(0,.023,-.58,.288,.051,.145,frame,'metal')
      s.box(0,.052,-.58,.192,.012,.076,0xffb060,'lit')
      s.anchor('light',0,.137,-.58,PI,{color:0xffb26f,power:.572,reach:1.471})
   }
 }
 // A glass observation walk cantilevers over the outer column line.
 // Its structural load is taken back into the cap by two triangular ribs.
 const mouth=R*sin(8*PI/N),back=R*cos(8*PI/N),end=R+span,d=end-back,mid=(end+back)*.5
 const panelGlass=glass.clone();panelGlass.name='露台 · 夹胶防滑板';panelGlass.opacity=.107;panelGlass.userData.skyWalk=true
 t.box(0,-.047,mid,2*mouth,.082,d,0xc7e6ed,panelGlass)
 const rail=(x,z,w,a)=>{
    const s=t.at(x,0,z,a)
    s.solid(0,.011,w+.039,.095,2.693,0,'skyline.rail')
    s.boxes.at(-1).mask=5
    s.box(0,.581,0,w,1.192,.017,0xffffff,glass)
    if(a!==0)s.box(0,1.182,0,w,.009,.018,0xa6bdba,'metal')
    s.box(0,-.017,0,w,a===0?.029:.126,a===0?.031:.112,steel,'metal')
 }
 rail(0,end,mouth*2,0)
 for(const j of [-1,1]){
    rail(j*mouth,mid,d,j*PI*.5)
    t.box(j*mouth,-.221,mid,.29,.551,d+.318,frame,'metal')
    t.box(j*(mouth-.18),-.081,mid,.056,.179,d+.118,copper,'metal')
    t.box(j*mouth,.577,end,.056,1.207,.047,steel,'metal')
    t.line([j*mouth,-.346,end-.128],[j*mouth,-3.641,back-3.2],.173,frame,'metal',true)
    for(let k=0;k<4;k++){
       t.box(j*mouth,.227,back+d*k/4,.086,.536,.106,steel,'metal')
       t.box(j*mouth,.486,back+d*k/4,.092,.027,.119,0xffc072,'lit')
    }
    t.box(j*mouth*.697,-.058,mid,.057,.108,d,frame,'metal')
 }
 for(const k of [0,1,2]){
    const Z=back+k*d/3
    t.box(0,-.131,Z,mouth*2,.236,.091,steel,'metal')
 }
}

