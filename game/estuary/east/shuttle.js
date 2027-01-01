// Low-floor transits use the same unbroken coachwork on two platforms.
// The platform-facing pair of doors is mirrored relative to a kerb stop.
import {PI,turn,Pad,step,seq,mix,rounded,pipe,steel,blue,azure,mist,ink,light,sun,
        coral,sea,frost,pane,measure,align,norm} from './skin.js'
import {sign} from './livery.js'

const tyre=0x182236,flint=0x233958,edgeTone=0xe4f5fa
const axles=[-2.981,3.452]
const glass=0x174364,half=1.241
const livery=[
 {body:0xf0f6fe,stripe:0x0bcaca,pin:sun,band:blue,side:'transit'},
 {body:0x2054b3,stripe:0x11ccd7,pin:coral,band:0x242864,side:'express'}
]
function bodyLoop(lod){
 const n=[16,10,6][lod],rounding=[6,4,2][lod],r=.582,rows=[]
 const point=(x,z,y=.246)=>rows.push([x,y,z])
 const side=s=>{
    const span=[]
    for(const center of axles){
       span.push([center-r,.263],[center-r,.487])
       for(let j=1;j<n;j++){
          const angle=j*PI/n
          span.push([center-r*Math.cos(angle),.487+r*Math.sin(angle)])
       }
       span.push([center+r,.487],[center+r,.263])
    }
    span.unshift([-5.437,.282]);span.push([5.133,.284])
    for(const [x,y] of s>0?span:span.reverse())point(x,s*half,y)
 }
 function corners(x,w,z,count,from,skipFirst,skipLast){
    for(let j=skipFirst?1:0;j<=count-Number(skipLast);j++){
       const t=(from-j/count)*.5*PI
       point(x+Math.cos(t)*w,z+Math.sin(t)*w,.28+.057*Math.abs(Math.cos(t)))
    }
 }
 side(1);corners(5.133,.681,.56,rounding,1,true,false)
 corners(5.133,.681,-.56,rounding,0,false,true);side(-1)
 corners(-5.437,.361,-.88,rounding,-1,true,false)
 corners(-5.437,.361,.88,rounding,-2,false,true)
 return rows
}
function shellPanel(p,lod,style){
 const rows=bodyLoop(lod),pad=new Pad()
 function rail(y,s=0){
    // Uniformly rake the windscreen and return to the belt at its base.
    return rows.map(([x,low,z])=>{
       const t=step(4.55,5.814,x)
       return [x-s*Math.sign(x)*step(4.3,5.43,Math.abs(x))-t*step(.95,2.781,y)*.299,
                   y<0?low:y,z*(1-s*.7)]
    })
 }
 const run=(a,c,tint,mat='coat')=>pad.grid([[...a,a[0]],[...c,c[0]]],tint,mat,{wrap:true})
 const arc=rail(-1,0),inner=rail(-1,.215)
 // Lower sides have actual holes around both axles.
 for(let i=0;i<arc.length;i++){
    const j=(i+1)%arc.length
    const a=arc[i],c=arc[j],u=inner[i],v=inner[j]
    if(Math.abs(a[0]-c[0])<.0001&&Math.abs(a[2]-c[2])<.0001)continue
    const n=norm([c[2]-a[2],0,a[0]-c[0]])
    const top=[c[0],1.126,c[2]],side=[a[0],1.126,a[2]]
    pad.face(a,c,top,side,style.body)
    if(!lod)pad.face(c,a,u,v,tyre,'rubber')
 }
 // No repeated wheel vertices in the glass and roof strips.
 for(let j=rows.length-1;j>0;j--)if(rows[j][0]===rows[j-1][0]&&rows[j][2]===rows[j-1][2])rows.splice(j,1)
 if(!lod){
    run(rail(1.126),rail(1.177,.012),style.stripe)
    run(rail(1.177,.012),rail(1.243,.016),flint)
 }else run(rail(1.126),rail(1.243,.016),style.stripe)
 run(rail(1.243,.016),rail(2.67,.027),glass,'glass')
 run(rail(2.67,.027),rail(2.822,.032),style.band)
 run(rail(2.822,.032),rail(2.99,.093),edgeTone)
 run(rail(2.99,.093),rail(3.063,.198),frost)
 const upper=rail(3.063,.198)
 pad.cap(upper.map(([x,y,z])=>[x,z]),3.063,frost,'paint')
 pad.commit(p)
 p.box(.0,.778,0,10.911,.982,1.997,tyre,'rubber')
 for(const side of [-1,1]){
   const q=p.at(0,0,0,side===1?0:PI)
   q.box(0,1.721,1.243,10.201,.076,.044,blue,'coat')
   q.box(0,2.751,1.212,10.131,.111,.073,edgeTone,'coat')
   if(lod===2){
      q.box(-.741,.77,1.248,2.709,.472,.046,style.stripe,'coat')
      q.box(.91,1.438,1.259,1.389,2.345,.094,blue,'paint')
      continue
   }
   for(const x of [-5.347,-3.902,-2.193,-.698,.121,1.738,2.957,4.099,5.081]){
      q.box(side*x,1.952,1.212,.09,1.47,.109,flint,'rubber')
      if(!lod)q.box(side*x,2.766,1.237,.055,.131,.047,steel,'metal')
   }
   for(const x of[-3.128,-1.524,-.281,2.324,3.51]){
      q.box(side*x,2.521,1.224,1.068,.038,.073,0x326782,'glass')
      if(!lod)q.box(side*x,2.243,1.242,.883,.024,.035,0x49779a,'glass')
   }
   for(const [x,w]of [[-4.536,1.352],[-.938,2.416],[2.226,.898],[4.642,.951]]){
      q.box(side*x,.305,1.234,w,.102,.063,style.side==='transit'?azure:edgeTone,'paint')
   }
   for(const centre of axles){
      const arch=seq(lod?9:16,k=>[side*(centre-.596*Math.cos(k*PI)),.487+.596*Math.sin(k*PI),1.236])
      pipe(q,arch,lod?.048:.038,flint,'rubber',true)
   }
   sign(q,style.side,-.988*side,.797,1.273,2.145,.53)
   // Sweep a feather-shaped stripe forward of each wheel arch.
   const brush=new Pad()
   for(const [x,w] of [[-5.31,1.12],[1.776,.961]]){
      const upper=seq(5,k=>[side*(x+k*w),.931-.161*k*k,1.273])
      const lower=seq(5,k=>[side*(x+k*w),.891-.436*k,1.273])
      brush.strip(lower,upper,style.stripe,'coat',side<0)
   }
   if(style.side==='transit'){
     // Both stripes climb over the wheel crown, following the fender trim.
     for(const [x,w,k] of [[-2.049,2.12,0],[1.774,.913,1],[4.113,.932,2]]){
       if(k===2&&side===1)continue
       const rail=(dy,lift)=>seq(7,t=>[side*(x+w*t),dy+.213*lift*t*t,1.264])
       brush.strip(rail(.366,0),rail(.46,.68),azure,'coat',side<0)
     }
   }
   brush.commit(q)
   if(!lod){
      for(const z of[-5.206,-3.689,-2.191,-.28,1.986,2.708,4.113,5.127]){
        q.box(side*z,.678,1.256,.013,.653,.026,flint,'metal')
        q.box(side*z,.494,1.274,.098,.053,.023,sun,'lit')
      }
      q.box(-1.101*side,.383,1.258,1.617,.026,.045,style.pin,'paint')
      q.box(3.543*side,2.787,1.251,.669,.096,.054,style.pin,'coat')
   }
   const gate=(x,w)=>{
     const px=side*x
     q.box(px,1.434,1.259,w,2.36,.084,tyre,'rubber')
     for(const k of[-1,1]){
       const y=px+k*w*.238
       q.box(y,1.575,1.299,w*.412,1.901,.037,0x193854,'glass')
       q.box(y,.432,1.307,w*.409,.198,.035,style.stripe,'paint')
       if(!lod){
         q.box(y,1.754,1.325,w*.405,.033,.017,style.stripe,'coat')
         q.box(y,1.013,1.324,w*.379,.069,.023,0xc9edf9,'paint')
         q.box(y,2.355,1.313,w*.409,.114,.017,flint,'glass')
         q.box(y,1.329,1.318,.039,1.731,.028,steel,'metal')
       }
     }
     q.box(px,.273,1.299,w,.062,.143,sun,'lit')
     q.box(px,2.656,1.244,w+.091,.086,.158,style.stripe,'paint')
     if(!lod)for(const k of[-1,1]){
        q.box(px+k*w*.515,2.031,1.27,.045,1.117,.087,frost,'metal')
        q.box(px+k*w*.533,2.613,1.304,.064,.066,.045,sun,'lit')
     }
   }
   gate(.934,1.419);gate(side===1?4.62:-4.623,side===1?.982:1.192)
 }
}
function wheel(p,lod){
 const detailed=lod===0
 p.rod(0,0,0,.506,.327,tyre,'rubber',PI/2,0,detailed)
 p.rod(0,0,.162,.341,.044,steel,'metal',PI/2,0,detailed)
 if(lod>0)return
 p.rod(0,0,.2,.298,.041,mist,'metal',PI/2,0,true)
 p.rod(0,0,.225,.133,.038,blue,'metal',PI/2,0,true)
 p.rod(0,0,.249,.097,.024,sea,'paint',PI/2,0,true)
 for(let i=0;i<9;i++){
    const a=turn*i/9,x=Math.cos(a),y=Math.sin(a)
    p.rod(x*.245,y*.245,.224,.042,.021,tyre,'rubber',PI/2)
    p.rod(x*.162,y*.162,.232,.018,.025,frost,'metal',PI/2)
 }
}
function nose(f,lod,style){
 const pad=new Pad()
 const z=x=>-.698+Math.sqrt(.681*.681-Math.max(0,Math.abs(x)-.56)**2)
 const N=lod?8:22
 const run=(w,h,d,k=0)=>seq(N,t=>{
    const x=(2*t-1)*w
    return [x,h+k*x*x,z(x)+d]
 })
 const rim=(w,y,h,depth,k,c,m='paint')=>pad.strip(run(w,y,depth,k),run(w,y+h,depth,k),c,m)
 rim(1.16,.588,.379,.069,.103,tyre,'rubber')
 rim(1.162,.91,.032,.083,.103,style.stripe,'lit')
 rim(1.064,.368,.079,.051,.011,blue,'metal')
 pad.strip(run(1.16,.967,.069,.103),run(1.16,.967,-.055,.103),tyre,'rubber')
 pad.strip(run(1.16,.588,-.055,.103),run(1.16,.588,.069,.103),tyre,'rubber')
 for(const k of[-1,1]){
   const ray=(w,y,d)=>seq(lod?4:8,t=>{
       const a=.418+t*w,x=a*k
       return [x,y+.137*a*a,z(x)+d]
   })
   pad.strip(ray(.673,.743,.084),ray(.673,.814,.086),0xceffff,'lit',k<0)
   pad.strip(ray(.658,.678,.082),ray(.658,.704,.084),style.stripe,'lit',k<0)
   if(!lod){
      f.box(k*.378,.818,.067,.022,.135,.028,steel,'metal')
      f.box(k*.354,.882,.067,.133,.018,.028,mist,'metal')
   }
 }
 pad.commit(f)
 f.box(0,.547,.054,.51,.16,.101,tyre,'rubber')
 f.box(0,.547,.113,.468,.128,.018,sun,'coat')
 f.box(0,.764,.057,.201,.127,.044,blue,'coat')
 sign(f,'logo',0,.764,.083,.19,.108)
}
function blind(p,identity,style,lod){
 const f=p.at(5.831,0,0,PI/2),r=p.at(-5.813,0,0,-PI/2)
 // Face the windscreens directly towards the platform approach.
 const board=''+identity
 f.box(0,2.479,-.244,1.665,.401,.132,tyre,'rubber',0,0,-.15)
 sign(f,board,0,2.488,-.167,1.576,.34,0,-.15)
 nose(f,lod,style)
 r.box(0,2.091,.018,1.538,.741,.081,ink,'rubber')
 sign(r,style.side,0,2.106,.067,1.451,.389)
 for(const side of [-1,1]){
   const cheek=f.at(side*.881,.503,-.095,side*.471)
   cheek.box(0,0,0,.171,.098,.071,steel,'metal')
   cheek.box(0,0,.039,.103,.041,.019,0xddfeff,'lit')
   const tail=r.at(side*.98,1.081,-.024,side*.269)
   tail.box(0,0,.016,.219,1.376,.123,ink,'rubber')
   tail.box(0,.09,.084,.145,1.012,.039,coral,'lit')
   tail.box(0,-.468,.079,.121,.093,.044,sun,'lit')
   if(!lod){
      f.line([side*.381,1.249,-.026],[side*.582,1.982,-.132],.018,ink,'rubber',true)
      f.line([side*.48,1.881,-.124],[side*.751,2.089,-.163],.016,ink,'rubber',true)
      const arm=f.at(1.006*side,2.629,-.491)
      arm.line([0,0,0],[side*.35,0,.361],.043,flint,'metal')
      arm.box(side*.342,-.169,.347,.128,.375,.152,style.body,'coat',side*.327)
      arm.box(side*.329,-.183,.267,.119,.222,.046,mist,'glass',side*.327)

   }
 }
 if(!lod){
    r.box(0,.79,.05,1.449,.476,.088,blue,'grate')
    r.box(0,.475,.065,.488,.169,.046,sun,'paint')
    for(let j=0;j<4;j++)r.box(0,.657+j*.091,.105,1.401,.027,.033,steel,'metal')
    f.box(0,1.18,-.013,1.233,.057,.072,style.stripe,'lit')

 }
}
function rooftop(b,lod,style){
 const pad=new Pad()
 pad.slab(rounded(.029,0,8.5,1.718,.463,lod?1:4),3.042,.186,edgeTone,'paint')
 pad.slab(rounded(-3.484,0,2.242,1.972,.221,lod?1:4),3.192,.127,mist,'coat')
 pad.commit(b)
 if(lod===0){
    for(let j=0;j<6;j++)b.box(-1.683+j*.568,3.256,0,.467,.092,1.616,steel,'ribs')
    for(const z of[-.463,.463]){
       b.rod(-3.581,3.329,z,.362,.052,tyre,'grate',0,0,true)
       b.rod(-3.581,3.367,z,.093,.048,mist,'metal')
       b.box(1.959,3.297,z,1.14,.178,.564,frost,'paint')
       b.box(1.959,3.413,z,.933,.087,.421,steel,'grate')
    }
    for(const s of[-1,1]){
       b.box(-.503,3.168,s*.897,6.252,.064,.089,style.body,'coat')
       b.box(3.741,3.253,.784*s,.718,.071,.063,style.stripe,'paint')
    }
 }
}
export function parkedCoach(b,item,lod){
 const airport=item.name.startsWith('机场')
 const row=Number(item.name.at(-1))
 const p=b.at(item.x,0,item.z,airport?0:PI),style=livery[airport?1:0]
 p.solid(0,0,11.62,2.52,3.24,0,'coach.parked')
 shellPanel(p,lod,style)
 for(const x of axles)for(const s of[-1,1]){
    const v=p.at(x,.506,s*1.073,s===1?0:PI)
    if(lod!==2)wheel(v,lod)
    else{
      v.box(0,.0,0,.951,.979,.379,tyre,'rubber')
      v.box(0,.0,.206,.56,.537,.047,steel,'metal')
    }
 }
 const id=airport?'air':row===2?'uptown':row===4?'east':'bus'
 if(lod<2){
    blind(p,id,style,lod)
    rooftop(p,lod,style)
    sign(p,id,2.285,2.187,1.299,.91,.247)
    sign(p,id,-2.936,2.173,-1.299,.98,.253,PI)
 }else{
    p.box(5.772,.796,0,.117,.146,1.568,light,'lit')
    p.box(.0,3.146,0,7.951,.198,1.579,edgeTone,'paint')
 }
}
