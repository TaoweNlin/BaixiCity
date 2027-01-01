// A freestanding shopfront module. Origin at the outer face of the display
// glass, facing +Z. The display cases are actual shallow rooms, not decals.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Build,PI,TAU,drawOnce,decalText,seeded,foot} from './kit.js'
import {channelLetters,glowTube} from './letters.js'
import {lathe} from './market/fittings.js'
import {finish} from '../pipeline/finish.js'
import {planter} from './detail.js'
const ink=0x17232c,brass=0xb98949,cream=0xffefdb,silver=0xafc4c6,ash=0x425761
const soft=new RoundedBoxGeometry(1,1,1,3,.123)
const casing=new RoundedBoxGeometry(1,1,1,2,.044)
const annulus=new T.TorusGeometry(.411,.072,10,44)
const cable=new T.TorusGeometry(.447,.021,8,40)
const pot=lathe([[.091,.001],[.096,.016],[.102,.036],[.156,.105],[.157,.174],[.116,.223],[.083,.251],[.082,.262],[.061,.262],[.053,.181]],22)
const pane=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.119,depthWrite:false,roughness:.226,metalness:.314})
pane.name='Baixi · laminated glass'
const tone=(n)=>'#'+n.toString(16).padStart(6,'0')
export const galleries=[
 {code:'prism',name:'映潮美术馆',en:'PRISM',strap:'COASTAL ART MUSEUM',line:'海上的形状',s:0x203447,t:0x419599,mark:0xfa5c37,f:0xffe9c9,l:0xffc897,k:0},
 {code:'step',name:'步云行装',en:'TREK',strap:'TRAVEL EQUIPMENT',line:'从这里出发',s:0x182e38,t:0x425968,mark:0xf57a2c,f:0xffebc3,l:0xffc67b,k:1},
 {code:'sprig',name:'山间茶事',en:'SEN',strap:'TEA AND CERAMICS',line:'山岚入盏',s:0x254e40,t:0xbd783f,mark:0x97b54d,f:0xffefd4,l:0xffca86,k:2},
 {code:'tide',name:'花见邮局',en:'POST',strap:'HANAMI POST OFFICE',line:'寄一封海风',s:0x176762,t:0x235062,mark:0xe84230,f:0xffefcb,l:0xffdbad,k:3},
 {code:'across',name:'海岸设计馆',en:'COVE',strap:'STUDIO AND OBJECTS',line:'流线与浪涌',s:0x473142,t:0x766787,mark:0xffab64,f:0xffedd2,l:0xf58a79,k:0}
]
// Shared screen-print palette used on showcards, hanging blades and paper goods.
function motif(g,p,x,y,d,version=0){
 g.save();g.translate(x,y);g.scale(d,d)
 g.beginPath();g.rect(-.5,-.5,1,1);g.clip()
 const rect=(x,y,w,h,c)=>{g.fillStyle=tone(c);g.fillRect(x,y,w,h)}
 const dot=(x,y,r,c)=>{g.fillStyle=tone(c);g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const col=version%2?p.t:p.mark
 rect(-.52,-.52,1.04,1.04,p.f)
 if(p.k===0){
   dot(-.163,.021,.441,col);dot(-.136,-.068,.226,p.f)
   g.rotate(-.57+version*.417)
   for(let i=-8;i<8;i++)rect(-.413,i*.047-.013,.791,.021,i<3?p.s:p.t)
   dot(.282,.243,.131,p.mark)
 }else if(p.k===3){
   dot(.237,-.264,.149,p.mark)
   for(let j=0;j<3;j++){
     g.fillStyle=tone([p.t,p.s,col][j]);g.beginPath();g.moveTo(-.52,.5)
     for(let k=0;k<=36;k++){const u=k/36;g.lineTo(u*1.04-.52,-.112+j*.225+Math.sin(u*4+j*5)*.099)}
     g.lineTo(.52,.52);g.fill()
   }
   g.strokeStyle=tone(p.f);g.lineWidth=.014
   for(let i=0;i<6;i++){g.beginPath();g.arc(-.532,.623,.37+i*.038,-1.44,-.198);g.stroke()}
 }else{
   dot(.176,-.143,.274,col)
   for(let j=0;j<4;j++){
     g.beginPath();g.moveTo(-.54,.52);g.lineTo(-.54,j*.17-.166)
     g.lineTo(j*.423-.418,j%2*.092-.291+j*.102)
     g.lineTo(.54,.164+j*.147);g.lineTo(.54,.53)
     g.fillStyle=tone([p.t,p.s,p.mark,p.s][j]);g.fill()
   }
   g.lineWidth=.0179;g.strokeStyle=tone(p.f)
   for(let j=0;j<6;j++){g.beginPath();g.moveTo(-.54,.426-.047*j);g.lineTo(-.182,.272-.041*j);g.lineTo(.543,.511-.059*j);g.stroke()}
 }
 g.restore()
}
function print(p,j=0){
 return drawOnce('hanami.'+p.code+'.ed'+j,420,624,(g,w,h)=>{
   const dark=j%2===0,base=dark?p.s:p.f,col=dark?p.f:p.s
   g.fillStyle=tone(base);g.fillRect(0,0,w,h)
   const word=(s,x,y,t,m=368,c=col,f='Arial',wt=840)=>decalText(g,s,x,y,t,tone(c),m,wt,f)
   word(p.en,209,63,93,365,col,p.k===2?'Georgia':'Arial Black')
   g.fillStyle=tone(col);g.fillRect(19,120,382,3)
   motif(g,p,210,329,381,j)
   word(p.line,132,562,37,218,col,'Microsoft YaHei',730)
   word(p.strap,137,599,14,227,col)
   g.strokeStyle=tone(col);g.lineWidth=3;g.strokeRect(309,537,91,68)
   word('0'+(j+1),354,571,46,74,col)
 },{unlit:false})
}
function plate(p,vertical=false){
 return drawOnce('hanami.'+p.code+(vertical?'.blade':'.entry'),vertical?304:1152,vertical?1096:204,(g,w,h)=>{
   const base=tone(p.s),a=tone(p.f),accent=tone(p.mark)
   g.fillStyle=base;g.fillRect(0,0,w,h)
   if(vertical){
     motif(g,p,152,154,266)
     for(const [i,c] of Array.from(p.name).entries())decalText(g,c,152,306+652*(i+.5)/p.name.length,112,a,201,835)
     g.fillStyle=accent;g.fillRect(17,983,w-34,4)
     decalText(g,p.en,152,1038,62,a,249,900,'Arial')
   }else{
     motif(g,p,103,102,172)
     decalText(g,p.en,420,98,97,a,404,900,p.k===2?'Georgia':'Arial Black')
     g.fillStyle=accent;g.fillRect(645,33,6,138)
     decalText(g,p.strap,894,101,42,a,424,790,'Arial')
   }
 },{bright:1.018})
}
function plinth(b,x,y,z,w,h,d,c){
 b.put(casing,x,y+h*.5,z,w,h,d,c,'coat')
 b.box(x,y+.037,z,w+.01,.048,d+.015,ink,'metal')
 b.box(x,y+h-.017,z,w+.029,.037,d+.019,brass,'metal')
}
function piece(b,p,x,z,j,r,lod){
 const H=.326+r()*.54
 plinth(b,x,.232,z,.934,H,.722,j%2?p.s:cream)
 const a=b.at(x,.232+H,z,(r()-.5)*1.29),h=.783+.204*r()
 a.rod(0,.019,0,.207,.04,brass,'metal',0,0,true)
 a.put(annulus,0,.387*h,0,.872,h,.886,j%2?p.mark:p.t,'coat',.145,.132,-.4)
 if(!lod){
   a.put(cable,0,.444*h,0,.917,h+.074,1,brass,'metal',.48,1.181,.372)
   a.put('globe',.011,.368*h,0,.226,.22,.226,brass,'metal')
   a.rod(0,.177,0,.018,.316,silver,'metal')
   a.box(-.319,H*.413,.441,.158,.086,.007,cream,'paint',0,0,-.214)
 }
}
function roller(b,x,y,z,s,r,lod){
 const a=b.at(x,y,z,(r()-.5)*.94),w=.422*s,h=.624*s,d=.279*s
 const c=r.pick([0xe17838,0x394752,0x688577,0xd9ba90,0x276482,0xe1ddd0])
 a.put(soft,0,.061+h*.5,0,w,h,d,c,'coat')
 a.put(soft,0,.061+h*.5,-.015,w+.006,h+.006,.022,ink,'metal')
 for(const k of [-1,1]){
   a.rod(k*w*.368,.033,.072,.035,.043,ink,'coat',0,PI*.5)
   a.rod(k*w*.368,.033,-.069,.035,.043,ink,'coat',0,PI*.5)
   a.rod(k*.068,h+.238,-.083,.009,.345,silver,'metal')
 }
 a.put(soft,0,h+.413,-.083,.168,.026,.028,ink,'coat')
 if(!lod){
   for(let i=-3;i<=3;i++)a.put(soft,i*w*.109,.06+h*.5,.496*d,.024,h*.786,.015,c,'coat')
   a.box(0,h*.768,.518*d,.087,.026,.011,brass,'metal')
   a.box(-.071,h+.26,-.056,.049,.101,.012,0xf1973d,'paint',0,.313)
 }
}
function pottery(b,p,x,y,z,j,r,lod){
 const size=.71+.863*r(),c=r.pick([0x41605c,0x82957b,0xa36134,0xe1c893,0xe0d8b4])
 b.put(pot,x,y,z,size,size,size,c,'coat')
 if(!lod){
    b.rod(x,y+.207*size,z,.137*size,.008,brass,'metal',0,0,true)
    if(j%4===1)for(const side of [-1,1]){
       b.line([x,y+.117,z],[x+.095*side,y+.617,z],.005,0x657445,'wood')
       for(let k=1;k<=4;k++)b.put('globe',x+side*(.048*k-.021),y+.346+k*.062,z,.177,.059,.073,0x668448,'green',0,.054,.971*side)
    }
 }
}
function display(b,p,w,n,r,lod){
 b.box(0,1.597,-1.371,w,3.21,.117,n%2===0?p.t:p.s,'coat')
 for(const s of [-1,1])b.box(s*(w*.5-.054),1.591,-.693,.105,3.158,1.404,p.s,'metal')
 b.box(0,.096,-.605,w,.235,1.366,ash,'coat')
 b.box(0,.215,-.69,w-.062,.031,1.349,0xc9ae86,'wood')
 b.box(0,3.04,-.484,w-.102,.081,.962,p.s,'metal')
 b.box(0,2.993,-.451,w-.315,.023,.071,p.l,'lit')
 b.anchor('light',0,2.631,-.223,0,{color:p.l,power:p.k===3?6.8:9.293,reach:3.991,fixture:'showcase'})
 const side=n%2?1:-1
 const poster=b.at(side*w*.284,1.803,-1.253)
 poster.box(0,0,0,1.406,2.057,.06,cream,'coat')
 poster.plane(0,0,.034,1.318,1.958,0xffffff,print(p,n%3))
 if(!lod)for(let i=0;i<3;i++){
    const x=(i-1)*(w-.751)*.413
    b.rod(x,2.917,-.474,.081,.153,ink,'metal',.211)
    b.rod(x,2.838,-.491,.073,.012,cream,'lit',.211)
 }
 const span=w-1.37
 if(p.k===0){
   const count=Math.max(2,Math.round(w/1.67))
   for(let i=0;i<count;i++)piece(b,p,((i+.5)/count-.5)*(w-.347),i%2?-.415:-.69,n+i,r,lod)
 }else if(p.k===1){
   for(let k=0;k<(lod?1:2);k++){
     const y=.246+.9*k
     b.box(-side*.412,y-.018,-.807,span,.062,.768,p.s,'metal')
     const N=Math.max(2,Math.floor(span/.74))
     for(let i=0;i<N;i++)roller(b,-side*.412+span*((i+.5)/N-.5),y,-.698,k?.722:.92,r,lod)
   }
 }else if(p.k===2){
    const x=-side*.436
    b.box(x,1.414,-1.25,span,2.296,.132,0x513226,'wood')
    for(let i=0;i<(lod?2:3);i++){
      const y=.533+i*.742
      b.box(x,y-.027,-.81,span,.054,1.048,0x956038,'wood')
      for(let j=0;j<6;j++)pottery(b,p,x+span*((j+.5)/6-.5),y,-.487-r()*.35,j+i*6,r,lod)
    }
 }else{
    const cols=Math.max(4,Math.round(span/.51))
    for(let j=0;j<4;j++){
      for(let i=0;i<cols;i++){
        const x=-side*.41+span*((i+.5)/cols-.5)
        const q=b.at(x,.561+j*.421,-.884)
        q.box(0,0,0,span/cols-.018,.399,.33,(j+i)%7===0?p.mark:p.t,'coat')
        q.box(0,.036,.17,.196,.063,.011,cream,'paint')
        q.box(.041,-.073,.19,.105,.027,.059,brass,'metal')
      }
    }
 }
 b.plane(0,1.589,-.019,w-.101,2.777,0x99bace,pane)
 for(const j of [-1,0,1])b.box(j*(w*.5-.043),1.678,.012,j?.088:.034,2.975,.079,ink,'metal')
 for(const h of [.178,2.976])b.box(0,h,.048,w+.026,.069,.101,brass,'metal')
 if(!lod)for(let i=-1;i<=1;i++)b.box(i*.136,1.046,.033,.105,.036,.006,p.f,'paint')
}
function entry(b,p,w,lod){
 b.box(0,1.594,-.684,w,3.244,1.417,ink,'metal')
 const metal=p.k===1?ash:brass
 const f=b.at(0,0,.041)
 for(const sign of [-1,1]){
   f.box(sign*w*.249,1.351,0,w*.493,2.719,.055,0x254458,'glass')
   for(const u of [.012,.485])f.box(sign*w*u,1.331,.027,.059,2.678,.089,metal,'metal')
   for(const y of [.101,1.195,2.635])f.box(sign*w*.249,y,.063,w*.48,.077,.111,metal,'metal')
   f.rod(sign*.179,1.211,.195,.026,.756,metal,'metal')
   for(const y of [.907,1.517])f.rod(sign*.179,y,.123,.018,.166,silver,'metal',PI*.5)
 }
 f.plane(0,2.872,.063,2.101,.373,0xffffff,plate(p))
 f.box(0,.013,.118,w+.162,.042,.71,ash,'stone')
 if(!lod){
    for(let k=0;k<6;k++)f.box(0,.039,.174+k*.048,w*.977,.01,.022,ink,'grate')
    f.box(w*.361,1.545,.079,.258,.213,.026,p.s,'coat')
    f.box(w*.361,1.563,.098,.102,.017,.008,cream,'lit')
 }
}
function blade(b,p,x,y,z,sign){
 const q=b.at(x,y,z)
 for(const dy of [-.844,.844])q.box(0,dy,.771,.081,.065,1.732,ink,'metal')
 q.put(casing,0,0,1.391,.224,2.517,.802,p.s,'coat')
 q.box(0,0,1.796,.155,2.352,.021,p.mark,'neon')
 for(const s of [-1,1])q.plane(.116*s,0,1.395,.674,2.426,0xffffff,plate(p,true),PI*.5*s)
 q.box(sign*.105,1.233,1.387,.016,.025,.621,brass,'metal')
}
function postbox(b){
 const red=0xd23920
 b.rod(0,.096,0,.303,.191,ash,'metal',0,0,true)
 b.rod(0,.622,0,.235,1.082,red,'coat',0,0,true)
 b.rod(0,1.216,0,.274,.423,red,'coat',0,0,true)
 b.rod(0,1.423,0,.302,.054,cream,'coat',0,0,true)
 b.put('globe',0,1.422,0,.58,.194,.58,red,'coat')
 b.box(0,1.229,.285,.341,.089,.052,ink,'metal')
 b.box(0,1.301,.299,.379,.042,.178,red,'coat',0,0,-.177)
 b.box(0,.873,.234,.234,.352,.031,cream,'metal')
 for(let i=0;i<5;i++)b.box(0,.756+.061*i,.256,.157,.023,.013,i===4?red:ash,'paint')
 b.solid(0,.04,.534,.567,1.454,0,'postbox')
 foot(b,0,0,.961,.917)
}
export function gallery(b,{id=0,w=23,seed=9,lod=0}={}){
 const p=galleries[id],r=seeded(931+seed*387),edge=p.k===1?ash:brass
 const tall=p.k===0,H=tall?4.704:p.k===2?3.915:4.257
 const side=seed%2?1:-1,count=w>=29?6:4,split=side>0?count*.5:count*.5-1
 const awning=tall?1.32:p.k===1?1.66:1.079
 const door=2.887,unit=(w-door-.296)/count,x0=-.5*w+.148+split*unit,center=x0+.5*door
 b.box(0,H*.5,-1.407,w,H,.141,p.s,'coat')
 b.box(0,H-.233,-.565,w,.493,1.967,p.s,'coat')
 b.solid(0,-.707,w,1.582,H,0,'gallery')
 if(lod<2){
   entry(b.at(center),p,door,lod)
   let i=0
   for(;i<count;i++)display(b.at(-w*.5+.148+unit*(i+.5)+(i<split?0:door)),p,unit,i,r,lod)
   for(const s of [-1,1]){
     b.box(s*(w*.5-.098),.5*H,-.57,.194,H,1.631,p.t,'metal')
     b.box(s*(w*.5-.075),1.546,.286,.052,2.849,.042,p.l,'lit')
   }
   if(p.k===3)postbox(b.at(center-2.67,0,.959,.28))
   if(p.k===2||p.k===3)planter(b.at(center+2.441,0,.711),{w:1.926,seed,lod})
   if(p.k===2){
     for(let k=0;k<3;k++){
       const g=b.at(center+(k-1)*.88,2.271,.433)
       g.box(0,.019,0,.869,1.051,.018,p.s,'paint',.054*k,.022)
       g.plane(0,.083,.036,.441,.622,0xffffff,print(p,k))
       g.box(0,-.427,.041,.865,.014,.016,p.f,'paint')
     }
   }
   if(!lod){
      for(let j=0;j<28;j++)b.box((j+.5)*w/28-w*.5,H-.461,.092,.033,.137,.89,edge,'metal')
      if(p.k===1||p.k===2){
        for(const k of [-1,1]){
         const x=k*(w*.384)
         for(let j=0;j<7;j++)b.box(x+(j-3)*.099,1.517,.144,.04,3.083,.236,p.k===2?0x99643b:ink,p.k===2?'wood':'metal',.419)
        }
      }
   }
 }else{
   b.box(0,1.562,-.694,w,3.127,1.4,0x385060,'glass')
   b.plane(center,1.712,.039,2.72,.483,0xffffff,plate(p))
   for(let i=0;i<count;i++){
     const x=-w*.5+.148+unit*(i+.5)+(i<split?0:door)
     b.plane(x,1.68,.018,1.423,2.116,cream,print(p,i%3))
     b.box(x+unit*.5,1.582,.044,.175,3.148,.147,p.s,'metal')
   }
   if(p.k===3)b.solid(center-2.659,1,.534,.567,1.454,0,'postbox',.28)
   if(p.k===2||p.k===3)planter(b.at(center+2.441,0,.711),{w:1.926,seed,lod:1})
 }
 b.box(0,3.12,.104,w+.174,.198,1.919,ink,'metal')
 b.box(0,(H+3.047)*.5,-.242,w+.042,H-3.048,1.472,p.s,'coat')
 b.box(0,H-.129,.15,w+.112,.169,1.113,edge,'metal')
 const y=3.277+(H-3.485)*.46
 const x=center+side*.146
 b.box(0,3.091,.786,w+.092,.038,.066,p.l,'lit')
 if(lod!==2){
   const length=1.033*p.name.length
   channelLetters(b,p.name,x,y,.553,length*.819,.653,.079,p.f,{font:p.k===2?'宋体':'Microsoft YaHei',weight:p.k===2?730:900})
   for(const j of [-1,1])b.box(x+j*(length*.5+.757),y,.534,.914,.037,.044,p.mark,glowTube())
 }
 b.plane(w*.284*side,y,.522,3.472,.614,0xffffff,plate(p))
 // Staggered upper blade and a separate glass / slatted cantilever at the entrance.
 const dx=side*(w*.5-.671)
 b.box(dx,H+.564,-.821,.229,2.631,.226,p.s,'metal')
 blade(b,p,dx,H+.667+(seed%3)*.497,-.751,side)
 b.box(center,2.968,awning*.5,door+.979,.176,awning+.349,p.t,'metal')
 b.box(center,2.878,awning+.013,door+.911,.037,.122,p.l,'lit')
 for(const s of [-1,1]){
    b.line([center+s*1.857,H-.072,.323],[center+s*1.636,3.031,awning+.093],.018,silver,'metal')
    b.anchor('light',w*.239*s,2.667,.433,0,{power:s===side?8.622:5.7,color:p.l,reach:5.331,fixture:'canopy'})
 }
 b.anchor('light',center,2.661,1.334,0,{power:12.18,color:p.l,reach:5.96,fixture:'canopy'})
}
export function installHanami(town){
 for(const [x,z,w,id,seed] of [[-82,-159.571,25.74,1,81],[-31,-160.893,23.92,3,16],[31,-160.893,23.92,0,5],[82,-159.571,25.74,2,74],[135,-160.893,31.92,4,271]]){
   const make=lod=>{
     const b=new Build()
     gallery(b.at(x,.062,z,PI),{w,id,seed,lod})
     const length=(x>40?-166.229:-162.981)-z
     b.box(x,-.019,z+.5*length,w+1.173,.161,-length+.211,0xffffff,finish('curb'))
     if(x>40)for(let i=0;i<7;i++)b.box(x,.064,-164.284+i*.051,w+.88,.011,.032,0xdaa84f,'paint')
     return b.finish({name:galleries[id].name})
   }
   town.store(town.cells.add({id:'hanami.'+id,x,y:3,z,radius:w*.5+1.4,base:2,reach:242,high:43,mid:109,make}))
 }
}
