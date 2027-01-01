import type { Quaternion, Skeleton, Vector3 } from 'three'

export type HumanSide = 'L' | 'R'
export type Symmetric<T> = Record<HumanSide,T>
export type JointState = { q: Float64Array, v: Float64Array }
export interface HumanDimensions {
 mass: number
 thigh: number
 shin: number
 upper: number
 lower: number
 hip: number
 shoulder: number
 waist: Vector3
 chest: Vector3
 neck: Vector3
 head: Vector3
 kneeRadius: number
 surfaces: Array<[string,Vector3,Vector3,number]>
 soleWidth: number
 hips: Symmetric<Vector3>
}
export interface HumanFit extends Partial<HumanDimensions> {
 shoulders?: Symmetric<Vector3>
 headDrop?: number
 palmBindDegrees?: number
 soleMM?: Array<[number,number]>
}
export interface HumanProfile extends HumanDimensions {
 neutral: number
 standing: number
 bind: Record<string,Vector3> | null
 sternum: Symmetric<Vector3>
 collar: Symmetric<Vector3>
 sole: Vector3[]
 palm: number
}
export interface HumanAxis {
 name: string
 i: number
 body: HumanLink
 ax: number
 sign: number
 angular: boolean
 worldAxis: Vector3
 lo: number
 hi: number
}
export interface HumanLink {
 id: string
 parent: HumanLink | null
 offset: Vector3
 chain: number[]
 first: number
 axes: HumanAxis[]
 pos: Vector3
 q: Quaternion
 com: Vector3
 center: Vector3
 mass: number
 radius: number
 velocity: Vector3
 omega: Vector3
}
export interface HumanRig {
 readonly byName: Record<string,HumanLink>
 readonly profile: HumanProfile
 readonly dims: number
 readonly root: HumanLink
 readonly com: Vector3
 readonly parts: HumanLink[]
 readonly nodes: HumanLink[]
 readonly dofs: HumanAxis[]
 zeros(): Float64Array
 makeState(): JointState
 fk(q: Float64Array): HumanLink[]
 point(part: HumanLink, local: Vector3, out?: Vector3): Vector3
 derivative(index: number, point: Vector3, out?: Vector3): Vector3
 joint(link: string, name: string): number | undefined
}
export interface HumanLoad { body: string, mass: number, at?: Vector3, radius?: number, frame?:Quaternion, guidance?:Quaternion, inertia?:Vector3, shapes?:HumanCapsule[], contact?:number,clearance?:number }
export interface HumanCapsule {from:Vector3,to:Vector3,radius:number,only?:Set<string>,skip?:Set<string>}
export interface HumanSocket {
 id?: string
 body: string
 local?: Vector3
 other: string
 at?: Vector3
 stiffness?: number
 damping?: number
 speed?: number
 maxForce?: number
}
export interface HumanPlane {
 normal: Vector3
 constant: number
 top?: number
 skip?: Set<string>
 test?(point: Vector3, radius: number): boolean
}
export interface HumanScene {
 floor?: number | false
 friction?: number
 gravity?: Vector3
 self?: boolean
 load?: HumanLoad | HumanLoad[]
 links?: HumanSocket[]
 forces?: {body:string,force:Vector3,at?:Vector3}[]
 groundMotion?: Vector3
 turnRate?: number
 iterations?: number
 planes?: HumanPlane[]
 viscous?: boolean
}
export interface HumanTarget {
 body?: string
 relativeTo?: string
 relativeLocal?: Vector3
 track?: number
 basis?: [Vector3,Vector3,Vector3]
 plane?: {normal:Vector3,cloud:Vector3[],bounds?:{min:Vector3,max:Vector3},width?:number,height:number,strength:number,unilateral?:boolean}
 local?: Vector3
 position?: Vector3
 rotation?: Quaternion
 weight?: number
 capture?: number
 tension?: number
 slack?: number
 orient?: number
 from?: number
 scale?: number[]
 angular?: number[]
}
export interface HumanFoot {
 position: Vector3
 rotation: Quaternion
 pitch?: number
 load?: number
 lift?: number
 pole?: Vector3
 supportAt?: Vector3
 patch?: 'toe'|'heel'
 planted: boolean
 descending?: boolean
 knee?: number
}
export interface HumanHand extends HumanTarget {
 position: Vector3
 pole?: Vector3
 stiffness?: number
}
export interface HumanRequest {
 pelvis: Vector3
 heading?: number
 yaw?: number
 look?: number
 pitch?: number
 lean?: number
 feet?: Partial<Symmetric<HumanFoot>>
 hands?: Partial<Symmetric<HumanHand>>
 targets?: HumanTarget[]
 manipulate?(rig: HumanRig,request: HumanRequest,goals: HumanTarget[]):Partial<Symmetric<HumanHand>>
 reserve?: number
 bounded?: boolean
 passes?: number
 prior?: Float64Array
 inertia?: number
 balancePoint?: Vector3
 bias?: Float64Array
 strength?: number
 power?: number
 capacity?: Float64Array
 drive?: number
}
export interface HumanReference {
 build(input: HumanRequest): { p: Float64Array, goals: HumanTarget[] }
}
export interface HumanObservation {
 com: Vector3
 v: Vector3
 normal: number
 pressure: Vector3
 payloadOffset: Vector3
 force: number
 mass?: number
 energy: number
 steps: number
 plan?: { capture: Vector3, target: Vector3, maxTorque: number, saturated: number, rootResidual: number, saturationError: number } | null
}
export interface HumanControl {
 q?: Float64Array
 v?: Float64Array
 strength?: number
 drive?: number
 power?: number
 balance?: boolean
 capacity?: Float64Array
 gain?: Float64Array
}
export interface HumanDynamics {
 readonly rig: HumanRig
 readonly state: JointState
 readonly record: HumanObservation
 readonly motor: Float64Array
 readonly links: {id:string,distance:number,force:Vector3,limited:boolean}[]
 readonly contacts: { id:string,other:string,at:Vector3,normal:Vector3,gap:number,lambda:number }[]
 reset(q?: Float64Array,v?: Float64Array):void
 push(id: string,impulse: Vector3,point?: Vector3):void
 advance(seconds: number,control?: HumanControl,scene?: HumanScene):JointState
 velocity(vel: Float64Array,body: HumanLink,site: Vector3,direction: Vector3):number
}
export interface HumanIK {
 weights: Float64Array
 fit(q:Float64Array,prior:Float64Array,goals:HumanTarget[],options?:{
    load?:HumanScene['load'],passes?:number,inertia?:number,prior?:Float64Array,amount?:number,damping?:number,self?:boolean,bounded?:boolean,reserve?:number,interval?:{min:Float64Array,max:Float64Array}
 }):Float64Array
}
export interface HumanDriver {
 readonly rig: HumanRig
 readonly goal: HumanRig
 readonly sim: HumanDynamics
 readonly fit: HumanIK
 readonly ticks: number
 readonly reference: Float64Array
 reset():void
 prepare(input:HumanRequest,seconds:number,scene?:HumanScene):HumanControl
 step(request:HumanRequest|((seconds:number,index:number,total:number)=>HumanRequest),dt:number,scene?:HumanScene):JointState
}
export function humanProfile(options?:HumanFit): HumanProfile
export function measureHuman(sk:Skeleton,profile?:HumanFit,options?:HumanFit):HumanProfile
export function shoePoint(d:HumanProfile,foot:HumanLink,side?:number,local?:Vector3):number
export function makeSkeleton(profile:HumanProfile):HumanRig
export function createDynamics(rig:HumanRig):HumanDynamics
export interface JointSystem {
 /** Private workspace for a single sequential IK or articulated-body solve. */
 readonly dims:number
 readonly matrix:Float64Array
 readonly rhs:Float64Array
 /** Factor the lower triangle of matrix in place and solve against rhs. */
 solve(out:Float64Array):Float64Array
 /** Enforce the motor's one-step bounds, retaining the original matrix. */
 project(q:Float64Array,lo:Float64Array,hi:Float64Array,out:Float64Array):Float64Array
}
/** Returns null outside 1..64 DOFs or when WebAssembly SIMD is unavailable. */
export function createJointSystem(dims:number):JointSystem|null
export function createTaskSolver(rig:HumanRig,system?:JointSystem|null):HumanIK
export function createHumanDriver(profile:HumanProfile,ref:(rig:HumanRig)=>HumanReference):HumanDriver
export function admissible(rig:HumanRig,q:Float64Array,low?:Float64Array,high?:Float64Array):Float64Array
export function envelopes(rig:HumanRig,q:Float64Array,low:Float64Array,high:Float64Array):void
export function factorNormal(A:Float64Array,n:number):void
export function solveNormal(L:Float64Array,rhs:Float64Array,out:Float64Array):Float64Array
export function jacobianRow(rig:HumanRig,body:HumanLink,pos:Vector3|null,axis:Vector3,out:Float64Array,scale?:number):Float64Array
export function addRankOne(A:Float64Array,u:Float64Array,set:number[],k:number,n:number):void
export function elasticPanel(rest:Float32Array,triangles:Uint32Array|Uint16Array,mobility:Float32Array,options?:{
   min?:number,max?:number,guard?:number,travel?:number,compliance?:number,returnRate?:number,seams?:Uint32Array,coarse?:Uint8Array
}):{relax(target:Float32Array,dt:number,passes?:number):Float32Array,reset():void,length:number,offset:Float32Array}
export interface ContactTarget extends HumanTarget {body:string,position:Vector3}
export interface FitError {gap:number,angle:number}
export function createContactFit(rig:HumanRig):{
 solve(source:Float64Array,setup:{pins?:ContactTarget[],assemblies?:ContactTarget[][],hints?:HumanTarget[],
   seeds?:Float64Array[],passes?:number,prior?:Float64Array,self?:boolean}):{
   q:Float64Array,plants:FitError[],objects:{shift:Vector3,grips:FitError[]}[],cost:number
 }
}


export interface StrideDrive {
 attachment?: readonly number[] | null
 load?: HumanScene['load'] | null
 level?:number
 side:number
 forward:number
 up:number
 turn:number
 pace:number
}
export interface StrideMotor {
 readonly rig:HumanRig
 readonly q:Float64Array
 readonly goal:Float64Array
 readonly mass:{massCenter:Vector3,velocityCenter:Vector3,mass:number,kinetic:number}
 reset():void
 solve(prior:Float64Array,goals:(HumanTarget & {support?:boolean})[],dt:number,drive:StrideDrive):Float64Array
}
export function createStrideMotor(rig:HumanRig,options?:{compiled?:boolean}):StrideMotor
