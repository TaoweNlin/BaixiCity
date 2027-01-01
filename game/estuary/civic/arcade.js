import {sheet,rect} from './stencil.js'
// A local catalogue of canopies. A unit is a bay bounded by two frames.
// Bending radii and beam dimensions are independent of the number of bays.
import {PI,TAU,seeded,drawOnce,decalText} from '../../library/kit.js'
import {ground,dimension} from '../plan.js'
import {Mill,pearl,satin,membrane,lit,clearPane,stone,leaf,tube} from '../heart/form.js'
import {waypanel} from './stationery.js'
import {beam} from '../ribbon.js'
const {sin,cos,min,max,abs}=Math
const blue=0x2182ab,ink=0x173755,pearlWhite=0xfffcee,amber=0xffae3f,coral=0xf75c5b,marine=0x0ba7a2,lemon=0xffd047,powder=0x95dfea
const accents=[marine,coral,blue,amber,0x677bfd,0xea598e]
const out={S024:-PI*.5,S025:-PI*.5,S040:PI*.5,S041:-PI*.5,S062:PI,S166:PI-PI/36,S168:PI,S169:PI,S174:PI,S176:-PI+.105,S178:PI-.122}
const angle={S039:.3142,S042:.0873,S060:.3491}
export function footprint(h){
 const {x,z}=h
 let yaw=out[h.id]??angle[h.id]??0
 if(!(h.id in angle)&&!(h.id in out)){
   const s=dimension(h.outline)
   if(s.w<s.d)yaw=PI*.5
 }
 const c=cos(yaw),s=sin(yaw)
 const v=h.outline.map(([X,Z])=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c])
 return {...dimension(v),x,z,yaw}
}
function dy(p,a,b,h){return ground(p.x+a*cos(p.yaw)+b*sin(p.yaw),p.z+b*cos(p.yaw)-a*sin(p.yaw))-h.y}
export function bench(q,w,lod,color=blue,title='小坐片刻',back=true,interactive=true){
 w=min(w,4.81)
 q.solid(0,-.069,w,.583,back?.86:.438,0,'bench')
 q.box(0,.316,0,w-.068,.094,.433,ink,'metal')
 for(const s of [-1,1]){
    const p=q.at(s*w*.389,0,0)
    p.box(0,.203,-.015,.113,.368,.41,ink,'metal')
    p.box(0,.051,-.015,.176,.102,.512,color,'paint')
    if(back)p.box(0,.603,-.262,.077,.627,.099,ink,'metal',0,0,-.143)
    if(!lod&&back){
      p.box(0,.627,.013,.066,.039,.409,ink,'metal')
      p.box(0,.517,.174,.051,.261,.061,ink,'metal')
    }
 }
 if(!lod){
   for(let j=0;j<5;j++)q.box(0,.401,j*.114-.212,w,.078,.104,j%2?0xce8b58:0xe3af71,'wood')
   if(back)for(let j=0;j<3;j++)q.box(0,.598+j*.12,-.216-j*.022,w-.031,.105,.057,j===2?color:0xd49657,j===2?'paint':'wood',0,0,-.144)
   for(const s of [-1,1])for(let j=0;j<5;j++)q.rod(s*w*.391,.441,j*.114-.206,.011,.007,ink,'metal')
 }else{
   q.box(0,.407,0,w,.086,.556,0xdb8c53,'wood')
   if(back)q.box(0,.666,-.231,w,.379,.077,color,'paint',0,0,-.162)
 }
 if(interactive){
    const n=max(1,Math.floor(w/1.45))
    for(let j=0;j<n;j++)q.anchor('bench',(j+.5-n*.5)*w/n,0,.073,0,{action:'sit',seatHeight:.445,title})
 }
}
function timetable(b,h,accent,lod){
 b.solid(0,0,1.107,.17,2.359,0,'signal')
 b.box(0,1.139,0,1.112,2.294,.148,ink,'metal')
 b.box(0,2.212,0,1.151,.207,.182,accent,'coat')
 b.box(0,.259,0,1.164,.512,.224,0x314764,'metal')
 if(lod===2)return
 const board=typeof document==='undefined'?null:drawOnce('estuary.shelter',336,512,(g,w,t)=>{
    g.fillStyle='#eef8f4';g.fillRect(0,0,w,t)
    g.fillStyle='#113154';g.fillRect(0,0,w,62)
    decalText(g,'白汐出行    /   BX   ROUTES',162,32,22,'#eef8fb',311,800)
    const bands=['#fb7750','#03b2c2','#6862bf']
    for(let i=0;i<3;i++){
       const color=bands[i]
       g.strokeStyle=color;g.lineWidth=9;g.lineJoin='round'
       const pts=i===0?[[41,125],[105,125],[191,214],[302,214]]:i===1?[[94,289],[149,238],[149,95]]:[[55,188],[102,188],[197,284],[306,284]]
       g.beginPath()
       for(const [x,y]of pts)g.lineTo(x,y)
       g.stroke()
       for(const [x,y]of pts){
           g.fillStyle='white';g.beginPath();g.arc(x,y,9.8,0,TAU);g.fill();g.lineWidth=4;g.stroke()
       }
       const y=336+i*57
       g.fillStyle=color;g.fillRect(16,y,65,39)
       decalText(g,['B12','G3','K8'][i],48,y+19,23,'white',60)
       decalText(g,['云湾线   ·   霓湾','上庭大道   ·   北岸','白帆路   ·   海棠'][i],194,y+19,22,'#1a3540',202)
    }
 },{bright:1.05})
 if(board)b.plane(0,1.31,.085,.976,1.494,0xffffff,board)
 if(!lod){
    for(const s of [-1,1])b.box(.522*s,1.335,.084,.014,1.632,.021,0xf0fbff,'lit')
    b.box(0,.371,.136,.629,.072,.029,powder,'lit')
 }
}
function passenger(q,h,p,lod){
 const k=Number(h.id.slice(1)),rail=h.id==='S024',taxi=h.id==='S176'
 const accent=taxi?lemon:rail?marine:accents[k%accents.length]
 const width=p.w-.22,D=min(rail?4.68:3.68,p.d-.124)
 const slab=sheet(q,(x,z)=>dy(p,x,z,h))
 const sections=Math.ceil(width/1.623)
 for(let i=0;i<sections;i++){
    const l=(width+.261)/sections,u=(i+.5-sections*.5)*l
    slab.block(u,.158,l+.014,D+.633,0xebe5d9,.018,'stone')
    slab.block(u,-D*.5-.079,l+.012,.131,0x47606c,.026,'grate')
    slab.block(u,D*.5+.338,l+.016,.193,0xe9b856,.031,'rubber')
 }
 slab.flush()
 const H=rail?3.88:3.17,back=-D*.5+.287
 const n=max(2,Math.round(width/(rail?4.53:3.845))),L=(width-.91)/n
 const m=new Mill(q,h,lod)
 const cap=m.page(pearl),film=m.page(membrane),outer=m.page(satin)
 const at=(u,v,e=0)=>[u*width,H+.184*v-.118*cos(PI*2*v)+.104*sin(u*PI)+e,(v-.5)*D]
 const N=lod===2?4:8
 for(let i=0;i<n;i++){
    const u=i/n-.5,U=u+1/n
    for(let j=0;j<N;j++){
       const v=j/N,V=(j+1)/N
       const translucent=j!==0&&j!==N-1
       const color=translucent?(i%2?0xc7eafe:0xf2f5ed):accent
       const g=translucent?film:cap
       const a=at(u,v),b=at(u,V),c=at(U,V),d=at(U,v)
       g.quad(a,b,c,d,color)
       cap.quad(at(u,v,-.109),at(U,v,-.109),at(U,V,-.109),at(u,V,-.109),translucent?0xe0e7e4:accent)
       if(i===0)outer.quad(a,at(u,v,-.109),at(u,V,-.109),b,ink)
       if(i===n-1)outer.quad(c,at(U,V,-.109),at(U,v,-.109),d,ink)
    }
    for(const v of [0,1]){
       const A=at(u,v),B=at(U,v),C=at(U,v,-.226),E=at(u,v,-.226)
       if(v===1)outer.quad(A,E,C,B,accent);else outer.quad(A,B,C,E,accent)
       m.pipe(C,E,.038,pearlWhite,lit)
    }
 }
 for(let i=0;i<=n;i++){
    const x=(i-n*.5)*L
    const off=dy(p,x,back,h),height=H-.202+.104*sin(x*PI/width)
    q.solid(x,back,.21,.229,height-off,off,'fence')
    q.box(x,(off+height)*.5,back,.171,height-off,.186,ink,'metal')
    q.box(x,off+.246,back,.277,.486,.314,accent,'coat')
    q.box(x,height-.093,.004,.149,.164,D-.089,0x354b6c,'metal')
    q.line([x,height*.664,back],[x,height-.086,D*.302],.067,ink,'metal',true)
    if(lod<2){
       for(let j=0;j<N;j++)m.pipe(at(x/width,j/N,.02),at(x/width,(j+1)/N,.02),.036,pearlWhite,pearl)
       q.box(x,height*.476,back+.101,.046,1.217,.034,powder,'lit')
    }
    if(!i)continue
    const mx=x-L*.5,delta=dy(p,mx,back,h)
    if(rail&&i===2)continue
    const panel=q.at(mx,delta,back)
    panel.solid(0,0,L,.128,2.492,0,'fence')
    panel.box(0,1.383,0,L-.138,2.08,.069,0x9cdafb,clearPane)
    panel.box(0,.748,.042,L-.141,.076,.042,accent,'paint')
    panel.box(0,2.438,0,L-.125,.082,.119,ink,'metal')
    if(lod===0)for(let j=0;j<11;j++){
       const u=((j+.5)/11-.5)*(L-.251)
       panel.box(u,1.455,.051,.122,.054,.026,pearlWhite,'paint',0,.451)
    }
    if(i===n){
       timetable(panel.at(L*.149,.017,.141),h,accent,lod)
    }else{
       const az=back+.53
       const w=min(2.564,L-.486)
       bench(q.at(mx,dy(p,mx,az,h),az),w,lod,accent,'在'+h.name+'休息')
    }
 }
 const len=min(4.674,width*.726),front=D*.5+.081
 q.box(0,H-.424,front,len+.156,.676,.187,ink,'metal')
 const name=rail?'霓湾站':h.name.replace(/公交亭|站牌棚|雨棚|出租车候车亭|站台/,'站')
 if(lod!==2)waypanel(q,name,rail?'YUNWAN  /  T3':taxi?'TAXI  /  ARRIVAL':'BAIXI   /   CITY TRANSIT',len,.595,H-.424,front+.107,rail?3:2,rail?'T3':taxi?'TX':'B')
 q.anchor('light',0,H-.45,front-.46,0,{fixture:'canopy',power:8.74,reach:5.26,color:0xedfffc})
 if(!lod)for(let i=0;i<n;i++){
    const mx=(i+.5-n*.5)*L
    q.box(mx,H-.336,.411,L*.743,.041,.133,pearlWhite,'lit')
    q.box(mx,dy(p,mx,front+.34,h)+.027,front+.34,L-.181,.036,.188,accent,'rubber')
 }
 m.put()
}
function ribbons(q,h,p,lod){
 const index=Number(h.id.slice(1))
 const w=p.w-.19,d=p.d-.17,low=h.id==='S042'||h.id==='S060'
 const fan=h.id==='S039',wind=h.id==='S060',bay=h.id==='S128'||h.id==='S127'
 const H=fan?4.247:bay?3.79:3.374
 const accent=accents[index%accents.length]
 const frame=wind?0x9c632f:low?0xe58b46:0x396485
 const m=new Mill(q,h,lod),roof=m.page(membrane),beamwork=m.page(satin)
 const n=Math.max(2,Math.ceil(w/4.868)),l=w/n
 const y=(s,t)=>H+.134*sin(3*s*PI)+.475*cos(PI*t)+.132*cos(s*PI*n*2)+t*.194
 const pt=(u,v,low=0)=>{
   const tip=max(0,sin(PI*(u+.5)))
   const taper=fan?.34+.66*pow(tip,.71):wind?.625+.375*tip:1
   return [u*w,y(u,v)+low,taper*v*d]
 }
 const bands=lod===2?4:10,A=lod===2?2:5
 for(let i=0;i<n;i++){
    for(let k=0;k<A;k++){
       const s=(i+k/A)/n-.5,S=s+1/(n*A)
       const arch=j=>pt(s,j)
       for(let j=0;j<bands;j++){
          const t=j/bands-.5,T=t+1/bands
          const edge=j===0||j===bands-1
          const col=edge?accent:wind&&j%2===1?0xe8b574:k%2?0xfffcdd:0xfff7eb
          roof.quad(pt(s,t),pt(s,T),pt(S,T),pt(S,t),col)
          roof.quad(pt(s,t,-.078),pt(S,t,-.078),pt(S,T,-.078),pt(s,T,-.078),col)
          if(k===0||lod===0){
             m.pipe(pt(s,t,-.086),pt(s,T,-.086),k===0?.077:.026,frame,satin)
          }
          if(i===n-1&&k===A-1)m.pipe(pt(S,t,-.048),pt(S,T,-.048),.069,frame,satin)
       }
       for(const side of [-.5,.5]){
         const a=pt(s,side),b=pt(S,side)
         m.pipe(a,b,.082,frame,satin)
         m.pipe(pt(s,side,-.068),pt(S,side,-.068),.038,wind?0xffb156:powder,lit)
         if(!lod&&wind){
           const span=.451+.115*sin(PI*s*7)
           const [x,y,z]=pt(s,side,-.11)
           q.rod(x,y-span*.35,z,.009,span*.74,ink,'metal')
           q.put('ball',x,y-span*.863,z,.23,.232,.23,[0xfabd49,0xfffff3,0x85e6f9][(i+k)%3],'glass')
           q.box(x,y-span*1.21,z,.095,.21,.018,accent,'canvas',.13+k*.247,.305*sin(s*45))
         }
       }
    }
 }
 const count=fan?1:n
 for(let i=0;i<count;i++){
    const u=(i+.5)/count-.5,x=u*w
    const bottom=dy(p,x,0,h),mast=y(u,0)-bottom-.211
    const post=q.at(x,bottom,0)
    post.solid(0,0,.279,.279,mast,0,'fence')
    post.rod(0,mast*.5,0,.124,mast,frame,'metal',0,0,true)
    post.rod(0,.251,0,.259,.497,ink,'stone',0,0,true)
    post.rod(0,.579,0,.161,.132,accent,'paint',0,0,true)
    for(const k of [-1,1]){
      for(const dx of [-1,1]){
        const stop=pt(u+dx*.356/count,.345*k,-.086)
        m.pipe([x,bottom+mast*.61,0],stop,.09,frame,satin,7,.054)
      }
      if(fan)continue
      if(i%2===0&&!bay&&d>2.632){
         const z=k*.679
         bench(q.at(x,dy(p,x,z,h),z,k===-1?PI:0),min(l-.761,2.215),lod,accent,'在廊下乘凉',false)
      }
    }
    if(i%2===0)post.anchor('light',0,mast-.594,0,0,{fixture:'canopy',color:0xffebc9,power:6.35,reach:5.018})
 }
 m.put()
}
const pow=Math.pow
export function arcade(b,h,lod){
 const p=footprint(h),q=b.at(p.x,h.y,p.z,p.yaw)
 if(h.k==='bus'||['S014','S024','S040','S062'].includes(h.id))return passenger(q,h,p,lod)
 if(h.k==='bench'){
    const n=max(1,Math.floor(p.w/2.333))
    for(let j=0;j<n;j++){
       const x=(j+.5-n/2)*p.w/n
       bench(q.at(x,dy(p,x,0,h),0),p.w/n-.261,lod,h.id==='S025'?marine:amber)
    }
    return
 }
 ribbons(q,h,p,lod)
}
