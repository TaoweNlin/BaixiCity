// Only this adapter knows map coordinates. Logical targets stay stable when
// a ward is streamed out or a new actor is bound to the same role.
import {compileCampaign} from '@arcforge2/gameplay'
import {stations,bonusTicks,limitTicks,exit} from './depot/layout.js'
export const HZ=60
const pair=(cn,en)=>[cn,en]
export const origin={x:441.35,z:-42.72,yaw:1.615}
export const quay={x:428.1,z:73.54,yaw:-.544,pitch:-.141,arm:4.37}
const site=(name,x,z,radius=2,y=0)=>({name,x,z,y,radius})
const photo=(name,x,z,radius,aim,caption)=>({...site(name,x,z,radius),aim,caption})
const launch=site(pair('白汐湾 · 海堤起点','Bay promenade · Launch'),quay.x,quay.z,2.35)
export const contacts={
  desk:{x:465.95,z:-35.93,yaw:-1.56},
  dispatch:{x:850.76,z:38.57,yaw:-2.91},
}
export const locations={
  west:site(pair('晴海书房 · 西门','Qinghai Books · West'),445.55,-43,1.04),
  north:site(pair('晴海书房 · 北门','Qinghai Books · North'),454.53,-48.49,1.04),
  desk:site(pair('晴海书房 · 收银台','Qinghai · Checkout'),463.54,-35.98,1.83,.042),
  dispatch:site(pair('白浪客运站 · 02 到达厅','Whitewater Terminal · Arrivals 02'),850.57,37.3,2.02),
  launch,
  freight:site(pair('旧港 · 东屿转运仓','Old Port · Relay depot'),683.5,22.639,2.3),
  ...Object.fromEntries(stations.map(q=>[q.id,{...q,y:0,radius:2.39,local:true}])),
  hatch:{...exit,local:true},
  pages:photo(pair('晴海书房 · 月下书展','Qinghai · Moonlit books'),451.61,-37.11,2.63,
    {x:456.08,z:-37.11,y:1.51,radius:1.64,fov:47,arm:1.46},pair('月下书展的中央展台','The centre display at Qinghai')),
  clock:photo(pair('东屿 · 旧海关钟楼','East Isle · Customs Clocktower'),510.03,-64.99,1.98,
    {x:514,z:-36.11,y:22.35,radius:4.8,fov:37,arm:1.35},pair('旧海关朝北的钟面','North clock of the old Customs House')),
  wheel:photo(pair('白汐湾 · 摩天轮','Baixi Bay · Ferris wheel'),117.5,16,8.3,
    {x:117.5,z:58.5,y:24.21,radius:19.7,fov:58,arm:1.57},pair('海边摩天轮与中心轮毂','The Ferris wheel above the bay')),
}
export const subjects=['pages','clock','wheel']
// The over-water line follows the open channel. Gate normals use the inbound
// and outbound bearings, so a tight turn is judged at the bisector.
const course=[
 [402.48,17.62,115.86,10.8],[378,17.9,146,12.5],[328,26,166,15.1],
 [267,36,164,15.4],[208,38,151,15.2],[148,30,151,15.4],
 [95,23.5,165,15.6],[42,24,180,15],[-19,33,183,16.5],[-78,41,173,16.5]
]
export const gates=course.map(([x,y,z,radius],i)=>{
  const [ax,,az]=course[i-1]??[launch.x,0,launch.z]
  const [bx,,bz]=course[i+1]??[x,y,z]
  const yaw=Math.atan2(bx-ax,bz-az)
  const id='gate.'+(i+1)
  const name=i===course.length-1?pair('终点环','Finish'):pair('航标 '+(i+1),'Gate '+(i+1))
  const gate={id,name,x,y,z,radius,yaw,index:i,normal:{x:Math.sin(yaw),y:0,z:Math.cos(yaw)}}
  locations[id]=gate
  return gate
})
export const covers={
 parcel:{number:'01',kind:pair('限时加奖 · 配送','Delivery / time bonus'),title:pair('末班前的样书','The Last Ferry'),
   client:pair('晴海书房 · 阿澄','Cheng · Qinghai Books'),start:origin,
   pitch:pair('从晴海书房接过样书，送到白浪客运站的 02 到达厅。','Pick up the proof at Qinghai Books and take it to Arrivals 02 at Whitewater Terminal.'),
   rule:pair('取件后 150 秒内送达，途中骑电摩满 100 米且不快传，另得 60 点。超时仍可交件。','Earn 60 extra for a delivery in 150 s with 100 m on a scooter and no fast travel. Late deliveries still count.'),
   action:pair('前往书房','Go to bookshop'),accent:'#ffab68',code:'EXPRESS'},
 frames:{number:'02',kind:pair('自由顺序 · 摄影','Photography / any order'),title:pair('城市取景计划','City in Focus'),
   client:pair('白汐画报 · 编辑部','Baixi Review · Picture desk'),start:{x:450.9,z:-37.14,yaw:1.56},
   pitch:pair('为画报拍下月下书展、旧海关钟楼和海边摩天轮。带着三张照片回书房交稿。','Photograph the book fair, Customs clock and Ferris wheel. Return to the bookstore with all three shots.'),
   rule:pair('在取景点按 E 构图，再按 E 收录。也可按 P 自由构图。三张合计 255 分，另得 50 点。','Use E at a viewpoint to frame your shot, then E to keep it. Or use P to frame it yourself. Score 255 total for 50 extra.'),
   action:pair('前往展台','Go to exhibit'),accent:'#ffabc6',code:'FRAME'},
 current:{number:'03',kind:pair('计时挑战 · 飞行','Flight / time trial'),title:pair('云端竞速','Sky Circuit'),
   client:pair('白汐湾 · 飞行社','Baixi Bay · Flight Club'),start:quay,
   pitch:pair('从海堤起飞，沿海湾穿过十道风环。起飞后可自由切换喷气背包、滑翔伞和摆荡。','Launch from the quay and thread ten gates across the bay. Switch freely between jet, glider and swing.'),
   rule:pair('90 秒内按顺序正向穿环。35 秒内完成且穿过 5 个环心，另得 90 点。','Fly forward through all ten gates within 90 s. Finish in 35 s with five centred passes for 90 extra.'),
   action:pair('前往起点','Go to start'),accent:'#6ee7d6',code:'CIRCUIT'},
 relay:{number:'04',kind:pair('独立副本 · 机关','Instance / puzzle'),title:pair('潮汐分拣线','Tide Dispatch'),
   client:pair('东屿转运仓 · 夜班组','East Isle Depot · Night shift'),start:{x:683.5,z:23.1,yaw:Math.PI,pitch:-.06},
   pitch:pair('进仓后按运单顺序启用 A、B、C 三台终端，再穿过打开的出货闸门。每次入仓的运单可能不同。','Inside the depot, scan all three terminals in the order on your waybill. Then run through the dispatch gate. The order can change.'),
   rule:pair('限时 75 秒。跳过移动光束，触碰或错序加时 3 秒。26 秒内无失误完成，另得 100 点。','Time limit 75 s. Jump over the scanner. A hit or a wrong scan costs 3 s. Clear in 26 s without mistakes for 100 extra.'),
   action:pair('前往仓库','Go to depot'),accent:'#aebcff',code:'SORTING'}
}
const interact=(id,target,on='handoff')=>({id,target,on})
const gte=(key,value)=>({key,op:'gte',value})
const album=subjects.map(id=>({...interact('exposure.'+id,id,'capture'),when:[gte('visible',1)]}))
export const campaignDefinition={
 id:'baixi.commissions',revision:1,hz:HZ,targets:Object.keys(locations),
 missions:[
 {id:'parcel',record:'clears',reward:{first:180,repeat:65,bonus:60,when:[gte('riding',100),{key:'assisted',op:'falsy'}]},stages:[
   {id:'brief',goals:[interact('agree','desk','talk')]},
   {id:'collect',checkpoint:true,goals:[interact('take','desk')],items:{proof:1}},
   {id:'outbound',checkpoint:true,timer:{limit:HZ*150,expiry:'bonus'},goals:[
     {...interact('deliver','dispatch'),when:[gte('item.proof',1)]}],items:{proof:-1}}
 ]},
 {id:'frames',record:'score',reward:{first:240,repeat:90,bonus:50,when:[gte('score',255)]},stages:[
   {id:'shoot',mode:'all',saveEach:true,goals:album},
   {id:'return',checkpoint:true,goals:[interact('submit','desk')]}
 ]},
 {id:'current',record:'time',recovery:'checkpoint',reward:{first:300,repeat:110,bonus:90,when:[
    {key:'elapsed',op:'lte',value:35*HZ},gte('centred',5)
 ]},stages:[
   {id:'launch',goals:[interact('lift','launch','launch')]},
   ...gates.map((g,i)=>({id:g.id,goals:[interact('cross.'+i,g.id,'pass')],
     ...(!i?{timer:{limit:90*HZ,expiry:'fail'}}:{})}))
 ]},
 {id:'relay',requires:['parcel'],record:'time',recovery:'checkpoint',
  reward:{first:360,repeat:135,bonus:100,when:[{key:'elapsed',op:'lte',value:bonusTicks},{key:'errors',op:'falsy'}]},
  stages:[
    {id:'arrival',goals:[interact('connect','freight','enter')]},
    {id:'sort',timer:{limit:limitTicks,expiry:'fail'},goals:stations.map(s=>({...interact('seal.'+s.letter,s.id,'route'),when:[{key:'valid',op:'truthy'}]}))},
    {id:'dispatch',goals:[interact('exit','hatch','cross')]}
  ]}
 ]
}
export const program=compileCampaign(campaignDefinition)
export const policy={
 brief:{},collect:{},outbound:{warnTravel:true},shoot:{},return:{},launch:{},arrival:{},
 circuit:{travel:false,vehicle:false,clock:false,crew:false,photo:false,flight:true}
}
export function policyFor(stage){return policy[stage]??policy.circuit}
