// The low ballroom follows the avenue rather than the taller hotel.
// A fan of glazed roof panels rises to a little pearl-coloured lantern,
// with a higher northern hem where the enclosed crossing meets it.
import {P,T,cos,sin,lerp,plus,Walk,white,pearl,satin,tube,curtain,navy} from './form.js'
import {lobby,entrance} from './concourse.js'
import {door} from './retail.js'
import {nameplate,scallop} from './resort.js'
import {planters} from './sail.js'
import {garden} from './bouquet.js'
import {celadon,champagne,copper} from './lune-shape.js'

const mezzanine=5.288,angle=P/60
const C=cos(angle),S=sin(angle)
const shellHeight=(x,z)=>{
 const u=(x+108)*C-(z-7)*S,v=(z-7)*C+(x+108)*S
 return 9.778-.0462*v+.131*cos(u*.253)
}
function roof(m,w){
 const {lod}=m,glass=m.page(satin),frame=m.page(),trim=m.page(tube)
 const eave=.916
 const height=s=>{
   const a=w.pos(s,eave)
   return shellHeight(a[0],a[2])
 }
 const step=lod===2?25:lod?3.653:1.837
 const options={arcStep:step}
 const lower=s=>height(s)-.537
 w.band(m.page(curtain,0x218fa2),0,mezzanine,0,lower,white,0,w.L,
   {arcStep:step,smooth:true,uv:(s,v)=>[s*45/w.L,v]})
 if(lod===2){
    w.profile(frame,[[0,lower],[eave,lower,0x7299a5],[eave,height,white]],0,w.L,options)
 }else{
    w.profile(frame,[[0,lower],[.674,lower,0xacc9c4],[eave,s=>height(s)-.409,white],
       [eave,s=>height(s)-.064,white],[eave-.069,height,white]],0,w.L,options)
    w.band(trim,eave+.016,s=>height(s)-.328,eave+.016,s=>height(s)-.256,champagne,0,w.L,options)
 }
 const legs=[]
 for(const f of w.frames){
    const n=Math.ceil(f.w/step)
    for(let j=0;j<n;j++)legs.push(f.s+f.w*j/n)
 }
 const sections=lod===2?[0,1]:lod?[0,.52,1]:[0,.146,.313,.527,.796,1]
 const n=legs.length
 const point=(i,k)=>{
    const s=legs[i%n],a=w.pos(s,lod===2?eave:eave-.069)
    const r=k*.841,t=s/w.L
    const h=lerp(height(s),11.049,k*(2-k))+.084*sin(P*k)*cos(T*t*14)
    return [lerp(a[0],-107.484,r),h,lerp(a[2],6.338,r)]
 }
 for(let i=0;i<n;i++){
   const s=legs[i],t=legs[i+1]??w.L
   const arc=14*(s+t)/(2*w.L)
   const light=cos(arc*T)>.145
   for(let k=1;k<sections.length;k++){
     const a=sections[k-1],c=sections[k]
     const l=point(i,a),r=point(i+1,a),q=point(i+1,c),p=point(i,c)
     const g=light?glass:frame
     g.quad(l,r,q,p,light?(i%2?0x388fae:0x4dbacc):i%3?white:0xffeed6)
     if(lod===0){
        m.pipe(plus(l,[0,.016,0]),plus(p,[0,.016,0]),.041,copper,satin,4)
        if(k===3)m.pipe(l,r,.077,white,pearl,5)
     }
   }
   if(lod<2)m.pipe(point(i,1),point(i+1,1),.095,champagne,satin,lod?4:6)
 }
 const loop=legs.map((s,i)=>{
   const p=point(i,1)
   return [p[0],p[2]]
 })
 m.cap(loop,11.049,0xbce7ea,satin)
}
function lamp(m,w,s,high){
 const {lod}=m
 const q=w.base(m.b,s,.25)
 q.rod(0,high-.146,.019,.231,.271,0xb17344,'brass')
 q.rod(0,high-1.341,.031,.044,2.562,0xd89b57,'metal')
 const n=lod?2:3
 for(let j=0;j<n;j++){
    const y=high-2.343+.696*j
    const r=.478-.043*j
    q.put(lod?'globe':'ball',0,y,.19,r,.618,r,j%2?0xf7e7b2:0xffb766,'neon')
    if(!lod)q.rod(0,y-.297,.19,.149,.071,copper,'metal')
 }
}
export function ballroom(m){
 const {h,b,lod}=m,w=new Walk(h.outline)
 const east=w.nearest(-90.947,6.441)
 const s=lobby(m,w,mezzanine,0x287a85,champagne,white,east,2.492)
 roof(m,w)
 nameplate(m,w,s,7.061,'海月宴会厅',12.464)
 scallop(m,w,s,4.55,14.373,3.214,1)
 if(lod===2)return
 const entry=w.base(b,s,.181)
 door(entry,4.213,0,navy,champagne,3.67,lod)
 entry.box(0,3.921,.173,4.618,.391,.307,0x22576a,'coat')
 entry.box(0,3.739,.358,4.641,.078,.134,0xffdb83,'lit')
 for(const k of [-1,1]){
    entry.box(k*2.292,2.331,.056,.183,4.662,.528,white,'coat')
    lamp(m,w,s+k*3.139,4.593)
    if(!lod){
       const p=entry.at(4.918*k,0,.086)
       p.box(0,.473,0,.439,.946,.448,0x237489,'coat')
       p.box(0,.977,0,.431,.091,.436,copper,'brass')
       for(const i of [-1,1])p.line([0,.893,0],[.157*i,4.617,.127],.073,white,'coat')
    }
 }
 entry.anchor('light',0,4.033,1.586,0,{fixture:'canopy',color:0xffd797,power:2.971,reach:6.34})
 entrance(m,w,east,0,2.667,'',celadon,3.716)
 const link=w.nearest(-116.271,-1.581)
 const count=lod?33:65
 for(let i=0;i<count;i++){
    const t=(i+.176)*w.L/count
    if(Math.abs(w.delta(t,s))<6.738||Math.abs(w.delta(t,link))<2.436)continue
    const [x,,z]=w.pos(t,.319)
    const h=shellHeight(x,z)-.439
    const q=w.base(b,t,.178)
    q.box(0,(h+mezzanine)*.5,0,.147,h-mezzanine,.531,i%4?white:copper,'coat',.34*cos(t*.421))
    if(!lod)q.box(.018,(h+mezzanine)*.5,.249,.064,h-mezzanine-.206,.053,0x9b7647,'metal')
 }
 for(const [a,c]of [[34.465,41.556],[47.784,58.627],[76.216,87.124]]){
    w.profile(m.page(),[[.293,4.934],[1.112,4.934,0x9fb8c2],[1.189,5.031,white],
       [1.189,mezzanine,white],[.421,mezzanine,white]],a,c)
    for(const t of [a,c]){
       const A=w.pos(t,.369,4.934),B=w.pos(t,1.112,4.934),D=w.pos(t,1.189,5.031)
       const E=w.pos(t,1.189,mezzanine),F=w.pos(t,.418,mezzanine)
       const g=m.page()
       if(t===a){g.tri(A,B,D,white);g.quad(A,D,E,F,white)}
       else{g.tri(B,A,D,white);g.quad(D,A,F,E,white)}
    }
    planters(m,w,a,c,mezzanine-.019,1.143,Math.round(c),true,garden)
 }
}
