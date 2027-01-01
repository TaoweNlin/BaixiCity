import * as T from 'three'
import {layout} from './wordmark.js'
import {drawOnce, decalText as txt,PI,TAU} from './kit.js'
import {posters} from '../estuary/press.js'
import {campaignImage} from './marque.js'
export const brands={
 wave:['潮音','W A V E   F M','#f95840','#fff1bd',1],
 sun:['日落俱乐部','SUNSET DISCO','#151c3b','#ff76a7',2],
 post:['速达速运','SPEED  EXPRESS','#fff0cd','#0c4b53',3],
 arcade:['电 梦','ELECTRIC  DREAM','#151733','#6ffffd',4],
 frame:['映画','FRAME  CINEMA','#fe6c32','#fff3c1',2],
 milk:['牛乳研究所','MILK   LAB.','#266ea0','#e7fffd',3],
 spa:['汤 泉','24H / SPA','#111736','#ff917b',1],
 brass:['金声酒场','BRASS  BAR','#ffbd68','#49201e',2],
 line:['霓湾环线','NEON  LOOP','#106461','#d2fff1',3],
 dock:['滨海重工','MARINE  WORKS','#132c49','#ffa45f',4],
 denim:['雾 色','MIST / APPAREL','#8354d1','#ffdeee',1],
 sushi:['千叶食堂','CHIBA  DINER','#18313c','#ffebbc',2],
 club:['街机中心','GO!  ARCADE','#14636a','#f2ff86',1],
 iris:['虹光百货','IRIS  PLAZA','#ed3562','#fff9ed',4],
 road:['环湾东路','EAST  BAY  RD.','#096553','#eafffc',3],
 sta:['西环站','WEST LOOP STN','#173456','#fbf7ef',3],
 exit:['出口 2','EXIT  02','#ffcb38','#182b38',2],
 pier:['南港','PIER  09','#873656','#ffe374',2],
 void:['零点','MIDNIGHT','#19192a','#ecff76',1],
 habit:['栖所酒店','HABITAT','#17465e','#8ffff0',4],
}
function logo(g,j,x,y,r,c){
 g.save();g.translate(x,y);g.strokeStyle=c;g.fillStyle=c;g.lineWidth=r*.132
 if(j===1){for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,r*(i+1)*.312,-1.25+i*.58,3.42+i*.62);g.stroke()}}
 else if(j===2){g.beginPath();g.arc(0,0,r*.86,0,TAU);g.fill()
  g.globalCompositeOperation='destination-out';for(let i=0;i<5;i++)g.fillRect(-r,r*.022+i*r*.2,r*2,r*.055)
 }else if(j===3){g.transform(1,0,-.21,1,0,0);for(let i=-1;i<=1;i++)g.fillRect(r*(i*.51-.16),-r*(i===0?.86:.54),r*.33,r*(i===0?1.72:1.08))}
 else {for(let i=0;i<4;i++){g.rotate(PI/2);g.fillRect(0,-.97*r,.25*r,.87*r);g.fillRect(-.36*r,-.7*r,.39*r,.24*r)}}
 g.restore()
}
const shop=key=>!['road','sta','exit','line'].includes(key)
function shopArt(key){
 const [name,latin,bg,fg,icon]=brands[key]||brands.wave
 const id=Object.keys(brands).indexOf(key)
 const accent=['#fb9a42','#03dbd8','#fc6b45','#ffce52','#ec5e52','#ffb965'][id%6]||fg
 return {name,latin,bg,fg,id,accent,series:[0,2,3,0,2,1,3,1,3,0,2,1,0,2,3,3,3,3,2,3][id]??1}
}
export function board(key,form='wide'){
 const [title,sub,bg,fg,logoId]=brands[key]||brands.wave
 const up=form==='tall',w=up?224:768,H=up?928:176
 return drawOnce('label.'+form+'.'+key,w,H,(g,W,H)=>{
  g.fillStyle=bg;g.fillRect(0,0,W,H)
  g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(8,8,W-16,H-16)
  if(up){
   logo(g,logoId,W/2,117,77,fg)
   let chars=[...title.replace(/ /g,'')]
   chars.forEach((letter,i)=>txt(g,letter,W/2,230+565*(i+.5)/chars.length,143,fg,W*.73))
   txt(g,sub,W/2,H-70,33,fg,W-44,800,'Arial')
   g.fillStyle=fg;g.fillRect(26,H-122,W-52,4)
  }else if(shop(key)){
   const art=shopArt(key)
   g.save();g.scale(W/512,H/128)
   layout(g,art,(x,y,r,f)=>logo(g,logoId,x,y,r*.465,f))
   g.restore()
  }else{
   logo(g,logoId,98,H/2,68,fg)
   g.fillStyle=fg;g.fillRect(192,23,3,H-46)
   txt(g,title,469,69,91,fg,468,900)
   txt(g,sub,465,H-36,27,fg,475,800,'Arial')
   for(let i=0;i<3;i++)g.fillRect(W-38,24+21*i,11,14)
  }
  g.fillStyle='#0a173521';for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1)
 },{bright:1.42})
}
export function sign(b,x,y,z,width,height,key,{blade=false,form=height>width?'tall':'wide',yaw=0}={}){
 const p=b.at(x,y,z,yaw),c=0x172435
 p.box(0,0,0,width+.1,height+.092,.21,c,'coat')
 p.plane(0,0,.109,width,height,0xffffff,board(key,form))
 if(blade){p.plane(0,0,-.109,width,height,0xffffff,board(key,form),PI)}
 p.box(0,-height/2-.025,.028,width+.025,.026,.2,0x73879b,'metal')
 const glow=brands[key]?.[3]||'#a2ffff'
 if(shop(key)&&form==='wide'&&width>2.4){
    const art=shopArt(key)
    p.anchor('channel',0,0,.109,0,{art,w:width,h:height,crop:0})
    p.anchor('light',0,-.13,.328,0,{power:9.4+width*2.541,reach:7.877+width*.314,
      width:width*.91,height:height*.771,color:new T.Color(art.fg).lerp(new T.Color(art.accent),.411).getHex(),fixture:'neon'})
 }
 if(blade){
  p.box(width/2+.029,0,0,.025,height,.18,glow,'neon')
  for(const i of [-1,1])p.box(-width/2-.22,height*.36*i,0,.55,.14,.15,0x253840,'metal')
 }
}
export function streetAd(k){
 return drawOnce('poster/'+k,512,768,(g,w,h)=>{
  const color=k%2?'#68ffed':'#ffd459',back=k%2?'#201956':'#e24632'
  g.fillStyle=back;g.fillRect(0,0,w,h)
  g.strokeStyle=color;g.lineWidth=4;g.strokeRect(16,16,w-32,h-32)
  for(let i=0;i<21;i++){
   const ang=i*.0426
   g.save();g.translate(w/2,303);g.rotate(ang);g.strokeStyle=i%4?'#ffffffc4':color;g.lineWidth=i%4?2:5
   g.beginPath();g.ellipse(0,0,194-i*3,33+i*8,ang,0,TAU);g.stroke();g.restore()
  }
  g.beginPath();g.arc(w/2,303,61,0,TAU);g.fillStyle=color;g.fill()
  txt(g,k%2?'VOLT':'NOON',w/2,575,147,color,416,900,'Arial')
  txt(g,k%2?'深 夜 放 送':'太阳广场',w/2,679,48,'#ffffff',400)
  txt(g,'N E O N    /   C I T Y     0'+(k+1),w/2,56,23,color,462,700,'Arial')
  g.fillStyle='#02051521';for(let i=0;i<h;i+=5)g.fillRect(0,i,w,1)
 },{bright:1.35})
}
let music
export async function loadPoster(){
 if(music)return music
 const {music:im,retail}=posters()
 campaignImage(retail)
 music=drawOnce('art/lightwave',768,1152,(g,w,h)=>{
  g.drawImage(im,0,0,w,h)
  const f=g.createLinearGradient(0,677,0,h);f.addColorStop(0,'#0c0c3400');f.addColorStop(1,'#101030')
  g.fillStyle=f;g.fillRect(0,677,w,h-677)
  txt(g,'潮    音    祭',w/2,910,131,'#ffffe5',659,900)
  g.fillStyle='#fb5326';g.fillRect(75,999,618,8)
  txt(g,'L I G H T W A V E    /    LIVE',w/2,1064,41,'#6dffeb',621,800,'Arial')
  g.fillStyle='#110b2b21';for(let y=0;y<h;y+=5)g.fillRect(0,y,w,1)
 },{bright:1.62})
 return music
}
export function ledPanel(b,x,y,z,w,h,id=0,yaw=0){
 const p=b.at(x,y,z,yaw),a=id===0&&music?music:streetAd(id||1)
 p.box(0,0,0,w+.26,h+.26,.38,0x172135,'coat')
 p.plane(0,0,.205,w,h,0xffffff,a)
 for(const j of [-1,1]){
  p.box(j*(w*.5+.099),0,.18,.065,h+.14,.066,id%2?0x77f3ff:0xff6c60,'neon')
  p.box(0,j*(h*.5+.1),.18,w+.17,.041,.06,id%2?0x77f3ff:0xff9679,'neon')
 }
}

