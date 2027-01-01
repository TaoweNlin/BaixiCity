// Truck traffic and marked walking lines are separate from the public road
// system. All centre curves come from the same station plan as the asphalt.
import {drawing,frame} from '../plan.js'
import {PI,turn,seq,entryEdge} from './skin.js'
import {Mark,amber,chalk,clay,cool,edgeBlue,gravel,grim,joint,pale,pool,wash} from './marking.js'
import {bayPlan} from './distribution.js'
const slate=0x6d7d90,grey=0x9aa7b3,ghost=0x8999a9
function street(m,name,start,end,sign=0,quiet=[],double=false,merge=0){
 const w=drawing.ways.find(a=>a.name===name)
 const f=frame(w.points),a=f.measure(...start).s,c=f.measure(...end).s
 const A=f.at(a),C=f.at(c),h=w.w*.5
 const path=[[A.x,A.z],...f.lines.filter(q=>q.s>a+.01&&q.s<c-.01).map(t=>[t.x,t.z]),[C.x,C.z]]
 m.band(path,w.w-.12,slate,merge?.024:.008)
 for(const k of [-1,1]){
    if(merge){
       // Lift the approach pavement over the trunk edge only within
       // the measured bell mouth. Clip each kerb at its own tangent hit.
       const side=(h-.317)*k
       const v=f.at(a,side),V=f.at(c,side)
       const rim=[[v.x,v.z],...f.lines.filter(q=>q.s>a+.01&&q.s<c-.01).map(q=>[q.x-side*q.v,q.z+side*q.u]),[V.x,V.z]]
       const dir=merge>0?1:-1,cut=-Math.abs(merge)
       if(dir>0)rim.reverse()
       const pts=[rim[0]]
       for(let j=1;j<rim.length;j++){
          const p=pts.at(-1),q=rim[j]
          if((q[1]-cut)*dir<0){
             const u=(cut-p[1])/(q[1]-p[1])
             const X=p[0]+u*(q[0]-p[0])
             if(Math.hypot(p[0]-X,p[1]-cut)<.169)pts.pop()
             pts.push([X,cut])
             m.line(X,cut,X-k*1.86,cut,.153,chalk,.029)
             break
          }
          pts.push(q)
       }
       m.band(pts,.153,chalk,.028)
    }else m.band(path,.153,chalk,.021,(h-.317)*k)
    if(double&&m.lod<2)m.band(path,.061,amber,.022,(h-.536)*k)
 }
 for(let i=a+4.367;i<c-1.6;i+=5.314){
    const q=f.at(i)
    if(quiet.some(([lo,hi])=>q.x>lo&&q.x<hi))continue
    if(!sign)m.block(q.x,q.z,.127,2.479,amber,.026,q.yaw)
 }
 for(let i=a+8.213;i<c-1.73;i+=19.782){
    for(const t of sign?[sign]:[-1,1]){
       const q=f.at(i+(t<0&&!sign?-4.576:0),sign?0:t*h*.479)
       if(quiet.some(([lo,hi])=>q.x>lo&&q.x<hi))continue
       m.arrow(q.x,q.z,sign?2.113:1.449,3.541,q.yaw+(t<0?PI:0),chalk,.034)
    }
 }
}
function crossing(m,x,z){
 m.block(x,z,3.027,8.282,pool,.024)
 for(let j=-4;j<=4;j++)m.block(x,z+j*.912,2.831,.428,chalk,.033)
 for(const t of [-1,1])m.block(x+2.743*t,z-t*2.176,.183,3.86,chalk,.026)
}
function apron(p,lod,k){
 const m=new Mark(lod)
 if(k.code==='shop'){
    // At z -533 the west return to W185 starts to curve; the two outer
    // markings therefore stop 1.2 m short of the inner inspection road.
    for(const [i,x]of k.bays.entries()){
       m.block(x,2.604,4.447,4.196,slate,.015)
       for(const s of [-1,1]){
          m.band([[x+s*2.169,.521],[x+s*2.169,4.162],[x+s*2.617,4.71]],.133,chalk,.024)
          if(lod===0)m.line(x+s*.983,1.373,x+s*.983,4.218,.172,joint,.018)
       }
       m.bar(x,.979,3.803,.723,.186,amber,.027)
       m.block(x,2.75,3.701,1.991,edgeBlue,.022)
       m.stencil('0'+(i+1),x,2.733,1.271,0,chalk,.036)
       if(lod<2)m.vee(x,4.201,1.933,.583,0,clay,.033)
    }
    m.block(0,2.864,3.136,5.231,ghost,.015)
    for(const s of [-1,1])m.line(s*1.531,.433,s*1.531,5.498,.136,pool,.027)
    for(const z of [2.09,3.683])m.vee(0,z,1.512,.772,PI,chalk,.031)
    m.commit(p)
    return
 }
 const h=k.code==='cross'?14.678:k.code==='scan'?14.745:11.511
 const order=k.code==='scan'?pool:amber
 for(const [i,x] of k.bays.entries()){
    const t=2.011
    m.block(x,h*.5+.32,3.992,h-.334,slate,.014)
    for(const s of [-1,1]){
       m.band([[x+s*t,.437],[x+s*t,h],[x+s*2.661,h+1.068]],.133,chalk,.021)
       if(lod<2){
          m.line(x+s*.989,1.316,x+s*.989,h-2.793,.212,joint,.016)
          m.line(x+s*1.853,1.513,x+s*1.853,4.618,.082,order,.027)
       }
    }
    m.bar(x,1.203,3.697,.821,.257,amber,.029)
    m.block(x,h-1.463,3.791,2.528,edgeBlue,.023)
    m.stencil('0'+(i+1),x,h-1.463,1.59,0,chalk,.037)
    if(lod<2){
       m.vee(x,3.921,1.926,1.071,PI,order,.03)
       m.vee(x,5.443,1.926,1.071,PI,chalk,.03)
    }
 }
 // The short marked aisle leads directly to the staffed central door.
 m.block(0,h*.5+.818,2.849,h+1.684,ghost,.016)
 for(const s of [-1,1])m.line(1.452*s,.717,1.452*s,h+1.61,.163,order,.034)
 for(let j=2.616;j<h;j+=3.963)m.vee(0,j,1.38,1.267,PI,chalk,.032)
 m.commit(p)
}

function loading(m,k){
 if(k.code==='cross'){
   street(m,'双向交叉装卸道',[920.8,-647],[1028,-645],0,[[977,987]],true)
   crossing(m,982,-645.74)
   m.band([[982,-670],[982,-649.845]],.27,amber,.025,-1.462)
   m.band([[978.5,-625.62],[978.5,-635.1],[982,-639.464],[982,-641.494]],.27,amber,.025,-1.462)
   for(const x of [946,963,997,1014]){
      m.line(x-5.9,-663.253,x+5.9,-663.253,.153,amber,.027)
      if(m.lod<2)m.bar(x,-662.637,11.67,.94,.433,joint,.028)
   }
   m.block(934.969,-658.33,5.863,6.028,edgeBlue,.016)
   m.stencil('A',934.969,-658.335,4.041,0,chalk,.036)
   return
 }
 if(k.code==='parcel'){
   street(m,'双向交叉装卸道',[1028,-645],[1149,-645],0,[[1031,1078],[1102,1113]],true)
   street(m,'货运站场入口',[1050,-695.6],[1072,-645],1,[[1049,1073]],false,-649.184)
   street(m,'货运站场出口',[1035,-645],[1050,-603.726],1,[[1034,1051]],false,640.817)
   m.stencil('B',1059.84,-672.888,4.922,PI,edgeBlue,.032)
   crossing(m,1107.5,-645)
   m.line(1107.5,-655.642,1107.5,-649.446,.29,amber,.036)
   m.line(1107.5,-640.642,1107.5,-632.649,.29,amber,.036)
   for(const z of [-673.5,-668.84,-619.43,-614.415]){
      m.vee(1050,z,3.991,1.902,0,amber,.038)
   }
   return
 }
 if(k.code==='scan'){
   street(m,'临港查验通道',[911.34,-561],[1149,-523],0,[[1085,1114]])
   street(m,'查验场东门',[1091,-578.55],[1110,-523],1,[[1095,1111]],false,-526.683)
   for(const [x,w]of [[985.5,17],[1010,18]]){
      m.block(x,-541.79,w-.938,.272,amber,.02)
      for(const sign of [-1,1])m.block(x+sign*(w*.416),-537,1.146,6.365,edgeBlue,.018)
   }
   m.stencil('C',1082.911,-538.831,4.726,PI,edgeBlue,.031)
 }
}
export function distributionPaint(b,h,lod,loop){
 const k=bayPlan(h)
 const {q,yaw}=entryEdge(h,loop)
 apron(b.at(h.x+q[0],0,h.z+q[1],yaw),lod,k)
 if(k.code==='cell'||k.code==='shop')return
 const m=new Mark(lod)
 loading(m,k)
 m.commit(b)
}

export function portEntry(b,lod){
 const m=new Mark(lod)
 street(m,'岸桥货运车道',[734,36.12],[734,45.872],1)
 street(m,'岸桥货运车道',[754,45.872],[754,-9],1)
 street(m,'码头查验支道',[754,-48.395],[744.22,12.97],0)
 m.stencil('T2',766.744,32.28,2.74,PI,edgeBlue,.03)
 m.band([[757.275,46.611],[757.275,34.852],[760.479,31.598],[760.479,19.81],[764.791,19.81]],.292,amber,.032)
 for(const z of [15.539,19.951,24.382])m.block(762.968,z,2.813,.111,chalk,.023)
 m.commit(b)
}
