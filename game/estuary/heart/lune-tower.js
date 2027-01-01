// The front skin has a true circular aperture. Horizontal rows meet the
// same angular stations as the glazing reveal, including the two tangents.
import {P,T,sin,cos,lerp,white,pearl,satin,tube,curtain} from './form.js'
import {podium,parapet,storey,level,axis,centre,hubY,outer,theta,divisions,
        perimeter,length,wingLength,edge,bay,glassNormal,shell,loop,champagne,celadon} from './lune-shape.js'
import {conservatory} from './observatory.js'
import {suites,roof} from './lune-gardens.js'

const pitch=perimeter/45
function join(g,a,c){
 if(!a)return
 for(let j=0;j<c.length-1;j++)g.idx.push(a[j],a[j+1],c[j+1],a[j],c[j+1],c[j])
}
function envelope(m,back){
 const {lod}=m
 const g=m.page(curtain,0x2468ad)
 const row=(h,z)=>back.map(p=>g.vertex(p.at(h),p.normal(h),[(2*axis+p.s)/pitch,z],white))
 join(g,row(podium,0),row(parapet,16))
 const n=divisions[lod],slices=[7,5,3][lod]
 const rows=[[podium,0]]
 for(let i=0;i<=n/2;i++){
    const a=theta(i,n)
    rows.push([hubY+outer*sin(a),i===0||i===n/2?0:outer*cos(a)])
 }
 rows.push([parapet,0])
 for(const side of [-1,1]){
   let previous=null
   for(const [h,delta]of rows){
      const a=side<0?-axis:centre+delta,c=side<0?centre-delta:axis
      const next=[]
      for(let i=0;i<=slices;i++){
        const u=lerp(a,c,i/slices)
        next.push(g.vertex(bay(u,h),glassNormal(u),[(u+axis)/pitch,(h-podium)/storey],white))
      }
      join(g,previous,next)
      previous=next
   }
 }
}
function belt(m,stations,h,major,j){
 const {lod}=m
 const g=m.page(major?pearl:satin),accent=m.page(tube)
 const lo=h-(major?.429:.087),hi=h+(major?.103:.049)
 const depth=major?.437:.078
 const light=major&&!lod&&j!==16
 let prev
 const column=at=>{
    const a=at(lo,depth),b=at(hi,depth)
    const A=major&&!lod?at(lo,-.036):null,B=major&&!lod?at(hi,-.036):null
    const l=light?at(lo+.094,depth+.016):null,r=light?at(lo+.162,depth+.016):null
    if(prev){
       g.quad(prev.a,a,b,prev.b,major?white:0x79aebe)
       if(A){
          g.quad(prev.A,A,a,prev.a,0x86a9bc)
          g.quad(prev.b,b,B,prev.B,white)
       }
       if(l)accent.quad(prev.l,l,r,prev.r,j===8?0xffcf83:0x7bcddd)
    }
    prev={a,b,A,B,l,r}
 }
 for(const p of stations)column(p.at)
 // End under the broad part of the frame, never through the window.
 const d=h-hubY,n=[13,7,4][lod]
 const chord=Math.sqrt(Math.max(0,(outer-.334)**2-d*d))
 const range=(a,c,start)=>{
   const count=Math.ceil(n*(c-a)/(2*axis))
   for(let i=start;i<=count;i++){
     const x=lerp(a,c,i/count)
     column((y,d)=>bay(x,y,d))
   }
 }
 if(chord>0){
    range(-axis,centre-chord,1)
    prev=null
    range(centre+chord,axis,0)
 }else range(-axis,axis,1)
}
function glazingBars(m,back){
 if(m.lod)return
 for(let i=1;i<14;i++){
    const x=lerp(-axis,axis,i/14)
    const d=x-centre,dy=Math.sqrt(Math.max(0,(outer-.276)**2-d*d))
    const post=(a,c)=>m.pipe(bay(x,a,.041),bay(x,c,.041),.064,0x7abcd8,satin,4)
    if(!dy)post(podium,parapet)
    else{
      post(podium,hubY-dy)
      post(hubY+dy,parapet)
    }
 }
 for(const [j,col]of back.entries()){
   if(j%2!==0)continue
   m.pipe(col.at(podium,.022),col.at(parapet,.022),.078,0x83bdce,satin,4)
 }
}
// Fluted edges are broader at the lobby and crown. Their reverse faces
// extend into the tower behind the largest projecting floor bands.
function ribs(m){
 const {lod}=m
 const g=m.page(),reverse=m.page(satin),light=m.page(tube)
 const n=[24,13,7][lod]
 for(const side of [-1,1])for(const rear of [false,true]){
    const slice=t=>{
       const curve=1.817+(.91+3.116*sin(P*t))*(rear?.768:1)+.386*t
       const s=rear?wingLength-curve:curve
       const u=side<0?length-s:s
       const r=.271+.164*(1+cos(T*t+.287))
       const d=.799+.16*sin(P*t)
       const h=lerp(podium,parapet+.09,t)
       const p=(w,z)=>edge(u+w*r,h,z)
       return [p(-1,-.071),p(-1,d-.177),p(-.681,d),p(.683,d),p(1,d-.177),p(1,-.071),
         p(.257,d+.018),p(.592,d+.018)]
    }
    let a=slice(0)
    for(let j=1;j<=n;j++){
       const b=slice(j/n)
       if(lod===2)g.quad(a[1],a[4],b[4],b[1],white)
       else{
          for(let k=0;k<5;k++){
             const returnSide=k===0||k===4
             const f=returnSide?reverse:g
             f.quad(a[k],a[k+1],b[k+1],b[k],returnSide?0x84b5c4:white)
          }
          light.quad(a[6],a[7],b[7],b[6],rear?champagne:celadon)
       }
       a=b
    }
    if(lod<2)for(let k=1;k<5;k++)g.tri(a[0],a[k],a[k+1],white)
 }
}
export function tower(m){
 const {lod}=m
 const back=shell(lod)
 envelope(m,back)
 for(let j=1;j<=16;j++){
    const major=j%4===0
    if(lod===2&&!major||lod===1&&j%2)continue
    belt(m,back,level(j),major,j)
 }
 glazingBars(m,back)
 ribs(m)
 suites(m)
 roof(m,loop(lod,back))
 conservatory(m)
}
