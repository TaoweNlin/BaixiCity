import {PI,TAU,drawOnce,decalText,seeded} from '../kit.js'
const swatch=(cn,en,sub,line,main,tint,acid,paper=0xffefce)=>({cn,en,sub,line,main,tint,acid,paper})
export const identities={
 coral:swatch('潮螺小馆','CORAL','盐烤 · 砂锅 · 贝类','招牌烤扇贝  26',0x9d3726,0xc05834,0xffb34c),
 shoal:swatch('银鳞鱼市','SHOAL','白帆渔协 · 今晨上岸','冰鲜直送   06:30',0x193b50,0x298286,0xf58943),
 inn:swatch('海棠旅社','MARIS','海景房 · 长住公寓','枕着浪花入眠',0x225961,0x4b9398,0xee5b34),
 surf:swatch('追浪冲浪社','THE SWELL','租板 · 课程 · 修理','出发去南滩',0x124877,0x278eb2,0xf67b46),
 bean:swatch('小帆咖啡','SKIFF','手冲 · 肉桂卷','海盐冰拿铁  18',0x563529,0xa26841,0xf9b65e),
 citrus:swatch('橙花商店','ORANGE','柑橘 · 蜂蜜 · 果酱','手作橙花糖',0x2b604c,0x628340,0xf28a28),
 pearl:swatch('珍珠冰铺','LAGOON','手摇冰沙 · 汽水','今日推荐  12',0x2c596b,0x2b9391,0xf67565),
 shard:swatch('陶屿工房','FORM','陶器与釉彩','土与火的节奏',0x4d3930,0xa25332,0xd38658,0xf2e2c6),
 press:swatch('套色版画室','REPRINT','版画艺术 · 独立出版','山的轮廓',0x223543,0x1c7275,0xde5934,0xf8eacb),
 arc:swatch('炉光艺廊','ARCHES','当代艺术联展','回声  01—07',0x34313b,0xb9653c,0xe49e55,0xf6e5cb),
 glass:swatch('砂丘茶室','DUNE','新茶 · 甜点 · 陶器','枝头上的春天',0x364b44,0x567568,0xd68349,0xf6ebc9),
 bronze:swatch('铸造与形态','CAST','滨河雕塑季','露天收藏系列',0x264041,0x63746e,0xc86633,0xf9efd4),
 yard:swatch('东屿修船所','EAST ISLE','机修 · 保养 · 吊装','修造船台  04',0x142f40,0x27647a,0xffaa28,0xfff3d9),
 engine:swatch('海虎机电','TURBINE','船用零件 · 发动机','机电备件仓库',0x154c59,0x1c7a84,0xeeb836,0xffefcc),
 diner:swatch('船工食堂','MESS HALL','热汤 · 海鲜面 · 盖饭','牛肉大碗面  16',0x9e3923,0xbc5833,0xf3bd5b,0xffebbd),
 deck:swatch('港务值班室','WATCH','东屿船坞 · 甲班','工作区请戴安全帽',0x183346,0x276080,0xf1a83b,0xf4edd6),
 union:swatch('白帆渔协','BAIFAN','合作渔场 · 捕捞许可','白帆海鲜早市',0x18464b,0x297375,0xe97b44)
}
const hex=t=>'#'+t.toString(16).padStart(6,'0')
function shape(g,c,points){
 g.beginPath()
 for(let i=0;i<points.length;i++){
  const p=points[i]
  if(p.length===6)g.bezierCurveTo(...p)
  else if(p.length===4)g.quadraticCurveTo(...p)
  else if(i)g.lineTo(...p)
  else g.moveTo(...p)
 }
 g.closePath();g.fillStyle=hex(c);g.fill()
}
function dot(g,c,x,y,r){
 g.fillStyle=hex(c);g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
}
function stroke(g,c,l,points){
 g.strokeStyle=hex(c);g.lineWidth=l;g.lineCap='round';g.lineJoin='round';g.beginPath()
 for(const [i,p] of points.entries()){
  if(!i)g.moveTo(...p)
  else if(p.length===4)g.quadraticCurveTo(...p)
  else g.lineTo(...p)
 }
 g.stroke()
}
function motifs(g,key,x,y,r,version=0){
 const p=identities[key],{main:c,tint:t,acid:a,paper:w}=p
 g.save();g.translate(x,y);g.scale(r/200,r/200)
 g.beginPath();g.rect(-100,-100,200,200);g.clip()
 g.fillStyle=hex(w);g.fillRect(-103,-103,206,206)
 const disk=(col,x,y,R)=>dot(g,col,x,y,R),line=(col,thick,...v)=>stroke(g,col,thick,v),area=(col,...v)=>shape(g,col,v)
 function waves(h){
  for(let i=0;i<5;i++){
   const row=h+14*i
   const v=[]
   for(let j=0;j<=60;j++)v.push([-103+j*3.5,row+6*Math.sin(j*.383+i*.616)])
   line(i%2?t:c,6,...v)
  }
 }
 if(['shoal','union'].includes(key)){
  disk(a,43,-47,34)
  g.save();g.rotate(-.297)
  area(c,[-62,-4],[-91,-37],[-84,-2],[-96,36],[-62,14],[17,82,86,14,91,-2],[62,-31,15,-58,-62,-4])
  area(t,[-45,-12],[-8,-57],[29,-32],[82,-27,76,-10,76,-10],[10,-22,-45,-5])
  area(t,[-9,36],[23,49],[19,19])
  line(w,3,[33,-28],[21,-7,32,24])
  disk(w,50,-11,9);disk(c,52,-10,5)
  for(let j=0;j<4;j++)line(w,2.9,[-36+15*j,-3],[-24+15*j,4,-32+15*j,11])
  g.restore();waves(68)
 }else if(key==='coral'){
  disk(a,0,-8,87)
  for(let j=-4;j<=4;j++){
   g.save();g.translate(0,59);g.rotate(j*.274)
   const len=133-2.58*j*j
   area(j%2?t:c,[0,0],[-17,-len+26],[-24,-len-12,21,-len-7,16,-len+26],[0,0]);g.restore()
  }
  line(w,5,[-38,65],[0,51,41,64]);waves(85)
 }else if(key==='inn'||key==='yard'||key==='deck'){
  disk(a,-53,-39,38)
  if(key==='inn'){
   area(c,[-35,48],[-17,-55],[14,-55],[36,48]);area(t,[-30,32],[-26,11],[28,-10],[33,12])
   area(c,[-26,-61],[0,-87],[26,-61],[20,-57],[-17,-57])
   line(w,5,[0,-38],[0,-23])
   area(t,[-100,46],[-57,41],[-11,22],[62,45],[100,34],[100,59],[-100,59])
  }else{
   area(c,[-95,8],[-29,17],[95,-3],[66,37],[-66,44]);area(t,[-63,8],[-63,-27],[34,-27],[51,1])
   for(let j=0;j<5;j++)line(w,8,[-52+18*j,-17],[-43+18*j,-17])
   line(c,6,[-32,-61],[-32,-31],[18,-31],[18,-53])
   line(c,6,[4,-87],[4,-46]);line(c,5,[-11,-73],[22,-73])
   disk(a,47,18,8)
  }
  waves(54)
 }else if(key==='surf'){
  disk(a,20,-21,62)
  area(t,[-109,69],[-74,71,-52,-88,49,-57],[113,-34,69,9,63,5],[52,-35,12,-11,21,7],[17,48,88,33,106,26],[106,77],[-109,77])
  for(let j=0;j<4;j++)line(c,5,[-104,94-j*7],[-32,51-j*25,4,55-j*7],[66,76-j*7,118,50-j*8])
  line(w,5,[-81,62],[-21,-58,29,-46]);for(let j=0;j<10;j++)disk(t,37+j*6,-57-18*Math.sin(j*.31),2+j%3)
 }else if(key==='bean'||key==='glass'||key==='diner'){
  disk(a,-36,-31,47)
  area(c,[-81,-13],[81,-13],[78,48,25,55],[-24,55],[-73,37,-81,-13])
  line(c,10,[-76,68],[76,68]);line(t,8,[-65,6],[53,6])
  if(key!=='diner')line(c,8,[75,-4],[114,27,62,32])
  for(let j=-1;j<=1;j++)line(c,5,[24*j,-28],[9+24*j,-38,23*j,-53],[24*j-10,-69,24*j,-83])
  if(key==='diner')for(let j=0;j<2;j++)line(t,5,[37+10*j,-18],[74+13*j,-87])
 }else if(key==='pearl'||key==='citrus'){
  for(const [x,y,col] of [[-28,-14,t],[-47,32,c],[15,21,a]]){
   disk(col,x,y,55);disk(w,x,y,46)
   for(let j=0;j<9;j++){
    g.save();g.translate(x,y);g.rotate(TAU*j/9);area(col,[0,6],[-12,39],[-5,45,11,39]);g.restore()
   }
  }
  area(c,[36,-41],[34,-73,82,-81],[82,-43,36,-41]);area(t,[30,-38],[-10,-44,7,-88],[38,-76,30,-38])
 }else if(key==='engine'){
  for(let i=0;i<11;i++){
   g.rotate(TAU/11)
   area(c,[-13,64],[-9,91],[9,91],[14,64])
  }
  disk(c,0,0,70);disk(w,0,0,54);disk(t,0,0,44);disk(a,0,0,26);disk(w,0,0,16)
  for(let i=0;i<6;i++){g.rotate(TAU/6);disk(w,0,35,5)}
 }else if(key==='shard'||key==='bronze'){
  disk(a,-38,-31,49)
  area(t,[-28,-75],[29,-75],[16,-23],[65,-6,72,62,23,81],[-23,81],[-69,72,-69,-9,-13,-23])
  area(c,[0,-75],[31,-75],[16,-23],[65,-6,72,62,22,81],[0,81])
  for(let i=0;i<4;i++)line(w,3,[-47,-1+12*i],[0,15+12*i,47,-1+12*i])
 }else{
  disk(a,45,-39,48)
  if(key==='press'){
   area(t,[-109,38],[-53,-61],[80,62],[100,106],[-109,106])
   area(c,[-109,93],[34,-15],[110,33],[110,103],[-109,103])
   for(let i=0;i<7;i++)line(w,3,[-89,113+i*8],[44,12+i*8],[118,62+i*8])
  }else{
   for(let j=0;j<6;j++){
    const a0=80-j*11
    g.beginPath();g.moveTo(-a0,99);g.lineTo(-a0,12);g.arc(0,12,a0,PI,TAU);g.lineTo(a0,99)
    g.lineWidth=7;g.strokeStyle=hex((j+version)%2?t:c);g.stroke()
   }
  }
 }
 g.restore()
}
function paperGrain(g,width,height,seed){
 const rnd=seeded(seed+3218)
 g.fillStyle='rgba(88,46,17,.16)'
 for(let k=0;k<854;k++)g.fillRect(rnd()*width,rnd()*height,1+rnd()*2,.8+rnd())
}
function word(g,text,x,y,size,c,width,weight=800,latin=false,align='center'){
 decalText(g,text,x,y,size,hex(c),width,weight,latin?'Arial':'Microsoft YaHei',align)
}
export function print(key,layout='poster',version=0){
 const p=identities[key],{main:c,tint:t,acid:a,paper:w}=p
 const [width,height]=layout==='flag'?[188,696]:layout==='plate'?[806,186]:layout==='seal'?[276,276]:[384,560]
 return drawOnce('quarters.'+key+'.'+layout+'/'+version,width,height,(g,W,H)=>{
  const dark=version%2===0,base=dark?c:w,face=dark?w:c
  g.fillStyle=hex(base);g.fillRect(0,0,W,H)
  const edge=(x,y,s,d,col)=>{g.fillStyle=hex(col);g.fillRect(x,y,s,d)}
  if(layout==='seal')motifs(g,key,138,138,W,version)
  else if(layout==='flag'){
   motifs(g,key,W*.5,92,158,version)
   const n=p.cn.length
   for(let j=0;j<n;j++)word(g,p.cn[j],W*.5,195+385*(j+.5)/n,80,face,147,850)
   edge(15,597,158,4,a);word(g,p.en,W*.5,639,44,face,162,900,true)
   edge(11,670,166,5,a)
  }else if(layout==='plate'){
   motifs(g,key,92,93,158,version)
   word(g,p.cn,363,79,78,face,329,860);word(g,p.en,363,141,37,face,323,900,true)
   edge(558,22,4,141,a)
   word(g,p.sub,669,74,35,face,193,780);word(g,'BAIXI   /   '+String(version+1).padStart(2,'0'),669,121,26,face,199,690,true)
  }else{
   word(g,p.en,W*.5,57,74,face,W-38,930,true)
   edge(17,99,W-34,4,a)
   motifs(g,key,192,281,348,version)
   word(g,p.line,152,495,37,face,269,820)
   word(g,p.sub,152,534,22,face,269,600)
   edge(305,469,62,69,dark?a:c)
   word(g,'0'+(version+1),336,505,39,w,51,900,true)
  }
  paperGrain(g,W,H,key.length*1781+version)
 },{unlit:false})
}
export function strip(text,base=0x203444,face=0xffebc8,glow=false){
 return drawOnce('quarters.type/'+text+'/'+base+'/'+face+'/'+glow,608,118,(g,W,H)=>{
  g.fillStyle=hex(base);g.fillRect(0,0,W,H)
  word(g,text,W*.5,H*.525,69,face,W-44,840)
 },{unlit:glow,bright:glow?.736:1})
}
