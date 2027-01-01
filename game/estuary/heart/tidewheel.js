// A tidal chronometer with eight folded vanes. Sunlight warms one
// passage of the rim at a time; the actual clock stays on the customs
// tower. The circumferential display and the jets share scene time.
import {Walk,P,T,sin,cos,lerp,oval,point,plus,pearl,satin,lit,white,navy,aqua,tube,paint} from './form.js'
import {stellarEnamel} from '../../shops/research/fountain/material.js'
import {Water,basin,fill,surface} from './hydraulics.js'

const sun=0xffbd4e,sea=0x0d9fba,reef=0x07577e
const hubY=4.147,upper=1.269
const track=paint('Tide arc',.213,.291)
track.userData.bxEstuarySurface={id:'estuary.heart.tidearc',textures:[],wgsl:/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let u=i.uv.x;
 let theta=u*6.28318530718;
 let time=frame.clock.x;
 let drift=cos(theta-.47*time);
 let rise=pow(.5+.5*drift,9.);
 let mark=abs(fract(u*48.)-.5);
 let trace=1.-smoothstep(.12,.17+.48*fwidth(u*48.),mark);
 let fill=mix(vec3f(.04,.78,.97),vec3f(.982,.27,.05),rise);
 s.albedo=vec3f(.019,.097,.145);
 s.emission=fill*(.248+.447*rise+(.971+rise)*trace)*(.918+.78*frame.clock.y);
 return s;
}`}

const tilt=.183
const pose=(x,y,d)=>[x,hubY+y*cos(tilt)-d*sin(tilt),y*sin(tilt)+d*cos(tilt)]
const rim=(a,r,d)=>pose(cos(a)*r,sin(a)*r,d)
function ring(m,n,rows){
 for(let j=1;j<rows.length;j++){
   const [r,z]=rows[j-1],[R,Z,color,mat=pearl]=rows[j]
   const g=m.page(mat)
   for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n
      g.quad(rim(T*u,r,z),rim(T*v,r,z),rim(T*v,R,Z),rim(T*u,R,Z),color,
        [[u,0],[v,0],[v,1],[u,1]])
   }
 }
}
function vanes(m,k){
 const {lod}=m
 const g=m.page(),body=m.page(satin)
 const profile=(u,v,h=0)=>{
    const reach=.618+u*1.963
    const curl=.526*u+.114*sin(P*u)
    const width=.118+.143*sin(P*u)
    const a=k*T/8+curl+v*width
    return rim(a,reach,h+v*.33*sin(P*u)+.12*cos(P*u))
 }
 const n=[9,5,2][lod],layers=lod===0?3:1
 for(let i=0;i<n;i++){
   const u=i/n,v=(i+1)/n
   for(let j=0;j<layers;j++){
     const a=-1+2*j/layers,b=-1+2*(j+1)/layers
     const color=k%2?j===2?0x6be5e0:sea:j===2?0xffea9a:white
     g.quad(profile(u,a,.066),profile(v,a,.066),profile(v,b,.066),profile(u,b,.066),color)
     g.quad(profile(u,b,-.066),profile(v,b,-.066),profile(v,a,-.066),profile(u,a,-.066),k%2?white:sea)
   }
   if(lod<2){
     body.quad(profile(u,-1,-.066),profile(v,-1,-.066),profile(v,-1,.066),profile(u,-1,.066),0xd2a875)
     body.quad(profile(v,1,-.066),profile(u,1,-.066),profile(u,1,.066),profile(v,1,.066),0x9bc3d8)
     if(!lod)m.pipe(profile(u,.995,.06),profile(v,.995,.06),.039,sun,satin,5)
   }
 }
}
function wheel(m){
 const {b,lod}=m
 const n=[64,39,22][lod]
 if(lod===2){
   ring(m,n,[[2.584,-.216],[2.973,-.216,white],[2.973,.216,white],[2.584,.216,sun],[2.584,-.216,reef]])
 }else{
   ring(m,n,[[2.504,-.254],[2.593,-.303,sun,satin],[2.862,-.303,white,track],
       [2.977,-.223,white],[2.977,.223,white],[2.862,.303,white],
       [2.581,.303,white,track],[2.504,.258,sun,satin],[2.504,-.254,reef,satin]])
   ring(m,Math.ceil(n*.69),[[.539,-.439],[.801,-.368,sun,satin],[.846,-.19,white],
       [.846,.19,sea],[.801,.368,white],[.539,.439,sun,satin]])
   if(!lod)for(let j=0;j<48;j++){
      const a=T*j/48
      for(const side of [-1,1]){
         const radius=j%4===0?.057:.031
         m.pipe(rim(a,2.871,side*.296),rim(a,2.969,side*.243),radius,0xffdb6b,satin,5)
      }
   }
 }
 for(let j=0;j<8;j++)vanes(m,j)
 b.put(lod===2?'globe':'ball',0,hubY,0,1.34,1.34,1.34,white,stellarEnamel())
 for(const k of [-1,1]){
    const a=[k*1.939,upper-.223,.0],v=pose(k*2.927,-.041,0)
    m.pipe(a,v,.231,white,pearl,lod===0?8:4,.114)
    if(lod<2){
      m.pipe([k*1.136,upper-.056,.674],pose(k*2.472,-1.279,.072),.158,sea,pearl,6,.098)
      const boss=pose(k*2.731,0,-.296)
      m.pipe(boss,pose(k*2.731,0,.307),.134,0xe3ba7c,satin,7,.137,true)
    }
 }
 b.solid(0,0,5.417,1.37,4.189,1.508,'tide.rotor')
 b.solid(0,.327,4.173,1.069,1.417,5.688,'tide.crown')
}
function upperBowl(m,water){
 const {b,lod}=m
 const rim=new Walk(oval(0,0,2.892,2.892,[56,36,21][lod]))
 const outside=m.page()
 rim.profile(outside,[[-.891,.091],[-.717,.852,reef],[-.145,1.103,white],[0,1.237,white]])
 b.solid(0,0,4.113,4.111,1.241,.02,'tide.basin')
 if(lod===2){m.cap(rim.loop,1.236,sea);return}
 rim.panel(m.page(satin),.009,1.156,.059,sun)
 rim.panel(m.page(tube),-.477,.956,.056,aqua)
 fill(m,rim.offset(-.162),1.081,'bed')
 fill(m,rim.loop,upper)
 for(let j=0;j<6;j++){
    const theta=T*(j+.547)/6
    const fall=(u,v)=>{
       const a=theta+.658*(u-.5)
       const r=2.887+.866*v+.043*sin(4*P*u)*v*v
       return [r*cos(a),upper-(upper-surface)*v*v,r*sin(a)]
    }
    water.sheet(fall,lod?8:17,lod?6:13,j*.146)
 }
}
export function tidewheel(m,w){
 const {b,lod}=m
 basin(m,w,9.5,9.5,true)
 const water=new Water(m,189761)
 upperBowl(m,water)
 wheel(m)
 if(lod===2)return
 for(let j=0;j<16;j++){
    const a=(j+.174)*T/16,stagger=sin(a*3-.36),high=j%2===1
    const distance=high?4.697:5.321
    const offset=high?-.162:.219
    const p=[7.528*cos(a),surface+.036,7.528*sin(a)]
    const q=[distance*cos(a+offset),surface,distance*sin(a+offset)]
    water.nozzle(p)
    water.stream(p,q,(high?1.853:1.026)+.327*stagger,high?.059:.048)
 }
}
