import {Panels,pi,tau,signs,bar,lineRun,samples,white,pale,porcelain,silver,steel,
    carbon,ink,blue,deep,turquoise,foam,aqua,lemon,orange,rose,honey} from './envelope.js'
import {badge,board} from './art.js'

const verdigris=0x12796f,green=0xa8e657,red=0xff5321,midnight=0x23374f
export function stadiumLight(f,lod,tint=blue,H=9.46){
 const y=H-.62
 f.solid(0,0,.553,.533,H+.366,0,'lamp')
 f.box(0,y*.5,0,.201,y,.207,white,'metal')
 f.box(0,.629,0,.454,1.249,.432,tint,'paint')
 f.anchor('light',0,H-.673,.616,0,{fixture:'street',power:33.5,color:0xdbefff,reach:14.734})
 if(lod===2){
    f.box(0,H-.168,.244,2.367,1.084,.244,pale,'paint',0,0,.633)
    return
 }
 f.rod(0,.151,0,.344,.299,steel,'metal')
 f.rod(0,y-.149,0,.166,.663,steel,'metal')
 f.box(0,y+.127,.055,2.219,.106,.105,midnight,'metal')
 for(const side of signs){
    const t=f.at(.553*side,H-.161,.214)
    t.box(0,0,0,1.032,1.098,.127,carbon,'metal',0,0,.634)
    t.box(0,-.079,.106,.926,.997,.118,0xfefdea,'lit',0,0,.634)
    if(lod)continue
    t.box(0,-.115,.168,1.027,.064,.062,steel,'metal',0,0,.634)
    t.box(0,-.115,.168,.061,1.068,.05,steel,'metal',0,0,.634)
    bar(t,[0,-.617,-.209],[0,.037,-.077],.049,steel)
    bar(f,[0,y-.638,0],[side*.852,y+.094,.042],.033,silver)
 }
 if(!lod){
    for(const h of [1.271,1.492])f.rod(0,h,0,.184,.123,orange,'paint')
    for(let j=0;j<7;j++)f.box(.104,1.811+j*.321,0,.092,.069,.347,steel,'metal')
 }
}

function hoop(f,lod){
 // The cantilever and backboard stay with the field's long axis. The
 // collision post sits behind the baseline and the hoop centre is 3.05 m.
 f.solid(0,0,.583,.847,3.785,0,'post')
 f.solid(0,2.191,1.863,.145,1.064,2.897,'backboard')
 f.box(0,.94,0,.55,1.88,.758,blue,'rubber')
 f.box(0,2.034,0,.263,3.527,.291,white,'paint')
 bar(f,[0,3.674,0],[0,3.194,2.078],.114,steel)
 f.box(0,3.438,2.186,1.837,1.087,.086,lod===2?white:0x8ac8e8,'glass')
 if(lod===2)return
 f.box(0,.182,0,.619,.36,.772,deep,'paint')
 f.box(0,1.617,.388,.542,.178,.047,lemon,'paint')
 f.box(0,2.212,0,.294,.147,.303,orange,'paint')
 bar(f,[0,2.697,0],[0,3.222,1.728],.067,steel)
 for(const side of signs){
   bar(f,[0,3.485,1.156],[side*.669,3.813,2.111],.034,white)
   f.box(side*.872,3.437,2.243,.053,1.083,.047,white,'paint')
   f.box(0,3.437+side*.521,2.242,1.788,.046,.044,white,'paint')
   f.box(0,3.26+side*.216,2.246,.616,.039,.048,white,'paint')
   f.box(side*.289,3.264,2.246,.041,.433,.043,white,'paint')
 }
 f.box(0,2.91,2.23,1.861,.109,.116,deep,'rubber')
 f.box(0,3.036,2.33,.167,.11,.176,red,'paint')
 const edge=(t,h=0)=>[(.23-.09*h)*Math.cos(tau*t),3.05-.425*h,2.561+(.23-.09*h)*Math.sin(tau*t)]
 const n=lod?9:16
 lineRun(f,samples(n,t=>edge(t)),.023,red)
 if(lod)return
 // The diamonds taper into a second ring. Wound wire, not a solid cone.
 for(const h of [0,.5,1]){
   lineRun(f,samples(12,t=>edge(t,h)),.006,white)
 }
 for(let j=0;j<12;j++){
   const a=j/12,c=(j+.5)/12,d=(j+1)/12
   const v=edge(c,.5)
   for(const h of [0,1]){
     bar(f,edge(a,h),v,.0058,white)
     bar(f,edge(d,h),v,.0058,white)
   }
 }
}

function centreNet(f,lod){
 // A shallow parabolic sag, with the cord edging at regulation height.
 const width=12.813,end=width*.5
 const at=t=>[(t-.5)*width,.915+.155*(2*t-1)**2,0]
 f.solid(0,0,width+.235,.094,.992,0,'fence')
 for(const s of signs){
   f.rod(s*end,.555,0,.063,1.111,verdigris,'metal')
   f.rod(s*end,1.115,0,.081,.064,white,'metal')
 }
 const n=lod===2?4:lod?8:22
 lineRun(f,samples(n,at),.033,pale)
 if(lod===2)return
 const g=new Panels(f),mesh=g.mat('paint')
 const thread=(p,q,d,tint)=>{
    const a=[p[0]+d[0],p[1]+d[1],p[2]],c=[q[0]+d[0],q[1]+d[1],q[2]]
    mesh.face(p,a,c,q,tint);mesh.face(p,q,c,a,tint)
 }
 const total=lod?51:136
 for(let j=0;j<total;j++){
   const t=j/total,P=at(t)
   thread([P[0],.079,0],P,[lod?.024:.012,0],midnight)
 }
 for(let j=1;j<(lod?4:10);j++){
   const h=j/(lod?4:10)
   const s=t=>{const [x,y]=at(t);return [x,.079+(y-.079)*h,.008]}
   for(let k=0;k<n;k++)thread(s(k/n),s((k+1)/n),[0,lod?.017:.011],midnight)
 }
 f.box(0,.501,0,.043,.897,.04,white,'canvas')
 f.box(0,.084,0,width,.035,.045,verdigris,'rubber')
 g.close()
}

function rebound(f,lod,tint){
 // The rebound fence only guards the two short ends, so both sides remain
 // accessible. Separate the two courses at the post instead of z-fighting.
 const w=16.831
 f.solid(0,0,w+.12,.109,3.102,0,'fence')
 f.box(0,.23,0,w,.438,.103,tint,'paint')
 f.box(0,3.071,0,w,.066,.083,tint,'metal')
 for(let j=0;j<=6;j++){
   const x=(j/6-.5)*w
   f.box(x,1.561,0,.086,3.121,.093,carbon,'metal')
 }
 if(lod===2)return
 f.box(0,.478,0,w,.067,.11,white,'paint')
 f.box(0,1.748,0,w,.042,.072,steel,'metal')
 for(let i=1;i<12;i++){
    if(i%2===0)continue
    f.box((i/12-.5)*w,1.777,0,.037,2.555,.047,steel,'metal')
 }
 if(lod)return
 const g=new Panels(f),grid=g.mat('metal')
 for(let j=1;j<96;j++){
   if(j%8===0)continue
   const x=(j/96-.5)*w
   const a=[x,.49,0],p=[x+.014,.49,0],q=[x+.014,3.04,0],v=[x,3.04,0]
   grid.face(a,p,q,v,verdigris);grid.face(a,v,q,p,verdigris)
 }
 for(let k=1;k<14;k++){
   const y=.49+2.56*k/14
   const a=[-w*.5,y,.018],p=[w*.5,y,.018],q=[w*.5,y+.016,.018],v=[-w*.5,y+.016,.018]
   grid.face(a,p,q,v,verdigris);grid.face(a,v,q,p,verdigris)
 }
 g.close()
}

function sideline(f,lod,k){
 const tint=k?verdigris:deep
 f.solid(0,0,5.473,.365,3.256,0,'scoreboard')
 f.box(0,2.727,0,5.544,1.553,.181,tint,'paint')
 for(const s of signs)f.box(2.16*s,1.239,0,.167,2.484,.161,tint,'metal')
 if(lod===2)return
 for(const s of signs){
    const p=f.at(0,0,0,s<0?pi:0)
    board(p,k?'tennis':'hoops',0,2.731,.118,5.236,1.314)
    p.box(0,3.377,.096,5.554,.067,.247,white,'metal')
 }
 f.box(0,3.514,0,5.874,.093,.509,k?green:orange,'paint')
 if(!lod)for(let j=0;j<6;j++)f.box((j-2.5)*.849,3.412,.194,.69,.033,.047,0xffedbd,'lit')
}
function umpire(f,lod){
 f.solid(0,0,.941,1.328,1.972,0,'seat')
 f.box(0,1.812,0,.714,.161,.594,green,'rubber')
 f.box(0,2.084,-.259,.714,.469,.098,verdigris,'paint')
 for(const s of signs){
    bar(f,[.411*s,0,.623],[.315*s,1.791,.144],.037,white)
    bar(f,[.411*s,0,-.623],[.315*s,1.791,-.179],.037,white)
    if(lod<2)f.box(s*.345,2.028,0,.064,.083,.578,white,'metal')
 }
 if(lod===2)return
 for(let j=1;j<7;j++){
    f.box(0,.269*j,.613-j*.065,.671,.047,.148,j%2===0?blue:green,'metal')
 }
}

export function ballpark(b,lod){
 for(const s of signs){
    const yaw=-s*pi*.5
    hoop(b.at(-770.5+s*14.986,0,-240,yaw),lod)
    rebound(b.at(-770.5+s*16.383,0,-240,yaw),lod,deep)
    rebound(b.at(-770.5+s*16.383,0,-218,yaw),lod,verdigris)
    for(const v of signs){
       stadiumLight(b.at(-770.5+s*16.016,0,-229+v*20.32,Math.atan2(-s,-v)),lod,v===1?verdigris:deep,8.726)
    }
 }
 centreNet(b.at(-770.5,0,-218,pi*.5),lod)
 umpire(b.at(-770.5,0,-226.873),lod)
 sideline(b.at(-770.5,0,-249.834),lod,0)
 sideline(b.at(-777.753,0,-208.403,pi),lod,1)
}
