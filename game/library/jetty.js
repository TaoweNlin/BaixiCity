import * as T from 'three'
import {Build,PI,TAU,drawOnce,decalText,foot,seeded} from './kit.js'
import {bench,bin,catenary,guardRail,streetlight,bollard} from './street.js'
import {arbor,scatter} from './arbor.js'
import {finish} from '../pipeline/finish.js'
import {blossom} from '../pipeline/bend.js'
import {deckY,seaStops,coastEdge,platformZ,rampLength,spanX,trackPoint} from './bay-line.js'
import {buildStop} from '../actors/coastal-stop/index.js'
import {pavement} from '../actors/coastal-stop/platform.js'
import {pierGarden} from './tide-garden.js'
const dark=0x142c43,blue=0x185577,aqua=0x008c97,chrome=0xb9c8c4,tin=0x646974,paper=0xfffcea,wood=0xad7653,flame=0xf79542,cold=0xa7f8ff
const side=[-1,1],quarter=PI*.5
let clearPanel
function weatherGlass(){
 if(clearPanel)return clearPanel
 const m=new T.MeshStandardMaterial({transparent:true,opacity:.173,color:0x97bcda,roughness:.258,metalness:.031,depthWrite:false})
 m.name='glass';m.userData.surface='glass';clearPanel=m
 return m
}
export const districtRail=seaStops
function hoop(b,x,y,z,c){
 const t=b.at(x,y,z)
 t.put('ring',0,0,0,.641,.641,.644,c,'rubber')
 for(const k of [0,1,2,3]){
  const a=k*PI*.5+.439
  t.box(.302*Math.sin(a),.302*Math.cos(a),.004,.092,.059,.064,paper,'canvas',0,-a)
 }
 t.box(0,.294,-.079,.143,.156,.15,dark,'metal')
}
function ramp(b){
 const L=rampLength,m=spanX,slope=deckY/L
 // Floor and rails are built along the same analytic line as collision.
 const beam=(x,y,w,h,color,mat,z0=0,z1=L)=>{
    const z=(z0+z1)*.5
    const length=Math.hypot(z1-z0,(z1-z0)*slope)
    b.box(x,y+slope*z,z,w,h,length,color,mat,0,0,-Math.atan(slope))
 }
 beam(0,-.178,m*2,.357,0xffffff,finish('quay'))
 for(const j of side){
   const x=(m-.123)*j
   beam(x,.004,.216,.029,0x987158,'wood')
   beam(x,-.246,.291,.366,blue,'paint')
   beam(x,.148,.095,.115,aqua,'paint')
   beam(x,.766,.042,.039,chrome,'metal')
   beam(x,1.077,.071,.071,chrome,'metal')
   for(let k=0;k<=10;k++){
    const z=L*k/10,y=slope*z
    b.rod(x,y+.546,z,.052,1.122,blue,'paint')
    b.box(x,y+.052,z,.186,.112,.184,dark,'metal')
    if(k%3===1){
      b.box(x,y+1.146,z,.126,.138,.131,dark,'metal')
      b.box(x,y+1.209,z,.104,.051,.102,0xffdfab,'neon')
    }
    if(k>0&&k<10&&k%3===2){
      b.rod(x,-.625+y*.5,z,.223,1.456+y,0x6f7069,'concrete',0,0,true)
      b.rod(x,-.524,z,.239,.144,dark,'rubber',0,0,true)
      b.line([x,-.04+y,z],[-x,-.04+y,z],.125,dark,'metal',true)
    }
    if(k%2===0)for(const d of side)b.rod(x-.066*j,y+.111,z+d*.057,.014,.026,chrome)
   }
   b.solid(x,L*.5,.189,L+.123,2.31,-.11,'rail')
   for(let i=1;i<=11;i++){
    const z=2*i
    b.box((m-.321)*j,.011+slope*z,z,.094,.012,.293,paper,'lit',0,0,-Math.atan(slope))
   }
 }
 beam(0,.006,.342,.013,0xffffff,finish('guide'))
 beam(1.273,.006,.061,.015,0xece9db,'paint')
 for(let i=1;i<=3;i++){
   const z=3.62+i*4.639,y=z*slope
   b.box(.168,y-.234,z,m*2,.135,.241,tin,'metal')
 }
 for(const x of [-2.891,2.891]){
   b.rod(x,1.632,.251,.082,3.281,blue,'paint')
   b.rod(x,.147,.251,.149,.291,dark,'metal')
   b.rod(x,2.418,.251,.104,.081,chrome)
 }
 b.box(0,3.304,.251,6.42,.147,.583,dark,'metal')
 for(const j of side)b.line([2.894*j,2.506,.25],[2.082*j,3.268,.249],.044,tin)
}
function destination(title,num){
 return drawOnce('sealine.label.'+num,1024,224,(g,w,h)=>{
  g.fillStyle='#11344f';g.fillRect(0,0,w,h)
  g.fillStyle='#f9f8ec';g.fillRect(0,211,w,12)
  g.fillStyle='#53d2cd';g.fillRect(0,0,w,10)
  g.beginPath();g.arc(119,109,75,0,TAU);g.fillStyle='#ffbb49';g.fill()
  decalText(g,num,119,109,71,'#0a2335',127,950,'Arial')
  decalText(g,title,476,86,95,'#fff5e5',488)
  decalText(g,num==='07'?'QINGYU PIER':'MIRROR BAY',474,172,35,'#84dccc',448,820,'Arial')
  g.fillStyle='#68d9c8';g.fillRect(746,36,4,149)
  decalText(g,'滨海线',879,91,52,'#fffbe8',214)
  decalText(g,'BAY LINE',879,158,27,'#86dfda',214,900,'Arial')
 })
}
function timberStop(b,lod){
 pavement(b,lod)
 const text=destination('镜湾中心','08')
 b.box(0,-.651,0,36.083,.282,8.046,blue,'paint')
 for(const j of side)for(let k=0;k<12;k++){
   const x=(k-5.5)*3.021
   b.box(x,-.413,3.94*j,2.913,.6,.157,0x9a6351,'wood')
 }
 const pane=weatherGlass()
 // A pair of pitched sail roofs step over one another beside the windbreak.
 for(const j of side){
   const t=b.at(j*7.11,0,-.262)
   for(const a of [-5.94,0,5.81])for(const z of [-1.842,1.41]){
     const h=z>0?3.16:3.613
     t.box(a,h*.5,z,.187,h,.182,dark,'metal')
     t.box(a,.117,z,.294,.23,.29,blue,'paint')
     t.box(a,h-.61,z,.202,.074,.202,flame,'paint')
     t.solid(a,z,.21,.21,h,0,'post')
     for(const k of side)t.line([a,h-.836,z],[a+.698*k,h-.046,z],.042,tin,'metal',true)
   }
   const n=lod?3:9
   for(let i=0;i<n;i++){
     const u=(i+.5)/n,z=(u-.5)*5.993
     const y=3.637+.412*Math.sin(u*PI)-.508*u+.21*j
     const pitch=-Math.atan((1.292*Math.cos(u*PI)-.508)/5.993)
     t.box(0,y,z,14.61,.141,6.284/n,paper,'canvas',0,0,pitch)
     for(const v of side)t.box(v*7.252,y-.111,z,.177,.226,6.303/n,aqua,'paint',0,0,pitch)
   }
   for(let i=0;i<4;i++){
    const s=i/3
    t.box(0,3.426-.478*s+.388*Math.sin(s*PI)+.21*j,(s-.5)*5.613,14.398,.144,.171,wood,'wood')
   }
   t.box(0,2.884,1.442,14.263,.149,.13,dark,'metal')
   t.box(0,2.799,1.441,12.648,.026,.098,cold,'neon')
   t.box(0,2.437,1.537,3.623,.837,.092,blue,'metal')
   for(const k of side)t.plane(0,2.437,1.601-.061*(k<0?2:0),3.54,.797,0xffffff,text,k>0?0:PI)
   for(const k of [-1,1])bench(t.at(k*1.863,0,-1.993),{shade:2})
   if(!lod)for(let k=0;k<8;k++){
    const x=k*1.813-6.32
    t.box(x,1.223,-2.607,.074,2.421,.094,dark,'metal')
    if(k<7)t.box(x+.903,1.434,-2.598,1.699,1.9,.024,0x789ea8,pane)
   }
 }
 for(const s of side)b.solid(s*8.785,-2.877,10.717,.117,2.38,0,'rail')
 for(const j of side){
   const p=b.at(j*9.381,0,-3.84)
   for(let k=-3;k<=3;k++)p.rod(k*1.842,.569,0,.052,1.114,dark,'metal')
   p.box(0,1.111,0,11.136,.053,.085,chrome,'metal')
 }
}
function edgeRail(b,x,a,end){
 const d=end-a,n=Math.ceil(Math.abs(d)/1.682)
 for(let i=0;i<=n;i++){
   const z=a+d*i/n
   b.rod(x,.539,z,.048,1.082,blue,'paint')
   b.rod(x,.058,z,.093,.123,dark)
   b.rod(x,1.065,z,.068,.057,tin)
 }
 for(const y of [.122,.583,1.088])b.box(x,y,(a+end)*.5,.054,.047,Math.abs(d),y>.9?chrome:blue,'metal')
}
export function seaPier(b,{stop=0,seed=7,lod=0}={}){
 const p=seaStops[stop],m=b.at(-.0,-deckY,coastEdge-platformZ)
 ramp(m)
 const text=destination(p.title,stop?'08':'07')
 for(const j of side)m.plane(0,2.851,.25-j*.12,3.614,.748,0xffffff,text,j>0?PI:0)
 m.box(0,2.851,.25,3.689,.799,.157,blue,'paint')
 if(stop===0)buildStop(b,{seed,lod})
 else timberStop(b,lod)
 for(const sideX of [-1,1]){
   // No physical deck outside these edges. The small section facing the
   // tram is only crossed by the door transfer, never by ordinary movement.
   b.solid(sideX*17.991,0,.18,8.16,4.86,-.52,'rail')
   b.solid(sideX*10.718,-3.974,14.977,.199,4.77,-.49,'rail')
   if(stop||sideX===1)edgeRail(b,17.838*sideX,-3.767,3.68)
   for(let i=0;i<6;i++){
    const x=6.027*(i-2.5),z=2.867*sideX
    b.rod(x,-1.346,z,.451,2.43,0x767b77,'concrete',0,0,true)
    b.rod(x,-1.222,z,.462,.296,0x265c5e,'rubber')
    b.box(x,-.682,z,1.529,.294,1.627,0x677176,'metal')
   }
 }
 b.solid(0,3.993,36.12,.093,4.383,-.189,'pier.safety',0)
 b.boxes.at(-1).mask=1|4
 b.solid(0,coastEdge-platformZ+.263,6.907,.442,1.133,-.4,'pier.entry')
 b.boxes.at(-1).mask=4
 for(const sideX of [-1,1]){
   b.anchor('sea',3.8*sideX,0,2.855,0,{action:'seaBoard',stop:p.id,title:'滨海线 · 上车',offset:3.8*sideX})
   b.anchor('light',4.765*sideX,2.646,.152,0,{color:0xe4f4ff,fixture:'canopy',power:7.78,reach:5.136})
 }
 pierGarden(b.at(14.172,0,-1.533),{seed,lod})
 b.solid(11.876,-1.393,.996,.896,1.739,0,'flowers.view')
 b.boxes.at(-1).mask=2
 if(!stop){
   const t=b.at(14.148,0,-3.824)
   t.box(0,1.064,0,7.418,.071,.081,chrome,'metal')
   for(const x of [-3.483,-1.714,.051,1.937,3.562])t.rod(x,.533,0,.052,1.113,blue)
 }
 hoop(b,17.718,.812,2.598,0xf36645)
}
export function bayTrack(b,{lod=0}={}){
 const start=seaStops[0].x-32,end=seaStops[1].x+31.581
 const count=Math.ceil((end-start)/(lod?4.57:2.159)),d=(end-start)/count
 for(let i=0;i<count;i++){
   const s=start+(i+.5)*d,q=trackPoint(s)
   const t=b.at(q.x,q.y,q.z,q.yaw)
   const w=d/Math.cos(q.yaw)
   t.box(0,-.391,0,w+.063,.437,2.9,0x62675b,'concrete')
   for(const j of side){
     t.box(0,-.104,j*.781,w+.049,.201,.105,0x626363,'metal')
     t.box(0,-.031,j*.781,w+.038,.068,.119,0xd9d4c8,'alloy')
     t.box(0,-.279,j*1.332,w+.051,.096,.078,blue,'paint')
   }
   const n=lod?2:4
   for(let j=0;j<n;j++)t.box(w*((j+.5)/n-.5),-.193,0,.191,.105,2.319,0x804e32,'wood')
 }
 const stations=[start+1,start+11]
 for(let k=0;k<12;k++)stations.push(seaStops[0].x+20.51+k*13.853)
 stations.push(seaStops[1].x+20.38,end-1.474)
 let previous
 for(let i=0;i<stations.length;i++){
   const s=stations[i],p=trackPoint(s),top=4.427
   const t=b.at(p.x,p.y,p.z,p.yaw)
   t.rod(0,-1.071,0,.515,1.911,0x81878a,'concrete',0,0,true)
   t.box(0,-.624,0,1.057,.395,5.741,0x747a7d,'concrete')
   for(const j of side){
     t.rod(0,1.974,j*2.457,.122,5.443,0xd6d1c2,'concrete',0,0,true)
     t.rod(0,.116,j*2.457,.18,1.294,0x377c78,'paint')
     t.rod(0,.612,j*2.457,.191,.127,paper,'paint')
     t.line([0,3.664,j*2.462],[0,top,j*1.754],.047,tin,'metal')
     for(let k=0;k<2;k++)t.rod(0,4.31,j*(1.432-.183*k),.076,.346,0xe9e8db,'ceramic')
   }
   t.box(0,top,0,.126,.138,5.247,tin,'metal')
   if(i%2===0||i===stations.length-1){
     const dock=i<3||i>=stations.length-3,color=dock?0xffd190:0xa3d4ec
     t.box(0,top+.136,2.44,.268,.284,.262,blue,'metal')
     t.box(0,top+.304,2.44,.196,.142,.211,color,'lit')
     t.anchor('navLamp',0,top+.395,2.44,0,{color,energy:dock?.721:.458,scale:dock?.619:.488})
   }
   t.rod(0,4.206,0,.044,.463,dark,'metal')
   if(previous)for(const n of [-1.316,0,1.316]){
      const a=trackPoint(previous,n),q=trackPoint(s,n)
      const height=p.y+(n===0?3.981:4.261)
      catenary(b,[a.x,height,a.z],[q.x,height,q.z],n===0?.051:.19,lod?5:12,.015,0x252e3c)
   }
   previous=s
 }
 for(const x of [start+1.687,end-1.909]){
  const p=trackPoint(x),t=b.at(p.x,p.y,p.z,p.yaw)
  t.box(0,.641,0,.281,.231,2.238,flame,'paint')
  for(const j of side){
   t.box(0,.311,j*.72,.177,.627,.193,dark,'metal')
   t.rod(0,.643,j*.721,.181,.391,dark,'rubber',0,PI*.5)
   t.box(0,.853,j*.798,.243,.123,.167,0xff4a30,'neon')
  }
 }
}
