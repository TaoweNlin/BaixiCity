import * as T from 'three'
import {layer} from '../tps/muzzle.js'
import {volumeBatch,impulseLights} from '../tps/fx-mesh.js'
import {V,seed,tau} from '../fleet/zhuxi/rays.js'
import {cloud,makeBurst} from './blast/index.js'
import {actorContact,duration} from './contact-fx.js'
const red=new T.Color(1,.037,.014),gold=new T.Color(1,.39,.046),white=new T.Color(1,.91,.7)
const blue=new T.Color(.13,.75,1),grey=new T.Color(.21,.17,.148),sand=new T.Color(.458,.195,.058)
const up=V(0,1,0)
export function makeFeedback(scene,city,cam){
 const group=new T.Group()
 group.name='断讯泊位 / 弹道与爆燃'
 scene.add(group)
 const glow=volumeBatch(group,true,594),flakes=volumeBatch(group,false,228)
 const explosions=layer(group,new T.BoxGeometry(2,2,2),false,77,{id:'pier071.fire',title:'断潮 · 热爆云',wgsl:cloud})
 const l=impulseLights()
 const sub=[],emit=(p,c,power,r)=>l.emit(p,c,power,r)
 const p=V(),q=V(),d=V(),u=V(),v=V(),tip=V()
 let t=0,k=0
 function add(at,kind,life,n=up){
    const obj={key:++k*319,pos:at.clone(),n:V().copy(n),kind,life,age:0}
    if(sub.length>72)sub.shift()
    sub.push(obj)
    return obj
 }
 const burst=makeBurst({explosions,glow,flakes,emit,cam})
 const strike=actorContact(glow,flakes,emit,cam)
 function contact(o){
    const phase=o.age/o.life,at=o.pos
    if(o.kind==='actor'){strike(o);return}
    const n=o.n
    const wooden=o.kind==='wood',soft=o.kind==='stone'||o.kind==='fabric'||wooden
    for(let j=0;j<(soft?8:14);j++){
     const i=o.key+j*11,a=2.4*j
     d.set(Math.cos(a),.28+seed(i+1),Math.sin(a)).addScaledVector(n,.97)
     d.normalize().multiplyScalar(.81+seed(i+12)*3.4)
     const step=o.age+.014
     p.copy(at).addScaledVector(d,step);p.y-=5.8*step*step
     if(p.y<.318)continue
     q.copy(p).addScaledVector(d,(1-phase)*.047)
     if(!soft)glow.prism(q,p,.011,.0003,j%3?gold:white,3.59*(1-phase),.08)
     else flakes.prism(q,p,.026*(1-phase),.011,wooden?sand:grey,.19,.91,.54,a+7*step)
    }
 }
 function start(dt,clock){
  group.visible=true;glow.begin();flakes.begin();l.reset()
  t=clock
  for(let i=sub.length-1;i>=0;i--){
   const o=sub[i];o.age+=dt
   if(o.age>o.life){sub.splice(i,1);continue}
   if(o.kind==='barrel'||o.kind==='mortar')burst(o)
   else contact(o)
  }
 }
 function finish(){
  glow.end(cam.position);flakes.end(cam.position)
  explosions.finish()
  city.raidEmitters=l.bank
 }
 function clear(){
  group.visible=false;city.raidEmitters=null;sub.length=0
  glow.begin();flakes.begin();glow.end(cam.position);flakes.end(cam.position)
  explosions.finish();l.reset()
 }
 function blast(p,kind){add(p,kind,kind==='barrel'?1.67:1.04)}
 function impact(p,n,kind,info){
   if(kind!=='actor'){add(p,kind,kind==='metal'?.232:.287,n);return}
   const o=add(p,kind,duration(info.kind),n)
   o.signal=info.kind;o.head=info.part==='head';o.n.normalize()
   // Both the flash and the impact are visible on the first submitted frame.
   strike(o)
 }
 function enemyFlash(p,kind){emit(p,kind==='rail'?red:gold,kind==='rail'?21:4.72,2.38)}
 function streak(a,b,kind,alpha){
   const bolt=kind==='rail',w=bolt?.039:kind==='rotor'?.016:.012
   glow.prism(b,a,w,.0007,bolt?red:gold,alpha*3.82,.09,.87,1.86)
   if(bolt){
    tip.lerpVectors(a,b,.34)
    glow.prism(b,tip,w*.47,.001,white,alpha*3.82,.097)
   }
 }
 function warning(at,f,radius){
   const n=47
   for(let i=0;i<n;i++){
     const a=i*tau/n,b=a+tau*.942/n
     for(let j=0;j<2;j++){
       const r=(j?radius*(1-f):radius)
       p.copy(at);p.y=.363;p.x+=Math.cos(a)*r;p.z+=Math.sin(a)*r
       q.copy(at);q.y=.363;q.x+=Math.cos(b)*r;q.z+=Math.sin(b)*r
       glow.prism(p,q,j?.019:.055,j?.018:.053,j?gold:red,1.61+f*1.03,1,.51,0,up)
     }
   }
   for(let i=0;i<5;i++){
    const phi=tau*i/5+t*.69
    p.set(at.x+radius*Math.cos(phi),.35,at.z+radius*Math.sin(phi))
    q.copy(p);q.y+=.24+.07*Math.sin(t*8)
    glow.prism(p,q,.039,.002,red,1.67,.093)
   }
   emit(at,red,4.66*f,3.44)
 }
 function beam(a,b,f){
   glow.prism(a,b,.013+f*.017,.013+f*.017,red,.78+f*1.35,.88)
   emit(a,red,10.51*f,1.61)
   for(let j=0;j<6;j++){
    const at=(j+(t*3)%1)/6
    p.lerpVectors(a,b,at)
    q.lerpVectors(a,b,Math.min(1,at+.024))
    glow.prism(p,q,.016,.031,white,1.15*f,.58)
   }
 }
 function deploy(a,b,f){
   const progress=Math.min(1,Math.max(0,(f-.09)/.91))
   const pulse=.5+.5*Math.sin(27*t)
   if(progress<=0)return
   // Five intermittent ranging marks tighten into an amber line.
   // The far endpoint has already been clipped at the first solid.
   const length=Math.min(1,a.distanceTo(b)*.21)
   d.subVectors(b,a).cross(up).normalize()
   const gap=length*(.033+.384*(1-progress))
   for(const sign of [-1,1]){
     for(let i=0;i<7;i++){
       const u=(i+t*4.1%1)/7,v=Math.min(.996,u+.047+.064*progress)
       if(u>=v)continue
       p.lerpVectors(a,b,u).addScaledVector(d,sign*gap*u)
       q.lerpVectors(a,b,v).addScaledVector(d,sign*gap*v)
       glow.prism(p,q,.009,.012,gold,progress*(1.43+.7*pulse),.73)
     }
   }
   emit(a,gold,progress*(1.7+1.06*pulse),.83)
 }
 clear()
 return {start,finish,clear,blast,impact,enemyFlash,streak,warning,beam,deploy,group}
}
