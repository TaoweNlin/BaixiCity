// The hotel and ballroom share a covered crossing above the inner garden.
// The portico on the drop-off court has no posts across the vehicle lane.
import {P,T,sin,cos,lerp,Walk,oval,point,white,pearl,stone,satin,tube,membrane,navy} from './form.js'
import {waterMaterial} from '../../shops/research/fountain/material.js'
import {cutGlass,letters,door} from './retail.js'
import {lobby,entrance,glassrail,lounger,parasol} from './concourse.js'
import {planters,terracePalm} from './sail.js'
import {garden} from './bouquet.js'
import {podium,champagne,copper,celadon,ink} from './lune-shape.js'
import {tower} from './lune-tower.js'

const jade=0x11586a,cream=0xfff0c8
const upper=5.288
export function nameplate(m,w,s,y,title,width){
 const {lod}=m
 const front=w.base(m.b,s,.252,y)
 const half=width*.5
 const size=title.length>5?9.392:7.793
 front.box(0,0,-.019,width,2.372,.473,jade,'coat')
 for(const side of [-1,1])front.box(0,1.133*side,.237,width-.068,.081,.069,champagne,'metal')
 if(lod===2)return
 letters(front,title,1.269,.028,.381,size,1.224,white,.142,lod)
 const q=front.at(-half+1.518,0,.243)
 q.rod(0,0,.019,.873,.162,champagne,'metal',P*.5,0,true)
 q.rod(.147,.116,.108,.666,.104,jade,'coat',P*.5,0,true)
 q.box(.337,.156,.176,.261,.261,.109,0xffed92,'lit',0,P*.25)
 if(lod)return
 for(const k of [-1,1]){
   q.box(.338,.157+.253*k,.183,.048,.229,.058,0xfff8bc,'lit')
   q.box(.337+.203*k,.15,.181,.164,.046,.068,0xfff8bc,'lit')
 }
 q.box(1.248,0,.069,.033,1.517,.044,celadon,'lit')
}
// Soft corrugations on a doubly curved laminated canopy. The folded
// hem is closed, with a continuous lamp below each exterior rim.
export function scallop(m,w,s,y,width,depth,style){
 const {lod}=m
 const n=[32,16,8][lod],k=lod?1:4
 const fabric=m.page(membrane),g=m.page()
 const origin=w.pos(s),f=w.frame(s)
 // Each of these porches is on a straight run. Preserve its true span at
 // the concave hotel corner rather than shortening it along a mitre.
 const arc=(t,v,h=0)=>{
   const wave=sin(P*t)
   const lobe=.50+.5*cos(T*t*4)
   const reach=.869+wave*(depth-.869)+.196*lobe+(style?0:1.41*(1-t)**3)
   const lift=y+v*(.118+.254*wave-.182*lobe)+.104*sin(P*v)
   const x=width*(t-.5),d=-.147+v*reach
   return [origin[0]+f.u*x-f.v*d,lift+h,origin[2]+f.v*x+f.u*d]
 }
 for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const accent=style===0?0x35b8cf:0xf1b758
    const stripe=(i+.5)*4/n
    const shade=cos(T*stripe)>.04?cream:accent
    for(let j=0;j<k;j++){
       const u=j/k,v=(j+1)/k
       const l=arc(a,u),r=arc(b,u),p=arc(a,v),q=arc(b,v)
       const L=arc(a,u,-.15),R=arc(b,u,-.15),A=arc(a,v,-.15),B=arc(b,v,-.15)
       fabric.quad(l,p,q,r,shade)
       fabric.quad(L,R,B,A,shade)
       if(!i)g.quad(L,A,p,l,white)
       if(i===n-1)g.quad(B,R,r,q,white)
       if(!lod&&i%2===0)m.pipe(L,A,.047,white,pearl,4)
    }
    const l=arc(a,1,-.157),r=arc(b,1,-.157)
    g.quad(l,r,arc(b,1),arc(a,1),white)
    if(lod<2){
       m.pipe(l,r,.088,white,pearl,5)
       if(!lod)m.pipe(arc(a,1,-.244),arc(b,1,-.244),.041,style?champagne:celadon,tube,4)
    }
 }
 if(lod===2)return
 for(const t of [style?.101:.031,.321,.667,.882]){
   const root=arc(t,.094,-.956)
   m.pipe(root,arc(t,.764,-.121),.091,copper,satin,5,.063)
   m.pipe(arc(t,0,-1.285),root,.118,white,pearl,5)
 }
}
// Gold frit on the lobby glass. The wave and birds are fixed to the pane,
// behind the silver mullions. Passengers keep the full drop-off bay.
function shoreline(m,w,s){
 const g=m.page(satin)
 const a=s-2.877,c=s+6.581
 const line=u=>1.235+.257*sin((u-a)*.807-.293)+.054*(u-a)
 for(let j=0;j<3;j++){
    const low=u=>line(u)-.139*j+.054*j*cos(u*1.721)
    w.band(g,.028,low,.028,u=>low(u)+(j===0?.079:.037),j===1?0xb1e2e0:champagne,a,c,{arcStep:.253})
 }
 for(const [dx,y,r]of [[-2.011,2.83,.618],[-.112,3.286,.766],[2.413,2.753,.556],[5.431,3.444,.872]]){
    for(const k of [-1,1]){
       const p=(v,h=0)=>w.pos(s+dx+k*r*v,.037,y+r*(.386*v+.186*sin(v*P)-.111*v*v+.081*k*v+h))
       for(let i=0;i<5;i++){
          const a=i/5,b=(i+1)/5
          const left=p(a),right=p(b),l=p(a,.151*(1-a)),q=p(b,.151*(1-b))
          if(i===4){
             if(k<0)g.tri(right,left,l,champagne)
             else g.tri(left,right,l,champagne)
          }else if(k<0)g.quad(right,left,l,q,champagne)
          else g.quad(left,right,q,l,champagne)
       }
    }
 }
}
function portal(m,w,entry){
 const {lod}=m
 const s=w.nearest(-95.325,-20.377)
 const rear=w.nearest(-113.351,-40.551)
 lobby(m,w,upper,0x397b95,champagne,white,rear,2.786)
 if(lod<2){
   const q=w.base(m.b,entry,.112)
   door(q,3.239,0,ink,champagne,3.908,lod)
   q.box(0,4.171,.084,3.69,.451,.303,jade,'coat')
   for(let k of [-1,1]){
      q.box(k*1.784,2.186,.159,.178,4.366,.421,white,'coat')
      if(!lod){
         q.box(k*1.783,2.097,.382,.068,3.729,.048,copper,'metal')
         q.box(k*.875,4.169,.251,1.357,.021,.056,champagne,'lit')
      }
   }
   if(!lod){
      q.box(0,4.169,.253,.171,.171,.049,champagne,'lit',0,P*.25)
      shoreline(m,w,s)
   }
   entrance(m,w,rear,0,2.91,'',celadon,3.731)
   q.anchor('light',.337,4.424,1.412,0,{fixture:'canopy',color:0xffd590,power:2.947,reach:6.036})
 }
 cutGlass(m,w,0,upper,podium,1,2.342,0x1b7188)
 scallop(m,w,s-.312,5.326,14.886,3.561,0)
 nameplate(m,w,s,7.686,'霓湾海月酒店',13.754)
 const g=m.page()
 if(lod===2){
    w.panel(g,.095,podium-.706,.706,white)
    return
 }
 w.profile(g,[[0,podium-.711],[.822,podium-.711,0x89aeba],[.937,podium-.617,white],
    [.937,podium-.097,white],[.821,podium,white],[0,podium,white]])
 w.panel(m.page(tube),.957,podium-.584,.076,celadon)
 const count=lod?32:64,west=w.nearest(-116.67,-8.51)
 for(let j=0;j<count;j++){
    const t=w.L*(j+.53)/count
    if(Math.abs(w.delta(t,s))<7.127||Math.abs(w.delta(t,west))<2.391)continue
    const q=w.base(m.b,t,.196)
    q.box(0,7.644,0,.179,4.77,.461,j%3?white:champagne,'coat',.211*sin(T*t/w.L*3))
    if(!lod)q.box(0,7.666,.243,.097,4.621,.052,copper,'metal')
 }
}
function pool(m){
 const {lod}=m
 const x=-116.73,z=-14.682,y=podium
 const w=new Walk(oval(x,z,5.848,2.367,[40,24,12][lod]))
 const g=m.page(stone)
 w.profile(g,[[0,y],[0,y+.474,0xcbdddb],[-.063,y+.526,white],
   [-.371,y+.526,white],[-.39,y+.067,0x3387a8]])
 if(lod===2){
   m.cap(w.offset(-.389),y+.421,0x169fba,satin)
   return
 }
 // Keep flow coordinates local to the basin, independent of the survey.
 for(const [kind,h]of [['bed',.082],['pool',.423]]){
    const page=m.page(waterMaterial(kind)),ring=w.offset(-.387),up=[0,1,0]
    const o=page.vertex([x,y+h,z],up,[0,0],[0,0,0])
    for(const p of ring)page.vertex(point(p,y+h),up,[p[0]-x,p[1]-z],[0,1,0])
    for(let j=0;j<ring.length;j++)page.idx.push(o,o+1+j,o+1+(j+1)%ring.length)
 }
 w.panel(m.page(tube),.016,y+.293,.039,celadon)
 for(const k of [-1,1]){
    parasol(m,x+k*4.812,z-4.014,y,3.18,1.413,jade,cream,k*.527)
    if(!lod)terracePalm(m,x+k*7.163,y,z+.861,3.444,1.309*k)
 }
 if(!lod)for(let j=-1;j<=1;j++){
    const q=m.b.at(x+j*2.176,y,z-4.519,.079*j)
    lounger(q,j===0?0xe78954:0x2ebcc6)
 }
}
// Enclosed service crossing. Two independent shells meet beyond the
// curtain walls. The gap under the connector is left open to walkers.
function crossing(m){
 const {b,lod}=m,q=b.at(-116.45,0,-5.10,.049)
 q.box(0,5.118,0,4.28,.336,7.85,white,'coat')
 q.box(0,9.391,0,4.28,.238,7.85,white,'coat')
 for(const k of [-1,1]){
    const side=q.at(k*1.895,0,0,k*P*.5)
    side.box(0,7.274,0,7.787,4.013,.187,0x367b99,'glass')
    if(lod===2)continue
    side.box(0,5.441,.091,7.832,.319,.131,0x366477,'coat')
    side.box(0,5.126,.213,7.762,.053,.061,0xffd388,'lit')
    for(let j=-2;j<=2;j++){
       const x=1.582*j
       side.box(x,7.294,.112,.093,4.073,.133,white,'coat')
       if(!lod&&j!==2)side.line([x,5.591,.168],[x+1.582,9.319,.168],.044,champagne,'metal',true)
    }
 }
 if(!lod){
    for(let i=-2;i<=2;i++)q.box(0,4.937,1.376*i,3.186,.034,.072,0xffe097,'lit')
    q.anchor('light',0,4.168,0,0,{fixture:'canopy',color:0xffe5a5,power:1.996,reach:4.967})
 }
}
export function resort(m){
 const {h,lod}=m,w=new Walk(h.outline)
 portal(m,w,w.nearest(...h.entry))
 m.cap(w.loop,podium,0xdcc5aa,stone)
 if(lod<2){
    glassrail(m,w,0,w.L,podium,-.124,0x56a2b2,1.123,2.217)
    const beds=[[8.754,28.862],[31.74,54.171],[79.784,101.282],[112.192,138.665]]
    for(const [a,c]of beds){
       planters(m,w,a,c,podium,-.581,Math.round(c),true,a>30&&a<56?garden:null)
       for(let j=0;j<3;j++){
          const p=w.pos(lerp(a,c,(j+.42)/3),-.978,podium+.571)
          terracePalm(m,...p,2.572+.603*cos(j*3.48+a),c+j)
       }
    }
 }
 pool(m)
 crossing(m)
 tower(m)
}
