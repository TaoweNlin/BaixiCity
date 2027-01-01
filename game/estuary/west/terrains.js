import {readingXs} from './benches.js'
import {ground} from '../plan.js'
import {Panels,bar,lineRun,samples,pi,tau,signs,white,pale,porcelain,steel,silver,carbon,ink,
        deep,aqua,turquoise,foam,orange,lemon,rose,honey,cedar} from './envelope.js'
import {jumpY,jumpWidth,jumpDepth,jumpDeck,target,climb,run,halfStairs,stairRun,standsAt} from './profile.js'

const sapphire=0x1554ad,tangerine=0xf7582c,sky=0x68cbde,lime=0xc3e454,milk=0xfff0cc
const indigo=0x233957,jade=0x148383,coast=0x165972,copper=0xe79e60,brick=0xbc5144
const lerp=(a,c,u)=>a+(c-a)*u
const line=(f,a,b,w,col)=>f.line(a,b,w,col,'paint',false)

// The take-off line sits above a sloping surface. The visible skin and
// the ground sampler are the same function, not two independent ramps.
function pad(g,floor,lod){
 const top=g.mat('rubber'),trim=g.mat('paint')
 const n=lod===2?22:lod?36:64
 const p=(j,r,y=target.lift)=>{
   const a=tau*j/n,x=r*target.rx*Math.cos(a),z=target.z-r*target.rz*Math.sin(a)
   return [x,floor(x,z)+y,z]
 }
 for(let j=0;j<n;j++){
    const A=p(j,1),B=p(j+1,1)
    trim.face(p(j,1,-.046),p(j+1,1,-.046),B,A,sapphire)
    const bands=lod===2?[[1,.917,white],[.917,.522,sapphire],[.522,.492,white],[.492,.277,tangerine]]:
      [[1,.968,indigo],[.968,.917,white],[.917,.836,sapphire],[.836,.772,j%3===0?lime:sapphire],
       [.772,.522,0x197bb7],[.522,.492,white],[.492,.291,tangerine],[.291,.277,milk]]
    for(const [r,v,col]of bands)top.face(p(j,r),p(j+1,r),p(j+1,v),p(j,v),col)
    top.face(p(j,.277),p(j+1,.277),p(j,0),null,lemon)
 }
}

function rampRails(f,lod,point,low,side){
 const front=side===1,range=front?[[-jumpWidth,-1.371],[1.371,jumpWidth]]:[[-jumpWidth,jumpWidth]]
 const z=side*jumpDepth
 for(const [start,end]of range){
   const length=end-start,N=Math.ceil(length/1.306)
   for(let j=0;j<=N;j++){
      const x=lerp(start,end,j/N),H=point(x,z)[1],top=H+1.029
      f.rod(x,H+.419,z,.061,1.22,white,'metal')
      f.rod(x,top,z,.093,.122,front?orange:lime,'paint')
      if(lod===2)continue
      f.rod(x,H+.142,z,.097,.313,indigo,'metal')
   }
   const n=Math.ceil(length/.416)
   for(let j=0;j<n;j++){
      const a=lerp(start,end,j/n),c=lerp(start,end,(j+1)/n)
      const x=(a+c)*.5,y=low(x,z),Y=point(x,z)[1]
      f.solid(x,z,c-a+.018,.111,Y-y+1.098,y-.036,'fence')
   }
   for(const h of lod===2?[1.03]:[.288,.657,1.03]){
      lineRun(f,samples(lod===2?N:n,t=>point(lerp(start,end,t),z,h)),h>1?.051:.027,h>1?white:steel,'metal')
   }
 }
 if(front){
   // Keep the centre clear above the lip. The low front contact only
   // prevents walking through the retaining face from the landing pad.
   const y=low(0,z)
   f.solid(0,z,2.788,.099,point(0,z)[1]-y-.058,y-.069,'jump.lip')
 }
}

function aerial(f,h,lod){
 const g=new Panels(f),deck=g.mat('rubber'),skin=g.mat('paint')
 const floor=(x,z)=>ground(h.x+x,h.z+z)-h.y
 const point=(x,z,off=0)=>[x,jumpDeck(x,h.y+floor(x,z))-h.y+off,z]
 const n=lod===2?18:lod?28:52
 const W=jumpWidth,D=jumpDepth
 for(const [a,c,col]of [[-D,-1.751,sapphire],[-1.751,-1.642,white],[-1.642,-1.244,turquoise],
   [-1.244,1.244,0x197db4],[1.244,1.642,turquoise],[1.642,1.751,white],[1.751,D,sapphire]]){
    deck.grid(n,2,(u,v)=>point(W*(2*u-1),lerp(c,a,v)),col)
 }
 for(const s of signs){
    const z=s*D
    for(let j=0;j<n;j++){
        const a=W*(j/n*2-1)*s,c=W*((j+1)/n*2-1)*s
        const U=point(a,z),V=point(c,z)
        skin.face([a,floor(a,z)-.078,z],[c,floor(c,z)-.078,z],V,U,j%2?indigo:sapphire)
        if(lod<2&&Math.abs(a)<4.574){
           const p=(x,dy)=>point(x,z+.017*s,dy)
           skin.face(p(a,-.112),p(c,-.112),p(c,-.016),p(a,-.016),lime)
        }
    }
    rampRails(f,lod,point,floor,s)
 }
 const top=jumpY-h.y
 f.box(0,top+.006,.071,2.712,.011,3.74,tangerine,'rubber')
 f.box(0,top+.021,1.798,2.698,.027,.188,white,'paint')
 const tip=g.mat('paint')
 for(let k=0;k<3;k++)for(const s of signs){
    const z=1.189-.893*k
    const P=(x,Z)=>[x,top+.023,Z]
    const a=P(0,z),c=P(s*.831,z-.518),u=P(s*.831,z-.711),v=P(0,z-.199)
    if(s>0)tip.face(a,c,u,v,k===0?lemon:white)
    else tip.face(c,a,v,u,k===0?lemon:white)
 }
 // A deep blue bow and two forward stanchions support the rope flanks.
 const bow=t=>{
    const a=.083+t*(pi-.166)
    return [-4.473*Math.cos(a),top-1.104+4.882*Math.sin(a),-D-.016-.017*Math.sin(a)]
 }
 lineRun(f,samples(lod===2?12:lod?20:40,bow),.139,white,'paint')
 for(const s of signs){
   const heel=bow(s<0?0:1)
   const y0=floor(heel[0],heel[2])-.11
   f.box(heel[0],(y0+heel[1])*.5,heel[2],.286,heel[1]-y0+.134,.318,indigo,'paint')
   f.box(heel[0],y0+.172,heel[2],.368,.366,.383,lemon,'paint')
   const X=1.589*s
   const high=top+2.874
   f.rod(X,(top+high)*.5,D,.105,high-top+.285,orange,'paint')
   f.rod(X,high+.039,D,.154,.185,pale,'paint')
   const t=s>0?.615:.385
   bar(f,[X,high,D],bow(t),.067,sapphire)
   for(const z of [-D,D])f.solid(X,z,.221,.225,3.141,top-.11,'post')
   if(lod<2){
      f.rod(X,top+1.215,D,.126,.247,white,'paint')
      line(f,[X,high-.098,D],point(4.447*s,D,1.03),.023,steel)
      for(let j=0;j<7;j++){
         const k=(j+.5)/7
         const t=s>0?.501+.432*k:.499-.432*k
         const origin=bow(t)
         const v=point(origin[0],-D,1.033)
         if(origin[1]>v[1])bar(f,origin,v,.022,steel)
      }
      for(let i=0;i<7;i++){
         const x=X+s*(i+1)*.419
         line(f,point(x,-.731,.017),point(x,.731,.017),.028,0xffecbf)
      }
   }
 }
 pad(g,floor,lod)
 g.close()
}

// A family of flat reading landings, each reached by three 129 mm risers.
// Both side cheeks close under the stair tread and the seat decks leave
// three clear 1.6 m aisles aligned with the view to the river.
function stairs(f,lod){
 const W=halfStairs
 for(let j=0;j<4;j++){
   const start=(2-j)*run
   for(let i=0;i<3;i++){
      const z=start-(stairRun[i]+stairRun[i+1])*.5
      const d=stairRun[i+1]-stairRun[i],y=standsAt(z)
      const shade=j%2?0xcfdddb:porcelain
      f.box(0,(y-.088)*.5,z,2*W,y+.088,d,i===2?honey:shade,i===2?'wood':'stone')
      if(lod===2)continue
      f.box(0,y-.053,z+d*.5+.009,2*W,.092,.018,i===2?coast:shade,'paint')
      if(!lod){
         f.box(0,y+.004,z+d*.5-.041,2*W,.008,.029,white,'paint')
         for(const x of [-5.686,0,5.686])f.box(x,y-.053,z+d*.5+.027,1.126,.033,.019,0xffdea1,'lit')
      }
   }
   const h=(j+1)*3*climb
   for(const [k,x]of readingXs.entries()){
      const z=start-1.333
      const p=f.at(x,h,z)
      const tint=[jade,coast,brick,copper][(k+2*j)%4]
      p.solid(0,0,3.827,.563,.467,-.063,'bench')
      p.box(0,.144,0,3.714,.412,.472,porcelain,'stone')
      p.box(0,.394,0,3.859,.137,.598,lod===2?tint:honey,lod===2?'paint':'wood')
      if(j===1&&k%2===0||j===3&&k%2===1){
         p.anchor('bench',0,.006,.026,0,{seatHeight:.464,action:'sit',title:'坐下眺望云渡川'})
      }
      if(lod===2)continue
      p.box(0,.302,.246,3.699,.078,.063,tint,'paint')
      for(const s of signs){
         p.box(s*1.837,.347,0,.092,.216,.591,tint,'paint')
         if(!lod)p.box(0,.462,s*.089,3.716,.013,.017,cedar,'wood')
      }
   }
 }
 const H=12*climb
 f.solid(0,-3.386,2*W,.145,H+1.141,0,'fence')
 f.box(0,H*.5,-3.391,2*W,H+.017,.166,coast,'paint')
 for(const s of signs){
   const X=s*(W-.072)
   f.box(X,H+.518,-3.366,.113,1.186,.117,white,'metal')
   for(let j=0;j<4;j++){
     const y=(j+1)*3*climb,z=(1.5-j)*run
     f.solid(X,z,.148,run+.023,y+1.157,0,'fence')
     f.box(X,y*.5,z,.137,y+.067,run+.006,coast,'paint')
     f.box(X,y+.484,z,.089,1.106,.105,white,'metal')
     f.box(X,y+.124,z,.159,.19,.168,copper,'paint')
     const p=t=>[X,1.058+climb*3*(j+.5+t),z+(.5-t)*run]
     bar(f,p(0),p(1),.059,white)
     if(lod<2)for(const u of [.326,.658])bar(f,[X,y,z+(.5-u)*run],p(u),.035,steel)
   }
 }
 f.box(0,H+1.088,-3.354,2*W,.097,.119,copper,'paint')
 if(lod<2)for(let i=0;i<22;i++)f.box((i-10.5)*1.045,H+.564,-3.373,.078,1.134,.071,white,'metal')
}

function shelf(f,lod){
 const r=f.at(0,0,-3.467,pi)
 for(let j=0;j<4;j++){
    const p=r.at((j-1.5)*5.622,0,0)
    p.box(0,.813,.035,4.647,1.616,.073,indigo,'paint')
    p.box(0,1.649,.171,4.884,.146,.559,coast,'paint')
    p.box(0,.196,.162,4.683,.367,.406,honey,'wood')
    p.solid(0,.137,4.744,.442,1.748,-.019,'shelf')
    if(lod===2)continue
    for(const s of signs)p.box(s*2.259,.923,.211,.102,1.329,.378,copper,'wood')
    for(let k=0;k<3;k++){
       const height=.388+k*.409
       p.box(0,height,.216,4.541,.072,.397,honey,'wood')
       const n=lod?12:28
       for(let i=0;i<n;i++){
          const x=4.316*((i+.5)/n-.5),w=4.316/n
          const hue=[0xebdec7,brick,0xfba759,jade,0x4493be,0xe3d07a,0xcfe6e9][(i*5+j*2+k)%7]
          const h=.209+.108*Math.abs(Math.cos(i*7.51+j*2+k))
          p.box(x,height+.032+h*.5,.223,w*.916,h,.254,hue,'paint')
          if(!lod&&i%3!==0)p.box(x,height+.184,.357,w*.622,.039,.019,milk,'paint')
       }
    }
 }
}

function canopy(f,lod){
 const H=12*climb
 for(const side of signs){
    const b=f.at(5.77*side,0,-1.925)
    const g=new Panels(b),shell=g.mat('paint')
    const pt=(u,v,dh=0)=>{
      const x=11.144*(u-.5),z=3.294*(.5-v)
      return [x,4.866+.553*Math.sin(2*pi*u)*side+.407*Math.sin(v*pi)+.102*z+dh,z]
    }
    const n=lod===2?8:lod?14:28,m=lod?3:7
    shell.grid(n,m,pt,(i,j)=>i%7===0?porcelain:pale)
    shell.grid(n,m,(u,v)=>pt(u,v,-.194),honey,true)
    for(const v of [0,1])for(let j=0;j<n;j++){
       const u=(j+v)/n,t=(j+1-v)/n
       shell.face(pt(u,v,-.194),pt(t,v,-.194),pt(t,v),pt(u,v),v?coast:jade)
    }
    for(const u of [0,1])for(let j=0;j<m;j++){
       const v=(j+1-u)/m,w=(j+u)/m
       shell.face(pt(u,v,-.192),pt(u,w,-.192),pt(u,w),pt(u,v),coast)
    }
    for(const u of [.066,.587,.931]){
       const top=pt(u,.927,-.112),x=top[0],z=top[2]
       b.box(x,(top[1]+H)*.5,z,.138,top[1]-H,.173,coast,'metal')
       b.solid(x,z,.172,.165,top[1]-H,H,'column')
       bar(b,[x,top[1]-.902,z],pt(u,.107,-.147),.055,white)
       if(lod<2){
          bar(b,[x,top[1]-.676,z],pt(Math.min(1,u+.11),.541,-.123),.037,copper)
          bar(b,[x,top[1]-.676,z],pt(Math.max(0,u-.11),.541,-.123),.037,copper)
       }
    }
    b.solid(0,0,11.086,3.24,.31,4.654,'roof')
    if(lod<2)for(let j=0;j<=12;j++){
       lineRun(b,samples(m,v=>pt(j/12,v,.018)),.021,white)
       if(!lod&&j%2)lineRun(b,samples(m,v=>pt(j/12,v,-.219)),.031,0xffdeab,'lit')
    }
    g.close()
 }
}

export function terrains(b,h,lod){
 if(h.id!=='S136'&&h.id!=='S138')return false
 const f=b.at(h.x,0,h.z)
 if(h.id==='S136')aerial(f,h,lod)
 else if(h.id==='S138'){
    stairs(f,lod)
    shelf(f,lod)
    canopy(f,lod)
 }else return false
 return true
}
