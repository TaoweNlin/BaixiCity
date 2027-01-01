import {roofType,roofKit} from './roof-kit.js'
import {furnishedFront} from './furnished-front.js'
import {profiles} from './profiles.js'
import {rooftop} from './roofs.js'
import {facadeSpace,rakeTrim} from './fronts.js'
import {seed,min,max,hypot,cos,sin,PI} from './region.js'

const graphite=0x222e3e,steel=0x596579,aluminium=0xb6b7b2,iron=0x343e4c,ceramic=0xd0cabc
const dark=0x1d2635,glass=0x203849
const endcap=[0x5e7283,0x708291,0xa29387,0x485b6b,0x7c8d9b,0x968f86]
const enamel=[0x3d5363,0x554846,0x273e57,0x394352,0x255555]
const twoPi=PI*2
export function distantRoof(q,slab){
 return !!slab&&!q.pitched&&q.h>=58.7&&min(slab.w,slab.d)>8.1
}
function address(b,p,signals){
 const {x:X,z:Z,y:Y,c,s}=p
 function box(x,y,z,w,h,d,t,id=0,tan=0){
   b.member(X+c*x+s*z,Y+y,Z-s*x+c*z,w,h,d,c*cos(tan)+s*sin(tan),c*sin(tan)-s*cos(tan),t,id)
 }
 function point(x,y,z,t,energy=.55,scale=.552){
   signals.push([X+c*x+s*z,Y+y,Z-s*x+c*z,t,energy,scale])
 }
 return {box,point}
}
// A service catwalk separates the roof edge from the utility building.
// The pickup zone replaces rather than intersects the ventilation equipment.
function skyPad(b,p,q,signals){
 const {box,point}=address(b,p,signals)
 const r=min(16.2,p.w*.407,p.d*.407),n=32,R=.795*r
 box(0,.387,0,2*r,.804,2*r,graphite,2)
 box(0,.84,0,1.989*r,.167,1.989*r,0x3c5054,2)
 const edge=0xd9ac58
 for(let j=0;j<n;j++){
   const a=twoPi*(j+.5)/n,x=sin(a),z=cos(a)
   box(x*R,.937,z*R,2.01*R*Math.tan(PI/n),.044,.343,edge,0,-a)
   if(j%4===0){
     box(x*r*.94,1.031,z*r*.94,.373,.206,.373,0x69e7cf,1)
     point(x*r*.94,1.186,z*r*.94,0x54d8cd,.235,.406)
   }
 }
 for(const j of [-1,1]){
   box(j*.198*r,.959,0,.113*r,.056,r*.846,ceramic)
   box(0,.946,j*r*.637,.143*r,.051,.187*r,edge)
 }
 box(0,.96,0,.39*r,.064,r*.117,ceramic)
 const s=q.seed%2?1:-1
 box(-.341*p.w,1.574,.332*p.d,p.w*.096,3.149,p.d*.095,steel)
 box(-.341*p.w,3.27,.332*p.d,p.w*.11,.31,p.d*.108,iron)
 box(s*.332*p.w,2.081,-.334*p.d,.289,4.165,.289,iron)
 box(s*.332*p.w,4.195,-.334*p.d,.429,.377,.437,0xff3825,1)
 point(s*.332*p.w,4.38,-.334*p.d,0xff2418,.758,.664)
}
function plantRoom(b,q,p,signals){
 const r=seed(q.seed^0x8ae415c)
 const {w,d}=p,L=min(w,d),u=Math.min(1,L/23),at=address(b,p,signals),{box,point}=at
 const frame=r.pick(endcap),tint=r.pick(enamel)
 const ww=min(w*.436,15.71),dd=min(d*.306,10.79)
 const x=-w*.121,z=-d*.194,h=min(7.187,2.18+q.h*(.006+.019*r()))
 const side=q.seed%2?1:-1
 // Shadow reveal at the bottom, service stack, louvres on two faces.
 box(x,.721,z,ww+1.48,1.41,dd+1.292,graphite)
 box(x,.5*h+.526,z,ww,h,dd,frame,4)
 box(x,h+.563,z,ww+.59,.535,dd+.771,iron)
 box(x,h+.837,z,ww-.391,.151,dd-.39,steel)
 const grooves=q.h>111?5:3
 for(const s of [-1,1]){
   box(x,h*.553+.632,z+s*dd*.5,ww*.845,h*.612,.11,dark)
   for(let j=1;j<grooves;j++){
      box(x,h*(.248+.611*j/grooves)+.633,z+s*(dd*.5+.054),ww*.87,.131,.326,frame)
   }
   box(x+ww*.428*s,h+.945,z,.41,.419,dd,aluminium)
 }
 // Sectional cooling tower housings with an inset fan neck and intake.
 const n=min(4,Math.floor((w-1.63)/4.4)),unit=min(4.3,w/(n+1.833)),g=unit*.786
 for(let j=0;j<n;j++){
    const X=(j-(n-1)*.5)*unit,W=.218*d
    box(X,.265,W,g+.142,.526,g*1.184,graphite)
    box(X,1.103,W,g,1.568,g,aluminium)
    box(X,1.9,W,g*.839,.114,g*.839,iron,2)
    box(X,1.969,W,g*.642,.121,g*.642,dark,2)
    box(X,2.013,W,.636,.21,.636,steel,2)
    box(X,1.193,W+g*.498,.856*g,.69,.059,steel)
 }
 if(L>14.5){
   box(w*.276,.636,-d*.08,3.963*u,1.299,6.216*u,iron)
   box(w*.276,1.293,-d*.08,3.478*u,.266,5.661*u,tint)
   for(const s of [-1,1])box(w*.276+s*.723*u,1.82,-d*.08,.482,.716,3.923*u,aluminium)
   for(const k of [-1,1]){
      box(.197*w+k*.416,.787,-.076*d,.38,.432,d*.532,aluminium)
      box(.267*w,.551+k*.159,-.347*d,w*.186,.211,.413,steel)
   }
 }
 const antennaY=h+.718,tx=x+ww*.318*side,top=2.793+r()*min(14,q.h*.057)
 box(tx,antennaY+top*.5,z,.366,top,.364,steel)
 for(let j=0;j<3;j++)box(tx,antennaY+top*(.427+j*.176),z,1.996-j*.294,.139,.678,aluminium)
 box(tx,antennaY+top,z,.459,.563,.463,0xff3626,1)
 if(q.h>132||q.seed%3===1)point(tx,antennaY+top+.33,z,0xff281a,.726,.616)
}
// The roof stock follows its use. The upper podium of a residential
// tower has a sheltered garden. Offices with a spare bay use it for solar.
function gardenDeck(b,q,p,signals){
 const {box,point}=address(b,p,signals),{w,d}=p
 const r=seed(q.seed^0x6ba1944d),ash=0x73818a,cedar=0x886143
 const sign=q.seed%2===0?1:-1
 const v=w*.518,z=-d*.242
 box(0,.085,0,w*.717,.157,d*.722,0x88776c)
 for(let j=0;j<13;j++)box(0,.186,d*((j-6)*.056),w*.716,.044,.061,0x534b47)
 const L=min(10.84,v*.69),D=min(6.93,d*.258)
 const u=-sign*w*.114
 box(u,1.84,z,L,3.687,D,ash,4)
 box(u,3.753,z,L+.664,.296,D+.482,steel)
 box(u,3.952,z,L-.116,.151,D-.083,0x30473b)
 box(u,1.741,z+.502*D,L*.69,2.88,.175,glass)
 for(const j of [-1,1]){
    box(u+.373*L*j,1.88,z+.516*D,.149,3.499,.241,graphite)
    box(u+.394*L*j,2.32,z+.532*D,.077,.869,.143,0xffc279,1)
 }
 // Raised beds with a stone coping, dark soil and staggered clipped hedges.
 for(const side of [-1,1]){
    const x=side*w*.308,Z=side===sign?.039*d:.15*d,H=side===sign?.438*d:.275*d
    box(x,.501,Z,1.871,.742,H,0x8c9793)
    box(x,.877,Z,1.605,.083,H-.112,0x40352c)
    const count=Math.max(2,Math.round(H/1.517))
    for(let j=0;j<count;j++){
       const a=Z+H*((j+.5)/count-.5),s=.524+.336*r()
       box(x,1.069,a,1.371,2*s,H/count*.979,r.pick([0x405e43,0x597444,0x577e54,0x586d43]))
    }
    box(x-side*1.391,.442,Z,.631,.569,H*.671,cedar)
 }
 const x=w*.019,W=v*.637,Z=d*.18
 for(let j of [-1,1]){
    box(x+j*W*.47,1.416,Z,.191,2.832,d*.197,steel)
    box(x,2.81,Z+j*d*.1,W,.157,.228,aluminium)
    box(x,2.702,Z+j*d*.087,W*.806,.114,.099,0xffd29a,1)
 }
 for(let i=0;i<8;i++)box(x+W*(i/7-.5),3.04,Z,.272,.328,d*.263,cedar)
 // A screened pair of air handlers behind the stair enclosure.
 const st=sign*w*.24
 box(st,1.376,z,3.183,2.74,3.276,steel,4)
 box(st,2.745,z,2.137,.138,2.148,dark,2)
 box(st,3.741,z,.216,2.23,.227,aluminium)
 box(st,4.87,z,.412,.366,.461,0xff2f18,1)
 if(q.h>127)point(st,5.03,z,0xff291d,.606,.617)
}
function solarRoof(b,q,p,signals){
 const {box,point}=address(b,p,signals),{w,d,c,s}=p
 const roofPoint=(u,y,v)=>[p.x+c*u+s*v,p.y+y,p.z-s*u+c*v]
 const face=(x,y,z,w,d,depth,tint)=>{
    b.stroke(roofPoint(x,y-.286*d,z-.5*d),roofPoint(x,y+.286*d,z+.5*d),c,-s,depth,w,tint)
 }
 const W=w*.541,n=Math.max(4,Math.floor(W/1.63)),pitch=Math.min(3.247,d*.148)
 const tall=q.h>136
 const side=q.seed%2===0?1:-1,cx=-side*w*.054
 const offset=d*.081
 const count=Math.max(2,Math.min(5,Math.floor(d*.441/pitch)))
 for(let a=0;a<count;a++){
    const z=offset+(a-(count-1)*.5)*pitch
    for(let k of [-1,1]){
       const r=1.08+k*.184*pitch
       box(cx,.5*r,z+k*.29*pitch,W*.931,r,.128,iron)
       box(cx,r,z+k*.29*pitch,W,.112,.179,aluminium)
    }
    face(cx,1.173,z,W+.273,pitch*.763,.148,0x728595)
    for(let j=0;j<n;j++){
       const x=cx+W*((j+.5)/n-.5)
       face(x,1.285,z,W/n-.057,pitch*.743,.122,(j+a)%3?0x183252:0x233c59)
    }
 }
 const X=side*w*.163,Z=-.271*d
 box(X,1.718,Z,w*.273,3.418,d*.171,0x83939a)
 box(X,3.476,Z,w*.273+.434,.23,d*.171+.362,iron)
 box(X,1.812,Z+d*.088,w*.234,1.923,.11,dark)
 for(let i=0;i<4;i++)box(X,1.19+i*.394,Z+d*.091,w*.234,.092,.231,steel)
 const r=side*w*.312
 for(let i=-1;i<=1;i++){
    const t=i*d*.129
    box(r,.827,t,w*.105,1.621,2.027,aluminium)
    box(r,1.66,t,1.426,.128,1.426,graphite,2)
 }
 for(let j of [-1,1])box(r-side*(w*.082+.244*j),.279,-.017*d,.198,.364,d*.462,0x8f8176)
 const u=-side*w*.231,h=tall?9.76:4.5
 box(u,h*.5,Z,.279,h,.293,steel)
 box(u,.551,Z,1.436,1.1,1.332,iron)
 box(u,h,Z,.452,.337,.471,0xff3225,1)
 if(tall)point(u,h+.17,Z,0xff241c,.637,.607)
}
// Deep extrusion at the scale of a structural bay remains visible above
// street LOD. Every member is derived from the tapered face, not its AABB.
function structuralBay(b,q,f,k){
 if(f.raked)return rakeTrim(b,q,f,0)
 const {w,h,cols,code,top,base}=f,H=top-base
 if(f.mat===3||H<12.8||w<5.71||cols<2||base>q.h+1)return 0
 const wall=facadeSpace(f),center=(base+top)*.5
 if(furnishedFront(b,q,f,wall,0))return 1
 const [, , , , frame,sill,,, ,period]=profiles[code]
 const family=(q.seed>>>6)%7
 const W=w/cols,stock=q.h>120?.756:.492,depth=.66+.097*family
 const fin=family===0||family===4
 const panel=family===1||family===5
 const broad=f.orthogonal&&w>14&&cols>4
 const end=stock*(fin?1.183:1)
 const member=(...a)=>wall.mount(b,...a)
 const fat=code===12||code===3||code===15
 const stone=fat?sill:frame
 if(!q.name&&f.orthogonal){
    const anchor=q.seed%cols
    if(panel||family===2){
       const sign=(k+q.seed)%2===0?1:-1
       const x=sign>0?w-W*.563:W*.563
       member(x,center,.146,W*.967,H,depth*.745,graphite)
       member(x+sign*W*.264,center,.453,W*.316,H+.179,depth*.764,stone)
       if(broad)member(x-sign*W*.328,center,.406,.311,H,depth*.754,sill)
    }
    if(family===3&&broad){
       const x=W*(.5+max(1,min(cols-2,anchor)))
       member(x,center,.291,W*.869,H,.83,iron)
       for(const j of [-1,1])member(x+j*W*.374,center,.763,.377,H,.825,stone)
    }
 }
 const step=fin?2:panel?5:fat?3:4
 if(!q.name||f.orthogonal)for(let j=0;j<=cols;j+=step){
    if(cols-j===1&&cols>2)continue
    const x=j*W,edge=j===0||j===cols
    const thick=edge?end*1.129:end*(fat?1.242:.752)
    member(x,center,depth*.381,thick,H-.033,edge?depth*.862:depth,stone)
    if(fin&&broad&&!edge)member(x,center,depth*.893,.135,H-.543,depth*.172,sill)
 }
 if(q.h>85&&H>16.7&&w>9.3){
   const spacing=family===4?6:family===6?8:period
   for(let j=Math.ceil((base+.43)/h);j*h<top-1.02;j++){
      if(j<=0||j%spacing)continue
      const y=h*j
      member(w*.5,y-.198,.273,w+.348,.516,.831,frame)
      if(spacing!==period||y+h>top-.38)continue
      member(w*.5,y+h*.474,.316,w+.326,h*.789,.754,dark)
      for(const loc of [.281,.559,.828])member(w*.5,y+h*loc,.657,w+.487,.206,.351,steel)
      member(w*.5,y+h-.088,.497,w+.524,.34,.908,sill)
   }
 }
 return 1
}
export function skylineStructure(b,q,walls,roof,signals,stats){
 const start=b.n
 if(q.warningLights)signals.push(...q.warningLights)
 if(distantRoof(q,roof)){
    const l=min(roof.w,roof.d)
    const landing=q.elevation==='lozenge'&&q.h>171&&l>22.5
    const operational=q.stock==='glass'||q.stock==='masonry'||q.stock==='metal'||q.stock==='hotel'
    const pad=!q.name&&q.h>93.7&&(landing||l>22.56&&operational&&(q.h>146||(q.seed>>>5)%3===1))
    const plant=!q.name&&q.h>81&&l>12.7&&(q.seed>>>6)%4!==3
    const garden=l>17.74&&(q.style==='twist'||q.elevation==='terrace'||q.elevation==='court'||q.elevation==='loft'||
       q.stock==='hotel'||q.stock==='homes'&&(q.seed>>>7)%3!==0)
    const solar=l>16.74&&(q.style==='facet'||!q.name&&((q.seed>>>3)%6===1||q.stock==='mill'||q.stock==='metal'&&q.seed%2===0))
    const kind=roofType(q,roof,plant?'utility':'basic')
    const integrated=kind==='lido'||kind==='lantern'||q.form==='pergola'||kind==='tank'
    if(pad){skyPad(b,roof,q,signals);stats.pads++}
    else if(kind&&(integrated||(!garden&&!solar))){
       roofKit(b,q,roof,signals,kind)
       if(plant)stats.plantRooms++
       stats[kind]=(stats[kind]||0)+1
    }
    else if(garden){gardenDeck(b,q,roof,signals);stats.gardens=(stats.gardens||0)+1}
    else if(solar){solarRoof(b,q,roof,signals);stats.solar=(stats.solar||0)+1}
    else if(plant){plantRoom(b,q,roof,signals);stats.plantRooms++}
    else rooftop(b,q,roof,false,signals)
    stats.roofs++
    for(const f of walls){
       if(Math.abs(f.top-q.h)>.271||Math.abs(f.d[1]-f.c[1])>.232)continue
       const p=f.d,s=f.c,dx=s[0]-p[0],dz=s[2]-p[2],L=hypot(dx,dz)
       if(L<.41)continue
       const u=dx/L,v=dz/L
       const x=(p[0]+s[0])*.5+.249*v,z=(p[2]+s[2])*.5-.249*u,y=roof.y
       b.member(x,y+.378,z,L+.111,.786,.533,u,v,steel)
       if(q.h>107)b.member(x,y+.814,z,L+.204,.131,.689,u,v,aluminium)
    }
 }else if(!q.warningLights&&q.name&&q.h>146&&q.style!=='spire'&&q.style!=='beacon'){
    // Only signal real, horizontal top faces, never an empty centre between towers.
    const cap=walls.filter(f=>Math.abs(f.d[1]-f.c[1])<.12&&f.w>3).sort((m,n)=>n.d[1]-m.d[1]||n.w-m.w)[0]
    if(cap&&cap.d[1]>q.y+q.h-4.9&&cap.d[1]<q.y+q.h+16){
       const u=(cap.c[0]+cap.d[0])*.5,v=(cap.c[2]+cap.d[2])*.5
       b.box(u,cap.d[1]+1.289,v,.429,2.606,.454,steel)
       b.box(u,cap.d[1]+2.79,v,.559,.481,.557,0xff2424,0,1)
       signals.push([u,cap.d[1]+2.9,v,0xff2114,1.033,.778])
    }
 }
 if(q.h>79.5){
    for(let k=0;k<walls.length;k++)stats.faces+=structuralBay(b,q,walls[k],k)
 }
 stats.members+=b.n-start
}
