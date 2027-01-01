// Two public shells and the marine lab form a continuous harbour skyline.
// Rings are linked by survey station so the clerestories, painted reveal
// and the undercut following each roof share exactly the same contour.
import {PI,turn,Pad,blue,ink,steel,pane,light,frost,sea,sun,mist,coral,azure,shell,
        mix,seq,perimeter,offset,unitPath,entryEdge,reduceLoop,windowGlass,pipe} from './skin.js'
import {portal} from './lobby.js'
import {sign} from './livery.js'

const close=a=>[...a,a[0]]
const palette={
 '潮尺报告厅':{id:'hall',bottom:4.15,band:sea,wall:0x156496,edge:light,dx:2.1,dz:-2,twist:.45,width:4.1},
 '海翼创客中心':{id:'wing',bottom:4.11,band:azure,wall:0x0f61aa,edge:sun,dx:-1,dz:-4,twist:1.35,width:5.46},
 '浪尖蓝剧场':{id:'opera',bottom:5.22,band:0x3945b7,wall:0x263c87,edge:0xff6087,dx:-2,dz:-3,twist:.2,width:7.2}
}
function middle(preset,h,x,z){
 const {id,twist}=preset
 if(id==='opera')return 13.61+1.82*Math.sin(x*.137+twist)+1.172*Math.cos(z*.138)
 if(id==='wing')return 10.59+1.107*Math.cos(.156*x)+.719*Math.sin(.283*z-1.11)
 return 7.046+.733*Math.cos(.223*x)+.578*Math.sin(.24*z+.66)
}
function lift(loop,f){
 return loop.map(([x,z])=>[x,typeof f==='function'?f(x,z):f,z])
}
function stripe(pad,lo,hi,tint,mat='paint',inward=false){
 pad.grid([close(lo),close(hi)],tint,mat,{wrap:true,flip:inward})
}
function dome(b,pad,lod,preset,h,loop){
 const {id,band,edge,dx,dz}=preset
 const outside=offset(loop,id==='opera'?1.375:.986)
 const shape=(x,z,t)=>{
    // A ruled ring loft, not a flat lid. The long outer edge climbs to a
    // shaded gutter before returning to the skylight around the eccentric eye.
    const k=t<.84?.5-.5*Math.cos(PI*t/.84):1
    const route=mix(middle(preset,h,x,z)+.853,h.h-.362,k)
    const center=t<=.84?0:(t-.84)/.16
    const y=route-.51*center*center
    return [mix(x,dx,t),y,mix(z,dz,t)]
 }
 const rim=t=>outside.map(([x,z])=>shape(x,z,t))
 const stack=lod===2?[0,.55,.831,.957]:lod===1?[0,.201,.351,.588,.76,.831,.965]:
       [0,.065,.124,.19,.254,.319,.39,.47,.55,.634,.72,.76,.831,.875,.92,.969]
 let a=rim(0)
 for(let j=1;j<stack.length;j++){
    const t=stack[j],c=rim(t),isGlass=(t>.77&&id!=='opera')||(t>.327&&t<=.59&&id==='opera')
    stripe(pad,a,c,isGlass?0x147daf:frost,isGlass?'glass':'paint')
    a=c
 }
 const final=outside.map(([x,z])=>[mix(x,dx,stack.at(-1)),mix(z,dz,stack.at(-1))])
 pad.cap(final,a[0][1],band,'paint')
 const high=(x,z)=>middle(preset,h,x,z)
 const line=(a,delta)=>lift(a,(x,z)=>high(x,z)+delta)
 const roots=line(outside,.012)
 stripe(pad,line(loop,-.209),roots,mist,'metal')
 stripe(pad,roots,line(outside,.302),ink,'metal')
 stripe(pad,line(outside,.302),line(outside,.411),edge,'lit')
 stripe(pad,line(outside,.411),rim(0),frost,'paint')
 if(lod===2)return
 if(lod===0){
   const [fp,L]=unitPath(outside),n=Math.max(12,Math.round(L/3.4))
   for(let j=0;j<n;j++){
     const [x,z]=fp(j/n)
     const rail=stack.filter(t=>t<.842).map(t=>{
        const a=shape(x,z,t)
        a[1]+=.041
        return a
     })
     pipe(b,rail,id==='opera'?.049:.035,0x97afbe,'metal',true)
   }
 }
 for(const t of id==='opera'?[.319,.58,.753]:[.758]){
    const nodes=rim(t)
    pipe(b,close(nodes.map(([x,y,z])=>[x,y+.053,z])),.065,mist,'metal',true)
 }
 const cb=b.at(dx,h.h-.271,dz)
 cb.rod(0,-.275,0,.79,.91,band,'metal',0,0,true)
 cb.rod(0,.161,0,.491,.076,edge,'lit',0,0,true)
}

function studioFins(b,lod,h,loop,preset,entry){
 const {bottom,id,band,edge}=preset
 const [profile,length]=unitPath(loop)
 const n=Math.round(length/(lod===0?1.46:3.41))
 for(let j=0;j<n;j++){
   const t=(j+.5)/n
   const [x,z]=profile(t)
   const a=profile(t-.09/n),c=profile(t+.09/n)
   const yaw=Math.atan2(a[1]-c[1],c[0]-a[0])
   const p=b.at(x,0,z,yaw)
   const top=middle(preset,h,x,z)-.384
   const sep=Math.hypot(x-entry.q[0],z-entry.q[1])
   const dist=(x-entry.q[0])*entry.off[0]+(z-entry.q[1])*entry.off[1]
   const door=sep<preset.width*.5+1.36&&dist>-1.45
   if(!door&&(!lod||j%2===0)){
      p.box(0,bottom*.5,.098,.117,bottom,.247,mist,'metal')
      if(lod===0)p.box(0,.452,.138,.243,.891,.332,steel,'metal')
   }
   if(door)continue
   const osc=Math.sin(12.79*t+preset.twist)+.31*Math.cos(31.416*t)
   const y=bottom+.262+.107*osc
   if(id==='opera'){
     const depth=.671+.29*osc
     const split=y+.271*(top-y)+.347*osc
     const angle=.411+.23*Math.sin(PI*4*t)
     p.box(0,(split+top)*.5,depth*.339,.332,top-split,depth+.267,
           j%7===0?edge:frost,'paint',angle)
     p.box(0,(split+y)*.5,depth*.339,.334,split-y,depth+.267,band,'coat',angle)
     if(lod===0)p.box((depth*.5+.082)*Math.sin(angle),split+.029,
               depth*.339+(depth*.5+.151)*Math.cos(angle),.117,.147,.103,light,'lit',angle)
   }else if(id==='hall'){
     const k=.62*osc
     p.line([0,y,.143],[k,top,.491],.114,frost,'paint',true)
     if(lod===0)p.line([.028,y,.296],[k+.026,top,.63],.041,light,'lit',true)
   }else{
     p.box(0,(y+top)*.5,.236,.143,top-y,.586,osc>.519?mist:frost,'metal')
     if(!lod&&j%2===0){
        p.line([0,y,.195],[1.73,top,.577],.062,skyBlue,'metal',true)
        p.box(0,y+.159,.554,.124,.276,.057,sun,'lit')
     }
   }
 }
}
const skyBlue=0x1171b1
export function civic(b,h,lod,outline){
 const preset=palette[h.name]
 const raw=reduceLoop(outline,lod===2?.239:lod===1?.046:0)
 // Always sample long elevations before applying their varying roof datum.
 const loop=raw.flatMap((p,j)=>{
   const next=raw[(j+1)%raw.length],limit=[1.68,3.37,9.78][lod]
   const count=Math.ceil(Math.hypot(next[0]-p[0],next[1]-p[1])/limit)
   return Array.from({length:count},(_,i)=>[mix(p[0],next[0],i/count),mix(p[1],next[1],i/count)])
 })
 const pad=new Pad(),entry=entryEdge(h,outline)
 const {bottom,id,band,wall,edge:accent}=preset
 const top=lift(loop,(x,z)=>middle(preset,h,x,z)+.016)
 const run=perimeter(loop),n=Math.max(1,Math.round(run.at(-1)/2.335))
 const uv=(j,k,p)=>[run[j]/run.at(-1)*n,p[1]/bottom]
 pad.grid([close(lift(loop,0)),close(top)],wall,windowGlass(),{uv,wrap:true})
 pad.ledge(loop,.014,.392,.154,mist,'stone')
 pad.ledge(loop,bottom-.23,.451,.451,frost,'paint')
 pad.ledge(loop,bottom+.184,.147,.46,band,'coat')
 if(!lod)pad.ledge(loop,bottom-.303,.081,.466,accent,'lit')
 if(id==='wing')pad.ledge(loop,7.57,.33,.391,frost,'metal')
 dome(b,pad,lod,preset,h,loop)
 pad.commit(b)
 const front=b.at(entry.q[0],0,entry.q[1],entry.yaw)
 const w=preset.width
 front.box(0,1.94,-.366,w+.53,3.845,1.152,ink,'metal')
 portal(front.at(0,0,.174),lod,w,id,band,{h:2.97,canopy:1.841})
 const size=id==='opera'?11.841:id==='wing'?8.671:6.255
 const cy=bottom+.64+size*.122
 front.box(0,cy,.443,size+.224,size*.263,.938,blue,'metal')
 sign(front,id,0,cy,.931,size,size*.232)
 if(lod===2)return
 studioFins(b,lod,h,loop,preset,entry)
 const near=lod===0
 for(const s of[-1,1]){
    const q=front.at((w*.5+.621)*s,0,.285)
    q.line([0,0,.023],[0,bottom-.067,.169],.155,band,'metal',true)
    if(near){
      q.box(0,1.581,.232,.223,1.641,.304,steel,'metal')
      q.box(0,1.946,.404,.139,.093,.058,accent,'neon')
      q.line([0,2.844,.159],[s*.406,3.694,1.729],.067,blue,'metal',true)
    }
 }
 if(id==='opera'){
   const p=front.at(.05,0,0)
   p.box(0,10.351,.381,12.48,2.662,1.341,blue,'ribs')
   for(let j=-16;j<=16;j++){
      const x=j*.34,level=.307+1.76*(.5+.5*Math.cos(x*1.924+.307*Math.sin(x*7)))**1.6
      const c=Math.abs(j)<6?light:Math.abs(j)<10?0x3b82ee:0xf64891
      p.box(x,10.352,1.114,.191,level,.165,c,'lit')
      if(near)p.box(x,10.478+level*.5,1.117,.162,.057,.171,frost,'lit')
   }
   if(near)for(const s of[-1,1]){
     p.box(s*6.085,10.362,1.13,.068,2.571,.079,coral,'lit')
     p.box(s*6.24,10.362,.937,.126,2.753,.355,frost,'coat')
   }
 }
}

// Echo is deliberately open at the centre. The three luminous laminations
// twist about a shared spindle and meet the small annulus above its beacon.
export function echo(b,item,lod){
 const p=b.at(item.x,0,item.z)
 const pad=new Pad()
 const n=lod===2?6:lod===1?14:34
 p.rod(0,.227,0,3.909,.434,mist,'stone',0,0,lod<2)
 p.rod(0,.512,0,3.871,.187,azure,'coat',0,0,lod<2)
 p.rod(0,.674,0,3.694,.166,frost,'metal',0,0,lod<2)
 p.rod(0,.84,0,2.91,.193,pane,'glass',0,0,lod<2)
 p.rod(0,6.9,0,.161,12.18,light,'lit')
 for(let k=0;k<3;k++){
    const point=(t,q,side)=>{
       const angle=turn*k/3+2.86*t+.13*side
       const r=mix(1.279+.84*Math.sin(t*PI),.38,t)+q*(.345+.763*Math.sin(t*PI))
       return [r*Math.cos(angle),.809+13.621*t,r*Math.sin(angle)]
    }
    const rows=[]
    for(const [q,v]of [[0,1],[1,1],[1,-1],[0,-1]])rows.push(seq(n,t=>point(t,q,v)))
    for(let i=0;i<4;i++)pad.strip(rows[i],rows[(i+1)%4],i%2===1?frost:[azure,sea,0x3d63bb][k],i%2===1?'paint':'glass',true)
    for(const j of[0,n])pad.grid([[rows[0][j],rows[1][j]],[rows[3][j],rows[2][j]]],frost,'metal',{flip:j===0})
    if(lod!==2)pipe(p,rows[1],.078,[light,0x74e8ff,sun][k],'lit',true)
 }
 pad.commit(p)
 p.rod(0,14.317,0,.981,.392,blue,'coat',0,0,true)
 p.put('ball',0,14.979,0,1.216,1.216,1.216,sun,'lit')
}
