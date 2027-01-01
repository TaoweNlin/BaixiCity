// Keep worker packets in raw form. Texture construction and material IDs
// stay in their original order on the device-owning thread. If a request
// wins the race, the original synchronous generator remains authoritative.
const queued=new Map(),used=new Set()
const order=['bricks','guide','roof','sandstone','granite','alert','facade','coatings',
 'aggregate','curb','patina','fairface','quay','heartwood','trailside','schist']
export const tileQueue=()=>order.filter(id=>!used.has(id)&&!queued.has(id))
export function takeTile(id){
 used.add(id)
 const payload=queued.get(id)
 if(payload)queued.delete(id)
 return payload
}
export function acceptTile(id,data){
 if(used.has(id)||queued.has(id))return false
 const side=['guide','alert','patina'].includes(id)?256:['coatings','heartwood','trailside'].includes(id)?1024:512
 if(!order.includes(id)||!Array.isArray(data)||data.length!==3||
    data.some(a=>!(a instanceof Uint8Array)||a.length!==4*side*side))throw Error('Invalid tile '+id)
 queued.set(id,data)
 return true
}
