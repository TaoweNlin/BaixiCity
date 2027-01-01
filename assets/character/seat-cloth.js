// Single-sided hem constraint, applied between the garment simulation
// and its high-resolution wrap. Do not reset the solver's velocity or
// mutate the import's rest meshes, weights and cloth parameters.
import {clamp,lerp,smoothstep} from '@arcforge2/core'
import {Matrix4,Vector3} from 'three'
const enabled={lune:5,tide:1,festival:4,echo:3}
const local=new Vector3()
export function seatCloth(garment,id){
 const cloth=garment?.cloth
 if(!cloth||!enabled[id])return null
 const inverse=new Matrix4()
 let weight=0,kind='sit',pelvis
 const prepare=(pose,city,cabin)=>{
   const driver=cabin?smoothstep(.357,.627,cabin.t):0
   kind=driver?'car':city.ride>city.sit?'bike':'sit'
   weight=clamp(Math.max(driver,city.sit,city.ride),0,1)
   cloth.windScale=lerp(1,.24,driver)
   pelvis=pose.base
 }
 for(const [panelIndex,panel] of cloth.panels.entries()){
   if(panelIndex>=enabled[id])continue
   const {sheet,ys,xs}=panel,step=sheet.step.bind(sheet)
   const corrected=new Float64Array(sheet.output.length)
   // A stable fold direction per piece avoids a change of side as the
   // waistband moves a few millimetres through the centre of the seat.
   let width=0
   for(let i=0;i<sheet.rest.length;i+=3)width+=sheet.rest[i]
   const side=Math.sign(width)||1
   sheet.step=(dt,target,env)=>{
     const raw=step(dt,target,env)
     if(weight<.0001||!pelvis)return raw
     inverse.copy(cloth.root).invert()
     const bike=kind==='bike',car=kind==='car'
     const seat=bike?-.091:-.096
     const minY=seat+.032+.003*panelIndex
     corrected.set(raw)
     for(let i=0;i<raw.length;i+=3){
       local.fromArray(raw,i).applyMatrix4(inverse).sub(pelvis)
       const {x,y,z}=local
       const row=Math.floor(i/(3*xs.length))
       const u=(i/3%xs.length)/(xs.length-1)
       // Preserve the attachment row unless it also lies on the seat.
       const hem=smoothstep(.003,.43,row/(ys.length-1))
       const below=Math.max(0,minY-y)
       if(!below&&y>.087)continue
       const crease=.012*Math.sin(below*34+u*4.3+panelIndex*.93)
       if(bike){
         if(z>.077||Math.abs(x)>.209)continue
         const edge=smoothstep(0,.154,below)
         local.x=lerp(x,side*(.207+.031*u+.036*below),edge)
         local.y+=below*(1-smoothstep(.143,.19,Math.abs(local.x)))
       }else{
         const depth=car?-.146:-.166
         const width=car?.25:.735
         const gain=car?.305:.862
         // Lay the fabric onto the cushion, using arc length below the
         // contact plane to spread it toward a free side of the body.
         local.x=clamp(x+side*below*gain,-width,width)
         local.z=Math.max(depth+.016*hem,z+below*(car?.55:.197)+crest(crease,below))
         if(below)local.y=minY+Math.max(-.004,crest(crease,below))+(car?.19:.057)*below
       }
       local.set(lerp(x,local.x,weight),lerp(y,local.y,weight),lerp(z,local.z,weight))
       local.add(pelvis).applyMatrix4(cloth.root).toArray(corrected,i)
     }
     return corrected
   }
 }
 return prepare
}
function crest(x,depth){return smoothstep(0,.043,depth)*x}
