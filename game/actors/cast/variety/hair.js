import {fitPieces} from '../head-fit.js'
import {groom} from '../groom.js'
import {women} from './hair/women.js'
import {men} from './hair/men.js'

export function hairVariant(kit,index=0){
 if(index===0)return groom(kit)
 if(!Number.isInteger(index)||index<1||index>4)throw new RangeError('Unknown hair design '+index)
 const start=kit.parts.length
 const result=(kit.F?women:men)(kit,index)
 fitPieces(kit,start,index)
 return result
}
