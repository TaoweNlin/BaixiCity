// A street registers surveyed parcels once. Streaming, collision, walking,
// shop fittings and the review cameras all resolve that same address.
import {parcel} from './layout.js'
export function registerStreets(houses,streets,contains){
 const sites=new Map(houses.map(h=>[h.id,h])),byId=new Map(),rooms=[],keys=new Set()
 const tags=new Map(),fallback=()=>{}
 for(const spec of streets){
    const {key,title,tenants,services={},furnishing=[],detail=[36,151]}=spec
    if(!key||!title||keys.has(key)||!tenants?.size)throw Error('街区登记无效 '+key)
    if(!(detail[0]>=25&&detail[1]>detail[0]))throw Error('精度切换距离无效 '+key)
    keys.add(key)
    for(const [id,brand] of tenants){
       if(!sites.has(id))throw Error(title+' 缺少地块 '+id)
       if(byId.has(id))throw Error('地块被重复分配 '+id)
       const h=sites.get(id)
       const p=parcel(h,brand),service=services[id]
       if(Boolean(brand.walkIn)!==Boolean(service?.setup)||service&&(!service.title||!service.hint))
          throw Error('可进入店面须登记室内、显示名和提示 '+id)
       if(p.base<4.09||!Number.isFinite(p.base)||h.holes?.length||p.main.width<1.45)
          throw Error('门面净高、门宽或中庭需要单独设计 '+id)
       const v={spec,site:p,detail,setup:service?.setup||fallback}
       byId.set(id,v)
       if(service){
          const xx=p.ring.map(a=>a[0]),zz=p.ring.map(a=>a[1])
          const l=Math.min(...xx),r=Math.max(...xx),t=Math.min(...zz),b=Math.max(...zz)
          rooms.push({service,includes:(x,y,z)=>x>l&&x<r&&z>t&&z<b&&y>h.y-.41&&y<h.y+p.base-.35&&contains(x,z,p.ring)})
       }
    }
    for(const id of Object.keys(services))if(!tenants.has(id))throw Error('孤立室内 '+id)
    for(const [type,x,z,yaw=0,link,size=1] of furnishing){
       if(!type||![x,z,yaw,size].every(Number.isFinite)||size<=0)throw Error(title+' 街具参数无效 '+type)
       if(typeof link==='string'&&link.startsWith('@')&&!tenants.has(link.slice(1)))throw Error('街具缺少对应店铺 '+link)
    }
    tags.set(key,spec)
 }
 return {
    byId,
    lookup:h=>byId.get(h.id),
    roomAt(x,y,z){return rooms.find(r=>r.includes(x,y,z))?.service},
    capture:(kind,x,z,road)=>streets.some(s=>!!s.capture?.(kind,x,z,road)),
    trees(tree){
       const spec=streets.find(s=>s.ownsTree?.(tree.x,tree.z))
       if(!spec)return
       tree.avenue=spec.key
       spec.recolor?.(tree)
    },
    treeBase(b,tree,lod){tags.get(tree.avenue)?.furnishPit?.(b,tree,lod)},
    pedestrians(add){for(const s of streets)s.people?.(add)},
    install(town){for(const s of streets)s.scene?.(town,id=>byId.get(id)?.site)}
 }
}
