import {bakeCrownPacket} from '../actors/research/canopy/packet.js'
import {bakeTreePacket} from './botany.js'
import {prepareIndexRanges} from '@arcforge2/streaming/index-ranges'
import {terrainGrid} from '../metro/land.js'
import {fitHighlands} from '../metro/grading.js'
import {estatePlan} from '../metro/highland-sites.js'
import {sow} from './vegetation.js'
import {finishPixels} from './finish.js'
import {firPixels} from '../metro/fir-deck.js'
import {soilPixels,schistPixels} from '../metro/upland-soil.js'
import {coatingPixels} from '../shops/research/podium/coatings.js'
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
 self.onmessage=e=>{
  if(e.data.tiles){
    const custom={heartwood:firPixels,trailside:soilPixels,schist:schistPixels,coatings:coatingPixels}
    for(const id of e.data.tiles){
       const pixels=custom[id]?custom[id]():finishPixels(id)
       self.postMessage({id,pixels},pixels.map(a=>a.buffer))
    }
    self.postMessage({complete:true});return
  }
  if(e.data.passes){
    const {passes}=e.data
    fitHighlands(passes)
    const {estates}=estatePlan({passes})
    const packet=terrainGrid()
    self.postMessage({packet,estateCount:estates.length},[packet.p,packet.n,packet.c,packet.u,packet.i].map(a=>a.buffer))
    return
  }
  if(e.data.growth){
    for(const [id,seed,lod] of e.data.growth){
      const {packet,transfer}=bakeTreePacket(id,seed,lod,prepareIndexRanges)
      self.postMessage({packet},transfer)
    }
    self.postMessage({complete:true});return
  }
  if(e.data.canopy){
    // The first street consumes all four elm seeds. Proxy baking already
    // cooks the same medium mesh for each shell. Hand it off only AFTER
    // rasterization, since transferring detaches its source arrays.
    for(const seed of e.data.extraElm||[]){
      const tree=bakeTreePacket('elm',seed,1,prepareIndexRanges)
      self.postMessage({tree:tree.packet},tree.transfer)
    }
    for(const [kind,seed] of e.data.canopy){
      const {packet,transfer}=bakeCrownPacket(kind,seed)
      const tree=bakeTreePacket(kind,seed,1,prepareIndexRanges)
      self.postMessage({packet,tree:tree.packet},transfer.concat(tree.transfer))
    }
    self.postMessage({complete:true});return
  }
  const start=performance.now()
  const tile=sow(e.data)
  tile.elapsed=performance.now()-start
  self.postMessage(tile,tile.groups.map(g=>g.data.buffer))
 }
}
