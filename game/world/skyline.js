import {shopRows} from './merchants.js'
import {laneletSpecs} from '../shops/research/lanelet/index.js'
import {LandUse} from '../pipeline/lots.js'
import {grade} from './elevations.js'
import {farmPlots,observatory} from './datum.js'
import {PI} from '../library/kit.js'
const hab='habitat.residence',arc='habitat.arcade',res='habitat.resort',depot='habitat.depot',home='habitat.hamlet'
const slip='spire.slip',round='spire.loop',steps='spire.step',sail='spire.arch'
const office=[[slip,31,27,82],[steps,33,28,74],[hab,26,25,49],[arc,35,25,24],[round,25,28,87],['block.brick',22,21,15,4]]
const shop=[['block.library',24.3,17.3,19,5],[arc,27,24,21],['block.cafe',22.8,18,21,5],
 ['block.residence',22,17,16,4],[hab,22.1,20.4,31],['block.brick',19.99,19,14,4]]
const coast=[[res,36.18,25.51,26.37],[arc,25.7,22.35,20.5],[hab,24.26,22.79,37.4],[depot,38,24,13.7]]
const commercial=[[arc,34,25,25],[res,35,25,29],[steps,34,26,54],[hab,27,22,36],['block.office',20.3,19.6,21,5]]
const houses=[[home,26,25,10],[home,24,22,10.61],[depot,33.4,22.47,13.45]]
export function villageBelt(town){
 const land=new LandUse(town)
 for(const f of farmPlots)land.reserve({...f,w:f.w+3.551,d:f.d+3.288})
 land.set([
  [home,-499.78,-743.174,55,29.2,24.8,10.801,7],
  [home,-513.47,-719.237,9,21.112,19.164,8.63,11],
  [home,-480.145,-777.313,51,24.199,21.619,9.571,14],
  [home,-454.832,-729.644,-131,28.665,24.188,10.883,8],
  [home,-422.44,-767.728,-36.33,23.154,21.153,9.244,12],
  [home,-411.489,-723.873,-43.33,21.873,24.3,9.442,5],
  [home,-324.021,-796.91,8,28.252,25.58,10.14,43]
 ],{pad:1.576})

 return land
}
export function cityFabric(town){
 const land=new LandUse(town)
 for(const f of farmPlots)land.reserve({...f,w:f.w+3.551,d:f.d+3.288})
 land.reserve(observatory)
 land.reserve({x:90,z:-342,w:1740,d:116.14})
 land.reserve({x:90,z:90,w:1740,d:26.59})
 // Preserve the axes of the museum forecourt, upland observatory and
 // harbour entrance before asking for secondary parcels along the corridors.
 for(const reserve of [
   [275.4,-486.78,53.32,55.24],[199.819,-412.941,60.41,40.97],[825,45.87,72,59],
   [-218,-674,144,92],[-325.7,-187.26,58,89],[-36.32,-414.717,52,42],
   [292.316,-416.926,34.86,44.98],[-231,-47,166,337],[-454,52.485,72,63],
   [352,-268.887,37.423,42.932],[143,-280,89,26],[9.8,-271.214,44,39]
 ])land.reserve({x:reserve[0],z:reserve[1],w:reserve[2],d:reserve[3]})
 land.set([
  [sail,481.974,-488.634,6,33.42,37.54,136,1],
  [round,455.372,-527.336,12,33,31,105,0],
  [slip,490.276,-535.286,-9,31,25,87,5],
  [steps,527.837,-486.94,5,27,39.4,64,3],
  [sail,146.613,-533.217,-10,32,36,77,5],
  [round,75.991,-493.344,-2,27,26,89,3],
  [steps,121.217,-422.191,4,33.74,24.313,48.54,0],
  [slip,28.325,-500.864,15,38.15,31.17,128,2],
  [hab,358.261,-415.977,1,22.45,21.677,44.36,17],
  [arc,395.643,-423.587,-3,31.519,24.285,23.282,4],
  [res,479.371,-418.298,1,39.677,24.424,26.073,23],
  [slip,144.35,-487.873,-3,26,29,109,3],
  [depot,-96.844,-414.178,-4,41,22,16,6],
  [arc,-113.174,-468.261,-6,33.6,22.891,27,2],
  ['beacon.grove',-104.237,-513.352,-7,36.421,29.523,113.419,2],
  [slip,-163.659,-498.179,8,31,27,97,4],
  [arc,-216.338,-419.916,6,34,28,22,12],
  [slip,632.396,-482.774,-6,26.19,29.32,107.82,1],
  [steps,673.772,-518.291,-9,34,29,61,0],
  ['beacon.halo',824.136,-499.709,11,59.261,38.219,85,8],
  [sail,351.247,-573.723,8,30,29.61,114,2],
  [steps,248.348,-579.714,-5,37.15,29.887,63,4],
  [round,281.573,-578.983,-10,28,25,98,5],
  [sail,184.441,-208.176,-4,24.714,28.918,72,2],
  [steps,208.404,-220.66,2,25.233,25.841,52.98,3]
 ])
 land.set([
  [home,-499.78,-743.174,55,29.2,24.8,10.801,7],
  [home,-513.47,-719.237,9,21.112,19.164,8.63,11],
  [home,-480.145,-777.313,51,24.199,21.619,9.571,14],
  [home,-454.832,-729.644,-131,28.665,24.188,10.883,8],
  [home,-422.44,-767.728,-36.33,23.154,21.153,9.244,12],
  [home,-411.489,-723.873,-43.33,21.873,24.3,9.442,5],
  [home,-324.021,-796.91,8,28.252,25.58,10.14,43]
 ],{pad:1.576})
 // Riverside terraces. Gap sizes vary with frontage, not a world grid.
 for(const [name,side,seed,density,mix] of [
  ['白鹭河路',1,136,.659,coast],['白鹭河路',-1,79,.798,commercial],
  ['滨河大街西段',-1,37,.669,shop],['滨河大街东段',-1,71,.81,shop],
  ['云环路',-1,207,.516,office],['云环路',1,411,.676,office],
  ['上庭南街',-1,245,.661,commercial],['上庭南街',1,303,.543,office],
  ['熠潮北路',1,114,.812,shop],['熠潮北路',-1,162,.694,shop],
  ['旅鸟路',1,95,.626,commercial],['白鹭北街',-1,74,.742,shop],
  ['弧光街',1,201,.736,shop],['弧光街',-1,226,.812,office],
  ['滨北大道',1,214,.685,shop],['滨北大道',-1,316,.639,office],
  ['柳汀南路',1,71,.364,shop],['柳汀北路',1,174,.816,shop]
 ]){
   const eastLimit=name==='白鹭河路'?1413:name==='滨河大街西段'?900:Infinity
   const first=name==='白鹭河路'?401:name==='滨河大街西段'?316:0
   land.ribbon(name,{side,seed,density,mix,gap:4.339,min:first,max:eastLimit})
 }
 for(const [name,side,seed,density,mix] of [
  ['白鹭河路',1,49,.329,houses],['滨河大街西段',-1,97,.548,houses],
  ['海风旧街',1,213,.735,coast],['海风旧街',-1,57,.74,houses],
  ['白帆沿海路',1,77,.422,coast],['白帆沿海路',-1,177,.714,coast],
  ['浅坂南路',-1,84,.519,houses],['浅坂南路',1,114,.436,houses],
  ['酒厂街',-1,326,.53,shop],['月帆北路',-1,77,.477,houses]
 ]){
   const end=name==='白鹭河路'?365:name==='滨河大街西段'?316:Infinity
   land.ribbon(name,{side,seed,density,mix,max:end,setback:2.784,gap:9.93})
 }
 for(const {kind,x,z,angle,w,d,h,seed,service} of shopRows){
   if(!Object.hasOwn(laneletSpecs,kind))throw Error('店铺缺少预制模型 '+kind)
   const shop=land.plan('lanelet.'+kind,x,z,angle,w,d,h,seed,{pad:.718,high:45,mid:124,reach:318,record:true})
   if(shop)town.anchors.push(service)
 }
 return land
}
