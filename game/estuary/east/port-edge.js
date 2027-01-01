// On the older side of the ferry neighbourhood the same five-sided block
// carries two elevations. The port office has a deep, shaded ticket corner.
// The club steps away from the street in two planted, rounded galleries.
import {Pad,add,blend,seq,offset,boundary,edge,entryEdge,streetEdge,windowGlass,
  mist,sea,light,sun} from './skin.js'
import {marque} from '../brand.js'
import {balustrade} from '../ribbon.js'
import {sign} from './livery.js'
import {windowBay,counter,seat,vending,schedule} from './gallery.js'
import {portal,roofPlant} from './lobby.js'
import {board} from './boardwalk.js'
import {trough} from './planting.js'

const cream=0xfff1d4,pearl=0xf5f1e6,brick=0xbb6348,clay=0xda8e6b,wood=0xb9794f
const birch=0xe6b275,slate=0x42647e,teal=0x087683,indigo=0x21365a,reef=0x208e9c
const lip=4.826
const at=([x,z],y)=>[x,y,z]

function roundCornice(loop,r,lod){
 const N=loop.length
 return loop.flatMap((a,i)=>{
   const last=edge(a,loop[(i+N-1)%N]),next=edge(a,loop[(i+1)%N])
   const length=Math.min(last.l*.374,next.l*.374,r)
   const A=add(a,[last.u,last.v],length),C=add(a,[next.u,next.v],length)
   return seq([6,4,2][lod],t=>blend(A,a,C,t))
 })
}

function lounge(p,lod,w,i){
 const n=Math.max(1,Math.floor((w-5.92)/4.2))
 const shapes=new Pad()
 for(let j=0;j<n;j++){
   const x=(j-(n-1)*.5)*4.225
   const r=p.at(x,0,0)
   if(j%3===1){
      for(const s of [-1,1]){
         board(shapes,lod,(i+j+(s+1))%5,[x+s*.735,1.787,-1.452],2.663,.906,'stand',s*.121)
         r.box(s*.592,.341,-1.192,.452,.229,.637,wood,'wood')
         r.box(s*.767,2.432,-1.918,.733,.109,.931,wood,'wood')
      }
      continue
   }
   r.box(0,.631,-2.18,3.316,.412,.967,wood,'wood')
   r.box(0,.869,-2.128,3.357,.213,1.036,(j+i)%2?teal:clay,'paint')
   r.box(0,1.119,-2.563,3.358,.749,.231,(j+i)%2?reef:brick,'paint',0,0,-.13)
   r.rod(0,.559,-.845,.095,.813,slate,'metal')
   r.rod(0,.904,-.845,.681,.112,birch,'wood',0,0,true)
   if(lod)continue
   for(const s of [-1,1]){
     r.box(s*1.541,1.083,-2.096,.181,.384,1.059,wood,'wood')
     r.box(s*.919,1.211,-2.136,.679,.585,.29,cream,'canvas',s*.178,s*.058,-.249)
     r.rod(s*.303,1.083,-.837,.086,.228,s>0?teal:cream,'paint')
   }
   r.rod(0,3.568,-1.241,.021,1.361,slate,'metal')
   r.rod(0,2.931,-1.241,.383,.178,clay,'paint')
   r.rod(0,2.835,-1.241,.341,.035,0xffdfa3,'lit')
 }
 shapes.commit(p)
}
function publicHall(p,lod,w,corner,side){
 if(corner){
   counter(p,lod,teal,true,true)
   schedule(p,lod,sea,true)
   for(const s of [-1,1]){
      const e=p.at(s*2.397,0,0)
      e.rod(0,.696,-.773,.062,.956,slate,'metal')
      e.rod(0,.261,-.773,.209,.085,slate,'metal')
      e.rod(0,1.179,-.773,.094,.158,sun,'metal')
      e.box(0,1.082,-1.479,.054,.121,1.435,teal,'paint')
   }
 }else{
   const n=Math.floor((w-6.47)/3.631)
   for(let j=0;j<n;j++){
      const e=p.at((j-(n-1)*.5)*3.723,0,0)
      if(j===1&&side<0){
         vending(e,lod,teal,true)
         continue
      }
      if(j===2&&side>0)counter(e,lod,indigo,false,false)
      else seat(e,lod,teal,j+1)
      if(j===0||j===n-1)schedule(e,lod,teal,side<0)
      else{
         e.box(0,2.745,-2.975,3.264,1.161,.171,slate,'metal')
         sign(e,j===1?'sky':'terminal',0,2.741,-2.866,3.127,1.015)
      }
   }
 }
 p.box(0,3.972,-1.452,w-3.312,.076,.251,0xfff2c6,'lit')
 if(!lod){
    p.box(0,.607,-.062,w-.312,.043,.071,mist,'metal')
    p.box(0,1.26,-.041,w-.222,.047,.043,teal,'paint')
    for(let j=-3;j<=3;j++)p.box(j*.338,1.354,-.041,.211,.067,.042,cream,'paint')
 }
}

function street(b,h,pad,loop,lod,club){
 const axes=boundary(loop),inner=offset(loop,-3.135),entry=entryEdge(h,loop)
 const trim=club?brick:teal
 const apron=club?1.417:1.277
 pad.ledge(loop,.003,.037,apron,0xede4d4,'stone')
 if(lod<2)pad.ledge(offset(loop,apron-.123),.037,.011,.075,slate,'metal')
 pad.slab(loop,.004,.247,slate,'stone')
 pad.slab(loop,4.104,.539,indigo,'ribs')
 pad.ledge(loop,4.045,.149,.23,birch,'wood')
 const edgeBand=offset(loop,club?.884:.702)
 const deck=club?roundCornice(edgeBand,2.036,lod):edgeBand
 pad.slab(deck,4.451,lip-4.451,club?pearl:cream,'paint')
 if(lod!==2)pad.ledge(deck,4.475,.101,.069,trim,'metal')
 for(const [i,r]of axes.entries()){
    const {a,c,l,off}=r,[p]=streetEdge(b,a,c)
    const corner=Math.abs(off[0])>.4&&Math.abs(off[1])>.4,door=entry.a===a
    const busy=corner||off[0]>.9||off[1]>.9
    if(busy&&lod!==2){
       windowBay(pad,r,inner[i],inner[(i+1)%inner.length],club?0xf9ddb5:0xc9e2de)
       if(club)lounge(p,lod,l,i)
       else publicHall(p,lod,l,corner,off[1]>.8?-1:1)
    }else{
       const n=Math.max(2,Math.ceil(l/2.625))
       pad.grid([[at(a,.197),at(c,.197)],[at(a,4.162),at(c,4.162)]],
         club?0x88c6c6:0x94bfd3,windowGlass(),{uv:(i,j)=>[i*n,j]})
    }
    const n=corner?3:Math.round(l/2.701)
    for(let j=0;j<n;j++){
       if(lod===2&&j)break
       if(door&&Math.abs(j*l/n-entry.t)<2.67)continue
       const x=l*(j/n-.5),end=j===0
       p.box(x,2.179,.053,end?.318:.126,4.327,end?.277:.163,end?cream:slate,'metal')
       if(!lod&&end){
          p.box(x,.534,.112,.496,1.058,.4,clay,'stone')
          p.box(x,2.076,.202,.172,1.894,.105,trim,'metal')
          p.box(x,3.476,.189,.158,.729,.119,0xffe7ac,'lit')
       }
    }
    if(corner){
       p.box(0,3.939,.609,l-.549,.193,1.389,trim,'metal')
       p.box(0,3.823,1.291,l-.641,.064,.108,cream,'paint')
       for(const s of [-1,1]){
          p.line([s*(l*.5-.59),4.534,.162],[s*(l*.5-.59),3.971,1.218],.049,slate,'metal',true)
       }
       if(club){
          marque(p,h,6.32,1.533,5.326,1.004)
          p.box(0,5.326,.854,6.561,1.72,.302,indigo,'metal')
       }else{
          p.box(0,3.381,.122,5.874,.873,.384,indigo,'paint')
          sign(p,'tickets',0,3.383,.348,3.178,.724)
          if(!lod)for(const s of [-1,1])sign(p,s>0?'logo':'seal',s*2.193,3.393,.349,1.129,.566)
       }
    }else if(off[0]>.9){
       p.box(0,4.128,.845,l*.53,.181,1.832,trim,'metal')
       p.box(0,3.965,1.665,6.72,1.498,.296,indigo,'paint')
       marque(p,h,6.479,1.345,3.961,1.872)
       if(!lod)for(const s of [-1,1])for(let j=0;j<3;j++){
         const x=(s*(l*.254-j*1.102))
         p.line([x,4.501,.311],[x,4.157,1.696],.056,slate,'metal',true)
       }
    }
    if(door){
       const d=b.at(entry.q[0],0,entry.q[1],entry.yaw)
       portal(d,lod,4.319,null,trim,{h:3.139,canopy:0})
       d.box(0,3.786,.931,6.582,.212,1.979,cream,'metal')
       d.box(0,3.704,1.872,6.476,.088,.261,trim,'paint')
       d.box(0,4.434,.944,5.623,1.194,.602,indigo,'metal')
       marque(d,h,5.441,1.101,4.437,1.303)
       if(!lod)for(const s of [-1,1]){
          d.line([s*2.92,4.561,.38],[s*2.92,3.887,1.72],.043,slate,'metal',true)
          d.box(s*2.633,2.026,.183,.423,3.379,.468,clay,'stone')
          d.box(s*2.631,2.094,.434,.167,2.157,.064,0xffe8aa,'lit')
       }
       if(!club&&lod!==2){
          // The west wall's local right points south, towards the ferry.
          const s=d.at(-6.937,0,0)
          s.box(0,2.019,.141,3.729,2.684,.322,indigo,'metal')
          s.box(0,3.294,.314,3.74,.091,.168,teal,'metal')
          sign(s,'sky',0,2.677,.32,3.477,.951)
          sign(s,'air',0,1.711,.32,3.477,.824)
          s.box(0,1.113,.336,3.362,.091,.093,light,'lit')
       }
    }
 }
}
function terrace(b,pad,loop,lod,y,club,seed){
 const curb=offset(loop,-.117)
 pad.wall(curb,y,.217,slate,'metal')
 if(lod===2)return
 const glass=balustrade()
 pad.wall(curb,y+.194,.809,club?0xb0eee8:0xbde4ef,glass)
 pad.ledge(curb,y+1.002,.076,.08,club?wood:slate,'metal')
 for(const [j,r]of boundary(curb).entries()){
    const n=Math.max(1,Math.ceil(r.l/1.856))
    for(let i=0;i<n;i++){
       if(lod&&i%2)continue
       const x=r.a[0]+r.u*r.l*i/n,z=r.a[1]+r.v*r.l*i/n
       b.box(x,y+.646,z,.063,.942,.09,mist,'metal',r.yaw)
    }
    if(r.l<7.8||lod||r.off[1]<-.8)continue
    const [p]=streetEdge(b,r.a,r.c)
    if((seed+j)%3!==2)trough(p,lod,-r.l*.246,y+.003,-.446,2.267,j+seed)
    if(club&&r.l>13.5)trough(p,lod,r.l*.249,y+.003,-.446,2.463,j+seed+1)
 }
}

function upper(b,h,pad,loop,lod,club){
 const tint=club?0x9ecfca:0x94bed8
 const r=offset(loop,-(club?1.398:.874))
 const next=offset(loop,-(club?2.74:1.253))
 const middle=club?8.449:8.852,top=club?11.813:12.573
 for(const [story,y,end,run]of [[1,lip,middle,r],[2,middle,top,next]]){
    pad.glazed(run,y-.041,end-y+.092,tint,2.443)
    const k=story===2&&club?-1.691:club?-.308:.069
    const shape=offset(loop,k)
    const deck=club?roundCornice(shape,story===1?2.914:2.68,lod):shape
    pad.slab(deck,end-.302,.307,club?pearl:cream,'paint')
    pad.ledge(deck,end-.323,.136,.045,club?reef:slate,'metal')
    if(story===1)terrace(b,pad,deck,lod,end+.005,club,4)
    if(story===2&&club)terrace(b,pad,deck,lod,end+.005,club,7)
    for(const [i,wall] of boundary(run).entries()){
       const {l,a,c,off}=wall
       const [p]=streetEdge(b,a,c)
       const count=Math.ceil(l/(club?2.759:2.513))
       for(let j=0;j<count;j++){
          if(lod===2&&j)break
          const x=(j/count-.5)*l
          const thick=!j||(!club&&j%3===0)
          p.box(x,(y+end-.247)*.5,.12,thick?.251:.094,end-y-.146,thick?.412:.24,thick?pearl:slate,'paint')
          if(!lod&&thick)p.box(x,(y+end-.28)*.5,.337,.077,end-y-.545,.096,birch,'wood')
       }
       if(club||lod===2)continue
       if(off[0]<-.8||off[1]<-.8)continue
       const side=i%2?1:-1
       for(let j=0;j<(lod?4:8);j++){
         const x=side*(l*.5-.271-(j+.5)*(lod?.486:.243))
         p.box(x,(y+end-.301)*.5,.409,lod?.217:.117,end-y-.314,.492,j%3===0?clay:wood,'wood',side*.468)
       }
    }
 }
 const first=offset(loop,club?.749:.52)
 terrace(b,pad,club?roundCornice(first,2.18,lod):first,lod,lip,club,0)
 if(club){
    // A windbreak, sheltered table seating and nursery strips run along
    // the long side. The short return is kept clear as a service walk.
    const roof=roundCornice(offset(loop,-2.528),2.41,lod)
    pad.slab(roof,top+.003,.101,0x699a69,'green')
    b.box(-3.297,top+.139,-.112,11.426,.152,13.813,birch,'wood')
    b.box(-3.297,14.299,-3.789,11.391,.119,4.865,teal,'metal')
    b.box(-3.297,14.404,-3.793,11.286,.096,4.749,0x6eafb8,'glass')
    for(const x of [-8.611,-3.291,2.038])for(const z of [-5.84,-1.682])b.box(x,13.114,z,.142,2.313,.143,wood,'wood')
    if(lod!==2){
       for(let j=0;j<15;j++)b.box(-8.596+j*.758,14.479,-3.8,.114,.128,4.989,cream,'metal')
       for(let j=0;j<3;j++){
          const t=b.at(-7.261+3.72*j,top+.195,1.617)
          t.rod(0,.381,0,.119,.783,slate,'metal')
          t.rod(0,.749,0,.978,.134,cream,'paint',0,0,true)
          for(const s of [-1,1]){
             t.box(s*1.192,.31,0,.494,.621,1.179,brick,'wood')
             t.box(s*1.194,.62,0,.554,.126,1.211,pearl,'paint')
          }
       }
    }
    roofPlant(b.at(8.071,top+.094,-6.738),lod,4.287,2.517,.977)
 }else{
    const parapet=offset(loop,-.331)
    pad.ledge(parapet,12.553,.465,.243,clay,'stone')
    pad.ledge(parapet,13.018,.083,.308,pearl,'metal')
    if(lod!==2)for(const r of boundary(parapet)){
       const [p]=streetEdge(b,r.a,r.c)
       p.box(0,12.772,.035,r.l,.427,.113,slate,'paint')
    }
    roofPlant(b.at(6.127,12.59,-6.342),lod,4.581,2.495,1.19)
    b.box(-2.423,13.405,-3.45,6.196,1.665,4.372,slate,'ribs')
    b.box(-2.423,14.297,-3.45,6.443,.211,4.605,pearl,'paint')
    if(lod<2)for(let i=0;i<4;i++){
       const x=-6.512+i*4.021
       b.box(x,12.996,4.674,3.917,.128,5.379,slate,'metal',0,0,.127)
       b.box(x,13.062,4.693,3.837,.104,5.282,0x285474,'glass',0,0,.127)
       b.box(x,12.914,2.273,3.677,.751,.152,slate,'metal')
       if(!lod)for(const s of [-1,0,1])b.box(x+s*1.002,13.139,4.702,.041,.062,5.211,mist,'metal',0,0,.127)
    }
 }
}

export function tideOffice(b,h,lod,loop){
 const club=h.name==='临海俱乐部',pad=new Pad()
 street(b,h,pad,loop,lod,club)
 upper(b,h,pad,loop,lod,club)
 pad.commit(b)
}
