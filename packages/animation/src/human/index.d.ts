import type {Vector3, Quaternion} from 'three'
import type {HumanSide,HumanRig,HumanDriver,HumanScene,HumanSocket,HumanLoad,HumanProfile,HumanObservation,HumanRequest,HumanReference,HumanHand,HumanFoot,HumanLink,HumanTarget,Symmetric} from '@arcforge2/physics'

// Metres, seconds, radians. Heading 0 is +Z, and +X is anatomical left.
export interface PostureGoal {
 initial?: Vector3
 initialHeading?: number
 center?: Vector3
 heading?: number
 crouch?: number
 stance?: {width:number,lead:number}
 kneel?: HumanSide | null
 focus?: Vector3
 target?: Vector3
 rotation?: Quaternion
 side?: HumanSide
 local?: Vector3
 weight?: number
 hands?: Partial<Symmetric<HumanHand>>
 advance?: number
 sway?: number
 prepare?(cmd:PlannedMotion,d:HumanProfile,dt:number):void
 allowStep?: boolean
}
export interface PlannedMotion extends HumanRequest {
 feet: Symmetric<HumanFoot>
 hands: Partial<Symmetric<HumanHand>>
 support?:HumanSide
 kneel?:HumanSide
 lowering?:number
 stepPhase:number
 squat:number
 steps:number
 recoveries:number
 pressure:Vector3
 capture:{reference:Vector3,omega:number,pressure:Vector3}
}
export interface StepPlanner {
 plan(request:PostureGoal,seconds:number,feedback?:HumanObservation):PlannedMotion
 reset(point?:Vector3,heading?:number):void
 readonly travel:number
 readonly center:Vector3
 readonly feet:Symmetric<HumanFoot>
 readonly current:{id:HumanSide,stance:HumanSide,age:number,duration:number,rescue?:boolean}|null
}
export function createStepPlanner(d:HumanProfile):StepPlanner
export function shoeOutline(sole:Vector3[],pitch:number):{height:number,z:number}
export function createReference(rig:HumanRig):HumanReference
export function decodeSwing(q:Float64Array,body:HumanLink,relative:Quaternion):void
export function projectHuman<T extends object>(rig:HumanRig,q:Float64Array,pose:T,grips?:Partial<Symmetric<{
 pad?:object,socket?:Vector3,goal?:Vector3,axis?:Vector3,close?:number,fingerPose?:{curl:number[],spread:number,thumb:number}
}>>):T & {articulated:true}
export function readHuman(rig:HumanRig,pose:object,out?:Float64Array):Float64Array
export interface GraspSocket {
 side:HumanSide
 point:Vector3
 local:Vector3
 rotation:Quaternion
 stiffness?:number
 orient?:number
}
export interface GraspFrame {position:Vector3,rotation:Quaternion}
export interface GraspSpec {
 primary:GraspSocket
 secondary:GraspSocket
 center:Vector3
 mass:number
 inertia?:Vector3
 damping?:number
 stiffness?:number
 maxForce?:number
 coupling?:number
 place(rig:HumanRig,request:HumanRequest,frame:GraspFrame,goals:HumanTarget[]):void
}
export function createGrasp(spec:GraspSpec):{
 advance(body:HumanDriver,dt:number,enabled?:boolean,support?:boolean):HumanScene
 manipulate:NonNullable<HumanRequest['manipulate']>
 reset():void
 read(rig:HumanRig):GraspFrame
 inside(point:Vector3):Vector3
 readonly desired:GraspFrame
 readonly mount:GraspFrame
 readonly link:HumanSocket
 readonly load:HumanLoad
 readonly scene:HumanScene
 readonly status:{gap:number,weight:number,closure:number,active:boolean,attached:boolean,overload:boolean,force:number}
}

export function planSupportWidth(channels:number[],driver:object,dt:number):void
export function distributeLoad(channels:number[],driver:object,dt:number,load:number):void
export interface StrideMotion {
 readonly motor:import('@arcforge2/physics').StrideMotor
 readonly feet:Array<HumanTarget & {gap:number,held:boolean,support:boolean}>
 readonly history:{valid:boolean,grounded:boolean,start:number,stop:number,impact:number,steer:number}
 reset():void
 resolve<T extends object>(pose:T,driver:object,state:object,terrain:object,dt:number,frame?:{x:number,z:number,yaw:number}):T
}
export function createStrideMotion(motor:import('@arcforge2/physics').StrideMotor):StrideMotion

export type TraversalFrame = {
  phase:number, elapsed:number, duration:number, u:number, lift:number, prep:number,
  recover:number, localX:number, localZ:number, fromPost:boolean, cancel?:number, lock:boolean
} & (
  {kind:'vault', top:number, near:number, height:number, depth:number, offset:number, span:number, lost?:boolean} |
  {kind:'slide', drag:number, side:number, blend:number, remaining:number, low:boolean} |
  {kind:'evade', remaining:number, length:number}
)
export function traversalBody(pose:import('../index.js').SolvedPose,frame:TraversalFrame,profile:import('../index.js').RigProfile,dt:number):void
export function traversalHands(pose:import('../index.js').SolvedPose,frame:TraversalFrame,controls:Array<{
   point:Vector3,axis:Vector3,pole:Vector3,close:number,away:number
}>):void
export function traversalGlove(pose:import('../index.js').SolvedPose):void
