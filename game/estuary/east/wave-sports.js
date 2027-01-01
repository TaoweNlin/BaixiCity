// The twisted roof and the exhibition wing have the same opposing tips.
// Neither extends into the public walk at player height.
import {PI,Pad,seq,pipe,lerp,mix,boundary,streetEdge,offset,entryEdge,windowGlass,
    ink,blue,mist,steel,light,frost} from './skin.js'
import {marque} from '../brand.js'
import {windowBay} from './gallery.js'
import {portal} from './lobby.js'
import {board} from './boardwalk.js'
import {badge} from './quay-signs.js'
const pale=0xfff3d8,hot=0xfc613d,indigo=0x153769,glass=0x76bfd4,surf=0x0b858e
const rope=0x263046,wood=0xd2904b,lime=0xcbe04b
const pt=([x,z],y)=>[x,y,z]

function sail(p,lod){
 const pad=new Pad()
 const n=lod?12:28,m=lod?3:8
 const at=(u,v,d=0)=>{
    const q=Math.abs(u)
    const x=3.307*u*(1-.124*v+.034*Math.sin(PI*v))
    const leading=3.658-1.523*q**2.168
    const width=(2.762-1.201*q-1.203*q*q)
    const camber=.257*Math.sin(PI*v)*Math.cos(u*1.2)
    return [x,leading-width*v,-1.459-.542*q*q+camber+d]
 }
 // The inflatable leading tube, segmented cloth and trailing boom
 // share the same draft and curvature, even at the folded wingtips.
 for(let j=0;j<8;j++){
    const lo=.25*j-1
    const layer=seq(m,v=>seq(lod?2:5,s=>at(lo+.25*s,v)))
    const c=[hot,pale,lime,surf,surf,lime,pale,hot][j]
    pad.grid(layer,c,'canvas',{flip:true})
    if(!lod)pipe(p,layer.map(q=>q[0]),.018,indigo,'metal',true)
 }
 const sweep=(v,d=0)=>seq(n,t=>at(2*t-1,v,d))
 pipe(p,sweep(0),.112,indigo,'rubber',lod===1)
 pipe(p,sweep(1),.047,pale,'canvas',true)
 const strut=seq(m,v=>at(0,v,.091))
 pipe(p,strut,.093,indigo,'rubber',lod===1)
 for(const side of [-1,1]){
    p.line(at(side,0),at(side,1),.087,indigo,'rubber',true)
    const hook=at(side*.48,0)
    p.line([hook[0],4.176,hook[2]],hook,.026,steel,'metal',true)
    if(lod)continue
    const arc=v=>seq(18,t=>at(side*(.072+.812*t),v+.091*Math.sin(PI*t),.021))
    pad.strip(arc(.214),arc(.317),indigo,'canvas',side>0)
    pad.strip(arc(.354),arc(.387),pale,'paint',side>0)
    for(const v of [.259,.643]){
       const [x,y,z]=at(0,v,.17)
       p.line([x,y,z],[x+side*.177,y-.062,z+.143],.025,rope,'rubber')
       p.line([x+side*.177,y-.062,z+.143],[x+side*.177,y-.416,z+.147],.025,rope,'rubber')
       p.line([x+side*.177,y-.416,z+.147],at(0,v+.176,.129),.025,rope,'rubber')
    }
 }
 pad.commit(p)
}
function foil(p,lod){
 const shape=new Pad()
 board(shape,lod,4,[0,2.821,-1.393],5.278,1.007,'wall')
 const mast=-1.126
 p.box(mast,1.768,-1.429,.259,1.613,.156,ink,'metal',0,-.132)
 p.box(mast+.025,2.431,-1.428,.511,.141,.174,mist,'metal')
 p.box(mast+.112,1.689,-1.335,.157,.411,.062,lime,'paint',0,-.126)
 p.box(mast+.418,1.047,-1.429,2.711,.164,.187,blue,'coat',0,.037)
 const row=(s,y)=>seq(lod?6:14,k=>{
    const t=k*2-1
    return [mast+1.411+.703*t*t+.513*s*(1-.721*t*t),1.074+.127*t*t+.316*t+y,-1.37+1.051*t]
 })
 const a=row(0,-.053),c=row(1,-.027),A=row(0,.052),C=row(1,.028)
 shape.strip(a,c,hot,'coat',true)
 shape.strip(A,C,indigo,'coat')
 shape.strip(a,A,lime,'paint')
 shape.strip(c,C,hot,'paint',true)
 shape.face(a[0],A[0],C[0],c[0],lime,'paint')
 shape.face(a.at(-1),c.at(-1),C.at(-1),A.at(-1),lime,'paint')
 p.box(mast-.721,1.063,-1.415,.832,.113,1.184,hot,'metal',.246,0,-.273)
 shape.commit(p)
 p.box(0,.459,-1.431,5.889,.336,2.563,surf,'ribs')
 p.box(0,.643,-1.433,5.979,.118,2.648,pale,'paint')
 for(const s of [-1,1]){
    p.box(1.591*s,1.771,-1.699,.131,2.233,.143,steel,'metal')
    p.box(1.591*s,2.49,-1.439,.132,.116,.676,steel,'metal')
    p.box(1.591*s,.729,-1.699,.526,.124,.614,mist,'metal')
    if(!lod)p.box(1.591*s,1.684,-1.626,.072,1.387,.057,light,'lit')
 }
}
function roof(b,pad,loop,lod,idx){
 const face=boundary(offset(loop,-.166)),rim=boundary(offset(loop,.691))
 const front=face[idx],rear=face[(idx+2)%4]
 const at=(u,v,d=0)=>{
    const [x,z]=lerp(lerp(rear.c,rear.a,u),lerp(front.a,front.c,u),v)
    const y=8.492+.922*(1-2*u)*Math.cos(PI*v)+.296*Math.sin(PI*v)+.167*Math.cos(PI*2*u)
    return [x,y+d,z]
 }
 const m=[12,6,4][lod],v=seq(m,t=>t),u=[0]
 const ranges=[0,.188,.397,.685,.931,1]
 const steps=[[5,5,7,5,2],[2,3,4,3,1],[1,1,2,1,1]][lod]
 const tints=[hot,0xffe8c4,glass,frost,indigo]
 for(let i=0;i<steps.length;i++){
    const knots=seq(steps[i],t=>mix(ranges[i],ranges[i+1],t))
    u.push(...knots.slice(1))
    pad.grid(v.map(z=>knots.map(x=>at(x,z))),tints[i],i===2?'glass':'paint',{flip:true})
 }
 pad.grid(v.map(z=>u.map(x=>at(x,z,-.233))),pale,'paint')
 // All four curtains share vertices with the soffit. Reversing only the
 // rear and east paths keeps the winding and UV handedness continuous.
 const paths=[u.map(x=>[x,1,x]),v.map(y=>[1,y,1-y]).reverse(),
    u.map(x=>[x,0,1-x]).reverse(),v.map(y=>[0,y,y])]
 for(const [i,path]of paths.entries()){
    const k=(i+idx)%4,r=face[k],outer=rim[k]
    const wall=(dy)=>path.map(([x,z,t])=>at(x,z,dy))
    const edge=dy=>path.map(([x,z,t])=>pt(lerp(outer.a,outer.c,t),at(x,z)[1]-.046+dy))
    pad.strip(wall(0),edge(0),i%2?hot:frost,'paint',true)
    pad.strip(wall(-.233),edge(-.233),pale,'paint')
    pad.strip(edge(-.233),edge(0),i%2?hot:indigo,'metal')
    const q=wall(-.133),bot=q.map(([x,y,z])=>[x,4.464,z])
    pad.grid([bot,q],0x96c4d9,windowGlass(),{uv:(j,y)=>[Math.round(r.l/2.531)*path[j][2],y]})
    if(lod===2)continue
    if(i%2===0){
       const rail=edge(-.173).map(([x,y,z])=>[x+r.off[0]*.043,y,z+r.off[1]*.043])
       pipe(b,rail,.041,0xffe09e,'lit',true)
    }
    const step=lod===1?1:2
    for(let a=0;a<q.length-1;a+=step){
       const xy=q[a],x=xy[0]+r.off[0]*.119,z=xy[2]+r.off[1]*.119,y=xy[1]-.102
       b.box(x,(4.487+y)*.5,z,a?.131:.296,y-4.419,.239,a?frost:indigo,'metal',r.yaw)
       if(!lod&&a%4===0){
          const right=q[Math.min(a+step,q.length-1)]
          b.line([x,4.721,z],[right[0]+r.off[0]*.149,right[1]-.414,right[2]+r.off[1]*.149],.071,wood,'wood',true)
       }
    }
 }
 if(lod===2)return
 for(const x of ranges.slice(1,-1))pipe(b,v.map(z=>at(x,z,.052)),.061,pale,'metal',true)
 if(!lod)for(let j=0;j<=m;j++){
    const z=j/m
    pipe(b,u.filter(x=>x>=.397-1e-6&&x<=.685+1e-6).map(x=>at(x,z,.063)),.035,indigo,'metal',true)
 }
}
const enamel=0xfff9e6

export function wingSports(b,h,lod,loop){
 const pad=new Pad(),inner=offset(loop,-3.102)
 const edges=boundary(loop),front=entryEdge(h,loop)
 const idx=edges.findIndex(r=>r.a===front.a)
 pad.slab(loop,.007,.287,blue,'stone')
 pad.ledge(loop,.219,.151,.086,wood,'wood')
 pad.slab(offset(loop,.186),4.041,.586,indigo,'ribs')
 pad.ledge(loop,4.474,.291,.477,enamel,'metal')
 if(lod<2)pad.ledge(loop,4.418,.089,.414,hot,'paint')
 for(const [i,r] of edges.entries()){
    const {a,c,l}=r,[p]=streetEdge(b,a,c)
    if(i===idx&&lod<2){
       windowBay(pad,r,inner[i],inner[(i+1)%4],0xd7e8ec,.248,4.147)
       sail(p.at(-6.653,0,0),lod)
       foil(p.at(6.531,0,0),lod)
       for(const s of [-1,1]){
          p.box(s*6.49,3.924,-1.752,6.36,.048,.219,0xfff4b7,'lit')
          p.box(s*6.491,.642,.073,3.823,.813,.196,indigo,'metal')
          badge(p,s===1?'rack':'bench',s*6.491,.643,.179,3.666,.717)
          p.box(s*10.947,2.184,.011,.417,3.816,.399,surf,'metal')
          if(!lod){
             p.box(s*10.941,2.311,.239,.164,2.981,.133,pale,'lit')
             p.box(s*10.941,.711,.222,.476,1.134,.18,wood,'wood')
          }
       }
    }else{
       pad.grid([[pt(a,.183),pt(c,.183)],[pt(a,4.147),pt(c,4.147)]],glass,windowGlass(),{uv:(u,v)=>[u*Math.round(l/2.534),v]})
       p.box(0,.929,.032,l,1.273,.138,surf,'ribs')
       p.box(0,1.59,.114,l,.112,.227,wood,'wood')
       if(lod!==2){
          const n=Math.round(l/2.498)
          for(let j=0;j<n;j++)p.box((j/n-.5)*l,2.089,.114,.149,4.119,.211,enamel,'metal')
          if(l>13){
             p.box(0,3.627,.238,5.769,1.536,.517,indigo,'metal')
             marque(p,h,5.581,1.318,3.626,.604)
          }
       }
    }
 }
 const p=b.at(front.q[0],0,front.q[1],front.yaw)
 portal(p,lod,4.162,null,hot,{h:3.042,canopy:1.513})
 p.box(0,4.957,.27,7.212,1.914,.783,indigo,'metal')
 marque(p,h,6.984,1.649,4.959,.736)
 roof(b,pad,loop,lod,idx)
 pad.commit(b)
}
