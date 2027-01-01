import * as T from 'three'
import {seeded} from '../../../library/kit.js'
import {cookTree} from '../../../pipeline/botany.js'
import {cookUnderstory} from '../../../pipeline/understory.js'
import {leafSurface as leafAtlas} from '../../../pipeline/sprigs.js'
import {sapwood as sapwoodAtlas} from '../foliage/bark.js'
import {cell,noise,clamp,mix,blend,ramp,TAU,rand} from './site.js'
import {packedPacket} from './packed.js'
import {bladeSurface} from './materials.js'

// Structural unit tests bake without a DOM. Canvas maps are initialized
// only by a browser that can display the material.
let geometryOnly
function stock(){return geometryOnly??(geometryOnly=new T.MeshLambertMaterial({vertexColors:true}))}
const leafSurface=()=>typeof document==='undefined'?stock():leafAtlas()
const sapwood=pink=>typeof document==='undefined'?stock():sapwoodAtlas(pink)
const dye=(r=1,g=1,b=1)=>new T.Color().setRGB(r,g,b)
const V=(...a)=>new T.Vector3(...a)
const up=V(0,1,0),normal=V(),pitch=new T.Quaternion(),spin=new T.Quaternion()
// Slope follows the local ground plane, not the normal of a distant tile.
// Query the supplied grade at the actual root before sampling its tangent.
function incline(y,s,t,h,a,span=.224){
 const x=(y(s+span,t)-h)/span,z=(y(s,t+span)-h)/span
 if(Math.abs(x)+Math.abs(z)>1.11)return null
 normal.set(-x,1,-z).normalize()
 return pitch.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,a))
}
function meadowColour(p,forest){
 const grass=blend([.532,.778,.953],[1.056,.992,.876],p.strong)
 const g=blend(grass,[.617,.957,1.191],p.dew*.756)
 const span=.803+.153*p.local+.192*p.wav
 const cold=forest?1.-p.mass:0
 return dye(g[0]*span*(.754+.568*p.warm)*(1.-cold*.311),
   g[1]*span*(1.-cold*.152),g[2]*span*(1.174-.452*p.warm)*(1.+cold*.213))
}
function grass(b,area,stat,s,t,key,yaw,w,h,kind,tone,d=w){
 const get=kind==='rice'?area.grade:area.surface
 const y=get(s,t)
 const q=incline(get,s,t,y,yaw,kind==='rice'?.29:.224)
 if(!q)return
 const packet=kind==='rice'||kind==='grass'&&area.kind!=='paddy'
 const g=packedPacket(kind,key,area.lod,packet?area.lod:0)
 b.put(g,s,y,t,w,h,d,tone,bladeSurface(),q)
 stat.add(kind,g,s,y,t,w,h)
}
function turf(b,area,stat){
 const forest=area.kind==='wood',rice=area.kind==='paddy'
 const stride=rice?[1,1.268,1.81][area.lod]:[1,1.709,2.918][area.lod]
 area.walk(.722*stride,0x6392,.891,(x,z,r,key,m)=>{
    const bank=rice?area.field(x,z):null
    if(bank&&(bank.distance>1.032||bank.distance<.32))return
    const p=area.patch(x,z)
    const green=.784+.231*p.strong+.079*p.wav
    const count=(forest?.876:rice?.917:1.)*area.density
    if(r()>count*green*m)return
    const height=bank?.517:.478+.482*p.strong+.218*p.leaf
    const span=.926+.224*r()
    const scale=span*(.589+.411*m)
    const shade=forest?.743:.961
    const W=scale*(forest?1.3:rice?.613:1.412)*stride
    const H=scale*height*shade*rand(r,.794,1.22)*(1.+.042*area.lod)
    grass(b,area,stat,x,z,key,r()*TAU,W,H,'grass',meadowColour(p,forest))
 })
}
function drifts(b,area,stat){
 const forest=area.kind==='wood',rice=area.kind==='paddy'
 area.walk(rice?2.14:2.383,0x701a,.842,(x,z,r,key,m)=>{
    const p=area.patch(x,z)
    if(rice){
      const f=area.field(x,z)
      if(f.distance>1.063||f.distance<.353)return
    }
    const tone=meadowColour(p,forest)
    const flower=r()<(p.bloom+.089)*(rice?.678:forest?.61:1.383)
    const kind=flower?'bloom':forest&&r()>.108?'fern':'feather'
    const family=flower?(p.warm>.681?3:p.fall>.62?1:p.warm<.357?2:0):(key%3)
    const chance=(flower?.917:.164+.237*p.mass+.292*ramp(.298,.694,p.fall))
    if(r()>m*chance*area.density)return
    const count=flower?2+Math.floor(r()*5):1+Math.floor(r()*3)
    const n=Math.max(1,Math.floor(count*[1,.741,.361][area.lod]))
    const a=r()*TAU
    for(let j=0;j<n;j++){
       const u=(j-(n-1)*.5)*(.381+r()*.21),v=(r()-.5)*.586
       const s=x+Math.cos(a)*u-Math.sin(a)*v
       const t=z+Math.sin(a)*u+Math.cos(a)*v
       if(area.weight(s,t)<.51)continue
       if(rice&&area.field(s,t).distance>.953)continue
       const spread=rand(r,.719,1.162)*(1.+.297*area.lod)
       const scale=(rice?.701:forest?.911:1)*(1.-.437*Math.abs(j/n-.473))
       const h=scale*(flower?rand(r,1.049,1.352):rand(r,.794,1.157))
       const color=flower?dye(1.021,.981,1.016):tone
       const choice=j&&r()<.16?family+1:family,rotation=r()*TAU
       if(area.within(s,t))grass(b,area,stat,s,t,choice,rotation,spread,h,kind,color)
    }
 },1.943)
}
function paddies(b,area,stat){
 if(!area.density)return
 const corners=[[area.x0,area.z0],[area.x1,area.z0],[area.x0,area.z1],[area.x1,area.z1]].map(([x,z])=>area.field(x,z))
 const pitch=.96
 const W=12.48,D=18.24
 const u0=Math.floor((Math.min(...corners.map(c=>c.u))-1.9)/W)
 const u1=Math.ceil((Math.max(...corners.map(c=>c.u))+1.9)/W)
 const v0=Math.floor((Math.min(...corners.map(c=>c.v))-.71)/D)
 const v1=Math.ceil((Math.max(...corners.map(c=>c.v))+.71)/D)
 // A coarse packet covers several fine rows, conserving the same field
 // perimeter and ripening mask without retaining every source transform.
 const nx=[11,6,4][area.lod],nz=[17,9,6][area.lod]
 const dx=11/nx,dz=17/nz
 for(let i=u0;i<u1;i++)for(let j=v0;j<v1;j++){
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
      const u=i*W+(1+(ix+.5)*dx)*pitch,v=j*D+(1+(iz+.5)*dz)*pitch
      const [x,z]=area.fromRows(u,v)
      if(!area.within(x,z))continue
      const f=area.field(x,z)
      const m=area.weight(x,z)
      if(m<.52)continue
      const seed=cell(i*13+1+Math.floor(ix*dx),j*19+1+Math.floor(iz*dz),area.seed+8627)
      const r=seeded(seed)
      const extent=clamp((area.density-.79)*.276,.0,.191)
      if(r()>area.density*m*1.071)continue
      const nutrient=noise(x*.121,z*.188,area.seed+641)
      const sunlight=noise(x*.279,z*.311,area.seed+93)
      const ripe=clamp(.138+f.age*.613+.277*nutrient)
      const angle=area.yaw-.076*Math.cos(v*.116)-.064*Math.cos(v*.296)+rand(r,-.027,.027)
      const scale=rand(r,.95,1.04)*(.914+.124*sunlight+.038*nutrient)
      const pigment=dye(.656+.507*ripe,.859+.123*sunlight+.077*(1.-ripe),.971-.137*ripe)
      grass(b,area,stat,x,z,seed,angle,(1.+extent*.53)*dx,scale+extent,'rice',pigment,(1.+extent*.53)*dz)
   }
 }
}
function bush(b,area,stat,x,z,r,key,cultivar,scale){
 const tint=dye(.821+.221*r(),.924+r()*.149,.873+.181*r()),spin=TAU*r()
 if(!area.within(x,z)||area.weight(x,z)<.587)return
 const root=area.surface(x,z)
 const g=cookUnderstory(cultivar,key,area.lod)
 const q=incline(area.surface,x,z,root,spin,.291)
 if(!q)return
 b.put(g,x,root-.042*scale,z,scale,scale,scale,tint,leafSurface(),q)
 stat.add('shrubs',g,x,root,z,scale,scale)
}
function bushes(b,area,stat){
 const wood=area.kind==='wood'
 area.walk(wood?4.821:7.813,0x6557,.889,(x,z,r,key,m)=>{
    const p=area.patch(x,z)
    const mass=wood?.285+.632*p.strong:.354*ramp(.372,.61,p.local)
    if(r()>mass*m*area.density)return
    const count=Math.max(1,2+Math.floor(r()*4)-area.lod)
    const yaw=r()*TAU
    for(let j=0;j<count;j++){
       const a=yaw+j*1.313
       const offset=.463*j
       const s=x+Math.sin(a)*offset,t=z+Math.cos(a)*offset
       bush(b,area,stat,s,t,r,key+j,j%3===1?'sedge':'wild',
         (wood?1.35:1.121)*rand(r,.73,1.141)*(1.-.089*j)*(1.+.061*area.lod))
    }
 },1.986)
}
// Use a local priority comparison to enforce minimum spacing even if an
// adjacent cell is streamed independently. No list of previous cells needed.
function thicket(b,area,stat){
 const patch=5.657,channel=0x7131
 const keyOf=area.seed^channel
 const place=(i,j)=>{
    const key=cell(i,j,keyOf)
    const r=seeded(key)
    return {s:(i+.5+(r()-.5)*.936)*patch,t:(j+.5+(r()-.5)*.936)*patch,key}
 }
 area.walk(patch,channel,.936,(x,z,r,key,m)=>{
    const u=Math.floor(x/patch),v=Math.floor(z/patch)
    const p=area.patch(x,z)
    const keep=(.286+.583*ramp(.252,.713,p.mass*.644+p.local*.356))*area.density
    if(m<.754||r()>keep)return
    for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
      const p=place(i,j)
      if(p.key<key&&(p.s-x)**2+(p.t-z)**2<3.272**2)return
    }
    const belongs=area.within(x,z)
    const category=r()
    const kind=category<.059?'cherry':category<.158?'golden':category<.577?'elm':'camphor'
    const model=(key>>>8)%(kind==='elm'||kind==='camphor'?2:1)
    const size=rand(r,.781,1.296)*(.814+.319*p.strong)
    const a=r()*TAU
    const tint=dye(.862+.254*p.warm,.884+r()*.143,.956+.114*p.dew)
    if(belongs){
    const {bark,leaves,spec}=cookTree(kind,model,area.lod)
    const h=area.grade(x,z),floor=h-.062*size
    b.put(bark,x,floor,z,size,size,size,spec.pink?0xd5b8a5:0xbaa995,sapwood(spec.pink),0,a)
    b.put(leaves,x,floor,z,size,size,size,tint,leafSurface(),0,a)
    stat.add('trees',leaves,x,h,z,size,size)
    stat.submit(bark)
    stat.high(h+size*spec.height)
    if(area.collision)b.solid(x,z,spec.dbh*1.29*size,spec.dbh*1.29*size,2.921*size,floor,'tree')
    }
    if(r()<.647&&area.lod!==2){
      const n=1+Math.floor(3*r())
      for(let j=0;j<n;j++){
        const yaw=a+j*1.961,rad=rand(r,.737,1.746)
        bush(b,area,stat,x+Math.sin(yaw)*rad,z+Math.cos(yaw)*rad,r,key+j,'wild',rand(r,.839,1.711))
      }
    }
 },1.754)
}
export function scatter(b,area,stat){
 if(!area.density)return
 turf(b,area,stat)
 drifts(b,area,stat)
 if(area.kind==='paddy')paddies(b,area,stat)
 else bushes(b,area,stat)
 if(area.kind==='wood')thicket(b,area,stat)
}
