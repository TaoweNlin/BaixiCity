// The native raid journal and its instance keys stay compatible with TPS 10.
// Attach a validated kit to portable exports. A bare TPS 10 record is also valid.
import {createCampaign} from '@arcforge2/gameplay'
import {fileKey,loadoutFor} from './mission.js'
export const choiceKey=fileKey+'.kit'

export function portArchive(storage,game,state){
 const available=()=>state.mode==='off'
 function inspect(raw){
   if(!available())throw Error('Finish the deployment before importing')
   const envelope=JSON.parse(raw)
   if(envelope.id!==fileKey)throw Error('Expected an Outer Harbor file')
   const slot=createCampaign(game.catalog)
   try{
      slot.importData(raw)
      const kit=envelope.kit
      if(kit!=null){
         const pair=loadoutFor(kit.pair)
         if(![0,1].includes(kit.difficulty)||!Array.isArray(kit.pair)||kit.pair.length!==2||pair[0]!==kit.pair[0]||pair[1]!==kit.pair[1])throw Error('Invalid equipment')
      }
      return {kit,points:slot.points,checkpoint:slot.checkpoint}
   }finally{slot.dispose()}
 }
 function read(raw){
   const {kit}=inspect(raw)
   // Only update the sidecars after the engine has validated and committed.
   game.importData(raw)
   if(kit){
      state.weapons=loadoutFor(kit.pair)
      state.difficulty=kit.difficulty
      state.slot=0
      try{storage?.setItem(choiceKey,JSON.stringify({pair:state.weapons.slice(0,2),difficulty:state.difficulty}))}catch{}
   }
   // Never carry deaths from a different file with a matching instance ID.
   try{
     const key=fileKey+'.attempt'
     if(game.run)storage?.setItem(key,JSON.stringify({instance:game.run.instance,deaths:game.run.metrics.revives||0}))
     else storage?.removeItem(key)
   }catch{}
 }
 function write(){
    if(!available())throw Error('Cannot export mid-action')
    const src=JSON.parse(game.exportData())
    return JSON.stringify({...src,kit:{difficulty:state.difficulty,pair:state.weapons.slice(0,2)}})
 }
 return {inspect,read,write}
}
