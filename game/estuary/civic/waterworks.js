// Reusable sculptural profiles and water jets. All curves have a shared
// parameterisation at each detail level, including the thin edge lights.
import {seeded,PI,TAU} from '../../library/kit.js'
import {Walk,pearl,satin,stone,tube,lit,leaf,white,navy,aqua,bronze,orange} from '../heart/form.js'
import {Water,surface} from '../heart/hydraulics.js'
import {ellipse} from './stencil.js'
const {min,max,cos,sin,sqrt,pow,abs}=Math
const rgb=[0x19d2eb,0x0d829e,0x2285dc,0x3655ab,0x854dd8,0xe65ca5,0xff8058,0xffc45e]
const beach=0xfff9df,coral=0xf75a51,gun=0x235577
function whisker(m,at,r,c,n,mat=satin){
 let p=at(0)
 const steps=[n,Math.ceil(n*.67),Math.ceil(n*.414)][m.lod]
 for(let i=0;i<steps;i++){
    const t=(i+1)/steps,q=at(t),v=typeof r==='function'?r:()=>r
    m.pipe(p,q,v(i/steps),c,mat,m.lod===0?9:6,v(t))
    p=q
 }
}
export function rainHarp(m){
 const {b,lod}=m
 const water=new Water(m,7229)
 const R=6.73
 // A cantilevered, tilted sound ring, tied to the plinth on both sides.
 const arch=(k,t,dy=0,z=0)=>[R*cos(PI*t)+k*.472*sin(PI*t),.68+9.224*sin(PI*t)+dy,
     z+k*(.946+1.512*sin(PI*t))*cos(PI*t*.42+.163)]
 const foundation=new Walk(ellipse(0,0,15.766,6.664,54))
 foundation.profile(m.page(satin),[[0,.172],[0,.434,navy],[-.102,.531,0xfdf2cf],[-.311,.531,bronze],[-.352,.43,0x225775],[-.362,.29,navy]])
 foundation.panel(m.page(tube),.016,.368,.046,aqua)
 for(const side of [-1,1]){
    const loc=b.at(side*R,0,0,side*PI*.5)
    loc.rod(0,.432,0,1.294,.365,navy,'stone',0,0,true)
    loc.rod(0,.641,0,1.269,.079,bronze,'brass',0,0,true)
    loc.rod(0,.704,0,1.044,.067,beach,'coat',0,0,true)
    const at=t=>arch(side,t)
    whisker(m,at,t=>.287+.153*cos(PI*t)**2,side>0?beach:0x2683ac,52)
    whisker(m,t=>arch(side,t,-.032,side*.314),.061,side>0?bronze:aqua,42,side>0?satin:tube)
    for(let i=1;i<17;i++){
       const t=i/17
       if(!lod||i%2===0)m.pipe(arch(1,t),arch(-1,t),.069,i%3?bronze:white,satin,7)
    }
    const N=lod===2?5:11
    for(let j=0;j<N;j++){
       const t=(j+.21)/N
       const h=.475+3.175*sin(t*PI*.89)
       const a=[side*(3.411+12.263*t),surface+.034,-7.986+5.044*t],c=[a[0]-side*(1.481+.734*sin(t*PI)),surface,a[2]+2.711]
       water.nozzle(a);water.stream(a,c,h,.073)
    }
 }
 const span=lod===2?9:23
 for(let i=0;i<span;i++){
    const t=.088+.824*(i+.5)/span
    const a=arch(1,t,-.261)
    const width=.066+.062*sin(i*7.43)**2
    const point=(u,v)=>[a[0]+width*(u-.5)*(1+.61*v)+.611*v,a[1]+(surface-a[1])*v*v,a[2]-1.181*v+.087*v*v]
    const shade=rgb[Math.floor(8*i/span)]
    const base=point(.5,1)
    m.pipe([a[0],a[1]-.349,a[2]],a,.082,shade,lit,7,.117,true)
    water.sheet(point,lod?1:2,lod?5:12,(i*.239)%1)
    if(lod===0)b.rod(base[0],surface-.062,base[2],.217,.081,shade,'lit',0,0,true)
 }
 // Sweeping jets and the peripheral night illumination extend past the
 // arch. Their pressure sources and impact locations are geometric.
 const count=lod===2?16:40
 for(let i=0;i<count;i++){
    const t=i*TAU/count+.05,r=17.812
    const a=[r*cos(t),surface+.028,r*sin(t)],c=[(r-2.491)*cos(t+.073),surface,(r-2.523)*sin(t+.073)]
    water.nozzle(a);water.stream(a,c,.677+1.481*cos(3*t)**2,.046,i%2===0)
    if(i%4===0)b.anchor('light',a[0],1.374,a[2],0,{fixture:'neon',color:rgb[Math.floor(i*8/count)],power:7.31,reach:8.64})
 }
 if(lod!==2){
   for(let j=0;j<12;j++){
      const p=b.at(0,0,j%2===0?-.62:.41).at((j-5.5)*.73,0,0)
      p.put('ring',0,.481,0,.679,.648,1,bronze,'brass',PI*.5)
      p.rod(0,.372,0,.276,.089,rgb[j%8],'lit')
   }
 }
}
function fan(m){
 const {b,lod}=m
 const W=new Water(m,47)
 // Centre of the second court faces the harbour. A helical pair of fins
 // catches coloured light while the upper lip spills a plane of water.
 const guide=(t,j,side=1)=>[side*((t-.5)*7.74+j*.327),.361+pow(t,.89)*5.181+j*.672*sin(PI*t),
    side*(-.37+sin(PI*t)*1.226+j*.263*sin(t*PI*.857))]
 for(const s of [-1,1]){
    for(const j of [-1,1])whisker(m,t=>guide(t,j,s),t=>.104+.044*sin(PI*t),j===1?bronze:navy,24)
    const n=lod===2?11:34
    for(let i=0;i<n;i++){
       const u=i/n,v=(i+1)/n
       const p=guide(u,-1,s),q=guide(v,-1,s),a=guide(u,1,s),b=guide(v,1,s)
       const color=s<0?0xf3fbff:rgb[Math.floor(8*i/n)]
       m.page(pearl).quad(p,q,b,a,color);m.page(pearl).quad(a,b,q,p,color)
    }
    const sheet=(t,f)=>{
       const a=guide(.517+.466*t,-1,s)
       return [a[0]+s*.728*f,a[1]-(a[1]-surface)*f*f,a[2]+s*.371*f]
    }
    W.sheet(sheet,[26,16,6][lod],[16,11,5][lod],s===1?.264:.714)
    for(let i=0;i<9;i++){
       const a=[s*(4.541+i*1.208),surface+.055,(-2.512+.427*i)*s],b=[a[0]-.733*s,surface,a[2]+1.611*s]
       W.nozzle(a);W.stream(a,b,1.183+.85*cos(i*.74),.044)
    }
 }
}
export function spray(m,p){
 const {h,b,lod}=m
 if(h.id==='P100'){fan(m);return}
 const index=Number(h.id.slice(1)),W=new Water(m,index*57)
 const R=p.w*.5-.931,T=p.d*.5-.931,small=min(R,T)
 const kid=h.id==='P025'
 const loop=lod===2?8:kid?12:18
 const primary=h.id==='S012'||h.id==='S013'||h.id==='S083'||h.id==='P173'
 const H=min(max(small,1.24),4.881)
 const color=[0x32c7cb,0x4fa4e7,0xffbc45,0xff7654][index%4]
 for(let i=0;i<loop;i++){
    const t=i*TAU/loop
    const x=R*.895*cos(t),z=T*.895*sin(t),radius=kid?.061:.043
    const a=[x,surface+.081,z]
    const c=[R*.454*cos(t+.276),surface,T*.454*sin(t+.276)]
    const rise=.277+H*(kid?.39:.66)*(.383+.617*cos(t*3.145)**2)
    W.nozzle(a);W.stream(a,c,rise,radius,i%2===0)
 }
 if(primary){
    const n=h.id==='S012'?8:5
    for(let i=0;i<n;i++){
       const alpha=i*TAU/n
       const phase=i/n
       const rise=(.81+.663*phase)*H
       const at=(u,t)=>{
          const a=alpha+.731*t+u*.081
          const r=small*(.206+.13*sin(t*PI))
          return [r*cos(a),.173+rise*t,r*sin(a)]
       }
       whisker(m,t=>at(0,t),t=>(1-.53*t)*.172,i%2?0xf9f8ee:color,22)
       whisker(m,t=>at(1,t),.031,i%2?bronze:aqua,18,tube)
       const dest=[small*.49*cos(alpha+.94),surface,small*.49*sin(alpha+.94)]
       W.stream(at(0,1),dest,.609,.067)
    }
    for(let j=0;j<3;j++){
       const a=j*TAU/3
       b.anchor('light',cos(a)*1.31,1.964,1.31*sin(a),0,{fixture:'neon',reach:5.3,power:6.12,color:j?0x42bfff:0xffbd65})
    }
 }else{
    const rise=kid?.922:H*.438
    b.rod(0,.289+rise*.5,0,.13,rise,color,'coat')
    b.rod(0,surface+rise,0,.652,.131,color,'coat',0,0,true)
    b.rod(0,surface+rise+.05,0,.42,.062,beach,'lit',0,0,true)
    const sheet=(u,t)=>{
      const a=u*TAU,r=.632+.526*t
      return [cos(a)*r,surface+rise*(1-t*t),sin(a)*r]
    }
    W.sheet(sheet,[37,22,10][lod],[9,6,3][lod],.761)
 }
}
export function reedIslands(m,w,bounds){
 const {b,lod,h}=m
 const rand=seeded(299*Number(h.id.slice(1))+1987)
 const n=Math.max(3,Math.min(23,Math.floor(w.L/5.426)))
 const slim=Math.min(bounds.w,bounds.d)<3.445
 for(let i=0;i<n;i++){
    const s=w.L*(i+.142+.525*rand())/n
    const q=w.base(b,s,slim?-.422:-.866)
    const H=.459+rand()*.682
    const k=rand()
    q.put('frond',0,.232,0,slim?.451:1.384,H*.61,slim?.372:.856,0x909989,'stone',0,rand()*.735,.238)
    if(lod===2)continue
    const reeds=lod?6:14
    for(let j=0;j<reeds;j++){
       const a=TAU*j/reeds
       const u=q.at(.442*cos(a),.308,(slim?.147:.318)*sin(a),PI*.5-a)
       const height=(.65+.433*sin(a*7+k*3.44))*H
       u.put('frond',0,height*.338,.124,.121,height,.098,j%3?0x82ba48:0x67a56b,'green',.321+.2*sin(a*5))
       if(j%4===1){
          u.rod(0,height*.443,.081,.014,height*.99,0x7baf57,'green',.171)
          u.put('ball',0,height*.921,.161,.071,.204,.071,0xb07348,'wood',.201)
       }
    }
    if(slim||i%2===1)continue
    const patch=w.base(b,s,-1.476)
    for(let j=0;j<4;j++){
       const X=cos(j*2.41)*.436,Z=sin(j*2.41)*.451
       patch.rod(X,surface+.023+j*.004,Z,.131+.109*k,.024,j%2?0x7cab32:0x538b5a,'green')
       if(!lod&&j===2){
          for(let f=0;f<6;f++){
             const leaf=patch.at(X,.386,Z,TAU*f/6)
             leaf.put('frond',0,.04,.055,.06,.149,.082,f%2?0xff9dc7:0xfff9fa,'coat',.862)
          }
          patch.put('globe',X,.454,Z,.071,.051,.071,0xffd265,'coat')
       }
    }
 }
}
export function swim(m){
 const {b,lod}=m
 for(const s of [-1,1]){
   for(let i=-1;i<=1;i++){
     const deck=b.at(s*13.667,0,i*2.32,s*PI*.5)
     deck.box(0,.65,0,.749,.486,.547,gun,'metal')
     deck.box(0,.886,-.04,.835,.125,.881,white,'paint')
     deck.box(0,.964,-.047,.736,.076,.78,0x176cbd,'rubber')
     if(lod===0)for(let j=-3;j<=3;j++)deck.box(0,1.004,j*.105,.684,.017,.022,0x579dd5,'rubber')
   }
   const side=b.at(8.32*s,0,s*3.746,s<0?PI:0)
   for(const k of [-1,1]){
     side.rod(k*.306,.55,0,.041,.888,0xd5eced,'metal')
     side.rod(k*.306,.638,.419,.041,.693,0xd5eced,'metal')
     whisker(m,t=>[s*(8.32+k*.306),.978+.228*sin(t*PI),s*(3.952-.211*cos(PI*t))],.044,white,14)
   }
   for(let i=0;i<3;i++)side.box(0,.312+.192*i,-.014,.641,.042,.111,navy,'metal')
 }
 for(let k=-1;k<=1;k+=2){
    b.box(0,surface+.043,k*1.16,27.822,.031,.031,iceTint,'coat')
    if(lod===2)continue
    for(let j=0;j<89;j++){
      const x=27.76*((j+.5)/89-.5)
      b.rod(x,surface+.046,k*1.16,.086,.258,j%4===1?white:abs(x)>10.28?coral:0xffc345,'paint',0,PI*.5)
    }
 }
}
const iceTint=0xe6fafa
