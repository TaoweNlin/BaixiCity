import {createCampaign,compileCampaign,GateCourse,WorldRegistry,TriggerSet,InstanceHost,prepareVisibility,probeVisibility} from '@arcforge2/gameplay'
import {compileCampaign as sdkCompile} from '@arcforge2/sdk-gameplay'
import type {CampaignData} from '@arcforge2/gameplay'
const data:CampaignData={id:'example',targets:['desk'],missions:[{id:'read',stages:[
 {id:'intro',goals:[{id:'read',target:'desk',on:'talk'}]}]}]}
const program=sdkCompile(data)
const runner=createCampaign(compileCampaign(data))
const links=new WorldRegistry<number>().define('desk',5)
runner.on(event=>{if(event.type==='completed')console.log(event.paid,runner.records[event.id].best.ticks)})
runner.accept(program.ids[0]!)
if(runner.scope)links.bind('desk',6,runner.scope)
const volumes=new TriggerSet().add('desk',{kind:'box',center:[0,0,0],halfExtents:[.5,.5,1]})
if(volumes.sample('desk',[0,0,0],true).inside)runner.signal({target:'desk',type:'talk'})
const route=new GateCourse([{id:'checkpoint',x:0,y:0,z:0,radius:3,normal:{x:0,y:0,z:1}}])
route.sample('checkpoint',{x:1,y:0,z:-2})
const host=new InstanceHost<number,{seed:number}>({capture:()=>3,restore:snap=>console.log(snap)})
host.register('example',async()=>({mount({scope,snapshot,payload}){scope.defer(()=>console.log(snapshot,payload.seed))}}))
void host.enter('example',{seed:17})
void [prepareVisibility,probeVisibility]
