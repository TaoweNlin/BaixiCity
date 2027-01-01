import {Vector3} from 'three'
import {seeded,foot} from '../kit.js'
import {treeGrill} from '../detail.js'
import {arbor,scatter} from '../arbor.js'
import {drawCrown} from '../../actors/research/canopy/index.js'
import {plantBed} from '../../pipeline/understory.js'
import {finish} from '../../pipeline/finish.js'
import {species} from '../../pipeline/botany.js'

// Stable planting numbers keep the rest of the street unchanged if a tree moves.
const all=[
// High, wind-swept groups on the curb. The sun comes over the harbour
// and projects them onto the outer lane, with gaps for each junction.
 [0,-154.7,65.14,1.33,1.12],[1,-142.47,65.01,1.21,.97,1],[2,-132.14,65.12,1.42,1.105],[3,-118.53,65.12,1.32,.998],
 [4,-94.8,65.12,1.47,1.029],[5,-82.61,65.1,1.265,1.086,1],[6,-71.29,65.166,1.237,1.012],
 [7,-43.44,65.116,1.33,1.109],[8,-38.611,65.098,1.073,.947,1],
 [9,-26.437,65.153,1.229,1.022],
 [13,10.376,65.08,1.217,1.085,1],[14,20.113,65.13,1.328,1.035],
 [15,32.771,65.071,1.288,1.077],[16,42.146,65.092,1.141,.97,1],[17,67.562,65.11,1.262,1.148],
 [18,77.773,65.118,1.063,.937,1],[19,91.28,65.091,1.252,1.1],[20,94.465,65.171,1.038,.917,1],
// The inland walk is narrower. Keep clear of shop entrances and the tram.
 [21,-154.63,38.91,1.09,1.14,1],[22,-133.96,38.938,1.117,.991],[23,-115.217,38.788,1.253,1.041],
 [24,-85.64,38.994,1.287,.973,1],[25,-72.646,38.914,1.42,1.01],
 [26,-42.455,39.058,1.157,.956,1],[27,-35.761,39.097,1.334,1.176],[28,-20.82,39.042,1.27,1.137],
 [29,-10.742,39.055,1.177,.998],[30,10.813,39.088,1.241,1.086,1],[31,22.42,39.031,1.266,1.057],
 [32,32.721,39.043,1.134,.96,1],[33,42.04,39.066,1.289,1.105],[34,68.321,38.957,1.313,1.082],[35,83.764,38.966,1.226,.939,1],
 [36,94.512,38.961,1.352,1.088],[37,121.431,38.923,1.056,.962,1],[38,139.889,38.997,1.232,.993],
// Each island is outside the continuous jogging lanes. The two long open
// intervals frame the lighthouse and the wheel from the road.
 [39,-138.81,70.444,1.485,1.054,0,6.34],[40,-121.6,69.74,1.27,1.107,1,3.57],[41,-112.847,70.39,1.233,.986,2,4.13],
 [42,-93.36,70.41,1.32,1.059,1,5.32],[43,-87.52,70.44,1.295,.987,0,4.23],[44,-66.43,70.29,1.375,1.126,0,5.73],
 [45,-48.246,69.932,1.281,1.065,0,3.933],[46,-41.91,70.167,1.265,.989,1,5.123],
 [47,-32.23,69.814,1.409,1.017,0,5.716],[48,-25.664,70.359,1.091,.995,1,3.461],
 [49,-17.008,69.094,1.132,.975,0,4.291],[50,-6.683,75.284,1.233,1.026,0,4.413],
 [52,36.337,69.464,1.18,1.01,0,3.412],[53,56.84,69.03,1.354,1.03,0,5.311],
 [54,63.284,69.106,1.241,1.055,2,4.68],[55,71.832,69.199,1.224,1.08,0,3.577],
 [56,90.365,69.138,1.249,.983,1,3.884],[57,101.29,69.054,1.352,1.089,0,5.044],
 [58,116.68,69.149,1.362,1.095,1,5.399],[59,125.76,69.192,1.237,.98,0,4.147],[60,146.11,69.152,1.146,1.056,2,3.994],
 [61,151.58,69.146,1.358,1.013,0,5.489],[62,161.767,70.412,1.353,1.16,1,4.47]
]
export const shoreTrees=all.map(([i,x,z,sx,sy,id=0,w=0])=>({
 x,z,sx,sy,w,kind:['camphor','elm','golden'][id],seed:137+133*i,variant:(i*3+(i>>1))%2,bed:w>0
}))
const dark=0x233641,wood=0xac693e,bronze=0x98764a
function planter(b,q,lod){
 const {w,seed}=q,r=seeded(seed)
 const d=q.z<69.4?1.15:1.429
 const lip=.353
 // A stone plinth with dark relief, bronze fixings and slats on one end.
 b.solid(0,0,w,d,.586,0,'bay.garden')
 b.box(0,.161,0,w,.338,d,0xd1c9b5,finish('fairface'))
 b.box(0,.068,0,w+.018,.102,d+.02,0x62574b,'stone')
 b.box(0,lip-.029,0,w+.022,.051,d+.031,dark,'metal')
 b.box(0,lip,0,w-.107,.024,d-.109,0x564231,'stone')
 for(const s of [-1,1]){
    b.box(0,lip+.01,s*(d*.5-.042),w+.016,.108,.102,0xeed9be,finish('curb'))
    b.box(s*(w*.5-.044),lip,.0,.114,.108,d-.084,0xe9dbbe,finish('curb'))
 }
 if(lod<2){
    const l=(w-.814)*.5
    for(const s of [-1,1]){
       const t=b.at(s*(l*.5+.353),lip,0)
       plantBed(t,{length:l-.109,depth:d-.23,kind:seed%3===1&&s<0?'hedge':'flower',size:.714+r()*.199,lod,mulch:false,seed:seed+31*s})
       if(!lod){
         for(let i=0;i<3;i++)b.box(s*(.593+i*.118),.162,-d*.5,.077,.083,.021,dark,'grate')
         b.box(.0,.203,s*(d*.5+.009),w-.214,.021,.03,bronze,'metal')
       }
    }
    foot(b,0,0,w+1.151,d+.89,.89,.005)
 }else b.box(0,.492,0,w-.203,.336,d-.167,0x426446,'green')
 if(w>4.69){
   const side=seed%2?1:-1,depth=.321
   for(let i=0;i<4;i++)b.box(w*side*.244,.454,(i-1.5)*.093-d*.5+depth*.5,w*.366,.11,.084,wood,'wood')
 }
}
export function coastalTree(b,q,lod){
 const {x,z,sx,sy,seed,variant,kind,bed}=q
 const y=bed?.006:.065
 const patch=b.at(x,y,z)
 if(bed)planter(patch,q,lod)
 else if(lod<2)treeGrill(patch,{lod})
 const head=seed*2.3986615
 const t=patch.at(0,bed?.352:0,0,head)
 const W=species[kind].dbh*1.281*sx
 if(!bed){
   patch.solid(0,0,W,W,2.62*sy,0,'tree')
   patch.boxes.at(-1).species=kind
 }
 // Both the shadow and the wind deformation use this very same scaffold.
 const scaleX=sx*(bed?1.03:1)
 t.xf.scale(new Vector3(scaleX,sy,scaleX))
 if(lod===2)drawCrown(t,{kind,variant,seed:variant,size:1})
 else arbor(t,{kind,seed:variant,size:1,lod,collision:false,pit:true})
 if(!lod){
   const r=seeded(seed*208)
   scatter(b.at(x+.307,y+.011,z,0),{kind,seed,count:bed?31:51,rx:1.899+r()*.76,rz:.58,y:.003,off:bed?1.032:.01})
 }
}
