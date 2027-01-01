// Oversized enamel emblems, real folded leaves and an orbital dial.
import * as T from 'three'
import {evening} from '../../pipeline/sky-state.js'
import {Build,PI,TAU,drawOnce} from '../../library/kit.js'
import {orcaSculpture,croissantSculpture} from '../blocks/mascot.js'
import {board,screenInk} from '../blocks/screens.js'
import {channelLetters,glowTube} from '../../library/letters.js'
import {brush,typeset,label} from './print.js'
import {plush} from './wares.js'
const gold=0xf6ba5f,chrome=0x9d7140,white=0xffe8be,green=0x13383d,sea=0x137e83,steel=0x223140
function relief(fn,thickness=.132,bevel=.026){
 const s=new T.Shape()
 fn(s);s.closePath()
 const g=new T.ExtrudeGeometry(s,{depth:thickness,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:17})
 g.afRigid=true
 return g
}
const sparkle=relief(s=>{
 s.moveTo(0,1)
 for(let i=1;i<8;i++){
   const r=i%2===1?.223:1
   s.lineTo(r*Math.sin(i*PI/4),r*Math.cos(i*PI/4))
 }
},.131,.016)
const moon=relief(s=>{
 s.moveTo(.513,.858);s.bezierCurveTo(-1.055,1.501,-1.623,-.884,-.12,-1.002)
 s.bezierCurveTo(.391,-1.128,.942,-.694,.98,-.166)
 s.bezierCurveTo(.248,-1.059,-.884,.308,.513,.858)
})
const wing=relief(s=>{
 s.moveTo(.016,0);s.bezierCurveTo(.24,.167,.567,.211,1,.141)
 s.lineTo(.976,.538);s.bezierCurveTo(.678,.65,.287,.583,.018,.305)
},.122,.011)
const leaf=relief(s=>{
 s.moveTo(.014,.052);s.quadraticCurveTo(.369,.526,.882,.668)
 s.lineTo(.841,.418);s.quadraticCurveTo(.347,.415,.014,.052)
},.081,.004)
const hoop=new T.TorusGeometry(1,.025,7,68)
const globe=new T.CircleGeometry(1,72)
const dial=()=>{
 if(!typeset())return null
 return drawOnce('晴海书房 · 星轨时计',768,768,c=>{
   const {rect,line,dot,ring,star,text,gradient}=brush(c)
   rect(0,0,768,768,gradient(0,768,'#0c2a43','#145761','#122839'))
   c.translate(384,384)
   for(const [r,w] of [[378,8],[366,2],[281,1],[151,2],[137,2]])ring(0,0,r,'#efc780',w)
   for(let j=0;j<60;j++){
      const h=j%5===0
      c.save();c.rotate(j*TAU/60)
      line(0,-359,0,h?-322:-346,h?'#ffe6ae':'#a88b56',h?8:3)
      if(h)dot(0,-302,6,'#e5a655')
      c.restore()
   }
   for(let i=0;i<12;i++){
      const a=i*TAU/12
      text(String(i||12),237*Math.sin(a),-237*Math.cos(a),i%3?40:68,'#ffe3a2',86,'Georgia')
   }
   star(-66,6,17,'#ffe2b5');star(66,6,17,'#ffe2b5')
   text('H A R U M I',0,-77,27,'#f3d58c',177,'Georgia')
   text('白 汐 市',0,81,27,'#ffe6ae',137,'SimSun')
 },{bright:.822})
}
export function readingClock(town,at){
 const b=new Build(),q=b.at(...at)
 q.rod(0,0,.192,1.897,.642,green,'paint',PI/2,0,true)
 q.rod(0,0,.53,1.742,.109,chrome,'brass',PI/2,0,true)
 const clock=dial()
 if(clock)q.put(globe,0,0,.606,1.687,1.687,1,0xffffff,clock)
 q.put(hoop,0,0,.627,1.789,1.789,.984,gold,glowTube())
 q.put(hoop,0,0,.438,2.101,2.101,1.206,chrome,'brass')
 for(let j=0;j<12;j++){
    const a=j*PI/6
    q.rod(Math.sin(a)*2.101,Math.cos(a)*2.101,.429,.071,.148,gold,'brass',PI/2)
    if(j%3)q.line([1.79*Math.sin(a),1.79*Math.cos(a),.469],[2.101*Math.sin(a),2.101*Math.cos(a),.428],.033,chrome,'metal')
 }
 for(const k of [-1,1]){
    q.line([k*1.191,1.344,-.831],[k*1.191,1.344,.473],.074,steel,'metal')
    q.line([k*.718,-1.494,-.398],[k*.718,-1.494,.489],.091,steel,'metal')
    q.line([0,-2.656,.378],[k*1.016,-1.68,.353],.097,chrome,'brass')
    for(let j=0;j<3;j++){
       q.put(wing,0,-2.999+j*.091,.221+j*.123,2.281,1.369,1,j===2?white:j===1?gold:green,j===2?'paint':'brass',0,k===1?0:PI)
       q.put(leaf,0,-2.516+j*.109,.419-j*.127,2.272,.983+j*.323,1,j===0?white:gold,'brass',0,k===1?0:PI)
    }
    q.put(sparkle,k*2.017,.688,.531,.17,.283,.54,gold,glowTube())
    q.put(sparkle,k*1.933,-.893,.522,.114,.156,.84,white,'lit')
 }
 q.put(moon,.031,2.342,.345,.837,.837,.997,gold,'brass',0,0,-.29)
 q.put(sparkle,.334,2.537,.691,.192,.247,.62,white,glowTube())
 q.rod(0,0,.823,.124,.441,gold,'metal',PI/2,0,true)
 const art=b.finish({name:'晴海钟 · 书页'}),hands=[]
 for(const [length,width,tint,z] of [[.944,.089,white,.685],[1.285,.061,gold,.761],[1.502,.017,0xf66549,.859]]){
    const t=new Build()
    t.box(0,length*.5-.122,0,width,length+.178,.049,tint,'lit')
    t.put(sparkle,0,length,0,width*1.21,.131,.375,tint,'lit')
    t.put('ring',0,-.194,0,.13,.13,.315,tint,'brass')
    const a=t.finish({name:'指针'}).root
    const hub=new T.Group();hub.add(a);hands.push(a);q.attach(hub,0,0,z)
 }
 town.cells.static(art,{x:at[0],z:at[2],y:at[1],radius:5.362,reach:349,
    run:(_,dt,clock,actor,night)=>{
       const mins=evening.value>.5?1068:night>.5?1152+clock*.15625:926+clock*.15625
       hands[0].rotation.z=-TAU*(mins/720)
       hands[1].rotation.z=-TAU*(mins/60)
       hands[2].rotation.z=-TAU*mins
    }})
}
function signBar(q,p,w,h,lod,colour=gold){
 const {base,structure}=p.brand
 q.box(0,0,0,w,h,.294,base,'paint')
 for(let s of [-1,1]){
    q.box(0,s*h*.5,.144,w+.048,.055,.099,colour,'brass')
    q.box(s*w*.5,0,.149,.064,h,.098,structure,'paint')
 }
 if(lod!==2&&typeset())channelLetters(q,p.brand.en,0,0,.199,w*.872,h*.628,.153,colour,{font:'Arial Black'})
}
export function weeklyScreen(){
 return drawOnce('海角电玩港 · 周赛',1536,544,(g,W,H)=>{
          const {dot,star,rect,ring,path,text,gradient}=brush(g)
          rect(0,0,W,H,gradient(0,H,'#2f2045','#4339a2','#184697'))
          for(let j=0;j<48;j++)star(26+(j*291)%1470,35+Math.sin(j*78)*196+236,j%2?8:14,j%3?'#9edfff':'#ffe674')
          g.save();g.translate(368,248);g.rotate(-.3)
          ring(0,0,169,'#ff677c',34);ring(0,0,129,'#4dffff',7)
          path('#73ffff','M-196 37 Q-163 -101 -80 -96 L65 -93 Q173 -99 198 60 L224 117 C241 210 145 203 96 117 L-87 118 C-146 212 -241 181 -221 114Z')
          dot(86,37,31,'#f35267');dot(132,-15,25,'#ffca60');rect(-154,5,109,32,'#113466');rect(-115,-36,32,109,'#113466')
          g.restore()
          rect(602,108,368,65,'#ff5c65')
          text('今 周 挑 战   /   VS',786,141,41,'#fdf4df',345)
          text('海角电玩港',1013,288,149,'#ffffff',829)
          text('W H A L E   P O R T    ×    2   P L A Y E R S',1018,410,41,'#87fbff',809,'Arial Black')
          for(let i=0;i<2;i++)rect(22,i?511:24,1492,7,'#ffdd70')
 })
}
function marqueeScreen(q,key,x,y,z,w,h,lod){
 q.box(x,y,z,w+.177,h+.201,.238,steel,'metal')
 if(typeset()&&lod!==2){
    const proof=q.root?.afWorld?.screen
    if(key==='play')q.plane(x,y,z+.127,w,h,0xffffff,weeklyScreen())
    else if(proof)q.plane(x,y,z+.127,w,h,screenInk(key,.678,true),proof)
    else board(q,key,x,y,z+.127,w,h,.678,true)
 }
 for(let s of [-1,1])q.box(x,y+s*h*.502,z+.128,w+.068,.059,.064,0x8cecfa,'lit')
}
function cinema(q,p,w,lod){
 const z=1.613
 q.box(0,3.989,z*.5,w,.628,z,0x641e30,'coat')
 q.box(0,4.141,z,w,.728,.131,0x191e32,'paint')
 if(typeset()&&lod!==2)channelLetters(q,p.name,0,4.151,z+.149,Math.min(w*.781,5.163),.556,.135,warmCream)
 for(const s of [-1,1]){
    q.box(0,4.127+s*.391,z,w,.091,.219,gold,'brass')
    if(lod===0)for(let i=0;i<Math.floor(w/.239);i++){
       q.put('ball',i*.239-w*.5+.098,4.127+s*.394,z+.113,.069,.071,.052,0xffed96,'lit')
    }
 }
}
const warmCream=0xffe6bc
export function accent(b,p,lod){
 const {trade}=p.brand
 if(trade==='games'){
   const front=p.edges.find(e=>e.dir==='N'&&e.L>15)
   if(!front)return
   const q=front.local(b),w=front.L
   marqueeScreen(q,'play',0,7.847,.615,w-.448,5.832,lod)
   const u=q.at(-2,13.853,1.06,.044)
   u.xf.scale(new T.Vector3(1.56,1.51,1.25))
   orcaSculpture(u,lod)
   signBar(q.at(0,18.29,.463),p,w*.811,2.017,lod,0x70fde8)
   const west=p.main.local(b)
   for(let i=-1;i<2;i++)marqueeScreen(west,['drop','race','orca'][i+1],i*12.733,11.528,.539,9.638,12.212,lod)
 }else if(trade==='bakery'){
   const q=p.main.local(b)
   q.box(0,6.837,.233,7.86,3.711,.566,0x1b4f46,'paint')
   const a=q.at(.092,6.816,.723)
   a.xf.scale(new T.Vector3(1.23,1.097,1.23));croissantSculpture(a,lod)
   for(const k of [-1,1])marqueeScreen(q,k>0?'bread':'cake',k*3.273,6.752,.57,1.19,2.12,lod)
 }else if(trade==='toy'){
   const q=p.main.local(b)
   const a=q.at(0,4.737,.522)
   a.box(0,0,0,4.411,.253,2.743,p.brand.base,'paint')
   a.box(0,.121,1.347,4.411,.041,.044,gold,'lit')
   plush(a.at(0,.128,.491),0x88caca,7.08)
   for(let s of [-1,1]){
     a.put(sparkle,1.338*s,2.124+s*.442,.985,.233,.357,.49,0xffcb56,'lit')
     a.put(sparkle,1.562*s,2.517+s*.388,.989,.088,.121,.311,0xfff9c9,'lit')
   }
 }else if(trade==='screen'||trade==='theatre'){
    for(let e of p.edges.filter(q=>q.door))cinema(e.local(b),p,e.L-.027,lod)
 }else if(trade==='hotel'){
    const a=p.main.local(b)
    signBar(a.at(0,p.height-.811,.443),p,12.241,1.385,lod)
 }else if(trade==='records'){
    const q=p.main.local(b)
    q.rod(0,9.384,.549,2.63,.417,0x15152c,'coat',PI/2,0,true)
    for(let j=0;j<12;j++)q.put(hoop,0,9.384,.776,1.17+j*.116,1.17+j*.116,.411,j===11?0xff5329:0x383345,j===11?'lit':'coat')
    label(q,p,'button',0,9.384,.802,2.631,2.631)
    q.line([2.518,11.407,.767],[1.8,9.093,.839],.076,gold,'metal')
    q.box(1.632,8.88,.844,.363,.491,.127,white,'coat',0,-.457)
 }else if(trade==='craft'){
    const q=p.main.local(b)
    signBar(q.at(1.371,7.467,.417),p,8.285,1.412,lod,0xffca69)
 }
}
