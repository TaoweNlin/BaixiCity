// Manufactured mirrors, folded sails and relit industrial artefacts.
import {Build,PI,TAU,seeded} from '../../library/kit.js'
import {ground,dimension} from '../plan.js'
import {Mill,Walk,paint,pearl,satin,stone,tube,lit,clearPane,white,bronze,navy,blue,aqua} from '../heart/form.js'
import {ellipse,radiusRect} from './stencil.js'
import {waypanel} from './stationery.js'
const {abs,sin,cos,min,max,pow}=Math
const flint=0x17344d,sapphire=0x146bb4,lemon=0xffcd46,cream=0xfff1cf,pink=0xf65297,verm=0xfa633a,verdigris=0x149b9e
const light=paint('Prism light')
light.userData.bxEstuarySurface={id:'estuary.kinetic',textures:[],wgsl:`
fn architecture(i:SurfaceIn)->Surface{
  var s=newSurface(i);
  let phase=frame.clock.x*.794+i.world.y*1.657+dot(i.world.xz,vec2f(-.52,.674));
  let scan=.5+.5*sin(phase);
  let crest=pow(scan,7.);
  let day=1.-frame.clock.y;
  s.albedo=mix(s.albedo,vec3f(.61,.945,1.),.11*crest);
  s.emission=s.albedo*(.37+.34*day+1.48*crest+.16*sin(phase*3.));
  s.roughness=.158;
  return s;
}`}
const station=(p,rx,ry,t,color,mat,n=4)=>p.put('ring',0,ry,0,rx,rx,t,color,mat,PI*.5)
function lamp(b,x,y,z,accent,reach=5,power=6){
 b.anchor('light',x,y,z,0,{fixture:'neon',color:accent,power,reach})
}
function podium(m,w,d,base=-.306,top=.433,accent=aqua){
 const {b,lod}=m
 const edge=new Walk(ellipse(0,0,w,d,[48,32,24][lod]))
 const trim= min(.164,w*.067,d*.067)
 edge.profile(m.page(stone),[[0,base],[0,.083,0x395465],[-trim,.143,0x42657a],[-trim,top-.081,navy],[-trim*.431,top-.047,0x708898],[-trim*.431,top,white]])
 m.cap(edge.offset(-trim*.431),top,0xd7e1df,stone)
 edge.panel(m.page(light),-trim*.912,.152,.049,accent)
 if(lod===2){
    for(const f of edge.frames){
       edge.base(b,f.s+f.w/2,-trim).solid(0,0,f.w+.012,.381,top-base,base,'plinth')
    }
 }
 b.solid(0,0,w*.671,d*.671,top-base,base,'plinth')
 if(!lod)edge.band(m.page(satin),-trim,top+.012,-trim-.046,top+.012,bronze)
}
function seamless(m,path,r,col,mat,n=40){
 let a=path(0)
 const radius=typeof r==='function'?r:()=>r
 for(let i=0;i<n;i++){
   const u=i/n,v=(i+1)/n,b=path(v)
   m.pipe(a,b,radius(u),col,mat,m.lod===0?8:5,radius(v))
   a=b
 }
}
function loop(m,w,d,k){
 const {b,lod}=m,r=min(w,d)*.424,n=[56,36,24][lod]
 const tilt=(k%5-2)*.194
 const cyan=k%3===0?0x28c2d3:k%3===1?0x4079cd:0xff755e
 const prism=k%2?lemon:aqua
 const at=(u,rise=0,off=0,rotate=0)=>{
   const a=TAU*u,b=r+rise
   const x=b*cos(a),z=tilt*sin(a*2.001)*r+.44*sin(a)+off
   return [x*cos(rotate)+z*sin(rotate),.521+r+b*sin(a),z*cos(rotate)-x*sin(rotate)]
 }
 const scale=r*.073
 seamless(m,u=>at(u),u=>scale*(1.144+.406*cos(u*TAU*3)),white,pearl,n)
 seamless(m,u=>at(u,-scale*1.342,.024),.064,prism,light,n)
 seamless(m,u=>at(u,.534*scale,.787*scale),.061,bronze,satin,n)
 seamless(m,u=>at(u,-scale*2.088,0,.182+tilt),.087,cyan,satin,n)
 for(let i=0;i<16;i++){
    const t=i/16,r0=at(t,.03)
    m.pipe(r0,at(t,-scale*2.081,0,.182+tilt),.039,flint)
    if(!lod&&i%2===0)m.pipe(r0,at(t,.031,.326),.056,bronze,satin,8,.027,true)
 }
 for(const s of [-1,1]){
    b.box(s*r*.358,.578,-.077,r*.114,.514,.623,cyan,'metal',0,-s*.331)
    lamp(b,s*r*.741,r+.22,.324,prism)
 }
 if(k===129){
    const q=b.at(0,r+.431,0)
    for(let j=0;j<11;j++){
       const a=(j-5)*.237
       q.put('ball',sin(a)*.721,-.296+.69*cos(a),.025,.373,2.464,.392,j%2?cream:0xfb9e98,'coat',.273,0,-a)
    }
    q.put('ball',0,-.072,.281,.883,.883,.883,white,'glass')
    q.rod(0,-r*.512,0,.111,r*.957,bronze,'metal')
    q.solid(0,0,1.52,.712,r+1.61,-r,'art')
 }
}
function dial(m){
 const {b,lod}=m,q=b.at(0,.526,0,.414)
 q.rod(0,.376,0,.52,.723,bronze,'metal',0,0,true)
 q.rod(0,.762,0,1.787,.197,flint,'metal',0,0,true)
 q.rod(0,.886,0,1.681,.071,0x2b6973,'coat',0,0,true)
 station(q,3.499,.951,.742,bronze,'brass')
 for(let i=0;i<48;i++){
   if(lod&&i%2)continue
   const a=q.at(0,.964,0,i*PI/24)
   a.box(0,0,1.422,i%4?.036:.072,.046,i%4?.128:.369,i%4?white:lemon,'brass')
   if(!lod&&i%4===0)a.rod(0,.026,1.046,.038,.049,white,'lit')
 }
 m.page(satin).tri([0,1.489,-.921],[0,1.489,1.041],[0,3.641,-.734],bronze)
 m.page(satin).tri([0,1.489,1.041],[0,1.489,-.921],[0,3.641,-.734],bronze)
 q.put('ring',0,1.111,0,4.704,4.704,1.546,bronze,'brass',0,PI*.5)
 q.put('ring',0,1.423,0,4.687,4.687,1.776,bronze,'brass',1.044)
 q.box(0,.748,0,.129,2.182,.131,lemon,'metal',0,0,.56)
 q.solid(0,0,3.151,2.451,3.197,-.213,'art')
 lamp(b,0,1.4,1.475,0xffc260)
}
function wave(m,w,d,k){
 const {b,lod}=m,N=[46,30,17][lod],span=w*.963,T=min(1,d*.307)
 const palette=k===20?[aqua,sapphire,white]:k===144?[white,verm,bronze]:[aqua,blue,sapphire]
 const H=k===144?5.422:k===43?2.693:4.037
 for(let j=0;j<3;j++){
   const at=(t,v)=>{
      const a=sin(PI*t)
      if(k===144)return [span*((j*.13-.372)*(1-t)-.084*t+.444*a*v),.403+t*(H-.713*j),T*((j-1)*.48+.758*sin(t*PI)*cos(v*PI))]
      if(k===20)return [span*(-.42+.832*t-.244*sin(PI*t*2)*v),.429+H*(.211*j+.58+v*.111)*a+.473*sin(TAU*t+.3*j),T*((j-1)*.514+v*.57*a)]
      return [span*(t-.5),.397+.322*j+H*a*(.44+.19*v+.226*cos(t*TAU+j*1.149)),T*((j-1)*.63+.213*sin(PI*t)+.341*v*cos(t*PI))]
   }
   const plate=m.page(pearl),color=palette[j]
   for(let i=0;i<N;i++){
      const a=i/N,c=(i+1)/N
      const A=at(a,0),B=at(c,0),C=at(c,1),D=at(a,1)
      plate.quad(A,B,C,D,color);plate.quad(D,C,B,A,color)
   }
   seamless(m,u=>at(u,1),.066,j===0?lemon:white,satin,N)
   seamless(m,u=>at(u,0),.05,palette[(j+2)%3],light,N)
 }
 if(k===20){
   b.put('ball',.256,H+.551,-.266,.81,.81,.81,0xff9a48,'coat')
   b.line([.231,H+.447,-.162],[.337,H*.96,-.189],.069,bronze,'brass')
 }
 b.solid(0,0,w*.66,d*.502,H*.819,.235,'art')
 for(let i=0;i<3;i++)lamp(b,(i-1)*w*.248,.693,d*.253,palette[i],5.517,3.341)
}
function sound(m,w,d,k){
 const {b,lod}=m,wall=k===23||k===179,n=wall?23:18
 const heights=[]
 for(let j=0;j<n;j++){
    const t=j/(n-1),x=wall?w*.815*(t-.5):w*.326*cos(TAU*j/n)
    const z=wall?d*.184*sin(t*TAU):d*.326*sin(TAU*j/n)
    const h=(k===6?.514:1.861)+(1.617+.769*sin(j*1.63)+.828*cos(TAU*t*2.25))*sin(t*PI)
    const c=[aqua,lemon,verm,pink][j%4],thick=wall?.076:.109
    b.rod(x,h*.5+.325,z,thick,h,wall?blue:navy,'metal')
    b.rod(x,h+.327,z,thick+.019,.174,c,'lit')
    if(!lod){
       const l=.474+.377*sin(TAU*t)**2
       b.rod(x,h+.292-l*.5,z,thick+.019,l,c,'glass')
       b.rod(x,.5,z,thick+.037,.194,bronze,'metal')
    }
    heights.push([x,.277+h,z])
    if(j%6===0)lamp(b,x,h+.72,z,c,5.7,3.724)
 }
 if(!wall)for(let i=0;i<3;i++)station(b,(i*.427+.173)*min(w,d)*.587,.448,.377,i%2?bronze:lemon,'lit')
 b.solid(0,0,w*.621,d*.44,wall?2.681:1.711,.126,'art')
}
function chimney(m){
 const {b,lod}=m
 const sides=[42,28,18][lod]
 const ring=(r)=>new Walk(ellipse(0,0,r*2,r*2,sides))
 const g=m.page(stone),body=ring(2.944)
 body.profile(g,[[0,-.734],[0,1.886,night],[ -.348,2.125,0xc49a77],[-.792,2.467,0x713d3c],[-1.463,26.345,0xbf654b],[-1.258,26.442,0xf3c796],[-1.212,28.285,0x9b4d44],[-1.151,28.615,0xe5b482]])
 b.rod(0,28.586,0,1.752,.144,night,'metal',0,0,true)
 b.solid(0,0,4.512,4.512,28.581,0,'chimney')
 for(let j=0;j<11;j++){
    const y=j*2.15+3.341,r=2.133-(y-2.467)*.028
    b.rod(0,y,0,r+.09,.152,j%2?0x503344:night,'metal',0,0,true)
    if(lod===0)b.rod(0,y+.076,0,r+.078,.032,bronze,'metal',0,0,true)
 }
 for(let i=0;i<13;i++){
   const t=i*TAU/13,p=b.at(0,0,0,t)
   p.box(0,1.166,2.788,.38,2.255,.386,0xb9593a,'tile')
   if(lod!==2){
      p.box(0,1.152,2.986,.144,1.714,.102,0xffc358,'lit')
      p.line([-.112,2.248,2.097],[.033,26.852,1.544],.044,0x804436,'stone',true)
      p.box(0,27.449,1.623,.417,1.198,.169,night,'metal')
      p.box(0,27.518,1.742,.217,.934,.094,0xff9a37,'lit')
   }
 }
 for(const [y,r]of [[15.226,3.094],[25.387,2.699],[29.143,3.043]]){
    b.rod(0,y,0,r,.193,night,'metal',0,0,true)
    b.rod(0,y+.112,0,r+.012,.076,0xff9249,'lit',0,0,true)
    station(b,r*2.099,y+1.233,.801,0xbd7037,'metal')
    const n=lod?12:27
    for(let i=0;i<n;i++){
       const q=b.at(0,y,0,i*TAU/n)
       q.rod(0,.628,r-.077,.054,1.232,night,'metal')
       if(i%3===0)q.line([0,-1.526,y<20?1.88:1.52],[0,-.057,r-.276],.083,night,'metal')
    }
 }
 b.rod(0,30.966,0,1.684,3.478,0xffc254,'glass',0,0,true)
 b.rod(0,31.038,0,1.407,2.41,0xffc36d,'lit',0,0,true)
 for(let i=0;i<12;i++)b.at(0,0,0,i*PI/6).rod(0,30.949,1.681,.085,3.482,flint,'metal')
 m.pipe([0,32.571,0],[0,34.788,0],2.513,0x165168,satin,24,.356,true)
 b.rod(0,35.258,0,.101,1.374,bronze,'metal')
 b.put('ball',0,35.916,0,.383,.44,.383,verm,'lit')
 lamp(b,0,31.454,2.317,0xffbf69,12,33)
 if(lod===0)for(const x of [-.428,.428])b.line([x,2.26,2.382],[x,26.433,1.753],.045,night,'metal')
 if(!lod)for(let j=0;j<67;j++)b.box(0,2.76+j*.342,2.378-.009*j,.891,.049,.058,0x803e35,'metal')
}
const night=0x27364a
function mast(m){
 const {b,h,lod}=m
 const H=h.id==='S011'?7.507:5.224
 b.rod(0,.637,0,.783,.454,flint,'stone',0,0,true)
 m.pipe([0,.741,0],[0,H,.026],.266,white,satin,18,.108)
 b.rod(0,.942,0,.52,.104,lemon,'lit')
 b.solid(0,0,1.056,1.056,H,0,'wind')
 for(let k=0;k<3;k++)b.rod(0,1.216+k*.192,0,.293,.087,k%2?lemon:verm,'metal')
 lamp(b,0,.882,.928,0x60faff)
}
export function mobileRoot(h,b,lod){
 if(h.id!=='S011'&&h.id!=='S068')return null
 const tall=h.id==='S011'
 const wind=new Build()
 const body=wind.at(0,0,0)
 const m=new Mill(body,h,lod),blade=m.page(pearl)
 if(tall){
   const n=lod===2?5:10
   for(let j=0;j<5;j++){
      const theta=TAU*j/5
      const at=(t,k)=>{
        const a=theta+.529*t+.271*k*sin(t*PI),r=.274+3.399*t
        return [cos(a)*r,sin(a)*r,t*.373+k*.304*sin(t*PI)]
      }
      const hue=[sapphire,0x2ebdd3,lemon,verm,pink][j]
      for(let i=0;i<n;i++){
         const a=i/n,d=(i+1)/n
         for(const s of [-1,1]){
           const u=at(a,0),v=at(a,s),w=at(d,s),x=at(d,0)
           blade.quad(u,v,w,x,s>0?hue:white);blade.quad(x,w,v,u,s>0?hue:white)
         }
      }
      seamless(m,t=>at(t,0),.048,bronze,satin,n)
   }
   body.rod(0,0,0,.357,.712,navy,'metal',PI*.5,0,true)
   body.put('ball',0,0,.37,.509,.495,.343,verm,'coat')
 }else{
   for(let k=0;k<3;k++){
      const q=body.at(0,0,0,TAU*k/3)
      q.box(0,0,1.062,.092,.104,2.129,flint,'metal')
      q.put('ball',0,0,2.288,1.032,.963,.936,k===1?verm:cream,'coat')
      q.rod(.401,0,2.288,.313,.104,navy,'metal',0,PI*.5)
   }
   body.rod(0,0,0,.316,1.234,navy,'metal')
   body.rod(0,.69,0,.33,.141,lemon,'lit')
 }
 m.put()
 const root=wind.finish({name:'测风转子'}).root
 root.position.set(h.x,h.y+(tall?7.507:5.224),h.z+(tall?.484:0))
 b.root.add(root)
 return root
}
export function turnMobile(artifact,clock,id){
 const p=artifact.rotor
 if(!p)return
 if(id==='S011')p.rotation.z=clock*.382+sin(clock*.537)*.11
 else p.rotation.y=clock*1.327+sin(clock*.882)*.207
}
export function installation(b,h,lod){
 const q=b.at(h.x,h.y,h.z,h.id==='S061'?.29:0)
 const m=new Mill(q,h,lod)
 const {w,d}=dimension(h.outline),idx=Number(h.id.slice(1))
 if(h.id==='S007')chimney(m)
 else{
    const height=h.y-min(...h.outline.map(v=>ground(...v)))
    podium(m,w,d,-height-.201,.433,idx%2?aqua:lemon)
    if(idx===61)dial(m)
    else if([20,43,144].includes(idx))wave(m,w,d,idx)
    else if([6,23,126,179].includes(idx))sound(m,w,d,idx)
    else if(idx===11||idx===68)mast(m)
    else loop(m,w,d,idx)
 }
 m.put()
}
