import * as T from 'three'
import {Z,PI,turn,both,swatch,stamped,label,css,barcode,bevelRect,profile,bolt,
  slats,tube,ink,iron,graphite,orange,gold,ice,enamel,alloy,rubber,steel} from '../craft/assembly.js'
import {annulus,mount,film,moteSeeds,cloudMaterial,twinkle} from '../craft/optics.js'

const display=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let p=i.uv;
 let base=textureSample(tex0,edge,p).rgb;
 let v=mat.extra[0];
 let scan=exp(-abs(p.y-fract(.18*frame.clock.x+v.z*.78))*44.);
 let power=mix(.421,1.13,v.x)+v.y*.906;
 let done=mat.extra[0].w;
 let diag=pow(max(.0,.5+.5*sin(6.*p.x-5.*p.y+1.9)),7.);
 let flash=vec3f(.37,.91,.937)*(.3+power)*scan;
 let fill=(1.-smoothstep(v.z,v.z+.022,p.x))*smoothstep(.059,.069,p.y)*(1.-smoothstep(.099,.105,p.y));
 s.albedo=vec3f(.009,.031,.047);
 s.roughness=.175;
 s.metallic=.19;
 s.emission=base*power+flash*.273+diag*vec3f(.041,.099,.106)+fill*vec3f(.066,.72,.52);
 return s;
}`
function screenMap(bay){
 return swatch(768,400,(g,w,h)=>{
    g.fillStyle='#103c50';g.fillRect(0,0,w,h)
    g.strokeStyle='#245263';g.lineWidth=1.5
    for(let k=0;k<32;k++){
       g.beginPath();g.moveTo(0,k*25);g.lineTo(768,k*25);g.moveTo(k*25,0);g.lineTo(k*25,400);g.stroke()
    }
    g.fillStyle='#276777';g.fillRect(0,0,w,54)
    label(g,'BX   //   SORT    '+bay,20,26,28,'#d4f5f1','left',800)
    label(g,'SCAN   /   04',741,26,25,'#bbf3ff','right',800)
    g.strokeStyle='#9de3ef';g.lineWidth=3
    const stroke=(...points)=>{g.beginPath();for(const p of points)g.lineTo(...p);g.stroke()}
    const x=465,y=183
    stroke([x-106,y],[x,y-61],[x+106,y],[x,y+61],[x-106,y])
    stroke([x-106,y],[x-106,y+99],[x,y+164],[x+106,y+99],[x+106,y])
    stroke([x,y+164],[x,y+61])
    for(const d of [17,37])stroke([x-106+d,y-.56*d],[x+d,y+61-.56*d],[x+d,y+161-.59*d])
    for(const side of both)for(const a of both)stroke([x+side*112,211+a*127],[x+side*135,211+a*127],[x+side*135,211+a*105])
    label(g,'04',39,142,107,'#cdf9f1','left')
    label(g,'CARGO   /   '+bay,39,222,26,'#c1eef3','left')
    g.fillStyle='#529eaa'
    for(let i=0;i<4;i++)g.fillRect(40,260+i*17,133+55*Math.cos(i*4),7)
    for(let i=0;i<12;i++)g.fillRect(685,86+i*22,i%3===0?44:19,7)
    g.fillRect(0,356,768,23)
    barcode(g,251,89,38,238,'#97c8cc',25)
 },'Transfer / optical volume')
}
function idMark(s,n){
 return swatch(480,244,(g,w,h)=>{
   g.fillStyle=css(s.color);g.fillRect(0,0,w,h)
   const dark=n===1?'#092f47':'#271f37'
   g.fillStyle=dark;g.fillRect(0,0,37,h)
   g.save();g.translate(244,122);g.transform(1,0,-.13,1,0,0)
   label(g,s.letter,0,-13,211,'#fffcee')
   g.restore()
   g.fillStyle=dark
   for(let i=0;i<4;i++)g.fillRect(55+i*11,210,6,19-i*3)
   label(g,'BX · 0'+(n+1),460,216,20,dark,'right',870)
 },'Optical bay '+s.letter)
}
const crate=/* wgsl */`
 @fragment fn fragment(i:Hit)->@location(0) vec4f{
    let p=abs(2.*i.uv-1.);
    let data=mat.extra[0];
    let speed=frame.clock.x;
    let edge=1.-max(p.x,p.y);
    let aa=min(.15,max(.006,fwidth(edge)));
    let rim=1.-smoothstep(.032-aa,.032+aa,edge);
    let seam=(1.-smoothstep(.006,.018+aa,abs(p.x-.13)))*step(.84,abs(i.normal.y)+abs(i.normal.z));
    let label=1.-smoothstep(.025,.036+aa,abs(i.uv.y-.23));
    let ink=label*step(.61,i.uv.x)*step(i.uv.x,.867)*step(.36,fract(i.uv.x*32.));
    let height=(i.local.y+.5);
    let slices=.53+.47*cos(height*179.-speed*6.);
    let scan=exp(-abs(height-(1.-data.z))*28.)*data.y;
    let col=mix(mat.tint.rgb,vec3f(.045,.95,1.),data.y*.63);
    let luma=.684*rim+.425*seam+.295*ink+.79*scan+.046+.029*slices;
    let pale=mix(col*1.95,col*2.+vec3f(.72),rim*.64+scan*.22);
    return vec4f(pale,luma*(.58+.35*data.x));
 }`
const scanner=/* wgsl */`
 fn stroke19(p:vec2f,a:vec2f,b:vec2f)->f32{
   let v=b-a;let w=p-a;
   return length(w-v*clamp(dot(w,v)/dot(v,v),0.,1.));
 }
 @fragment fn fragment(i:Hit)->@location(0) vec4f{
    let p=i.uv*2.-1.;
    let a=mat.extra[0];
    let r=length(p);
    let fade=1.-smoothstep(.84,1.,r);
    let angle=atan2(p.y,p.x);
    let wave=cos(angle*3.+frame.clock.x*(3.6+3.5*a.y));
    let raster=.61+.39*sin(p.y*131.+frame.clock.x*8.5);
    let line=exp(-abs(p.y-1.18+2.36*a.z)*26.);
    let iris=exp(-abs(r-.802)*14.);
    let flash=iris*(.332+.271*wave)+.035*raster+.67*line*a.y+.127*a.y*raster;
    let m=vec2f(-.102,-.191);
    let distMark=min(stroke19(p,vec2f(-.36,.045),m),stroke19(p,m,vec2f(.366,.281)));
    let tick=1.-smoothstep(.05,.064,distMark);
    let light=select(mix(mat.tint.rgb*1.68,vec3f(.41,2.03,2.48),line),vec3f(.23,2.8,1.47),a.w>.5);
    return vec4f(light,fade*(flash*(a.x+.27)+a.w*(tick+exp(-distMark*7.)*.276)));
 }`
const guide=/* wgsl */`
 @fragment fn fragment(i:Hit)->@location(0) vec4f{
   let x=i.uv.x*6.2831853;
   let r=i.uv.y;
   let t=frame.clock.x;
   let fall=1.-smoothstep(1.01,1.12,r);
   let bar=step(.22,fract(i.uv.x*6.+.07*t))*(1.-smoothstep(.008,.015,abs(r-.977)));
   let scan=exp(-abs(r-.68-.299*fract(.57*t))*61.)*.243;
   let fine=step(.87,fract(i.uv.x*58.))*(1.-smoothstep(.02,.028,abs(r-1.027)));
   let power=.134*pow(r,3.)+.651*bar+scan+.69*fine;
   return vec4f(mat.tint.rgb*2.47,min(1.,power*fall));
 }`
function protectiveBail(b,x,z){
  const pts=[[x,.08,z-.747],[x,.456,z-.739],[x,.519,z-.688],[x,.539,z-.564],[x,.539,z+.52],
    [x,.51,z+.623],[x,.452,z+.673],[x,.08,z+.68]]
  tube(b,pts,.068,0xf8a416,'paint',23)
  for(const k of both){
     const end=k>0?z+.679:z-.746
     b.box(x,.054,end,.31,.105,.31,iron,'metal',.026)
     b.cylinder(x,.126,end,.108,.183,orange,'paint',0,.848,12)
     for(const s of both)b.cylinder(x+.088*s,.11,end+.079,.023,.023,alloy,'metal',0,1,6)
     b.cylinder(x,.537,z+.33*k,.074,.108,ink,'rubber',Z)
  }
}
function housing(q,col){
 bevelRect(q,0,.307,0,1.914,.421,1.274,.127,iron,'metal',.043)
 q.box(0,.114,.01,1.998,.174,1.38,rubber,'rubber',.041)
 // Side silhouettes control the slope of both shell and screen lip.
 const side=q.at(0,0,0,-PI/2)
 const pts=[[-.579,.354],[-.557,1.423],[-.372,1.662],[.216,1.662],[.722,1.097],[.722,.404],[.626,.305],[-.38,.306]]
 profile(side,pts,0,1.734,.033,enamel)
 for(const k of both){
   profile(side,[[.702,1.11],[.245,1.649],[.074,1.651],[.402,1.168],[.71,.862]],.859*k,.079,.013,col)
   profile(side,[[-.502,.399],[-.499,1.025],[-.342,1.159],[.044,1.159],[.327,.807],[.326,.34],[-.361,.34]],.876*k,.067,.018,iron,'metal')
   const panel=q.at(k*.94,0,0,k*PI/2)
   slats(panel,0,.607,.002,.47,.281,6,slate)
   q.box(k*.664,.72,.747,.275,.49,.035,col,'paint',.017)
   for(const j of both)bolt(q,k*.666,.71+.164*j,.775,.031)
   protectiveBail(q,k*1.092,.056)
 }
 q.box(0,.719,.752,.908,.479,.032,0xbdbcb0,'metal',.026)
 q.box(0,.73,.772,.856,.421,.028,0xe5d8c3,'paint',.026)
 q.box(0,1.024,.789,1.317,.144,.075,ink,'rubber',.027)
 for(let k=0;k<10;k++)q.box(-.534+k*.119,1.03,.836,.081,.051,.032,k>7?gold:slate,'metal',.009)
 q.box(0,.313,.677,.821,.109,.036,ice,'neon',.013)
 slats(q,0,.669,.812,.49,.19,3,steel)
 q.box(0,1.716,.133,1.417,.066,.111,ink,'rubber',.022)
 for(const s of both)q.box(s*.417,1.718,.203,.371,.021,.031,ice,'neon')
 // A broad screen set into the canted front.
 q.box(0,1.361,.52,1.479,.74,.122,iron,'metal',.04,[-.729,0,0])
 q.box(0,1.404,.568,1.407,.678,.071,ink,'rubber',.029,[-.729,0,0])
}
const slate=0x687285
export function consoleUnit(scene,b,solid,light,s,n){
 const {x,z,letter,color}=s,q=b.at(x,0,z,PI)
 const state=new Float32Array([0,0,0,0])
 const change=d=>d.set(state,16)
 housing(q,color)
 const screen=stamped(scene,screenMap(letter),x,1.432,z-.601,1.322,.618,PI,-.729)
 screen.material.userData.bxEstuarySurface={id:'sorting.glass',wgsl:display,textures:[screen.material.map],dynamic:change}
 const oy=1.948,oz=-.441
 q.ring(0,oy,oz,.716,.151,iron,'metal',0,72,10)
 q.ring(0,oy,oz+.04,.734,.128,enamel,'paint',0,72,12)
 q.ring(0,oy,oz+.074,.603,.053,ink,'rubber',0,72,9)
 q.ring(0,oy,oz+.068,.551,.028,steel,'metal',0,72,9)
 for(let i=0;i<24;i++){
   const a=i*turn/24,cs=Math.cos(a),sn=Math.sin(a),u=.742*cs,v=oy+.742*sn
   if(i%3===0){
     q.box(u,v,oz+.168,.224,.048,.023,i%6?graphite:color,'metal',.011,[0,0,a])
     bolt(q,u,v,oz+.186,.027,alloy)
   }else if(i%3===1)bolt(q,u,v,oz+.164,.019,steel,false)
 }
 const scannerFront=mount(scene,new T.PlaneGeometry(1.286,1.286),film('reader',scanner,{add:true,change}),x,oy,z-oz-.098)
 scannerFront.rotation.y=PI;scannerFront.material.color.set(color)
 const hologram=mount(scene,new T.BoxGeometry(),film('hologram',crate,{add:true,change,layer:2}),x,oy,z-oz-.083)
 hologram.material.color.set(color)
 function rotate(t,active,done,progress){
    hologram.visible=!done
    if(done)return
    const up=active?progress:0
    const size=(active?.391:.312)*(1.-.87*Math.pow(up,3))
    hologram.scale.setScalar(size)
    hologram.position.y=oy+.026*Math.sin(3.251*t+n)
    hologram.rotation.set(.37,.675+.439*t+n*.94+1.753*up,0,'XYZ')
 }
 const bezel=new T.MeshStandardMaterial({color:ice,emissive:ice,emissiveIntensity:2.06})
 bezel.userData.bxEstuarySurface={id:'depot.scannerEdge',dynamic:change,wgsl:`
   fn architecture(i:SurfaceIn)->Surface{
     var v=newSurface(i);let p=mat.extra[0];
     let angle=atan2(i.local.y,i.local.x);
     let glow=pow(max(.0,cos(angle*2.-frame.clock.x*4.)),7.);
     let color=mix(mat.tint.rgb,vec3f(.062,1.,.53),p.w);
     v.emission=color*(.47+p.x*1.11+1.395*glow*p.x+p.w*.516+p.y*.81);
     return v;
   }`}
 bezel.color.set(0x5df5f3)
 mount(scene,new T.TorusGeometry(.573,.048,9,72),bezel,x,oy,z-oz-.081)
 const other=n===1?-1:1
 // Short cantilevered bay ID with an angled end cap.
 const tx=-.476*other,tz=-.702
 q.box(tx-.69*other,1.79,tz,.162,3.577,.212,iron,'metal',.035)
 q.box(tx-.69*other,2.23,tz+.126,.079,1.527,.031,steel,'alloy')
 q.box(tx-.699*other,.563,tz,.283,1.126,.353,graphite,'paint',.059)
 bevelRect(q,tx,3.283,tz,1.626,.979,.363,.12,ink,'metal',.029)
 bevelRect(q,tx,3.304,tz+.124,1.551,.901,.365,.112,color,'paint',.017)
 q.box(tx,3.793,tz+.026,.926,.079,.125,ice,'neon')
 for(const sign of both)for(const a of both)bolt(q,tx+.659*sign,3.298+a*.327,tz+.332,.034)
 stamped(scene,idMark(s,n),x-tx,3.302,z-tz-.332,1.235,.672)
 solid(x,z,2.274,1.14,4.358,'console'+letter)
 const ring=mount(scene,annulus(.46,1.118,148),film('floor-beacon',guide,{add:true}),x,.029,z-1.41)
 ring.rotation.x=-PI/2;ring.scale.setScalar(1.147);ring.material.color.set(s.color)
 const halo=mount(scene,moteSeeds(36,862+n),cloudMaterial('reader',`
   let f=fract(t*.64+r.y);
   let u=6.283185*r.x+t*.524;
   centre=vec3f(sin(u)*.585,.574*cos(u)+f*.657-.15,-.065-f*.41);
   extent=vec2f(.011+.039*r.z);
   hue=mix(vec3f(.145,2.27,3.16),vec3f(4.,3.,.61),r.x);
   opacity=sin(3.14159*f)*(.19+mat.extra[0].y*.82);
 `,twinkle,{change}),x,oy,z-oz-.056)
 const source=light(x,2.52,z-1.021,color,9,5,'showcase',PI)
 return {state,ring,halo,source,color,rotate}
}
