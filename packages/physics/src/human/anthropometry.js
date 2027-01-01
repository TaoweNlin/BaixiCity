// The mass table is a controller approximation. The lengths, contact
// cloud and shoulder / hip positions come from the live wardrobe's bind.
import {vec,rad} from './skeleton.js'
const sides=['R','L']
export function humanProfile(options={}){
 const {mass=57,thigh=.44,shin=.45,upper=.27,lower=.25,hip=.088,shoulder=.137,palmBindDegrees=101.5,
   waist=vec(0,.147),chest=vec(0,.266),neck=vec(0,.091,.012),head=vec(0,.139,.014)}=options
 for(const value of [mass,thigh,shin,upper,lower,hip,shoulder])
   if(!Number.isFinite(value)||value<=0)throw new RangeError('Invalid segment')
 const hips={},sternum={},collar={}
 for(const side of sides){
   const s=side==='R'?-1:1
   hips[side]=options.hips?.[side]?.clone()||vec(s*hip,-.015,.019)
   const a=options.shoulders?.[side]||vec(s*shoulder,.012,.003)
   sternum[side]=vec(s*.012,a.y,.039)
   collar[side]=a.clone().sub(sternum[side])
 }
 const sole=(options.soleMM||[[-62,78],[-42,82],[132,82],[183,68],[202,49]])
   .map(([z,y])=>vec(0,-.001*y-.00092,.001*z))
 const standing=Math.max(...sole.map(p=>-p.y))
 const neutral=standing+thigh+shin-.5*(hips.R.y+hips.L.y)
 return {mass,thigh,shin,upper,lower,hip,shoulder,waist,chest,neck,head,palm:palmBindDegrees*rad,
   neutral,hips,sternum,collar,sole,standing,soleWidth:options.soleWidth||.042,
   kneeRadius:options.kneeRadius||.051,surfaces:options.surfaces||[],bind:options.bind||null}
}
export function measureHuman(sk,profile={},options={}){
 const index=new Map(sk.bones.map((b,i)=>[b.name,i]))
 const bind={}
 function joint(name){
    const j=index.get(name)
    if(j==null)throw Error('Missing anatomical landmark '+name)
    return bind[name]??=vec().setFromMatrixPosition(sk.boneInverses[j].clone().invert())
 }
 const offset=(a,b)=>joint(b).clone().sub(joint(a))
 const values={waist:offset('Hips','Spine'),chest:offset('Spine','Chest'),
  neck:offset('Chest','Neck'),head:offset('Neck','Head'),hips:{},shoulders:{},bind}
 if(options.headDrop)values.head.y-=options.headDrop
 for(const [side,prefix] of [['R','Right'],['L','Left']]){
   values.hips[side]=offset('Hips',prefix+'UpperLeg')
   values.shoulders[side]=offset('Chest',prefix+'UpperArm')
   for(const [name,one,two] of [['upper','UpperArm','LowerArm'],['lower','LowerArm','Hand'],
      ['thigh','UpperLeg','LowerLeg'],['shin','LowerLeg','Foot']]){
     const distance=joint(prefix+one).distanceTo(joint(prefix+two))
     if(Math.abs((values[name]??distance)-distance)>.004)throw Error('Unequal linkage '+name)
     values[name]=distance
   }
 }
 // Calibrated profiles may differ by a fraction of a millimetre from
 // matrices rounded in the export. Preserve the IK length in this case.
 for(const key of ['upper','lower','thigh','shin']){
   if(Math.abs(values[key]-profile[key])<.001)values[key]=profile[key]
 }
 return humanProfile({...profile,...values,...options})
}
export function shoePoint(d,foot,side=0,local=vec()){
 const {x,y,z,w}=foot.q
 const rowX=2*(x*y+w*z),rowY=1-2*(x*x+z*z),rowZ=2*(y*z-w*x)
 let min=Infinity
 for(const p of d.sole){
    const height=rowY*p.y+rowZ*p.z
    if(height<min){min=height;local.copy(p)}
 }
 const half=d.soleWidth*Math.max(.26,Math.min(1,1.2-10*Math.max(0,local.z-.135)))
 const bank=side||-Math.sign(rowX)
 local.x=bank*half
 return min+rowX*local.x
}
