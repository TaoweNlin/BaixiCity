// Seafront sections use identical contact shapes at each viewing distance.
import {parkPier} from '../library/coast/park.js'
import {wheelSite,shopRow,sodaSite,shelters} from '../library/coast/route.js'
import {shadeDeck} from '../library/coast/shade.js'
import {sodaKiosk} from '../library/coast/soda.js'
import {Build} from '../library/kit.js'
import {coastShop} from '../library/coast/retail.js'
import {shoreTrees,coastalTree} from '../library/coast/planting.js'
export function boardwalk(town){
 const cells=[]
 function segment(name,x,z,radius,draw,{high=27,mid=99,reach=259,y=3.8,skyline=false}={}){
    const id='滨海大道 · '+name
    const make=lod=>{
       const b=new Build()
       draw(b,lod)
       const data=b.finish({name:id+' / '+lod})
       for(const mesh of data.root.children){
         const growth=mesh.geometry?.afGrowth
         if(growth){
            mesh.userData.spatialGrowth=true
            mesh.userData.smallPlants=growth.id.startsWith('understory/')
         }
       }
       return data
    }
    const base=town.cells.add({id,x,y,z,radius,reach,high,mid,skyline,make,base:2})
    town.store(base);cells.push(id)
 }
 const groups=new Map()
 for(const q of shoreTrees){
    const id=Math.floor((q.x+171)/27)+'/'+(q.z>50?'海':'城')
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(q)
 }
 for(const [k,list] of groups){
    const u=list.map(q=>q.x),v=list.map(q=>q.z)
    const x=(Math.min(...u)+Math.max(...u))*.5,z=(Math.min(...v)+Math.max(...v))*.5
    const R=Math.max(...list.map(q=>Math.hypot(x-q.x,z-q.z)))+8.013
    segment('绿荫 / '+k,x,z,R,(b,lod)=>{for(const q of list)coastalTree(b,q,lod)},
       {high:12,mid:58,reach:271,y:4.71})
 }
 for(const [i,x] of shopRow.x.entries()){
    segment('海滨橱窗 '+i,x,shopRow.z-1.064,8.114,(b,lod)=>coastShop(b.at(x,0,shopRow.z),i,lod),
        {high:15.8,mid:83,y:3.351,skyline:true})
 }
 for(const [i,x] of shelters.x.entries()){
    segment('听潮廊 '+i,x,shelters.z,6.01,(b,lod)=>shadeDeck(b.at(x,0,shelters.z),i,lod),
        {high:16,mid:62,y:2.134,skyline:true})
 }
 segment('晴浪冰室',sodaSite.x,sodaSite.z,5.19,(b,lod)=>sodaKiosk(b.at(sodaSite.x,0,sodaSite.z,sodaSite.yaw),lod),
        {high:22,mid:75,reach:286,y:2.78,skyline:true})
 segment('海风公园',wheelSite.x,wheelSite.z,28.22,(b,lod)=>parkPier(b.at(wheelSite.x,0,wheelSite.z),lod),
        {high:23,mid:101,reach:387,y:4.795,skyline:true})
 return {cells,trees:shoreTrees.length}
}
