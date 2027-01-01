import {arrivalLane} from './arrival.js'
import {drawing} from '../plan.js'
import {streetFrame} from '../../shops/avenue/sidewalk.js'
// Start with short commuter walks. Add stationary groups separately, so
// standing figures never occupy the crossing fans or the accessible strip.
export function readers(add){
 const road=streetFrame(drawing.ways.find(w=>w.id==='R034'))
 let seq=0
 const along=(from,to,off,extra,mode='stroll')=>{
    const path=[]
    const n=Math.ceil(Math.abs(from-to)/4.9)
    for(let j=0;j<2;j++)for(let k=0;k<=n;k++){
       const q=road.at(road.locate(j?to-(to-from)*k/n:from+(to-from)*k/n),off+j*extra)
       path.push([q.x,q.z])
    }
    run(path,mode)
 }
 function run(path,mode='day',index){
    const n=add(path,mode==='rush'?'courier':mode==='carry'?'passenger':'commuter',mode,9387+seq,
      index??((5*seq+1)%path.length))
    n.path='杏花里 · 街坊'
    if(seq<2)n.arrivalLane=arrivalLane
    if(path.every(([x,z])=>x>445&&x<469&&z>-49&&z<-24))n.sheltered=true
    seq++
 }
 // Local loops on both banks of the side street. Corridor knots at every
 // active display keep a returning citizen on their side of the lane.
 run([[441.436,-26.087],[441.585,-32.622],[441.359,-37.13],[441.398,-43.137],[441.399,-48.273],[442.197,-48.517],[442.282,-43.513],[442.232,-39.26],[442.297,-35.227],[442.17,-30.627],[442.25,-26.16]],'stroll',7)
 run([[441.474,-36.592],[441.61,-31.355],[441.458,-24.151],[442.19,-24.235],[442.207,-32.343],[442.171,-36.057],[442.136,-41.141],[442.179,-46.283],[442.132,-49.12],[441.37,-49.222],[441.631,-43.432]],'carry',10)
 run([[431.731,-26.853],[431.859,-32.028],[431.627,-39.452],[431.875,-44.558],[431.671,-50.886],[432.594,-51.117],[432.818,-43.714],[432.553,-38.126],[432.67,-33.17],[432.73,-26.872]],'day',3)
 run([[442.203,-41.11],[442.153,-45.75],[442.35,-50.76],[446.041,-51.477],[455.223,-51.444],[462.229,-51.19],[465.62,-51.293],[465.56,-51.967],[453.84,-52.054],[448.5,-52.044],[441.747,-51.922],[441.51,-46.12],[441.457,-41.129]],'day',4)
 along(334,362,6.479,.54)
 along(340,367,-6.85,-.769,'day')
 along(369,398,6.672,.672,'carry')
 along(373,392,-7.271,-.651)
 along(401,425,6.517,.722,'day')
 along(444,470,-6.409,-.534)
 along(489,524,-6.346,-.659,'day')
 along(536,565,-6.891,-.729,'carry')
 along(497,544,6.67,.599)
 along(558,568,6.534,.691,'day')
 run([[450.811,-45.571],[451.176,-41.485],[452.6,-38.442],[452.78,-35.419],[451.923,-35.753],[450.339,-41.203],[449.971,-45.149]],'stroll')
 const stand=(x,z,yaw,idle='idle',extra={})=>{
   const n=add([[x,z,.014,yaw]],extra.role||'passenger','day',9620+seq++,0,!!extra.fixed)
   n.path='杏花里 · 店前';n.idle=idle
   if(x>445&&x<469&&z>-49&&z<-24)n.sheltered=true
   if(idle==='sip')Object.assign(n,{prop:'cup',holdCup:true})
   Object.assign(n,extra)
 }
 stand(442.886,-39.775,1.588,'idle')
 stand(443.587,-34.653,-.09,'sip',{idle:'sit',seatHeight:.462,fixed:true})
 stand(440.102,-35.883,1.627,'sit',{seatHeight:.474,fixed:true})
 stand(442.598,-28.536,2.518,'phone')
 stand(430.608,-37.176,-1.438)
 stand(430.48,-42.239,-1.769,'phone')
 stand(449.172,-50.187,2.922)
 stand(458.178,-51.117,.224)
 stand(457.344,-62.621,3.161,'sit',{seatHeight:.473,fixed:true})
 stand(448.133,-65.571,-2.947,'sip')
 stand(467.427,-65.824,2.852,'phone')
 stand(478.829,-50.167,.27,'idle')
 stand(484.172,-50.127,.061,'phone')
 stand(465.951,-35.927,-1.558,'wipe',{role:'clerk',fixed:true,vendor:'books'})
 stand(462.846,-36.752,1.352,'idle')
 stand(450.527,-32.479,0,'sit',{seatHeight:.486,fixed:true})
 stand(447.804,-40.655,1.445,'phone')
 stand(457.471,-26.854,3.132,'idle')
 stand(463.79,-39.31,1.369,'phone')
 stand(349.788,-56.622,3.264,'sit',{seatHeight:.469,fixed:true})
 stand(358.387,-65.426,2.944,'sip')
 stand(342.188,-62.821,1.722,'talk')
 stand(343.612,-62.688,-1.647,'talk')
 stand(379.884,-42.472,.182,'phone')
 stand(387.77,-48.287,.315,'phone')
 stand(412.281,-53.162,.023,'sit',{seatHeight:.466,fixed:true})
 stand(413.675,-48.325,-.141,'sip')
 stand(420.995,-69.386,-.071,'sit',{seatHeight:.476,fixed:true})
 stand(419.331,-67.52,.21,'talk')
 stand(419.524,-66.058,3.22,'talk')
 stand(549.132,-60.092,3.162,'phone')
 stand(556.77,-60.732,3.211)
}
