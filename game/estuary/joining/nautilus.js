// Elliptical gardens at the end of the eastern promenade. Each segment is
// built from a single pair of spiral ribs, with a translucent lining below.
import {TAU,PI,Build} from '../../library/kit.js'
import {bench} from '../../library/street.js'
import {Mill,white,navy,bronze,pearl,satin,lit,aqua,membrane,orange} from '../heart/form.js'
import {sheet,ellipse} from '../civic/stencil.js'
import {pipe} from '../north/loft.js'
import {roofFace} from '../north/upper-skin.js'
const {cos,sin,abs,pow}=Math
const pearlBlue=0xb4f0ff,ink=0x215281,cream=0xffeee0,teal=0x00adb4,bright=0xffcf59
function pearlwheels(b,lod){
 const n=lod===2?20:44
 const p=new Build(),m=new Mill(p,{name:'潮珠 · 悬吊风铃'},lod)
 for(const side of [-1,1]){
   const f=t=>{
     const a=t*TAU,r=2.293+.174*side
     return [r*sin(a),.632*side*sin(2*a),r*cos(a)]
   }
   pipe(m,f,.059,side===1?bronze:pearlBlue,satin,n,7)
   if(lod<2)pipe(m,t=>{const v=f(t);v[1]-=.053;return v},.026,side===1?bright:aqua,lit,n)
   for(let j=0;j<13;j++){
      const t=(j+(side+1)*.25)/13
      const [x,y,z]=f(t),h=.524+.594*sin(PI*t*4+1.27)**2
      const end=[x,y-h,z]
      m.pipe([x,y,z],end,.011,cream)
      p.rod(x,y-h,z,.046,.389,side===1?0xfd9175:teal,'metal',0,0,true)
      p.put('globe',x,y-h-.239,z,.139,.179,.139,j%3?pearlBlue:bright,'lit')
      const u=f(t+.013)
      if(j%3===1)m.pipe(f(t),[0,1.777,0],.022,white)
   }
 }
 m.put()
 const o=p.finish({name:'云螺 · 风铃',shadows:false}).root
 o.position.set(1192,6.194,-6)
 b.root.add(o)
 return o
}
export function shell(b,lod){
 const m=new Mill(b,{name:'云螺庭'},lod)
 const st=sheet(b)
 st.paint(ellipse(0,0,19.616,19.1,64),0xe3d6be,.019,'tile')
 for(const [r,d,c]of [[9.427,.132,0x165583],[8.949,.089,0x23b7d1],[6.872,.101,0x74c5c5],[2.522,.136,0xd39141],[2.327,.044,navy]])st.strokeArc(0,0,r,0,TAU,d,c,.024,70)
 for(let i=0;i<36;i++){
    const a=i*TAU/36
    st.stripe(sin(a)*7.35,cos(a)*7.35,sin(a)*8.544,cos(a)*8.544,i%3===1?.107:.04,i%3?bronze:navy,.026)
 }
 for(let j=0;j<8;j++){
    const a=TAU*j/8,s=a+PI/8
    st.paint([[0,0],[sin(a)*2.198,cos(a)*2.198],[sin(s)*.764,cos(s)*.764]],j%2===1?teal:0xf57655,.026)
    st.paint([[0,0],[sin(a)*2.198,cos(a)*2.198],[sin(a-PI/8)*.764,cos(a-PI/8)*.764]],0xfeebbf,.026)
 }
 st.flush()
 const skin=m.page(pearl),canvas=m.page(membrane),al=m.page(satin)
 const N=15,steps=lod===2?4:12,slices=lod===2?4:12
 const at=(t,v,drop=0)=>{
    const a=TAU*t+v*.334
    const r=1.52+v*(6.61+.555*sin(3*a-.54)+.344*sin(2*a))+.143*(1-cos(t*N*TAU))*v
    return [r*sin(a),7.796-3.701*v+1.177*v*v+.549*cos(3*a)*v+.336*sin(5*a)*v+.138*(1-cos(t*N*TAU))*v+drop,r*cos(a)]
 }
 const deck=roofFace('cloud.shell',lod)
 const global=v=>[1192+v[0],v[1],v[2]-6]
 for(let i=0;i<N;i++){
    const c=[0x22c4de,0x0296b2,0xe7fffe,0xffb54e,0xff6e41][i%5]
    const a=i/N,t=(i+1)/N
    for(let j=0;j<steps;j++){
       const r=a+(t-a)*j/steps,s=a+(t-a)*(j+1)/steps
       for(let n=0;n<slices;n++){
          const v=n/slices,V=(n+1)/slices
          const p=at(r,v),q=at(s,v),u=at(s,V),w=at(r,V)
          skin.quad(p,w,u,q,c)
          const color=i%5===3?0xffb66d:i%5===4?0xff9675:i%5===2?white:0x83e9ee
          canvas.quad(at(r,v,-.184),at(s,v,-.184),at(s,V,-.184),at(r,V,-.184),color)
          deck(global(p),global(w),global(u),global(q))
       }
       for(const [v,h]of [[0,.3],[1,.207]]){
          const p=at(r,v),q=at(s,v),u=at(s,v,-h),w=at(r,v,-h)
          al.quad(p,w,u,q,white)
          al.quad(w,p,q,u,white)
       }
    }
    pipe(m,s=>at(a,s,-.196),.121,white,pearl,slices,7)
    pipe(m,s=>at(a+s/N,1,-.179),.072,white,pearl,steps,7)
    if(lod<2)pipe(m,s=>at(a,.08+.91*s,-.306),.036,i%5>2?bright:aqua,lit,slices,6)
 }
 // Three paired supports leave every mapped walk open in both directions.
 for(const [deg,id]of [[79,0],[207,1],[284,2]]){
    const a=deg*PI/180,p=[5.647*sin(a),.027,5.647*cos(a)]
    const q=b.at(p[0],0,p[2],a)
    q.rod(0,.126,0,.659,.237,ink,'metal',0,0,true)
    q.rod(0,.273,0,.552,.11,bronze,'brass',0,0,true)
    q.rod(0,.614,0,.471,.678,white,'coat',0,0,true)
    q.rod(0,.889,0,.48,.113,teal,'metal',0,0,true)
    q.solid(0,0,1.014,1.014,4.9,0,'shell.leg')
    for(const v of [-1,1]){
       const u=at((a-.245+.34*v)/TAU,.734,-.192)
       const f=t=>[
         p[0]+(u[0]-p[0])*t**2.18,
         .93+(u[1]-.93)*t,
         p[2]+(u[2]-p[2])*t**2.18
       ]
       pipe(m,f,.159,white,pearl,10,8)
       pipe(m,t=>{const u=f(t);u[0]+=.152*sin(a);u[2]+=.152*cos(a);return u},.033,bright,lit,8,6)
       b.put('globe',u[0],u[1],u[2],.426,.352,.426,bronze,'brass')
       pipe(m,t=>at((a-.245+.34*v-.137*t)/TAU,.734-.387*t,-.208),.073,ink,satin,12,5)
    }
    q.anchor('light',0,3.721,-1.121,PI,{fixture:'canopy',color:id===1?0x47eeff:0xffca78,power:10.771,reach:7.236})
 }
 for(const k of [62,102,192,236,258,300]){
    const a=k*PI/180
    bench(b.at(7.842*sin(a),.025,7.842*cos(a),a+PI),{shade:k%3})
 }
 for(let j=0;j<6;j++){
    const d=j/6
    m.pipe(at(d,0),[0,8.419,0],.064,white,pearl,6)
 }
 b.rod(0,8.421,0,.43,.287,bronze,'brass',0,0,true)
 b.rod(0,8.627,0,.241,.227,bright,'lit')
 b.solid(0,0,2.971,2.971,.193,7.711,'spiral.hub')
 m.put()
 return pearlwheels(b,lod)
}
