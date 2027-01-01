import * as T from 'three'
import {Forge,PI,both,Z,stamped,tube} from './assembly.js'
import {paper,satin,keepsake} from './finish.js'
import {mount,build} from './optics.js'
import {jacket,bookmark,postcard} from './press.js'
const leaf=0xffdf9f,gilt=0xf2b450,brass=0xb57b34,thread=0x0e8682
const stack=.165,dx=-.044,dz=.036
function volume(b,k){
 const linen=[0x137272,0xc64623,0x153253][k]
 const y=.0275+k*.055
 const q=b.at([.002,.0001,0][k],y,[.0001,-.0017,0][k],[.012,-.027,0][k])
 const tone=[0xffe3b7,0xf3ca9e,0xffedc8,0xffdaa7]
 q.box(.002,0,0,.309,.0428,.429,leaf,paper,.0035)
 for(let i=0;i<9;i++){
    const h=-.0187+.00467*i
    const c=tone[(i*i*7+3*i+k)%4]
    q.box(.005,h,0,.305,.0029,.43+Math.sin(i*7.52)*.00087,c,paper)
 }
 // Cloth over binder's board. Raised half-round spine with gold ribs.
 for(const s of both){
   const yc=s*.02344
   q.box(.003,yc,0,.319,.00621,.445,linen,'canvas',.00219)
   q.box(-.134,yc,0,.0038,.0075,.444,0x162e38,'body',.0013)
   q.box(.011,yc,s*.2221,.292,.00198,.0016,gilt,'metal')
 }
 const spine=(z,r,h,c,tag)=>{
    const half=new T.CylinderGeometry(r,r,h,23,1,false,PI,PI)
    q.mesh(half,-.147,0,z,c,tag,Z)
    half.dispose()
 }
 spine(0,.02673,.444,linen,'canvas')
 for(const z of [-.206,-.193,-.104,.103,.183,.205]){
    spine(z,.02716,.00453,brass,'alloy')
    spine(z,.02734,.00183,gilt,'alloy')
 }
 for(const z of [-.163,.14])for(let i=0;i<3;i++){
    q.box(-.174,.001,z+i*.0067,.0014,.011+(i%2)*.011,.0024,gilt,'alloy')
 }
 const side=q.at(-.174,0,-.041,-PI*.5)
 for(let j=0;j<3;j++)side.ring(0,-.007,.001,.008+j*.004,.0012,gilt,'alloy',0,18,4)
 side.box(0,-.014,.0019,.043,.0123,.0018,linen,'canvas')
}
// Sweep a lightly concave strip of bias-cut satin through the bow. Each
// strip uses its own width and roll keys, including a forked tail.
export function tape(keys,across,count=23,fork=0){
 const curve=new T.CatmullRomCurve3(keys.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const p=[],uv=[],indices=[],n=10
 for(let j=0;j<=count;j++){
   const u=j/count,o=curve.getPoint(u),axis=curve.getTangent(u)
   const index=u*(keys.length-1),i=Math.min(keys.length-2,Math.floor(index)),q=index-i
   const sample=(f)=>keys[i][f]+(keys[i+1][f]-keys[i][f])*q
   const lateral=new T.Vector3(...across)
   lateral.addScaledVector(axis,-lateral.dot(axis)).normalize().applyAxisAngle(axis,sample(4))
   const width=sample(3)
   const normal=axis.clone().cross(lateral)
   for(let k=0;k<=n;k++){
     const v=k/n,r=v*2.-1
     const split=(1.-Math.abs(r))*Math.pow(u,13)*fork
     const l=o.clone().addScaledVector(lateral,r*width*.5).addScaledVector(normal,width*(.086-.086*r*r)).addScaledVector(axis,-split)
     p.push(l.x,l.y,l.z);uv.push(u,v)
     if(k<n&&j<count){
       const id=j*(n+1)+k
       indices.push(id,id+n+1,id+1,id+n+1,id+n+2,id+1)
     }
   }
 }
 return build(p,uv,indices)
}
function silk(root){
 const m=new T.MeshStandardMaterial({color:thread,side:T.DoubleSide,roughness:.317,metalness:.252})
 m.userData.bxEstuarySurface={id:'edition.silk',wgsl:`
 fn architecture(i:SurfaceIn)->Surface{
   var s=newSurface(i);
   let v=normalize(frame.eye.xyz-i.world.xyz);
   let h=normalize(frame.sun.xyz+v);
   let rim=abs(i.uv.y*2.-1.);
   let piping=smoothstep(.892,.941,rim);
   let shine=pow(abs(dot(s.normal,h)),15.)*.55+pow(abs(dot(s.normal,v)),5.)*.37;
   let pleat=sin(i.uv.y*17.+sin(i.uv.x*9.)*2.+1.);
   let fine=1.-smoothstep(.001,.033,fwidth(i.uv.y));
   s.albedo=mix(vec3f(.005,.201,.206)*(.769+.233*pleat+.076*fine*sin(i.uv.y*237.)),vec3f(.195,.597,.521),piping);
   s.roughness=mix(.335,.207,piping);
   s.emission=vec3f(.019,.266,.235)*shine;
   return s;
 }`}
 for(const d of both){
    const loop=tape([[.001,.002,.002,.017,-.336],[.046*d,.036,-.024,.035,-.23*d],
      [.098*d,.035,-.035,.046,.305*d],[.101*d,.009,-.031,.046,-.102*d],
      [.064*d,-.002,-.016,.043,-.361*d],[0,0,0,.02,-.691*d]],[0,0,-d],39)
    const a=mount(root,loop,m,dx,stack+.015,dz)
    a.castShadow=true;a.rotation.y=d<0?-.112:.147
    const tail=tape([[.0,0,.003,.014,.1],[.047*d,.006,.023,.028,.1],
      [.079*d,.003,.052,.035,-.13],[.098*d,-.004,.087,.039,-.17]],[d,0,-.62],24,.012)
    const q=mount(root,tail,m,dx,stack+.011,dz)
    q.castShadow=true
 }
}
function knot(b){
 for(const a of both){
   b.box(dx,stack*.5,a*.2245,.03,stack+.004,.005,thread,satin,.00186)
   b.box(a*.17,stack*.5,dz,a>0?.006:.01,stack+.006,.03,thread,satin,.0018)
   for(const off of [-.0133,.0133]){
     b.box(dx+off,.085,a*.227,.0013,.166,.0011,0x96ccac,'metal')
     b.box(a*.175,.085,dz+off,.0011,.165,.00131,0x96ccac,'metal')
   }
 }
 for(const y of [-.0013,stack+.0028]){
    b.box(dx,y,0,.03,.005,.453,thread,satin,.0019)
    b.box(-.001,y+.0019,dz,.351,.005,.03,thread,satin,.00187)
    for(const off of [-.013,.013]){
      b.box(dx+off,y+.00271,0,.00141,.00081,.451,0x70d4bc,'alloy')
      b.box(-.001,y+.0047,dz+off,.348,.00093,.00141,0x70d4bc,'alloy')
    }
 }
 b.box(dx,stack+.019,dz,.025,.031,.037,thread,satin,.0096)
 for(const x of both)b.box(dx+.009*x,stack+.019,dz,.00181,.032,.0378,0x8dcab6,'alloy',.0007)
 tube(b,[[dx,.199,.047],[dx+.006,.195,.064],[dx-.003,.188,.087],[dx-.003,.182,.118]],.00183,brass,'alloy',16)
 b.cylinder(dx,.181,.09,.024,.0066,brass,'metal',0,1,40)
 b.cylinder(dx,.185,.09,.021,.003,0xcd8539,'paint',0,1,40)
 b.ring(dx,.187,.09,.0212,.00219,leaf,'alloy',[PI*.5,0,0],40)
 for(const s of [-1,0,1])for(let j=0;j<2;j++)
    b.ring(dx+s*.008,.188,.087+Math.abs(s)*.004,.004+j*.0031,.00112,gilt,'alloy',[PI*.5,0,0],22)
}
function card(root,b,map,x,y,z,w,d,tilt){
 const q=b.at(x,y,z,tilt)
 q.box(0,0,0,w,.0028,d,leaf,'body',.00084)
 const m=stamped(root,map,x,y+.00158,z,w,d,tilt,-PI*.5,.58,.118)
 m.castShadow=true
}
export function parcel(parent){
 const root=new T.Group(),edition=new T.Group(),b=new Forge()
 parent.add(root);root.add(edition)
 edition.rotation.y=-PI*.5
 for(let k=0;k<3;k++)volume(b,k)
 stamped(edition,jacket(),.012,stack-.0006,0,.301,.438,0,-PI*.5,.48,.139)
 card(edition,b,postcard(),.0825,stack+.0016,.113,.124,.154,-.134)
 card(edition,b,bookmark(),dx+.008,stack+.01,.164,.054,.102,.133)
 knot(b);silk(edition)
 keepsake(edition,b,'Qinghai / three bound editions')
 root.position.set(464.425,1.107,-36.52)
 root.rotation.y=-.15
 return root
}
