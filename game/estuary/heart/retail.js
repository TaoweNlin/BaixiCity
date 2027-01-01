import {BufferGeometry} from 'three'
import {drawOnce,canTypeset} from './ink.js'
import {legend} from './distant.js'
import {decalText as text,seeded} from '../../library/kit.js'
import {letterSet,channelFace} from '../../library/letters.js'
import {T,sin,white,navy,orange,bronze,curtain} from './form.js'

const names=[
 ['白浪冲浪','SURF LINE','#086fab','#fdde56'],
 ['晴时甜所','SUNNY BAKE','#ef6747','#fff5d4'],
 ['青空服饰','SKY ATELIER','#324aa0','#fcf6dd'],
 ['泡泡岛','POP ISLAND','#dc3d7c','#ffe66a'],
 ['幕间书店','INTERLUDE','#126371','#fff0b1'],
 ['蓝色放映厅','BLUE SCREEN','#153656','#52f4ff'],
 ['橘星游乐','ORBIT PLAY','#ff7724','#fffbe9'],
 ['风信电台','RADIO BAY','#007cb1','#fffdf6']
]
const typeCache=new Map()
export function relief(title){
 if(typeCache.has(title))return typeCache.get(title)
 const src=letterSet(title)
 // Pixel-fitted fonts may carry coincident contour vertices at a corner.
 // Exclude zero-area triangles without altering the original font cache.
 const p=src.attributes.position.array,index=src.index?.array,ids=[]
 for(let i=0,n=index?.length??p.length/3;i<n;i+=3){
  const l=index?index[i]:i,r=index?index[i+1]:i+1,t=index?index[i+2]:i+2
  const a=l*3,b=r*3,c=t*3
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
  const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
  if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-8)ids.push(l,r,t)
 }
 // Share the immutable vertex streams with the vector cache. Only a
 // glyph that needs triangle filtering owns a second index list.
 let g=src
 if(ids.length!==(index?.length??p.length/3)){
    g=new BufferGeometry()
    for(const [key,attribute]of Object.entries(src.attributes))g.setAttribute(key,attribute)
    g.setIndex(ids)
    g.name=src.name
    g.afRigid=true
    g.boundingBox=src.boundingBox?.clone()??null
    g.boundingSphere=src.boundingSphere?.clone()??null
 }
 typeCache.set(title,g)
 return g
}
export function letters(b,title,x,y,z,width,height,c=white,depth=.112,lod=0){
 if(lod>0){
   if(lod===1)legend(b,title,x,y,z,width,height,c)
   return
 }
 const recorder=b.root?.afWorld
 if(recorder||canTypeset()){
   b.put(recorder?recorder.glyph(title,{},true):relief(title),x,y,z,width,height,depth,c,channelFace)
 }
}
const palette=['#ffde47','#f7fcff','#feffea','#ff7944','#4dd6d2','#da578c','#5b70d4','#56b2ec','#9cdb8c']
function windowArt(g,id){
 const [title,word,bg,accent]=names[id]
 const r=seeded(871+id*3)
 const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const circle=(c,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=c;g.fill()}
 const round=(c,x,y,w,h,d)=>{g.beginPath();g.roundRect(x,y,w,h,d);g.fillStyle=c;g.fill()}
 const room=g.createLinearGradient(0,80,0,390)
 room.addColorStop(0,'#ab8059');room.addColorStop(.56,'#ffe7bf');room.addColorStop(1,'#62454a')
 fill(room,0,0,512,512)
 fill(bg,0,18,512,60);fill('#fae8af',0,81,512,6)
 fill('#493441',0,0,512,14)
 fill('#695767',0,87,512,35)
 for(let j=0;j<4;j++){
  const x=72+126*j
  fill('#403b46',x,88,2,34);circle('#ffffff',x,125,6)
  g.beginPath();g.moveTo(x-6,125);g.lineTo(x-48,310);g.lineTo(x+49,310);g.lineTo(x+6,125)
  g.fillStyle='#fff6bc38';g.fill()
 }
 fill('#734e42',0,374,512,18);fill('#a7a1a1',0,392,512,120)
 for(let j=0;j<7;j++){fill('#847576',j*89,392,2,120)}
 fill('#ffffffa3',0,415,512,2);fill('#ffffff53',0,481,512,3)
 text(g,title,162,49,37,'#fff',233)
 text(g,word,386,51,17,accent,176,800,'Arial')
 if(id===0){
   for(let i=0;i<7;i++){
     g.save();g.translate(50+68*i,269);g.rotate(-.13+.17*r())
     const c=i===3?'#128cdb':palette[i]
     g.beginPath();g.ellipse(0,0,27,119,0,0,T);g.fillStyle=c;g.fill()
     fill('#ffffe9',-3,-94,6,181)
     fill(bg,-24,12,48,18);fill(accent,-22,36,44,7)
     g.restore()
   }
 }else if(id===1||id===4||id===7){
   for(let k=0;k<3;k++){
     fill('#54343a',16+k*165,158,7,217)
     for(let j=0;j<4;j++){
       const y=207+j*49,x=24+k*165
       fill('#80564e',x,y,168,7);fill('#fffdd1',x+8,y+6,145,3)
       if(id===4){
        for(let i=0;i<13;i++){const h=25+15*r();fill(r.pick(palette),x+12*i,y-h,10,h)}
       }else for(let i=0;i<5;i++){
         const c=id===1?'#f0a755':r.pick(palette)
         round(c,x+4+30*i,y-22,25,22,6);round('#fff0bf',x+5+30*i,y-19,23,7,3)
         if(id===7)circle('#465581',x+17+30*i,y-11,6)
       }
     }
   }
 }else if(id===2){
   fill('#52454c',24,181,473,5)
   for(let j=0;j<10;j++){
     const x=35+48*j,off=16*r()
     const c=r.pick(palette)
     fill('#5c3541',x,168,2,37)
     round(c,x-24,205,53,60,14);fill(c,x-15,205,34,103+off);fill('#ffffff72',x-13,232,31,11)
   }
   circle('#ffefd8',167,221,24);round('#f9f4ee',128,248,78,118,16)
   fill('#4c6099',131,273,72,26);fill('#d16e64',153,251,21,29)
   fill('#624662',135,350,63,50)
 }else{
   fill('#132654',0,137,512,248)
   for(let j=0;j<4;j++){
     const x=18+j*122
     round('#021537',x,179,109,224,12)
     round(j%2?bg:accent,x+5,185,100,176,10)
     fill('#073056',x+13,199,84,134)
     for(let k=0;k<3;k++)for(let i=0;i<2;i++){
       const xx=x+31+43*i,yy=226+k*40
       circle(r.pick(palette),xx,yy,17)
       circle('#fff',xx-5,yy-4,4);circle('#244560',xx+7,yy+2,2)
     }
     fill(accent,x+31,365,46,6)
   }
 }
 if(id!==2&&id!==6){
   round('#4b4956',208,353,282,80,8)
   round(bg,201,356,280,62,8)
   text(g,word,342,388,20,accent,220,900,'Arial')
 }
 fill('#16295121',0,107,512,405)
 fill('#222d3d',0,484,512,28)
}

// Two separate window planes: a ray-offset shop display and a physical
// laminated pane. The atlas uses a fixed border under minification.
const shopWGSL=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let u=fract(i.uv.x);
 let v=i.uv.y;
 let bay=floor(i.uv.x);
 let rows=max(2.,mat.extra[0].x);
 let count=4.*rows;
 let index=bay-count*floor(bay/count);
 let column=index-4.*floor(.25*index);
 let row=floor(index*.25);
 let dir=normalize(frame.eye.xyz-i.world);
 let tangent=vec3f(i.normal.z,0.,-i.normal.x);
 let eye=vec2f(dot(dir,tangent),dir.y);
 let pane=vec2f(u,v);
 let scale=vec2f(.25,1./rows);
 let local=select(.135+.73*pane-eye*vec2f(.123,.081),
      vec2f(.094,.121)+vec2f(.81,.648)*pane-eye*vec2f(.087,.075),rows>3.);
 var field=local;
 let sea=index>18.5;
 if(sea){
   field.x=clamp(field.x+.043*sin(.421*frame.clock.x+.737*v+.016*i.world.z),.011,.989);
   field.y+=.003*cos(1.324*frame.clock.x+6.2831853*u);
 }
 let uv=(field+vec2f(column,rows-1.-row))*scale;
 let pitch=select(vec2f(.73),vec2f(.81,.648),rows>3.);
 let dx=dpdx(i.uv)*pitch*scale;
 let dy=dpdy(i.uv)*pitch*scale;
 let room=textureSampleGrad(tex0,edge,uv,dx,dy).rgb;
 let fw=max(.0001,fwidth(u));
 let frameMask=1.-smoothstep(.015,.019+fw,min(u,1.-u));
 let paneTint=vec3f(.029,.153,.226);
 let edges=mix(.52,1.,smoothstep(.0,.174,min(v,1.-v)));
 let occluded=.26*frameMask+.12*(1.-smoothstep(.0,.08,min(u,1.-u)));
 let turn=3.22*(u+.17*eye.x)-1.38*v+.373*bay;
 let glint=pow(.5+.5*sin(turn),3.)*(.18+.82*v);
 let night=frame.clock.y;
 let glow=.012*glint*glint*(1.-night);
 s.albedo=paneTint*(.51+glow);
 s.metallic=.091;
 s.roughness=.121;
 s.ao=edges;
 s.emission=(room*(.736+.197*night+.128*frame.clock.z)*edges+vec3f(.022,.073,.114)*glint*(1.-night))*(1.-occluded)+glow;
 if(sea){s.emission*=1.111+.221*sin(7.*v+1.213*frame.clock.x);}
 s.kind=2.;
 return s;
}`

export function displaySurface(base,rows){
 base.userData.bxEstuarySurface={id:'estuary.heart.display',textures:[base.map],params:[rows],wgsl:shopWGSL}
 return base
}
let retail,signs
export function shopSheet(){
 if(retail)return retail
 const base=drawOnce('Estuary / Galleries',1536,768,g=>{
   g.scale(.75,.75)
   for(let j=0;j<8;j++){
     g.save();g.translate(j%4*512,Math.floor(j/4)*512)
     g.beginPath();g.rect(0,0,512,512);g.clip()
     windowArt(g,j);g.restore()
   }
 })
 return retail=displaySurface(base,2)
}
export function shopSigns(){
 if(signs)return signs
 return signs=drawOnce('Estuary / Storefront bands',1024,1024,(g,w,h)=>{
  for(let i=0;i<8;i++){
    const [name,word,bg,fg]=names[i]
    g.save();g.translate(0,i*128)
    g.fillStyle=bg;g.fillRect(0,0,1024,128)
    g.fillStyle=fg;g.fillRect(32,21,9,86);g.fillRect(52,21,4,86)
    for(let k=0;k<=3;k++){g.beginPath();g.arc(121,67,12+9*k,.26+k*.13,5.14+k*.23);g.strokeStyle=fg;g.lineWidth=6;g.stroke()}
    text(g,name,390,64,71,'#fff',396,900)
    text(g,word,789,68,40,fg,356,800,'Arial')
    g.restore()
  }
 },{bright:1.69})
}

export function door(b,width,y,c=navy,accent=orange,h=3.54,lod=0){
 // Set the optical doors slightly in front of their shopfront. A pair of
 // sidelights and a reinforced head locate the full glazed opening.
 const q=b.at(0,y,.047)
 q.box(0,h/2+.036,.019,width+.211,h+.072,.162,c,'coat')
 q.box(0,h-.132,.156,width+.356,.22,.336,white,'coat')
 const measure=width*.5
 for(const k of [-1,1]){
   q.box(k*measure*.5,h*.47,.124,measure-.093,h-.425,.064,0x205575,'glass')
   q.box(k*measure,h*.5,.188,.12,h,.13,0xa3d1de,'metal')
   q.box(k*.032,h*.48,.182,.056,h-.274,.091,0x162e4a,'coat')
   if(lod===0){
     q.box(k*.175,1.15,.285,.04,.83,.074,bronze,'brass')
     for(const yy of [.78,1.51])q.box(k*.175,yy,.234,.041,.041,.115,navy,'metal')
     q.box(k*measure*.5,1.133,.165,measure-.18,.054,.014,0xacdded,'lit')
     q.box(k*measure*.5,.143,.175,measure-.11,.144,.017,0x88a4ac,'metal')
   }
 }
 q.box(0,h-.3,.235,width+.08,.049,.024,accent,'lit')
}
export function cutGlass(m,w,offset,bottom,top,floors,pitch,tint,from=0,to=w.L,seed=0){
 const pitchCount=Math.max(1,Math.round(w.L/pitch))
 w.band(m.page(curtain,tint),offset,bottom,offset,top,white,from,to,
  {smooth:true,uv:(s,row)=>[s/w.L*pitchCount+seed,row*floors]})
}
export function vitrines(m,w,y,h,bays=26,offset=0){
 w.panel(m.page(shopSheet()),offset,y,h,white,0,w.L,
   {smooth:true,uv:(s,row)=>[s/w.L*bays,row]})
}
export function storefrontSigns(m,w,y,height,bays,offset,except=()=>false){
 const g=m.page(shopSigns())
 for(let i=0;i<bays;i++){
  if(except(i))continue
  const k=i%8,from=w.L*(i+.047)/bays,to=w.L*(i+.953)/bays
  w.panel(g,offset,y,height,white,from,to,
    {smooth:true,uv:(s,row)=>[.01+.98*(s-from)/(to-from),1-(k+.94-.88*row)/8]})
 }
}
