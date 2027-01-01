import {windRose} from './drift-compass.js'
import {cliffDeck} from './fir-deck.js'
import {outcrop} from './outcrop.js'
import {Build,PI,TAU,drawOnce,decalText} from '../library/kit.js'
import {finish} from '../pipeline/finish.js'
import {riverTerrace} from './sky-terrace.js'
import {roof,pierView,wingDeck,lifts,watchPoints,ledges,installDecks} from './decks.js'
import {extent,hypot,sin,cos,mountain} from './region.js'
const black=0x192c3c,steel=0x879ca4,ivory=0xf6e8ce,teal=0x5ef1da
function identify(p,lift,wide){
 return drawOnce('tower-sign-'+p.id,1024,208,(g,w,h)=>{
   g.fillStyle='#112d3d';g.fillRect(0,0,w,h)
   g.fillStyle='#f6bd62';g.fillRect(17,18,226,170)
   decalText(g,wide?'↑':'↓',124,101,142,'#142c40',202,900)
   decalText(g,wide?lift.deck.title:lift.entry.short,623,77,86,'#fdf9e6',634,900)
   decalText(g,wide?lift.deck.y+' M     /     SKY DECK':'G     /     SOUTH PLAZA',620,155,34,'#86e5ec',651,740,'Arial')
 })
}
function gate(b,p,lift){
 const t=b.at(p.x,p.y,p.z-1.988,0)
 const wide=p===lift.entry
 t.box(0,2.308,-1.773,6.672,4.72,3.523,black,'ribs')
 t.box(0,2.047,-.011,3.812,4.038,.112,steel,'metal')
 for(const j of [-1,1]){
    t.box(j*.727,1.581,.027,1.407,3.163,.094,0x476072,'metal')
    t.box(j*.124,1.585,.081,.024,2.77,.027,teal,'lit')
    t.box(j*1.622,1.819,.073,.108,3.643,.118,ivory,'neon')
    t.box(j*3.211,2.321,.051,.18,4.598,.253,0x7f9aa3,'metal')
 }
 t.box(0,4.515,-.871,8.13,.409,6.487,0x778fa1,'coat')
 t.box(0,4.288,1.836,7.694,.068,.272,0xecf9ff,'lit')
 t.plane(0,3.789,.155,3.664,.692,0xffffff,identify(p,lift,wide))
 t.solid(0,-1.779,6.773,3.81,4.733,0,'metro.lift')
 b.anchor('metro',p.x,p.y,p.z,0,{action:'ascend',booth:lifts.indexOf(lift),top:!wide,title:wide?'直达 '+lift.deck.y+' 米 · '+lift.deck.title:'下楼 · '+lift.entry.short})
}
function balcony(b,q){
 const top=q===roof||q===pierView,R=q.r,n=top?72:48,t=b.at(q.x,q.y,q.z,q.yaw)
 if(q===wingDeck){
    riverTerrace(t,R,q.span)
    const view=watchPoints.find(v=>v.id===q.id)
    b.anchor('metro',view.x,view.y,view.z,q.yaw,{action:'look',title:'远眺星港 · 滚轮变焦',sky:true,pitch:view.pitch,fov:51})
    return
 }
 const wild=q.id==='western'
 if(wild)outcrop(t,q)
 if(!top&&!wild){
    cliffDeck(t,R);windRose(t,q.yaw)
    t.rod(0,-.94,0,R+1.061,1.877,0x73828b,'metal',0,0,true)
    t.rod(0,-.218,0,R+1.142,.114,0xffdda1,'lit',0,0,true)
    t.rod(0,-37.441,0,R-.7,74.32,0x626875,'concrete',0,0,true)
    for(const s of [-1,1])t.box(s*(R-.42),-1.026,0,.608,1.83,.817,black,'metal')
 }
 // The roof slab is structural, the visible topping shares the same level.
 if(top)t.rod(0,-.064,0,R+.452,.127,0x758897,q===pierView?'metal':'stone',0,0,true)
 const rim=(i,r,y)=>[sin(i*TAU/n)*r,y,cos(i*TAU/n)*r]
 for(let i=0;i<n;i++){
   const alpha=(i+.5)*TAU/n,len=2*R*Math.sin(Math.PI/n),z=R*cos(PI/n)
   const a=t.at(z*sin(alpha),0,z*cos(alpha),alpha)
   if(!wild&&(!top||i%2===0))a.anchor('light',0,.887,-.189,PI,{fixture:'showcase',color:q===pierView?0xffb565:top?0x5fdfdb:0xffbb79,reach:3.475,width:len*.937,height:.051,power:top?.173:.233})
   if(!top&&Math.abs(alpha-PI)<.157)continue
   if(!wild){
   for(const [r,y,d,color,mat] of [[R-.1,.067,.059,steel,'metal'],[R-.093,.999,.038,top?ivory:0x604534,'metal'],[R-.057,.918,.013,q===pierView?0xffb15f:top?teal:0xffc36f,'lit'],[R-1.197,.009,.013,0xf3d6ad,'paint'],[R-1.314,.01,.016,steel,'paint']]){
     if(top||mat!=='paint')t.line(rim(i,r,y),rim(i+1,r,y),d,color,mat,true)
   }

   for(let j=0;j<2;j++){
     const [x,y,z]=rim(i+j*.5,R-.084,.483)
     t.rod(x,y,z,.025,1.03,steel,'metal')
   }
   if(!top)t.line(rim(i,R-.1,.422),rim(i+1,R-.1,.422),.012,steel,'metal')
   }
   a.solid(0,-.028,len+.063,.151,2.604,0,'skyline.rail')
   a.boxes.at(-1).mask=5
 }
 const view=watchPoints.find(v=>v.id===q.id)
 b.anchor('metro',view.x,view.y,view.z,q.yaw,{action:'look',title:'远眺全城 · 滚轮变焦',sky:true,pitch:view.pitch,fov:q===pierView?45:top?49:34})
}
export function structures(town,plan){
 installDecks(plan.roads)
 for(const q of plan.sites){
   const h=q.name==='云汐之巅'?598:q.style==='beacon'?155:q.h
   town.contacts.push({x:q.x,z:q.z,y:q.y-2,w:q.w+.17,d:q.d+.17,h:h+2,yaw:q.yaw,id:'metro.tower'})
 }
 for(const p of ledges){
    const b=new Build()
    balcony(b,p)
    const lift=lifts.find(a=>a.deck===p)
    if(lift)gate(b,lift.exit,lift)
    town.store(town.cells.static(b.finish({name:p.title}),{x:p.x,y:p.y,z:p.z,radius:54,reach:p===wingDeck?3850:816}))
 }
 for(const lift of lifts){
   const b=new Build(),p=lift.entry;gate(b,p,lift)
   town.fixed(p.x,p.z,21,b.finish({name:p.title}),371)
 }
}
