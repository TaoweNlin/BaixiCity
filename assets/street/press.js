// A single atlas family per build keeps GPU allocations independent of the
// number of shopfronts. The host may supply a local imprint before first use.
const defaults=Object.freeze({
 code:'ST',hotel:'NIGHT FALL',hotelCaption:'旅 店   •   客 房',
 feature:'星空书市',publisher:'STARLIGHT',summer:'海滨之夏',programme:'商街 · 节目手册'
})
let current=defaults,printed=false
export function configureStreetPress(overrides={}){
 if(printed)throw Error('Configure the imprint before constructing street atlases')
 const next={...defaults,...overrides}
 for(const key of Object.keys(defaults)){
   if(typeof next[key]!=='string'||!next[key].trim())throw TypeError('Missing imprint '+key)
 }
 current=Object.freeze({...next,initials:[...next.code].join(' ')})
}
export function press(){
 printed=true
 return current
}
configureStreetPress()
