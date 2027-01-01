import {avenues} from '../estuary/avenues.js'
import {staticWorldStats} from '../pipeline/offline.js'
import {gardenGuests} from '../estuary/joining/passers.js'
import {lanternLane} from '../estuary/civic/lantern.js'
import {addresses} from '../estuary/places.js'
import {enabled} from '../estuary/plan.js'
import {construct,cutback,localParking} from '../estuary/build.js'
import {boardwalk} from './boulevard.js'
import {cityStops} from '../metro/destinations.js'
import {prepareRelief} from '../pipeline/crown-warm.js'
import {plantHeight} from '../pipeline/plant-roots.js'
import {assembleMetro,survey} from '../metro/city.js'
import {installHanami} from '../library/hanami.js'
import {nightYard} from './radio-yard.js'
import {backPassage} from '../library/lantern-pass.js'
import {footbridge} from '../library/skywalk.js'
import {concourse} from './concourse.js'
import {publicSquare} from './square.js'
import {streetFlow} from './flow.js'
import {summit} from './observatory.js'
import {dressing} from './set-dressing.js'
import {rural} from './rural.js'
import {windfarm} from './wind.js'
import {cityImprint} from '../pipeline/site-imprint.js'
import {trails} from './trails.js'
import {meadow} from './meadow.js'
import {completeQuays} from './quays.js'
import {artisanQuarters,quarterLife} from './quarters.js'
import {createFerries} from './ferries.js'
import {cityFabric,villageBelt} from './skyline.js'
import {municipalBlocks,outerRoads,foundations} from './province.js'
import {riverfront} from './river.js'
import {CellSet,clockPresentation} from '../pipeline/sectors.js'
import {TownBuilder} from './parcels.js'
import {eastDistrict} from './east.js'
import {blossom,walkOffset,tactilePath} from '../pipeline/bend.js'
import {worldPoint,pointsById,districtPoints,neighborhood} from './atlas.js'
import {waterfront} from './waterfront.js'
import {addBayRail} from './bayrail.js'
import {createShuttle} from './line17.js'
import {roads} from './routes.js'
import {PI} from '../library/kit.js'
import {seaStops,deckY} from '../library/bay-line.js'
function pedestrians(add){
 function path(a,b,q,laneOffset,role,style,seed){
   const n=Math.max(3,Math.ceil(Math.abs(b-a)/5.931)),route=[]
   for(const reverse of [false,true])for(let i=0;i<=n;i++){
     const s=a+(b-a)*(reverse?1-i/n:i/n)
     const p=worldPoint(s,walkOffset(s,q+(reverse?laneOffset:0)))
     route.push([p.x,p.z])
   }
   return add(route,role,style,seed,Math.floor((seed%11)/11*route.length))
 }
 path(-72,-31,-6.973,.517,'commuter','day',18)
 path(-57,-30,-6.316,-.478,'commuter','stroll',31)
 path(-15,12,-6.633,-.548,'courier','rush',5)
 path(-9,23,-6.303,-.513,'commuter','day',16)
 path(15,51,-6.845,.566,'passenger','carry',7)
 path(46,74,-6.954,.429,'commuter','day',29)
 path(-51,-66,6.763,.533,'passenger','stroll',4)
 path(-39,-17,6.752,-.491,'commuter','jog',13)
 path(-13,9,6.816,.467,'courier','day',45)
 path(9,28,6.621,.431,'passenger','carry',23)
 path(37,63,6.929,.492,'commuter','stroll',26)
 for(const [s,q,yaw,role,seed,idle] of [[-15.034,-7.564,.17,'commuter',4,'phone'],[21.421,-7.831,PI,'passenger',19,'idle'],[34.39,-8.264,2.147,'courier',17,'phone'],[2.816,-7.526,PI,'commuter',92,'phone'],[-1.37,7.84,0,'passenger',66,'idle']]){
    const p=worldPoint(s,q)
    const n=add([[p.x,p.z,0,yaw+p.yaw]],role,'day',seed)
    n.idle=idle
 }
 for(const [j,q] of seaStops.entries()){
    for(const [x,z,yaw,seed,act] of [[-7.26,.796,.329,44,'wait'],[10.913,2.036,-.28,73,'phone'],[1.548,1.771,-.736,47,'wait']]){
      const a=add([[q.x+x,q.z+z,deckY,yaw]],seed===44?'commuter':'passenger','day',seed+j*13)
      a.idle=act
    }
    add([[q.x-9.057,q.z+1.951,deckY],[q.x+7.731,q.z+1.961,deckY]],'commuter','stroll',32+j)
 }
 for(let i=0;i<5;i++){
  const x=238+69*i
  add([[x,75.077],[x+96.125,75.466],[x+96.745,76.47],[x+.38,76.24]],i%2?'passenger':'commuter',i===1?'jog':'stroll',36+i)
 }
}
export function* districtLayers(scene,contacts,anchors,proxies){
 const cells=new CellSet(scene),town=new TownBuilder(cells,contacts,anchors,proxies)
 const geography=foundations(town)
 yield [44,'测绘云岭山脊']
 const territory=enabled?cutback(survey()):survey(),relief=prepareRelief(territory)
 yield [47,'栽种杏花里街树']
 const street=enabled?{}:eastDistrict(town)
 if(!enabled)outerRoads(town)
 yield [54,'连接云渡川两岸']
 const channel=riverfront(town)
 if(enabled)yield* construct(town)
 else{municipalBlocks(town);completeQuays(town)}
 yield [61,'安装沿街招牌']
 const parcels=enabled?villageBelt(town):cityFabric(town)
 if(!enabled)artisanQuarters(town)
 const star=summit(town)
 const wind=windfarm(town)
 const village=rural(town)
 yield [67,'铺开山坡与稻田']
 const ecology=meadow(town,territory.roads)
 yield [69,'安排列车与渡轮']
 const bus=createShuttle(scene,anchors)
 const sea=addBayRail(town),quay=waterfront(town),ferry=createFerries(town)
 yield [71,'布置街角与露台']
 if(!enabled){footbridge(town);backPassage(town)}
 const yard=enabled?lanternLane(town):nightYard(town)
 const square=enabled?{}:publicSquare(town)
 if(!enabled)installHanami(town)
 const promenade=enabled?{}:boardwalk(town)
 const dressingPlan=enabled?localParking(town):dressing(town)
 const metro=yield* assembleMetro(town,territory,relief)
 metro.stats.staticWorld=staticWorldStats()
 ecology.cover.bindSurface(plantHeight(town.sward||[],metro.groundAt))
 metro.stats.neighborhoods=cityImprint(town,roads,trails,ecology.forest)
 const points=[...(enabled?addresses(districtPoints,town):districtPoints),...cityStops(metro.plan)]
 const locations=new Map(points.map(p=>[p.id,p]))
 if(locations.size!==points.length)throw Error('地图位置标识重复')
 const flow=streetFlow(scene,bus,dressingPlan.parking.vehicles,territory)
 metro.stats.streetCars=flow.cars.filter(c=>c.path.regional).length
 metro.stats.directions=flow.regional.length
 const skyline=clockPresentation(clock=>{
   // Decorative expressway instances and the distant skyline wheel use
   // absolute phase only. The drivable fleet and rideable wheel are separate.
   metro.express.cars.update(clock)
   metro.wheel?.turn(clock)
 })
 function prepare(cam,viewer,look){
   skyline.flush()
   bus.flush()
   metro.update(cam,look.quality)
   const stats=cells.prepare(cam,viewer,look.native.streams.pack,look.quality)
   const eye=cam.position
   const focal=(look.native.frame.height||look.canvas.height)*.5*cam.projectionMatrix.elements[5]
   ecology.cover.update(eye.x,eye.z,look.quality,eye.y,focal)
   flow.draw(viewer,cam)
   return stats
 }
 function update(dt,clock,viewer,night,people,blockers,present=true){
   skyline.stage(clock,present)
   sea.update(dt,clock,viewer,night)
   ferry.update(dt,clock,viewer,night)
   quay.update(dt,clock,viewer,night)
   yard.update(dt,clock,viewer)
   bus.step(dt,clock,viewer,night,people,blockers,present)
   flow.update(dt,clock,viewer,night,people,blockers)
   cells.update(dt,clock,viewer,night)
 }
 return {metro,promenade,geography,channel,yard,flow,square,dressing:dressingPlan,star,wind,ecology,village,parcels,cells,town,bus,sea,quay,ferry,roads,blossom,tactilePath,worldPoint,points,pointsById:locations,neighborhood,street,update,prepare,
   pedestrians:add=>{quay.pedestrians(add);yard.pedestrians(add);if(enabled){gardenGuests(add);avenues.pedestrians(add)}else{pedestrians(add);concourse(add,dressingPlan.props);quarterLife(add)}}}
}
export function createDistrict(...args){
 const pass=districtLayers(...args)
 let step;do{step=pass.next()}while(!step.done)
 return step.value
}
