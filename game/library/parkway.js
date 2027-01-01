import * as T from 'three'
import {PI,TAU,seeded,drawOnce,decalText,foot} from './kit.js'
import {treeGrill,hydrant,planter} from './detail.js'
import {arbor,scatter} from './arbor.js'
import {bench,bin,guardRail,vending,bollard} from './street.js'
import {plantBed} from '../pipeline/understory.js'
import {drawCrown} from '../actors/research/canopy/index.js'
import {species} from '../pipeline/botany.js'
import {finish} from '../pipeline/finish.js'
import {standee} from './marquee.js'
import {glowTube} from './letters.js'
import {poster} from './marque.js'
const steel=0x334553,cream=0xffecd3,silver=0xa5b0b5,cyan=0x66e4dc,teak=0xad7451,coal=0x203045
export const wards=[
 ['杏花里','XINGHUA LANE','03',0x8b504b],['海风步道','SEAFRONT','05',0x207a84],
 ['海角百货','CAPE MALL','06',0x2a4567],['旧海关','CLOCKTOWER','02',0x9d4d3f],
 ['白鹭北岸','HERON BANK','09',0x2d6454],['洄湾里','THE ESTUARY','10',0x463259],
 ['白汐港','BAIXI PORT','12',0x3a5069],['白帆海岸','SAIL COAST','01',0x176960],
 ['云渡川','YUNDU RIVER','08',0x254d6e],['星环大道','STAR LOOP','04',0x814958]
]
function wardMap(id){
 return drawOnce('wayfinding / '+id,448,1088,(g,w,h)=>{
  const [name,en,no,col]=wards[id]
  g.fillStyle='#'+col.toString(16).padStart(6,'0');g.fillRect(0,0,w,h)
  const white='#fff7eb',chalk='#e3e8dd',orange='#ffcd64'
  const text=(s,x,y,px,c=white,limit=w-54,wt=810,font='Microsoft YaHei')=>decalText(g,s,x,y,px,c,limit,wt,font)
  const block=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  block(19,24,18,68,orange);block(45,24,9,38,orange)
  text('白 汐 市',144,52,34,white,148)
  text('BX  '+no,359,54,40,orange,136,800,'Arial')
  block(26,117,396,3,white)
  text(name,224,192,92,white,389)
  text(en,224,272,39,white,372,900,'Arial')
  block(25,331,398,463,chalk)
  const r=seeded(id*71+21)
  g.save();g.beginPath();g.rect(26,332,395,460);g.clip()
  g.translate(225,573);g.rotate(-.293)
  for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){
    const x=i*103,y=j*87
    block(x,y,89,72,r()<.34?'#9ab1a7':'#c7cfbc')
    if(r()>.61)block(x+6,y+6,44,56,'#8aa99f')
  }
  g.lineCap='round'
  for(const ink of ['#437893','#88b9be']){
   g.beginPath();g.moveTo(-335,116);g.bezierCurveTo(-129,326,87,133,366,197)
   g.strokeStyle=ink;g.lineWidth=ink==='#437893'?98:86;g.stroke()
  }
  g.strokeStyle=white;g.lineWidth=16;g.beginPath();g.moveTo(-43,-327);g.lineTo(-7,123);g.lineTo(9,344);g.stroke()
  g.restore()
  g.fillStyle='#d94d2b';g.beginPath();g.arc(211,564,31,0,TAU);g.fill()
  text(no,211,565,29,white,51,900,'Arial')
  text('徒步街区   /   AREA',223,849,40,orange,358)
  block(45,912,351,2,chalk)
  text('湾岸导览   ↗',224,997,51,white,351)
 },{unlit:false})
}
function advert(id){
 return drawOnce('promenade / '+id,448,1024,(g,w,h)=>poster(g,id,0,0,w,h,true),{unlit:false})
}
export function directory(b,{ward=0,lod=0,id=2}={}){
 const color=wards[ward][3]
 b.box(0,.077,0,1.326,.159,.508,steel,'metal')
 b.box(0,1.649,0,1.181,3.024,.267,coal,'coat')
 b.box(0,3.152,0,1.259,.11,.332,color,'coat')
 b.box(0,.31,0,1.18,.151,.27,color,'paint')
 for(const s of [-1,1]){
   const r=b.at(0,0,0,s>0?0:PI)
   r.plane(0,1.78,.142,1.048,2.563,0xffffff,s>0?wardMap(ward):advert(id))
   r.box(0,3.079,.146,1.09,.019,.022,0xffdfa1,glowTube())
   r.box(.584,1.642,0,.052,2.961,.301,0x455865,'metal')
   if(!lod){
    r.box(.619,2.817,0,.026,.436,.135,0xfba652,'paint')
    r.box(.615,.894,0,.014,1.933,.048,cyan,glowTube())
    for(const dx of [-.32,0,.32])r.box(dx,.245,.143,.217,.074,.017,silver,'ribs')
   }
 }
 b.solid(0,0,1.267,.432,3.18,0,'sign')
 b.anchor('light',0,2.181,.411,0,{fixture:'neon',reach:2.473,power:.997,color:0x9bcbd4})
 if(!lod)foot(b,0,0,1.951,1.081)
}
export function shadeTree(b,{kind='elm',size=.891,seed=33,lod=0,pit=true}={}){
 const variant=(kind==='camphor'||kind==='elm')?(seed&1):0
 const r=seeded(variant*589+128),yaw=r()*TAU
 const hue=new T.Color(1,1,1)
 if(!species[kind].pink)hue.setRGB(.855+.238*r(),.89+.114*r(),.848+r()*.157)
 const heading=(seed%31)*1.95103
 if(lod===2){
    drawCrown(b,{kind,variant,size,seed:variant,yaw:yaw+heading,tint:hue})
    const w=species[kind].dbh*1.27*size
    b.solid(0,0,w,w,size*2.61,0,'tree')
    b.boxes.at(-1).species=kind
    return
 }
 if(pit)treeGrill(b,{lod})
 arbor(b.at(0,0,0,heading),{kind,size,seed:variant,pit:false,lod})
 if(!lod&&pit){
   scatter(b,{kind,seed,count:kind==='cherry'?127:57,rx:2.446,rz:.809,y:.012,off:.13})
   scatter(b,{kind,seed:seed+323,count:kind==='cherry'?146:69,rx:2.996,rz:.523,y:-.04,off:1.81})
 }
}
// Continuous planted edge with bevel cap, drainage openings and asymmetric
// bench. The seat height and approach remain independent of the mesh tier.
export function bed(b,{w=6.62,d=1.619,seed=47,lod=0,flowers=true,seat=false}={}){
 const hue=seed%3===0?0xd3c6ae:seed%3===1?0xbeaf9f:0x9ea9a2
 const frame=finish('fairface')
 b.box(0,.154,0,w,.352,d,hue,frame)
 b.solid(0,0,w,d,.598,0,'plant')
 if(lod===2){
   b.box(0,.407,0,w-.179,.216,d-.124,0x566d4e,'green')
   return
 }
 b.box(0,.342,0,w+.016,.079,d+.024,0x393f46,'paint')
 for(const s of [-1,1]){
   b.box(0,.386,s*(d*.5-.042),w+.063,.089,.161,0xe1dacd,finish('curb'))
   b.box(s*(w*.5-.029),.389,0,.136,.073,d-.086,0xd4d2c5,finish('curb'))
 }
 const r=seeded(856+seed)
 if(flowers&&w>3.99){
   const fraction=.247+.288*r(),a=(w-.263)*fraction
   plantBed(b.at((w-.263-a)*.5,.36,0),{length:a,depth:d-.146,kind:'flower',size:.821,seed,lod,mulch:true})
   plantBed(b.at(-a*.5,.36,0),{length:w-.263-a,depth:d-.174,kind:'hedge',size:.728,seed:seed+44,lod,mulch:true})
 }else plantBed(b.at(0,.343,0),{length:w-.198,depth:d-.154,kind:flowers?'flower':'wild',size:.694,seed,lod,mulch:true})
 if(lod)return
 for(let j=0;j<Math.floor(w/2);j++)b.box((j+.5-Math.floor(w/2)*.5)*1.87,.192,d*.5+.002,.155,.039,.02,steel,'grate')
 foot(b,0,0,w+1.259,d+.691)
}
export function vendPair(b,{seed=0,lod=0}={}){
 const single=seed%3===0
 const delta=single?0:.661
 for(let j=0;j<(single?1:2);j++){
   const t=b.at(j?delta:-delta,0,0)
   const tint=[0x228383,0xb53532,0x356296,0xeb8237][(seed+j*3)%4]
   if(lod===2){
     t.box(0,.984,0,1.19,1.92,.82,tint,'metal')
     t.solid(0,0,1.19,.834,1.983,0,'vend')
     t.anchor('vending',0,0,.932,PI,{action:'drink',title:'取一罐汽水'})
   }else vending(t,{tint})
 }
 if(lod===2)return
 b.box(0,2.029,0,delta*2+1.392,.079,1.064,steel,'metal')
 for(const k of [-1,1])b.rod((delta+.632)*k,1.027,-.384,.047,2.046,steel,'metal')
 b.box(0,1.956,.432,delta*2+1.299,.042,.082,cream,glowTube())
}
