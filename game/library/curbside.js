// Curbside props share forged paint, bilingual label and patina shaders
// with the station assets. The same physical bounds inform placement.
import * as T from 'three'
import {caseRings} from './subdivision.js'
import {Forge,streetMaterial} from '../actors/streetside/forge.js'
import {parcel,urn,litter} from '../actors/streetside/bits.js'
import {bicycle} from '../actors/streetside/mobility.js'
import {foot} from './kit.js'
import {plantBed} from '../pipeline/understory.js'
const shellCache=new Map(),catalog=new Map()
const ink=0x182936,soft=0xf3ebd8,steel=0x708288,amber=0xffb148
const hues=[0x247677,0xe0633f,0x30659a,0xf4c563,0x3d525b]
export const curbItems={
 cycle:[1.881,.537,1.121],bin:[.633,.492,1.048],bed:[1.187,.563,.746],
 parcel:[.595,.544,.693],pot:[.491,.44,.718],ad:[.668,.622,1.215],
 drain:[.856,.337,.009],crate:[.638,.426,.63]
}
export function rounded(w,h,d,r){
 const key=[w,h,d,r].join('/')
 let g=shellCache.get(key)
 if(g)return g
 const net=caseRings(w,d,h,r),p=[],idx=[],W=net[0].length-1,H=net.length
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    p.push(...net[y][x])
    if(y+1<H){
      const i=y*W+x,j=y*W+(x+1)%W
      idx.push(i,j,j+W,i,j+W,i+W)
    }
 }
 // Duplicate the cap rim to preserve a sharp normal at the stamped seam.
 for(const y of [0,H-1]){
    const c=p.length/3;p.push(0,y?h:0,0)
    for(let j=0;j<W;j++){
      p.push(...net[y][j])
      const i=c+1+j,k=c+1+(j+1)%W
      if(y)idx.push(c,i,k);else idx.push(c,k,i)
    }
 }
 g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
 shellCache.set(key,g);return g
}
function piece(kind,v,low){
 const key=kind+v+low
 if(catalog.has(key))return catalog.get(key)
 const b=new Forge(low,v),c=hues[v],turn=Math.PI*.5
 function cast(y,w,h,d,r,tint,mat='paint'){
   if(low)b.box(0,y+h*.5,0,w,h,d,tint,mat)
   else b.mesh(rounded(w,h,d,r),0,y,0,tint,mat)
 }
 if(kind==='cycle')bicycle(b,0,0,0,c,v)
 if(kind==='parcel'){
    parcel(b,0,.004,0,.531,.308,.439,.036)
    parcel(b,-.047,.317,.012,.34,.232,.281,-.138)
    if(!low)litter(b,.241,.137,'papers')
 }
 if(kind==='pot'){
    if(low){
       b.cylinder(0,.176,0,.139,.357,soft,'paint',0,1.175,8)
       b.ball(0,.491,0,.313,.373,.33,0x578962,'plant',0,true)
    }else urn(b,0,.002,0,c)
 }
 if(kind==='bin'){
    cast(.012,.536,.126,.409,.102,ink,'metal')
    cast(.088,.563,.848,.445,.088,c)
    cast(.868,.593,.146,.491,.073,ink,'rubber')
    b.box(0,.742,.217,.411,.126,.021,ink,'rubber',.02)
    b.box(0,.817,.231,.43,.023,.058,steel,'alloy',.009)
    b.label('brand',0,.469,.224,.211,.209)
    if(!low){
       b.label('code',.177,.654,.226,.068,.067)
       b.label('stripe',0,.891,.248,.383,.046)
       for(let j=-3;j<=3;j++)b.box(j*.049,.218,.224,.022,.075,.006,ink,'rubber',.003)
       for(const s of [-1,1])b.box(s*.284,.581,0,.023,.032,.144,steel,'metal',.009)
    }
 }
 if(kind==='bed'){
    cast(.01,1.055,.132,.467,.075,ink,'metal')
    cast(.064,1.164,.359,.551,.109,v%2?soft:0x4a6c71,'stone')
    cast(.391,1.18,.049,.562,.092,steel,'metal')
    b.box(0,.437,0,1.084,.015,.477,0x5b4934,'wood')
    b.label('park',-.381,.232,.278,.149,.164)
    if(low)for(let j=-2;j<=2;j++)b.ball(.191*j,.519,0,.292,.317,.429,j%2?0x64744f:0x5b895e,'plant',0,true)
 }
 if(kind==='ad'){
    const a=.199
    for(const j of [-1,1]){
       b.box(j*.298,.593,0,.043,1.168,.05,steel,'alloy',.007,[0,0,0])
       b.box(j*.288,.592,-.118,.031,1.181,.035,ink,'metal',.009,[a,0,0])
       b.line([j*.291,.133,-.216],[j*.291,.133,.091],.017,steel)
    }
    b.box(0,.719,.014,.627,.941,.064,c,'paint',.022,[-.049,0,0])
    b.label(['menu','fruit','times','metro','coffee'][v],0,.717,.049,.577,.865,[-.049,0,0])
    if(!low){
      b.box(0,1.206,-.017,.667,.042,.104,ink,'metal',.013)
      b.box(0,.202,.023,.589,.037,.071,amber,'paint',.006)
      b.label('sale',.157,1.107,.055,.219,.087,[0,0,-.142])
    }
 }
 if(kind==='crate'){
    for(let k=0;k<(v%2?1:2);k++){
       const h=k*.236,t=b.at(0,h,0,k*.055)
       t.box(0,.117,0,.567,.224,.376,c,'paint',.022)
       t.box(0,.232,0,.591,.026,.409,ink,'rubber',.008)
       t.label('serial',.096,.159,.19,.151,.071)
       if(!low)for(let j=-5;j<=5;j++)t.box(j*.042,.093,.191,.016,.073,.007,ink,'rubber')
    }
    if(!low)for(let i=0;i<3;i++)for(let j=0;j<5;j++){
       const x=(j-2)*.105,y=(v%2?.238:.477)+.013*Math.sin(i+j*8.65)
       b.ball(x,y,(i-1)*.108,.106,.107,.103,(j+i)%2?0xdf7929:0xf6a337,'paint')
       b.ball(x+.021,y+.051,(i-1)*.108,.039,.013,.018,0x639556,'plant',.34,true)
    }
 }
 if(kind==='drain'){
    b.box(0,.0022,0,.855,.005,.336,0x263137,'rubber')
    for(const s of [-1,1])b.box(0,.006,s*.153,.854,.008,.018,steel,'metal')
    for(let i=-10;i<=10;i++)b.box(i*.039,.006,0,.021,.007,.305,0x526167,'metal',0,[0,.08,0])
    if(!low)litter(b,.361,-.109)
 }
 const g=b.done().main
 g.name='街边 · '+key;catalog.set(key,g);return g
}
// Warm the four shared curved shells before the first sector is drawn.
// Mesh data is reused across all paint schemes and street blocks.
export function prepareCurb(){
 for(const key of ['bed','bin'])piece(key,0,false)
}
export function dressCurb(b,kind,seed,lod=0){
 const low=lod>0,v=seed%5
 b.put(piece(kind,v,low),0,0,0,1,1,1,0xffffff,streetMaterial(false,low?1:0))
 if(!low&&kind==='bed')plantBed(b.at(0,.43,0),{kind:'hydrangea',length:1.03,depth:.457,seed,size:.766,lod:0,mulch:true})
 if(kind!=='drain'&&!low){
    const [w,d]=curbItems[kind];foot(b,0,0,w*1.382,d*1.643)
 }
}
