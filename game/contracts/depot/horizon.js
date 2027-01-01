import * as T from 'three'
import {Forge,bake,both,PI,X,Z,ink,ice,iron,navy,orange,gold,white,steel,enamel,alloy,slate} from '../craft/assembly.js'
import {mount} from '../craft/optics.js'
// An adjacent quay in the instance. The same silhouettes can be seen from
// the clerestory and, once the shutter clears, through the centre of bay 04.
function quaysideCrane(b,x,z,yaw,scale){
 const q=b.at(x,0,z,yaw),r=scale
 const oxide=0xe25827,cold=0x384b66
 for(const k of both){
    for(const d of both){
       q.line([k*4.1*r,0,d*2.72*r],[k*2.72*r,11.2*r,d*2.41*r],.379*r,oxide,'paint',true)
       q.box(k*4.066*r,.93*r,d*2.72*r,1.91*r,1.416*r,1.116*r,cold,'metal')
       q.line([k*4*r,1.7*r,d*2.72*r],[k*3.561*r,5.94*r,-d*2.61*r],.146*r,oxide,'metal',true)
       q.line([k*2.917*r,10.8*r,d*2.35*r],[0,18.63*r,d*2*r],.243*r,oxide,'paint',true)
       q.line([0,18.56*r,d*1.94*r],[(k<0?-9.57:12.61)*r,12.06*r,d*1.967*r],.072*r,cold)
    }
    q.box(1.71*r,11.86*r,k*2.056*r,26.64*r,1.333*r,.461*r,oxide,'paint')
    q.box(1.71*r,11.062*r,k*2.05*r,26.68*r,.229*r,.539*r,cold,'metal')
    q.box(1.71*r,12.643*r,k*2.05*r,26.67*r,.242*r,.579*r,white,'metal')
    for(let j=-3;j<=4;j++){
      q.box(j*3*r,11.8*r,k*2.365*r,1.1*r,.123*r,.11*r,0xccffff,'led')
      q.box(j*3*r,11.89*r,0,.23*r,.493*r,4.024*r,cold,'metal')
    }
 }
 q.box(0,18.62*r,0,1.044*r,.591*r,4.894*r,white,'metal')
 q.cylinder(0,19.215*r,0,.124*r,.649*r,0xff3621,'neon')
 q.box(5.711*r,10.228*r,0,2.85*r,1.93*r,3.924*r,enamel,'paint')
 q.box(5.779*r,10.28*r,0,2.83*r,.861*r,3.951*r,0x17516c,'screen')
 q.box(-8.526*r,10.586*r,0,3.986*r,1.378*r,3.79*r,navy,'metal')
 for(const k of both)for(const d of both)q.cylinder((5.124+k*.424)*r,7.243*r,d*.708*r,.048*r,4.527*r,cold,'rubber')
 q.box(5.16*r,4.829*r,0,2.57*r,.62*r,2.48*r,gold,'metal')
}
function bays(b){
 for(const s of both){
   for(let u=0;u<(s<0?2:3);u++){
     const p=b.at(s*(7.631+2.67*u),0,21.885,s*.071)
     const count=u===0?1:(s===1||u%2===0?3:2)
     for(let j=0;j<count;j++){
       const y=1.141+2.261*j
       const c=[0x386b97,0xf47939,0xe3d9bb,0x2e8796,0x46577e][(j+2*u+(s>0?1:0))%5]
       p.box(0,y,0,2.5,2.239,8.138,c,'metal')
       for(const d of both){
          for(let k=0;k<21;k++)p.box(1.266*d,y,-3.883+.385*k,.058,1.999,.135,c,'metal')
          for(const dx of [.351,.933])p.cylinder(d*dx,y,-4.131,.038,2.19,alloy,'alloy')
          for(const dy of both){
             p.box(0,y+dy*1.043,0,2.607,.119,8.319,steel,'metal')
             p.box(1.173*d,y+dy*.973,-4.18,.172,.205,.086,ink,'rubber')
          }
       }
       p.box(.53,y+.487,-4.096,.713,.271,.042,white,'label')
       p.box(.53,y+.487,-4.122,.59,.084,.033,iron,'metal')
     }
   }
   for(let k=0;k<6;k++){
      const x=s*(2.62+.364*k)
      b.box(x,.012,18.992,.17,.02,2.213,k%2?iron:gold,'paint',0,[0,s*.36,0])
   }
   b.cylinder(4.337*s,.49,21.912,.131,.984,iron,'metal')
   for(let j=0;j<2;j++)b.cylinder(4.337*s,.919-.407*j,21.912,.139,.158,gold,'paint')
   for(const y of [.56,1.016])b.cylinder(3.591*s,y,28.829,.041,7.161,iron,'metal',X)
   for(let k=0;k<=4;k++)b.cylinder(s*(.015+k*1.78),.545,28.83,.044,1.11,gold,'metal')
 }
 b.box(0,-.313,23.896,43,.611,16.335,slate,'stone')
 for(let j=-3;j<=3;j++){
   b.box(j*2.411,.0032,23.603,.03,.022,16.019,iron,'rubber')
   b.box(0,.0032,23.672+j*2.41,18,.021,.031,iron,'rubber')
 }
 for(const k of both){
    b.box(2.426*k,.011,22.406,.119,.021,12.94,enamel,'paint')
    b.box(2.631*k,.013,22.406,.051,.022,12.94,gold,'paint')
 }
 for(let j=0;j<3;j++)for(const d of both){
    const a=1.63*j
    b.line([0,-.019,20.591+a],[1.042*d,-.019,19.923+a],.033,white,'paint',true)
 }
}
function coastalFreighter(b){
 const q=b.at(3.58,-.89,39.481,-.073)
 // Taper both sides of the bow into the waterline.
 const section=[[-6,1.71],[-5.567,.1],[4.89,.1],[6.377,2.368],[4.658,1.969]]
 for(const s of both){
       const p=section.map(([x,y])=>[x,y,s*(x>5?.621:1.216)])
       for(let k=1;k<4;k++)q.face([p[0],p[k],p[k+1]],0x233f5c,'paint')
       q.line(p[0],p[4],.062,enamel,'metal',true)
       q.line(p[4],p[3],.069,enamel,'metal',true)
       q.line([-5.745,.71,1.229*s],[5.32,.71,1.229*s],.154,0xda4521,'paint',true)
       for(let i=0;i<5;i++)q.cylinder(3.953-i*.831,1.323,s*1.226,.071,.037,ice,'led',Z,1,10)
 }
 q.box(-.472,1.711,0,10.124,.203,2.404,iron,'metal')
 q.box(-5.946,.931,0,.125,1.553,2.423,navy,'metal')
 q.box(-3.834,2.749,0,2.726,2.262,2.196,white,'paint')
 q.box(-3.721,3.959,0,2.859,1.181,2.554,enamel,'paint')
 q.box(-3.719,4.461,0,3.095,.219,2.748,orange,'paint')
 q.box(-3.665,4.692,0,2.402,.232,2.257,white,'metal')
 for(let j=0;j<5;j++)q.box(-4.717+j*.517,3.999,-1.283,.447,.477,.077,0x163758,'screen')
 for(let k=0;k<4;k++){
    q.box(-4.642+k*.526,2.859,-1.112,.291,.371,.049,0x255270,'screen')
    q.box(-4.617+k*.818,3.424,-1.189,.049,.627,.044,steel,'metal')
 }
 q.cylinder(-3.891,5.532,0,.044,1.817,steel,'metal')
 for(const y of [5.466,6.184])q.cylinder(-3.891,y,0,.041,1.404,steel,'metal',X)
 q.box(-3.311,6.057,0,.623,.35,.031,orange,'paint')
 q.cylinder(-3.894,6.456,0,.091,.145,0xff510f,'neon')
 for(const d of both){
    q.cylinder(-.181,2.377,d*1.179,.027,5.287,steel,'metal',X)
    for(let j=0;j<7;j++)q.cylinder(-2.565+j*.818,2.073,d*1.181,.029,.649,alloy,'metal')
    for(let j=0;j<3;j++)q.ring(-2.276+j*2.456,1.406,d*1.301,.262,.092,ink,'rubber')
 }
 q.box(-.741,2.503,0,2.158,1.416,1.911,0x377599,'metal')
 q.box(1.669,2.503,0,2.411,1.416,1.915,0xe26b29,'metal')
 for(let k=0;k<16;k++)q.box(-1.738+k*.287,2.531,-.956,.071,1.29,.066,k<8?0x2e6588:0xc45721,'metal')
 q.cylinder(4.123,3.512,0,.041,3.384,white,'metal')
 q.line([4.123,5.13,0],[5.786,2.334,0],.021,ink)
 q.line([4.123,5.13,0],[2.754,3.041,0],.021,ink)
}
function harbour(b){
 b.box(-19.2,-.721,4.64,24.477,1.287,47.692,0x596478,'stone')
 b.box(-7.919,-.623,62,38.77,1.228,27.13,slate,'stone')
 b.box(35.91,-.527,62.74,36.843,1.021,61,slate,'stone')
 for(let k=0;k<18;k++){
    const x=-92+k*10.91
    const y=5.167+7.711*(.5+.5*Math.cos(k*6.97))+4.253*(.5+.5*Math.sin(k*16.53))
    const c=[0x6692a3,0x718c9e,0x87a4ac][k%3]
    const q=b.at(x,0,105+Math.sin(k*9.7)*12.61,k*.615)
    q.box(0,y*.5,0,9.952,y+4,10.147,c,'paint')
    for(let i=0;i<3;i++)q.box(0,y-i*1.938,0,10.053,.647,10.261,0x426682,'screen')
    q.box(0,y+2.53,0,7.01,1.486,9.129,c,'paint')
    if(k%2===1){
       for(const side of both)for(let j=-1;j<=1;j++)q.box(j*3.906,y*.5,5.045*side,.186,y+3.886,.309,0x9fafb5,'metal')
       q.box(0,y+3.837,0,4.8,2.061,5.1,0x759ba8,'metal')
    }
    if(k%3===1){
       q.cylinder(0,y+5.157,0,.189,5.414,steel,'metal')
       q.cylinder(0,y+7.853,0,.27,.36,0xff6742,'neon')
    }
 }
 for(let j=0;j<3;j++){
    const q=b.at(-56-j*4.167,0,j*26-29,.227)
    q.box(0,5.741,0,17,13.293+j*2.546,20,0x788e9e,'paint')
    for(let h=0;h<4;h++)q.box(0,4.125+h*2.6,0,17.23,.821,20.121,0x415979,'screen')
 }
 // A second, irregular headland behind the estuary.
 for(let j=0;j<23;j++){
    const phi=-2.36+.153*j
    const y=23.+13.51*Math.sin(16.81*phi)+8.41*Math.sin(31.4*phi)
    b.ball(185*Math.sin(phi),-.62,185*Math.cos(phi),83.3,y*2.,91.41,0x5b9299,'plant')
 }
}
const water=/* wgsl */`
 fn architecture(i:SurfaceIn)->Surface{
   var s=newSurface(i);
   let p=i.world.xz;
   let u=p.x*.74+sin(p.y*.153);
   let t=frame.clock.x;
   let q=p.y*5.2+sin(u+t*.71)*2.+cos(p.x*.31-t*.742);
   let slope=cos(q+t*1.36)+sin(p.y*.97+u+t*.629);
   let sea=mix(vec3f(.008,.114,.197),vec3f(.029,.213,.317),slope*.28+.5);
   s.albedo=sea;
   s.roughness=.214;
   s.normal=normalize(vec3f(.042*cos(u+t),1.,.114*slope));
   s.emission=sea*.29*(1.-frame.clock.y);
   return s;
 }`
export function port(scene){
 const b=new Forge()
 bays(b);harbour(b);coastalFreighter(b)
 quaysideCrane(b,-10.82,56.732,.086,1.03)
 quaysideCrane(b,24.611,62.62,-.161,1.372)
 quaysideCrane(b,-22.492,1.85,PI*.451,.897)
 bake(scene,b,'Harbour / opposite wharf',false)
 const bay=new T.MeshStandardMaterial()
 bay.userData.bxEstuarySurface={id:'depot.inlet',wgsl:water}
 const m=mount(scene,new T.PlaneGeometry(360,360),bay,0,-.873,0)
 m.rotation.x=-PI*.5
}
