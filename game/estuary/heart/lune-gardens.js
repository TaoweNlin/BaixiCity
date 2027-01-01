import {P,T,cos,sin,lerp,oval,point,clearPane,pearl,satin,stone,tube,white} from './form.js'
import {at,local,sea,bay,level,axis,parapet,perimeter,champagne,celadon,copper} from './lune-shape.js'
import {foliage} from './sail.js'

// Sliding doors stay in the same glazing bays as the bedroom windows.
function suiteDoor(m,x,y){
 const g=m.page(satin),p=m.page()
 const w=axis/14
 const panel=(page,a,c,lo,hi,d,tint)=>{
    page.quad(bay(x+a,y+lo,d),bay(x+c,y+lo,d),
              bay(x+c,y+hi,d),bay(x+a,y+hi,d),tint)
 }
 for(const k of [-1,1])panel(p,k*w-.057,k*w+.057,0,2.729,.145,0xdee9e4)
 panel(p,-w-.059,w+.059,2.563,2.731,.147,white)
 panel(g,-.056,.056,0,2.579,.149,0x56839e)
 if(m.lod)return
 panel(g,-w,w,.021,.141,.132,0x48718b)
 for(const k of [-1,1]){
    const pos=x+.118*k
    m.pipe(bay(pos,y+.784,.178),bay(pos,y+1.376,.178),.031,champagne,satin,5)
 }
 // Pale bronze lintel and the short return that shadows the opening.
 const a=x-w-.083,b=x+w+.083,lo=y+2.673,hi=lo+.082
 g.quad(bay(a,lo,-.016),bay(b,lo,-.016),bay(b,lo,.439),bay(a,lo,.439),0x895d41)
 g.quad(bay(a,lo,.439),bay(b,lo,.439),bay(b,hi,.439),bay(a,hi,.439),champagne)
 p.quad(bay(a,hi,.439),bay(b,hi,.439),bay(b,hi,-.016),bay(a,hi,-.016),white)
 for(const k of [-1,1]){
    const u=k<0?a:b
    const l=bay(u,lo,-.016),r=bay(u,lo,.439),p=bay(u,hi,.439),q=bay(u,hi,-.016)
    if(k<0)g.quad(l,r,p,q,champagne)
    else g.quad(r,l,q,p,champagne)
 }
}
function terrace(m,j,a,c,depth){
 const {lod}=m
 const h=level(j)+.194
 const high=j===15
 const n=(high?2:1)*[10,6,3][lod]
 const g=m.page(),light=m.page(tube)
 const glass=m.page(lod?satin:clearPane)
 const d=t=>.118+depth*Math.max(0,sin(P*t))**.876*(.933+.071*cos(T*t+.424*j))
 const sample=t=>{
    const x=lerp(a,c,t),z=d(t)
    const lift=high?.512:.343
    return [
      bay(x,h-lift,-.111),bay(x,h-lift,z-.067),
      bay(x,h-lift+.092,z),bay(x,h-.077,z),bay(x,h,z-.064),bay(x,h,-.107),
      bay(x,h,z-.137),bay(x,h+1.068,z-.137),
      bay(x,h+.996,z-.137),bay(x,h-lift+.124,z+.017),bay(x,h-lift+.176,z+.017)
    ]
 }
 let p=sample(0)
 for(let i=1;i<=n;i++){
    const q=sample(i/n)
    const band=(page,left,right,color)=>page.quad(p[left],q[left],q[right],p[right],color)
    if(lod===0){
       band(g,0,1,0x7099b2)
       band(g,1,2,0xb4d4de)
       band(g,2,3,white)
       band(g,3,4,white)
       band(g,4,5,0xd7be99)
    }else{
       band(g,1,4,white)
       if(lod===1||high)band(g,4,5,0xe3c9a4)
    }
    if(lod<2){
       band(glass,6,lod?8:7,0x4497b3)
       if(high||j%3===1)band(light,9,10,high?champagne:celadon)
       if(!lod){
          m.pipe(p[7],q[7],.051,white,pearl,5)
          m.pipe(q[6],q[7],.034,0x95b0c0,satin,4)
       }else band(g,8,7,white)
    }
    if(!lod&&(i===1||i===n)){
       const e=i===1?p:q
       for(let k=1;k<=4;k++){
         if(i===1)g.tri(e[0],e[k],e[k+1],white)
         else g.tri(e[0],e[k+1],e[k],white)
       }
    }
    p=q
 }
 if(lod===2)return
 if(high){
    for(const k of [-1,1])suiteDoor(m,k*axis*2.5/7,h)
 }else suiteDoor(m,(a+c<0?-1:1)*axis*.5,h)
 if(high||j%3!==2){
    const positions=high?[.216,.423,.637,.814]:[j%2?.306:.736]
    for(const t of positions){
       const x=lerp(a,c,t)
       const v=sea(x,h)+d(t)-.466
       const q=local(m.b,x,h,v)
       q.box(0,.212,0,1.532,.424,.528,white,'stone')
       for(const side of [-1,1]){
          const left=x+.392*side
          foliage(m,...at(left,h+.377,v),.997,high?.831:.574,29+j+side)
       }
    }
 }
}
export function suites(m){
 for(const [floor,side] of [[1,-1],[2,1],[3,-1],[4,1],[5,-1],[6,1],[7,-1],[8,1],[9,-1],[9,1]]){
    const k=sin(floor*.873+.651)
    const width=floor===9?1.041:.406+.942*k
    const end=13.419-.529*k*k
    if(side<0)terrace(m,floor,-end,-width,1.927+.294*k)
    else terrace(m,floor,width,end,1.784-.259*k)
 }
 terrace(m,15,-12.436,12.119,1.706)
}
function lantern(m){
 const {b,lod}=m
 const n=lod?16:32,h=parapet
 const loop=r=>oval(-5.112,0,6.223*r,4.137*r,n).reverse().map(([x,z])=>{
   const y=at(x,0,z)
   return [y[0],y[2]]
 })
 const glass=m.page(satin),frame=m.page()
 const a=loop(1),brow=loop(.938),c=loop(.442),cap=loop(.315)
 frame.loft(a,brow,h,h+.521,white)
 glass.loft(brow,c,h+.521,h+1.622,0x287ea6)
 frame.loft(c,cap,h+1.622,h+1.754,white)
 glass.cap(cap,h+1.754,0x62bace)
 for(let i=0;i<n;i++){
    const j=(i+1)%n
    m.pipe(point(brow[i],h+.574),point(c[i],h+1.638),.039,0xd5e6e6,pearl,4)
    if(!lod)m.pipe(point(c[i],h+1.642),point(c[j],h+1.642),.043,champagne,tube,4)
 }
 const plant=local(b,7.328,h,0)
 plant.box(0,1.164,0,7.826,2.328,7.43,0xd1e0e1,'ribs')
 plant.box(0,2.446,0,8.173,.272,7.656,white,'coat')
 plant.box(0,2.701,-2.681,7.103,.261,.115,0x7899ae,'metal')
 plant.box(0,2.593,2.681,7.103,.051,.115,0x7899ae,'metal')
 for(let k=-1;k<=1;k++){
   const x=k*2.436
   plant.box(x,2.774,0,2.302,.107,6.742,0x295590,'metal',0,0,.039)
   if(!lod)for(let i=-3;i<=3;i++){
      const z=i*.886
      plant.box(x,2.839-z*.039,z,2.299,.029,.061,0x94bdce,'metal')
   }
 }
 if(!lod){
    for(const side of [-1,1])for(let i=0;i<9;i++){
       plant.box(-3.586+.896*i,1.151,side*3.764,.482,2.153,.147,0x488ca4,'metal',-.31*side)
    }
 }
}
export function roof(m,shell){
 const {lod}=m
 const y=parapet
 const floor=shell.slice(0,-1).map(({at})=>{
   const p=at(y)
   return [p[0],p[2]]
 })
 m.cap(floor,y,0xb6c8cc,stone)
 const g=m.page(),metal=m.page(satin),light=m.page(tube)
 const crown=({s,at})=>{
    const a=T*s/perimeter
    const h=74.933+1.526*cos(a+.524)+.18*sin(a*2-.147)
    return [
       at(y,.133),at(h-.864,.133),at(h-.708,.544),at(h-.426,.919),at(h-.151,.919),
       at(h,.791),at(h-.064,-.48),at(h-.351,-.601),at(y,-.601),
       at(h-.38,.933),at(h-.267,.933)
    ]
 }
 let a=crown(shell[0])
 for(let i=1;i<shell.length;i++){
   const b=crown(shell[i])
   const band=(p,j,k,tint)=>p.quad(a[j],b[j],b[k],a[k],tint)
   if(lod===2){
      band(metal,0,1,0x1c6794)
      band(g,1,5,white)
      band(g,5,8,white)
   }else{
      band(metal,0,1,0x387fa2)
      band(metal,1,2,copper)
      band(g,2,3,0xc9e1e2)
      band(g,3,4,white)
      band(g,4,5,white)
      band(g,5,6,white)
      band(g,6,7,0xcad7e2)
      band(metal,7,8,0x508399)
      band(light,9,10,0xffe3a1)
      if(!lod&&i%2===0)m.pipe(b[0],b[1],.073,white,pearl,5)
   }
   a=b
 }
 if(lod<2)lantern(m)
}
