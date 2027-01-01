// Blue Room. The recessed west wall is the outside face of a piano.
// The deck and roof follow the L-shaped building so that spectators can
// still walk between the sails and the palms in the inside corner.
import {Walk,P,T,cos,sin,plus,pearl,satin,white,navy,bronze,tube} from './form.js'
import {lobby,entrance,offset} from './concourse.js'
import {cutGlass,letters} from './retail.js'

const night=0x10285d,orange=0xff8c37,lime=0xffdf5d
function record(m,w,s){
 const {lod,b}=m
 const q=w.base(b,s,.239,6.951)
 q.box(0,0,.042,4.592,4.063,.374,0x084078,'coat')
 q.rod(0,0,.26,1.87,.224,0x12214a,'coat',P*.5,0,true)
 q.rod(0,0,.387,.611,.078,0xf4af3b,'brass',P*.5,0,true)
 q.rod(0,0,.443,.102,.062,0x36dde4,'lit',P*.5)
 if(lod)return
 const f=w.frame(s),a=w.pos(s,.239,6.951)
 const p=(u,v,z)=>[a[0]+f.u*u-f.v*z,a[1]+v,a[2]+f.v*u+f.u*z]
 for(let j=0;j<6;j++){
    const r=.744+.216*j,d=j%3===2?.023:.013
    const tint=j===5?0x33cee7:j===2?0xffbd66:0x295177
    const pt=k=>p(r*cos(k*T/35),r*sin(k*T/35),.391)
    for(let k=0;k<35;k++)m.pipe(pt(k),pt(k+1),d,tint,j===5?tube:satin,4)
 }
 const needle=[[-1.414,1.463],[-1.5,.852],[-.902,-.264],[-.754,-.334]].map(([x,y])=>p(x,y,.533))
 for(let i=0;i<3;i++)m.pipe(needle[i],needle[i+1],.068,white,pearl,6)
 q.put('ball',-1.414,1.463,.487,.363,.351,.345,0xf6b744,'brass')
 q.put('ball',-.762,-.336,.512,.233,.187,.176,0xff605a,'lit')
}
function keyboard(m,w){
 const {b,lod}=m
 const g=m.page(),accent=m.page(satin)
 const x=18.561,y=31.13,count=16
 const step=(y-x)/count
 w.panel(accent,.037,5.224,3.788,night,x-.117,y+.117)
 for(let i=0;i<count;i++){
    const s=x+(i+.5)*step
    const f=w.base(b,s,.137,5.472)
    const height=2.741+.418*sin(i*.594)
    f.box(0,3.452-height*.5,.0,step-.039,height,.321,0xfff4dc,'coat')
    if(lod)continue
    f.box(0,3.361-height,.027,step-.068,.197,.233,i%3?orange:0x30d1e0,'lit')
    if(i%7!==2&&i%7!==6&&i<count-1)
      f.box(step*.5,2.721,.308,.282,1.544,.327,night,'coat')
 }
 w.panel(g,.286,8.917,.133,bronze,x-.126,y+.126)
 if(lod)return
 const q=w.base(b,24.849,.163,4.923)
 q.box(0,0,.08,9.38,.823,.329,night,'coat')
 letters(q,'蓝调城客厅',0,.02,.298,5.936,.563,0xffe4ab,.127)
 for(const k of [-1,1]){
   for(let i=0;i<3;i++)q.box(k*(3.524+i*.316),0,.264,.084,.243+.076*i,.039,0x59f1fc,'lit')
 }
}
function band(m,w,s){
 const {b,lod}=m
 const q=w.base(b,s,.141,6.852)
 q.box(0,0,.067,11.182,3.121,.408,night,'coat')
 letters(q,'蓝调城客厅',0,.083,.458,8.341,1.592,white,.164,lod)
 for(let k of [-1,1])q.box(0,1.453*k,.317,11.286,.067,.088,lime,'metal')
 if(lod)return
 for(let k of [-1,1])for(let i=0;i<5;i++)
    q.box(k*(4.418+i*.236),0,.324,.088,1.633-.143*i,.154,i%2?orange:0x7cddfb,'lit')
}
export function salon(m){
 const {h,lod,b}=m
 const w=new Walk(h.outline),floor=4.588,roof=9.074
 const hall=w.nearest(555.635,69),s=lobby(m,w,floor,0x2c75a6,0xf8b552,white,hall,2.358)
 entrance(m,w,s,0,2.688,'蓝调城客厅',lime,3.591)
 entrance(m,w,hall,0,3.152,'南厅',orange,3.616)
 cutGlass(m,w,0,floor,roof,1,1.663,0x135aa2)
 m.cap(w.loop,roof,0xd0deeb)
 const g=m.page(),crown=u=>roof+.546+.406*cos(3*T*u/w.L+.874)
 if(lod===2){
   w.band(g,.189,8.521,.189,crown,white)
   w.panel(m.page(satin),.172,5.443,.231,lime)
   return
 }
 const depth=u=>.915+.379*sin(T*u/w.L-.241)
 const options={arcStep:lod?4.434:2.371}
 w.profile(g,[[0,8.632],[depth,8.632,0xa0bfd7],[depth,crown,white],
     [.052,offset(crown,-.058),white],[0,roof,0xd6e1eb]],0,w.L,options)
 w.band(m.page(tube),offset(depth,.018),8.772,offset(depth,.018),8.841,0x60edfb,0,w.L,options)
 for(let i=0;i<39;i++){
    const t=w.L*i/39
    if(t>18&&t<31.47)continue
    w.base(b,t,.069).box(0,6.617,0,.126,4.052,.229,0xeff9ff,'coat')
 }
 record(m,w,s)
 keyboard(m,w)
 band(m,w,hall)
 const fan=b.at(555.448,roof,53.561)
 fan.box(0,.287,0,8.417,.536,14.093,white,'coat')
 fan.box(0,.579,0,7.754,.514,13.512,0x368fae,'glass')
 if(!lod){
   for(let k=-4;k<=4;k++)fan.box(0,.876,k*1.637,8.074,.116,.115,white,'coat')
   const sun= w.nearest(553.347,41)
   for(let k=-9;k<=9;k++){
      const u=sun+k*.762
      const v=w.base(b,u,.196)
      v.box(0,6.855,0,.149,3.87,.261,k%5===0?0x36bfa7:0xb47444,'coat',-.271)
   }
 }
}
