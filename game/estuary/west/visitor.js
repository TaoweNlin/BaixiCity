import {plan,ellipse,tau,pi,white,steel,silver,orange,lemon,carbon,honey,
 deep,turquoise,pale,porcelain,ink,bar,lineRun,samples} from './envelope.js'
import {roofFace} from '../north/upper-skin.js'
import {drawOnce} from '../heart/ink.js'
const {sin,cos,min,max,hypot,abs}=Math
const walnut=0xb96b37,blue=0x106dc4,cloud=0xc4f7fb
const text=[
 ['白帆码头','BAIFAN    /    VISITOR CENTRE','#1047a7'],
 ['双湾七区','CITY MODEL   ·   1 / 150','#096f82'],
 ['云湾线','TRAM   /   BAIFAN STATION','#0d4776'],
 ['海棠市集','HARBOR MARKET   /   PIER','#e55228']
]
export function fascia(k){
 const [word,small,base]=text[k]
 return drawOnce('白帆游客厅 '+k,1024,256,c=>{
    c.fillStyle=base;c.fillRect(0,0,1024,256)
    const icon=(path,col)=>{c.fillStyle=col;c.fill(new Path2D(path))}
    c.fillStyle='#fbd33f';c.beginPath();c.arc(133,129,99,0,tau);c.fill()
    icon('M48 166 Q106 112 111 53 L125 165Z','#183a75')
    icon('M145 37 Q196 82 211 155 Q168 141 134 165Z','#fff')
    icon('M37 182 Q106 145 240 183 Q104 223 37 182','#13bddd')
    icon('M62 191 Q102 171 201 187 Q127 183 62 203','#f4fffb')
    c.font='950 128px Microsoft YaHei';c.fillStyle='#fff'
    c.fillText(word,275,151)
    c.fillStyle='#d6faff';c.font='bold 35px Arial';c.fillText(small,284,212,640)
    for(let i=0;i<3;i++){
       c.save();c.translate(864+38*i,61)
       icon('M0 67 L30 0 H53 L23 67Z',i?'#5bceee':'#ffdb43')
       c.restore()
    }
 },{bright:1.57})
}
function sailSign(q,lod,k){
 q.box(0,4.891,.571,7.856,2.136,.404,white,'coat')
 q.box(0,4.875,.793,7.642,1.995,.058,ink,'metal')
 q.plane(0,4.872,.826,7.474,1.876,white,fascia(k))
 if(lod===2)return
 q.box(0,4.876,.341,7.622,1.93,.061,deep,'coat')
 q.plane(0,4.879,.303,7.485,1.869,white,fascia((k+1)%4),pi)
 for(const s of [-1,1]){
    q.box(s*3.467,5.978,.417,.069,.744,.58,carbon,'metal')
    q.rod(s*3.801,4.896,.846,.034,1.761,lemon,'lit')
    q.box(s*3.511,4.019,.853,.632,.035,.046,lemon,'lit')
 }
 q.box(0,3.794,.784,7.419,.049,.071,0x80faff,'lit')
}
// The corolla is a tessellated glass vault with a separately seated
// oculus. The same facets supply the upper traversal surface.
function fan(g,h){
 const {lod,b}=g
 const r=roofFace(h.id,lod),n=[6,4,2][lod],bands=[9,6,4][lod]
 const drop=p=>[p[0]+h.x,p[1]+h.y,p[2]+h.z]
 const at=(u,t,lift=0)=>{
    const r=.116+.884*t
    const a=u*tau+.437*t
    const y=10.943-2.441*r*r+.214*sin(t*pi)*sin(12*tau*u)
    return [cos(a)*r*12.315,y+lift,-.976-sin(a)*r*10.468]
 }
 const p=g.mat('glass'),color=[0x1464cc,0x23bed4,0x4a9ccb,0x27d1c8,0x1f87cb,0x4975c6]
 for(let j=0;j<12;j++){
    for(let i=0;i<n;i++)for(let k=0;k<bands;k++){
       const u=(j+i/n)/12,U=(j+(i+1)/n)/12,v=k/bands,V=(k+1)/bands
       const a=at(u,v),c=at(U,v),d=at(U,V),e=at(u,V)
       const col=k===bands-1?deep:color[j%6]
       p.face(a,e,d,c,col)
       r(drop(a),drop(e),drop(d),drop(c))
    }
    if(lod<2||j%2===0)lineRun(b,samples(bands,t=>at(j/12,t,.048)),.069,j%3===0?lemon:white,'metal')
 }
 if(lod<2){
    for(const t of [.192,.524,.792,1])lineRun(b,samples(12*n,u=>at(u,t,.038)),.034,white)
 }
 b.rod(0,10.987,-.976,1.627,.221,orange,'coat',0,0,true)
 b.rod(0,11.091,-.976,1.431,.053,lemon,'lit',0,0,true)
 for(let i=0;i<12;i++){
    const k=tau*i/12,y=11.123
    b.at(0,0,-.976,k).box(0,y,.907,.066,.044,.611,white,'metal')
 }
 const top=[h.x,11.113,h.z-.976]
 for(let i=0;i<24;i++)r(top,drop(at(i/24,0,.141)),drop(at((i+1)/24,0,.141)))
}
const seat=(b,lod,x,z,yaw)=>{
 const q=b.at(x,0,z,yaw)
 q.solid(0,0,3.997,.743,.971,0,'lobby.seat')
 for(const i of [-1,1]){
    q.box(i*1.646,.228,0,.097,.447,.648,ink,'metal')
    q.box(i*1.646,.598,-.318,.097,.669,.093,ink,'metal',0,0,-.131)
 }
 if(!lod){
    for(let i=0;i<6;i++)q.box(0,.466,-.267+i*.112,3.996,.074,.097,honey,'wood')
    for(let i=0;i<3;i++)q.box(0,.591+i*.153,-.241-i*.032,3.996,.124,.065,honey,'wood',0,0,-.196)
    for(const s of [-1,0,1])q.put('ring',s*1.677,.575,.013,.429,.435,.739,ink,'metal',0,pi*.5)
 }else{
    q.box(0,.441,0,3.996,.103,.627,honey,'wood')
    q.box(0,.746,-.302,3.996,.382,.071,honey,'wood')
 }
}
function promenade(g){
 const {b,lod}=g
 for(const k of [-1,1]){
    seat(b,lod,k*11.21,-3.271,-k*pi*.5)
    seat(b,lod,k*11.21,3.364,-k*pi*.5)
    const q=b.at(k*11.222,0,0)
    q.rod(0,.353,0,.737,.692,porcelain,'stone',0,0,true)
    q.rod(0,.647,0,.784,.14,deep,'metal',0,0,true)
    q.rod(0,.728,0,.675,.052,0x6d4e3d,'wood')
    q.solid(0,0,1.47,1.47,1.179,0,'lobby.garden')
    for(let i=0;i<(lod===2?7:24);i++){
       const p=q.at(0,0,0,i*2.4)
       p.plant(0,.837+sin(3*i)*.126,.341,.58,.683,.622,i%2?0x429674:0x73b345)
       if(!lod)p.put('ball',0,1.115+.109*cos(i),.337,.142,.114,.141,i%4?0xff7564:0xffd639,'coat')
    }
 }
 const ceiling=6.212
 for(const [r,s]of [[8.477,4.464],[9.223,5.051],[9.774,5.736]]){
    const rib=ellipse(0,0,r,s,lod?32:72)
    g.sweep(rib,ceiling-.485,rib,ceiling-.134,steel,'metal',true)
    const v=ellipse(0,0,r+.13,s+.138,lod?32:72)
    g.sweep(rib,ceiling-.482,v,ceiling-.482,0xb4f6ff,'lit')
    g.sweep(v,ceiling-.482,v,ceiling-.109,ink,'metal')
 }
 for(let i=0;i<14;i++){
    const a=i*tau/14,x=9.463*cos(a),z=4.868*sin(a)
    b.rod(x,5.774,z,.218,.253,deep,'metal')
    b.rod(x,5.612,z,.192,.061,0xffe2a5,'lit')
    if(i%2===0)b.anchor('light',x,4.789,z,0,{fixture:'canopy',color:0xffecae,power:13.671,reach:8.35})
 }
 if(lod<2){
   for(let j=-10;j<=10;j++)b.box(j*.747,6.038,0,.275,.301,8.581,walnut,'wood')
   for(const k of [-1,1]){
     b.box(0,6.009,k*5.884,14.148,.102,.108,lemon,'lit')
     b.box(0,.029,k*5.513,17.68,.008,.122,orange,'coat')
     for(let j=0;j<4;j++)b.box((j-1.5)*4,.034,k*5.513,2.888,.009,.065,deep,'coat')
   }
 }
}
export function visit(b,h,lod){
 const g=plan(b,h,lod)
 const q=g.b
 // A floating upper storey rests only on paired columns. The middle
 // floor is a public passage, with open thresholds on all four sides.
 g.cap(g.loop,.017,0xdde6eb,'stone')
 if(lod<2){
    for(const x of [-4.292,-3.708]){
       q.box(x,.024,10.318,.094,.013,9.379,orange,'coat')
       q.box(x,.023,15.981,.094,.015,1.872,orange,'coat')
    }
    for(let i=0;i<5;i++)for(const k of [-1,1])q.box(-4+k*.103,.036,6.244+.584*i,.268,.012,.056,orange,'coat',-.719*k)
 }
 g.cap(g.rim(.64),6.182,porcelain,'paint',true)
 g.sweep(g.rim(.642),6.183,g.rim(.642),6.661,deep,'metal')
 g.lip(6.294,6.602,1.351,white,'paint',.64)
 g.lip(6.257,6.322,1.216,0x59e6ff,'lit',.637)
 g.windows(6.514,7.972,1,1.583)
 g.deck(7.893,.622,1.016,white,'paint',0xdce6ed)
 g.lip(8.083,8.33,1.04,blue,'coat')
 g.lip(7.956,8.039,1.095,lemon,'lit')
 let marker=0
 for(const side of g.sides){
    const {L,f,nx,nz}=side
    if(L>=7.61){
       const k=nz>.69?1:nx<-.72?0:nz<-.74?2:3
       if(L>8.7&&(nz>0||nx<-.835||nx>.913||nz<-.991))sailSign(f,lod,k)
       if(lod<2){
         const n=max(3,Math.ceil(L/1.983))
         for(let j=0;j<n;j++)f.box((j/n-.5)*L,7.267,.066,.101,1.667,.223,silver,'metal')
       }
    }
    if(L>5.11){
       for(const k of [-1,1]){
          const u=f.at(k*(L*.5-.512),0,-.59)
          u.rod(0,.269,0,.461,.536,deep,'coat',0,0,true)
          u.rod(0,3.324,0,.298,5.944,white,'metal',0,0,true)
          u.solid(0,0,.72,.72,6.269,0,'lobby.pier')
          u.rod(0,.616,0,.345,.132,turquoise,'lit')
          if(lod<2){
             u.rod(0,3.847,0,.312,.159,orange,'coat')
             u.line([0,3.661,0],[-k*min(2.671,L*.318),6.221,.718],.149,white,'metal')
             u.line([0,3.661,0],[0,6.191,-1.318],.112,steel,'metal')
          }
       }
    }else{
       // One line in frontage coordinates for the collision stencil at
       // every tier. The edge overlap of the visible panel is independent.
       f.solid(0,-.072,L+.019,.139,6.14,0,'lobby.wall')
       const u=f.at(0,0,-.072)
       if(lod===2)f.box(0,3.126,-.072,L+.025,6.153,.153,cloud,'glass')
       else u.box(0,3.126,0,L+.021,6.15,.153,marker%3?cloud:white,marker%3?'glass':'coat')
       if(!lod)for(const s of [-1,1]){
          u.box(0,.114,s*.079,L+.029,.242,.122,deep,'metal')
          u.box(0,3.778,s*.079,L+.029,.157,.122,honey,'wood')
          u.box(-L*.5,2.987,s*.071,.115,5.963,.103,steel,'metal')
       }
    }
    marker++
 }
 fan(g,h)
 promenade(g)
 g.close()
}
