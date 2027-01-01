import {board} from '../upland/breeze-plan.js'
import {grade} from '../../world/datum.js'
import {paths} from './lots.js'
export function gardenGuests(add){
 const stand=(x,z,yaw,seed,idle='idle',other={})=>{
   const person=add([[x,z,.018,yaw]],other.role||'passenger','day',seed,0,true)
   person.idle=idle;Object.assign(person,other)
 }
 const loop=paths.find(q=>q.name==='云螺庭环道').points
 // Each route has a true closing edge in street space.
 const track=loop.slice(0,-1).map(([x,z])=>[x,z,0])
 add(track,'commuter','jog',138,5,true)
 add(track.slice().reverse(),'passenger','stroll',85,21,true)
 add(track,'passenger','day',279,32,true)
 const shift=track.map(([x,z])=>[1192+1.039*(x-1192),-6+1.042*(z+6),0])
 add(shift,'passenger','stroll',275,32,true)
 stand(1190.68,-9.215,.57,83,'phone')
 stand(1196.101,-10.427,-.51,184,'sip',{prop:'cup',holdCup:true})
 stand(1170.63,-71.143,-1.872,236,'talk')
 stand(1169.456,-71.44,1.289,285,'talk')
 stand(1179.15,-72.973,-3.05,213,'phone')
 stand(1171.63,-198.999,-1.496,79,'phone')
 stand(1164.39,-194.779,2.94,48,'sip',{prop:'cup',holdCup:true})
 stand(-818.89,-126.843,1.571,411,'wipe',{role:'clerk',fixed:true,vendor:'icecream'})
 stand(-814.267,-125.791,-1.56,92,'sip',{prop:'cup',holdCup:true})
 stand(-397.279,57.113,1.134,91,'talk')
 stand(-396.272,57.552,-1.976,193,'talk',{role:'clerk',fixed:true,vendor:'visitor'})
 stand(-381.393,49.428,-1.178,233,'phone')
 stand(-390.083,46.791,.295,423,'idle')
 stand(-385.628,41.079,2.647,354,'phone')
 stand(-393.737,81.768,.449,371,'phone')
 stand(-374.593,74.634,-2.712,355,'sip',{prop:'cup',holdCup:true})
 for(const [i,seed]of [[24,443],[43,169],[72,298],[123,557]]){
    const [x,z]=board[i],[X,Z]=board[i-1]
    const dx=x-X,dz=z-Z,n=.813/Math.hypot(dx,dz)
    const a=x+dz*n,b=z-dx*n
    const p=add([[a,b,grade(a,b),Math.atan2(-130-a,-737-b)]],'passenger','day',seed,0,true)
    p.idle=i%2?'phone':'idle'
 }
 stand(208.114,-415.93,3.038,253,'phone')
 stand(226.123,-413.636,-2.711,384,'talk')
 stand(225.662,-414.713,.542,125,'talk')
 stand(237.664,-414.747,-1.621,109,'wipe',{role:'clerk',fixed:true,vendor:'prints'})
}
