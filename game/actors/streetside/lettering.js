// A single bilingual wayfinding and shop-art atlas for the whole district.
// Draw the paper once at startup. Geometry carries the individual UV rects.
import * as T from 'three'
const slots={
 ticketA:[6,4,1,.25],ticketB:[6,4.25,1,.25],ticketC:[6,4.5,1,.25],ticketD:[6,4.75,1,.25],
 serial:[0,.392578125,.5,.286],seal:[0,.692,.5,.308],
 desk:[.5,0,.5,.6875],sale:[.5,.6875,.5,.3125],
 walk:[1,0],road:[2,0,2],bus:[4,0,3],roundel:[7,0],
 led:[0,1,2],paper:[0,2,2],times:[2,1,1,2],fruit:[3,1,1,2],metro:[4,1,1,2],taxi:[5,1,2],taxifare:[5,2,2],pole:[7,1,1,2],
 coversA:[0,3],coversB:[1,3],coversC:[2,3],coversD:[3,3],cafe:[4,3,2],menu:[6,3,1,2],coffee:[7,3],
 post:[0,4,2],pickup:[2,4],code:[3,4],parcel:[4,4],power:[5,4],plug:[7,4],
 park:[0,5],ev:[1,5,2],rate:[3,5],works:[4,5,2],stripe:[6,5,2],
 guard:[0,6,2],cam:[2,6],bike:[3,6,2],wheel:[5,6],danger:[6,6],id:[7,6],
 club:[0,7,2],papers:[2,7],can:[3,7],signal:[4,7],lamp:[5,7],blue:[6,7],brand:[7,7]
}
const N=2048,P=256,pad=4
export function stampUV(name){
 const s=slots[name]
 if(!s)throw Error('Unknown streetside face '+name)
 const [x,y,w=1,h=1]=s
 return [(x*P+pad)/N,1-((y+h)*P-pad)/N,(w*P-2*pad)/N,(h*P-2*pad)/N]
}
const dark='#132d42',ink='#243552',mint='#77f4cd',sea='#06777d',lime='#dbf572',sky='#95e4f1',milk='#fcf7e6',
   red='#e8513b',sand='#ffc04a',blue='#2c5aa1',orange='#ff7b3b',plum='#70496b',pale='#dcecef',cream='#f5dd97'
const colors=[sea,red,blue,orange,plum]
function draw(g,key,W,H){
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const bg=c=>box(0,0,W,H,c)
 const alpha=(x,y,s,r,c,width=W,align='center',weight=800,font='Microsoft YaHei')=>{
   g.fillStyle=c;g.font=weight+' '+r+'px "'+font+'","Microsoft YaHei",sans-serif'
   g.textBaseline='middle';g.textAlign=align;g.fillText(s,x,y,width)
 }
 const text=(y,s,r,c,max=.92*W)=>alpha(W*.5,y,s,r,c,max)
 const num=(x,y,s,r,c,width)=>alpha(x,y,s,r,c,width,'center',900,'Arial')
 const rule=(a,c,width=6)=>{
   g.beginPath();g.moveTo(...a[0]);for(let i=1;i<a.length;i++)g.lineTo(...a[i])
   g.lineCap='round';g.lineJoin='round';g.strokeStyle=c;g.lineWidth=width;g.stroke()
 }
 const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill()}
 const circle=(x,y,r,w,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 const mini=(x,y,w,n,c=ink,step=9)=>{for(let j=0;j<n;j++)box(x,y+j*step,w*(.62+.369*Math.sin(j*7.836+1.1)**2),3,c)}
 const land=(y,c)=>{
   for(let j=0;j<18;j++){
    const x=j*W/16,h=23+94*Math.sin(j*5.327)**2
    box(x,y-h,W/16+1,h,c)
    if(!((j+1)%3))box(x+7,y-h-13,3,16,c)
    for(let i=0;i<3;i++)for(let u=1;u<=h/11;u++)if((i+u+j)%3===0)box(x+2+i*5,y-u*10,2,3,sand)
   }
 }
 const wheel=(x,y,r)=>{circle(x,y,r,8,milk);dot(x,y,6,milk)}
 const sign=(title,subtitle,c,f=milk)=>{
    bg(c);box(0,0,W,16,f);box(0,H-18,W,19,f)
    text(.401*H,title,110,f,.895*W);text(.791*H,subtitle,30,f,.917*W)
 }
 const sun=(x,y,r)=>{
  dot(x,y,r,milk);dot(x,y,r*.918,orange)
  for(let j=0;j<9;j++){
   const t=j*Math.PI/4.5
   rule([[x,y],[x+r*.94*Math.sin(t),y+r*.94*Math.cos(t)]],milk,r*.05)
  }
  dot(x,y,r*.173,milk)
 }
 switch(key){
 case 'sale':
   bg(sand);num(63,41,'¥ 12.00',32,ink,109);break
 case 'desk':
   bg(ink);box(6,6,W-12,48,sea);text(31,'欢迎光临',21,milk)
   text(78,'BX   /   08',18,mint);mini(13,97,106,6,pale,8)
   box(12,152,W-24,7,orange);break
 case 'walk':{
   bg('#092a31');const c='#79ffbf'
   dot(139,44,22,c);rule([[132,83],[111,142],[77,212]],c,26)
   rule([[114,143],[157,176],[168,215]],c,24)
   rule([[67,129],[81,102],[127,84],[159,116],[187,129]],c,19)
   break
 }
 case 'road':
   bg(sea);box(0,0,W,12,milk);box(0,H-12,W,12,milk);text(104,'海  风  路',103,milk)
   text(192,'HAIFENG   ROAD    /    01',24,mint);break
 case 'bus':
   bg(dark);box(0,0,133,H,sea);num(67,103,'17',104,milk,106);text(101,'',4,milk)
   alpha(66,181,'环线',33,mint)
   alpha(403,103,'杏花里　⇄　白汐湾',102,milk,408)
   alpha(403,190,'XINGHUALI    /    BAIXI BAY',27,sky)
   alpha(686,117,'→',106,mint);break
 case 'roundel':
   bg(sea);dot(128,128,102,milk)
   box(69,57,118,127,sea);box(82,76,92,53,milk)
   for(const x of [91,164]){dot(x,156,10,milk);box(x-8,179,17,24,sea)}break
 case 'led':
   bg('#0e202e')
   for(let i=0;i<3;i++){
    const y=51+77*i,c=i===0?mint:sand
    num(53,y,['17','27','41'][i],49,c,73)
    alpha(218,y,['滨海环线','夜航埠','风车岭'][i],42,c,208)
    alpha(426,y,['循环运行','末班车','周末线'][i],34,c,130)
    box(22,y+34,468,2,'#63747b')
   }break
 case 'times':
   bg(milk);box(0,0,W,64,sea);text(34,'本站时刻表',31,milk)
   for(let i=0;i<3;i++){
    const y=78+137*i,c=colors[i]
    box(14,y,62,37,c);num(45,y+20,['17','27','41'][i],28,milk)
    alpha(154,y+19,['滨海环线','夜航埠','风车岭'][i],21,dark)
    for(let j=0;j<10;j++){
     const x=24+j*23
     if(j<9)box(x,y+55,25,4,c)
     dot(x,y+57,5,c)
     const places=['杏花里','梧桐路','星环口','观潮里','白汐湾','灯台路','钟楼路','旧海关','杏花里','云山路']
     const stop=j===9?['滨海环线','夜航埠','风车岭'][i]:places[(j+i*3)%places.length]
     for(let k=0;k<stop.length;k++)alpha(x,y+73+k*13,stop[k],12,ink,15)
     if(j===4){circle(x,y+57,8,2,red);dot(x,y+57,3,milk)}
    }
   }
   box(0,484,W,28,dark);text(498,'05:40   —   23:36',17,milk);break
 case 'fruit':
   bg('#e96330')
   for(let i=-2;i<14;i++)rule([[0,i*42],[W,i*42-64]],'#fa7534',19)
   text(68,'冰橘',94,milk);text(148,'汽水社',62,cream);text(195,'HAIFENG   SODA',20,milk)
   dot(123,347,105,sand);sun(145,342,83);sun(42,393,38)
   for(let j=0;j<18;j++)circle((j*91)%247,222+(j*47)%213,4+j%4,2,milk)
   box(0,458,W,54,sea);text(484,'现榨  •  无糖  •  气泡',19,milk);break
 case 'metro':
   bg('#e2e9e3')
   for(let i=0;i<17;i++)rule([[0,25*i+56],[256,25*i+47]],milk,7)
   for(let i=0;i<12;i++)rule([[29*i+4,43],[29*i-84,441]],milk,6)
   box(0,0,W,62,dark);text(33,'白汐  /  线路图',26,milk)
   rule([[0,322],[86,294],[121,240],[256,204]],sky,34)
   for(let i=0;i<4;i++){
    const points=Array.from({length:7},(_,j)=>[47+44*i+25*Math.sin(i*4+j),105+47*j])
    rule(points,colors[i],9);for(const [x,y] of points){dot(x,y,7,dark);dot(x,y,4,milk)}
   }
   dot(128,231,15,red);dot(128,231,6,milk);box(144,219,102,27,red);alpha(195,232,'当前位置',15,milk,96);alpha(73,449,'08    镜湾中心',14,sea,121);alpha(191,449,'27   夜航埠',14,red,104);box(12,468,232,2,sea)
   text(492,'BAIXI   TRANSIT',15,sea);break
 case 'taxi':sign('TAXI','出 租 车 候 车 点',sand,dark);break
 case 'taxifare':
   bg(milk);box(0,0,W,76,sand);text(41,'白汐市计价标准',41,dark)
   num(98,155,'12',76,red,136);alpha(103,214,'元 / 3 公里',23,dark)
   for(let i=0;i<3;i++)mini(199,103+i*43,282,3,ink)
   break
 case 'pole':
   bg(dark);box(0,0,W,108,sand);text(55,'TAXI',77,dark)
   for(let j=0;j<4;j++)text(165+j*82,'顺序候车'[j],69,milk);break
 case 'paper':sign('海 岸 书 报','DAILY   /   PRESS     07:00–22:00',red);break
 case 'coversA':case 'coversB':case 'coversC':case 'coversD':{
   const i='ABCD'.indexOf(key.at(-1)),col=colors[i]
   if(!i){
     bg('#f5efdc');text(37,'湾岸周报',47,ink);box(11,65,231,4,red)
     box(15,79,133,55,sky);dot(98,97,14,orange)
     for(let j=0;j<8;j++)box(16+j*16,114-j%4*8,13,21+j%4*8,sea)
     mini(156,82,89,8,ink,7);mini(18,158,106,8,ink,7);mini(137,158,104,8,ink,7)
     box(15,141,221,9,ink)
   }else if(i===1){
     bg(red);dot(194,115,67,sand);text(41,'剧 场',51,milk)
     for(let j=0;j<5;j++)rule([[26+j*52,82],[141,199]],plum,9)
     dot(133,148,49,plum);dot(111,133,42,milk);dot(139,134,6,dark)
     rule([[83,116],[109,129],[142,106]],red,6)
     text(193,'STAGE   /   07',23,milk)
   }else if(i===2){
     bg('#7cd3f0');text(43,'FERRY',61,blue);dot(177,108,34,milk)
     box(0,173,W,78,blue);box(103,89,25,51,orange)
     box(68,121,99,51,milk);box(91,114,56,23,cream)
     for(let n=0;n<5;n++)box(74+19*n,133,11,15,ink)
     rule([[39,152],[188,152],[163,181],[76,181],[39,152]],ink,12)
     for(let j=0;j<4;j++)rule([[4+j*64,189],[26+j*64,195],[61+j*64,189]],milk,5)
   }else{
     bg('#ffcb58');text(36,'CITY NOW',43,ink);dot(145,135,76,ink)
     for(let n=0;n<6;n++)circle(145,135,38+6*n,2,plum)
     dot(145,135,29,red);dot(145,135,7,cream)
     box(15,79,61,92,milk);num(45,105,'24',37,red);mini(22,136,46,4,ink,6)
   }
   box(0,217,W,42,milk);mini(13,224,179,3,col);box(204,219,38,22,ink)
   for(let j=0;j<11;j++)box(205+j*3.25,221,j%2+1,20,milk);break
 }
 case 'cafe':sign('风 帆 茶 室','S A I L    &    T E A',sea);break
 case 'menu':
   bg('#1b3836');text(48,'今日茶单',37,milk);text(95,'SAIL    &    TEA',17,cream)
   box(24,124,207,3,cream)
   for(let i=0;i<6;i++){
    const y=165+44*i
    alpha(29,y,['柑橘冷萃','海盐奶盖','白桃红茶','青柠苏打','可可拿铁','蜂蜜松饼'][i],23,milk,149,'left')
    alpha(205,y,[18,22,16,18,21,24][i],24,sand)
   }
   box(24,418,207,3,cream);text(459,'外带  /  TAKE OUT',22,mint);break
 case 'coffee':
   bg(sea);circle(128,128,97,6,cream);dot(128,128,76,milk)
   rule([[82,164],[171,164],[136,132],[83,171]],sea,14)
   rule([[131,75],[91,132],[131,119],[131,75]],sea,14);break
 case 'post':sign('风 箱 速 递','BAY   PARCEL    /    24 H',sea);break
 case 'pickup':
   bg(ink);box(15,14,226,45,sea);text(37,'请扫码取件',24,milk)
   box(21,74,97,82,mint);box(133,74,100,82,sand)
   alpha(69,112,'取件',29,dark);alpha(182,112,'寄件',29,dark);mini(22,174,179,4,milk)
   break
 case 'code':case 'parcel':
   bg(milk)
   if(key==='parcel'){box(0,0,256,54,sea);text(28,'BX   快件',29,milk);mini(18,71,221,7);for(let i=0;i<43;i++)box(22+i*5,158,1+(i*57%4),58,dark);text(234,'C  1 0 3   /   6 2',16,ink);break}
   for(let j=0;j<19;j++)for(let i=0;i<19;i++)if(Math.sin(i*109+j*507)>.046)box(23+i*11,23+j*11,11,11,ink)
   for(const [x,y] of [[20,20],[166,20],[20,166]]){box(x,y,70,70,ink);box(x+10,y+10,50,50,milk);box(x+21,y+21,28,28,ink)}break
 case 'power':case 'plug':
   bg(key==='power'?sand:sea)
   rule([[152,35],[74,139],[143,118],[104,221],[181,116],[114,121],[152,35]],key==='power'?dark:milk,17);break
 case 'park':
   bg(blue);text(99,'P',155,milk);text(205,'停车缴费',32,milk);break
 case 'ev':sign('充 电 泊 位','EV    /    FAST   CHARGE',sea);break
 case 'rate':
   bg(dark);text(42,'正在充电',32,milk);circle(128,133,55,12,mint);num(128,132,'72%',41,milk);text(218,'39.7  kWh',19,sky);break
 case 'works':sign('临 时 施 工','慢 行     /    请 绕 行',orange,dark);break
 case 'stripe':
   bg('#f5e4bd')
   for(let i=-3;i<8;i++)rule([[i*104,265],[i*104+68,-5]],'#e4472d',45);break
 case 'guard':sign('门 卫 室','SECURITY     /     访 客 登 记',dark);break
 case 'cam':
   bg(milk);box(0,0,256,61,sand);text(33,'监控区域',31,dark)
   g.save();g.translate(118,126);g.rotate(.264);box(-69,-31,123,56,ink);box(61,-16,23,32,dark);g.restore()
   rule([[124,154],[107,184],[55,184]],ink,12);text(225,'24H    CCTV',20,dark);break
 case 'bike':sign('自 行 车 停 放','B I C Y C L E S',blue);break
 case 'wheel':
   bg(blue);wheel(66,167,42);wheel(187,167,42)
   rule([[65,167],[107,99],[163,99],[127,167],[65,167],[127,167],[95,75],[75,75],[111,75]],milk,8)
   rule([[187,167],[153,63],[191,63]],milk,8);break
 case 'ticketA':case 'ticketB':case 'ticketC':case 'ticketD':{
   const idx='ABCD'.indexOf(key.slice(-1))
   bg(idx===2?sand:milk);box(7,7,62,H-14,idx===2?red:dark)
   alpha(38,H/2,idx===2?'特惠':'本刊',21,milk,54)
   num(151,H/2,['¥ 15.00','¥ 12.80','¥ 5.00','¥ 24.00'][idx],43,red,143)
   for(let t=0;t<5;t++)box(229+t*3,13,t%2?1:2,39,ink)
   break
 }
 case 'serial':
   bg('#e4e6da')
   box(5,4,119,21,dark);text(15,'BX   /   04-771',14,milk)
   for(let j=0;j<29;j++)box(8+j*3.8,29,1+(j*7)%3,17,ink)
   text(58,'SVC   126    •   07',12,dark)
   break
 case 'seal':
   bg('#efe0b1')
   box(4,5,120,23,'#cd4939');text(17,'巡 检 合 格',15,milk)
   box(13,37,99,2,'#7b714e');box(13,55,83,2,'#7b714e')
   circle(96,48,18,2,'#bf4338');alpha(96,48,'检',13,'#bf4338',20)
   alpha(44,47,'04 / 18',12,ink,61);alpha(54,67,'BAIXI   GRID',10,ink,82)
   break
 case 'danger':
   bg('#fbc345');box(7,7,242,242,'#5e4e26');box(10,10,236,236,'#ffc745')
   rule([[128,24],[212,169],[44,169],[128,24]],dark,10)
   g.beginPath();g.moveTo(148,58);g.lineTo(99,115);g.lineTo(130,115);g.lineTo(113,159);g.lineTo(165,97);g.lineTo(132,97);g.closePath();g.fillStyle=dark;g.fill()
   text(203,'当心触电',32,dark);text(230,'HIGH   VOLTAGE',12,dark);break
 case 'id':
   bg('#eff1df');box(0,0,W,58,'#245984');text(33,'白汐供电',33,milk);num(128,112,'B 304',71,ink)
   box(16,155,224,3,blue);alpha(126,174,'滨海路   配电柜   /   3 号',15,ink,201)
   for(let j=0;j<47;j++)box(18+j*3.18,194,1+(j*5)%2,26,dark)
   alpha(93,233,'B X - 3 0 4  /  0 0 8',11,ink,151)
   box(178,190,60,47,blue);alpha(209,214,'07',29,milk,51);break
 case 'club':sign('社 区 公 告','白汐街道  /  本周活动',sea);break
 case 'papers':
   bg(milk);box(9,9,238,49,red);text(34,'本周通知',26,milk);mini(22,76,219,11);circle(189,193,27,3,red);mini(21,219,105,2);break
 case 'can':
   bg(red);sun(128,118,78);text(223,'CITRUS',31,milk);break
 case 'signal':
   bg(sand);text(55,'按键过街',41,dark);text(148,'↑',119,dark);break
 case 'lamp':bg(dark);num(128,124,'18',174,mint,225);break
 case 'blue':
   bg(sky);dot(153,89,64,milk);land(201,sea);box(0,198,W,58,ink);text(225,'海边电影夜',30,milk);break
 case 'brand':
   bg(ink);num(128,103,'BX',119,mint);text(192,'白 汐 市',34,milk);break
 }
}
let map
export function streetMap(){
 if(map)return map
 if(typeof document==='undefined'){
   map=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);map.needsUpdate=true;return map
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=N
 const g=canvas.getContext('2d')
 g.fillStyle='white';g.fillRect(0,0,N,N)
 for(const [key,[x,y,w=1,h=1]] of Object.entries(slots)){
   g.save();g.translate(x*P,y*P)
   g.beginPath();g.rect(0,0,w*P,h*P);g.clip()
   draw(g,key,w*P,h*P);g.restore()
 }
 map=new T.CanvasTexture(canvas);map.name='白汐街道 / 公共导视';map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
