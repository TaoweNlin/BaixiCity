import * as T from 'three'
import {Forge,X,Z,PI,turn,both,stamped,swatch,label,ink,steel,iron,rubber,alloy,graphite} from './assembly.js'
import {tape} from './edition.js'
import {keepsake,leather} from './finish.js'
import {mount} from './optics.js'

const salt=0xffe0b3,petrol=0x146775,brass=0xefad56,bronze=0xa7612e,
  strap=0xb54a22,silver=0xb8ada4,bodyY=1.231
function tripod(b){
 const y=bodyY-.107
 b.box(0,y,.01,.141,.024,.095,ink,'metal',.0041)
 b.box(0,y-.017,.01,.129,.012,.088,silver,'alloy',.0041)
 b.cylinder(0,y-.041,0,.029,.048,silver,'metal')
 b.ball(0,y-.051,0,.078,.077,.078,iron,'metal')
 b.cylinder(0,y-.058,0,.0325,.029,ink,'metal')
 b.cylinder(0,y-.102,0,.047,.077,silver,'alloy',0,1,32)
 for(const h of [.076,.122,.139])b.cylinder(0,y-h,0,.0485,.006,h===.139?rubber:brass,'metal',0,1,32)
 b.cylinder(.055,y-.09,0,.014,.049,iron,'alloy',X)
 b.cylinder(.086,y-.09,0,.026,.031,brass,'metal',X,1,20)
 b.cylinder(.102,y-.09,0,.022,.007,alloy,'alloy',X,1,20)
 b.cylinder(0,y-.165,0,.061,.042,ink,'metal',0,1,28)
 b.cylinder(0,y-.283,0,.015,.23,steel,'metal')
 b.cylinder(0,y-.393,0,.022,.047,ink,'rubber',0,.71)
 for(let i=0;i<3;i++){
   const q=b.at(0,0,0,.212+turn*(i+.5)/3)
   for(const s of both){
      q.box(.019*s,y-.18,.063,.013,.061,.059,brass,'metal',.005)
      q.cylinder(.032*s,y-.18,.067,.014,.011,silver,'alloy',X,1,8)
   }
   const leg=(u,dz=0)=>[0,(y-.18)*(1.-u)+.024*u,.068+u*.335+dz]
   const beam=(u,v,r,color,tag='metal',dz=0)=>q.line(leg(u,dz),leg(v,dz),r,color,tag)
   beam(0,.622,.019,0x354253)
   beam(.609,.974,.014,steel,'alloy')
   beam(-.009,.071,.025,silver,'alloy')
   beam(.075,.085,.02,ink,'rubber')
   beam(.547,.603,.024,0xff7423)
   beam(.6,.636,.021,ink,'rubber')
   beam(.621,.633,.022,brass)
   beam(.552,.587,.014,bronze,'metal',.023)
   beam(.931,.961,.016,ink,'alloy')
   beam(.958,1.017,.024,rubber,'rubber')
   q.line([0,y-.367,.009],leg(.358),.006,steel,'alloy',true)
   beam(.346,.373,.022,ink)
 }
}
function controls(b){
 b.box(0,.006,0,.289,.172,.101,salt,'metal',.018)
 b.box(0,-.083,0,.272,.013,.093,salt,'metal',.005)
 b.box(0,-.093,.009,.112,.015,.069,rubber,'rubber',.004)
 b.box(0,-.099,.009,.106,.009,.066,brass,'alloy',.002)
 for(const s of both)for(let i=0;i<31;i++){
    const x=-.12+.008*i
    b.box(x,-.008+s*.052,.054,.00472,.00123,.00168,0xc5b589,'canvas')
 }
 for(let i=0;i<4;i++)b.box(-.126+.004*i,.004,.054,.0011,.069,.0021,0x0a4859,'rubber')
 b.box(0,-.008,0,.294,.119,.108,petrol,leather,.016)
 for(const k of both){
   b.box(0,-.008+.058*k,0,.294,.0048,.106,brass,'alloy',.0018)
   b.box(0,-.008+.052*k,-.054,.243,.00136,.00117,salt,'body')
   b.box(0,-.008+.052*k,.054,.243,.00136,.00117,salt,'body')
   b.cylinder(k*.149,.052,0,.009,.014,brass,'alloy',X)
   b.ring(.154*k,.036,0,.016,.0034,silver,'alloy',0,20)
   b.box(.166*k,.017,0,.019,.031,.034,bronze,leather,.004)
   b.cylinder(k*.166,.018,.018,.004,.004,brass,'alloy',Z)
   b.box(.051*k,.09,-.013,.036,.005,.029,silver,'metal')
 }
 // Angled highlights on viewfinder, flash and meter.
 b.box(.103,.069,.05,.062,.036,.012,silver,'metal',.0031)
 b.box(.103,.069,.057,.052,.029,.005,rubber,'rubber',.0016)
 b.box(.103,.069,.061,.037,.022,.004,0x163553,'screen')
 b.box(.106,.073,.064,.019,.008,.0012,0x78dbf4,'led')
 b.cylinder(-.079,.068,.051,.011,.005,bronze,'metal',Z)
 b.cylinder(-.079,.068,.055,.004,.004,alloy,'alloy',Z)
 b.cylinder(-.079,.068,.054,.007,.003,brass,'alloy',Z)
 for(const x of [-.112,-.048,.112]){
    const shutter=x<-.09,r=shutter?.021:.025
    b.cylinder(x,.091,0,r+.003,.007,steel,'alloy',0,1,28)
    b.cylinder(x,.101,0,r,.016,shutter?brass:silver,'alloy',0,1,32)
    for(let j=0;j<25;j++){
       const a=j*turn/25
       b.box(x+Math.sin(a)*r,.101,Math.cos(a)*r,.00185,.013,.00176,iron,'metal',0,a)
    }
    if(shutter)b.cylinder(x,.114,0,.016,.013,0xe84924,'paint',0,.9,24)
    else b.ring(x,.109,0,r-.004,.0013,brass,'metal',[PI*.5,0,0])
 }
 b.box(0,.088,0,.049,.012,.046,steel,'metal',.003)
 b.box(0,.094,0,.025,.004,.039,ink,'rubber')
 b.box(.07,.068,-.054,.068,.039,.024,rubber,'rubber',.007)
 b.box(.07,.068,-.067,.053,.031,.006,0x173051,'screen')
 b.box(.071,.07,-.07,.038,.018,.004,0x557d8d,'metal')
 b.box(.015,-.007,-.055,.162,.11,.014,ink,'metal',.006)
 b.box(.015,-.007,-.063,.145,.094,.0036,bronze,'alloy')
 b.cylinder(-.102,-.015,-.051,.025,.014,rubber,'rubber',Z,1,28)
 b.cylinder(-.102,-.015,-.06,.017,.006,brass,'alloy',Z,1,16)
 for(const x of [-.121,-.092]){
   b.cylinder(x,.027,-.056,.008,.006,silver,'metal',Z)
   b.cylinder(x,.027,-.061,.0047,.005,x<-.1?0xf76015:ink,'paint',Z)
 }
}
function lens(b,root){
 const y=.004
 b.cylinder(.022,y,.079,.078,.047,ink,'metal',Z,1,64)
 b.cylinder(.022,y,.063,.081,.013,brass,'alloy',Z,1,64)
 for(const [r,z,w,c] of [[.073,.089,.021,graphite],[.076,.101,.008,brass],[.077,.109,.017,ink],
     [.071,.122,.012,iron],[.072,.129,.006,0x101e32],[.068,.132,.004,rubber]]){
    b.cylinder(.022,y,z,r,w,c,'metal',Z,1,56)
 }
 for(let j=0;j<64;j++){
    const u=turn*j/64
    b.box(.022+.077*Math.sin(u),y+.077*Math.cos(u),.111,.0025,.0024,.011,iron,'metal',0,[0,0,-u])
 }
 for(const r of [.065,.056,.052])b.ring(.022,y,.134,r,.00124,r===.056?brass:iron,'metal',0,56,4)
 const glass=new T.MeshStandardMaterial({roughness:.111,metalness:.21})
 glass.userData.bxEstuarySurface={id:'finder.optic',wgsl:`
 fn architecture(i:SurfaceIn)->Surface{
   var s=newSurface(i);
   let view=normalize(frame.eye.xyz-i.world);
   let p=i.local.xy/.05;let r=length(p);
   let q=p+.162*vec2f(dot(view,vec3f(1.,.1,0.)),view.y);
   let iris=length(q);
   let side=.5+.5*sin(2.23*q.x-q.y*2.8);
   let tint=mix(vec3f(.063,.013,.074),vec3f(.005,.097,.132),side);
   let radial=atan2(q.y,q.x);
   let pupil=smoothstep(.458,.497,iris*cos((fract(radial*1.27324+.5)-.5)*.785398));
   let leaves=.75+.22*sin(atan2(q.y,q.x)*8.+iris*4.);
   let fres=pow(1.-clamp(dot(s.normal,view),0.,1.),3.);
   let ring=exp(-abs(iris-.598)*118.)+.63*exp(-abs(iris-.713)*76.)+.81*exp(-abs(iris-.86)*93.);
   let shade=1.-smoothstep(.568,.978,r);
   let a=p-vec2f(-.407,.423)-view.xz*.062;
   let b=p-vec2f(.24,.592)+view.xy*.211;
   let gleam=vec2f(dot(a,vec2f(.73,-.68)),dot(a,vec2f(.68,.73)));
   let facet=max(abs(gleam.x*8.47),abs(gleam.y*3.44));
   let pane=1.-smoothstep(.86,1.15,facet);
   let cutout=1.-smoothstep(.008,.029,abs(gleam.y));
   let spec=pane*(.32-cutout*.26)+.241*exp(-dot(b,b)*36.)+exp(-dot(a,a)*71.)*.22;
   s.albedo=vec3f(.002,.004,.011)+(tint*(pupil*leaves+.51*ring))*shade;
   s.emission=tint*(.51*ring+.183*pupil)+vec3f(.113,.681,.837)*(spec+.126*fres);
   return s;
 }`}
 const dome=mount(root,new T.SphereGeometry(.05,43,25),glass,.022,y,.134)
 dome.scale.z=.357
}
function belts(parent){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.712,color:strap})
 m.userData.bxEstuarySurface={id:'finder.webbing',wgsl:`
 fn architecture(i:SurfaceIn)->Surface{
   var s=newSurface(i);
   let side=abs(2.*i.uv.y-1.);
   let fine=1.-smoothstep(.002,.014,fwidth(i.uv.x));
   let thread=smoothstep(.871,.903,side)*(1.-smoothstep(.933,.96,side));
   let stitch=mix(.34,.78*step(.37,fract(121.*i.uv.x)),fine);
   s.albedo=mix(s.albedo*(1.+.055*fine*cos(i.uv.x*2530.)),vec3f(.864,.379,.097),stitch*thread);
   return s;
 }`}
 return both.map(d=>{
    const g=tape([[d*.165,.019,0,.028,.2],[d*.187,-.066,.011,.03,.358],
      [d*.187,-.182,d<0?-.019:.072,.032,.872],[d*.146,d<0?-.257:-.306,-.061,.032,.617],
      [d*.102,d<0?-.231:-.281,-.113,.03,.354],[d*.058,-.094,-.119,.029,.728],[d*.143,.011,-.018,.028,.596]],
      [0,0,1],54)
    return mount(parent,g,m)
 })
}
function playback(g,w,h){
 g.fillStyle='#19354b';g.fillRect(0,0,w,h)
 const glass=g.createLinearGradient(0,0,w,h);glass.addColorStop(0,'#4f908d');glass.addColorStop(1,'#0b283e')
 g.fillStyle=glass;g.fillRect(8,8,w-16,h-16)
 g.lineWidth=1.8;g.strokeStyle='#7ea597'
 for(let i=1;i<3;i++){
    g.beginPath();g.moveTo(i*w/3,9);g.lineTo(i*w/3,h-9)
    g.moveTo(9,i*h/3);g.lineTo(w-9,i*h/3);g.stroke()
 }
 g.strokeStyle='#ffe6a9';g.lineWidth=3.6
 g.strokeRect(w*.4,h*.36,w*.2,h*.27)
 label(g,'1 / 200    F 5.6',16,19,16,'#fff4db','left')
 label(g,'AF    03',w-16,h-17,16,'#ffdab1','right')
 dotLight(g)
}
function dotLight(g){
 g.fillStyle='#f96939';g.beginPath();g.arc(270,21,5,0,turn);g.fill()
}
export function fieldCamera(parent){
 const rig=new T.Group(),cam=new T.Group(),b=new Forge(),q=new Forge()
 parent.add(rig);rig.add(cam);cam.position.y=bodyY
 tripod(b);controls(q);lens(q,cam)
 stamped(cam,swatch(300,204,playback,'Rangefinder / back'),.015,-.007,-.065,.139,.089,PI,0,.248,.49)
 const tapePair=belts(cam)
 keepsake(rig,b,'Picture desk / legs')
 keepsake(cam,q,'Picture desk / camera')
 const adjust=(place,t,site)=>{
    const azimuth=Math.atan2(place.aim.x-place.x,place.aim.z-place.z)
    const sn=Math.sin(azimuth),cs=Math.cos(azimuth)
    const along=-.361,side=-1.139
    rig.position.set(place.x+along*sn+side*cs,site==='pages'?.046:.004,place.z+along*cs-side*sn)
    rig.rotation.y=azimuth
    cam.rotation.x=-Math.atan2(place.aim.y-bodyY,Math.hypot(place.x-place.aim.x,place.z-place.aim.z))
    cam.position.y=bodyY+.104*(Math.cos(cam.rotation.x)-1.)
    cam.position.z=.104*Math.sin(cam.rotation.x)
    tapePair[0].rotation.x=.027*Math.sin(1.94*t)
    tapePair[1].rotation.x=.044*Math.sin(2.1*t+.32)
 }
 return {rig,adjust}
}
