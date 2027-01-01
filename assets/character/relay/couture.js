import {sewLining} from './couture-lining.js'
import {fitJacket,jacketTrim,jacketDetails} from './couture-jacket.js'
import {fitSleeves,fitSleeveLamps} from './couture-sleeves.js'
import {fitRelayShorts,shortsDetails,shortsLamps} from './couture-shorts.js'

// Alter only geometry cloned by the relay wardrobe. No shared body,
// heritage outfit or background pedestrian buffer is written here.
export function couture(g,i,kind){
  if(kind==='led'){shortsLamps(g,i);fitSleeveLamps(g,i)}
  if(kind!=='paint')jacketTrim(g,i,kind)
  if(kind==='paint'&&i===10730)fitJacket(g)
  if(kind==='paint'&&i===22130)fitSleeves(g)
  if(kind==='paint'&&i===27384)fitRelayShorts(g)
}
export function coutureDetails(cut,source){
  cut.seams=[]
  shortsDetails(cut,source)
  cut.innerStart=cut.p.length/3
  sewLining(cut,source)
  cut.innerEnd=cut.p.length/3
  cut.closeSeams=true
  jacketDetails(cut,source)
}
