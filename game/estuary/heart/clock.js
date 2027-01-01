import {drawOnce} from './ink.js'
import {decalText} from '../../library/kit.js'
import {P,T,cos,sin,lerp,point,spin,scale,Walk,Mill,white,navy,blue,aqua,orange,bronze,pearl,satin,stone,lit,tube,paint} from './form.js'
import {door,cutGlass,letters} from './retail.js'

const brass=0xf6bc5e,mint=0x22b8bb,deep=0x126d85,wall=0xfff4d9,dark=0x14475d
export const enamel=paint('Clock roof',.295,.33)
const dialCode=/* wgsl */`
fn pointer(p:vec2f,angle:f32,r:f32,stem:f32,pixel:f32)->f32{
 let dir=vec2f(sin(angle),cos(angle));
 let t=dot(p,dir);
 let tape=abs(dot(p,vec2f(dir.y,-dir.x)));
 let thick=stem*(1.-.52*smoothstep(0.,r,t));
 let box=max(tape-thick,max(t-r,-.117-t));
 return 1.-smoothstep(-pixel,pixel,box);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let p=i.uv*2.-1.;
 let soft=clamp(.5*length(fwidth(p)),.001,.12);
 // Keep all four dials on the same accelerated city clock as the HUD.
 // Golden-hour photography locks the displayed time at 17:48.
 let zone=select(926.,1152.,frame.clock.y>.5);
 let minutes=select(zone+frame.clock.x*.15625,1068.,frame.clock.z>.5);
 let turn=6.28318530718;
 let paint=textureSample(tex0,edge,i.uv).rgb;
 let hour=pointer(p,turn*fract(minutes/720.),.491,.051,soft);
 let minute=pointer(p,turn*fract(minutes/60.),.712,.033,soft);
 let second=pointer(p,turn*fract(minutes),.744,.011,soft);
 let boss=1.-smoothstep(.061-soft,.061+soft,length(p));
 var ink=mix(paint,vec3f(.009,.035,.067),max(hour,minute));
 ink=mix(ink,vec3f(1.,.171,.023),second);
 ink=mix(ink,vec3f(1.,.5,.09),boss);
 let inside=1.-smoothstep(.924,.976,length(p));
 s.albedo=ink*.67;
 s.emission=ink*inside*(.146+.64*frame.clock.y+.21*frame.clock.z);
 s.metallic=.179;
 s.roughness=.423;
 return s;
}`

let clockAsset
export function dial(){
 if(clockAsset)return clockAsset
 const mat=drawOnce('Old Customs / hours',512,512,g=>{
   g.fillStyle='#16546e';g.fillRect(0,0,512,512);g.translate(256,256)
   const ring=(r,c,d=0)=>{
    g.beginPath();g.arc(0,0,r,0,T)
    if(d){g.lineWidth=d;g.strokeStyle=c;g.stroke()}
    else{g.fillStyle=c;g.fill()}
   }
   ring(255,'#754820');ring(249,'#f8c170')
   ring(242,'#244665');ring(235,'#ffe8a9')
   const ivory=g.createRadialGradient(-34,-36,12,0,0,237)
   ivory.addColorStop(0,'#fffef7');ivory.addColorStop(.84,'#fffce4');ivory.addColorStop(1,'#d8bf80')
   ring(231,ivory);ring(200,'#b79242',2)
   ring(142,'#47636a',1.6);ring(136,'#b8a37a',2)
   for(let j=0;j<60;j++){
    g.save();g.rotate(T*j/60)
    const five=j%5===0
    g.fillStyle=five?'#14425e':'#47758b';g.fillRect(five?-4:-1.5,-226,five?8:3,five?21:10)
    g.restore()
   }
   for(let i=0;i<12;i++){
     const a=T*i/12
     decalText(g,['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i],
        Math.round(172*sin(a)),Math.round(-172*cos(a)),38,'#103850',60,800,'Georgia')
   }
   for(let j=0;j<8;j++){
    g.save();g.rotate(j*P/4)
    const tip=j%2===0?120:86
    g.fillStyle='#dfceb0';g.beginPath();g.moveTo(0,-tip);g.lineTo(0,0);g.lineTo(-13,-24);g.closePath();g.fill()
    g.fillStyle='#f0e7d6';g.beginPath();g.moveTo(0,-tip);g.lineTo(0,0);g.lineTo(13,-24);g.closePath();g.fill()
    g.restore()
   }
   decalText(g,'白 汐 关',0,-67,19,'#23506b',109,700)
   decalText(g,'B A I X I',0,76,15,'#1b4661',114,700,'Georgia')
 })
 mat.userData.bxEstuarySurface={id:'estuary.heart.clock',wgsl:dialCode,textures:[mat.map]}
 return clockAsset=mat
}
export function face(m,x,z,yaw){
 const b=m.b.at(x,0,z,yaw)
 const pt=(u,y,d)=>{
   const p=spin(x,z,yaw,u,d)
   return [p[0],y,p[1]]
 }
 return {b,pt}
}
function curveRing(m,plane,cx,cy,r,outer,d0,d1,n,tint,full=false){
 const g=m.page(pearl),metal=m.page(satin)
 const pos=(t,radius,d)=>plane.pt(cx+radius*cos(t),cy+radius*sin(t),d)
 const arc=full?T:P
 for(let i=0;i<n;i++){
   const lo=arc*i/n,hi=arc*(i+1)/n
   const a=pos(lo,r,d1),b=pos(lo,outer,d1),c=pos(hi,outer,d1),d=pos(hi,r,d1)
   g.quad(a,b,c,d,tint)
   if(m.lod<2){
    metal.quad(pos(lo,r,d0),a,d,pos(hi,r,d0),bronze)
    metal.quad(b,pos(lo,outer,d0),pos(hi,outer,d0),c,white)
   }
 }
}
export function lancet(m,plane,x,low,high,width,main=false){
 const {b,pt}=plane
 const r=width*.5,base=high-r,top=base-low
 const frame=main?.248:.158
 const amt=m.lod?8:18
 curveRing(m,plane,x,base,r,r+frame,.027,.317,amt,white)
 const g=m.page(pearl)
 const col=main?0x1b899f:deep
 const window=(s,t)=>pt(s,t,.057)
 const center=window(x,base)
 for(let j=0;j<amt;j++){
    const a=P*j/amt,c=P*(j+1)/amt
    const left=window(x+r*cos(a),base+r*sin(a)),right=window(x+r*cos(c),base+r*sin(c))
    g.tri(center,left,right,j%2?col:0x207d91)
 }
 if(main)door(b.at(x,.028,.074),width-.093,0,navy,brass,base-.071,m.lod)
 else{
   b.box(x,low+top/2,.047,width,top,.075,col,'glass')
   b.box(x,low+top/2,.184,.079,top,.092,brass,'brass')
   b.box(x,base-.58,.145,width,.061,.096,white,'coat')
 }
 b.box(x,base,.235,width,.103,.193,brass,'brass')
 for(const side of [-1,1]){
   b.box(x+side*(r+frame*.5),low+top/2,.157,frame,top,.314,white,'coat')
   if(!m.lod){
     b.box(x+side*(r+frame*.5),base-.235,.219,frame+.096,.192,.407,brass,'brass')
     b.box(x+side*(r+frame*.5),low+.106,.224,frame+.159,.21,.412,white,'coat')
   }
 }
 if(!m.lod)for(const fraction of [.25,.5,.75]){
    const a=P*fraction
    m.pipe(pt(x,base,.144),pt(x+r*cos(a),base+r*sin(a),.144),.032,0xf6d498,pearl,5)
 }
}
function cornerCaps(m,w){
 // The chamfers are occupied by two-storey glazed tide gauges and a
 // Venetian compass rose. Place these on the surveyed planes directly.
 const {b,lod}=m
 for(const f of w.frames){
   if(f.w<2.49||f.w>6.3)continue
   const span=Math.min(f.w-1.09,2.654)
   const q=w.base(b,f.s+f.w/2)
   const u=span*.5
   q.box(0,2.791,.050,span,3.964,.106,mint,'glass')
   q.box(0,8.154,.074,span+.153,4.398,.151,deep,'coat')
   if(lod)continue
   for(const k of [-1,1]){
     q.box((u+.157)*k,5.708,.141,.133,10.397,.284,white,'coat')
     q.box((u+.157)*k,5.708,.294,.057,10.248,.043,brass,'brass')
     q.box(u*k*.616,2.876,.157,.072,3.78,.079,brass,'brass')
     q.box(k*u*.671,8.102,.199,.047,4.2,.056,white,'coat')
   }
   for(let j=0;j<6;j++)q.box(0,1.12+j*.554,.166,span,.047,.067,j===4?brass:white,'coat')
   q.put('ring',0,8.528,.225,span*.785,span*.785,.661,brass,'brass',0,0,0)
   q.put('ball',0,8.528,.278,.173,.173,.11,white,'lit')
   for(let j=0;j<8;j++){
      const a=j*P*.25,d=(j%2?.114:.167)*span
      q.box(d*sin(a),8.528+d*cos(a),.219,.051,d*1.69,.083,j%2?white:brass,'brass',0,-a)
   }
   for(const y of [.815,4.822,5.958,10.43])q.box(0,y,.223,span+.391,.136,.438,white,'coat')
 }
}
function customsBase(m,w){
 const {b,lod,h}=m,cap=12.45
 w.panel(m.page(stone),0,0,cap-.04,wall)
 m.cap(h.outline,cap-.04,0xe6e1ce,stone)
 const levels=[[0,.378,.19,0x5c7c84],[5.16,.435,.515,white],[10.92,.507,.599,white],[11.95,.502,.648,white]]
 for(const [y,th,d,c]of levels){
    if(lod===2)w.panel(m.page(),d*.8,y,th,c)
    else{
       w.profile(m.page(),[[0,y],[d-.06,y,0x91b0b2],[d,y+.06,c],[d,y+th,c],[0,y+th,c]])
       w.panel(m.page(satin),d+.017,y+th*.51,.091,bronze)
    }
 }
 const walls=[[513.6,-19,0],[524,-31,P/2],[515,-43,P],[504,-29,-P/2]]
 if(lod===2){
    for(const [x,z,a]of walls){
       const q=b.at(x,0,z,a)
       for(let j=0;j<2;j++)q.box(0,2.31+j*5.63,.081,10,4,.153,0x347992,'glass')
    }
    return
 }
 cornerCaps(m,w)
 for(const [i,[x,z,a]]of walls.entries()){
    const f=face(m,x,z,a),q=f.b,entry=i%2===0
    for(let j=-1;j<=1;j++){
       const offset=j*(entry?3.99:4.52)
       lancet(m,f,offset,.38,4.826,j===0&&entry?3.665:2.62,j===0&&entry)
       lancet(m,f,offset,6.353,10.378,j===0?2.772:2.314)
       if(lod===0){
          q.box(offset,6.174,.328,3.014,.188,.672,white,'coat')
          q.box(offset,6.036,.352,2.442,.124,.503,bronze,'brass')
       }
    }
    if(entry){
       q.box(0,5.788,.531,5.687,.958,.226,dark,'coat')
       letters(q,'白汐海关',0,5.844,.71,4.378,.598,0xffde96,.13,lod)
       for(const k of [-1,1]){
         q.box(k*2.886,5.784,.548,.11,.995,.267,brass,'brass')
         q.box(k*5.666,5.582,.216,.281,10.69,.406,white,'coat')
         q.box(k*5.666,.628,.261,.426,.556,.547,white,'coat')
         q.box(k*5.666,.937,.264,.437,.123,.557,bronze,'brass')
         if(!lod){
           const lamp=q.at(k*2.304,2.262,.183)
           lamp.box(0,0,0,.346,.759,.248,dark,'coat')
           lamp.box(0,.136,.219,.289,.451,.257,0xffe1a3,'lit')
           for(const j of [-1,1])lamp.box(.141*j,.124,.318,.035,.53,.046,brass,'brass')
           for(const j of [-1,1])lamp.box(0,.135+j*.252,.216,.365,.064,.348,bronze,'brass')
         }
       }
    }
 }
 if(!lod){
   for(const [i,[x,z]]of [[506.14,-39.22],[506.13,-22.82],[521.78,-22],[521.78,-39.73]].entries()){
      b.rod(x,12.923,z,.117,1.02,brass,'brass')
      b.put('ball',x,13.412,z,.472,.493,.472,0xffcc77,'lit')
   }
 }
}
function dialFace(m,f,x,y,w){
 const {b}=f,lod=m.lod
 b.plane(x,y,.095,w,w,white,dial())
 if(lod===2)return
 const r=w*.5
 curveRing(m,f,x,y,r*.936,r*1.016,.032,.25,lod?16:44,brass,true)
 if(lod===1)return
 curveRing(m,f,x,y,r*1.018,r*1.052,.037,.153,28,white,true)
 for(let i=0;i<12;i++){
   const a=T*i/12
   b.box(x+sin(a)*r*.852,y+cos(a)*r*.852,.125,.068,.203,.05,bronze,'brass',0,-a)
 }
 b.rod(x,y,.172,.142,.186,brass,'brass',P*.5)
}
function tower(m,x,z){
 const {b,lod}=m
 const square=(r,v)=>[[x-v,z-r],[x-r,z-v],[x-r,z+v],[x-v,z+r],[x+v,z+r],[x+r,z+v],[x+r,z-v],[x+v,z-r]]
 const a=square(9,5.07),q=square(5.68,4.33),c=square(5,4.21)
 m.page(enamel).loft(a,q,12.415,15.443,mint)
 m.solid(q,15.442,15.963,white,pearl,true,false)
 m.solid(c,15.96,26.446,wall,stone,false,false)
 if(!lod){
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length
    for(let l=0;l<5;l++){
      const t=l/5
      const pos=(loop,y)=>point([lerp(loop[j][0],loop[k][0],t),lerp(loop[j][1],loop[k][1],t)],y)
      m.pipe(pos(a,12.458),pos(q,15.506),.043,0x8ad9d3,satin,4)
    }
   }
 }
 // Four true faces, not an axis-following billboard.
 for(let i=0;i<4;i++){
    const yaw=i*P*.5,local=spin(x,z,yaw,0,5)
    const f=face(m,...local,yaw)
    dialFace(m,f,0,22.354,6.152)
    if(lod===2)continue
    const edge=f.b
    for(let k of [-1,1]){
       edge.box(4.055*k,21.142,.181,.471,10.34,.356,white,'coat')
       edge.box(4.055*k,21.112,.379,.132,10.22,.062,brass,'brass')
       edge.box(3.585*k,22.196,.08,.212,7.452,.132,deep,'coat')
       for(const side of [-1,1]){
         const u=1.28*k+.42*side
         edge.box(u,17.61,.076,.653,2.392,.154,dark,'ribs')
         if(!lod)for(let j=0;j<7;j++)edge.box(u,16.715+j*.306,.203,.685,.063,.149,brass,'brass')
       }
    }
    edge.box(0,19.05,.282,7.51,.19,.493,white,'coat')
    edge.box(0,25.832,.281,8.72,.265,.462,white,'coat')
    for(const s of [-1,1])for(const t of [-1,1]){
       const X=s*2.971,Y=22.46+t*2.656
       edge.box(X,Y,.176,.64,.64,.118,deep,'coat',0,P*.25)
       if(!lod)edge.box(X,Y,.248,.343,.343,.07,brass,'brass',0,P*.25)
    }
 }
 m.solid(q,26.428,26.958,white)
 let previous=null
 const rows=[[6,4.719,26.912],[4.933,3.526,27.917],[3.414,2.394,29.226],[1.18,.798,34.24],[.357,.19,36.65]]
 for(const [j,[u,v,y]]of rows.entries()){
    const loop=square(u,v)
    if(previous){
       const [prev,lo]=previous
       m.page(enamel).loft(prev,loop,lo,y,j===1?0x129aa8:j===2?0x1eadae:mint)
       if(lod<2)for(let i=0;i<8;i++){
          m.pipe(point(prev[i],lo),point(loop[i],y),j<2?.109:.076,i%2===1?white:brass,pearl,5,.059)
       }
    }
    previous=[loop,y]
 }
 m.cap(previous[0],36.65,brass,satin)
 b.rod(x,37.47,z,.082,1.84,brass,'brass')
 b.put('ball',x,36.836,z,.536,.512,.536,brass,'brass')
 b.put('ball',x,38.422,z,.294,.31,.294,0xffad4c,'neon')
 if(lod<2)for(let i=0;i<4;i++){
    const yaw=i*P*.5,spire=b.at(x,0,z,yaw)
    spire.box(0,29.251,3.493,.947,1.755,.842,white,'coat')
    spire.box(0,29.264,3.949,.593,1.155,.086,dark,'glass')
    spire.box(0,30.112,3.388,.832,.832,1.15,deep,'coat',0,P*.25)
    spire.box(0,29.071,3.995,.061,1.47,.055,brass,'brass')
 }
}
export function customs(m){
 customsBase(m,new Walk(m.h.outline))
 tower(m,m.h.x,m.h.z)
}
