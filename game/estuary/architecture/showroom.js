// Thirty-two window displays, arranged in one texture with padded
// borders for the grazing views across the pavements. All shelves, records,
// garments and posters are drawn by the game at startup.
import {DoubleSide,MeshStandardMaterial} from 'three'
import {TAU,PI,seeded,decalText,drawOnce} from '../../library/kit.js'
const shopColors=[
 ['#ff803f','#ffe997','#3e2239','#ffefd3'],['#ed3568','#96ebec','#291f45','#fff4d4'],
 ['#1aa2d1','#fed957','#122359','#ffe2b5'],['#11b9a6','#ffc573','#183b43','#fff0cd'],
 ['#faab44','#ea5c44','#3a2446','#81def3'],['#fee384','#fd845c','#1c356b','#fff8e9'],
 ['#fb5574','#ffc94f','#372a51','#88b6fc'],['#67dac2','#419ade','#173632','#f4efe5']
]
export function displayIndex(h,seed){
 const n=h.name
 if(/咖|面|饮|厨|果|海鲜|茶|冰|食|烘|甜|餐|焙|鱼|菜|酒吧|饼/.test(n))return 0
 if(/服|鞋|护|洗|饰|时装|衣|帽|选|绒|店|珠宝|造型/.test(n))return 1
 if(/音|拍|唱|影|乐|琴|舞|电台|玩|电竞|游艺|偶/.test(n))return 2
 if(/花|园|种|叶|芸|植|苗|绿|盆|生物/.test(n))return 3
 if(/书|馆|图|绘|纸|稿|教|画|学|社/.test(n))return 4
 if(/车|船|器|修|站|充电|泵|货|配件|运/.test(n))return 5
 return ['旅馆','办公','公共'].includes(h.use)?7:seed%7
}
function gallery(g,j){
 const row=Math.floor(j/8),kind=j%8
 const [a,b,ink,paper]=shopColors[(j+row*3)%8],rand=seeded(1703+j*73)
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const poly=(c,...q)=>{g.beginPath();for(const [x,y]of q)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill()}
 const grad=(y,Y,s,t)=>{const ramp=g.createLinearGradient(0,y,0,Y);ramp.addColorStop(0,s);ramp.addColorStop(1,t);return ramp}
 const label=(text,x,y,h,c,w)=>decalText(g,text,x,y,h,c,w,900,'Arial')
 // A different ceiling height, soffit and illuminated back wall per bay.
 const light=row%2===1
 rect(0,0,256,256,grad(0,256,ink,'#161b36'))
 const H=41+12*rand()
 rect(14,H,228,166,grad(H,182,light?'#cb9681':'#666679',light?'#ffe9c7':'#b78a76'))
 poly('#23254077',[0,9],[33,H],[33,205],[0,251])
 poly('#171625a8',[256,6],[224,H],[224,205],[256,250])
 rect(0,201,256,55,grad(201,256,'#292237','#ab8461'))
 for(let i=0;i<4;i++){
   const x=32+i*61
   rect(x,12,43,3,'#fac977');rect(x+5,14,33,3,'#fffee6')
   rect(x+1,29,35,2,'#e7edf9')
 }
 function poster(x,y,w,h){
   rect(x-3,y-3,w+6,h+6,ink);rect(x,y,w,h,paper)
   circle(x+w*.5,y+h*.383,w*.361,b)
   poly(a,[x,y+h*.65],[x+w*.5,y+h*.217],[x+w,y+h*.64],[x+w,y+h*.714],[x,y+h*.714])
   rect(x+w*.14,y+h*.79,w*.72,h*.057,ink);rect(x+w*.26,y+h*.887,w*.48,h*.027,ink)
 }
 if(kind===0){
    for(let i=0;i<3;i++){
      const x=34+i*62
      rect(x,58,59,36,ink)
      label(['CAFÉ','MILK','BREAD'][i],x+29.5,66,7.6,paper,47)
      for(let k=0;k<4;k++){
        rect(x+5,73+k*4,20+rand()*12,1.28,'#facf9b');rect(x+40,73+k*4,13,1.4,b)
      }
      rect(x+7,113,29,29,'#dbe0dc');rect(x+11,118,20,18,'#413141')
      rect(x+4,135,47,5,ink)
    }
    rect(4,145,248,50,'#a87152')
    for(let i=0;i<19;i++)rect(5+i*13,146,1.5,52,'#734932')
    rect(0,141,256,5,paper);rect(0,148,256,3,'#ffb754')
    for(let i=0;i<6;i++){
       const x=46+i*28;rect(x,122,13,18,i%2?a:paper);rect(x-1,121,15,2,ink);circle(x+6,130,3,ink)
    }
    for(const x of [63,181]){rect(x,172,4,37,ink);rect(x-14,171,32,6,a)}
 }else if(kind===1){
    rect(23,78,212,5,'#3c2f49')
    for(let i=0;i<6;i++){
      const x=i*34+44,Y=91+rand()*4,C=rand.pick([a,b,ink,paper,'#fff6ea','#5d6881'])
      rect(x-1,79,2,13,ink)
      poly('#d5a67e',[x-15,Y+6],[x,Y-4],[x+15,Y+6])
      poly(C,[x-18,Y+9],[x-7,Y],[x+6,Y],[x+17,Y+9],[x+14,Y+21],[x+10,Y+18],[x+12,143+i%2*12],[x-12,143+i%2*12],[x-10,Y+18],[x-14,Y+21])
      circle(x,Y,5,ink);rect(x-4,Y+16,8,3,paper)
    }
    for(const x of [55,169]){
      rect(x,145,35,40,'#f9d2ab')
      rect(x-5,158,46,52,'#ffe5c7');rect(x,162,34,39,'#dfb79c')
      circle(x+17,187,14,ink);rect(x+4,182,24,5,b)
    }
 }else if(kind===2){
    rect(28,54,200,134,ink)
    for(let k=0;k<3;k++)for(let i=0;i<5;i++){
      const x=41+36*i,y=63+34*k,c=rand.pick([a,b,'#39a3da','#6647e0','#f5bf6b'])
      rect(x,y,29,27,c);circle(x+14,y+13,11,'#272233');circle(x+14,y+13,4,paper)
      rect(x,y+28,30,3,'#e7ac7a')
    }
    rect(33,155,190,36,'#c78d62');rect(33,156,190,3,paper)
    label(['SIDE A','REMIX','LIVE','VINYL'][row],128,175,19,paper,128)
 }else if(kind===3){
   rect(23,119,212,6,ink);rect(23,168,212,7,ink)
   for(let k=0;k<2;k++)for(let i=0;i<6;i++){
     const x=44+34*i,y=117+k*49,C=rand.pick(['#ffe2bc','#5d96ac','#f19d71',paper])
     rect(x-10,y-14,20,15,C)
     for(let j=0;j<11;j++){
        const dx=(rand()-.5)*27,dy=rand()*24+14
        circle(x+dx,y-dy,6+rand()*3,rand.pick(['#648361','#356d48','#98ac65',a,b]))
        if(j%3===0)circle(x+dx,y-dy,4,paper)
     }
   }
   rect(33,175,190,23,ink);label('FLEUR',128,187,14,paper,91)
 }else if(kind===4){
    for(let i=0;i<5;i++){
       const o=83+i*22
       rect(29,o,198,4,ink)
       let x=31
       while(x<221){
          const w=rand()*7+2,h=12+rand()*6
          rect(x,o-h,w,h,rand.pick([ink,paper,b,'#3c767f',a,'#bcb4c3','#dc9d72']))
          rect(x,o-4,w,1,paper);x+=w+1
       }
    }
    if(row%2===0)poster(99,77,59,86)
 }else if(kind===5){
    rect(24,66,208,105,ink)
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){
       const x=28+i*29,y=71+j*33,c=rand.pick(['#859389','#9cb0b9','#ccb39b',a,b])
       rect(x,y,25,26,c);rect(x+6,y+3,14,4,paper);rect(x+5,y+14,7,8,ink)
    }
    rect(30,179,187,19,a)
    label('SERVICE  /  '+(row+1),128,187,14,ink,152)
 }else{
    poster(40,68,48,73);poster(99,68,51,73);poster(164,68,48,73)
    rect(33,153,188,43,ink);rect(33,153,188,5,paper)
    if(kind===7){
      rect(83,142,34,19,'#3a2e32');rect(80,139,41,5,'#eee5bb')
      rect(151,139,18,14,a);circle(160,125,18,'#6b995e')
    }else label('COAST',128,178,18,paper,112)
 }
 if(kind!==1)for(const x of [61,192]){
   const y=48+rand()*21
   rect(x-1,2,2,y,ink);circle(x,y+6,8,'#ffedaa');rect(x-10,y-1,20,6,'#81412a')
   const halo=g.createRadialGradient(x,y+9,1,x,y+9,29)
   halo.addColorStop(0,'#fff3b795');halo.addColorStop(1,'#fff6dd00')
   rect(x-29,y-20,58,58,halo)
 }
 rect(0,0,256,256,grad(0,204,'#0e1b3741','#2944661e'))
}
const code=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let view=normalize(frame.eye.xyz-i.world);
 let n=normalize(i.normal);
 let eye=vec2f(dot(view,vec3f(n.z,0.,-n.x)),view.y);
 let k=floor(i.uv.x);
 let pane=fract(i.uv);
 let tile=floor(i.uv.y);
 let column=tile-8.*floor(tile/8.);
 let row=fract((k+floor(tile/8.))*.25)*4.;
 let stepUV=vec2f(.125,.25);
 let sampleUV=vec2f(.12,.078)+vec2f(.76,.788)*pane-eye*vec2f(.088,.062);
 let uv=(sampleUV+vec2f(column,3.-row))*stepUV;
 let dp=dpdx(i.uv)*stepUV*vec2f(.76,.788);
 let dq=dpdy(i.uv)*stepUV*vec2f(.76,.788);
 let back=textureSampleGrad(tex0,edge,uv,dp,dq).rgb;
 let fw=fwidth(i.uv);
 let size=max(fw.x,fw.y);
 let edgeUV=min(pane,1.-pane);
 let inside=smoothstep(.031,.043+fw.y,edgeUV.y)*smoothstep(.013,.025+fw.x,edgeUV.x);
 let dark=1.-smoothstep(.0,.15,edgeUV.y);
 let day=1.-frame.clock.y;
 let sunset=frame.clock.z;
 let refl=reflect(-view,n);
 let stream=pow(.5+.5*cos(refl.z*23.+refl.x*7.44+refl.y*9.2),3.);
 let shine=pow(1.-clamp(dot(view,n),0.,1.),3.);
 let cut=mix(.889,inside,1.-smoothstep(.09,.36,size));
 let sky=mix(vec3f(.017,.091,.171),vec3f(.166,.381,.615),smoothstep(-.18,.54,refl.y));
 let sunny=sky*(.36+.281*stream+.65*shine)*day;
 let glow=back*(.991+.23*(1.-day)+.17*sunset)*(.987-.616*dark);
 s.emission=mix(vec3f(.001,.006,.009),glow+sunny,cut);
 s.albedo=vec3f(.059,.129,.236)*(.55+.24*cut);
 s.roughness=.167+.16*(1.-cut);
 s.metallic=.161;
 s.kind=2.;
 s.ao=.751+.248*cut;
 return s;
}`
let panel
export function shopGlass(){
 if(panel)return panel
 if(typeof document==='undefined')return panel=new MeshStandardMaterial()
 const p=drawOnce('街の灯 · 橱窗样间',2048,1024,(g,w,h)=>{
    for(let j=0;j<32;j++){
       g.save();g.translate((j%8)*256,Math.floor(j/8)*256)
       g.beginPath();g.rect(0,0,256,256);g.clip()
       gallery(g,j);g.restore()
    }
 })
 p.userData.bxEstuarySurface={id:'estuary.shops.2',wgsl:code,textures:[p.map]}
 panel=p
 return p
}
