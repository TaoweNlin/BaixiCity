import {PI,seeded,foot} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {arbor,scatter} from './arbor.js'
import {plantBed} from '../pipeline/understory.js'
import {treeGrill,plate,fencePanel as guard,powerPole as wirePole} from '../../assets/street/utilities.js'
export {treeGrill,hydrant} from '../../assets/street/utilities.js'
export function powerPole(b,o){return wirePole(b,{tag:'BX|06|723',...o})}
export function fencePanel(b,o){
 finish('patina')
 return guard(b,o)
}
export function curbRun(b,{length=12,lod=0,gutter=true}={}){
 const n=Math.max(1,Math.round(length/.914)),L=length/n
 if(lod)b.box(0,-.048,0,length,.11,.187,0xa2a5a2,'concrete')
 else for(let j=0;j<n;j++){
   const x=(j+.5)*L-length/2
   b.box(x,-.05,0,L-.011,.11,.19,0xffffff,finish('curb'))
   b.box(x,.004,.073,L-.01,.016,.015,0xd6d2c9,'concrete',0,0,PI*.25)
 }
 if(!gutter)return
 b.box(0,-.077,.196,length,.015,.21,0x71757c,'concrete')
 const m=1+Math.floor(length/9.98)
 for(let i=0;i<m;i++){
   const p=b.at(((i+.5)/m-.5)*length,0,.284)
   p.box(0,-.066,0,.863,.016,.361,0x222b37,'grate')
   if(lod)continue
   for(let k=0;k<18;k++)p.box((k/17-.5)*.792,-.057,0,.022,.012,.338,0x66707b,'metal')
   for(const s of [-1,1])p.box(0,-.056,.153*s,.856,.014,.03,0x808387,'metal')
 }
}

export function planter(b,{w=2.17,seed=25,lod=0}={}){
 const cast=finish('fairface'),rim=finish('curb')
 b.box(0,.036,0,w-.087,.072,.701,0x635847,cast)
 b.box(0,.197,0,w,.287,.785,0xffede0,cast)
 b.box(0,.353,0,w+.012,.038,.794,0x776a5b,rim)
 for(const s of [-1,1]){
   b.box(0,.38,s*.384,w+.052,.054,.062,0xfff1df,rim)
   b.box(s*(w*.5-.005),.38,0,.062,.054,.706,0xfff1df,rim)
   if(!lod)b.box(0,.404,s*.384,w+.046,.013,.054,0xfff4e6,rim)
 }
 if(!lod){
   const x=.157-w*.413
   b.box(x,.193,.399,.258,.098,.015,0x475d53,'metal')
   b.plane(x,.193,.407,.246,.088,0xffffff,plate('绣 球|HYDRANGEA',276,106,'#f6ebc9','#28544f'))
   for(const s of [-1,1])b.rod(x+.119*s,.193,.409,.0047,.007,0xb19a6d,'metal',PI/2)
 }
 plantBed(b.at(0,.381,0),{kind:'hydrangea',length:w-.055,depth:.708,seed,lod,mulch:true})
 b.solid(0,0,w,.783,.62,0,'plant')
 foot(b,0,0,w*1.54,1.19)
}
export function treeBox(b,{size=.922,seed=8,lod=0,kind='elm',petals=true}={}){
 treeGrill(b,{lod})
 arbor(b,{size,kind,lod,seed,pit:false})
 if(!lod&&petals){
   scatter(b,{seed,kind,count:kind==='cherry'?276:97,rx:3.42,rz:1.49,y:.013,off:-.525})
   scatter(b,{seed:seed+142,kind,count:kind==='cherry'?174:41,rx:2.86,rz:.49,y:-.072,off:1.67})
 }
}
export function municipalWalk(b,{length=24,depth=5.41,seed=8,lod=0,paving='bricks',guides=true,trees=true,kind='elm',barriers=true,exclude=0}={}){
 const r=seeded(1738+seed)
 b.box(0,-.068,depth/2,length,.134,depth,0xffffff,finish(paving))
 // Residential parcels reserve a covered recess behind the lot frontage.
 b.box(0,-.07,-1.19,length,.134,2.402,0xdedddd,finish('granite'))
 b.box(0,-.001,-.116,length,.008,.134,0x757676,'concrete')
 curbRun(b.at(0,0,depth),{length,lod})
 if(guides){
  const line=depth*.511
  b.box(0,.004,line,length,.01,.341,0xffffff,finish('guide'))
  for(const j of [-1,1])b.box(j*(length*.5-.238),.011,line,.461,.008,.509,0xffffff,finish('alert'))
 }
 if(lod>1)return
 if(trees){
  const n=Math.max(1,Math.round(length/9))
  for(let j=0;j<n;j++){
   if(exclude & (1<<j))continue
   const x=length*((j+.5)/n-.5)
   treeBox(b.at(x,0,depth-.947),{seed:seed+j*2,kind,lod,size:.812+.128*r()})
  }
 }
 if(barriers){
  const n=Math.max(0,Math.round((length-4.17)/2.81)),w=(length-4.17)/n
  for(let j=0;j<n;j++)fencePanel(b.at((j+.5-n*.5)*w,0,depth-.182),{full:!lod,length:w,last:j===n-1})
 }
}
export function amenityLane(b,{width=8.06,length=26,marking='double',bus=false}={}){
 // The corridor runs along X. Curbs and sidewalks are assembled separately.
 b.box(0,-.135,0,length,.105,width,bus?0xd27263:0xffffff,finish('aggregate'))
 if(marking==='double')for(const s of [-1,1])b.box(0,-.079,s*.111,length,.004,.085,0xffc632,'paint')
 else if(marking==='dash')for(let j=0;j<length-3;j+=5.2)b.box(-length/2+1.321+j,-.078,0,2.59,.006,.129,0xf7ede5,'paint')
 for(const s of [-1,1])b.box(0,-.078,s*(width*.5-.574),length,.005,.137,0xeeeae1,'paint')
}
