// Each address selects a sequence, not a single object repeated down
// the entire street. Slots with less clearance fall back to a small shelf.
const ranges={
 books:['stock'],
 games:['cabinets','crane','stock','cabinets','stock','crane'],
 toy:['tram','stock','stage','stock'],
 apparel:['runway','stock','bags','stock','runway','bags','stock'],
 records:['recordDeck','stock','posters'],
 hotel:['bellCart','lounge','posters','bags','lounge','bellCart','posters'],
 screen:['boxoffice','posters','curtain','posters'],
 theatre:['curtain','boxoffice','posters'],
 garden:['greenhouse','stock','greenhouse'],
 photo:['prints','stock','prints','stock'],
 craft:['studio','stock','studio','prints'],
 pigments:['studio','stock','prints','stock'],
 parcel:['locker','stock','locker'],
 ice:['serve','stock','sundae','stock'],
 crepe:['serve','sundae','stock'],
 bakery:['bread','serve','stock'],
 soda:['serve','stock','sundae']
}
export function assignBays(e,brand){
 const cases=e.bays.filter(i=>!i.post),order=brand.range||ranges[brand.trade]||['stock']
 let served=false
 for(const [i,item]of cases.entries()){
    let plan=order[(i+(e.primary?0:e.i))%order.length]
    if(plan==='serve'&&(!e.primary||served))plan='stock'
    if(item.w<(brand.trade==='soda'||brand.trade==='parcel'?1.48:1.788))plan='stock'
    if(plan==='serve')served=true
    item.show=plan
    item.series=i+e.key
 }
}
