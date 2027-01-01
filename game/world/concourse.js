import {atPoint,seeded,PI} from '../library/kit.js'
import {roads} from './routes.js'
import {grade} from './datum.js'
import {bridges} from './atlas.js'
// Density belongs to destinations. Quiet service lanes, cargo yards and
// long straight approaches do not inherit the footfall of a shopping street.
const lively=new Set(['白帆路','星环大道','钟楼路','灯台步道','梧桐东路','白帆支路','白鹭河路','熠潮北路'])
function sidewalkLife(add){
 const r=seeded(650217)
 for(const line of roads.roads){
   if(line.walk<3.39||line.type==='rural'||line.group==='crossing')continue
   const priority=lively.has(line.name)
   const odds=priority?.941:line.group==='northbank'?.724:line.group==='east'?.687:line.group==='port'?.368:.442
   for(const [a,b] of line.intervals(4.21)){
     if(b-a<19.46)continue
     const cuts=Math.max(1,Math.floor((b-a)/(priority?66.8:109)))
     for(let i=0;i<cuts;i++)for(const side of [-1,1]){
       const p0=a+(b-a)*(i+.042)/cuts,p1=a+(b-a)*(i+.98)/cuts
       const q=line.at((p0+p1)*.5)
       const live=q.z>-116&&q.x>297&&q.x<611||q.z< -400&&q.x>149&&q.x<388
       if(r()>odds*(!live?.914:1.25))continue
       // One loop follows each flank of the tactile strip. The return leg
       // is displaced, so travellers go round one another at the ends.
       const count=1+(live&&priority&&p1-p0>34&&r()>.311?1:0)
       for(let j=0;j<count;j++){
         const phase=r()*PI*2
         const begin=p0+1.34*r(),end=p1-1.17*r()
         const no=Math.max(4,Math.ceil((end-begin)/6.45)),pts=[]
         const y0=Math.min(2.312,line.walk*.527)
         for(const leg of [-1,1]){
            for(let k=0;k<=no;k++){
              const u=leg===1?1-k/no:k/no
              const s=begin+(end-begin)*u
              const t=line.at(s,side*(.5*line.w+y0+leg*.293+.113*Math.sin(phase+u*7.773)))
              pts.push([t.x,t.z,grade(t.x,t.z)])
            }
         }
         const start=Math.min(pts.length-1,Math.floor(((j?.611:.084)+.296*r())*pts.length))
         const role=r.pick(line.group==='port'?['courier','courier','commuter']:['passenger','commuter','commuter','passenger','commuter','courier'])
         const style=role==='courier'?'rush':role==='passenger'?r.pick(['carry','stroll']):r.pick(['stroll','day','day','day','jog'])
         const person=add(pts,role,style,64+(1774*r()|0),start)
         person.path=line.name
         person.slope=q.z< -482
       }
     }
   }
 }
}
function groups(add,props){
 let serial=109
 const random=seeded(75903)
 const wait=(x,z,yaw,mode,seed=serial++,role='passenger',y=0)=>{
   const p=add([[x,z,y,yaw]],role,'day',seed)
   p.idle=mode;p.local=true
   if(mode==='sip'){p.prop='cup';p.holdCup=true}
   return p
 }
 const pair=(x,z,yaw,seed=serial++,y=0)=>{
   for(const j of [-1,1]){
     const a=yaw+(j===1?PI-.079:.105)
     const n=wait(x+j*.635*Math.sin(yaw),z+j*.635*Math.cos(yaw),a,'talk',seed+(j+1)*6,j>0?'commuter':'passenger',y)
     n.partner=j>0?1:0
     if(j>0&&seed%3===0)n.prop='cup'
   }
 }
 // People browsing displays stand to one side of the flow. Anchor positions
 // come from accepted placements, including the rotation of each shop.
 for(const q of props){
   if(q.z< -485||!['market.books','market.citrus','street.kiosk','street.cafe','street.bus','street.taxi','street.cycles','guide','locker'].includes(q.tag))continue
   const busy=q.x>292&&q.x<648&&q.z> -126||q.x>119&&q.x<436&&q.z< -401
   const transit=q.tag==='street.bus'||q.tag==='street.taxi'
   const rate=(q.tag==='guide'?.044:q.tag==='locker'?.104:transit?.456:.247)*(busy?2.31:.624)
   if(random()>rate)continue
   const side=random()>.5?1:-1
   const p=atPoint(q.x,0,q.z,q.yaw,{x:side*(q.w*.5+.526),z:q.d*.339})
   const yaw=transit?p.yaw+side*.331:p.yaw-side*(1.54+random()*.419)
   const mode=transit?'wait':q.tag==='street.cafe'?'sip':q.tag==='market.books'||q.tag==='guide'?'idle':'phone'
   const n=wait(p.x,p.z,yaw,mode,145+(random()*597|0),random()>.672?'passenger':'commuter')
   n.atShop=q.tag
 }
 for(const [x,z,yaw,idle,seed,role] of [
   [506.826,68.318,1.943,'sip',31,'commuter'],[531.65,62.123,-1.36,'phone',73],
   [519.59,83.313,0,'lean',74,'commuter'],[463.113,83.302,0,'lean',113],
   [554.86,83.318,0,'lean',25],[488.662,77.684,.279,'phone',8],
   [343.174,83.32,0,'lean',142,'commuter'],[490.936,-43.54,1.384,'wait',103],
   [520.88,-50.728,1.83,'phone',126,'courier'],[533.672,-23.727,2.91,'idle',21],
   [312.28,70.61,.19,'sip',138],[356.626,70.48,-.941,'phone',102],
   [195.14,-399.623,-2.966,'wait',43],[294.345,-461.05,-2.109,'sip',87],
   [825.436,68.412,.23,'phone',151],[820.873,79.763,.119,'wait',144],
   [-462.839,79.162,-.119,'wait',66],[-452.351,82.749,.378,'idle',61],
   [333.414,-290.991,3.17,'phone',109],[213.664,-394.524,.407,'idle',15],
   [362.972,-394.441,.261,'wait',26],[387.327,-393.047,.054,'lean',124],
   [490.084,-393.147,0,'lean',33,'commuter']
 ])wait(x,z,yaw,idle,seed,role)
 for(const [x,z,a,s] of [
   [531.58,73.822,.926,54],[495.515,72.585,1.58,92],[364.19,79.63,-.585,81],
   [433.818,74.387,.43,120],[450.343,69.28,-1.219,8],[566.966,81.485,.947,64],
   [517.235,-37.812,2.296,78],[337.981,10.828,-.847,89],[395.314,4.766,1.956,20],
   [497.461,9.659,.316,87],[581.833,15.717,1.055,68],[572.126,-23.618,1.981,39],
   [165.819,-410.673,-.233,117],[298.215,-458.467,1.812,33],[373.541,-414.712,1.272,75],
   [832.431,71.913,.812,118],[-442.73,71.14,1.661,82],[729.171,67.201,.28,57]
 ])pair(x,z,a,s)
 pair(-583.114,-745.947,.334,23,26.672)
 pair(-267.676,-932.738,1.493,91,grade(-267.676,-932.738))
 wait(685.914,-839.711,-3.08,'idle',121,'commuter',grade(685.914,-839.711))
}
function riverWalks(add){
 for(const [i,q] of bridges.entries())for(const side of [-1,1]){
   const x=q.x+side*8.171
   const raw=[[x,-299.5],[x,-318.644],[x,-344.915],[x,-373.412],[x,-387.431],
    [x-side*.45,-384.773],[x-side*.45,-352.395],[x-side*.45,-319.23],[x-side*.45,-297.93]]
   const n=add(raw,i%2?'passenger':'commuter',side>0?'day':i%2?'stroll':'jog',217+3*i+side,side<0?1+i:6)
   n.path='bridge'
 }
 for(const [x,u,z,a] of [[342,409,-396.41,'day'],[83,188,-399.71,'stroll'],[188,243,-395.42,'jog'],[224,291,-287.36,'jog'],[-201,-65,-287.85,'day'],[342,405,-286.94,'jog'],[418,556,-287.481,'day'],[654,719,-287.681,'stroll'],[537,688,-397.99,'jog']]){
   add([[x,z],[u,z+.514],[u-.313,z+1.361],[x-.538,z+.963]],'commuter',a,478+(x*97|0)%419,1)
 }
}
export function concourse(add,props){
 sidewalkLife(add)
 riverWalks(add)
 groups(add,props)
}
