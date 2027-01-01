import {writeText} from '../../../client/locale/index.js'
import {fromAddress} from './choice.js'
import {createCitizen,wardrobe} from './people.js'
import {identity} from './identity.js'
import {createPerson as pilot} from '../index.js'
export {wardrobe}
let preset,series,roster
const forNumber=n=>n===preset?.number?preset.choice:preset?.edits?.has(n)?{...roster,...preset.edits.get(n)}:roster
// Assign the serial once, before density filtering. Taking a different
// route, switching graphic quality or streaming out never rerolls a face.
export function registerCitizens(all){
 preset=typeof location!=='undefined'?fromAddress():null
 series=preset?.choice.series
 roster=series?{series}:undefined
 let index=0
 for(const n of all)if(!n.castId){
    n.citizen=++index
    n.customFit=forNumber(index)
 }
 return index
}
export function pedestrian(n,low){
 const {role,style,seed}=n
 if(n.castId&&!n.guest)return pilot({castId:n.castId,role,style,seed,low:false})
 const number=n.guest||n.citizen||(50000+Math.abs(seed|0))
 if(n.regional)n.customFit=forNumber(number)
 const d=n.screenRange??n.distance
 const lod=low?(d>22?2:1):d<7.17?0:d>22?2:1
 return createCitizen({number,lod,role,seed,style,street:true,choice:n.customFit})
}
export function visitorRail(game,meet){
 const {el,guests}=meet
 const name=el.querySelector('span')
 const sw=document.createElement('div')
 sw.className='pair-menu'
 sw.innerHTML=`<button class="next-pair" title="换一对市民  F7">换一组</button><button id="original-visit" hidden>回到母版</button>`
 el.insertBefore(sw,el.querySelector('button'))
 const next=sw.querySelector('.next-pair'),reset=sw.querySelector('#original-visit')
 let serial=0
 function pair(first,choice){
   if(!meet.active)return
   if(meet.t>=0)meet.tour()
   serial=first>0?(first-1)%1000+1:0
   const ids=[serial,serial%1000+1]
   for(let i=0;i<guests.length;i++){
      const n=guests[i]
      n.guest=serial?ids[i]:0
      n.customFit=!serial?undefined:choice&&i===0?choice:forNumber(ids[i])
      game.people.refreshCast(n)
   }
   writeText(name,serial?identity(ids[0]).tag+' · 青岚 · '+identity(ids[1]).tag:'晓棠 · 青岚 · 屿川')
   reset.hidden=!serial&&!preset
   writeText(reset,serial?'回到母版':'查看选定')
   next.blur();reset.blur()
 }
 function advance(){pair(serial<999?serial+2-(serial===0?1:0):0)}
 next.onclick=advance
 reset.onclick=()=>pair(serial?0:preset?.number||0)
 window.addEventListener('keydown',ev=>{
   if(ev.code==='F7'&&meet.active&&!ev.repeat){
      ev.preventDefault();ev.stopImmediatePropagation();advance()
   }
 },true)
 const applyLook=()=>{if(preset)pair(preset.number,preset.choice)}
 if(meet.active)applyLook()
 return {series,pair,advance,applyLook,requested:!!preset,get serial(){return serial},status:wardrobe.status}
}
