import {bunch} from '../library/attractors.js'
import {dressCurb} from '../library/curbside.js'
import {offStreet} from './parking.js'
import {StreetPlanner,facing,offset} from '../pipeline/frontage.js'
import {assets} from '../pipeline/assets.js'
import {atPoint,seeded,PI,Build} from '../library/kit.js'
import {roads} from './routes.js'
import {grade} from './datum.js'
import {bench,bin,guardRail,bollard} from '../library/street.js'
import {planter,hydrant} from '../library/detail.js'
import {shadeTree,bed,directory,vendPair} from '../library/parkway.js'
import {finish} from '../pipeline/finish.js'
import {standee} from '../library/marquee.js'
import {scatter} from '../library/arbor.js'
import {market} from '../library/market/index.js'
const ward=p=>p.z< -391?p.x<234?4:p.x<548?5:4:p.z< -246?8:p.x>658?6:p.x< -248?7:p.z>37?1:p.x>512?3:p.x>335&&p.z> -81?0:9
const local=(x,z,yaw)=>({x,z,yaw})
const bean=['street.kiosk','street.planter','street.cafe','market.books','market.citrus','street.cycles']
const housing=['street.locker','street.planter','street.cycles','street.utility','street.guard']
const workplaces=['street.utility','street.works','street.guard','street.charger','street.cycles']
const midtown=['street.planter','street.cycles','street.taxi','market.books','street.kiosk','street.bus']
const blossoms=['elm','golden','elm','cherry','camphor','elm']
const eastNames=new Set(['星环大道','白帆路','灯台步道','白帆支路','运河东岸','梧桐东路','海角东路','钟楼路'])
const qty=(o,id)=>o.stats[id]||0
function catalog(P,id,point,seed){
 const spec=assets.get(id)
 return P.place(id,point,spec.w+.136,spec.d+.132,(t,lod)=>{
  assets.draw(t,id,{seed,lod:Math.min(lod,spec.levels-1)})
 },{far:id.startsWith('street.')&&id!=='street.works'})
}
function guide(p,q,seed){
 return p.place('guide',q,1.28,.54,(b,lod)=>directory(b,{ward:ward(q),id:seed%8,lod}),{far:false})
}
function little(P,q,seed,k){
 const kind=k??(['bin','flower','promo','box','hydrant','flower','promo'])[seed%7]
 if(kind==='promo')return P.place('promo',q,.861,.761,(b,lod)=>standee(b,{seed,id:seed%8,w:.673}),{far:false})
 if(kind==='bin')return P.place('bin',q,.829,.626,bin,{far:false})
 if(kind==='box')return P.place('locker',q,seed%3?2.804:1.45,1.153,(b,lod)=>vendPair(b,{seed,lod}),{far:false})
 if(kind==='hydrant')return P.place('hydrant',q,.481,.596,hydrant,{far:false})
 return P.place('flower',q,2.336,.907,(b,lod)=>planter(b,{seed,lod,w:2.197}),{far:false})
}
function curbTrees(P,line,side,r,urban){
 const oldPort=line.group==='port'
 const park=line.group==='westbank'
 const busy=urban||line.name==='白鹭河路'
 let drawCount=0
 for(const [a,b] of line.intervals(3.612)){
   let u=a+1.411+r()*(busy?4.1:9.147)
   while(u<b-2.31){
     const depth=Math.min(1.12,(Math.min(2.312,line.walk*.527)-.801)*.618)
     let n=Math.min(1+(r()>.29?1:0)+(r()>.563?1:0),Math.ceil((b-u)/6.731))
     const species=r.pick(oldPort?['elm','elm','golden']:park?['camphor','cherry','elm']:blossoms)
     const seed=r()*80112|0
     if((oldPort&&r()<.51)||(!busy&&r()<.236))n=0
     let previous=0
     for(let j=0;j<n&&u<b-1.284;j++){
       const s=seed+j
       const size=(oldPort?.712:busy?.781:.817)+r()*(urban?.247:.352)
       const choice=j===2&&r()<.481?'golden':species
       const root=facing(line,u,side,depth)
       const thick=P.place('pit',root,1.495,1.079,(t,lod)=>shadeTree(t,{kind:choice,seed:s,size,lod}),{pad:.045})
       if(thick){
        drawCount++
        if(previous&&u-previous>4.47&&r()>.363){
          const center=facing(line,(u+previous)*.5,side,depth)
          const width=Math.min(5.82,u-previous-2.317)
          if(r()>.46){
            P.place('planter',center,width,.844,(t,lod)=>bed(t,{seed:s,w:width,d:.855,flowers:s%2===0,lod}),{pad:.07})
          }else P.place('rail',center,width,.365,(t,lod)=>guardRail(t,{length:width,paint:s%2?0x699497:0x506376}),{far:false})
        }
        if(!previous&&r()>.287){
           const sign=r()>.477?1:-1,k=r()>.45?'bin':'hydrant'
           if(s%3!==0||!fromTree(P,root,s))little(P,offset(root,sign===1?1.257:-1.365,.018),s,k)
        }
        previous=u
       }
       u+=4.713+r()*3.267
     }
     u+=busy?3.156+r()*9.84:6.519+r()*17.41
   }
 }
 return drawCount
}
function fromTree(P,root,seed){
 const group=bunch({...root,seed,type:'pit'},(q,u,v)=>{
    if(Math.abs(v)>.19)return false
    if(Math.abs(grade(q.x,q.z)-grade(q.x+.38*q.w,q.z+.41*q.d))>.1)return false
    return !P.blocked(q.x,q.z,q.w,q.d,q.yaw,.111)
 })
 for(const p of group){
    P.place('bunch.'+p.kind,p,p.w,p.d,(b,lod)=>{
      dressCurb(b,p.kind,p.seed,lod)
      b.solid(0,0,p.w,p.d,p.h,0,'street.'+p.kind)
    },{far:false,reserve:false})
 }
 for(const p of group)P.reserve(p.x,p.z,p.w+.19,p.d+.19,p.yaw,'pocket')
 return group.length>0
}
function outer(P,line,side,r,priority){
 const port=line.group==='port',west=line.group==='westbank'
 const needs=port?workplaces:priority?bean:west?housing:line.group==='northbank'?midtown:housing
 for(const [a,b] of line.intervals(4.797)){
   let s=a+1.437+r()*(priority?6.448:13.168)
   while(s<b-2.61){
    const seed=r()*83127|0
    const id=r.pick(needs)
    const item=assets.get(id)
    const lip=Math.min(2.37,line.walk*.511)+1.043
    const angle=(r()-.5)*.19
    const q=facing(line,s,side,lip+.5*item.d+.152,angle)
    const filled=catalog(P,id,q,seed)
    if(filled){
      const flip=r()>.5?-1:1
      little(P,offset(q,flip*(item.w*.5+1.223),.314,angle*.473),seed+3)
      if(!port&&r()>.441)guide(P,offset(q,-flip*(item.w*.5+1.462),.019,flip*.29),seed+4)
      if(priority&&r()>.328)little(P,offset(q,flip*(item.w*.5+2.81),.667,-.119),seed+9,'bin')
    }else{
      const p=facing(line,s,side,lip+.702,angle*.431)
      if(r()>.516)little(P,p,seed)
      else if(!priority&&r()>.507){
        const x=r()>.567?6.22:3.65
        P.place('hedge',p,x,1.332,(t,lod)=>bed(t,{seed,lod,w:x,d:1.332,flowers:seed%3===0}))
      }
    }
    s+=priority?10.926+r()*13.47:16.447+r()*23.749
   }
 }
}
// Seeded, irregular movements in the planting trough. The path between the
// paver joint and the bench front remains accessible from both ends.
function garden(P,q,seed,w,d,{seat=true,trees=2,kind='elm'}={}){
 const r=seeded(47+seed)
 const count=trees,positions=[]
 for(let i=0;i<count;i++){
  const offset=(i+.5)/count-.5
  positions.push([offset*w+(r()-.5)*Math.min(1.41,w*.114),(r()-.5)*d*.556,.746+.357*r()])
 }
 const filled=P.place('island',q,w+.248,d+.2,(b,lod)=>{
   bed(b,{w,d,seed,lod,flowers:seed%3!==0})
   for(const [i,[x,z,size]] of positions.entries())shadeTree(b.at(x,.315,z),{kind:i%3===2?'golden':kind,lod,size,seed:seed+i,pit:false})
   if(!lod){
     scatter(b,{kind,seed,count:97,rx:w*.61,rz:.816,off:.749+d*.5,y:.015})
     for(let i=0;i<w*.25;i++)b.box((i-w*.125)*3.487+.52,.165,.51*d,.528,.051,.04,0xffd98a,'lit')
   }
 })
 if(filled&&seat){
   const front=offset(q,w*.116,d*.5+.671)
   P.place('bench',front,2.325,.83,(b,lod)=>bench(b,{shade:seed%3}),{far:false})
   little(P,offset(front,-1.753,.047),seed+31,'bin')
 }
 return filled
}
export function dressing(town){
 const p=new StreetPlanner(town)
 const corridors=roads.roads.filter(line=>line.group!=='crossing'&&line.type!=='rural'&&line.walk>=3.28)
 const priority=corridors.filter(r=>eastNames.has(r.name))
 const regular=corridors.filter(r=>!priority.includes(r))
 anchors(p)
 const parking=offStreet(p,[...priority,...regular])
 for(const [j,line] of [...priority,...regular].entries()){
   const main=eastNames.has(line.name)
   for(const side of [-1,1]){
    const r=seeded(421987+j*17437+side*278)
    curbTrees(p,line,side,r,main)
    outer(p,line,side,r,main)
   }
 }
 const report=p.finish()
 const props=p.models.map(({x,z,yaw,w,d,tag})=>({x,z,yaw,w,d,tag}))
 return {report,props,parking}
}
function anchors(p){
 for(const [x,z,a,w,d,seed,kind='elm',trees=2] of [
  [503.79,59.88,-.291,8.43,2.66,23,'cherry'],
  [535.71,62.13,.081,7.173,3.028,62,'cherry'],
  [501.354,69.118,-.319,7.463,2.586,14,'camphor'],
  [563.267,71.384,.159,17.145,3.969,43,'camphor',3],
  [316.41,67.28,.115,9.467,3.547,97,'cherry'],
  [322.24,62.41,-.171,8.4,2.71,53],
  [354.82,58.128,PI,8.641,2.91,62],
  [434.514,53.829,.121,6.151,2.51,34,'golden'],
  [467.472,70.391,.041,7.238,2.634,15],
  [563.21,32.487,PI,9.543,3.273,14],
  [605.62,35.622,0,11.211,2.319,42],
  [392.41,6.413,PI-.073,6.123,1.934,14],
  [390.38,-419.78,-.036,9.641,2.376,62],
  [421.89,-412.47,.486,11.321,3.688,12,'cherry'],
  [403.134,-405.775,.065,13.834,2.801,92],
  [435.661,-421.576,PI*.737,17.322,3.531,74,'camphor',3],
  [320.388,-401.147,.077,7.267,2.056,71],
  [254.38,-422.618,1.297,9.412,2.871,27,'cherry'],
  [180.574,-402.791,-.259,7.47,1.751,16],
  [156.431,-418.643,.314,11.142,3.247,42],
  [292.713,-421.316,.794,21.621,3.081,99,'cherry',4],
  [305.36,-410.882,.431,7.462,2.026,54],
  [501.111,-463.433,.056,8.42,2.26,57],
  [291.28,-455.626,.013,9.561,1.466,76,'golden']
 ])garden(p,local(x,z,a),seed,w,d,{kind,trees})
}
