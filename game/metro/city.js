import {fixedInstances} from '../pipeline/world-updates.js'
import {bakeMetro} from '../pipeline/site-imprint.js'
import {indexRegions} from '../pipeline/mesh-ranges.js'
import {makeLuminaries} from './luminaries.js'
import {streetGroups} from './dressing.js'
import {roadAt} from './curvature.js'
import {subdivisionStats} from '../library/subdivision.js'
import * as T from 'three'
import {landscapeSlopes} from './residential-landscape.js'
import {estates} from './villas.js'
import {publicCourt,shelter} from './civic-gardens.js'
import {landscape} from './plazas.js'
import {quays,dryPlot} from './quays.js'
import {walks,infrastructure} from './promenade.js'
import {frontages} from './frontage.js'
import {details} from './residency.js'
import {skyway} from './viaduct.js'
import {precinctTrees} from './planting.js'
import {survey} from './survey.js'
import {structures} from './stages.js'
import {terrain,estuary,horizon,ribbon} from './land.js'
import {envelopeField,rooms} from './glazing.js'
import {MeshBook,surface,outcrops,envelopes} from './mesh.js'
import {envelope} from './towers.js'
import {mountain} from './region.js'
export {survey}
export function metropolitan(town,plan=survey()){
 const stages=assembleMetro(town,plan)
 let result
 do{result=stages.next()}while(!result.done)
 return result.value
}
export function* assembleMetro(town,plan=survey(),relief){
 const interiors=rooms()
 structures(town,plan)
 plan.landscape=landscape(plan)
 const waterfront=quays(plan)
 const lodges=estates(town,plan)
 plan.estateTrees=lodges.trees
 yield [73,'衔接山路与岸线']
 const landMesh=terrain(relief?.take(plan.highland))
 indexRegions(landMesh.geometry)
 const banks=landscapeSlopes(plan,landMesh.userData.groundAt)
 plan.bankTrees=banks.trees
 lodges.stats.hillsideBeds=banks.returns
 lodges.stats.retainingMetres=Math.round(banks.laneMetres)
 lodges.stats.gardenShrubs=banks.trees.length
 yield [74,'种植山林与街区花园']
 const forest=precinctTrees(town,plan,landMesh.userData.groundAt)
 yield [75,'铺设广场与庭院']
 const imprint=bakeMetro(plan,forest)
 landMesh.material.bxImprint=imprint.map
 for(const m of town.groundMats||[])m.bxRegional=imprint.map
 surface.bxImprint=imprint.map
 const root=new T.Group(),parts=[]
 root.name='白汐 · 城市全域'
 const add=(m,range=14600)=>{
   m.userData.skipTide=true
   root.add(m)
   parts.push({m,range,S:m.geometry.boundingSphere})
 }
 const outerBasin=estuary()
 add(landMesh);add(outerBasin)
 const headlands=new MeshBook();horizon(headlands)
 const offshore=headlands.finish('远岬 · 外海列屿',outcrops)
 offshore.userData.offshore=true;add(offshore)
 const express=skyway(town)
 add(express.mesh)
 for(const mesh of lodges.meshes)add(mesh,9870)
 for(const mesh of banks.meshes)add(mesh,2590)
 for(const mesh of waterfront.meshes)add(mesh,10900)
 const urban=new Map(),roofLights=[]
 const cell=(x,z)=>{
    const key=Math.floor(x/570)+Math.floor(z/570)*96
    if(!urban.has(key))urban.set(key,{sites:[],lines:[],plots:[],courts:[],canopies:[]})
    return urban.get(key)
 }
 for(const q of plan.sites)cell(q.x,q.z).sites.push(q)
 for(const q of plan.roads)cell(q.a.x,q.a.z).lines.push(q)
 for(const q of [...plan.plots,...plan.parks])cell(q.x,q.z).plots.push(q)
 for(const q of plan.landscape.all)cell(q.x,q.z).courts.push(q)
 for(const q of plan.landscape.actors){
   if(q.id==='metro.shelter')cell(q.x,q.z).canopies.push(q)
   else town.contacts.push({...q,id:'planter',h:.637})
 }
 yield [76,'搭建城市天际线']
 const workspace={}
 for(const [key,m] of urban){
   const blocks=new MeshBook(workspace)
   for(const p of m.plots){
     const y=mountain(p.x,p.z)
     if(y>.192||!dryPlot(p))continue
     const park=!plan.plots.includes(p)
     blocks.frame(p.x,p.z,p.yaw,y)
     blocks.plate(0,-.031,0,p.w+4,p.d+4,park?0x60815c:0x77838b,-3)
   }
   const wetCuts=[]
   for(const p of m.lines){
      const start=blocks.i.length
      blocks.frame(0,0,0);ribbon(blocks,p)
      if(p.bridge)wetCuts.push({start,end:blocks.i.length,river:true})
   }
   for(const q of m.courts)publicCourt(blocks,q)
   for(const q of m.canopies)shelter(blocks,q,town.contacts,Math.floor(Math.abs(q.x+q.z)))
   for(const q of m.sites)envelope(blocks,q)
   if(blocks.i.length){
      const cityBlock=blocks.finish('天际线 · '+key)
      if(wetCuts.length)cityBlock.userData.wetCuts=wetCuts
      // These unbroken, opaque lots alone can seed the reversed-Z buffer.
      // Fine trim, cutout vegetation, glass props and terrain stay excluded.
      cityBlock.geometry.afEnvelope=m.sites.length>0
      add(cityBlock,8400)
   }
 }
 // Survey after extrusion. A glass roof or a skybridge must be seen by
 // the next building at the same height as its actual structural shell.
 surface.userData.cityMaps=[interiors,envelopeField(plan,town.blocks,envelopes)]
 const wheel=plan.icons.find(q=>q.style==='wheel')?.spinner
 if(wheel){
    town.cells.scene.add(wheel.mount)
    delete plan.icons.find(q=>q.spinner).spinner
 }
 town.cells.scene.add(root)
 yield [77,'点亮橱窗与路灯']
 const promenades=walks(plan)
 if(promenades.joins.length)add(promenades.mesh)
 // The terrain, road ribbons and district hulls are authored directly
 // in world metres. Placement is invariant even though the individual
 // reflection, visibility and shadow gates below follow the camera.
 if(root.children.every(m=>m.isMesh&&!m.isSkinnedMesh&&!m.children.length)){
   root.updateWorldMatrix(true,true)
   fixedInstances(root);root.afSurvey=true
 }
 const poles=infrastructure(plan,town.cells.scene)
 const strata=details(town.cells.scene,plan,roofLights)
 const lights=makeLuminaries(town.cells.scene,poles.poles,waterfront.sources,express.routes,roofLights,town.anchors)
 const faces=frontages(plan,town.cells.scene,town.anchors)
 Object.assign(strata.report.hlod,{fronts:faces.hlod,signals:poles.hlod})
 const clusters=streetGroups(town,plan,forest.points,poles.poles,faces.portals)
 const zones=new Map(),near=[]
 const index=(x,z)=>Math.floor(x/128)+128*Math.floor(z/128)
 for(const s of [...faces.sources,...poles.poles,...waterfront.sources,...lodges.sources]){
    const key=index(s.x,s.z)
    if(!zones.has(key))zones.set(key,[])
    zones.get(key).push(s)
 }
 function emitters(p){
    near.length=0
    if(p.y>211)return near
    for(let x=p.x-128;x<=p.x+128;x+=128)for(let z=p.z-128;z<=p.z+128;z+=128){
       const list=zones.get(index(x,z))
       for(const q of list||[]){
          if((q.x-p.x)**2+(q.y-p.y)**2+(q.z-p.z)**2<124**2)near.push(q)
       }
    }
    return near
 }
 const stats={beltTrees:forest.links,relief:relief?.status,imprint:imprint.stats,lensCount:lights.count,skySigns:faces.skySigns,capeTrees:forest.capeTrees,furnishing:clusters.stats,bends:plan.bends,channels:faces.letters.stats,subdivision:subdivisionStats,...lodges.stats,...waterfront.stats,links:promenades.joins.length,lamps:poles.poles.length,infill:plan.infill,retail:faces.served,signs:faces.panels,posters:faces.big,blades:faces.flags,express:express.routes.reduce((n,l)=>n+l.length,0),cars:express.cars.count,trees:forest.count,buildings:plan.sites.length,landmarks:plan.icons.length,roads:plan.roads.length,metres:Math.floor(plan.roads.reduce((v,p)=>v+p.length,0)),tris:parts.reduce((x,o)=>x+o.m.geometry.index.count/3,0),groups:parts.length}
 function update(camera,quality){
   lights.update();strata.update(camera,quality);faces.update(camera.position);poles.update(camera.position)
   const p=camera.position
   forest.update(camera,quality)
   for(const {m,range,S} of parts){
     const d=p.distanceTo(S.center)-S.radius
     m.visible=d<Math.min(range,camera.userData.reach??Infinity)
     m.castShadow=!m.userData.flat&&d<257&&S.radius<1280
     if(m.visible)m.userData.skipTide=!!m.userData.flat||d>3980
   }
 }
 return {root,stats,outerBasin,forest,roadAt,survey11:()=>({signs:faces.letters.survey(),groups:clusters.survey()}),snapshot11:()=>({channels:faces.letters.stats,subdivision:subdivisionStats}),groundAt:landMesh.userData.groundAt,plan,update,express,wheel,emitters,poles,joins:promenades.joins,status:strata.report}
}
