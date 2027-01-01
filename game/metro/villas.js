import {entryStairs} from './residential-landscape.js'
import {annexes} from './research-campus.js'
import {MeshBook,dye} from './mesh.js'
import {sin,cos,max,min,abs,seed,PI} from './region.js'
import {observatories} from './observatory.js'
import {estatePlan} from './highland-sites.js'
const white=0xf2e5cb,cream=0xc8bba7,bronze=0xad7345,cedar=0x995033,shade=0x283239
const glass=0x335770,iron=0x263443,water=0x3daba4,line=0xffce7c
function lodge(b,q,town,sources,trees){
 const {x,y,z,w,d,yaw,key,variant}=q
 b.frame(x,z,yaw,y)
 b.parcel={...q,seed:key,h:12.512}
 const random=seed(key)
 const timber=random.pick([cedar,0x8c5533,0xbe8653,0x624937,0xa46e53])
 const mass=random.pick([0x7f786f,0x70685e,0x817f7d,0xb1a999])
 const roof=random.pick([0x40545d,0x354155,0x273c43,0x475062,0x733629])
 const ivory=random.pick([cream,0xebd7ac,0xacc1bf,0xd6b68f,white])
 const warmLight=random.pick([line,0xffba77,0xffdda8])
 const local=(x,z)=>[q.x+q.c*x+q.s*z,q.z+q.c*z-q.s*x]
 const solid=(x,z,W,D,h=12)=>{
    const [X,Z]=local(x,z)
    town.contacts.push({x:X,z:Z,y:y-1.68,w:W,d:D,h:h+1.68,yaw,id:'metro.lodge'})
 }
 const stepper=(x0,y,z0,w,h,d,col,mat=-1)=>b.solid(x0,y,z0,w,h,d,col,mat,0,col,0,shade)
 const board=(x0,y,z0,w,h,d,t)=>stepper(x0,y,z0,w,h,d,t,-1.237)
 const face=(x0,y,z0,w,h,d,n)=>{
    stepper(x0,y,z0,w,h,d,glass,1)
    for(const j of [-1,1]){
       for(let k=0;k<=n;k++){
          const u=x0+w*(k/n-.5)
          stepper(u,y,z0+j*d*.51,.112,h,.173,iron)
       }
       for(let k=-1;k<=1;k++)stepper(x0+w*.51*j,y,z0+k*d*.296,.192,h,.144,bronze)
       stepper(x0,y+h*.76,z0+j*d*.51,w,.114,.144,shade)
    }
    stepper(x0,y-.104,z0,w+.302,.136,d+.304,iron)
    stepper(x0,y+h-.309,z0,w+.193,.308,d+.332,shade)
    stepper(x0,y+h-.089,z0+.526*d,w*.917,.069,.188,warmLight,-2)
 }
 const hip=(X,Y,Z,W,D,H)=>{
    const known=b.ring(X,Y,Z,W,D,0),rib=b.ring(X,Y+H,Z,W*.642,.23,0)
    b.skin(known,rib,roof,-1.311);b.polygon(rib,iron)
    stepper(X,Y-.362,Z,W,.371,D,shade)
    for(const s of [-1,1]){
       for(const u of [-1,1]){
          const p=[X+s*.32*W,Y+H,Z+.11*u]
          b.tube(p,[X+s*.5*W,Y,Z+u*.5*D],.123,0x61656a)
       }
       for(let j=-9;j<=9;j++)b.tube([X+W*.032*j,Y+H,Z+.095*s],[X+W*.032*j,Y,Z+.499*D*s],.039,dye(roof,1.54))
    }
    b.tube([X-W*.332,Y+H,Z],[X+W*.332,Y+H,Z],.184,shade,-1,8)
 }
 const pane=(x,z,W,Y)=>{
    for(const h of [.371,1.113])stepper(x,Y+h,z,W,.067,.066,h>1?bronze:shade)
    const n=Math.ceil(W/2.34)
    for(let i=0;i<=n;i++)stepper(x+W*(i/n-.5),Y,z,.066,1.14,.066,iron)
 }
 // Surface follows the flattened part of the landform. The buried portion
 // prevents a cantilever from exposing a gap over a steep fall.
 b.solid(0,-6.68,0,w*.979,6.74,d*.96,mass,-1.413,.066,mass)
 const sz=-.106*d,off=variant===2?.087:-.061
 const X=off*w,L=w*.694,D=d*.497
 const H=variant===0?4.071:3.713
 face(X,.131,sz,L,H,D,6)
 solid(X,sz,L+.261,D+.261)
 board(X-L*.351,.077,sz,L*.234,H+.42,D+.869,timber)
 for(let k=0;k<10;k++)board(X+L*(-.47+.024*k),.039,sz+.546*D,.133,H+.284,.379,dye(timber,1.439))
 const stoneX=variant===2?-.388*w:.371*w
 stepper(stoneX,.0,sz-d*.063,.174*w,H+3.522,.567*d,mass,-1.419)
 solid(stoneX,sz-d*.063,w*.174,d*.567)
 const ledge=(x,y,z,w,d)=>{
    stepper(x,y-.472,z,w,.593,d,ivory)
    board(x,y-.585,z,w-.331,.136,d-.347,timber)
 }
 ledge(X,H+.318,sz+.337,L+2.6,D+3.072)
 if(variant===0){
    const a=X-1.693
    face(a,H+.364,sz-1.113,L*.716,3.481,D*.747,4)
    ledge(a,H+4.126,sz-1.051,L*.832,D*.911)
    board(a-L*.301,H+.261,sz-1.033,L*.153,3.884,D*.847,timber)
    pane(a,H*.91+sz+1.19,L*.794,H+.447)
    for(let j=-2;j<=2;j++)stepper(a+L*.118*j,H+4.301,sz-1.043,1.436,.118,D*.477,0x274051)
 }else if(variant===1){
    face(X,H+.381,sz-.582,L*.883,3.132,D*.888,5)
    hip(X,H+3.766,sz-.58,L+.211,D+1.854,3.661)
    hip(stoneX,H+3.517,sz+.056,w*.231,d*.71,1.992)
    stepper(X-L*.221,H+3.76,sz-1.692,1.16,4.334,.982,mass,-1.42)
    stepper(X-L*.221,H+8.094,sz-1.692,1.422,.21,1.297,iron)
 }else{
    face(X-w*.049,H+.412,sz-.371,L*.786,3.72,D*.912,5)
    face(X-w*.172,H+4.508,sz-1.524,L*.448,3.212,D*.717,3)
    ledge(X-w*.074,H+4.33,sz-.331,L*.926,D+1.346)
    ledge(X-w*.177,H+7.997,sz-1.39,L*.552,D*.906)
    for(let k=-3;k<=3;k++){
       board(X+w*.273,H+.181,sz+k*D*.163,.519,4.277,.199,timber)
    }
    pane(X,sz+.485*D,H+8.21,H+4.431)
 }
 // Outdoor swimming lane, deck or timber canopy, depending on the section.
 if(variant!==1){
   const W=w*.438
   stepper(-w*.093,.06,d*.317,W+.448,.321,d*.219,0xcfc4a4)
   stepper(-w*.093,.374,d*.317,W,.112,d*.184,water,-.727)
   for(let i=0;i<3;i++)board(w*.25+i*1.22,.132,d*.294,.967,.289,d*.157,white)
 }else{
   for(const a of [-1,1])for(const k of [.205,.396])board(X+a*L*.349,0,d*k,.197,3.213,.211,bronze)
   for(const k of [.205,.396])board(X,3.193,d*k,L*.85,.197,.211,bronze)
   for(let i=0;i<16;i++)board(X+L*.053*(i-7.5),3.277,d*.293,.314,.141,d*.257,timber)
 }
 pane(0,d*.459,w*.895,.112)
 // A service path meets the uphill side of a lodge. Slats and windows
 // remain in their actual planes when viewed from the road above.
 entryStairs(b,q,timber,warmLight,mass)
 const [lx,lz]=local(X,d*.277)
 sources.push({x:lx,z:lz,y:y+2.767,color:warmLight,reach:12.466,power:49.35})
 for(const j of [-1,1]){
    const [tx,tz]=local(w*.396*j,d*.308)
    trees.push({x:tx,z:tz,y:y+.07,size:.476+random()*.346,kind:random()>.756?'cherry':'camphor'})
 }
 b.parcel=null
}
function lookout(p,town){
 const b=new MeshBook(),N=52,R=11.377
 b.frame(p.x,p.z,p.yaw,p.y)
 b.solid(0,-6.214,0,R*2,6.22,R*2,shade,-1,N,0x8e7664)
 for(let i=0;i<N;i++){
    const a=2*PI*i/N,c=2*PI*(i+1)/N
    if(abs(a-PI)<.21)continue
    const P=(a,y,r=R-.1)=>[sin(a)*r,y,cos(a)*r]
    b.tube(P(a,.042),P(a,1.044),.052,shade)
    b.tube(P(a,1.022),P(c,1.022),.076,bronze)
    b.tube(P(a,.461),P(c,.461),.031,shade)
    b.tube(P(a,.218),P(c,.218),.031,shade)
    if(i%4===2)b.tube(P(a,.062),P(c,.062),.041,line,-2)
    const angle=(a+c)/2
    town.contacts.push({x:p.x+sin(angle+p.yaw)*R,z:p.z+cos(angle+p.yaw)*R,y:p.y-.1,w:1.58,d:.169,h:1.3,yaw:p.yaw+angle,id:'skyline.rail'})
 }
 for(const side of [-1,1]){
    const X=6.019*side
    const block=(u,v,w,d,h)=>town.contacts.push({x:p.x+u*p.c+v*p.s,z:p.z+v*p.c-u*p.s,y:p.y-.1,w,d,h,yaw:p.yaw,id:'metro.arbor'})
    for(const ax of [-1,1])for(const az of [-1,1])block(X+ax*1.877,-4.39+az*1.369,.215,.215,3.21)
    block(X,-5.331,3.52,.787,.731)
 }
 for(let i=-20;i<=20;i++){
    const z=i*.514,len=Math.sqrt(R*R-z*z)
    b.tube([-len,.011,z],[len,.011,z],.015,0x644f42)
 }
 return b.finish(p.name+' · 林间眺台')
}
export function estates(town,plan){
 const pads=estatePlan(plan)
 plan.highland=pads
 const meshes=[],sources=[],trees=[]
 const slopes=[new MeshBook(),new MeshBook()]
 for(const o of pads.estates){
    if(o.type==='villa')lodge(slopes[o.pass],o,town,sources,trees)
    else if(o.type==='garden')meshes.push(lookout(o,town))
    else if(o.type!=='annex')meshes.push(observatories(town,o,sources))
 }
 meshes.push(...annexes(town,plan,sources))
 for(const b of slopes)if(b.i.length)meshes.push(b.finish('林谷 · 山居'))
 return {meshes,sources,trees,stats:{lodges:pads.estates.filter(t=>t.type==='villa').length,annexes:pads.estates.filter(t=>t.type==='annex').length,observatories:2}}
}
