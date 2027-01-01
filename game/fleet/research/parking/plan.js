import {seeded,PI} from '../../../library/kit.js'

// Local metres. The public drive always enters from z = +2.9. The deck and
// the parked vehicles must share this elevation above the terrain transform.
export const parkingY=.012
export const plan={
 short:{centres:[-2.65,0,2.65],width:2.65,stop:-1.781,track:.769,paint:0xffb04b},
 ev:{centres:[-2.081,2.081],width:2.978,stop:-1.845,track:.798,paint:0x6ce4c7},
 loading:{centres:[-2.414,.652],width:3.066,stop:-1.878,track:.841,paint:0xffb334}
}
// Axle offset and tyre radius of the real fleet bodies, front = local +Z.
// Keeping a dark line of air at the front face of each stop avoids clipping
// the tyre even at the maximum parking yaw and the lowest suspension pose.
export const axle={
 mini:[1.15,.295],hatch:[1.239,.32],suv:[1.4275,.413],coupe:[1.359,.344],
 sedan:[1.418,.332],van:[1.593,.371]
}
const s0=['mini','hatch','sedan']
const e0=['coupe','mini','sedan','hatch'],e1=['mini','hatch','sedan']
const l1=['van','hatch','suv']
export function parkingLayout({kind='short',seed=1}={}){
 const p=plan[kind]
 if(!p)throw RangeError('Unknown parking type '+kind)
 let word=Math.imul((seed|0)^0x73538,0x21f0aaad)
 word=Math.imul(word^word>>>16,0x735a2d97)
 const rnd=seeded(word^word>>>15)
 const list=[]
 const add=(stall,model,nose=false)=>{
  const [offset,radius]=axle[model]
  const pad=.076+.057*rnd()
  const room=.099+Math.sqrt(2*radius*.098-.098**2)
  const x=p.centres[stall]+(rnd()-.5)*(kind==='short'?.071:.112)
  const z=p.stop+offset+room+pad
  const yaw=(nose?PI:0)+(rnd()-.5)*(kind==='short'?.029:.047)
  list.push({x,z,yaw,model})
 }
 if(kind==='short'){
  const vacant=rnd()*3|0
  const first=(vacant+1)%3
  const next=(vacant+2)%3
  const model=first===2?'mini':next===2?rnd.pick(['sedan','hatch']):rnd.pick(s0)
  add(first,model,rnd()<.438)
  if(rnd()<.77){
   const other=next===2||model!=='mini'?'mini':rnd.pick(['sedan','hatch'])
   add(next,other,rnd()<.366)
  }
 }else if(kind==='ev'){
  const first=rnd()<.5?0:1
  const model=rnd.pick(e0)
  add(first,model)
  if(rnd()<.356)add(1-first,rnd.pick(e1.filter(q=>q!==model)),true)
 }else{
  add(0,'van')
  if(rnd()<.39)add(1,rnd.pick(l1))
 }
 return list.sort((a,b)=>a.x-b.x)
}
