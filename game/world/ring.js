import {skyWheel} from '../estuary/wheel/ride.js'
import {enabled} from '../estuary/plan.js'
import * as T from 'three'
import {atPoint,Build,PI,TAU,seeded,foot} from '../library/kit.js'
import {tower,upper,windowGlass} from '../library/architecture.js'
import {board,sign,ledPanel} from '../library/signals.js'
import {streetlight,guardRail,bench,catenary,vending} from '../library/street.js'
import {road,pos,L,H,A,project,level,isJunction,roadFloor} from '../library/alignment.js'
import {palm,crownTree,bushes} from '../library/grove.js'
import {expressway} from '../library/transport.js'
import {buildAvenue,avenueLight} from '../library/avenue.js'
import {pierWheel,pier,shelter,bayCanopy} from '../library/pier.js'
import {seawater} from '../library/coast.js'
import {islands,flotilla} from './isles.js'
import {createBay} from '../shops/bay/index.js'
import {createMarina} from '../fleet/marina.js'
import {createVehicle} from '../fleet/index.js'
import {roads} from './routes.js'
import {buildCape} from '../shops/cape/index.js'
import {wheelSite} from '../library/coast/route.js'
import {radial} from '../pipeline/detail.js'
import {arterialLots,presentLot,foundation} from '../library/podium-floor.js'
import {tidewalk} from '../library/coast/floor.js'
import {buildLandmark} from '../shops/landmarks/index.js'
const tint=0x92a0a5,ink=0x29394b,walk=0x898f97,grass=0x668357
const pXY=(b,s,o=0,turn=0,y=0)=>{const p=road(s,o);return b.at(p.x,p.y+y,p.z,p.yaw+turn)}
function grassPlot(b,x,z,w,d,seed){
 const r=seeded(seed)
 b.box(x,-.101,z,w,.22,d,0x759451,'stucco')
 for(let k=0;k<Math.round(w*d/130);k++){
  const xx=x+(r()-.5)*(w-2),zz=z+(r()-.5)*(d-2)
  const y=.57+r()*.46
  b.plant(xx,.1,zz,2.45,y,2.14,r.pick([0x456743,0x668441,0x527949]),r()*PI)
 }
}
function coastline(b){
 // A true quayside, with the boardwalk and marina on the same datum.
 tidewalk(b,roads.roads.find(r=>r.name==='白帆沿海路'))
 b.box(0,-.46,84.028,426,.86,.34,0x867c76,'concrete')
 b.box(0,.058,83.97,425,.143,.49,0xaca594,'concrete')
 b.solid(0,84.1,433,.36,3,-.86,'seawall')
 b.box(-213.09,-.119,79.52,1.18,.244,8.72,0xe9d8bc,'stone')
 b.box(-213.24,-.46,84,1.48,.86,.34,0x867c76,'concrete')
 b.box(213.5,-.489,83.898,1,.967,.47,0x988b82,'concrete')
}
function shoreFurniture(b){
 for(let i=-65;i<=65;i++){
   const x=i*3.2
   if(x>=10&&x<=34)continue
   b.rod(x,.54,83.77,.052,1.09,ink,'metal')
   if(!(x>7&&x<33))for(const y of [.44,.73,1.073]){
    b.line([x,y,83.77],[x+3.221,y,83.77],.031,0x6d8a93,'metal')
   }
 }
 for(const [start,end,step] of [[-213.68,-208,2],[211.2,214,1]]){
   for(let i=0;i<step;i++){
     const x=start+(end-start)*i/step
     if(i||start>0)b.rod(x,.54,83.77,.052,1.09,ink,'metal')
     for(const y of [.44,.73,1.073])b.line([x,y,83.77],[x+(end-start)/step,y,83.77],.031,0x6d8a93,'metal')
   }
 }
 for(let x=-187;x<=185;x+=13.52){
  if(Math.abs(x-22)<16||Math.abs(x+22)<12)continue
  if(Math.abs(x)>7&&Math.abs(x)<139)bench(b.at(x,0,81.61))
  if(Math.abs(x)>7)streetlight(b.at(x,0,79.73,PI),{flag:false,height:4.71})
 }
}
function lowerStreet(b){
 // Secondary roads are kept below the flyover. Their lane marks sit on the
 // same asphalt height as the compact city grid at the join.
 function strip(p,len,w=8.21){
  p.box(0,-.111,0,w,.149,len,0x555462,'asphalt')
  for(let s of [-1,1]){
    p.box(s*.092,-.031,0,.076,.009,len,0xf7c370,'paint')
    p.box(s*(w*.5-.27),-.029,0,.128,.011,len,0xe6edec,'paint')
  }
 }
 for(const sign of [-1,1]){
  for(const j of [0,-52])strip(b.at(sign*153.8,0,j,PI/2),103.4,6.54)
  strip(b.at(104*sign,0,-59.34),208.67,8.1)
  strip(b.at(52*sign,0,-129.3),65.84,7.3)
 }
 strip(b.at(0,0,-131.2),68.87,8.1)
 strip(b.at(0,0,-106.8,PI/2),375.6,8.75)
}
function towerBlock(b,x,z,w,d,height,style,seed){
 const p=b.at(x,0,z)
 tower(p,{w,d,h:height,style,seed,lit:seed%3!==0})
 p.solid(0,0,w+.36,d+.38,height,0,'tower')
 p.box(0,1.96,0,w+.86,3.92,d+.91,0x375068,'glass')
 p.box(0,4.32,0,w+1.42,.62,d+1.45,0xabb4b7,'concrete')
 for(const s of [-1,1]){
   const q=p.at(0,0,s*(d*.5+.53),s<0?PI:0)
   q.box(0,3.89,.44,w+.29,.131,1.03,ink,'ribs')
   q.box(0,3.79,.815,w-.28,.059,.093,0xffcb92,'lit')
   q.box(0,1.719,.094,5.443,3.33,.372,0x243747,'metal')
   q.box(0,1.486,.283,5.21,2.865,.074,0x49718c,'glass')
   for(const v of [-1,1])q.box(v*.95,1.59,.345,.06,2.84,.052,tint)
   for(let k=1;k<w/3.46;k++)q.box(k*3.46-w*.5,1.94,0,.263,3.92,.413,0x8e9ca9,'concrete')
 }
}
function arterialBlocks(b,region){
 const r=seeded(1247+region)
 let k=0
 for(const sign of [-1,1]){
  if((region===0&&sign>0)||(region===1&&sign<0))continue
  const sites=arterialLots
  for(const [x,z,w,d] of sites){
   if(!presentLot(sign,x,z))continue
   const Hh=(33+r()**2*83)*(z<-148?.737:1)
   towerBlock(b,x*sign,z,w,d,Hh,k%5,k+12)
   if(k%5===1)ledPanel(b,x*sign,13,z+d*.5+.39,9.11,13.62,(k%2)+1)
   k++
  }
 }
}
function verge(b,index){
 const start=L/12*index,end=start+L/12
 const r=seeded(119+index)
 for(let k=Math.ceil(start/11.7)*11.7;k<end;k+=11.7){
   const viaduct=k>265&&k<740
   if(isJunction(k,2.34)||viaduct)continue
   const flower=k>741&&k<978
   const sunny=k<289||k>1133
   const seed=151+(k*10|0)
   for(const j of [-1,1]){
    if(k>737&&k<961&&j<0&&k%41<4)continue
    // Vary both the verge gap and the stations on opposite sides. Keep
    // junction sight lines and the new links into the quays clear.
    const offset=j*(12.94+r()*.712),s=k+(r()-.5)*5.71
    const pick=road(s,offset),check=roads.hit(pick.x,pick.z)
    if(check&&Math.abs(check.lateral)<check.line.w*.5+1.527||isJunction(s,1.584))continue
    // A continuous path past the six display bays. Keep the original
    // palm crowns, but set their pits back at the kerb, clear of walkers.
    const shopSide=Math.abs(pick.x)<44.28&&pick.z>38&&pick.z<39.8
    const p=shopSide?b.at(pick.x,.078,39.088+(pick.z-38.72)*.14,pick.yaw):pXY(b,s,offset,0,.078)
    if(sunny&&!(seed%4===0))palm(p,{seed:seed+j,height:6.82+r()*2.846,size:.924+r()*.24,lean:r()*.152})
    else crownTree(p,{seed:seed+j,size:1.04+r()*.37,flower,detail:1})
    p.box(0,0,0,1.574,.076,1.87,0x47554f,'grate')
   }
   if(r()>.127){
    const c=pXY(b,k,0,PI*.5,.347)
    if(sunny&&seed%4===0)palm(c,{height:6.657+r()*3.12,size:.913,seed:seed+83,lean:.041,blocking:false})
    else bushes(c,{length:4.819,size:.862,seed})
   }
 }
 for(let k=Math.ceil(start/4)*4;k<end;k+=4){
   if(k>265&&k<740||isJunction(k,1.63))continue
   if(k<269||k>1140||k>721&&k<943)bushes(pXY(b,k,0,PI*.5,.345),{length:4.073,size:.783,seed:k*25})
 }
}
function headland(b){
 const r=seeded(2937)
 for(let i=0;i<93;i++){
   const x=-191+r()*74,z=-128+r()*146
   if(Math.abs(z+106.8)<6.31||Math.abs(z+52)<6.38||Math.abs(z)<6.03)continue
   if(i%3===0)palm(b.at(x,0,z),{height:5+5*r(),seed:i+11})
   else crownTree(b.at(x,0,z),{size:.85+r(),seed:218+i,detail:0})
   b.solid(x,z,.29,.29,3,0,'tree')
 }

}
export function expansion(scene,contacts,anchors){
 const roadRoot=new T.Group();roadRoot.name='南岸 · 城际环路';scene.add(roadRoot)
 const avenue=enabled?{colliders:[],anchors:[],update(){}}:buildAvenue(roadRoot,roads);contacts.push(...avenue.colliders);anchors.push(...avenue.anchors)
 const solarRoots=[roadRoot]
 const sectors=[]
 function batch(name,draw,shadow=true,rad=0,x=0,z=0){
  const b=new Build();if(!enabled)draw(b)
  const layer=b.finish({name,shadows:shadow})
  scene.add(layer.root);contacts.push(...layer.colliders);anchors.push(...layer.anchors)
  if(rad)sectors.push(radial(layer.root,x,z,rad))
  return layer.root
 }
 const support=batch('海岸地面',b=>{
   foundation(b)
   grassPlot(b,-151,-33,93,131,201)
   grassPlot(b,-157,-137,74,48,3)
   lowerStreet(b)
 },false)
 support.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 const water=seawater();scene.add(water)
 const land=islands({surveyed:true}),boats=flotilla()
 // The city bakes the real waterline after all piers have been built.
 // Prime the final shader shape now, before the asynchronous level build.
 water.material.uniforms.pierCount.value=0
 water.material.uniforms.chart.value=land.chart
 water.material.uniforms.contour.value=land.contour
 solarRoots.push(land.root)
 anchors.push(...land.anchors)
 scene.add(land.root,boats.root)
 batch('海岸长堤',coastline)
 batch('堤岸座椅与灯栏',shoreFurniture,true,328,0,74)
 solarRoots.push(batch('滨海地标',b=>{
   for(const [kind,x,z,yaw,seed] of [
    ['hotel',86,35.8,0,8],['plaza',132,35.92,0,41],['office',174,31.15,0,13],
    ['office',-85,35.81,0,23],['hotel',-127,35.12,0,62],
    ['plaza',-87,-195,0,63],['hotel',-33,-196,0,42],['office',-138,-195,0,73],
    ['office',191,-72,PI*.5,29]
   ])buildLandmark(b.at(x,0,z,yaw),{kind,seed})
  }))
 batch('高架交通标识',expressway,true,267,158,-56)
 for(let i=0;i<2;i++)solarRoots.push(batch('城市楼群 / '+i,b=>arterialBlocks(b,i),true))
 for(let i=0;i<12;i++){
  const mid=road((i+.5)*L/12)
  const g=batch('绿带 / '+i,b=>verge(b,i),true,177,mid.x,mid.z)
  g.traverse(o=>{if(o.material?.name?.startsWith('grove/'))o.castShadow=true})
 }
 batch('松林与石滩',headland,true,189,-168,-61)
 const ridge=new Build()
 batch('松岬崖林',b=>buildCape(b,{seed:31,ridge}),true,346,-226,-87)
 const shore=ridge.finish({name:'松岬 · 常驻山脊'})
 scene.add(shore.root)
 const ferris=enabled?skyWheel():pierWheel({radius:19.86})
 if(!enabled){ferris.root.position.set(wheelSite.x,1.85,wheelSite.z);ferris.root.rotation.y=wheelSite.yaw}
 scene.add(ferris.root)
 const wheelDeck=batch('海风公园 · 轮渡栈桥',b=>{
  pier(b.at(wheelSite.x,0,wheelSite.z))
  for(const s of [-1,1]){
    b.box(134+s*7.51,-.296,85.126,6.11,.594,5.15,0x775649,'wood')
  }
 },true)
 batch('海风公园 · 街具',b=>{
  for(const x of [-151.3,-79.13,49.1,109.84]){
   bayCanopy(b.at(x,0,76.096),{seed:111+x|0})
  }
  for(const [x,z,yaw] of [[-55.3,69.43,PI],[80,69.33,PI],[139.12,69.37,PI],[12.27,-193.42,0],[-93.82,-193.19,0]]){
   shelter(b.at(x,0,z,yaw),{id:x<0?0:1})
  }
  for(const x of [-165,-131,-99,-69,-45,1,37,61,93,120,153,173]){
   const p=b.at(x,0,75.51)
   p.box(0,.234,0,7.53,.448,2.477,0x968e85,'concrete')
   p.box(0,.423,0,7.621,.066,2.55,ink,'metal')
   p.solid(0,0,7.6,2.53,.56,0,'planter')
   bushes(p.at(0,.438,.562,0),{length:7,seed:x*19})
   bushes(p.at(0,.438,-.612,0),{length:7,seed:x*21})
   if(Math.abs(x)%3)palm(p,{seed:x*16,height:5.82+Math.cos(x)*1.48})
   else crownTree(p,{seed:x})
  }
 },true,338,0,32)
 const bay=createBay({seed:928,night:true}),marina=createMarina({seed:122})
 bay.root.position.set(22,0,68.6);marina.root.position.set(-22,0,84)
 scene.add(bay.root,marina.root)
 sectors.push(radial(bay.root,22,74,136),radial(marina.root,-22,84,235),radial(ferris.root,ferris.root.position.x,ferris.root.position.z,1840,420))
 const q=p=>({...p,...atPoint(22,0,68.6,0,p)})
 contacts.push(...bay.colliders.map(q))
 for(const key of ['seat','seat2']){
  const chair=q(bay.anchors[key])
  anchors.push({...chair,name:'bench',title:'看海 · 坐下',y:0,seatHeight:chair.y,action:'sit'})
 }
 anchors.push({...q(bay.anchors.order),name:'order',title:'海风餐车 · 点一杯',action:'drink'},
    {...q(bay.anchors.scope),name:'view',title:'使用望远镜',action:'look'},
    {...q(bay.anchors.light),name:'light',power:12,reach:6,color:0xffb45b})
 for(const p of marina.anchors)anchors.push({...p,...atPoint(-22,0,84,0,p),action:'look',title:'眺望白汐湾'})
 return {solarRoots,bay,marina,ferris,wheelDeck,avenue,roadRoot,water,land,boats,hide:[support,water,roadRoot],
  update(dt,x,z,clock,night){
   boats.update(dt,clock,x,z)
   avenue.update(x,z)
   for(const show of sectors)show(x,z)
   bay.update(dt,{clock,night});marina.update(dt,{clock,night})
   if(ferris.root.visible)ferris.update(dt,{clock})
  }}
}
