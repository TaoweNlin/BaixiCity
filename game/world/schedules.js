import {roads} from './routes.js'
import {trafficCircuit} from '../pipeline/right-of-way.js'
// Routes are real circuits. Changes of district, clearance and reservations
// never despawn a vehicle or teleport it to the other end of a lane.
const lines=[
 ['月帆环线',9,14.763,'西湾河滨路 月帆桥 月帆北路 白鹭河路 柳汀北路 柳汀桥 柳汀南路 滨河大街西段'],
 ['柳汀快线',9,15.362,'柳汀南路 柳汀桥 柳汀北路 白鹭河路 熠潮北路 熠潮桥 星环大道 滨河大街东段 滨河大街西段',true],
 ['海关北环',10,15.364,'星环大道 熠潮桥 熠潮北路 白鹭河路 海关北路 海关桥 港务路 滨河大街东段'],
 ['港区集疏',8,11.321,'轮机街 集装箱路 东堤路 港务路'],
 ['东屿商圈',9,12.186,'白帆路 运河东岸 东屿北路 观潮里'],
 ['白鹭内环',6,12.356,'旅鸟路 云环路 弧光街 白鹭河路'],
 ['北岸中心',7,14.34,'熠潮北路 云环路 柳汀北路 白鹭河路'],
 ['北郊商旅',8,12.621,'海关北路 上庭南街 旅鸟路 云环路'],
 ['白帆客运',7,12.611,'白帆沿海路 松岬山路 浅坂南路 花田路'],
 ['望海路',7,11.53,'望海公路 白鹭河路 月帆北路 榆树坡'],
 ['山地电网',8,11.229,'环城林径 山顶花园 风塔沿线 云环路 白鹭北街'],
 ['上坡田径',6,10.97,'浅坂田间路 榆树坡 望海公路'],
 ['天文台路',5,10.848,'天文台路 浅坂田间路 榆树坡'],
 ['松岬新线',7,11.986,'松岬山路 海风旧街 酒厂街 西湾河滨路 滨河大街西段'],
 ['云港城际',9,13.246,'港务路 云港里 集装箱路 东屿大道港区段'],
 ['花园酒店',8,11.376,'云环路 风塔沿线 滨北大道 白鹭河路 海关北路']
]
let schedule
export function roadLines(){
 if(schedule)return schedule
 const plans=[]
 for(const [i,[label,n,limit,list,inner=false]] of lines.entries()){
   const route=list.split(' ')
   const dirs=i<3||[3,4,5,8,11].includes(i)?2:1
   for(let j=0;j<dirs;j++){
     const names=j?route.slice().reverse():route
     const path=trafficCircuit(roads,names,{label:label+(j?' · 回程':''),inner,limit})
     plans.push({path,limit,id:plans.length,count:dirs===1?n:Math.ceil(n*(j?.723:1)),cars:[]})
   }
 }
 return schedule=plans
}
