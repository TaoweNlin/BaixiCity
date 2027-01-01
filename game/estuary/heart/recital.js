// Programme board at the south exit of Moonrise Hall. A single printed
// score is the source for the fixed cover, scrolling credits and LED
// equaliser. Only a narrow masked line moves at a time.
import {decalText as text,seeded} from '../../library/kit.js'
import {drawOnce} from './ink.js'
import {Walk,P,T,sin,cos,plus,lerp,oval,point,pearl,satin,lit,tube,white,aqua,bronze} from './form.js'
import {lobby,entrance,offset} from './concourse.js'
import {cutGlass,letters,door} from './retail.js'

const twilight=0x172646,metal=0xefa559,sun=0xffd575
const equalizer=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let t=frame.clock.x;
 let uv=i.uv;
 let dx=dpdx(uv);
 let dy=dpdy(uv);
 let crawl=uv.y<.1445;
 let u=select(uv.x,fract(uv.x+.0387*t),crawl);
 var color=textureSampleGrad(tex0,edge,vec2f(u,uv.y),dx,dy).rgb;
 let front=vec2f(2.*uv.x-.452,uv.y-.578);
 let trace=dot(front,vec2f(cos(.62*t),sin(.62*t)));
 let rim=1.-smoothstep(.003,.016,abs(length(front)-.343));
 let gradient=smoothstep(.193,.342,trace)*rim;
 let beat=uv.x*58.;
 let pixel=max(.001,fwidth(beat));
 let index=floor(beat);
 let distance=abs(fract(beat)-.5);
 let awake=1.-smoothstep(.196,.356+pixel,distance);
 let scale=.033+.039*sin(index*.742+t*1.78)+.017*cos(index*1.33-t*2.98);
 let bars=1.-smoothstep(.004+abs(scale),.009+abs(scale)+.006*pixel,abs(uv.y-.253));
 let zone=smoothstep(.39,.47,uv.x)*(1.-smoothstep(.916,.966,uv.x));
 color+=vec3f(.25,.716,.774)*gradient;
 color+=mix(vec3f(.984,.217,.103),vec3f(.063,.684,.751),uv.x)*bars*zone*awake*.75;
 let grid=uv*vec2f(308.,154.);
 let subcell=abs(fract(grid)-.5);
 let resolved=1.-smoothstep(.12,.62,length(fwidth(grid)));
 let diode=1.-.231*resolved*smoothstep(.363,.5,max(subcell.x,subcell.y));
 let power=mix(1.951,1.265,frame.clock.y);
 s.albedo=vec3f(0.);
 s.emission=diode*color*power;
 s.roughness=.63;
 s.kind=3.;
 return s;
}`
let score
function scoreSheet(){
 if(score)return score
 const art=drawOnce('Estuary / Moonrise concert',1024,512,(g,w,h)=>{
   const rnd=seeded(7544)
   const rect=(c,x,y,x1,y1)=>{g.fillStyle=c;g.fillRect(x,y,x1,y1)}
   const arc=(c,x,y,r,d=0,start=0,end=T)=>{
      g.beginPath();g.arc(x,y,r,start,end)
      if(d){g.strokeStyle=c;g.lineWidth=d;g.stroke()}
      else{g.fillStyle=c;g.fill()}
   }
   const scene=g.createLinearGradient(0,110,1024,392)
   scene.addColorStop(0,'#03265a');scene.addColorStop(.46,'#282580');scene.addColorStop(1,'#541458')
   rect(scene,0,0,w,h)
   for(let i=0;i<73;i++)arc('#ffffff96',rnd()*w,rnd()*420,1+2*rnd())
   // A lacquered record behind a crescent and a tide chart.
   for(let i=0;i<16;i++)arc(i%3?'#237cba':'#53d6ee',232,216,117+i*5,i%4===0?3:1.32)
   const gold=g.createRadialGradient(218,205,12,232,216,156)
   gold.addColorStop(0,'#fe7639');gold.addColorStop(.81,'#ffc754');gold.addColorStop(1,'#fff2c8')
   arc(gold,232,216,142)
   arc('#151757',265,188,119)
   for(let i=0;i<13;i++){
      g.beginPath();g.moveTo(-12,291+i*9)
      g.bezierCurveTo(229,508-11*i,281,179-9*i,422,240+i*7)
      g.strokeStyle=i%2?'#00efed':'#69aff9';g.lineWidth=i%3===0?6:2;g.stroke()
   }
   arc('#ff9451',272,193,28)
   arc('#ffe0a0',272,193,38,2)
   for(let k=0;k<5;k++){
     arc(k%2?'#ffd960':'#ffffff',232,216,161+k*12,3.5,2.547+k,3.14+k)
     arc('#fff',232+161*cos(k+.18),216+161*sin(k+.18),5)
   }
   rect('#ff894f',444,75,122,5)
   text(g,'映 月 音 乐 厅',696,77,34,'#ffe692',221)
   text(g,'深海组曲',697,190,107,'#fff',467,950)
   text(g,'M O O N R I S E     /     L I V E',697,285,28,'#72edff',461,850,'Arial')
   rect('#ff925a',0,432,1024,6)
   rect('#123058',0,438,1024,74)
   for(let i=0;i<2;i++){
      const x=512*i
      arc('#ffcf51',x+31,474,10)
      text(g,'潮 音 季',x+135,475,26,'white',142)
      text(g,'券务入口  ·  北厅',x+364,475,26,'#53ecf6',216,850)
   }
 })
 art.userData.bxEstuarySurface={id:'estuary.heart.moonrise',textures:[art.map],wgsl:equalizer}
 return score=art
}
export function theatreScreen(m){
 const {b,h,lod}=m,w=new Walk(h.outline)
 m.solid(w.loop,3.817,8.426,twilight)
 const panel=b.at(h.x,0,h.z)
 panel.plane(0,6.128,.788,8.241,4.181,white,scoreSheet())
 if(lod===2)return
 const g=m.page()
 w.panel(g,.018,3.837,.119,metal)
 w.panel(g,.018,8.3,.108,white)
 // Diagonal props return to the transfer slab. The full route stays
 // unobstructed below the 3.8 m soffit.
 for(const k of [-1,1]){
   const x=k*3.583
   const z=-3.04-.401*k
   panel.line([x,4.812,z],[x,4.138,-.23],.124,white,'coat',true)
   panel.line([x,4.812,z],[x,8.19,-.543],.108,metal,'brass',true)
   panel.line([x,7.713,z],[x,7.282,-.536],.093,white,'coat',true)
   panel.box(k*4.188,6.129,.781,.111,4.278,.107,0xffdb76,'metal')
   if(!lod){
     panel.box(k*4.276,6.124,.78,.041,3.807,.058,aqua,'lit')
     panel.box(x,3.787,.12,.644,.076,1.138,0xb8ccdc,'coat')
   }
 }
 if(!lod){
   for(let j=-4;j<=4;j++){
     panel.box(j*.719,3.793,-.062,.282,.066,.633,0x436375,'metal')
     panel.box(j*.719,3.742,.052,.167,.048,.289,0xffdd86,'lit')
   }
 }
}

function reeds(m,w){
 const {lod}=m
 const ribs=lod===2?26:lod?43:87
 const body=m.page(satin),tips=m.page(),rim=m.page(tube)
 const span=w.L/ribs
 const curve=u=>7.383+1.382*sin(T*u/w.L*3-.499)+.894*cos(T*u/w.L*2)
 for(let i=0;i<ribs;i++){
    const s=w.L*(i+.369)/ribs
    const r=span*(lod===0?.241:.281)
    const nearSkywalk=Math.abs(s-69.747)<4.326
    const screen=s>37.33&&s<49.8
    const door=s>86.149&&s<98.673
    const low=nearSkywalk?10.308:screen?Math.max(8.832,curve(s)):door?9.413:Math.max(5.941,curve(s))
    const cap=14.556+.317*sin(s*.207)
    const d=.72+.351*cos(T*s/w.L*3-.836)
    const left=t=>w.pos(s-r,d,t)
    const right=t=>w.pos(s+r,d,t)
    const back=t=>w.pos(s-r,-.037,t)
    const inner=t=>w.pos(s+r,-.037,t)
    const a=left(low),b=right(low+.186),c=right(cap),e=left(cap)
    const color=i%5===0?0xffdf96:i%3===2?0xf1b875:0xeb9848
    body.quad(a,b,c,e,color)
    if(lod===2)continue
    body.quad(back(low),a,e,back(cap),0xa5633c)
    body.quad(b,inner(low+.186),inner(cap),c,0xc08246)
    tips.quad(back(low),inner(low+.186),b,a,0xd2b47d)
    if(lod===0){
       body.quad(e,c,inner(cap),back(cap),sun)
       const k=i%3===0?0x95ffff:0xffefb6
       const start=w.pos(s-r*.72,d+.016,low+.278)
       const end=w.pos(s-r*.72,d+.016,cap-.143)
       m.pipe(start,end,.022,k,tube,4)
       const line=(j,t)=>w.pos(s+r*j,d+.023,low+t)
       tips.quad(line(-1,.174),line(1,.365),line(1,.405),line(-1,.214),white)
    }
 }
}
function reflector(m,w){
 const {lod}=m
 const beam=m.page()
 const depth=s=>1.673+.471*sin(T*s/w.L*2-.417)
 const crest=s=>16.063+.793*cos(T*s/w.L*2+.345)+.456*sin(T*s/w.L*3)
 const opt={arcStep:lod?4.631:1.629}
 if(lod===2)w.band(beam,.138,13.658,.138,crest,white,0,w.L,opt)
 else {
   w.profile(beam,[[0,13.872],[depth,13.916,0xc29666],[depth,crest,white],
     [0,offset(crest,-.058),0xfff5dd],[0,14.458,0xb6b9b6]],0,w.L,opt)
   w.band(m.page(tube),offset(depth,.013),offset(crest,-.226),offset(depth,.013),offset(crest,-.117),0xffdfa5,0,w.L,opt)
 }
 m.cap(w.loop,14.458,0xd7e2e8)
 // Tiered roof monitor outlined by a pair of elliptical warm skylights.
 const shape=(r,v,n)=>oval(68.614,-82.359,r,v,n).reverse()
 const rings=[[13.2,8.139,14.458],[12.35,7.39,15.441],[9.06,5.587,16.611],[4.531,2.915,17.671]]
 const n=lod===2?14:lod?24:42
 let previous=null
 for(const [i,[r,v,y]]of rings.entries()){
    const loop=shape(r,v,n)
    if(previous){
      const [old,lo]=previous
      const shot=i===2
      const finish=shot?m.page(satin):beam
      finish.loft(old,loop,lo,y,shot?0x2c91ae:white)
      if(!lod)for(let k=0;k<n;k++){
         const p=point(old[k],lo+.068),q=point(loop[k],y+.068)
         m.pipe(p,q,.072,i===1?metal:white,pearl,5)
         if(!shot)m.pipe(q,point(loop[(k+1)%n],y+.068),.069,0xffdb8a,satin,4)
      }
    }
    previous=[loop,y]
 }
 beam.cap(previous[0],previous[1],0xf4c56f)
}
function foyer(m,w,s){
 const {b,lod}=m
 if(lod===2)return
 const q=w.base(b,s,.113,0)
 for(const k of [-1,1]){
    const doorFrame=q.at(k*1.67,0,.057)
    door(doorFrame,2.713,.0,twilight,sun,3.396,lod)
    q.box(k*3.617,2.431,.149,.368,4.789,.611,metal,'metal')
    q.box(k*3.621,2.433,.467,.076,4.349,.056,0xffe49b,'lit')
 }
 q.box(0,4.483,.237,8.611,1.434,.483,twilight,'coat')
 q.box(0,3.72,.937,9.737,.163,2.386,white,'coat')
 q.box(0,3.589,2.063,9.725,.095,.092,sun,'lit')
 letters(q,'映月音乐厅',0,4.508,.601,6.521,.872,0xffe6ab,.151,lod)
 if(lod)return
 for(let j=-11;j<=11;j++){
   q.box(j*.396,3.588,.826,.076,.14,1.619,0x9d865f,'metal')
   q.put('ball',j*.392,3.453,1.681,.132,.129,.13,0xffe4a2,'lit')
 }
}
export function moonrise(m){
 const {h,lod,b}=m,w=new Walk(h.outline)
 const main=lobby(m,w,5.627,0x3c82a5,metal,0xf3f2ea,29.774)
 entrance(m,w,29.774,0,3.219,'南厅',sun,3.824)
 foyer(m,w,main)
 cutGlass(m,w,0,5.627,14.458,2,1.845,0x236184)
 if(lod<2){
   w.panel(m.page(),.174,5.641,.204,white)
   w.panel(m.page(satin),.212,9.837,.342,twilight)
   w.panel(m.page(tube),.221,9.859,.061,aqua)
   const lobby=w.base(b,92.236,.491)
   lobby.box(0,7.951,.117,10.369,1.819,.324,twilight,'coat')
   for(const k of [-1,1])lobby.box(k*3.329,7.951,-.256,.211,1.572,.683,twilight,'metal')
   letters(lobby,'MOONRISE',0,7.937,.354,8.617,1.14,white,.136,lod)
 }
 reeds(m,w)
 reflector(m,w)
}
