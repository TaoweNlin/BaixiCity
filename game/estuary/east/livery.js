// One 2048×1024 shared sheet for the port, buses and terminal. Eight pixel
// inter-panel bleed keeps small destination blinds clean at distance.
import {BufferGeometry,BufferAttribute} from 'three'
import {drawOnce} from '../../library/kit.js'
const navy='#09244d',white='#f7fcff',aqua='#38f3dd',teal='#0587ae',gold='#ffcf22',blue='#006adc',coral='#fc5262'
const TAU=Math.PI*2
function polygon(g,c,...p){
 g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i])
 g.closePath();g.fillStyle=c;g.fill()
}
function circle(g,c,x,y,r){
 g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()
}
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function type(g,t,x,y,size,max,c=white,align='left',weight=800){
 g.fillStyle=c;g.textBaseline='middle';g.textAlign=align
 g.font=weight+' '+size+'px "Segoe UI", "Microsoft YaHei",sans-serif'
 g.fillText(t,x,y,max)
}
function tern(g,x,y,w,body=white,tail=aqua){
 g.save();g.translate(x,y);g.scale(w/100,w/100)
 polygon(g,body,[0,18],[33,23],[71,1],[50,23],[72,22],[100,8],[82,29],[63,48],[27,44],[8,56],[15,37])
 polygon(g,tail,[15,37],[72,22],[46,32],[27,44])
 polygon(g,tail,[82,29],[65,34],[63,48])
 g.restore()
}
function signature(g,c=blue){
 rect(g,c,0,0,512,128)
 circle(g,gold,65,62,40)
 tern(g,8,34,115,white,aqua)
}
function poster(g){
 rect(g,blue,0,0,1024,256)
 polygon(g,'#013d96',[484,0],[795,0],[557,256],[264,256])
 polygon(g,'#00a8e9',[0,145],[388,0],[620,0],[315,256],[0,256])
 circle(g,gold,327,137,116)
 circle(g,'#60e9fa',78,240,58)
 polygon(g,coral,[0,0],[190,0],[136,33],[170,33],[0,115])
 for(let j=0;j<28;j++)circle(g,white,58+23*(j%6),30+15*Math.floor(j/6),2.15)
 g.save();g.translate(113,152);g.rotate(-.226);tern(g,0,-61,492,navy,aqua);tern(g,0,-68,489,white,'#75e2ff');g.restore()
 for(let i=0;i<3;i++){
   const t=i*45
   g.beginPath();g.moveTo(0,208+t);g.bezierCurveTo(167,121+t,280,282+t,533,165+t)
   g.bezierCurveTo(328,309+t,108,176+t,0,246+t);g.fillStyle=['#005fcd','#00c0f0',aqua][i];g.fill()
 }
 type(g,'乘 风 去 海 岛',585,104,77,405)
 type(g,'BAILANG   /   ISLAND EXPRESS',590,183,27,354,aqua)
 polygon(g,white,[953,168],[981,182],[953,197])
 for(let i=0;i<5;i++)rect(g,i===0?gold:white,590+i*22,216,15,4)
 for(let i=0;i<5;i++)polygon(g,'#48d5ff',[916+20*i,14],[927+20*i,14],[912+20*i,38],[901+20*i,38])
}
const designs={
 terminal:[2,0,'白浪客运站','BAILANG   FERRY   TERMINAL',navy],
 dock:[3,0,'东屿修船所','DONGYU   MARINE   WORKS',teal],
 wing:[2,1,'海翼创客中心','HYDROFOIL   •   M A K E',blue],
 hall:[3,1,'潮尺报告厅','TIDAL   /   FORUM',navy],
 opera:[0,2,'浪尖蓝剧场','CREST   •   LIVE   HOUSE','#5623bc'],
 transit:[1,2,'白汐公交','BAIXI    TRANSIT',teal],
 express:[2,2,'空港快线','AIRPORT   EXPRESS',navy],
 marine:[3,2,'云港','YUN    PORT',blue],
 tickets:[0,3,'沿岸联合票厅','TICKETS    •    CHECK-IN',navy],
 ride:[1,3,'蓝环单车','BLUE   LOOP    BIKE',teal],
 research:[2,3,'北埠旋塔','NORTH    CURRENT    LAB',navy],
 horizon:[3,3,'云港天际中心','YUNGANG   HORIZON',blue],
 hotel:[0,4,'云舫酒店','F L O A T    /    HOTEL','#383572'],
 blade:[1,4,'风帆数据塔','SAIL   /   DATA   NODE',teal],
 frame:[2,4,'船台观景廊','OBSERVATION   DECK',navy],
 cat:[3,4,'白汐  072','COASTAL   /   HYDROCAT',teal]
}
const wayfinding={
 depart:[0,5,'01','出发厅','DEPARTURES',aqua],
 arrive:[1,5,'02','到达厅','ARRIVALS',gold],
 pierA:[2,5,'A','逐浪号','PIER   A',aqua],
 pierB:[3,5,'B','海上巴士','PIER   B',coral],
 bus:[0,6,'17','杏花里','XINGHUALI',gold],
 air:[1,6,'K2','白浪客运站','BAILANG TERMINAL',aqua],
 uptown:[2,6,'31','云汐金融城','YUNXI CENTRAL',gold],
 east:[3,6,'08','东屿北路','DONGYU ROAD',aqua]
}
const box={sky:[0,0,1024,256]}
for(const [id,[u,v]] of Object.entries({...designs,...wayfinding}))box[id]=[512*u,128*v,512,128]
const marks=['left','right','freight','power','hoist1','hoist2','logo','seal']
marks.forEach((id,i)=>box[id]=[256*i,896,256,128])
function draw(g){
 for(const [id,[x,y,w,h]]of Object.entries(box)){
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y)
  if(id==='sky')poster(g)
  else if(designs[id]){
    const[,,text,en,c]=designs[id]
    signature(g,c)
    type(g,text,133,48,64,361);type(g,en,136,97,21,346,aqua)
    rect(g,white,122,23,2,81)
  }else if(wayfinding[id]){
    const[,,route,cn,en,chip]=wayfinding[id]
    rect(g,navy,0,0,512,128);rect(g,chip,17,14,109,100)
    type(g,route,72,62,74,97,navy,'center',900)
    type(g,cn,148,47,55,285);type(g,en,150,96,20,271,chip)
    polygon(g,white,[452,41],[489,65],[452,90],[452,76],[469,65],[452,54])
    rect(g,chip,148,77,279,2)
  }else{
    rect(g,navy,0,0,256,128)
    if(id==='logo'||id==='seal'){
      circle(g,id==='logo'?gold:coral,130,63,49);tern(g,32,16,184)
    }else if(id.startsWith('hoist')){
      rect(g,coral,0,0,60,128);polygon(g,navy,[59,0],[85,0],[60,128])
      type(g,'P0'+id.at(-1),156,61,98,155,white,'center',900)
    }else if(id==='power'||id==='freight'){
      rect(g,id==='power'?teal:blue,0,0,256,128)
      tern(g,8,33,100)
      type(g,id==='power'?'REEF':'YPC',170,54,50,125,white,'center',900)
      type(g,'PORT    017',170,95,17,130,aqua,'center')
    }else{
      type(g,'L'+(id==='left'?1:2),72,65,86,86,white,'center',900)
      polygon(g,aqua,[131,43],[186,43],[186,24],[228,63],[186,102],[186,83],[131,83])
    }
  }
  g.restore()
 }
}
let paper
export function signs(){
 if(!paper){
   paper=drawOnce('ESTUARY / BAILANG · port lettering',2048,1024,draw,{unlit:true})
   paper.userData.cityAds=true
 }
 return paper
}
const faceplates=new Map()
export function chart(id,u,v){
 const [x,y,w,h]=box[id]
 return [(x+4+u*(w-8))/2048,1-(y+4+(1-v)*(h-8))/1024]
}
export function sign(b,id,x,y,z,w,h,yaw=0,tilt=0,tint=0xededed){
 let g=faceplates.get(id)
 if(!g){
   g=new BufferGeometry()
   g.setAttribute('position',new BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3))
   g.setAttribute('uv',new BufferAttribute(new Float32Array([...chart(id,0,0),...chart(id,1,0),...chart(id,1,1),...chart(id,0,1)]),2))
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();faceplates.set(id,g)
 }
 b.put(g,x,y,z,w,h,1,tint,signs(),tilt,yaw,0)
}
