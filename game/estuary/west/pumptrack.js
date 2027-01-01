import {curves,spine,quarterPipe,quarterPipeYaw,preparePark} from './playfield.js'
import {Build} from '../../library/kit.js'
import {drawing} from '../plan.js'
import {normalize} from '../shell.js'
import {Panels,ellipse,bar,pi,tau,signs,samples,lineRun,white,pale,silver,steel,carbon,
       deep,ink,aqua,turquoise,blue,lemon,orange,rose,foam,porcelain,honey} from './envelope.js'
import {badge,board} from './art.js'
import {stadiumLight} from './ballpark.js'

const cool=0xa7c5d4,sky=0x72cfed,warm=0xff9845,apron=0xb9ccc9,night=0x1f4679
const mix=(a,b,t)=>a+(b-a)*t
function pump(g,lod,loop,col){
 const frame=spine(loop)
 const n=(loop.length-1)*(lod===2?2:lod?5:9)
 const rows=Array.from({length:n+1},(_,j)=>frame(j/n))
 const rolling=g.mat('paint'),wall=g.mat('stone')
 const skin=(lo,hi,h,tint,m)=>{
   rolling.grid(n,m,(u,v)=>rows[Math.round(u*n)](mix(hi,lo,v),h),tint)
 }
 if(lod===2)skin(-1,1,0,cool,3)
 else{
    // Shared side-band vertices follow the steep banking without paint
    // sinking beneath a coarser tessellation on the middle-distance mesh.
    skin(-1,-.935,0,col,1);skin(.935,1,0,col,1)
    skin(-.935,-.883,0,white,1);skin(.883,.935,0,white,1)
    skin(-.883,.883,0,cool,lod?3:8)
 }
 for(const side of signs){

    for(let j=0;j<n;j++){
       const a=rows[j](side),b=rows[j+1](side)
       const p=[a[0],.037,a[2]],q=[b[0],.037,b[2]]
       if(side>0)wall.face(p,q,b,a,col)
       else wall.face(q,p,a,b,col)
       if(!lod){
         bar(g.b,a,b,.035,white)
         if(j%2===0){
            const u=rows[j](side*.667,.032),v=rows[j+1](side*.667,.032)
            bar(g.b,u,v,.014,night,'paint')
         }
       }
    }
 }
 // Leave the run-outs clear. Only the outside face of the raised berm
 // produces a horizontal contact; its riding profile comes from playfield.
 const count=(loop.length-1)*5
 for(let i=0;i<count;i++)for(const side of signs){
   const p=frame(i/count)(side),q=frame((i+1)/count)(side)
   const x=q[0]-p[0],z=q[2]-p[2],h=Math.min(p[1],q[1])-.173
   if(h>.164)g.b.solid((p[0]+q[0])*.5,(p[2]+q[2])*.5,Math.hypot(x,z)+.038,.082,h,0,'ramp',Math.atan2(-z,x))
 }
}

function ellipseField(b,lod){
 const g=new Panels(b),n=lod===2?44:80
 const ellipseAt=(a,c)=>ellipse(-702,-219,a,c,n,-pi/20)
 const outer=ellipseAt(35.199,21.11),inside=ellipseAt(33.81,19.68)
 g.cap(outer,.037,apron,'stone')
 g.sweep(outer,.053,inside,.053,0x2789b4,'paint')
 g.sweep(ellipseAt(34.31,20.102),.064,ellipseAt(34.15,19.951),.064,pale,'paint')
 const round=ellipseAt(32.947,18.873)
 const rim=g.mat('paint')
 for(let j=0;j<n;j++){
    if(j%5===0)continue
    const k=(j+1)%n,A=round[j],B=round[k],C=inside[k],D=inside[j]
    const lift=([x,z])=>[x,.073,z]
    rim.face(lift(D),lift(C),lift(B),lift(A),j%5===4?lemon:turquoise)
 }
 g.close()
}
export function pumpWay(b,lod){
 ellipseField(b,lod)
 const g=new Panels(b)
 for(const [index,path]of curves.entries())pump(g,lod,path,[aqua,blue,orange,deep][index])
 g.close()
}

function curl(b,lod){
 const g=new Panels(b),skin=g.mat('paint'),n=lod===2?9:lod?21:39
 const curve=quarterPipe
 skin.grid(n,4,curve,sky)
 if(lod!==2){
    for(const v of [0,1])for(let i=0;i<n;i++){
       const a=i/n,c=(i+1)/n
       bar(b,curve(a,v,.021),curve(c,v,.021),.041,white)
    }
    for(let i=0;i<5;i++){
       const a=(i+2)/11,b=(i+2.25)/11
       skin.grid(1,4,(u,v)=>curve(mix(a,b,u),v,.036),i%2?white:lemon)
    }
 }
 for(const v of [0,1])for(let i=0;i<n;i++){
    const a=v?(i+1)/n:i/n,c=v?i/n:(i+1)/n
    const p=curve(a,v),q=curve(c,v)
    skin.face([p[0],.028,p[2]],[q[0],.028,q[2]],q,p,i%4===1?0xff733e:orange)
 }
 for(let i=0;i<4;i++){
    const p=curve(1,i/4),q=curve(1,(i+1)/4)
    skin.face([p[0],.03,p[2]],[q[0],.03,q[2]],q,p,deep)
 }
 b.box(5.301,1.021,0,.141,2.004,4.803,deep,'paint')
 b.rod(5.348,2.296,0,.075,4.876,pale,'metal',pi/2)
 if(lod<2){
   const t=b.at(5.422,1.489,0,pi*.5)
   badge(t,'skate',0,0,.027,3.997,.932,white)
 }
 for(let i=0;i<18;i++){
   const [x,y,z]=curve((i+.5)/18,.5)
   if(y>.273)for(const s of signs)b.solid(x,s*2.412,.601,.079,y-.108,0,'ramp')
 }
 b.solid(5.381,0,.091,4.837,2.163,0,'ramp')
 g.close()
}

export function corner(b,item,lod){
 if(item.name==='卷浪跳台')curl(b.at(item.x,0,item.z,quarterPipeYaw),lod)
 else return false
 return true
}

export function westernPark(b,lod){
 const r=drawing.spaces.find(q=>q.name==='白帆滑板公园')
 const g=new Panels(b),outer=normalize(r.outline)
 const loop=k=>outer.map(([x,z])=>[mix(r.x,x,k),mix(r.z,z,k)])
 g.cap(outer,.035,0x8bb8c5,'stone')
 g.sweep(loop(.989),.047,loop(.922),.047,deep)
 g.sweep(loop(.918),.054,loop(.899),.054,0xffbd37)
 g.sweep(loop(.879),.053,loop(.866),.053,white)
 // Two low concrete grinding edges and a rest spot face the back of
 // the bowl. This keeps the entry promenade on the east unobstructed.
 for(const [x,z,w,a] of [[-789.71,-43.149,8.431,-1.437],[-763.28,-45.173,9.75,-1.328]]){
    const t=b.at(x,0,z,a)
    t.solid(0,0,w,.589,.436,0,'bench')
    t.box(0,.231,0,w,.441,.606,white,'concrete')
    t.box(0,.449,0,w,.056,.649,orange,'paint')
    if(lod<2){
       t.rod(0,.476,.33,.038,w,steel,'metal',0,pi*.5)
       for(const side of signs)t.box(side*w*.416,.289,0,.221,.292,.613,deep,'paint')
    }
 }
 stadiumLight(b.at(-783.02,0,-84.55,.337),lod,deep,7.358)
 stadiumLight(b.at(-762.16,0,-31.28,-2.49),lod,turquoise,7.358)
 const display=b.at(-778.23,0,-87.47,-.217)
 display.solid(0,0,4.972,.43,3.317,0,'scoreboard')
 for(const j of signs){
    display.box(j*2.312,1.607,0,.156,3.196,.158,deep,'paint')
    const frame=display.at(0,0,0,j>0?0:pi)
    if(lod===2)frame.box(0,2.491,.124,4.872,1.431,.145,blue,'paint')
    else badge(frame,'skate',0,2.594,.145,4.713,1.087,white)
 }
 g.close()
}

export function concrete(town){
 preparePark()
 for(const [id,x,z,r,fn]of [['pump',-702,-219,37,pumpWay],['skate',-776,-59,43,westernPark]]){
   const make=lod=>{
      const b=new Build()
      fn(b,lod)
      return b.finish({name:'白帆 · 轮滑 '+id+' / '+lod})
   }
   town.store(town.cells.add({id:'baifan.skate.'+id,x,z,y:1.513,radius:r,reach:472,high:62,mid:155,base:2,make}))
 }
}

