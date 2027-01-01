// A family is one original body with its default haircut and clothes.
// Other wardrobe styles use one page apiece. No data per individual here.
export const masters=['xiaotang','yuchuan']
export const slots=['anatomy','hair','coats','bottoms','optics']
export const standard=['anatomy','hair','coats','bottoms']
export function address(who,slot,index,lod){
 if(slot==='optics'&&!index)return null
 return who+'/'+(index?slot:'base')+'/'+index+'/'+lod
}
export function choiceParts(person){
 return [0,person.hair,person.coat,person.bottom,person.glasses]
}
export function planFor(identities,guests=masters,tiers=[2,1,0]){
 const keys=new Set()
 for(const level of tiers){
   for(const who of guests)keys.add(address(who,'base',0,level))
   for(const id of identities){
      const picks=choiceParts(id)
      for(let i=0;i<slots.length;i++){
        const key=address(id.master,slots[i],picks[i],level)
        if(key)keys.add(key)
      }
   }
 }
 return [...keys]
}
