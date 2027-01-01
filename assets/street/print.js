import {press} from './press.js'
// Physical print sizes share one atlas per tenant. A window never substitutes
// for a shelf. Only the covers, tags and sign faces are printed on these cuts.
import {CircleGeometry,PlaneGeometry,MeshBasicMaterial} from 'three'
import {decalText,drawOnce,seeded,TAU,PI} from './kit.js'
import {drawSeal} from './seal.js'
export const hex=c=>'#'+c.toString(16).padStart(6,'0')
export const paper='#ffefd1',foil='#f9ba62',ink='#132737'
// Record the same plate placements in the offline authoring process, while
// leaving the original canvas painters and the user's fonts to the client.
let proof=false
export const typeset=()=>proof||typeof Path2D!=='undefined'&&typeof document!=='undefined'
export function withPrintProofs(draw){
 const old=proof
 proof=true
 try{return draw()}finally{proof=old}
}
const placeholder=new MeshBasicMaterial({name:'proof'})
const geometry=new Map()
const frames={band:[0,0,1024,178],button:[0,184,288,288],column:[294,184,204,836],
  poster:[504,184,516,836],card:[0,478,288,410],foot:[0,894,288,126]}
function plate(cut){
 if(geometry.has(cut))return geometry.get(cut)
 const [x,y,w,h]=frames[cut]
 const geo=cut==='button'?new CircleGeometry(.5,48):new PlaneGeometry(1,1)
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++){
   uv.setXY(i,(x+2+(w-4)*uv.getX(i))/1024,1-(y+2+(h-4)*(1-uv.getY(i)))/1024)
 }
 geo.name='活字 · '+cut;geo.afRigid=true;geometry.set(cut,geo);return geo
}
export function brush(c){
 const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
 const dot=(x,y,r,t)=>{c.fillStyle=t;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 const ring=(x,y,r,t,w)=>{c.strokeStyle=t;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
 const line=(a,b,d,e,t,w=2)=>{c.strokeStyle=t;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
 const poly=(t,...pts)=>{c.beginPath();for(const [x,y]of pts)c.lineTo(x,y);c.closePath();c.fillStyle=t;c.fill()}
 const path=(t,cmd,w=0)=>{const p=new Path2D(cmd);if(w){c.strokeStyle=t;c.lineWidth=w;c.stroke(p)}else{c.fillStyle=t;c.fill(p)}}
 const text=(t,x,y,s,col,w,f='Microsoft YaHei',wt=800)=>decalText(c,t,x,y,s,col,w,wt,f)
 const star=(x,y,r,t)=>poly(t,[x-r,y],[x-r*.18,y-r*.17],[x,y-r*1.53],[x+r*.18,y-r*.17],[x+r,y],[x+r*.18,y+r*.17],[x,y+r*1.53],[x-r*.18,y+r*.17])
 const gradient=(a,b,...colors)=>{
    const g=c.createLinearGradient(0,a,0,b)
    for(const [i,t] of colors.entries())g.addColorStop(i/(colors.length-1),t)
    return g
 }
 return {rect,dot,ring,line,poly,path,text,star,gradient}
}
export function mark(c,p,x,y,w){
 const {trade,emblem,base,accent}=p.brand
 if(emblem!=null){
    const swatch=p.brand.signet??{ink:paper,face:hex(base),foil:hex(accent),tone:hex(p.brand.structure)}
    drawSeal(c,emblem,x,y,w,swatch)
    return
 }
 c.save();c.translate(x,y);c.scale(w/240,w/240);c.lineCap='round';c.lineJoin='round'
 const a=hex(accent),b=hex(base)
 const {rect,dot,ring,line,poly,path,star}=brush(c)
 ring(0,0,105,paper,5);ring(0,0,94,a,2)
 switch(trade){
 case 'apparel':
   path(paper,'M-17 -49 C-17 -85 32 -78 17 -47 L0 -28 L0 -18 L-69 29 Q-78 43 -63 43 L62 43 Q80 43 68 28 L0 -18',10)
   star(41,-29,17,a);line(-31,61,32,61,a,5);break
 case 'crepe':case 'ice':
   poly(a,[-40,0],[40,0],[0,75])
   for(let i=-1;i<=1;i++)dot(i*29,-23+Math.abs(i)*18,27,paper)
   dot(0,-45,19,paper);dot(14,-66,9,a)
   for(let i=0;i<3;i++)line(-14+i*8,0,9+i*8,24,b,3)
   break
 case 'bakery':
   path(paper,'M-58 31 Q-91 -57 -37 -31 Q-15 -69 0 -33 Q34 -68 46 -24 Q91 -32 57 33 L47 46 L-44 46 Z')
   line(-29,-24,-17,11,b,6);line(10,-19,18,5,b,6)
   star(-14,-65,9,a);star(64,-40,12,a);break
 case 'soda':
   dot(-5,9,61,a);ring(-5,9,52,paper,6)
   for(let i=0;i<8;i++)line(-5,9,-5+50*Math.cos(PI*i/4),9+50*Math.sin(PI*i/4),paper,4)
   path(paper,'M-8 -48Q-6 -82 47 -72 Q34 -43 -8 -48')
   ring(-51,-48,12,paper,4);dot(60,-33,7,paper);break
 case 'games':case 'toy':
   path(paper,'M-64 -16 Q-54 -56 -22 -36 H23 Q53 -53 63 -16 L72 26 Q71 61 43 39 L26 19 H-25 L-46 41 Q-81 59 -72 15Z')
   rect(-52,-11,35,10,b);rect(-39,-24,10,36,b)
   dot(26,-2,8,a);dot(46,-15,8,a);star(5,-61,14,a);break
 case 'screen':case 'theatre':
   ring(0,-8,59,paper,8)
   for(let i=0;i<5;i++)dot(Math.cos(i*TAU/5)*33,Math.sin(i*TAU/5)*33-8,15,paper)
   dot(0,-8,6,a);line(0,54,61,54,paper,8);break
 case 'garden':
   for(let i=0;i<5;i++){c.rotate(TAU/5);path(paper,'M0 0 Q-40 -40 -8 -74 L0 -64 L10 -74 Q40 -43 0 0')}
   dot(0,0,19,a);break
 case 'parcel':
   rect(-64,-38,128,86,paper);path(b,'M-60 -31 L0 12 L60 -31',6)
   line(-60,39,-19,3,b,5);line(60,39,19,3,b,5);star(28,-53,16,a);break
 case 'hotel':
   path(paper,'M-63 29L0 -54L63 29L46 29L0 -29L-46 29Z')
   rect(-32,20,63,41,paper);rect(-12,29,23,34,b);star(44,-50,16,a);break
 default:
   for(let i=0;i<3;i++){c.rotate(TAU/3);poly(i===1?a:paper,[0,-73],[50,10],[20,10],[-9,-41])}
   dot(0,0,12,paper)
 }
 c.restore()
}
// A miniature coastal print. One seed is used across a book, a window poster
// and its exhibition so the same edition is recognisable from the street.
export function coast(c,x,y,w,h,version=0){
 c.save();c.translate(x,y);c.scale(w/500,h/760);c.beginPath();c.rect(0,0,500,760);c.clip()
 const {rect,dot,line,poly,path,star,gradient}=brush(c)
 const random=seeded(7265+version*381)
 const sky=[['#091736','#124267','#58bbb7','#ffc888'],['#35305e','#a96288','#f7a788','#ffe5ba'],
  ['#103451','#247fb3','#79d3cc','#ffedce'],['#302357','#434e91','#a88bd1','#ffada2']][version%4]
 rect(0,0,500,449,gradient(0,450,...sky))
 for(let i=0;i<145;i++){
    const a=random()*500,b=random()*366
    if(i%14)dot(a,b,random()*1.72+.2,paper)
    else star(a,b,2+random()*6,paper)
 }
 const sun=version%2?350:168
 dot(sun,202,91,'#ffe598')
 if(!version)dot(sun+39,177,85,'#135070')
 for(let i=0;i<16;i++){
    const a=random()*716-150,b=random()*166+224,d=random()*152+51
    c.fillStyle=i%3?'#fde1bd81':'#e6f8ebaf'
    for(let j=0;j<5;j++){
       c.beginPath();c.ellipse(a+j*d*.148,b-8*Math.sin(j),d*(.263+random()*.156),1+random()*6,0,0,TAU);c.fill()
    }
 }
 for(let j=0;j<2;j++){
    c.beginPath();c.moveTo(0,459)
    for(let i=0;i<55;i++)c.lineTo(i*10,383+j*39-35*Math.cos(i*.26+j*1.26)+random()*22)
    c.lineTo(540,469);c.fillStyle=j?'#24617b':'#347e90';c.fill()
 }
 rect(0,448,500,312,gradient(448,760,'#359798','#126181','#092345'))
 for(let i=0;i<460;i++){
   const a=random()*520,b=448+random()*317,d=(b-448)*.079
   rect(a,b,random()*(d+11),random()*2+.29,Math.abs(a-sun)<random()*93+4?'#fed78e':'#bde2d881')
 }
 for(let k=0;k<3;k++){
   const xx=70+k*71,yy=471+k*27
   poly(paper,[xx,yy-27],[xx,yy],[xx-15,yy])
   poly(ink,[xx-21,yy+3],[xx+12,yy+3],[xx+6,yy+9],[xx-14,yy+9])
 }
 if(version%2){c.translate(500,0);c.scale(-1,1)}
 path('#164059','M289 412L345 376L452 391L500 337V760H-20Q154 689 206 613L332 548L263 508L333 472Z')
 path('#1d7375','M318 400L385 370L500 389V618L321 507Z')
 for(let i=0;i<156;i++){
   const a=312+random()*207,b=393+random()*215
   dot(a,b,random()*24+7,random()<.45?'#213f51':random()>.4?'#417965':'#1d5e61')
 }
 const lighthouse=version===0||version===3
 if(lighthouse){
    poly('#ffe7bb77',[370,254],[38,352],[351,280])
    poly(paper,[340,399],[357,260],[389,260],[406,399])
    poly('#ddb089',[381,271],[389,260],[406,399],[389,399])
    poly('#dc6742',[351,306],[395,306],[399,339],[347,339])
    rect(347,250,52,34,ink);rect(354,247,38,26,'#ffd163')
    rect(339,279,69,8,ink);rect(369,226,6,30,ink)
    poly('#943f38',[339,246],[373,219],[405,246]);line(373,194,373,228,ink,4)
    dot(372,259,10,'#fffde3')
    rect(364,365,10,16,ink)
 }else{
   c.strokeStyle='#134765';c.lineWidth=6;c.beginPath();c.arc(375,323,94,0,TAU);c.stroke()
   for(let j=0;j<16;j++){
     const xx=375+94*Math.cos(j*TAU/16),yy=323+94*Math.sin(j*TAU/16)
     line(375,323,xx,yy,ink,1.4);dot(xx,yy,8,j%2?foil:paper)
   }
   for(let s of [-1,1])line(375,323,375+s*51,461,ink,9)
 }
 for(let i=0;i<23;i++){
   const a=354-i*6+random()*190,b=414+i*11,d=23+random()*50
   rect(a,b,d,d*.661,i%4?paper:'#d48755')
   poly(i%3?'#be4c39':'#317b90',[a-4,b],[a+9,b-16],[a+d-9,b-16],[a+d+4,b])
   for(let j=0;j<3;j++)rect(a+d*(.12+j*.297),b+d*.15,d*.111,d*.217,ink)
 }
 path(foil,'M-31 752Q215 680 272 610T445 462',9)
 for(let i=0;i<7;i++){
   c.save();c.translate(36+random()*282,222+random()*188);const f=.33+.64*random();c.scale(f,f)
   path(paper,'M-18 -4 Q-4 -5 0 2 Q8 -6 18 -6 Q5 -1 1 7 Z');c.restore()
 }
 rect(0,576,500,184,gradient(576,760,'#0f233700','#081934fa'))
 c.restore()
}
function drawCut(c,p,cut,w,h){
 const {text,rect,line,dot,ring,star,poly}=brush(c)
 const {base,accent,trade,en,sub,copy}=p.brand
 const a=hex(accent),b=hex(base),title=p.name
 const font=trade==='books'?'SimSun':'Microsoft YaHei'
 rect(0,0,w,h,b)
 if(cut==='button'){mark(c,p,144,144,302);return}
 if(cut==='band'){
   for(const y of [8,166])rect(0,y,w,3,a)
   mark(c,p,100,89,158)
   text(title,397,90,85,paper,407,font,850)
   line(636,42,636,136,a,4)
   text(en,815,75,66,paper,288,p.brand.awning==='sail'?'Georgia':'Arial Black')
   text(sub,813,127,23,a,279,'Arial')
 }else if(cut==='column'){
    rect(10,13,184,810,a);rect(14,17,176,802,b)
    mark(c,p,102,105,145)
    const n=Array.from(title)
    for(const [i,k]of n.entries())text(k,102,190+528*(i+.5)/n.length,108,paper,146,font)
    line(39,733,165,733,a,4);text(en,102,774,32,paper,155,'Arial')
 }else if(cut==='foot'){
    rect(3,3,282,121,paper);rect(7,7,274,112,b)
    text(sub,144,37,24,paper,249,'Arial');text('10:00  –  22:00',144,82,31,a,249,'Georgia')
 }else if(cut==='poster'){
    if(['books','screen','theatre','hotel','photo'].includes(trade)){
      coast(c,0,0,w,h,trade==='books'?0:trade==='screen'?3:trade==='hotel'?2:1)
    }else{
      rect(0,0,w,h,a)
      const q=seeded(p.seed)
      for(let j=0;j<11;j++){
         const x=q()*600-50,y=q()*900-35
         ring(x,y,52+q()*120,b,7+q()*24)
         star(x,y,28,paper)
      }
      c.save();c.translate(256,374);c.rotate(-.232)
      dot(0,0,224,b);mark(c,p,0,0,476);c.restore()
      rect(0,640,w,196,b)
    }
    rect(20,13,w-40,4,paper);rect(20,17,6,h-28,paper)
    rect(20,74,w-40,3,paper);rect(w-26,17,6,h-28,paper)
    rect(24,16,w-48,58,b)
    text(press().initials+'   /   '+en,w*.5,46,32,paper,w-96,'Arial',930)
    text(copy,w*.5,h-119,85,paper,w-92,font)
    rect(47,h-64,w-94,2,paper)
    text(sub,w*.5,h-39,24,paper,w-92,'Arial',750)
 }else if(cut==='card'){
    rect(0,0,w,h,paper);rect(9,9,w-18,h-18,b)
    mark(c,p,w*.5,85,150)
    text(copy,w*.5,192,45,paper,w-56,font)
    line(33,229,255,229,a,3)
    const rows=p.brand.menu??(trade==='books'?['海风月刊','旧书交换','周末签售']:trade==='bakery'?['海盐卷','焦糖布丁','柚子塔']:trade==='soda'||trade==='crepe'||trade==='ice'?['蜜杏果茶','海盐苏打','冰橘特调']:[title,sub,en])
    for(let i=0;i<3;i++){
       const y=263+i*48
       text(rows[i],135,y,26,i===1?a:paper,170)
       star(41,y,6,a);line(232,y,248,y,paper,2)
    }
 }
}
const prints=new WeakMap()
export function printStock(p){
 if(!typeset())return placeholder
 if(prints.has(p))return prints.get(p)
 const m=drawOnce('街区印务 / '+p.h.id+' / '+p.name+(p.brand.variantKey?' / '+p.brand.variantKey:''),1024,1024,c=>{
    for(const [cut,[x,y,w,h]] of Object.entries(frames)){
       c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
       drawCut(c,p,cut,w,h);c.restore()
    }
 },{bright:1.01})
 prints.set(p,m);return m
}
export function label(b,p,cut,x,y,z,w,h,turn=0,tilt=0){
 b.put(plate(cut),x,y,z,w,h,1,0xffffff,printStock(p),tilt,turn)
}
