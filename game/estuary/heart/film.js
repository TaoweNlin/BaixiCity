// The projection is carried by the falling sheet itself. Its UVs follow
// ballistic time, so a squared fall parameter restores the correct optical
// proportions before the ripples refract the original illustration.
import {DoubleSide} from 'three'
import {NativeSurface} from '../../library/native-surface.js'
import {waterMaterial,selectFountain} from '../../shops/research/fountain/material.js'
import {drawOnce} from './ink.js'
import {P,T,sin,cos,lerp,plus,blend,pearl,satin,tube,white,aqua} from './form.js'
import {Water,basin,surface} from './hydraulics.js'

const gold=0xf0b667,indigo=0x174667,sky=0x0e98c3
function filmStock(){
 return drawOnce('Estuary / Projected sails',896,384,(g,w,h)=>{
    const ramp=g.createLinearGradient(0,0,0,384)
    ramp.addColorStop(0,'#04268a');ramp.addColorStop(.42,'#06c9ee');ramp.addColorStop(.758,'#18aedb')
    ramp.addColorStop(1,'#1c53b4')
    g.fillStyle=ramp;g.fillRect(0,0,w,h)
    const draw=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))}
    const orb=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=c;g.fill()}
    orb(357,163,132,'#ffcd15');orb(357,163,117,'#ffe336')
    draw('M0 238 L80 206 139 222 187 192 276 242 483 260 563 186 614 202 692 153 803 211 837 175 896 201 V301 H0Z','#149cb7')
    draw('M-3 249 Q127 214 317 263 Q406 289 636 235 Q819 199 901 223 V401 H-3Z','#0b46ba')
    draw('M-7 286 Q127 228 303 276 C469 308 748 202 961 268 C741 233 554 349 287 306 Q81 261 -7 318Z','#01f0e2')
    draw('M96 306 Q191 261 294 315 Q201 288 96 330Z','#ffdf54')
    draw('M424 330 Q686 243 856 301 Q741 289 424 330Z','#62fff3')
    // A three-quarter view of an orange catamaran crossing the tide.
    draw('M447 45 C432 123 348 207 292 223 L439 223Z','#ff4e21')
    draw('M431 79 Q407 165 339 212 L366 212 Q416 172 431 79Z','#fff5d4')
    draw('M455 57 Q493 162 592 212 L457 224Z','#fffced')
    draw('M466 107 Q503 182 544 202 L467 210Z','#ff9637')
    draw('M274 231 Q402 248 614 218 L562 264 L327 267Z','#fff5de')
    draw('M316 241 Q420 255 591 231 L562 248 L331 254Z','#13448b')
    draw('M423 269 Q566 273 655 241 Q611 288 423 269Z','#e3ffff')
    draw('M515 282 Q611 266 687 225 Q622 284 515 282Z','#fff')
    for(let i=0;i<6;i++){
       g.save();g.translate(146+121*i,85+24*sin(i*1.149))
       const k=.46+.321*cos(1.48*i);g.scale(k,k)
       draw('M-41 -16 Q-10 -14 0 4 Q13 -11 46 -11 Q15 -8 0 17 Q-10 -3 -41 -16Z','#fff')
       g.restore()
    }
    for(let i=0;i<64;i++)orb(83+720*(.5+.5*sin(i*45.15)),238+82*(.5+.5*cos(i*4.113)),1.2+i%4*.583,'#ecffffae')
 })
}
const phosphor=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=projectedSheet(i);
 let t=frame.clock.x;
 let v=i.uv.y;
 let u=i.uv.x;
 let p=vec2f(u,1.-v*v);
 let motion=fqField(p*vec2f(2.73,.64)+t*vec2f(.007,.236));
 let strands=fqField(p*vec2f(7.16,2.18)+t*vec2f(.012,.373));
 let ripple=(motion.rg-.5)*vec2f(.017,.038)+(strands.gr-.5)*vec2f(.008,.023);
 let floatOnSea=vec2f(.012*sin(t*.46),.021*sin(.691*t+3.*u));
 let film=textureSample(tex1,edge,p+ripple+floatOnSea).rgb;
 let falloff=smoothstep(.002,.119,min(p.x,1.-p.x))*smoothstep(.018,.183,min(p.y,1.-p.y));
 let luma=max(film.r,max(film.g,film.b));
 let focus=smoothstep(.257,.692,motion.g*.52+strands.r*.48);
 let gain=(.714+.226*focus)*falloff;
 let night=frame.clock.y;
 s.emission=mix(s.emission*.684,film*(1.87-.551*night),gain);
 s.alpha=max(s.alpha*.802,(.416+.267*luma)*gain);
 return s;
}`
let film
function veil(){
 if(film)return film
 const flow=waterMaterial('flow'),base=selectFountain(null,flow)
 const native=base.wgsl.replace('fn architecture(', 'fn projectedSheet(')
 if(native===base.wgsl)return flow
 const v=new NativeSurface({transparent:true,depthWrite:false,side:DoubleSide,vertexColors:true})
 v.name='海关 / 放映水幕'
 v.userData.skipTide=true
 v.userData.bxEstuarySurface={id:'estuary.heart.projection',textures:[...base.textures,filmStock().map],
    transparent:true,wgsl:native+phosphor}
 return film=v
}

const rail=u=>[9.76*(u-.5),3.429+1.245*sin(P*u)+.241*sin(T*u+.281),-.888+.228*cos(T*u)]
const sheet=(u,t)=>{
 const [x,y,z]=rail(u)
 return [x*(1-.041*t),y-(y-surface)*t*t,z+.911*t+.037*sin(11.57*u)*t*t]
}
function projector(m){
 const {b,lod}=m,count=[40,22,10][lod]
 const cladding=m.page(),trim=m.page(satin)
 const at=(u,y,z)=>plus(rail(u),[0,y,z])
 for(let i=0;i<count;i++){
   const s=i/count,t=(i+1)/count
   const a=at(s,.011,.214),c=at(t,.011,.214),q=at(s,.529,.214),v=at(t,.529,.214)
   const A=at(s,.011,-.264),C=at(t,.011,-.264),Q=at(s,.529,-.264),V=at(t,.529,-.264)
   cladding.quad(a,c,v,q,indigo);cladding.quad(C,A,Q,V,sky)
   cladding.quad(q,v,V,Q,white)
   trim.quad(A,C,c,a,gold)
   if(i===0)cladding.quad(A,a,q,Q,white)
   if(i===count-1)cladding.quad(c,C,V,v,white)
   if(lod===2)continue
   m.pipe(a,c,.046,gold,satin,5)
   m.pipe(q,v,.065,white,pearl,5)
   m.pipe(at(s,.022,.105),at(t,.022,.105),.041,aqua,tube,4)
   if(!lod){
     const left=lerp(s,t,.174),right=lerp(s,t,.828)
     for(const k of [.114,.364]){
       m.page(tube).quad(at(left,k,.223),at(right,k,.223),at(right,k+.089,.223),at(left,k+.089,.223),0xffe093)
     }
   }
 }
 for(let k of [-1,1]){
   const top=rail(k<0?0:1)
   const center=plus(top,[.182*k,.284,.023])
   const a=[k*5.583,.188,-.108],c=[k*4.763,.162,-1.755]
   m.pipe(a,center,.257,white,pearl,lod===0?9:5,.146)
   m.pipe(c,center,.173,indigo,satin,lod===0?8:4,.124)
   b.solid(5.104*k,-.814,1.053,1.191,3.606,.124,'projection.pier')
   if(lod<2){
      m.pipe(plus(center,[0,0,-.481]),plus(center,[0,0,.483]),.444,indigo,pearl,lod?9:18,.448,true)
      m.pipe(plus(center,[0,0,.495]),plus(center,[0,0,.559]),.348,gold,satin,15,.349,true)
      if(!lod){
         b.put('ring',center[0],center[1],center[2]+.504,.922,.922,2.58,white,'coat')
         for(let i=0;i<5;i++){
            const p=plus(center,[.223*cos(T*i/5),.226*sin(T*i/5),.562])
            m.pipe(p,plus(p,[0,0,.031]),.087,sky,satin,7,.087,true)
         }
      }
      const lamp=[3.151*k,.649,1.757]
      m.pipe([lamp[0],.156,lamp[2]],lamp,.194,white,pearl,7,.216)
      const focus=plus(lamp,[-.18*k,.175,-.17])
      m.pipe(lamp,focus,.197,indigo,satin,8,.263,true)
      m.pipe(focus,plus(focus,[-.031*k,.034,-.031]),.233,aqua,tube,8,.222,true)
   }
 }
 b.solid(0,-.866,9.725,.472,.647,3.873,'projection.crown')
}
export function cinema(m,w){
 const {lod}=m
 basin(m,w,8,4.5)
 projector(m)
 const water=new Water(m,5274)
 water.sheet(sheet,[48,26,13][lod],[18,11,6][lod],.384,veil())
 if(lod===2)return
 for(let k of [-1,1]){
   for(let i=0;i<4;i++){
      const a=[k*(2.68+i*1.097),surface+.036,2.36-i*.157]
      const b=[k*(3.294+i*.903),surface,.614-.126*i]
      water.nozzle(a)
      water.stream(a,b,.392+.122*i+.051*i*i,.047)
   }
   for(let i=0;i<2;i++){
      const a=[k*(5.375+i*.682),surface+.036,-1.626]
      const b=[k*(5.959+i*.37),surface,.706]
      water.nozzle(a)
      water.stream(a,b,1.33+.268*i,.044)
   }
 }
}
