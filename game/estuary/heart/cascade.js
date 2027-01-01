// Starfall Technology. A split core steps down towards the tram stop.
// The illuminated fins glide independently of the occupied room lights.
import {Walk,P,T,cos,sin,scale,lerp,plus,pearl,satin,white,aqua,tube,paint} from './form.js'
import {Shaft,station} from './riser.js'
import {lobby,entrance,glassrail,offset} from './concourse.js'
import {cutGlass,letters} from './retail.js'
import {foliage} from './sail.js'

const whiteBlue=0xeaf7ff,indigo=0x193963
const base=9.416
export const tails=paint('Phosphor blades',.226,.312)
tails.userData.bxEstuarySurface={id:'estuary.heart.cascade',textures:[],wgsl:/* wgsl */`
fn architecture(i: SurfaceIn)->Surface{
 var s=newSurface(i);
 let u=i.uv.x*9.;
 let lane=floor(u);
 let star=fract(lane*.8127+.714);
 let head=fract(i.uv.y+star+.121*frame.clock.x*(.76+.34*star));
 let width=fwidth(i.uv.y);
 let thin=abs(fract(u)-.5);
 let shape=1.-smoothstep(.157,.357+fwidth(u),thin);
 let gate=smoothstep(.0,.023+width,head)*(1.-smoothstep(.024,.285,head));
 let dotLamp=1.-smoothstep(.0,.026+width,abs(.051-head));
 let edge=1.-smoothstep(.036,.214,abs(fract(i.uv.y*137.)-.5));
 let detailed=1.-smoothstep(.04,.52,width*137.);
 let shade=mix(vec3f(.006,.125,.382),vec3f(.016,.314,.427),i.uv.y);
 let emission=mix(vec3f(.024,.666,.924),vec3f(.125,.958,.879),star);
 s.albedo=shade*(.814+.171*shape);
 s.emission=(shade*.491+shape*(gate*emission+.476*dotLamp))*(.954+.642*frame.clock.y)*(1.-.173*edge*detailed);
 s.roughness=.241;s.metallic=.173;
 return s;
}`}
function strips(m,tower,center,start,end,shift){
 const {lod}=m,face=m.page(tails)
 const n=lod===2?4:lod?8:16
 const w=.0154
 const row=(j,i,d=.411)=>{
   const t=j/n
   const a=center+.024*t+.008*sin(P*t)
   return tower.shape(a+w*i,lerp(start,end,t),d)
 }
 for(let i=0;i<n;i++){
   const a=row(i,-1),b=row(i,1),c=row(i+1,1),d=row(i+1,-1)
   const q=i/n+shift,v=(i+1)/n+shift
   face.quad(a,b,c,d,white,[[0,q],[1,q],[1,v],[0,v]])
   if(lod<2){
      const v=m.page(satin)
      const A=row(i,-1,-.048),B=row(i,1,-.048),D=row(i+1,-1,-.048),C=row(i+1,1,-.048)
      v.quad(A,a,d,D,indigo);v.quad(b,B,C,c,indigo)
      if(!i)v.quad(A,B,b,a,white)
      if(i===n-1)v.quad(C,D,d,c,white)
   }
   if(lod===0){
      m.pipe(a,d,.074,white,pearl,5)
      m.pipe(b,c,.074,0x93cbd4,satin,5)
   }
 }
}
function campus(m){
 const {h,b,lod}=m
 const w=new Walk(h.outline)
 const name=lobby(m,w,5.164,0x238dba,aqua,white,37.619,2.731)
 entrance(m,w,name,0,3.741,'星瀑科技',aqua,3.786)
 entrance(m,w,37.619,0,2.98,'创意中心',0xffb76b,3.688)
 cutGlass(m,w,0,5.164,base,1,1.736,0x237ea3)
 m.cap(w.loop,base,0xd1e4e3)
 const g=m.page()
 if(lod===2)w.panel(g,.094,base-.454,.454,white)
 else {
    w.profile(g,[[0,base-.506],[.61,base-.506,indigo],[.61,base,whiteBlue],[0,base,white]])
    w.panel(m.page(tube),.623,base-.419,.064,aqua)
    const q=w.base(b,name,.071,0)
    q.box(0,7.039,0,11.279,2.706,.271,indigo,'coat')
    for(let j=0;j<6;j++){
       const y=.853+.847*Math.abs(sin(.957*j))
       q.box(-4.926+j*.385,7.074,.177,.169,y,.168,j%2?0xffb525:aqua,'lit')
    }
    letters(q,'STARFALL',1.193,7.051,.261,7.497,1.21,white,.144,lod)
    if(!lod){
       const n=Math.round(w.L/1.638)
       for(let i=0;i<n;i++){
         const s=w.L*i/n
         if(Math.abs(w.delta(s,name))<5.806)continue
         w.base(b,s,.081).box(0,7.121,0,.098,3.952,.171,i%5?white:0x8cbfd9,'metal')
       }
    }
 }
 const ring=new Walk(scale(w.loop,h.x,h.z,.976,.962))
 const levels=29.623,top=33.763
 const cap=s=>top+.559*cos(T*s/ring.L+.613)
 const step={arcStep:lod?5.282:2.119}
 cutGlass(m,ring,0,levels,top,1,1.433,0x2584a9)
 const belt=(v,h,up)=>{
   if(lod===2)ring.panel(g,.245,v,h,white)
   else{
     const d=s=>up?.637+.287*cos(T*s/ring.L+.128):.97+.498*sin(T*s/ring.L)
     ring.profile(g,[[0,v],[d,v,0x6a9aaa],[d,v+h,whiteBlue],[0,v+h,white]],0,ring.L,step)
     if(!lod)ring.panel(m.page(tube),offset(d,.009),v+.101,.078,aqua,0,ring.L,step)
   }
 }
 belt(levels,.497,false)
 belt(top-.411,.411,true)
 m.cap(ring.loop,levels,0x749dbc,pearl,true)
 m.cap(ring.loop,top,white)
 if(lod===0){
   const n=41
   for(let j=0;j<n;j++){
     const u=ring.L*j/n
     ring.base(b,u,.122).box(0,(top+levels)*.5,0,.071,top-levels-.491,.081,0x94d8df,'metal')
   }
 }
}
function shaft(m,east){
 const {b,lod}=m
 const center=east?78.852:71.814
 const roof=east?59.227:51.346
 const cut=(u,y,d)=>{
   const t=(y-base)/(roof-base),taper=.429*t
   return station(u,d,center+(east?.081:-.165)*t,east?-133.633:-133.527,
      4.582-.278*t*t,13.262-taper,east?.639:.677,-.053,y)
 }
 const tower=new Shaft(m,cut,[36,24,12][lod])
 const count=east?12:10
 const color=east?0x115aaa:0x168dc4
 const clear=m.page()
 tower.skin(color,east?35:32,count,lod===2?1:lod?3:6,base,roof)
 m.cap(tower.loop(roof),roof,0xb5cdda)
 tower.band(clear,roof-.657,.199,roof,.199,white)
 tower.band(clear,roof,.199,roof,0,white)
 for(let j=1;j<count;j++){
   const y=lerp(base,roof,j/count)
   if(j%3===0)tower.band(clear,y-.343,.176,y+.056,.176,whiteBlue)
   else if(lod===0)tower.band(m.page(satin),y-.132,.049,y+.071,.049,0x60adc5)
 }
 if(lod<2){
    const start=east?-.24:.254,end=east?.24:.746
    for(let j=1;j<11;j++){
       const p=lerp(start,end,j/11)
       if(!lod||j%2===0)tower.sweep(p,.00173,base,roof-.419,.147,j%2?0x96cfdd:white,4,null,-.01,satin)
    }
 }
 const ribs=east?[-.17,-.023,.112,.201]:[.317,.39,.463,.589,.704]
 for(let j=0;j<ribs.length;j++){
   const t=ribs[j]
   const u=x=>t+.017*sin(T*x+j*1.41)
   tower.sweep(u,.00673,base,roof-.131,.581,white,lod===2?5:lod?9:18,j%2===0?aqua:null)
 }
 if(east){
    strips(m,tower,.051,base+.436,roof-.343,.0)
    strips(m,tower,-.119,base+.762,roof-1.423,.39)
 }else {
    strips(m,tower,.653,base+.617,roof-.367,.73)
 }
 const service=b.at(center,roof,-133.571,-.053)
 service.box(0,.308,0,4.549,.616,13.861,0x749eb2,'ribs')
 service.box(0,.743,0,4.711,.266,14.156,white,'coat')
 if(lod===0){
   for(let j=-2;j<=2;j++)service.box(0,.941,j*2.757,4.023,.115,2.283,0x3887ba,'glass')
   if(!east)for(let j=0;j<8;j++){
      const s=.329+j*.048
      const p=cut(s,roof,-.95)
      b.rod(p[0],roof+.236,p[2],.558,.471,white,'stone')
      foliage(m,p[0],roof+.411,p[2],1.267,.872+.234*cos(j),j+9)
   }
 }
}
export function starfall(m){
 campus(m)
 shaft(m,false)
 shaft(m,true)
}
