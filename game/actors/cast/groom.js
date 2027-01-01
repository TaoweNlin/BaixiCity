import {fitPieces} from './head-fit.js'
import {chestnut} from './hair/xiaotang.js'
import {indigo} from './hair/yuchuan.js'
import {gild} from './hair/pins.js'
export function groom(kit){
 if(kit.F){
   chestnut(kit)
   gild(kit)
 }else{
   const start=kit.parts.length
   indigo(kit);fitPieces(kit,start,0)
 }
}
