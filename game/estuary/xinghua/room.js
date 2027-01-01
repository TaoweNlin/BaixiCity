import {orrery,registerScreen} from '../../shops/avenue/mobile.js'
import {offlineLayer} from '../../pipeline/offline.js'
import {finishSteps} from '../../pipeline/approach.js'
import {paperTheatre} from '../../shops/avenue/paper.js'
import {endWalls,crossSign,readingDesk} from '../../shops/avenue/reading.js'
import {Build,PI,atPoint} from '../../library/kit.js'
import {Skin} from '../shell.js'
import {finish} from '../../pipeline/finish.js'
import {shelving,newReleases,edition} from '../../shops/avenue/editions.js'
import {lightbox} from '../../shops/avenue/fixtures.js'
import {flowers} from '../../shops/avenue/wares.js'
import {label} from '../../shops/avenue/print.js'
import {bench} from '../../library/street.js'
const green=0x133c3e,oak=0x994c2a,honey=0xdd9251,brass=0xd49950,warm=0xffe7ad,black=0x1a3035
function lamp(b,height=2.82){
 const d=4.222-height
 b.rod(0,height+d*.5,0,.014,d,black,'metal')
 b.rod(0,height+.112,0,.072,.186,brass,'brass')
 b.rod(0,height,0,.262,.124,green,'coat',0,0,true)
 b.rod(0,height-.062,0,.266,.021,brass,'brass',0,0,true)
 b.put('ball',0,height-.102,0,.39,.189,.39,warm,'lit')
}
export function shopfit(b,p,lod){
 const base=new Skin(),ceiling=new Skin()
 base.lid(p.ring,.037)
 ceiling.lid(p.ring,4.217,[],true)
 base.put(b,0xeee2d6,finish('quay'))
 ceiling.put(b,0xe5c6ad,'canvas')
 for(let i=0;i<6;i++){
   const z=-46.22+3.833*i
   b.box(456,4.051,z,i===0?18:20.2,.216,.217,oak,'wood')
   b.box(456,3.929,z,i===0?17.9:20.1,.037,.112,warm,'lit')
   for(let j=0;j<4;j++){
      const x=448.6+j*5.086
      if(i===5&&j===0)continue
      lamp(b.at(x,0,z),3.034)
   }
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   b.anchor('light',448.69+i*5.333,3.177,-45.62+j*8,0,{fixture:'canopy',power:23.81,reach:8.29,color:i%3===1?0xffd49b:0xffe5bf,width:2.01})
 }
 for(const e of p.edges){
    if(e.shop||e.L<3.2)continue
    const q=e.local(b).at(0,.037,-.54,PI)
    shelving(q,{w:e.L-.312,height:3.126,start:.304,wood:oak,seed:e.i*12,lod})
    q.solid(0,0,e.L-.326,.622,3.241,0,'bookcase')
    q.box(0,3.249,0,e.L-.21,.204,.612,green,'paint')
    q.box(0,3.358,0,e.L-.19,.044,.669,brass,'brass')
    q.box(0,3.77,-.24,e.L-.122,.797,.271,0x6b3e29,'wood')
    q.box(0,4.044,-.029,e.L-.092,.094,.752,oak,'wood')
    q.box(0,3.449,-.055,e.L-.23,.022,.364,warm,'lit')
    const n=Math.ceil(e.L/1.35)
    for(let i=1;i<n;i++)q.box(e.L*(i/n-.5),3.701,-.028,.04,.634,.174,honey,'wood')
 }
 for(const [x,z,yaw]of [[461.79,-42.194,PI*.5],[450.57,-34.391,0],[457.652,-28,-.075],[463.42,-28.22,-.075]]){
    const q=b.at(x,.042,z,yaw)
    for(let s of [-1,1])shelving(q.at(0,0,.199*s,s===1?0:PI),{w:3.488,height:1.88,start:.24,seed:Math.round(x*2)+s,lod})
    q.box(0,1.961,0,3.596,.117,1.068,honey,'wood')
    q.solid(0,0,3.614,1.012,2.031,0,'bookcase')
    if(!lod)for(let i=-2;i<=2;i++)edition(q,Math.round(x)+i,i*.544,2.237,.04,.425,-.121)
 }
 endWalls(b,p,lod)
 readingDesk(b.at(450.521,.041,-31.53,0),17,lod)
 readingDesk(b.at(461.291,.041,-31.306,PI),25,lod)
 const counter=b.at(464.73,.041,-35.8,-PI/2)
 counter.box(0,.517,0,5.715,1.03,.967,green,'paint')
 counter.box(0,1.019,0,5.897,.093,1.139,honey,'wood')
 counter.box(0,.084,0,5.82,.063,1.021,brass,'brass')
 registerScreen(counter)
 label(counter,p,'band',0,.564,.491,2.727,.473)
 counter.solid(0,0,5.941,1.147,1.463,0,'books.counter')
 if(!lod){
    flowers(counter.at(-2.352,1.069,0),45,0,1.16)
    for(let i=0;i<4;i++)edition(counter,i,.977,1.092+i*.047,.022,.39,-PI*.5,.014*i)
 }
 const lounge=b.at(450,.041,-41.54,PI*.5)
 newReleases(lounge,7,lod)
 bench(b.at(450.521,.04,-32.498,0),{shade:1,interact:false})
 bench(b.at(461.291,.04,-30.226,PI),{shade:0})
 const seat=b.points.at(-1)
 seat.approach=atPoint(seat.x,0,seat.z,seat.yaw,{x:1.489,z:.407,yaw:-PI/2})
 seat.seatHeight=.46
 seat.title='坐在阅览席'
 for(const [x,z]of [[464.37,-44.922],[447.135,-32.551],[452.25,-46.93],[463.071,-30.241]]){
    const q=b.at(x,.04,z)
    q.rod(0,.251,0,.269,.497,0xefe2be,'ceramic')
    q.solid(0,0,.547,.547,.979,0,'flower')
    if(!lod)flowers(q.at(0,.418,0),Math.round(x+z),0,1.95)
 }
 for(const [x,z,yaw,id]of [[448.43,-38.181,0,6],[459.23,-33.68,PI*.5,8],[454.527,-46.083,PI,11],[462.73,-35.8,PI*.5,7],[447.586,-43.13,-PI*.5,10]]){
    crossSign(b.at(x,3.117,z,yaw),id,1.891)
 }
 const red=b.at(456.078,.04,-37.113,0)
 orrery(red,lod)
 red.rod(0,.003,0,2.583,.009,0x8c3838,'canvas',0,0,true)
 red.put('ring',0,.012,0,4.775,4.775,.11,brass,'brass',PI/2)
 red.rod(0,.527,0,1.413,1.018,green,'wood',0,0,true)
 red.rod(0,1.039,0,1.546,.115,honey,'wood',0,0,true)
 red.rod(0,.967,0,1.46,.049,brass,'brass',0,0,true)
 for(let i=-4;i<=4;i++){
    const h=1.507,x=i*h*2/9
    red.solid(x,0,h*2/9+.007,Math.sqrt(h*h-x*x)*2,1.224,0,'book.tables')
 }
 for(let i=0;i<10;i++)edition(red.at(0,1.112,0,i*PI/5),i,0,.153,1.364,.301,-.23)
 for(const a of [.78,2.368,3.93,5.49]){
   const q=red.at(0,0,0,a)
   q.box(0,1.994,4.115,.226,3.981,.226,honey,'wood')
   q.box(0,.437,4.115,.34,.874,.34,green,'paint')
   q.solid(0,4.115,.336,.333,3.931,0,'post')
   lightbox(q.at(0,0,4.115,PI),p,0,1.872,.165,.69,1.187,lod)
 }
}
export function readingRoom(town,p){
 paperTheatre(town,{x:456.078,y:1.137,z:-37.113})
 const make=lod=>{
   const page=offlineLayer('harumi.reading',lod,p.h,p)
   if(page){
      const restored=finishSteps(page)
      if(restored)return restored
   }
   const b=new Build();shopfit(b,p,lod)
   const model=b.finish({name:'晴海书房 · 阅览室 / '+lod})
   model.root.afSurvey=true
   return model
 }
 town.store(town.cells.add({x:456,y:2.26,z:-36,radius:18.7,id:'harumi.reading',high:29,mid:83,reach:113,base:1,make}))
}
