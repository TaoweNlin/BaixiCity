import {PI} from '../../library/kit.js'
import {publicWay} from '../../shops/avenue/sidewalk.js'
import {treeGrill} from '../../library/detail.js'
import {scatter} from '../../library/arbor.js'
import {drawing} from '../plan.js'
import {Color} from 'three'
// The shopping street owns both kerbs and the walk around the bookshop.
// Leave the major junctions, crossings, tram, buses and cove untouched.
export function capture(kind,x,z,road){
 if(road?.id==='R036'&&z< -15)return kind!=='sign'&&kind!=='signal'
 if(road?.id==='R034'&&x>329&&x<568)return !['signal','sign','bench'].includes(kind)
 return false
}
export const onHighStreet=(x,z)=>x>331&&x<568&&z< -39.5&&z> -65.75||x>421&&x<471&&z< -18.26&&z>=-39.5
export const recolor=p=>{
 p.tint=p.kind==='cherry'?new Color(1.062,.869,.924):new Color(.941,1.066,.834)
 p.seed=(p.flag+2)%4
 p.size=Math.min(1.048,p.size*.91)
}
export function furnishPit(b,p,lod){
 const q=b.at(p.x,.012,p.z,p.x>431&&p.x<442&&p.z>-51?PI*.5:0)
 treeGrill(q,{lod})
 if(!lod){
    scatter(q,{kind:p.kind,seed:p.flag,count:p.kind==='cherry'?202:61,rx:3.35,rz:1.33,y:.022,off:.053})
 }
}
export function highRoad(t){
 const road=id=>drawing.ways.find(r=>r.id===id)
 // Stations in local X or Z. Align stops to curb returns, not to lot IDs.
 publicWay(t,road('R034'),{
   spans:[[328.63,476.19,-1,8.78,6.791],[483.89,569.88,-1,8.579,6.726],
    [328.68,434.58,1,8.843,6.65],[439.39,550.81,1,8.781,6.781],[557.23,570.46,1,8.92,6.41]],
   rails:[[333.68,342.29,1],[352.76,362.82,1],[373.22,383.7,1],[407.21,416.39,1],[421.04,428.93,1],
      [445.63,451.13,1],[457.3,467.83,1],[490.25,500.78,1],[526.2,533.099,1],[539.59,545.2,1],
      [343.39,350.22,-1],[358.43,365.09,-1],[377.89,385.17,-1],[408.78,415.75,-1],[420.71,425.95,-1],
      [446.48,454.13,-1],[461.51,469.35,-1],[489.6,498.72,-1],[517.976,526.12,-1],[539.17,544.76,-1],[561.7,566.82,-1]],
   poles:[[[334.371,-4.58,7.994],[352.574,-4.772,7.941],[374.27,-4.48,8.411],[388.65,-4.866,8.124],[406.573,-4.877,8.386],[426.37,-4.878,7.845],[444.67,-4.662,7.961],[463.3,-4.588,8.217],[488.728,-4.912,8.938],[508.849,-4.571,8.369],[529.36,-4.744,8.311],[548.92,-4.661,8.633],[564.111,-4.944,8.021]]],
   taps:[[336.4,1.79],[358,-1.83],[376.65,2.31],[399.43,-1.064],[417.32,1.641],[448.57,-2.417],[468.34,2.173],[491.36,-.571],[508.297,2.11],[537.33,-2.1],[567.7,1.314]]
 })
 publicWay(t,road('R036'),{axis:1,
   spans:[[-54.13,-16.32,-1,7.88,4.658],[-54.13,-16.32,1,7.86,4.785]],
   rails:[[-49.06,-43.569,-1],[-38.51,-33.84,-1],[-31.67,-25.88,-1],
     [-48.484,-40.19,1],[-36.96,-29.037,1],[-24.781,-21.171,1]],
   poles:[[[-48.687,3.121,7.487],[-32.76,3.081,7.98],[-18.504,3.142,7.621]]],
   taps:[[-41.182,.851],[-23.76,-1.04]]})
}
