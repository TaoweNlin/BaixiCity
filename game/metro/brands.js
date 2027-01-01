import {printedSheet} from '../library/printed-sheet.js'
import * as T from 'three'
import {identity,layout} from '../library/wordmark.js'
import {seed,sin,cos,PI} from './region.js'
// Brand marks, fascia and outdoor campaigns are authored as vector shapes
// in one atlas. None of these panels depends on a network service.
const brands=[
 ['PULSE','脉冲声场','#ee3731','#fff6e5','#1e2332'],
 ['BAIXI','白汐港务','#0b5788','#fffdf1','#ffc35b'],
 ['LIMON','柠檬研究所','#f2c941','#183f39','#f9f8df'],
 ['NOON','正午咖啡','#fff0cf','#773a2d','#fe6634'],
 ['ODDWAY','异色唱片','#20273c','#f3fffc','#ff5b46'],
 ['SORA','天际航空','#edf6fa','#173f74','#17a9d1'],
 ['真夜中','深夜食堂','#dd432b','#fff7d9','#322332'],
 ['DAWN','破晓运动','#f5f3e9','#142337','#ea4127'],
 ['ECHO 7','回声影院','#154b4c','#faffef','#cedd3a'],
 ['酿  夏','青梅气泡水','#bfe9dd','#204447','#ec6a35'],
 ['VISTA','云景实业','#152536','#f2ebd9','#efb65a'],
 ['NAMI','浪花商会','#0059bc','#fffcfa','#00bbd3'],
 ['潮汐社','潮汐书房','#fcf1d5','#32414a','#d93e34'],
 ['霓 湾','霓湾剧场','#8f2457','#fff4e2','#f5a24e'],
 ['VOLT','迅电科技','#161d26','#d8fe51','#398fe2'],
 ['南风','南风百货','#eedbd2','#bc4229','#293951'],
 ['ARCLINE','天环交通','#1d3a54','#f7fcff','#ee9642'],
 ['U & ME','原野烘焙','#ebd9bb','#4e331e','#c75425'],
 ['BYTES','快线通讯','#2277bb','#fff9de','#ffca56'],
 ['有间屋','晴海公寓','#174c43','#f0e2bf','#f68348'],
 ['ABOVE','山巅酒店','#382e39','#efe0bd','#ac8760'],
 ['KAIRI','海里水族馆','#116083','#effffb','#02b7c0'],
 ['三点半','半日甜品','#ed8056','#fff5cd','#46313b'],
 ['云汐汇','云汐中心','#12426d','#e2f6ff','#78dcda'],
 ['SPARK','耀石电子','#2c3357','#faf8eb','#e8546d'],
 ['灯塔','灯塔面包','#23608a','#faf4ce','#e9bb4a'],
 ['白 露','清露茶社','#eee5d1','#474334','#8aab93'],
 ['SILK','银弦服饰','#f5efef','#484450','#da5143'],
 ['STILL','瞬映写真','#272321','#fffdf4','#e0b53a'],
 ['TONE','天籁琴行','#623d79','#faf6d8','#e57253'],
 ['京花堂','花见药房','#f9f3eb','#137669','#f47b43'],
 ['COVE','港湾物流','#db472b','#fefdf4','#1b2943']
]
const sayings=['把城市调到最大声','下一站   白汐湾','一整颗的晴天','慢一点，刚刚好','今晚  见','向天际出发','深夜一碗热汤','从这里起跑','全城热映','山野限定','云汐之上','海浪来信','新刊到店','光影之夜','现在就出发','周末市集']
export const brandArt=(id,kind)=>identity(...brands[id],id,kind===3)
const W=4096,H=3072
let book
function raster(){
 const c=document.createElement('canvas');c.width=W;c.height=H
 const g=c.getContext('2d',{alpha:false});g.imageSmoothingQuality='high'
 const fill=(x,y,w,h,t,r=0)=>{
   g.fillStyle=t;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 const circle=(x,y,r,t,width=0,a=0,b=2*PI)=>{
    g.beginPath();g.arc(x,y,r,a,b)
    if(width){g.strokeStyle=t;g.lineWidth=width;g.stroke()}
    else{g.fillStyle=t;g.fill()}
 }
 const path=(p,c,w=0)=>{
    g.beginPath();for(const [x,y]of p)g.lineTo(x,y)
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}
 }
 const type=(txt,x,y,size,color,width,weight=940,italic=false,align='center')=>{
    g.font=(italic?'italic ':'')+weight+' '+size+'px "Arial Black","Microsoft YaHei UI",Arial,sans-serif'
    g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.fillText(txt,x,y,width)
 }
 const stripe=(x,y,L,c,k=0)=>{
   for(let j=0;j<3;j++){
     const X=x+j*L*.218
     path([[X,y],[X+L*.154,y],[X+L*.462,y-L*.457],[X+L*.301,y-L*.457]],j===k?'#ed6040':c)
   }
 }
 function logo(x,y,size,code,main,other,bg){
   g.save();g.translate(x,y);g.scale(size/128,size/128)
   switch(code%8){
     case 0:for(let i=0;i<5;i++)fill(i*21-51,-[24,39,61,37,15][i],16,[48,78,122,74,30][i],i===2?other:main,8);break
     case 1:for(let j=0;j<3;j++)path([[-58,-29+j*33],[-25,-48+j*33],[18,-26+j*33],[54,-45+j*33]],j===0?other:main,14);break
     case 2:circle(0,0,52,main,17);path([[-62,26],[8,-9],[66,28],[7,12]],other);break
     case 3:circle(-6,-17,46,main,16,0,PI);fill(-48,43,85,11,other,4);fill(-63,-27,25,17,main,6);break
     case 4:circle(0,0,49,main);circle(0,0,22,bg);circle(0,0,14,other);fill(30,-57,18,57,other);break
     case 5:stripe(-51,27,124,main,4);break
     case 6:for(let i=0;i<6;i++){g.rotate(PI/3);circle(0,-35,18,main)}circle(0,0,10,other);break
     default:path([[-65,27],[-31,-48],[-4,18],[21,-53],[66,33],[34,33],[26,14],[-4,50],[-26,17],[-35,27]],main)
   }
   g.restore()
 }
 // Outdoor portraits are designed to remain legible above three storeys.
 function campaign(j){
    const [name,cn,bg,main,accent]=brands[j],r=seed(j*3397+591)
    const G=g.createLinearGradient(15,7,426,507)
    G.addColorStop(0,bg);G.addColorStop(.638,bg);G.addColorStop(1,accent)
    fill(0,0,512,512,G)
    const shape=j%8
    const title=j%3===2
    for(let k=0;k<8;k++)path([[k*49-116,445],[k*49+186,45]],'#faf1dd38',1.9)
    type('B X     '+String(11+j)+'     /     '+cn,29,30,16,main,270,800,false,'left')
    logo(464,38,47,j,main,accent,bg)
    g.save();g.translate(256,title?189:268)
    g.rotate((r()-.5)*.486)
    if(shape===0){
       circle(0,0,151,accent)
       circle(0,0,163,main,3)
       circle(0,5,106,'#141927',33,PI,2*PI)
       circle(0,3,109,'#595870',7,PI+.32,2*PI-.321)
       for(const s of [-1,1]){
          fill(s*95-29,-17,61,109,'#161d2b',21)
          fill(s*96-23,-10,48,94,'#383948',15)
          fill(s*96-14,7,25,55,bg,12)
       }
       logo(0,46,38,j,main,bg,accent)
    }else if(shape===1){
       for(let i=0;i<18;i++)circle(0,30,176-i*6,i%2?main:accent,1.6)
       for(const s of [-1,1])for(let k=0;k<3;k++){
          const x=s*(26+k*54),h=188-k*33
          path([[x-28,114],[x-28,117-h],[x,96-h],[x+23,108-h],[x+23,119]],k%2?accent:main)
          for(let i=0;i<6;i++)fill(x-21,105-h+i*14,28,3,bg)
       }
       circle(0,-91,26,accent)
    }else if(shape===2){
       circle(0,-5,152,main)
       circle(0,-5,142,accent)
       for(let n=0;n<12;n++){
         g.rotate(PI/6)
         path([[-6,-15],[0,-133],[8,-11]],main)
         circle(-8,-111,5,bg)
       }
       path([[36,-144],[116,-211],[181,-186],[131,-128],[90,-122]],main)
    }else if(shape===3){
       circle(7,8,157,accent)
       circle(7,8,169,accent,3)
       path([[-75,-93],[75,-93],[57,117],[-58,117]],main)
       fill(-82,-117,164,26,bg,7);fill(-116,-100,232,15,main,7)
       fill(-67,-23,134,79,bg)
       logo(0,11,63,j,main,accent,bg)
    }else if(shape===4){
       circle(0,0,155,'#17212c')
       for(let i=0;i<19;i++)circle(0,0,65+i*4.68,i%4?main:accent,1+(i%3),.14*i,.14*i+2.63)
       circle(0,0,57,accent);circle(0,0,13,bg)
       path([[-177,96],[-151,128],[194,-60],[172,-113]],main)
       type('STEREO',16,7,29,bg,175,800,true)
    }else if(shape===5){
       circle(0,0,141,accent)
       for(let i=0;i<7;i++)circle(0,0,154+i*6,main,1.6)
       path([[-174,54],[-44,-3],[-74,-113],[-41,-127],[38,-34],[199,-56],[173,-22],[51,14],[9,134],[-28,137],[-9,22],[-107,57],[-144,87]],main)
    }else if(shape===6){
       circle(0,0,154,bg)
       for(let k=0;k<8;k++){g.rotate(PI/4);circle(-7,-82,35,k%2?main:accent)}
       circle(0,0,34,main);circle(0,0,23,bg)
    }else{
       circle(-13,-13,141,accent)
       path([[-162,53],[-130,-86],[-66,-77],[-47,-24],[53,11],[143,0],[158,27],[88,68],[-73,81]],main)
       path([[-166,55],[-66,70],[151,24],[159,51],[80,92],[-157,104]],bg)
       path([[-68,-21],[-9,28],[88,8],[-22,49]],accent)
    }
    g.restore()
    type(name,246,title?378:99,96,main,435,980,true)
    fill(0,441,512,71,bg);type(sayings[j%16],254,478,32,main,447)
    for(let i=0;i<4;i++)fill(32+i*114,429,102,3,main)
 }
 function panel(x,y,w,h,fn){
   g.save();g.translate(x,y)
   g.beginPath();g.rect(0,0,w,h);g.clip()
   fn();g.restore()
 }
 for(let i=0;i<24;i++)panel(i%8*512,Math.floor(i/8)*512,512,512,()=>campaign(i))
 for(const [i,[name,cn,bg,main,accent]]of brands.entries()){
    const x=i%8*512,y=Math.floor(i/8)*128
    panel(x,y+1536,512,128,()=>{
       fill(0,0,512,128,bg)
       layout(g,brandArt(i,1),(x,y,r,a,b,c)=>logo(x,y,r,i,a,b,c))
    })
    panel(128*i,2048,128,512,()=>{
       fill(0,0,128,512,bg)
       fill(7,7,114,498,main)
       fill(11,11,106,490,bg)
       logo(64,66,74,i,main,accent,bg)
       const N=cn.length
       for(const [j,a] of [...cn].entries())type(a,64,126+(j+.5)*317/N,Math.min(72,296/N),main,84)
       const tag=name.match(/[A-Za-z]/)?name:'BX / '+(11+i)
       fill(20,447,88,4,accent)
       type(tag,64,475,23,main,86,925,i%2===0)
       for(let j=0;j<4;j++)fill(84+j*6,20,3,5+(i+j)%4*3,accent)
    })
    panel(x,y+2560,512,128,()=>{
       layout(g,brandArt(i,3),(x,y,r,a,b,c)=>logo(x,y,r,i,a,b,c))
    })
 }
 return c
}
function paint(){
 const t=printedSheet(raster)
 t.name='白汐全市 · 店招与楼宇海报'
 t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true
 return t
}
export function media(){
 if(!book){
    book=new T.MeshBasicMaterial({map:paint(),vertexColors:true,side:T.FrontSide})
    book.name='影墙 · 城市平面';book.userData.cityAds=true
 }
 return book
}
export function tilePrint(b,points,k,kind=0,power=1){
 const index=(k>>>0)%(kind===0?24:32)
 const w=kind===2?128:512,h=kind===0||kind===2?512:128
 const u=kind===2?index*128:index%8*512
 const v=kind===2?2048:([0,1536,2048,2560][kind]+Math.floor(index/8)*h)
 const i=b.p.length/3
 for(const [j,[a,z]]of [[0,1],[1,1],[1,0],[0,0]].entries()){
   const v0=(v+4+(h-8)*z)/H
   b.add(points[j],[power,power,power],(u+4+(w-8)*a)/W,v0)
 }
 b.i.push(i,i+1,i+2,i,i+2,i+3)
}
