import {Forge,streetMaterial} from '../../actors/streetside/forge.js'
import {installOcclusion} from '../../pipeline/occlusion.js'
import {foot} from '../kit.js'
import {escape,steelDeck,rack} from './exterior.js'
import {books} from './books.js'
import {citrus} from './citrus.js'
const spec=(name,w,d,h,draw)=>({name,w,d,h,draw})
export const marketSpec={
 escape:spec('外挂双跑消防梯',5.44,2.4,3.497,escape),
 deck:spec('消防梯顶层走道',4.76,2.4,2.409,steelDeck),
 rack:spec(' 双联风机机笼',3.97,1.282,2.035,rack),
 books:spec('海岸书报 · 滚轮书架',2.68,1.17,1.889,books),
 citrus:spec('冰橘 · 鲜榨汽水车',2.86,1.24,2.48,citrus)
}
const cache=new Map()
export function marketTemplate(kind,variant=0,lod=0){
 const key=kind+'-'+(variant%2)+'-'+(+!!lod)
 if(!cache.has(key)){
   const b=new Forge(!!lod,variant%2)
   marketSpec[kind].draw(b)
   const obj=b.done()
   obj.main.name='market.'+key
   cache.set(key,obj)
 }
 return cache.get(key)
}
export function market(b,{kind='citrus',lod=0,seed=1}={}){
 const m=marketTemplate(kind,Math.abs(seed|0),lod)
 b.put(lod?m.main:installOcclusion(m.main),0,0,0,1,1,1,0xffffff,streetMaterial(false,lod))
 if(m.pane)b.put(m.pane,0,0,0,1,1,1,0xffffff,streetMaterial(true))
 for(const row of m.boxes)b.solid(...row)
 if(!lod)for(const [x,z,w,d,yaw] of m.shadows)foot(b.at(x,0,z,yaw),0,0,w,d)
 if(kind==='citrus'){
  b.anchor('light',.014,1.93,.392,0,{power:1.672,reach:3.088,color:0xffbb6c,fixture:'canopy'})
  b.anchor('counter',0,0,1.027,Math.PI,{action:'drink',title:'来杯冰橘汽水'})
 }
}
