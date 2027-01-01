export interface BakedChannels {
 readonly version:1
 readonly start:number
 readonly end:number
 readonly steps:number
 readonly width:number
 readonly loop:boolean
 readonly quaternions:readonly number[]
 readonly data:Float64Array
}
export interface ChannelBakeOptions {
 start?:number
 end?:number
 steps?:number
 width:number
 loop?:boolean
 quaternions?:readonly number[]
 evaluate:(value:number,out:Float64Array)=>void
}
export interface ChannelSampler {
 readonly start:number
 readonly end:number
 readonly width:number
 readonly loop:boolean
 sample<T extends Float32Array|Float64Array>(value:number,out:T,offset?:number):T
}
export function bakeChannels(options:ChannelBakeOptions):BakedChannels
export function bindChannels(clip:BakedChannels):ChannelSampler
export function bakeSupportHull(points:ReadonlyArray<{y:number;z:number;w:number}>):Uint32Array
export type ContactRow=readonly [number,number,number,Readonly<Record<string,number>>]
export interface ContactCloud {readonly count:number;readonly bones:readonly string[];readonly pairs:number;readonly tiles:readonly unknown[]}
export interface ContactBinding {
 readonly index?:number
 readonly matrix:ArrayLike<number>
 readonly origin:{x:number;y:number;z:number}
 readonly scale?:ArrayLike<number>
}
export interface ContactProjection {
 readonly count:number
 readonly bytes:number
 deform(side?:1|-1):void
 query(spheres:Float64Array,floor?:number):Float64Array
 bindLimb(options:LimbLayout):(shoulder:LimbVector,upper:LimbRotation,forearm:LimbRotation,hand:LimbRotation,freedom:number)=>void
 dispose():void
}
export type LimbVector={x:number;y:number;z:number}
export type LimbRotation=LimbVector&{w:number;set(x:number,y:number,z:number,w:number):unknown}
export type OutputPoint=LimbVector&{set(x:number,y:number,z:number):unknown}
export interface ReachLayout {
 shoulder:LimbVector
 priorShoulder:LimbVector
 priorElbow:LimbVector
 priorWrist:LimbVector
 target:OutputPoint
 pole:LimbVector
 elbow:OutputPoint
 upper:LimbRotation
 fore:LimbRotation
 spinA:LimbRotation
 spinB:LimbRotation
 lengths:readonly [number,number]
 range:readonly [number,number]
 turnRate:number
 bendRate:number
 poleRate:number
 jointRate:number
 anchorHeight:number
 liveHeight:number
}
export function bindReach(layout:ReachLayout):{solve(dt:number,wristSpeed:number):OutputPoint;dispose():void}
export interface LimbLayout {
 side:-1|1
 upper:LimbVector
 fore:LimbVector
 reach:LimbVector
 lengths:readonly [number,number]
 radii:readonly [number,number,number,number,number,number,number]
 forearm:readonly [number,number,number]
 extension:readonly [number,number]
 influence:readonly [number,number,number]
 span:readonly [number,number]
 slack?:number
}
export function bakeContactCloud(rows:ReadonlyArray<ContactRow>):ContactCloud
export function bindContactCloud(chart:ContactCloud,bind:(joint:string)=>ContactBinding,capacity?:number):ContactProjection
export interface PoseLayout {
 readonly parent:number
 readonly offset:{x:number;y:number;z:number}
 readonly inverse:ArrayLike<number>
 readonly mode?:'absolute'|'local'|'inherit'
}
export interface PosePalette {
 readonly count:number
 readonly bytes:number
 readonly transforms:Float64Array
 readonly palette:Float32Array
 readonly constraints:Float64Array
 solve(articulated?:boolean):Float32Array
 dispose():void
}
export interface ArticulatedChain {
 joints:readonly [number,number,number,number,number,number,number,number,number,number]
 contact:ReturnType<ContactProjection['bindLimb']>
 lengthA:number
 lengthB:number
 floor:number
 spinA:LimbRotation
 spinB:LimbRotation
 rayA:LimbRotation
 rayB:LimbRotation
 axis:LimbVector
 twistGain:number
 twistLimit:number
 initialLimit:number
 unwrapLimit:number
}
export function compilePosePalette(layout:ReadonlyArray<PoseLayout>,storage?:Float64Array,chains?:ReadonlyArray<ArticulatedChain>):PosePalette
