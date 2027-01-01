import * as T from 'three'
import {uv} from '../../atlas.js'
import {Batch,K,tau,pi} from '../../surface.js'
import {fleetSizes} from '../../anchors.js'
import {compact} from '../../compact.js'
import {car} from '../../motors.js'
import {coupe} from '../../coupe.js'
import {wheel} from '../../axles.js'
import {seq,shift,mix} from '../../detail.js'

export const condensedKinds=Object.freeze(['hatch','mini','suv','van','taxi','sedan','coupe'])
export const condensedSizes=Object.freeze(Object.fromEntries(condensedKinds.map(k=>[k,fleetSizes[k==='sedan'?'taxi':k]])))
const {paint,accent,black,dark,metal,smoke,rim,rubber,front,stop,turnL,turnR}=K
const both=[-1,1]
const glassMirror={
 hatch:[.173,1.024,.993,.118],mini:[.173,1.065,.606,.118],suv:[.201,1.333,.815,.144],
 van:[.2,1.24,1.915,.135],taxi:[.173,1.046,.921,.118],sedan:[.173,1.046,.921,.118],
 coupe:[.148,.942,.465,.11]
}
const swatches={van:0xf46525,suv:0xf46924,coupe:0xffb548}
const palette=[0xfd5424,0x2bb2ad,0xf5efe0,0x7395c7,0xde5468,0xa3c76a,0x333f59,0xdb9864]
const offroad=[0xc5ae86,0x5d866e,0x637083,0xd3d7c9]
const small=[0xffbd45,0xdf5e72,0x36acb9,0xa6be59]
export function choosePaint(kind,seed){
 const n=Math.abs(Math.floor(seed??1))
 switch(kind){
  case 'suv':return offroad[n%4]
  case 'mini':return small[n%4]
  case 'coupe':return n%2?0xf54828:0x1b9d96
  case 'taxi':return 0xffb124
  case 'van':return n%3?0xf5ecda:0xa0c1ca
  default:return palette[n%8]
 }
}

// The taxi shell already has a separate cabin, windshield and rear trunk.
// Unbadged saloons omit the roof lamp and the checkerboard panels from the
// index stream. No vertex data on the shared taxi or its occupants is edited.
export function plainSedan(g){
 const P=g.attributes.position.array,F=g.attributes.partKind.array,ix=g.index.array
 function inside(i){
  const t=ix[i],x=Math.abs(P[t*3]),y=P[t*3+1],z=P[t*3+2]
  return x<.281&&y>1.396&&y<1.601&&Math.abs(z+.29)<.135&&F[t]!==1||
   x>.912&&x<.952&&y>.478&&y<.693&&Math.abs(z)<.82&&F[t]!==1
 }
 const patch=k=>inside(k)&&inside(k+1)&&inside(k+2)
 let first=-1,last=0
 for(let j=0;j<ix.length;j+=3){
  const k=ix[j]
  if(F[k]===11&&P[k*3+1]>1.428&&patch(j)){
   if(first<0)first=j
   last=j+3
  }
 }
 if(first<0)throw Error('No taxi meter found on sedan source')
 while(first>=3&&patch(first-3))first-=3
 while(last<ix.length&&patch(last))last+=3
 const out=new T.BufferGeometry()
 out.name='BX / saloon'
 for(const [name,a] of Object.entries(g.attributes))out.setAttribute(name,a)
 const labels=g.attributes.partTex.clone()
 const [src]=uv('plateB'),[dstUV]=uv('private')
 for(let i=0;i<labels.count;i++){
  if(F[i]!==10)continue
  const u=labels.getX(i),v=labels.getY(i)
  if(u>=src[0]-.0001&&v>=src[1]-.0001)labels.setXY(i,u+dstUV[0]-src[0],v+dstUV[1]-src[1])
 }
 out.setAttribute('partTex',labels)
 const dst=new ix.constructor(ix.length-(last-first))
 dst.set(ix.subarray(0,first));dst.set(ix.subarray(last),first)
 out.setIndex(new T.BufferAttribute(dst,1))
 out.boundingBox=g.boundingBox?.clone()??null;out.boundingSphere=g.boundingSphere?.clone()??null
 return out
}
function finish(b,kind,range){
 const k=b.k,c=b.c
 const rgb=new T.Color(swatches[kind]??0x19d4c7)
 for(let j=0;j<k.length;j++)if(k[j]===2)rgb.toArray(c,j*3)
 const raw=b.geometry()
 const g=kind==='sedan'&&range===1?plainSedan(raw):raw
 if(raw!==g)raw.dispose()
 g.name='交通流 / '+kind+' / '+range
 return g
}
export function standard(kind){
 const b=new Batch(true),g=new Batch(true,true),name=kind==='sedan'?'taxi':kind
 const model=name==='coupe'?coupe(b,g,1):name==='mini'||name==='suv'?compact(b,g,name,1):car(b,g,name,1)
 const {axles}=model,{r,w}=axles[0]
 const rim=wheel(r,w,false,true,name,0)
 for(const axis of axles)for(const sign of both)b.geo(rim,sign*axis.x,r,axis.z,null)
 rim.dispose()
 return {g:finish(b,kind,1),axles}
}

// Four body stations specify where the windshield, roof and C-pillars
// meet. They share the real wheel centres with the detailed cars.
const sedan=[.161,.996,.867,-1.756,-.962,.312,1.226,1.419,.724,.618,.723]
const shapes={
 hatch:[.161,1.009,.838,-1.633,-1.306,.599,1.298,1.537,.728,.578,.736],
 mini:[.135,.891,.862,-1.428,-1.111,.324,.911,1.466,.694,.568,.592],
 suv:[.25,1.162,1.164,-1.992,-1.871,.721,1.071,1.857,.868,.767,.803],
 van:[.215,1.133,1.117,.623,.731,1.722,2.191,2.216,.891,.739,.839],
 sedan,taxi:sedan,
 coupe:[.119,.978,.806,-1.649,-.804,.056,.723,1.354,.771,.552,.709]
}
function tire(b,s,a,kind){
 const {x,r,w,z}=a
 const n=12,cv=(u,t,d=0)=>[s*(x+d),r+r*t*Math.cos(tau*u),z+r*t*Math.sin(tau*u)]
 const outer=w*.5,hub=kind==='suv'?.569:kind==='coupe'?.734:.662
 b.grid(seq(n,u=>[cv(u,1,-outer),cv(u,1,outer)]),rubber,s>0)
 b.grid(seq(n,u=>[cv(u,1,outer),cv(u,hub,outer+.003)]),rubber,s<0)
 b.face(seq(n,u=>cv(u,hub,outer+.004)).slice(0,-1),metal)
 for(let i=0;i<5;i++){
  const t=i/5
  b.face([cv(t,.12,outer+.012),cv(t+.032,hub,outer+.012),cv(t-.013,hub,outer+.012)],kind==='suv'?black:rim)
 }
}
export function distant(kind,axles){
 const b=new Batch(true)
 const [base,beltA,beltB,tail,back,fore,nose,roof,cap,yf,yr]=shapes[kind]
 const suv=kind==='suv',mini=kind==='mini',van=kind==='van',taxi=kind==='taxi'
 const gt=kind==='coupe',saloon=taxi||kind==='sedan'
 const d=condensedSizes[kind],W=d.w*.5,Z=d.l*.5
 const frontZ=suv?2.397:mini?1.759:Z
 const rearZ=suv?2.169:mini?1.754:Z
 const corner=van?.315:saloon?.397:.333
 const f=suv?2.187:mini?1.528:gt?1.922:frontZ-corner
 const r=suv?-1.998:mini?-1.532:gt?-1.922:-rearZ+corner
 const low=z=>clamped((z-tail)/(nose-tail))
 const belt=z=>mix(beltA,beltB,low(z))
 const roll=(z)=>suv?.039:mini?.021+.016*(z/f)**4:.021*(z/f)**6
 const top=z=>gt?.985-.132*clamped((z+1.922)/3.844)-.134*clamped((z-1.36)/.68):
  belt(z)+.038*Math.sin(pi*low(z))-.083*clamped((z-nose)/(f-nose))
 const lip=z=>W-roll(z)
 const rearWing=suv||mini||kind==='hatch'
 const abut=rearWing?(suv?.254:.316):0
 const wingZ=back-abut
 const crown=(u,v,hem=0)=>{
  const a=v*2-1,k=1-u*u,q=Math.sin(pi*v)
  const front=mix(back,fore,v)
  if(van)return [u*cap,roof-.043-.028*hem,front+.024*a*k]
  const outer=(suv?.019:.042)*a**6
  const edge=(suv?.032:.048)
  const bend=.014*q
  const drop=(suv?.051:.073)+(gt?-.017:0)
  return [u*(cap-.031+bend-outer+edge*hem),
   roof-drop+(suv?.016:.021)*q+(suv?.033:.051)*k-edge*hem,
   front+(suv?.061:.088)*a*k+a*edge*hem*(.75+.25*k)]
 }
 const edge=(u,v)=>crown(u,v,1)
 const stations=[]
 const add=(z,y)=>stations.push([z,y])
 add(r,base)
 for(const a of axles){
  const u=a.r+.045
  add(a.z-u-.004,base)
  for(let j=0;j<=6;j++)add(a.z-u*Math.cos(pi*j/6),a.r+u*Math.sin(pi*j/6))
  add(a.z+u+.004,base)
 }
 add(f,base)
 for(const z of [tail,nose]){
  const a=axles[z<0?0:1],dist=Math.abs(z-a.z)
  if(stations.some(p=>Math.abs(p[0]-z)<.004))continue
  const u=a.r+.045
  add(z,dist>u?base:a.r+Math.sqrt(Math.max(0,u*u-dist*dist)))
 }
 stations.sort((a,b)=>a[0]-b[0])
 for(const s of both){
  b.grid(stations.map(([z,y])=>{
   const x=lip(z),h=top(z)
   return [0,.514,.852,1].map(t=>{
    const height=mix(y,h,t),u=clamped((height-base)/(h-base))
    return [s*(x-.028*(1-u)**4-.051*u**9),height,z]
   })
  }),paint,s<0)
  for(const a of axles){
   tire(b,s,a,kind)
   const u=a.r+.063
   b.grid(seq(6,t=>{
    const z=a.z-u*Math.cos(pi*t),y=a.r+u*Math.sin(pi*t)
    return [[s*(lip(z)-.014),y,z],[s*(lip(z)-.173),y-.081,z]]
   }),black,s>0)
  }
  const half=(z)=>s*(lip(z)-.051)
  const side=(u,t)=>{
   const lower=mix(tail,nose,u),cap=edge(s,u)
   const h=t*(1-t)*4
   return [mix(half(lower),cap[0],t)+s*h*(suv?.012:.037),mix(top(lower),cap[1],t)+.024*h,mix(lower,cap[2],t)]
  }
  b.grid(seq(3,t=>seq(4,u=>side(u,t))),smoke,s>0)
  for(const [a,z] of [[0,gt?.18:.074],[.478,.519],[.934,1]]){
   b.grid([0,.5,1].map(t=>[a,z].map(u=>shift(side(u,t),.021*s))),suv||a>.1?dark:paint,s>0)
  }
  const [reach,Y,Z,H]=glassMirror[kind],span=reach+.069
  b.box(s*(W+reach-span/2),Y,Z,span,H,.157,mini?0xfaf4de:gt||suv?dark:paint)
  b.face([[-.819,0],[.819,0],[.819,.071],[-.819,.071]].map(([z,y])=>[s*(W-.008),base+y,z]),suv?dark:metal)
  if(taxi)b.sideSign('fare',s*(W+.011),.597,.128,1.398,.198)
  if(van)b.box(s*.991,.941,-.866,.018,.129,2.731,accent)
  if(!van&&!gt)for(const z of mini?[-.512]:[-.803,.418]){
   b.face([[-.091,-.019],[.091,-.019],[.091,.019],[-.091,.019]].map(([u,v])=>[s*(W+.013),beltB-.097+v,z+u]),dark)
  }
  if(suv||!van&&!mini&&!gt&&!saloon)b.box(s*cap*.836,roof+(suv?.081:.041),(fore+back)*.5,.046,suv?.057:.039,(fore-back)*(suv?.925:.768),dark)
 }
 b.box(0,base+(gt?.058:.071),0,d.w-.421,van?.218:.163,d.l-.53,black)
 for(const s of both){
  const bow=s>0,edge=bow?f:r,R=bow?frontZ:rearZ,x0=lip(edge),h=top(edge)
  const shape=(u,t,k=0)=>{
   const sweep=(suv?.033:.054)*(1-t)**5+(suv?.031:mini?.069:.077)*t**9+(suv||mini?0:.015)
   const l=mix(Math.abs(edge),R-sweep,Math.max(0,1-u*u)**(suv?.284:van?.31:saloon||mini?.43:.386))
   return [(x0-.028*(1-t)**4-.051*t**9)*u,base+(h-base)*t+.038*(1-u*u)*t**4,s*(l+k)]
  }
  const end=(u,y,k=0)=>shape(u,clamped((y-base)/(h-base)),k)
  b.grid([0,.193,.633,.861,1].map(t=>seq(8,u=>shape(Math.sin((u-.5)*pi),t))),paint,!bow)
  const baseZ=bow?nose:tail
  const lower=u=>[u*(lip(baseZ)-.051),top(baseZ)+.043*(1-u*u),baseZ+s*(gt?.073:.056)*(1-u*u)]
  b.grid([seq(8,u=>lower(u*2-1)),seq(8,u=>shape(Math.sin((u-.5)*pi),1))],paint,bow)
  if(bow||!van){
   b.grid([0,.51,1].map(t=>seq(6,u=>{
    const w=u*2-1,p=lower(w)
    const high=crown(w,+bow,1),h=4*t*(1-t)
    return [mix(p[0],high[0],t)+w*h*(suv?.013:.037),mix(p[1],high[1],t)+.019*h,
     mix(p[2],high[2],t)+s*.056*(1-.82*w*w)*h]
   })),smoke,!bow)
  }
  const strip=(a,z,y0,y1,k,tone,n=3)=>{
   b.grid(seq(n,t=>[end(mix(a,z,t),y0,k),end(mix(a,z,t),y1,k)]),tone,bow)
  }
  strip(-.867,.867,base+.019,base+(bow?.203:.156),.019,black,6)
  if(bow){
   if(suv)strip(-.976,.976,yf-.231,yf+.228,.019,dark,5)
   else if(!mini&&!van&&!gt)strip(-.623,.623,yf-.105,yf+.067,.023,dark,4)
   if(!suv&&!gt)strip(-.426,.426,yf-.011,yf+.012,.037,saloon?front:mini?dark:metal,3)
  }else if(!mini&&!van&&!suv)strip(-.737,.737,yr-.014,yr+.014,.032,gt?dark:stop,6)
  for(const j of both){
   const y=bow?yf:yr,dx=suv&&!bow?.862:mini?.743:suv?.746:van?.776:.688
   const rx=suv&&!bow?.071:mini||suv?.142:van?.151:.264
   const ry=mini?.108:suv?bow?.107:.207:gt?.042:.072
   const a=(dx-rx)*j,z=(dx+rx)*j
   if(mini||suv&&bow){
    const c=(t,w,k)=>end(j*(dx+w*rx*Math.cos(tau*t)),y+w*ry*Math.sin(tau*t),k)
    b.face(seq(10,t=>c(t,1.19,.031)).slice(0,-1),black)
    b.grid(seq(10,t=>[c(t,1,.047),c(t,.644,.041)]),bow?front:stop)
   }else{
    strip(a,z,y-ry-.026,y+ry+.026,.032,dark)
    if(bow){
     strip(a,z,y-ry*.621,y-.002,.046,front,3)
     strip(a,z,y+ry*.529,y+ry*.772,.046,front,3)
    }else if(!suv&&!gt){
     strip(a,z,y-ry*.687,y-ry*.192,.046,stop,3)
     strip(a,z,y+ry*.363,y+ry*.746,.047,stop,3)
    }else strip(a,z,y-ry*.885,y+ry*.81,.045,stop)
   }
   strip(z-.039*j,z+.039*j,y-.041,y+.031,.057,j>0?turnL:turnR,1)
  }
  b.endSign(taxi?'plateB':van?'plate':'private',0,base+.144,s*(R+.036),.394,.119,s)
 }
 const roofTone=mini?0xf9f2dc:van?paint:dark
 const roofPath=seq(4,t=>t)
 b.grid(roofPath.map(v=>seq(6,t=>crown(t*2-1,v))),roofTone,true)
 for(const s of both){
  b.grid(roofPath.map(v=>[crown(s,v),edge(s,v)]),roofTone,s>0)
  b.grid(seq(6,t=>[crown(t*2-1,+(s>0)),edge(t*2-1,+(s>0))]),roofTone,s<0)
 }
 if(mini)b.box(0,roof+.018,(back+fore)*.5,1.061,.011,.886,dark)
 if(rearWing){
  const y=roof-(mini?.047:.029)
  b.box(0,y,mix(back,wingZ,.5),cap*1.953,.052,abut+.049,dark)
  b.box(0,y-.004,wingZ-.027,.668,.029,.027,K.redGuide)
 }else if(!van&&!gt){
  b.box(0,roof+.049,back+.321,.074,.113,.143,dark)
 }
 if(gt){
  b.box(0,1.056,-2.032,1.668,.044,.136,dark)
  for(const s of both)b.box(.563*s,.962,-2.032,.054,.194,.082,dark)
 }
 if(taxi){
  b.box(0,1.477,-.29,.448,.202,.229,0xede8d9)
  for(const s of both)b.endSign('taxi',0,1.493,-.29+s*.121,.41,.14,s,true)
 }
 if(van){
  b.box(0,1.727,-.864,1.964,1.34,3.163,paint)
  b.box(0,2.415,.288,.746,.038,.483,dark)
  for(const s of both){
   b.box(s*.461,1.627,-2.474,.9,1.121,.081,0xecf3f5)
   b.box(s*.837,1.601,-2.527,.026,.926,.041,metal)
   b.box(s*.894,1.387,-2.539,.083,.783,.043,stop)
   b.sideSign('service',s*.986,1.724,-.891,2.126,.688)
  }
  b.face([[-.016,1.117],[.016,1.117],[.016,2.159],[-.016,2.159]].map(([x,y])=>[x,y,-2.527]),dark)
  b.face([[-.302,2.267],[.302,2.267],[.302,2.316],[-.302,2.316]].map(([x,y])=>[x,y,-2.492]),stop)
  b.endSign('caution',0,1.049,-2.537,1.526,.112,-1)
 }
 if(suv){
  const spare=(t,r,z)=>[r*Math.cos(t*tau),.946+r*Math.sin(t*tau),z]
  b.grid(seq(10,t=>[spare(t,.413,-2.178),spare(t,.413,-2.392),spare(t,.313,-2.413)]),rubber)
  b.face(seq(10,t=>spare(t,.313,-2.413)).slice(0,-1),paint)
  for(const z of [-1.399,.349])b.face([[-.74,0],[.74,0],[.74,.054],[-.74,.054]].map(([x,y])=>[x,roof+.07+y,z]),black)
 }
 return finish(b,kind,2)
}
const clamped=t=>Math.max(0,Math.min(1,t))
