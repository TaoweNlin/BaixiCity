// Logical anchors are fixed between city layout revisions. Keep the same
// objects and insertion order, including coincident lights. A 16 m safety
// ring amortises the query while the final light pass still tests exact range.
// Live fixtures such as cars and trains have their own per-frame sources.
export function createLampIndex() {
 let source=null,revision=-1,count=-1,items=[]
 const cache=new Map(),margin=16
 function reset(anchors,epoch){
   items=[]
   for(const a of anchors)if(a.name==='light')items.push(a)
   source=anchors;revision=epoch;count=anchors.length;cache.clear()
 }
 return function nearby(anchors,eye,distance,epoch=0){
   if(anchors!==source||revision!==epoch||anchors.length!==count)reset(anchors,epoch)
   let cell=cache.get(distance)
   if(!cell){cell={x:Infinity,z:Infinity,lights:[]};cache.set(distance,cell)}
   if((cell.x-eye.x)**2+(cell.z-eye.z)**2>margin*margin){
     cell.x=eye.x;cell.z=eye.z
     const list=cell.lights
     list.length=0
     for(const a of items){
       const reach=distance+Math.max(0,a.reach??0)+margin
       if(a.dynamic||(a.x-cell.x)**2+(a.z-cell.z)**2<=reach*reach)list.push(a)
     }
   }
   return cell.lights
 }
}
