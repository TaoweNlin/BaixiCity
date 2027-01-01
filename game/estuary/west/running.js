import {trainers} from './playfield.js'
import {Build} from '../../library/kit.js'
import {drawing,frame} from '../plan.js'
import {Panels,signs,pi,tau,bar,samples,lineRun,pale,white,silver,porcelain,steel,deep,carbon,ink,
  blue,turquoise,aqua,foam,lemon,orange,pink,rose} from './envelope.js'
import {board,badge} from './art.js'
import {ballpark,stadiumLight} from './ballpark.js'
const flare=0xff5524,volt=0xbaf04f,ocean=0x244ea4

// Interpolate the surveyed cycle strip instead of pasting an oval over
// it. Adjacent rails, lane paint and steps use the same unit tangent.
function circuit(){
 const w=drawing.ways.find(q=>q.name==='追风慢跑圈'),q=w.points.slice(0,-1)
 const f=frame(w.points),n=q.length
 const xy=s=>{
   const t=((s%f.length)+f.length)%f.length
   let i=f.lines.findIndex(l=>t<l.s+l.len)
   if(i<0)i=0
   const line=f.lines[i],u=(t-line.s)/line.len
   const a=q[(i+n-1)%n],b=q[i],c=q[(i+1)%n],d=q[(i+2)%n]
   const curve=(j)=>b[j]+.5*u*((c[j]-a[j])+u*((2*a[j]-5*b[j]+4*c[j]-d[j])+u*(3*(b[j]-c[j])+d[j]-a[j])))
   return [curve(0),curve(1)]
 }
 const at=(s,h,r)=>{
   const [x,z]=xy(s),[a,c]=xy(s-.083),[A,C]=xy(s+.083)
   const inv=1/Math.hypot(A-a,C-c),u=(A-a)*inv,v=(C-c)*inv
   return [x-r*v,h,z+r*u,Math.atan2(u,v)]
 }
 const pos=(s,h,r)=>at(s,h,r).slice(0,3)
 const fit=(b,s,h,r,yaw=0)=>{
    const [x,y,z,a]=at(s,h,r)
    return b.at(x,y,z,yaw+a)
 }
 return {at,pos,fit,length:f.length}
}

function lines(g,lod,t){
 const paint=g.mat('paint')
 const n=lod===2?44:lod?80:148
 const trace=(from,to,off,width,h,tint)=>{
   const k=off+.5*width,m=off-.5*width
   paint.face(t.pos(from,h,k),t.pos(to,h,k),t.pos(to,h,m),t.pos(from,h,m),tint)
 }
 for(let j=0;j<n;j++){
   const a=t.length*j/n,b=t.length*(j+1)/n
   for(const side of signs){
     trace(a,b,.574*side,.072,.037,white)
     if(lod<2)trace(a,b,1.526*side,.104,.037,deep)
   }
 }
 const start=42.613
 for(const j of [0,1])for(let i=0;i<18;i++){
   const s=start+j*.171
   trace(s,s+.171,-1.469+.173*i,.173,.052,(i+j)%2?deep:white)
 }
 if(lod===2)return
 for(const s of [5.5,35,55.3,80.3,110.6,133,162.153,183.5]){
   for(const i of [-1,0,1]){
      const c=i*1.116
      const arrow=(tint,a,b)=>{
         const point=(u,v)=>t.pos(s+u,.064,c+v)
         paint.face(point(a,.344),point(b,0),point(a+.136,0),null,tint)
         paint.face(point(a+.136,0),point(b,0),point(a,-.344),null,tint)
      }
      arrow(white,0,.478)
      if(!lod)arrow(white,-.51,-.037)
   }
 }
 if(!lod)for(let j=1;j<5;j++)for(let i=0;i<3;i++){
    const a=start+1.57+j*1.864-.178*i
    trace(a,a+.107,1.134*(i-1),.877,.052,i===1?lemon:white)
 }
}

function gate(b,lod){
 for(const s of signs){
   const x=2.603*s
   b.solid(x,0,.674,1.12,5.56,0,'column')
   const foot=[x,.411,.079],elbow=[x*1.074,3.41,.016],crown=[s*1.761,5.771,0]
   b.box(x,.175,.028,.817,.349,1.247,steel,'stone')
   b.box(x,.538,0,.611,.866,1.034,deep,'paint')
   bar(b,foot,elbow,.263,white,'paint')
   bar(b,elbow,crown,.267,white,'paint')
   bar(b,crown,[0,6.044,0],.253,white,'paint')
   if(lod===2)continue
   for(const k of signs){
      const f=b.at(0,0,.283*k)
      bar(f,foot,elbow,.073,s<0?turquoise:flare,'paint')
      bar(f,elbow,crown,.076,s<0?blue:lemon,'paint')
      bar(f,crown,[0,6.044,0],.071,deep,'paint')
   }
   b.box(x*.887,1.416,.091,.159,.251,.346,ink,'metal')
   b.box(x*.857,1.427,.088,.06,.149,.169,foam,'lit')
   if(lod)continue
   for(let j=0;j<4;j++){
      b.box(x*1.044,2.408+j*.233,.269,.354,.106,.089,deep,'paint',0,-.364*s)
   }
 }
 b.box(0,4.816,0,4.188,1.205,.373,deep,'paint')
 if(lod===2)return
 for(const s of signs){
   const f=b.at(0,0,0,s>0?0:pi)
   board(f,'track',0,4.826,.202,4.04,1.036)
   f.box(0,4.218,.056,4.318,.077,.321,lemon,'paint')
 }
 if(lod)return
 for(let i=0;i<3;i++){
    b.rod((i-1)*.472,4.032,0,.137,.296,carbon,'metal')
    b.rod((i-1)*.472,3.878,0,.115,.031,[rose,lemon,foam][i],'lit')
 }
}

const standRanges=[[16.91,36.17],[49.19,69.01]]
function tier(g,lod,t,start,end,j,hue){
 const b=g.b,stone=g.mat('stone'),faces=g.mat('paint')
 const n=lod===2?4:lod?8:16
 const r=3.344+j*.864,y=.269+j*.394
 const lower=j?y-.394:0
 for(let i=0;i<n;i++){
   const s=start+(end-start)*i/n,T=start+(end-start)*(i+1)/n
   const a=(r,y)=>t.pos(s,y,r),c=(r,y)=>t.pos(T,y,r)
   const inward=r-.438,out=r+.438
   stone.face(a(inward,lower),c(inward,lower),c(inward,y),a(inward,y),steel)
   stone.face(a(out,y),c(out,y),c(inward,y),a(inward,y),porcelain)
   if(!lod){
      faces.face(a(inward-.018,y-.068),c(inward-.018,y-.068),c(inward-.018,y-.026),a(inward-.018,y-.026),white)
   }
   if(j===2){
      stone.face(c(out,0),a(out,0),a(out,y),c(out,y),hue)
      if(lod<2){
        bar(b,a(out-.066,y+1.055),c(out-.066,y+1.055),.041,silver)
        bar(b,a(out-.066,y),a(out-.066,y+1.053),.039,white)
      }
   }
 }
 for(const [s,dir]of [[start,-1],[end,1]]){
    const p=t.pos(s,0,r-dir*.437),q=t.pos(s,0,r+dir*.437)
    stone.face(p,q,[q[0],y,q[2]],[p[0],y,p[2]],silver)
 }
 const count=6
 for(let j0=0;j0<count;j0++){
   const s=start+(end-start)*j0/count,T=s+(end-start)/count
   const a=t.pos(s,0,r),c=t.pos(T,0,r)
   b.solid((a[0]+c[0])*.5,(a[2]+c[2])*.5,Math.hypot(a[0]-c[0],a[2]-c[2])+.076,.883,
     y+.488,0,'seat',Math.atan2(a[2]-c[2],c[0]-a[0]))
 }
 for(let block=0;block<3;block++){
    const a=start+(end-start)*block/3+1.039,c=start+(end-start)*(block+1)/3-.411
    const n=lod===2?1:lod?2:9
    const tone=(j+block)%3===1?turquoise:hue
    for(let k=0;k<n;k++){
       const s=a+(k+.5)*(c-a)/n,[x,Y,z]=t.pos(s,y,r)
       const f=t.fit(b,s,Y,r,pi*.5)
       const W=Math.max(.128,(c-a)/n*(lod?1:.931))
       f.box(0,.18,0,W,.192,.463,lod||k%4!==0?tone:white,'paint')
       if(!lod)f.box(0,.361,-.193,W,.289,.084,tone,'paint',0,0,-.19)
    }
 }
}
function shade(g,lod,t,a,c,hue,mirror){
 const b=g.b,roof=g.mat('paint'),n=lod===2?8:lod?16:40
 const at=(u,v,dy=0)=>{
   const s=a+(c-a)*u,r=2.469+3.709*v
   const h=4.411+.481*Math.cos(2.52*pi*u+.35*mirror)+.37*Math.sin(pi*v)+.28*(1-v)
   return t.pos(s,h+dy,r)
 }
 for(let j=0;j<8;j++){
    const shade=j%4===1?hue:j%4===2?0xe1f5f8:white
    const f=(u,v,h)=>at((u+j)/8,v,h)
    roof.grid(n/8,lod?2:5,(u,v)=>f(u,v,0),shade,true)
    if(lod<2)roof.grid(n/8,lod?2:5,(u,v)=>f(u,v,-.164),pale,false)
 }
 for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n
    roof.face(at(u,0,-.187),at(v,0,-.187),at(v,0,.024),at(u,0,.024),hue)
    roof.face(at(v,1,-.187),at(u,1,-.187),at(u,1,.024),at(v,1,.024),steel)
    if(!lod){
       bar(b,at(u,0,-.171),at(v,0,-.171),.04,lemon,'metal')
       bar(b,at(u,1,-.186),at(v,1,-.186),.057,silver)
    }
 }
 for(const v of [0,1]){
    const n=lod?2:5
    for(let j=0;j<n;j++){
       const t=v?1-j/n:j/n,q=v?1-(j+1)/n:(j+1)/n
       roof.face(at(v,t,-.16),at(v,q,-.16),at(v,q,.02),at(v,t,.02),white)
    }
 }
 for(let i=0;i<5;i++){
    const u=(i+.151)/4.291,s=a+(c-a)*u
    const x=t.pos(s,0,5.784)
    b.solid(x[0],x[2],.244,.241,4.615,0,'column')
    bar(b,x,at(u,.893,-.114),.081,hue,'paint')
    bar(b,t.pos(s,2.838,5.784),at(u,.124,-.155),.055,silver)
    if(lod===2)continue
    for(let j=0;j<5;j++)bar(b,at(u,j/5,-.177),at(u,(j+1)/5,-.177),.051,steel)
    const [X,Y,Z]=at(u,.296,-.252)
    b.rod(X,Y,Z,.125,.084,0xffde8f,'lit')
 }
}
// Each stand is an independent sector. The central timing portal and the
// spectator entrances stay open between the two roofs.
export function stand(b,lod,idx){
 const t=circuit(),g=new Panels(b)
 const [a,c]=standRanges[idx],hue=idx?blue:flare
 for(let j=0;j<3;j++)tier(g,lod,t,a,c,j,hue)
 shade(g,lod,t,a-.348,c+.313,hue,idx)
 g.close()
}

function beginnerRamp(f,lod,color){
 const w=6.945,d=2.187,y=.811
 for(const s of signs){
   const p=f.at(0,0,0,s<0?pi:0),G=new Panels(p),surface=G.mat('paint')
   surface.face([1.097,y,d*.5],[w*.5,.043,d*.5],[w*.5,.043,-d*.5],[1.097,y,-d*.5],pale)
   for(const v of signs){
      const A=[1.097,.012,d*.5*v],B=[w*.5,.049,d*.5*v],C=[1.097,y,d*.5*v]
      surface.face(v<0?B:A,v<0?A:B,C,null,color)
      if(lod<2)bar(p,C,B,.054,v>0?lemon:steel)
   }
   for(const v of signs)p.solid(1.676,v*d*.5,1.16,.084,.368,0,'ramp')
   G.close()
 }
 f.box(0,y*.5,0,2.207,y,d,color,'paint')
 for(const v of signs)f.solid(0,v*d*.5,2.207,.092,y-.085,0,'ramp')
 f.solid(0,-.57,4.6,.076,.526,.805,'fence')
 f.box(0,y,0,2.211,.046,d+.011,pale,'paint')
 if(lod<2){
   f.rod(0,1.326,-.57,.042,4.601,deep,'metal',0,pi*.5)
   for(const s of signs)f.rod(s*.969,1.033,-.57,.048,.58,steel,'metal')
 }
}

export function loopPark(b,lod){
 const t=circuit(),g=new Panels(b)
 lines(g,lod,t)
 gate(t.fit(b,42.78,0,0),lod)
 for(const s of [10.89,74.163,106.143,177.38]){
   stadiumLight(t.fit(b,s,0,4.204,pi*.5),lod,s<100?blue:turquoise,8.918)
 }
 for(const [i,[x,z,yaw]]of trainers.entries())beginnerRamp(b.at(x,0,z,yaw),lod,i?flare:turquoise)
 g.close()
}
export function recreation(town){
 for(const [tag,x,z,r,fn]of [
   ['ballpark',-770,-229,29,ballpark],['ring',-702,-219,47.2,loopPark],
   ['north',-683,-244,16,(b,lod)=>stand(b,lod,0)],['west',-717,-242,16,(b,lod)=>stand(b,lod,1)]]){
   const make=lod=>{
       const b=new Build()
       fn(b,lod)
       return b.finish({name:'白帆 · 运动园 '+tag+' / '+lod})
   }
   town.store(town.cells.add({id:'baifan.sport.'+tag,x,z,y:3.084,radius:r,reach:496,
       high:56,mid:147,base:2,make}))
 }
}
