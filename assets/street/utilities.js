import {PI,drawOnce,decalText,foot} from './kit.js'
import {catenary} from './furniture.js'
const dark=0x20313c,grey=0x858e91,steel=0x65727b
const loop=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
export function plate(text,w=256,h=208,fg='#243646',bg='#e9eee9'){
 return drawOnce('postmark/'+text,w,h,(g,W,H)=>{
  g.fillStyle=bg;g.fillRect(0,0,W,H);g.lineWidth=6;g.strokeStyle=fg;g.strokeRect(7,7,W-14,H-14)
  const row=text.split('|')
  row.forEach((q,i)=>decalText(g,q,W*.5,H*(i+.5)/row.length,.76*H/row.length,fg,W*.84,900))
 },{unlit:false})
}
function path(b,pts,r,color,mat='coat'){
 for(let i=1;i<pts.length;i++)b.line(pts[i-1],pts[i],r,color,mat)
}
export function fencePanel(b,{length=2.851,red=false,full=true,last=false}={}){
 const tint=red?0xce5a36:0x267568
 const c=red?0xec6039:0x226959
 const post=x=>{
  b.rod(x,.441,0,.053,.889,c,'paint',0,0,true)
  b.rod(x,.073,0,.078,.142,dark,'rubber')
  b.rod(x,.851,0,.062,.082,tint,'metal')
  b.rod(x,.895,0,.046,.011,0xacb9ad,'coat')
  b.rod(x,.776,0,.054,.031,0xfbc041,'lit')
 }
 post(-length/2);if(last)post(length/2)
 for(const y of [.27,.764])b.line([-length/2,y,0],[length/2,y,0],y>.5?.033:.017,c,'coat')
 for(const j of [-1,1]){
  const x=length*.5*j
  b.line([x*.92,.271,0],[x*.92,.762,0],.015,c)
  if(red||!full)continue
  path(b,[[x*.92,.31,0],[x*.642,.32,0],[x*.525,.537,0],[x*.42,.624,0],[x*.13,.628,0],[.14*j,.557,0],[.14*j,.431,0],[.035*j,.401,0],[.01*j,.495,0]],.013,c)
 }
 if(red)for(let k=0;k<4;k++){
  const x=(k/4-.375)*length
  b.line([x-.11,.764,0],[x+.11,.764,0],.034,0xeeefe9,'paint')
 }
 b.solid(0,0,length,.121,.897,0,'fence')
}
export function treeGrill(b,{lod=0}={}){
 const edge=1.344
 b.box(0,.005,0,edge,.016,edge,0x5b5441,'concrete')
 b.box(0,.015,0,1.255,.014,1.255,0x493e32,'grate')
 b.rod(0,.024,0,.355,.016,0x574935,'concrete',0,0,true)
 const w=lod?.022:.015
 b.put('ring',0,.033,0,.851,.851,.365,0x344134,'metal',-PI/2)
 for(let s=0;s<4;s++){
   const p=b.at(0,0,0,s*PI/2)
   p.box(0,.028,.621,1.275,.021,.047,0x324244,'metal')
   p.box(0,.028,.58,1.145,.017,.019,0x34414c,'metal')
   p.box(0,.031,.461,1.096,.021,.015,0x1d323a,'metal')
   if(!lod)loop(26,k=>{
    const x=(k/25-.5)*1.143
    const z=Math.max(Math.abs(x),Math.sqrt(Math.max(0,.159-x*x))),d=.592-z
    if(d>0)p.box(x,.031,(.592+z)/2,w,.022,d,0x36444a,'metal')
   })
   p.rod(.604,.043,.612,.019,.008,grey)
 }
}
export function hydrant(b,{body=0xe95232,tag='消火栓|07'}={}){
 b.rod(0,.035,0,.147,.067,dark,'metal')
 b.rod(0,.368,0,.113,.682,body,'paint',0,0,true)
 for(const y of [.082,.158,.557,.616])b.rod(0,y,0,.134,.035,body,'coat',0,0,true)
 for(const i of [-1,1]){
  b.rod(i*.124,.438,0,.078,.185,body,'paint',0,PI/2)
  b.rod(i*.192,.438,0,.089,.061,0xee6b49,'coat',0,PI/2)
  b.rod(i*.222,.438,0,.037,.055,0xb4b7af,'metal',0,PI/2)
  catenary(b,[i*.091,.528,-.044],[i*.184,.379,.01],.108,7,.005,dark)
 }
 b.put('ball',0,.676,0,.25,.175,.25,0xff7144,'coat')
 b.rod(0,.772,0,.037,.073,silver())
 b.plane(0,.267,.115,.128,.102,0xffffff,plate(tag,178,142,'#fff','#bc3422'))
 b.solid(0,0,.412,.25,.776,0,'hydrant');foot(b,0,0,.78,.71)
}
const silver=()=>0xbfc4ba
function stripes(){
 return drawOnce('hazard/tape',256,512,(g,w,h)=>{
  g.fillStyle='#1b2629';g.fillRect(0,0,w,h);g.fillStyle='#ffb826'
  for(let y=-256;y<h+256;y+=128){
   g.beginPath();g.moveTo(0,y);g.lineTo(w,y+256);g.lineTo(w,y+316);g.lineTo(0,y+60);g.fill()
  }
 },{unlit:false})
}
export function powerPole(b,{length=16,height=8.45,lod=0,terminal=false,stepY=0,tag='ST|06|723'}={}){
 const H=height
 b.rod(0,H*.5,0,.129,H,0x999696,'concrete',0,0,true)
 b.rod(0,.61,0,.154,1.198,0xffffff,stripes(),0,0,true)
 b.rod(0,.062,0,.188,.122,0x414246,'rubber')
 b.rod(0,H-.071,0,.141,.123,steel,'metal')
 b.box(0,H-.397,0,.1,.125,2.127,0x4a5b62,'metal')
 b.box(0,H-1.541,.067,.093,.104,.99,dark,'coat')
 for(let i=0;i<4;i++){
  const z=(i/3-.5)*1.834,y=H-.16
  b.rod(.001,H-.29,z,.039,.241,dark,'rubber')
  if(!lod)for(let j=0;j<3;j++)b.rod(0,H-.29+j*.047,z,.069,.03,0xb1c2ba,'ceramic')
  if(!terminal)catenary(b,[0,y,z],[length,y+stepY,z],.38+.097*i,14,.013,0x121d2a)
 }
 if(!terminal){
   for(const i of [-1,1]){
    const y=H-1.463+i*.068
    catenary(b,[.05,y,.435*i],[length,y+stepY,.435*i],.51,13,.018,0x1e2339)
   }
 }
 b.line([0,H-.401,-.944],[0,H-1.28,-.085],.031,steel,'metal')
 b.line([0,H-.401,.944],[0,H-1.28,.085],.031,steel,'metal')
 if(!lod){
   for(let j=0;j<14;j++)b.rod((j%2===0?-1:1)*.178,2.7+j*.327,0,.017,.241,dark,'metal',0,PI/2)
   b.box(.155,3.54,.08,.321,.527,.278,grey,'metal')
   for(let i=0;i<4;i++)b.rod(0,2.025+i*1.073,0,.142,.047,steel)
   b.rod(.05,2.81,.132,.016,2.865,dark,'rubber')
   b.rod(-.013,3.55,.147,.023,4.818,dark,'rubber')
   b.plane(0,1.776,.151,.164,.268,0xffffff,plate(tag))
   for(let k=0;k<2;k++){
    const z=-.24-.25*k
    b.rod(-.314,H-1.182,z,.221,.718,0x65767d,'metal',0,0,true)
    for(const y of [H-1.48,H-1.001,H-.821])b.rod(-.314,y,z,.241,.042,dark)
    catenary(b,[-.314,H-.823,z],[0,H-.171,-.912],.247,8,.017)
   }
 }
 b.solid(0,0,.332,.332,H,0,'lamp');foot(b,0,0,1.02,.95)
}
