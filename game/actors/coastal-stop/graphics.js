import {printedSheet} from '../../library/printed-sheet.js'
// Original Qingyu Pier wayfinding. The artwork, mat and oriented quads are
// shared by all stations and levels. No frame from a film is loaded here.
import * as T from 'three'
const U=256,W=3072,H=2048,P=4,pi=Math.PI
const layout={
  title:[0,0,6,1],exit:[6,0,4,1],berth:[10,0,2,1],
  schedule:[0,1,5,1],east:[5,1,4,1],bound:[9,1,3,1],
  routes:[0,2,2,3],table:[2,2,2,3],sea:[4,2,2,3],snack:[6,2,2,3],
  fares:[8,2,2,2],drink:[10,2,2,1],ticket:[10,3,2,1],
  entry:[8,4,1,1],out:[9,4,1,1],sos:[10,4,1,1],pad:[11,4,1,1],
  wait1:[0,5,3,1],wait2:[3,5,3,1],edge:[6,5,3,1],access:[9,5,1,1],logo:[10,5,1,1],drip:[11,5,1,1],
  sign:[0,6,6,1],side:[6,6,4,1],button:[10,6,1,1],camera:[11,6,1,1],
  exitFloor:[0,7,3,1],bay:[3,7,4,1],map:[7,7,4,1],price:[11,7,1,1]
}
const dark='#08213b',night='#0f344d',sea='#00628e',pool='#0b91ad',mint='#56e3d6',white='#f9fffc',sand='#ffc047',hot='#f15a40',graphite='#19272b',yellow='#ffdf8a'
function draw(g,key,w,h){
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const clear=c=>rect(0,0,w,h,c)
 const circ=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()}
 const poly=(points,c)=>{g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.closePath();g.fillStyle=c;g.fill()}
 const line=(points,c,width=8)=>{g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.strokeStyle=c;g.lineWidth=width;g.stroke()}
 const text=(s,x,y,size,c,max=w,align='center',font='Microsoft YaHei',weight=800)=>{
   g.font=weight+' '+size+'px "'+font+'","Microsoft YaHei",sans-serif'
   g.fillStyle=c;g.textBaseline='middle';g.textAlign=align;g.fillText(s,x,y,max)
 }
 const title=(s,y,size,c,ratio=.928)=>text(s,w/2,y,size,c,w*ratio)
 const latin=(s,x,y,size,c,max=w)=>text(s,x,y,size,c,max,'center','Arial')
 const wave=(x,y,r,c,b)=>{
   circ(x,y,r,b)
   poly([[x-.58*r,y+.24*r],[x+r*.049,y-.77*r],[x+.052*r,y+.095*r]],c)
   poly([[x+.188*r,y-.43*r],[x+.61*r,y+.156*r],[x+.19*r,y+.073*r]],c)
   line([[x-r*.627,y+.417*r],[x-.29*r,y+.307*r],[x+.211*r,y+.496*r],[x+.611*r,y+.328*r]],c,.108*r)
 }
 const arrow=(x,y,r,c,a=0)=>{
   g.save();g.translate(x,y);g.rotate(a)
   line([[-r,0],[r,0],[.216*r,-.786*r]],c,.258*r)
   line([[r,0],[.216*r,.786*r]],c,.258*r)
   g.restore()
 }
 const list=(x,y,width,n,c,step=16)=>{
   for(let i=0;i<n;i++)rect(x,y+i*step,width*(.625+.344*Math.sin(i*3.671+.95)**2),step*.347,c)
 }
 const dotLine=(n,y)=>{
   line([[48,y],[w-49,y]],sea,7)
   for(let i=0;i<n;i++){
     const x=48+(w-97)*i/(n-1)
     circ(x,y,i===Math.floor(n/2)?14:10,sea);circ(x,y,6,white)
   }
 }
 const box=(word,alt,c,letter=white)=>{
   clear(c);title(word,h*.411,h*.53,letter);title(alt,h*.803,h*.145,letter)
 }
 const names=['海风商街','电车坡站','晴屿栈桥','镜湾中心','夜航埠']
 if(key==='title'||key==='sign'){
  const inverse=key==='sign',bg=inverse?white:dark,fg=inverse?dark:white
  clear(bg);rect(0,0,w,16,mint);rect(0,h-15,w,15,sea)
  wave(125,128,83,white,pool)
  rect(255,40,4,174,inverse?sea:mint)
  text('晴  屿  栈  桥',611,99,115,fg,576)
  latin('Q I N G Y U    P I E R',610,196,36,inverse?sea:mint,582)
  rect(960,41,4,174,inverse?sea:mint)
  text('滨 海 线',1163,101,67,fg,277)
  latin('BAY   LINE',1164,176,30,inverse?sea:mint)
  circ(1422,126,78,sand);latin('07',1422,126,74,dark)
 }else if(key==='schedule'){
  clear('#061528')
  rect(0,0,207,256,'#123752')
  text('发车时刻',104,69,39,white,164);latin('DEPARTURES',105,116,20,mint);latin('18 : 06',106,181,45,white)
  for(let i=0;i<2;i++){
    const c=i?mint:sand,y=69+i*117
    latin(i?'18:18':'18:10',347,y,64,c,211)
    text(i?'镜湾中心':'海风商街',674,y,68,c,336)
    text(i?'候车':'即将进站',1073,y,61,c,325)
  }
  rect(237,126,989,4,'#21506a')
  g.globalAlpha=.24
  for(let x=201;x<w;x+=5)rect(x,0,1,h,'#00142b')
  for(let y=0;y<h;y+=5)rect(211,y,w-213,1,'#00142b')
  g.globalAlpha=1
 }else if(key==='exit'||key==='east'){
  const out=key==='exit'
  clear(out?sand:dark)
  const f=out?dark:white,accent=out?night:mint
  arrow(125,127,69,f,-pi/2)
  text(out?'栈桥出口':'海湾观景区',512,92,92,f,535)
  latin(out?'EXIT TO SHORE':'BAY  OVERLOOK',511,188,37,accent,513)
  wave(898,128,75,out?sand:accent,f)
 }else if(key==='side'){
  clear(dark)
  arrow(84,128,52,mint,pi);arrow(939,128,52,mint)
  latin('02',211,126,94,white);latin('01',817,126,94,white)
  rect(316,48,4,157,sea);rect(705,48,4,157,sea)
  text('候 车 区',512,98,77,white,338)
  latin('B O A R D I N G',512,185,34,mint,356)
 }else if(key==='bound')box('进站乘车','BOARDING    /    SEA SIDE',sea)
 else if(key==='berth'){clear(sea);latin('1',104,122,187,white);text('站台',319,100,78,white);latin('PLATFORM',325,178,28,mint)}
 else if(key==='routes'){
   clear('#ecf1eb');rect(0,0,w,122,sea);title('滨海线导览',56,61,white);title('BAY    LINE   /   NETWORK',97,19,mint)
   rect(32,161,w-64,392,'#ccdfd8')
   for(let j=0;j<11;j++){
     line([[36,181+j*34],[469,174+j*34]],white,6)
     line([[77+j*42,167],[34+j*41,535]],white,6)
   }
   poly([[33,418],[106,488],[209,431],[264,379],[376,421],[479,371],[479,561],[33,561]],'#72c6df')
   line([[36,393],[104,428],[169,385],[228,284],[397,301],[467,355]],sea,11)
   line([[78,171],[138,305],[344,371],[453,238]],'#de845a',8)
   for(const [i,p] of [[102,427],[168,387],[229,285],[337,294],[398,302]].entries()){
    circ(...p,i===2?18:12,i===2?hot:dark);circ(...p,6,white)
    text(names[i],p[0],p[1]-31,18,dark,82)
   }
   text('晴屿栈桥',253,589,37,night);dotLine(5,659)
   for(let i=0;i<5;i++)text(names[i],49+i*103.5,699,19,inkOrNight(i),79)
   title('下一站  ·  镜湾中心',746,22,sea)
 }else if(key==='table'){
   clear(white);rect(0,0,w,109,night);title('运营时刻',49,56,white);title('WEEKDAY   /   WEEKEND',87,19,mint)
   for(let i=0;i<14;i++){
    const y=143+38*i
    if(i%2===0)rect(20,y-15,472,32,'#d4e9e9')
    latin(String(i+7).padStart(2,'0'),70,y,26,sea)
    for(let j=0;j<5;j++)latin(String((12*j+7*i)%60).padStart(2,'0'),146+74*j,y,19,dark)
   }
   rect(16,693,479,53,sea);title('首班 06:28    末班 23:18',719,30,white)
 }else if(key==='sea'){
   const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#1678b4');sky.addColorStop(.595,'#90e0e5');sky.addColorStop(1,'#0094ae');clear(sky)
   circ(344,326,128,'#fff5ca')
   poly([[0,386],[69,347],[152,361],[270,409],[401,354],[512,369],[512,495],[0,491]],'#267895')
   poly([[0,413],[97,392],[195,452],[400,412],[512,450],[512,479],[0,494]],'#126778')
   rect(0,471,w,301,'#0088a4')
   for(let n=0;n<56;n++){
     const x=27+(n*41)%467,y=481+3*n
     line([[x,y],[x+27+Math.sin(n*2.67)*19,y+2]],n%3?'#28b2bc':'#69dad1',4)
   }
   poly([[233,472],[259,458],[347,460],[309,483],[243,484]],white)
   poly([[274,304],[271,450],[200,450]],white)
   poly([[284,353],[333,449],[284,449]],sand)
   for(let j=0;j<6;j++)line([[101+j*31,248+j%3*21],[114+j*31,256+j%3*21],[126+j*31,247+j%3*21]],white,3)
   title('晴 屿 之 夏',101,82,white);title('S U M M E R   A T   S E A',174,28,white)
   title('乘电车  去看海',678,51,white);title('B A I X I    C I T Y',739,23,mint)
 }else if(key==='snack'){
   clear('#f58f2c');rect(0,0,512,221,hot);title('橘子气泡',89,84,white);title('CITRUS   SODA',169,47,yellow)
   for(let i=0;i<4;i++){
     const [x,y,r]=[[201,393,152],[389,529,109],[77,629,86],[462,244,52]][i]
     circ(x,y,r,white);circ(x,y,r*.89,'#ffd444')
     for(let j=0;j<9;j++)line([[x,y],[x+Math.cos(j*pi/4.5)*r*.9,y+Math.sin(j*pi/4.5)*r*.9]],white,6)
     circ(x,y,r*.116,white)
   }
   rect(0,674,w,94,sea);title('海风汽水社',721,52,mint)
 }else if(key==='fares'){
   clear(dark);rect(22,21,w-44,88,sea);title('请选择目的地',65,44,white)
   for(let i=0;i<4;i++){
    const x=25+(i%2)*237,y=137+Math.floor(i/2)*119
    rect(x,y,217,103,i===1?sand:'#d8f2f0')
    text(names[[0,1,3,4][i]],x+109,y+34,33,dark,185)
    text('¥ '+[4,3,3,5][i],x+105,y+76,29,sea)
   }
   rect(22,411,468,72,'#16415d');title('单程   /   ONE WAY',446,31,mint)
 }else if(key==='drink')box('冰饮','COLD    DRINKS',sea)
 else if(key==='ticket')box('自动售票','TICKETS',night)
 else if(key==='entry'){clear(dark);arrow(128,128,83,mint,-pi/2)}
 else if(key==='out'){clear(dark);circ(128,128,91,hot);rect(56,112,144,31,white)}
 else if(key==='sos')box('SOS','紧急呼叫',hot)
 else if(key==='pad'){clear('#192e3d');rect(64,96,128,91,mint);rect(62,122,134,13,night);for(let i=0;i<3;i++){g.beginPath();g.arc(128,103,22+i*19,-2.4,-.73);g.lineWidth=7;g.strokeStyle=mint;g.stroke()}}
 else if(key==='wait1'||key==='wait2'){
   const n=key==='wait1'?'01':'02';clear(sea);rect(0,0,222,256,dark)
   latin(n,111,127,135,white);text('上车位置',467,94,78,white,387)
   latin('BOARD  HERE',467,181,37,mint);arrow(707,130,37,white,-pi/2)
 }else if(key==='edge')box('小 心 站 台 间 隙','MIND   THE   GAP',sand,dark)
 else if(key==='access'){
  clear(sea);circ(132,56,24,white)
  line([[120,86],[125,136],[188,136],[202,181]],white,16)
  line([[119,115],[93,113]],white,13);g.beginPath();g.arc(119,157,54,.145,4.61);g.strokeStyle=white;g.lineWidth=14;g.stroke()
 }else if(key==='logo'){clear(sea);wave(128,128,108,sea,white)}
 else if(key==='drip'){clear(white);wave(128,128,93,white,pool)}
 else if(key==='button'){clear('#142933');title('确认',96,81,mint);title('PUSH',187,36,white)}
 else if(key==='camera')box('24H','视频区域',sand,dark)
 else if(key==='exitFloor'){clear(dark);arrow(117,128,64,sand,-pi/2);text('出口   EXIT',474,127,102,white,505)}
 else if(key==='bay')box('滨 海 线   ·   晴 屿 栈 桥','B A Y    L I N E      /      Q I N G Y U    P I E R',sea)
 else if(key==='map'){
   clear(white);dotLine(5,130)
   for(let i=0;i<5;i++)text(names[i],97+i*207,81,32,inkOrNight(i),165)
   title('海风商街   ←    晴屿栈桥    →   镜湾中心',203,35,sea)
 }else if(key==='price'){clear(white);latin('¥ 6',128,126,116,dark)}
}
function inkOrNight(i){return i===2?hot:night}
let material
function raster(){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
 const g=canvas.getContext('2d')
 g.fillStyle=dark;g.fillRect(0,0,W,H)
 for(const [key,[x,y,w,h]] of Object.entries(layout)){
   g.save();g.translate(x*U,y*U);g.beginPath();g.rect(0,0,w*U,h*U);g.clip()
   draw(g,key,w*U,h*U);g.restore()
 }
 return canvas
}
function signage(){
 if(material)return material
 if(typeof document==='undefined'){
   material=new T.MeshBasicMaterial({vertexColors:true})
   return material
 }
 const t=printedSheet(raster);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6
 t.name='晴屿栈桥 · 图形与导视'
 material=new T.MeshBasicMaterial({map:t,vertexColors:true,toneMapped:false,side:T.FrontSide})
 material.name='stop.wayfinding'
 return material
}
export class Signs{
 constructor(){this.positions=[];this.index=[];this.uv=[];this.colors=[]}
 add(key,x,y,z,w,h,a=0,gain=1){
  const [u,v,m,n]=layout[key],idx=this.positions.length/3
  const q=new T.Quaternion().setFromEuler(new T.Euler(...(Array.isArray(a)?a:[0,a,0]),'YXZ'))
  for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
    const pos=new T.Vector3((i-.5)*w,(j-.5)*h,0).applyQuaternion(q)
    this.positions.push(pos.x+x,pos.y+y,pos.z+z)
    this.uv.push((u*U+P+i*(m*U-2*P))/W,1-((v+n)*U-P-j*(n*U-2*P))/H)
    this.colors.push(gain,gain,gain)
  }
  this.index.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
 }
 finish(){
   if(!this.positions.length)return null
   const g=new T.BufferGeometry()
   for(const [name,a,n] of [['position',this.positions,3],['uv',this.uv,2],['color',this.colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
   g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
   return {g,m:signage()}
 }
}
