// The fabric bears on seven rings of staggered struts. Projected triangles
// also support a glider landing from above. The doorway and the inside are
// empty space in the walk solver, including the two shorter sides of the arch.
import {PI,TAU,seeded} from '../../library/kit.js'
import {Mill,Walk,white,navy,pearl,membrane,satin,bronze,clearPane,lit,stone,leaf} from '../heart/form.js'
import {ellipse,radiusRect} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {roofFace} from '../north/upper-skin.js'
import {pipe} from '../north/loft.js'
const {sin,cos,pow,abs,hypot}=Math
const ink=0x172a45,brass=0xc7854d,night=0x183963,warm=0xffcf73,salt=0xfff9e5
const sunset=[0xfe7847,0xfab743,0xffe7a7],glacier=[0x279eab,0x50cdd8,0x91e0d4]
// Sewn cushions use two convex faces which meet along a piped welt.
function cushion(b,lod,c,width,depth,height,roll){
 const m=new Mill(b,{name:'棉麻软垫'},lod),linen=m.page(stone)
 const n=lod?6:14
 const at=(u,v,s)=>{
   const x=u*width*.5*(1-.089*v*v)
   const z=v*depth*.5*(1-.09*u*u)
   const pin=pow(Math.max(0,(1-u*u)*(1-v*v)),.382)
   const tuck=.084*sin(v*17.42+u)*pow(abs(u),4)+.073*cos(u*14.103)*pow(abs(v),4)
   const y=s*height*.5*pin*(1-tuck)-.022*u*v
   return [x,y*cos(roll)-z*sin(roll),z*cos(roll)+y*sin(roll)]
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    for(const sign of [-1,1]){
       const x=i*2/n-1,z=j*2/n-1,t=2/n
       const a=at(x,z,sign),d=at(x+t,z,sign),b=at(x,z+t,sign),v=at(x+t,z+t,sign)
       if(sign>0)linen.quad(a,b,v,d,c)
       else linen.quad(d,v,b,a,c)
    }
 }
 for(const k of [-1,1]){
    pipe(m,t=>at(2*t-1,k,0),.011,salt,stone,n)
    pipe(m,t=>at(k,2*t-1,0),.011,salt,stone,n)
 }
 m.put()
}
function berth(m,r,color){
 const {b,lod}=m
 const q=b.at(.096,.077,-r*.521)
 q.box(0,.216,0,3.092,.376,1.337,0x825a45,'wood')
 q.solid(0,0,3.101,1.333,.678,.036,'bed')
 q.box(0,.435,0,3.226,.071,1.403,0xd2944e,'wood')
 if(lod===2)return
 const soft=new Mill(q,{name:'棉垫'},lod)
 const padding=new Walk(radiusRect(0,0,3.038,1.317,.147))
 padding.profile(soft.page(stone),[[-.06,.428],[0,.479,white],[0,.583,0xe4c793],[-.031,.621,0xe8d4b0],[-.078,.637,0xfff7da]])
 soft.cap(padding.offset(-.077),.637,0xf8eacb,stone)
 soft.put()
 for(let j=0;j<3;j++){
   q.box(.112+j*.283,.656,0,.281,.044,1.344,j%2?0xffede1:color,'coat')
   q.box(.112+j*.283,.489,.667,.269,.457,.055,j%2?0xffede1:color,'rubber')
 }
 for(const i of [-1,1]){
   const p=q.at(i*1.122,.689,-.08,.07)
   cushion(p.at(-.09*i,.146,-.287,.087*i),lod,i>0?color:salt,.841,.817,.387,.347)
   cushion(p.at(-.057*i,.172,.177,-.185*i),lod,white,.787,.713,.338,.419)
 }
 const box=b.at(-r*.694,.043,-.045,1.389)
 box.box(0,.224,0,.913,.413,.756,0xc58448,'wood')
 box.box(0,.452,0,.956,.053,.761,brass,'brass')
 box.solid(0,0,.928,.77,.54,0,'chest')
 if(lod)return
 for(let j=0;j<3;j++)box.box(0,.495+j*.062,-.114,.429,.052,.348,j===0?night:j===1?color:warm,'paint',j*.161)
 box.rod(.311,.684,-.002,.094,.434,navy,'metal')
 box.rod(.311,.897,-.002,.22,.127,salt,'lit',0,0,true)
 for(const j of [-1,1])box.rod(.311,.935,-.002,.24,.056,brass,'brass',0,0,true)
}
function bunting(m,r,lod){
 const at=t=>[r*(t*1.81-.903),2.956-1.053*sin(PI*t)+.119*t,r*.039]
 pipe(m,at,.014,salt,satin,24,5)
 for(let i=0;i<12;i++){
    const t=(i+.5)/12
    const a=at(t-.028),b=at(t+.028),u=at(t);u[1]-=.289;u[2]+=.073*sin(i*2.161)
    const s=m.page(pearl)
    s.tri(a,b,u,[0xf56847,0x03b39d,warm][i%3]);s.tri(b,a,u,[0xf56847,0x03b39d,warm][i%3])
 }
}
export function dome(b,lod,h,r,variant){
 const m=new Mill(b,{name:'观星穹庐'},lod),N=18
 const q=variant?glacier:sunset
 const record=roofFace('glamp'+variant,lod),A=h.yaw
 const world=([x,y,z])=>[h.x+cos(A)*x+sin(A)*z,h.y+y,h.z+cos(A)*z-sin(A)*x]
 const H=r*1.229
 const points=[[1,0],[1,.174],[.96,.363],[.884,.551],[.74,.728],[.547,.866],[.304,.957],[.011,1]]
 const pos=(i,j)=>{
    const [R,Y]=points[j],u=(i+(j%2?.26:0))*TAU/N
    return [sin(u)*r*R,H*Y+.056,cos(u)*r*R]
 }
 const floor=m.page(stone)
 const colors=[0x6b5345,0xa67345,brass]
 m.solid(ellipse(0,0,r*2.126,r*2.126,38),-.174,.076,0xd49761,stone,true,false)
 m.cap(ellipse(0,0,r*1.911,r*1.911,38),.081,0xad8456,stone)
 if(lod<2){
   const carpet=radiusRect(0,.346,2.148,2.175,.163)
   floor.cap(carpet,.09,night)
   floor.cap(radiusRect(0,.346,2.049,2.081,.14),.093,0xf3c87a)
   floor.cap(radiusRect(0,.346,1.937,1.949,.12),.096,q[0])
   for(let j=-4;j<=4;j++){
      const z=.346+j*.181
      floor.cap([[0,z-.071],[.816,z],[0,z+.071],[-.816,z]],.101,j%2?white:night)
   }
 }
 for(let i=-N/2;i<N/2;i++)for(let j=0;j<points.length-1;j++){
    const portal=i>=-1&&i<1&&j<4
    const a=pos(i,j),u=pos(i+1,j),v=pos(i+1,j+1),w=pos(i,j+1)
    const linen=j===0?q[0]:j===1?q[1]:j>=6?salt:(j+2*i)%4===0?q[2]:variant?0xc5f0ee:0xffe0ac
    const pane=j>1&&j<6&&(abs(i+.5)<4.1||abs(i+.5)>6&&j>3)
    if(!portal){
       const material=pane?clearPane:membrane
       const g=m.page(material)
       const tint=pane?0x8ddaec:linen
       if(j%2){g.tri(a,u,w,tint);g.tri(w,u,v,tint);record(world(a),world(u),world(w));record(world(w),world(u),world(v))}
       else{g.quad(a,u,v,w,tint);record(world(a),world(u),world(v),world(w))}
       if(!pane&&lod!==2)g.quad(w,v,u,a,j===0?ink:linen)
       m.pipe(a,u,.044,white,satin,5)
       if(lod<2&&j<6)m.pipe(j%2?u:a,j%2?w:v,.026,bronze,satin,5)
    }
    if(!portal||i===-1)m.pipe(a,w,portal?.082:.041,portal?q[1]:salt,satin,6)
    if(j===0&&!portal){
       const dx=u[0]-a[0],dz=u[2]-a[2]
       b.solid((a[0]+u[0])*.5,(a[2]+u[2])*.5,hypot(dx,dz)+.076,.209,H*.601,0,'tent',Math.atan2(-dz,dx))
    }
    if(lod===0&&!portal&&j>0&&j<6)b.put('globe',...a,.115,.115,.115,bronze,'brass')
 }
 for(const k of [-1,1]){
    const x=k*r*.352
    const arch=t=>[x*(1-.239*t),.15+2.806*t,r*(.971-.241*t**2)]
    pipe(m,arch,.049,q[0],satin,12,6)
    pipe(m,t=>[...arch(t).slice(0,2),arch(t)[2]+.073],.021,warm,lit,8,6)
 }
 // Awning in three load-bearing bands. The gap faces the common green.
 const eave=(a,t)=>[a*r*(.338+.137*t),H*.751-t*.52+.123*a*a,r*(.682+.536*t)]
 for(let i=-5;i<5;i++){
    const a=i/5,x=(i+1)/5
    const p=eave(a,0),u=eave(a,1),v=eave(x,1),w=eave(x,0)
    const g=m.page(membrane),ink=i%2?salt:q[0]
    g.quad(p,u,v,w,ink);g.quad(w,v,u,p,ink)
 }
 pipe(m,t=>eave(t*2-1,1),.036,brass,satin,12,6)
 for(const k of [-1,1]){
    const P=eave(k,1),Q=eave(k,0)
    m.pipe([P[0],.01,P[2]],P,.039,brass)
    m.pipe(P,Q,.036,bronze)
    b.solid(P[0],P[2],.12,.12,P[1],0,'tent.pole')
 }
 b.rod(0,H+.048,0,.321,.137,navy,'metal',0,0,true)
 b.rod(0,H+.161,0,.214,.125,warm,'lit',0,0,true)
 b.anchor('light',.019,1.91,.478,0,{fixture:'canopy',color:0xffb56a,reach:5.71,power:17.13})
 if(lod!==2){
    b.rod(.137,H-.752,.29,.022,1.31,bronze,'metal')
    b.rod(.137,H-1.64,.29,.111,.471,warm,'lit',0,0,true)
    b.rod(.137,H-1.429,.29,.363,.098,q[0],'metal')
    bunting(m,r,lod)
 }
 berth(m,r,q[0])
 m.put()
}
