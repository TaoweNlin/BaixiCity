import {Build,PI,atPoint,drawOnce,decalText} from '../library/kit.js'
import {festivalString,booth} from '../library/festival.js'
import {outdoorRadio,visualizer} from '../library/radio.js'
import {garland,patioTable} from '../library/veranda.js'
import {market} from '../library/market/index.js'
import {bench,bin,bollard} from '../library/street.js'
import {bed,shadeTree} from '../library/parkway.js'
import {standee} from '../library/marquee.js'
import {finish} from '../pipeline/finish.js'
const transmitter={x:391.839,z:-76.962,yaw:3.0392}
const positions=[
 {kind:'grill',x:375.17,z:-87.083,yaw:.193},
 {kind:'ice',x:380.226,z:-87.714,yaw:-.027},
 {kind:'kiosk',x:399.835,z:-81.522,yaw:-1.752}
]
const top=0x993e26,dye=0xe89961,steel=0x1d374a
function square(b,lod){
 const p=b.at(386.175,0,-83.318,.067)
 p.box(0,-.034,0,30.298,.084,10.926,0xfff4ec,finish('bricks'))
 p.box(1.09,.011,-.428,26.27,.007,3.211,0xf8f2e3,finish('sandstone'))
 for(const s of [-1,1]){
   p.box(1.11,.018,-.428+s*1.665,26.261,.011,.157,0xd08951,'ceramic')
   p.box(1.11,.021,-.428+s*1.796,26.261,.011,.054,steel,'metal')
   if(lod<2)for(let k=0;k<19;k++){
     p.box(-11.221+1.337*k,.022,-.428+s*1.522,.26,.018,.042,steel,'metal')
   }
 }
 const stage=b.at(transmitter.x,0,transmitter.z,transmitter.yaw)
 outdoorRadio(stage,{lod})
 for(const [j,q] of positions.entries()){
    if(j!==2)booth(b.at(q.x,0,q.z,q.yaw),{kind:q.kind,seed:j+27,lod})
    else market(b.at(q.x,0,q.z,q.yaw),{kind:'books',seed:4,lod})
 }
 // Short legs of the canopy define two different paths. Street furniture
 // fills out the perimeter and leaves the central strip open to pedestrians.
 for(const [x,z,yaw,width,sag,seed,h] of [
   [386.89,-85.933,.118,17.424,.773,5,4.49],
   [385.887,-80.739,-.037,19.217,.934,7,4.841],
   [371.751,-83.222,1.279,7.83,.521,12,4.223]
 ])festivalString(b.at(x,0,z,yaw),{width,sag,seed,h,lod})
 const at=(x,z,yaw=0)=>b.at(x,0,z,yaw)
 garland(at(385.251,-83.12,.317),{width:15.245,seed:12,start:4.61,end:4.327,sag:.707,lod,flags:true})
 for(const [x,z]of [[378.013,-80.728],[392.489,-85.499]]){
   b.rod(x,2.246,z,.057,4.55,steel,'metal')
   b.rod(x,.186,z,.184,.419,top,'coat')
   b.solid(x,z,.238,.238,4.519,0,'lamp')
 }
 for(const [x,z,a,shade] of [[389.356,-88.39,.261,true],[382.562,-79.048,2.954,false],[374.78,-81.311,-.439,true],[386.131,-77.633,3.059,false]]){
   patioTable(at(x,z,a),{seed:11+Math.round(x*3)%11,chairs:3,shade,lod,occupied:false})
 }
 const items=[
    [394.217,-88.412,.071,4.56,1.127,'cherry',16],
    [381.945,-76.681,3.272,6.361,1.281,'elm',24],
    [401.764,-76.271,3.315,4.679,1.447,'cherry',34],
    [369.369,-83.017,1.721,4.331,1.128,'golden',73]
 ]
 for(const [x,z,a,w,d,kind,k] of items){
    const q=at(x,z,a)
    bed(q,{w,d,seed:k,lod,flowers:true})
    shadeTree(q.at(w*.193,.344,-.021),{size:.877,kind,lod,seed:k,pit:false})
 }
 bench(at(398.441,-88.117,-.192),{shade:1})
 bench(at(400.585,-78.224,-2.967),{shade:2})
 bin(at(398.127,-86.116,-.153))
 bin(at(372.456,-86.382,.29))
 if(lod!==2){
   standee(at(387.307,-79.476,2.831),{id:5,w:.661,seed:4})
   standee(at(382.551,-86.002,-.273),{id:2,w:.598,seed:8})
   for(let j=0;j<3;j++)bollard(at(370.486+j*.221,-86.184+j*1.277),{stripe:0xff825b})
 }else{
    for(const [x,z,a,w] of [[387.307,-79.476,2.831,.661],[382.551,-86.002,-.273,.598]])b.at(x,0,z,a).solid(0,-.114,w+.088,.597,1.33,0,'city.board')
    for(let j=0;j<3;j++)b.solid(370.486+j*.221,-86.184+j*1.277,.16,.16,.85,0,'bollard')
 }
 if(lod===0){
    const plate=drawOnce('白汐夜集 / 地贴',1024,236,(g,w,h)=>{
       g.fillStyle='#1e333e';g.fillRect(0,0,w,h)
       g.lineWidth=7;g.strokeStyle='#efc77a';g.strokeRect(12,12,w-24,h-24)
       decalText(g,'杏 花 夜 集',w*.5,88,108,'#ffedc6',799,680)
       decalText(g,'F O L D E D    T I D E    /    F M   8 8 . 7',w*.5,185,42,'#efc77a',766,730,'Segoe UI')
    },{unlit:false})
    p.plane(11.931,.024,-.366,2.43,.631,0xffffff,plate,-PI*.5,-PI*.5)
 }
}
function residentSet(add){
 const stand=(q,mode,seed,role='passenger',extra={})=>{
    const n=add([[q.x,q.z,q.y||0,q.yaw]],role,'day',seed,0,true)
    n.idle=mode;Object.assign(n,extra)
    return n
 }
 for(const [j,q] of positions.entries()){
   if(q.kind==='kiosk')continue
   stand(atPoint(q.x,0,q.z,q.yaw,{x:-.271,z:-.099}),'wipe',102+j*11,'clerk',{fixed:true,vendor:q.kind})
 }
 stand({...transmitter,y:.548},'wipe',96,'clerk',{fixed:true,vendor:'radio'})
 stand({x:394.658,z:-80.643,yaw:-.491},'sip',251,'passenger',{prop:'cup',holdCup:true})
 stand({x:389.117,z:-81.018,yaw:.271},'phone',74,'commuter')
 stand({x:376.556,z:-84.686,yaw:2.017},'talk',33,'passenger',{partner:0})
 stand({x:377.582,z:-85.196,yaw:-1.128},'talk',121,'commuter',{partner:1})
 stand({x:397.832,z:-81.039,yaw:1.901},'idle',16,'passenger',{bouquet:1})
 stand({x:384.479,z:-80.462,yaw:1.649},'sip',49,'passenger',{prop:'cup',holdCup:true})
 add([[385.216,-86.557],[387.468,-83.913],[393.113,-83.739],[396.875,-83.959],[399.436,-85.177],[399.963,-87.124],[396.628,-85.178],[388.205,-85.143]],'commuter','day',74,1)
 add([[371.052,-82.102],[374.867,-83.077],[378.943,-82.608],[382.289,-81.729],[386.798,-82.209],[383.621,-82.866],[378.547,-83.322],[374.836,-83.681]],'passenger','stroll',193,3)
}
export function nightYard(town){
 const b=visualizer()
 b.root.position.set(transmitter.x,0,transmitter.z);b.root.rotation.y=transmitter.yaw
 b.root.updateMatrixWorld(true);b.beat(0,false)
 const make=lod=>{
    const q=new Build();square(q,lod)
    return q.finish({name:'杏花夜集 / '+lod})
 }
 const base=town.store(town.cells.add({id:'live.night',x:385,y:2.477,z:-82.211,radius:20.99,reach:217,high:36.4,mid:95,base:2,make}))
 const yard={playing:false,song:3,started:0,signal:base.anchors.find(p=>p.action==='broadcast'),pedestrians:residentSet,
     toggle(t){
        yard.playing=!yard.playing
        if(yard.playing)yard.started=t
     }}
 town.fixed(transmitter.x,transmitter.z,4.119,b,96,()=>{})
 yard.update=(dt,t,p)=>{
    const d=Math.hypot(p.x-transmitter.x,p.z-transmitter.z)
    if(d>36)yard.playing=false
    if(d<102)b.beat(yard.playing?t-yard.started:t,yard.playing)
 }
 return yard
}
