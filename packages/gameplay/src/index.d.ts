import type {Scope} from '@arcforge2/core'
export type InstanceContext<P=unknown>={id:string,generation:number,scope:Scope,payload:P,signal:AbortSignal}
export interface SceneInstance<S=unknown,P=unknown>{
 mount(ctx:InstanceContext<P>&{snapshot:S}):void
 dispose?():void
}
export class InstanceHost<S=unknown,P=unknown,I extends SceneInstance<S,P>=SceneInstance<S,P>>{
 constructor(opts?:{capture?:(context:InstanceContext<P>)=>S,restore?:(snapshot:S,context:InstanceContext<P>)=>void})
 register(id:string,factory:(context:InstanceContext<P>)=>I|Promise<I>):this
 enter(id:string,payload?:P):Promise<boolean>
 leave():boolean
 readonly current:I|null
 readonly busy:boolean
 readonly id:string|null
 readonly generation:number
 dispose():void
}
export type Point={x:number,y:number,z:number}
export type Gate=Point&{normal:Point,radius:number}
export type Crossing=Point&{inside:boolean,centered:boolean,offset:number,t:number}
export function gateCrossing(from:Point,to:Point,gate:Gate,maxStep?:number):Crossing|null
export class GateCourse{
 constructor(points:ReadonlyArray<Gate&{id:string}>,options?:{maxStep?:number})
 readonly size:number
 reset(position?:Point|null):void
 sample(id:string,position:Point|null,eligible?:boolean):Crossing|null
 approach(id:string,position:Point,padding?:number):Point|null
}
export class WorldRegistry<T=unknown>{
 define(id:string,entry:T):this
 bind(id:string,object:T,scope?:Scope):()=>void
 get(id:string):T|undefined
 has(id:string):boolean
 readonly size:number
 clear():void
}
export type Shape={center:[number,number,number]}&(
 | {kind:'cylinder'|'capsule',radius:number,height:number}
 | {kind:'box',halfExtents:[number,number,number]}
 | {kind:'sphere',radius:number})
export class TriggerSet{
 add(id:string,shape:Shape,options?:{events?:string[],once?:boolean,conditions?:Condition[]}):this
 sample(id:string,position:Point|[number,number,number],interact?:boolean,blackboard?:Record<string,unknown>):ReturnType<typeof evaluateTrigger>
 reset():void
}
export interface SaveStorage{
 getItem(key:string):string|null
 setItem(key:string,value:string):void
}
export type Persistence={mode:'saved'|'ready'|'memory'|'invalid',recovered:boolean,revision:number}
export interface Journal{
 load<T>(validate:(value:unknown)=>T):T|null
 save(data:unknown):boolean
 exportData(data?:unknown):string
 importData<T>(raw:string,validate:(value:unknown)=>T):T
 status():Persistence
}
export function createJournal(id:string,storage?:SaveStorage|null):Journal
export type Condition={key:string,op:'exists'|'truthy'|'falsy'|'eq'|'neq'|'gte'|'gt'|'lte'|'lt',value?:unknown}
export interface Goal{id:string,on:string,target:string,count?:number,when?:Condition[]}
export type Timer={limit:number,expiry:'fail'|'bonus'}
export interface Stage{
 id:string
 goals:Goal[]
 mode?:'all'|'any'
 items?:Record<string,number>
 checkpoint?:boolean
 saveEach?:boolean
 timer?:Timer
 next?:string|Array<{to:string,when?:Condition}>
}
export interface Reward{first?:number,repeat?:number,bonus?:number,when?:Condition[]}
export interface Mission{
 id:string
 stages:Stage[]
 requires?:string[]
 reward?:Reward
 record?:'time'|'score'|'clears'
 recovery?:'checkpoint'|'resume'
}
export type CampaignData={id:string,revision?:number,hz?:number,targets:string[],missions:Mission[]}
export type CompiledStage=Stage&{mode:'all'|'any',goals:(Goal&{count:number})[]}
export type CompiledMission=Mission&{graph:Record<string,unknown>,stages:CompiledStage[],byId:Record<string,CompiledStage>,reward:Required<Omit<Reward,'when'>>&Pick<Reward,'when'>}
export type Program=Readonly<{id:string,revision:number,hz:number,targets:string[],ids:string[],byId:Record<string,CompiledMission>}>
export function compileCampaign(definition:CampaignData):Program
export type Run={
 id:string,instance:number,age:number,graph:ReturnType<typeof stepQuestGraph>,seen:string[],
 counts:Record<string,number>,metrics:Record<string,number>,items:Record<string,number>,clock:(Timer&{elapsed:number})|null,failure:string|null
}
export type Result={ticks:number,score:number,instance:number,bonus:boolean}
export type RecordEntry={clears:number,earned:number,bonuses:number,last:Result,best:Result}
export interface GameSignal{
 type:string
 target:string
 instance?:number
 epoch?:number
 key?:string
 data?:Record<string,unknown>
 media?:string
 add?:Record<string,number>
}
export interface Progress{
 campaign:string
 revision:number
 serial:number
 points:number
 records:Record<string,RecordEntry>
 album:Record<string,string>
 run:Run|null
 checkpoint:Run|null
}
export type CampaignEvent={mission:string|undefined,epoch:number}&(
 | {type:'accepted'|'retry'|'abandoned'|'imported'}
 | {type:'stage'|'objective',goal:string,target:string}
 | {type:'failed',reason:string}
 | ({type:'completed',id:string,paid:number,balance:number,first:boolean,record:boolean,metrics:Record<string,number>}&Result))
export type CampaignOptions={journal?:Journal,storage?:SaveStorage|null,migrate?:(value:unknown,revision:number)=>Progress}
export class Campaign{
 constructor(program:Program,options?:CampaignOptions)
 readonly catalog:Program
 readonly run:Run|null
 readonly stage:CompiledStage|undefined
 readonly definition:CompiledMission|null
 readonly records:Record<string,RecordEntry>
 readonly points:number
 readonly album:Record<string,string>
 readonly scope:Scope|null
 readonly epoch:number
 readonly status:'idle'|'active'|'failed'
 readonly remaining:number|null
 readonly persistence:Persistence
 readonly pending:Goal[]
 readonly checkpoint:string|null
 on(listener:(event:CampaignEvent)=>void):()=>void
 onCleanupError(listener:(error:unknown)=>void):()=>void
 isAvailable(id:string):boolean
 accept(id:string):boolean
 abandon():boolean
 retry():boolean
 fail(reason?:string):boolean
 tick(count?:number):void
 measure(key:string,value:number,add?:boolean):boolean
 signal(event:GameSignal):boolean
 flush():boolean
 exportData():string
 importData(raw:string):boolean
 dispose():void
}
export function createCampaign(program:Program,options?:CampaignOptions):Campaign
export function prepareVisibility(device:object):object
export function probeVisibility(device:object,depthView:object,request:{u:number,v:number,ru:number,rv:number,near:number,far:number}):Promise<{samples:number,matched:number,occluded:number,background:number,coverage:number,blocked:number}>
export function evaluateCondition(cond: Record<string, unknown> | undefined, blackboard?: Record<string, unknown>): boolean;

export function tickBehaviorTree(
  bt: { id?: string; root: Record<string, unknown> } | Record<string, unknown>,
  blackboard?: Record<string, unknown>,
  dt?: number,
  handlers?: Record<string, Function>,
): { status: 'success' | 'failure' | 'running'; trace: Array<{ id: string; type: string; status: string }>; blackboard: Record<string, unknown> };

export function stepQuestGraph(
  quest: Record<string, unknown>,
  stateOrEvents: Record<string, unknown> | Array<string | Record<string, unknown>>,
  maybeEvents?: Array<string | Record<string, unknown>> | Record<string, unknown>,
  maybeBlackboard?: Record<string, unknown>,
): {
  questId: string;
  currentNode: string;
  status: 'active' | 'completed' | 'failed';
  visited: string[];
  counts: Record<string, number>;
  rewards: Record<string, unknown>;
  history: Array<{ from: string; to: string; event: string }>;
};

export function evaluateTrigger(
  trigger: Record<string, unknown>,
  actorPos: [number, number, number] | { x: number; y: number; z: number },
  prevState?: Record<string, unknown>,
  opts?: { interact?: boolean; blackboard?: Record<string, unknown> },
): { inside: boolean; firedEvents: string[]; actions?: Array<Record<string, unknown>>; state: { inside: boolean; consumed?: boolean } };
export function planSpawnerWave(
  spawner: Record<string, unknown>,
  waveIndex?: number,
  occupiedPoints?: Array<[number, number, number] | { x: number; y: number; z: number }>,
  seedOverride?: number,
): { spawnerId: string; waveId: string; spawns: Array<{ archetype: string; btId: string | null; position: [number, number, number] }> };

export * from './cover.js'
