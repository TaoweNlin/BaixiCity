import {tenants} from './shops.js'
import {furnishing,fair} from './market.js'
import {readingRoom} from './room.js'
import {capture,onHighStreet,recolor,furnishPit} from './realm.js'
import {readers} from './life.js'
// The district owns placement and storytelling. No coordinates, shop IDs
// or room defaults belong in the generic street renderer.
export const xinghua={
 key:'xinghua',title:'杏花里',tenants,furnishing,
 capture,ownsTree:onHighStreet,recolor,furnishPit,
 people:readers,scene:fair,
 services:{
   DY050:{title:'晴海书房 · 月下书展',hint:'晴海书房　·　到圆桌旁按 E 翻开立体书',setup:readingRoom}
 }
}
