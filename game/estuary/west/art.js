// One city print run for the two docks, school, glasshouse and the ten
// family counters. All graphics are drawn in the offline page's own canvas.
import {PlaneGeometry,Color} from 'three'
import {drawOnce} from '../../library/kit.js'
import {tau,pi,pale,white,ink,deep,blue,foam,turquoise,aqua,rose,pink,orange,lemon} from './envelope.js'

export const kiosks=[
 ['银鳍鱼铺','FISH','银线鲷','海鲈鱼','鲜鱿',0x006eac,0x2dcce5],
 ['檬青冰室','SODA','青柠汽泡','西柚茶','苏打',0x008e91,0xb4e939],
 ['日向金果','CITRUS','小蜜柑','血橙','白桃',0xdb4a1f,0xffb323],
 ['潮贝集','SHELLS','扇贝','海螺','蓝口贝',0x4a54c2,0x9b9bf6],
 ['轻云面包','BAKE','海盐卷','酥角','奶油包',0xc24e42,0xffb990],
 ['青岬茶事','MATCHA','抹茶','烘青','抹茶拿铁',0x268158,0x8bd176],
 ['珊瑚花铺','BLOOM','风铃草','洋桔梗','白菊',0xd62168,0xff889b],
 ['汐川饭团','NORI','海苔','梅香','金枪鱼',0x076071,0x3cceaf],
 ['栀夏雪冰','GELATO','草莓','酸乳','薄荷',0xa13aaa,0xf28dbb],
 ['蓝帆纪念','POST','海风信笺','风铃','明信片',0x2456b8,0x54a2ee]
]
const legends={
 mart:['海棠市集','BAIFAN   /   FRESH HALL',deep,lemon],
 table:['海棠食集','EAST   /   SEA KITCHEN',0xdf3a29,lemon],
 roller:['白帆轮滑基地','WEST   /   ROLLER CLUB',0x203188,0x1acbc5],
 gym:['风翼体能馆','INDOOR    /    FIELD 03',blue,orange],
 school:['风帆运动学院','BAIFAN   SPORTS   ACADEMY',0x153a80,lemon],
 labs:['运动科学中心','SPORT  SCIENCE    /    02',0x006f9c,foam],
 stage:['帆影礼堂','AUDITORIUM    /    04',0x2b317f,rose],
 rescue:['海上急救室','FIRST   AID',0xd93851,white],
 seed:['雾光温室','KIRI   /   NURSERY',0x147453,0xb9ed6b],
 hotel:['月池','MOONPOOL     H O T E L',0x163d5d,0xffbc62],
 lodge:['山月院','MOONPOOL    /    VILLAS',0x205278,0xffcb8a],
 bath:['松风水疗','SPA    /    OPEN  AIR',0x168887,0x97efef],
 tea:['浅坂制茶所','ASAKA    TEA   WORKS',0x28534d,0xdfe76c],
 jade:['春梢试种','SPRING    /    N° 01',0x417537,lemon],
 pier:['白帆渡口','BAIFAN   /   PIER',0x027494,lemon],
 cafe:['白檐','SOUTH    DINING',0x2e4b60,0xf9b068],
 fare:['鲜鱼卸货口','RECEIVING   ONLY',0x326079,0xfdb82e],
 open:['今日鲜获','FRESH   CATCH',0x057bb2,lemon],
 bowl:['海风食堂','FISH   AND   RICE',0xf3562b,0x092678],
 ice:['鲜果汽水','FRESH   FRUITS',0xde356a,lemon],
 race:['风驰','WHEELS     /     100 M',0x0944a0,0xb7eb37],
 sprout:['育苗体验','NURSERY    /    N° 02',0x167460,0xcbe965],
 cycle:['骑行驿站','HILL   /   CYCLE   PARK',0x18755d,lemon],
 aroma:['茶香实验室','FLAVOUR    /    STUDIO',0x487543,lemon],
 track:['追风环道','CHASE    /    CIRCUIT',0x0d447c,lemon],
 hoops:['白帆篮场','BAIFAN    /    COURT',0xe65824,lemon],
 tennis:['青少年网球','BAIFAN   /   TENNIS',0x056f6e,0xacec50],
 skate:['河口轮滑公园','BAIFAN   /   SKATE',0x2850ab,0x6ff3db],
 apple:['林檎气泡屋','RINGO    /   FRUIT   BAR',0xb81841,0xffde78],
 dawn:['晨露茶亭','DEW    /    TEA   ROOM',0x096955,0xc9ec62],
 bird:['浅坂观鸟站','ASAKA   /   BIRD   HIDE',0x106d82,0xffffbe],
 listen:['听泉咖啡','SPRING   /   ROASTERS',0x166966,0xffdb8c]
}
const W=2048,H=2048,boxes={}
const css=c=>'#'+(c>>>0).toString(16).padStart(6,'0')
function text(g,t,x,y,size,tint,w,weight=800,align='center'){
 g.font=weight+' '+size+'px "Microsoft YaHei",Arial,sans-serif';g.fillStyle=css(tint)
 g.textBaseline='middle';g.textAlign=align;g.fillText(t,x,y,w)
}
function patch(g,tint,path){
 g.beginPath();path(g);g.closePath();g.fillStyle=css(tint);g.fill()
}
function polygon(g,c,...p){
 patch(g,c,()=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])})
}
function circle(g,c,x,y,r){
 patch(g,c,()=>g.arc(x,y,r,0,tau))
}
function stripe(g,c,x,y,h,w){
 g.fillStyle=css(c);g.fillRect(x,y,w,h)
}
function spark(g,x,y,r,c=white){
 polygon(g,c,x,y-r,x+r*.21,y-r*.22,x+r*.85,y,x+r*.21,y+r*.22,x,y+r,x-r*.21,y+r*.22,x-r*.85,y,x-r*.21,y-r*.22)
}
function tuna(g,x,y,size,tilt=0){
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(size/440,size/440)
 polygon(g,deep,-22,-10,-69,-111,-30,-102,29,-46)
 patch(g,deep,()=>{
   g.moveTo(-226,-91);g.quadraticCurveTo(-168,-25,-151,-8)
   g.bezierCurveTo(7,-103,130,-95,228,-19)
   g.quadraticCurveTo(72,109,-147,5);g.lineTo(-227,89)
   g.quadraticCurveTo(-192,-4,-226,-91)
 })
 patch(g,white,()=>{
   g.moveTo(-158,-1);g.bezierCurveTo(-35,3,40,-68,223,-18)
   g.bezierCurveTo(95,91,12,63,-158,-1)
 })
 patch(g,0x0c92d9,()=>{
   g.moveTo(-110,-18);g.quadraticCurveTo(35,-95,187,-38)
   g.quadraticCurveTo(65,-66,-110,-18)
 })
 polygon(g,deep,72,-7,-18,96,9,26,24,0)
 polygon(g,0x04c5c4,45,14,-15,90,15,21)
 circle(g,white,142,-37,11);circle(g,ink,147,-37,6)
 g.restore()
}
function plume(g,c,x,y,s,rot){
 g.save();g.translate(x,y);g.scale(s,s);g.rotate(rot)
 patch(g,c,()=>{
   g.moveTo(0,0);g.bezierCurveTo(-39,-2,-55,-42,-103,-91)
   g.bezierCurveTo(-46,-100,7,-42,0,0)
 })
 patch(g,white,()=>{g.moveTo(-8,-8);g.lineTo(-83,-75);g.lineTo(-25,-32)})
 g.restore()
}
function emblem(g,k,c,x,y,r){
 g.save();g.translate(x,y);g.scale(r/50,r/50)
 if(k==='apple'){
     circle(g,c,-11,6,25);circle(g,c,14,7,24);circle(g,c,0,19,22)
     plume(g,white,0,-12,.488,1.346)
     circle(g,white,-18,-1,5);circle(g,white,42,-21,6);circle(g,white,-35,-35,7)
   }else if(k==='bird'){
     polygon(g,white,-46,-34,-10,-16,1,3,18,-18,47,-28,14,12,1,22,-14,12)
     polygon(g,c,-2,8,11,23,-7,39)
     circle(g,c,-27,25,8)
   }else if(k==='rescue'){
   stripe(g,white,-14,-44,88,28);stripe(g,white,-44,-14,28,88)
 }else if(['mart','table','open','bowl','fare'].includes(k)){
   circle(g,c,2,-5,41);tuna(g,0,0,117,-.44)
 }else if(['hotel','lodge','bath','cafe'].includes(k)){
   circle(g,c,0,-4,43)
   circle(g,legends[k][2],13,-17,38)
   polygon(g,white,-38,21,3,12,48,22,23,26,1,22)
 }else if(['seed','tea','aroma','jade','sprout','cycle','dawn','listen'].includes(k)){
   plume(g,c,-1,37,.68,.12);plume(g,white,1,28,.82,1.72)
 }else{
   polygon(g,c,-42,22,-7,-50,8,18)
   polygon(g,white,14,23,5,-31,49,24)
   polygon(g,white,-48,35,47,30,-17,45)
 }
 g.restore()
}
function wave(g,c,x,y,s){
 g.save();g.translate(x,y);g.scale(s,s)
 patch(g,c,()=>{
   g.moveTo(0,86);g.bezierCurveTo(82,38,115,-20,250,3)
   g.bezierCurveTo(182,6,168,33,183,40)
   g.bezierCurveTo(268,24,388,48,448,103);g.lineTo(0,103)
 })
 g.restore()
}
const art={
 shoal(g){
   stripe(g,blue,0,0,384,768)
   polygon(g,turquoise,0,0,570,0,380,384,0,384)
   circle(g,lemon,448,185,166)
   circle(g,orange,448,208,131)
   for(let i=0;i<6;i++)stripe(g,lemon,264,185+i*26,2+i*1.9,370)
   wave(g,0x96f8ff,4,175,1.9);wave(g,white,276,252,1.5)
   wave(g,0x036dce,-43,259,1.5);wave(g,0x13c7d1,328,290,1.1)
   tuna(g,430,182,529,-.42)
   for(const p of [[146,70,16],[541,33,8],[700,161,23],[200,129,12],[85,229,22],[579,223,14]])spark(g,...p)
   for(let i=0;i<22;i++)circle(g,pale,55+(i*101)%692,274+Math.cos(i*.7)*89,(i%5)+2)
   polygon(g,rose,690,0,755,0,690,139,627,139)
   polygon(g,white,721,0,732,0,679,112,667,112)
 },
 flight(g){
   stripe(g,0x153e9d,0,0,384,768)
   for(let i=-1;i<5;i++)polygon(g,[0x0b63b5,0x009fd4,0x24cbd9,0x064798,0x2069bd,0x128be0][i+1],170*i,384,170*i+160,384,170*i+413,0,170*i+253,0)
   circle(g,lemon,452,189,147)
   polygon(g,orange,0,236,509,132,184,251,384,241,38,368,0,368)
   polygon(g,white,164,160,633,58,353,211)
   polygon(g,0xb5efff,353,211,633,58,291,306)
   polygon(g,white,429,198,633,58,500,227)
   polygon(g,0xec3772,0,0,123,0,58,140,0,140)
   for(const p of [[619,213,21],[582,310,17],[111,183,14],[333,99,11],[201,343,20]])spark(g,...p)
   for(let j=0;j<5;j++)stripe(g,white,22,24+j*17,6,72-j*7)
 },
 grove(g){
   stripe(g,0x104d60,0,0,384,512)
   circle(g,lemon,316,146,96)
   for(let j=0;j<6;j++){
     const h=190+j*31
     patch(g,[0x158b93,0x80c858,0x47aa69,0xbada5e,0x20ab9e,0x01757a][j],()=>{
       g.moveTo(-12,h)
       g.bezierCurveTo(164,h-122*(j%2?1:-1),308,h+42,535,h-19)
       g.lineTo(535,395);g.lineTo(-12,395)
     })
   }
   plume(g,0xb8e789,203,251,1.4,.119);plume(g,white,216,226,1.5,1.76)
   for(const p of [[461,132,13],[416,251,31],[93,183,16],[243,86,11]])spark(g,...p)
 }
}
for(const [i,key]of Object.keys(art).entries())boxes[key]=[i*768,0,i===2?512:768,384]
for(const [i,key]of Object.keys(legends).entries())boxes[key]=[(i%4)*512,(i<24?384+Math.floor(i/4)*128:1792+128*Math.floor((i-24)/4)),512,128]
for(let i=0;i<10;i++){
 boxes['k'+i]=[i%5*408,1152+Math.floor(i/5)*96,408,96]
 boxes['m'+i]=[i%5*408,1344+Math.floor(i/5)*96,408,96]
}

// The final strip packs fabric pennants and the small enamel menu boards
// on the same print sheet as the façades. Prices follow the stall signs.
const flags=[
 ['鲜鱼','CATCH',0x04569d,0x00c9db],['海棠','BAIFAN',0xf25932,lemon],
 ['朝市','FRESH',0x00938c,0xc4ef4a],['海味','TIDE',0x2e419f,0x66d6ef],
 ['果汁','JUICE',0xf4476a,0xffad36],['饭团','RICE',0x008c85,0xafe03b],
 ['雪冰','ICE',0x753596,0xff87d4],['食集','TABLE',0xf65d31,0xffc428]
]
for(let i=0;i<8;i++)boxes['flag'+i]=[128*i,1536,128,256]
for(let i=0;i<4;i++)boxes['menu'+i]=[1024+256*i,1536,256,256]
function printFlag(g,i){
 const [cn,en,base,c]=flags[i]
 stripe(g,base,0,0,256,128)
 stripe(g,c,0,0,11,128)
 for(let j=0;j<5;j++)polygon(g,c,3+j*27,236,20+j*27,211,31+j*27,211,14+j*27,236)
 circle(g,c,64,46,29)
 if(i<4)tuna(g,64,45,88,-.28)
 else{
   for(let j=0;j<5;j++){
     const a=tau*(j+.15)/5
     circle(g,white,64+17*Math.cos(a),46+17*Math.sin(a),10)
   }
   circle(g,orange,64,46,8)
 }
 text(g,cn[0],64,102,51,white,87,900)
 text(g,cn[1],64,154,51,white,87,900)
 text(g,en,64,193,19,white,87)
}
function menu(g,i){
 const id=[0,3,7,8][i]
 const [cn,en,a,b,c,base,accent]=kiosks[id]
 stripe(g,white,0,0,256,256)
 stripe(g,base,0,0,95,256)
 text(g,cn,154,43,34,white,160,900)
 text(g,en,151,74,15,white,146)
 circle(g,accent,46,49,31)
 if(i===0)tuna(g,43,49,76,-.53)
 else if(i===1){
    for(let j=0;j<7;j++){
      g.save();g.translate(46,69);g.rotate((j-3)*.283)
      polygon(g,white,-3,-41,4,-41,1,3,-1,3);g.restore()
    }
 }else if(i===2){
    polygon(g,white,24,64,44,24,70,64);stripe(g,ink,39,48,19,15)
 }else{
    polygon(g,white,31,48,62,48,47,76)
    for(const [k,x,y]of [[orange,38,45],[lemon,55,45],[white,46,32]])circle(g,k,x,y,11)
 }
 for(const [j,t]of [a,b,c].entries()){
   stripe(g,accent,14,115+40*j,20,4)
   text(g,t,30,125+40*j,23,ink,131,700,'left')
   text(g,'¥ '+[15,23,18,32,26,12,19][(id+j*3)%7],201,125+40*j,25,base,84,900)
 }
 stripe(g,base,0,234,22,256)
}
export function inkUV(key,u,v){
 const [x,y,w,h]=boxes[key]
 return [(x+4+u*(w-8))/W,1-(y+4+(1-v)*(h-8))/H]
}
function print(g){
 g.fillStyle='#15384d';g.fillRect(0,0,W,H)
 for(const [k,[x,y,w,h]]of Object.entries(boxes)){
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
   if(k.startsWith('flag'))printFlag(g,+k.at(-1))
   else if(k.startsWith('menu'))menu(g,+k.at(-1))
   else if(art[k])art[k](g)
   else if(legends[k]){
     const [cn,en,back,accent]=legends[k]
     stripe(g,back,0,0,h,w);emblem(g,k,accent,76,62,48)
     stripe(g,accent,144,19,90,3)
     text(g,cn,316,47,54,white,297,900)
     text(g,en,316,95,18,white,300,700)
     stripe(g,accent,497,0,h,15)
   }else{
     const [cn,en,a,b,c,back,alt]=kiosks[+k[1]]
     if(k[0]==='k'){
       stripe(g,back,0,0,h,w)
       for(let i=0;i<4;i++)polygon(g,alt,22+18*i,74,40+18*i,21,54+18*i,21,36+18*i,74)
       text(g,cn,206,46,46,white,173,900)
       text(g,en,341,47,21,white,92)
     }else{
       stripe(g,pale,0,0,h,w);stripe(g,back,0,0,9,w)
       for(const [j,t]of [a,b,c].entries()){
         text(g,t,72+j*132,39,26,deep,113)
         text(g,'¥ '+[15,23,18,32,26,12,19][(+k[1]+j*3)%7],72+j*132,72,23,back,117)
       }
     }
   }
   g.restore()
 }
}
const plate=new Map()
function rectangle(key){
 if(!plate.has(key)){
   const g=new PlaneGeometry(1,1)
   const uv=g.getAttribute('uv')
   for(let j=0;j<uv.count;j++)uv.setXY(j,...inkUV(key,uv.getX(j),uv.getY(j)))
   g.name='West / '+key
   plate.set(key,g)
 }
 return plate.get(key)
}
export function printMap(){
 return drawOnce('baixi.west.print',W,H,print,{bright:1.09})
}
export function board(b,key,x,y,z,w,h,yaw=0,tilt=0){
 b.put(rectangle(key),x,y,z,w,h,1,white,printMap(),tilt,yaw)
}
export function badge(b,key,x,y,z,w,h,trim=white){
 b.box(x,y,z,w+.14,h+.14,.159,trim,'paint')
 b.box(x,y,z+.083,w+.062,h+.062,.027,ink,'metal')
 board(b,key,x,y,z+.106,w,h)
}
export const accent=k=>legends[k][3]
