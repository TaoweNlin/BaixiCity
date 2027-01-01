import {CanvasTexture,SRGBColorSpace,LinearMipmapLinearFilter} from 'three';

export const shopKinds={
 mart:{title:'橘子便利店',en:'ORANGE   MART',tag:'24H',sub:'昼夜营业',bg:'#ffe4b0',fg:'#062827',accent:'#f7780b',trim:'#2bc985',frame:0x223637,skin:0xdac7a2},
 arcade:{title:'星格街机',en:'PIXEL   ARCADE',tag:'PLAY',sub:'游戏中心',bg:'#25194a',fg:'#faecff',accent:'#f442b4',trim:'#50eafa',frame:0x1a2034,skin:0x35304a},
 noodle:{title:'弯月面馆',en:'MOON   NOODLES',tag:'麺',sub:'夜间食堂',bg:'#ba3020',fg:'#ffe5a4',accent:'#ffb738',trim:'#f95532',frame:0x421d1a,skin:0x80422c},
 record:{title:'回声唱片',en:'ECHO   RECORDS',tag:'LP',sub:'试听空间',bg:'#202139',fg:'#fff0dd',accent:'#a9e43a',trim:'#b174ff',frame:0x201f2b,skin:0x4a4165},
 pharmacy:{title:'薄荷药房',en:'MINT   PHARMACY',tag:'＋',sub:'健康咨询',bg:'#1a6867',fg:'#edffff',accent:'#75fbac',trim:'#56d2ee',frame:0x234b55,skin:0xc3d6d2},
 cafe:{title:'候光咖啡',en:'GOLDEN HOUR',tag:'CAFE',sub:'现磨烘焙',bg:'#204640',fg:'#fff0bc',accent:'#ffc869',trim:'#f2bf8d',frame:0x233432,skin:0xc7a679},
 sneaker:{title:'跃线运动',en:'STRIDE LAB',tag:'RUN',sub:'城市跑者',bg:'#1a2339',fg:'#f4fdff',accent:'#bfff36',trim:'#61d1fd',frame:0x14253c,skin:0x9eb8b9}
};
export const shopKeys=Object.keys(shopKinds);
const tau=Math.PI*2;
export function makeSigns(){
 const el=document.createElement('canvas');el.width=2048;el.height=4096;
 const ctx=el.getContext('2d');const rects={};
 const f=(c,x=0,y=0,w=0,h=0)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()};
 const stroke=(x,y,r,c,t=4)=>{ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.strokeStyle=c;ctx.lineWidth=t;ctx.stroke()};
 function txt(t,x,y,size,c,max,align='center',family='"Microsoft YaHei","Noto Sans SC"'){
  ctx.textBaseline='middle';ctx.font='900 '+size+'px '+family+',Arial,sans-serif';
  ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(t,x,y,max)
 }
 function poly(c,...p){ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fillStyle=c;ctx.fill()}
 function cell(name,x,y,w,h,color,paint){
   ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
   f(color,0,0,w,h);paint(w,h);ctx.restore();
   rects[name]=[(x+3)/2048,1-(y+h-3)/4096,(w-6)/2048,(h-6)/4096]
 }
 function logo(kind,cx,cy,size,outline=false){
   const p=shopKinds[kind];
   ctx.save();ctx.translate(cx,cy);ctx.scale(size/180,size/180);
   if(kind==='mart'){
     dot(0,9,72,'#ff9009');dot(0,9,61,'#fff1cb');dot(0,9,56,'#ff8805');
     for(let i=0;i<7;i++){
       ctx.save();ctx.translate(0,9);ctx.rotate(tau*(i/7+.125));f('#fff1cb',-2.8,0,5.6,61);ctx.restore();
     }
     dot(0,9,10,'#fff4db');
     ctx.fillStyle='#186541';ctx.beginPath();ctx.ellipse(22,-67,38,13,-.32,0,tau);ctx.fill();
     ctx.fillStyle='#32bb68';ctx.beginPath();ctx.ellipse(-15,-63,23,10,.39,0,tau);ctx.fill();
   }else if(kind==='noodle'){
     dot(0,0,79,p.accent);dot(23,-24,60,p.bg);
     f(p.fg,-55,7,120,7);poly(p.fg,-49,19,60,19,32,51,-24,51);
     for(const t of [-22,0,22]){ctx.beginPath();ctx.moveTo(t,-1);ctx.bezierCurveTo(t+20,-21,t-20,-29,t+8,-48);ctx.strokeStyle=p.fg;ctx.lineWidth=6;ctx.stroke()}
    }else if(kind==='cafe'){
     stroke(0,0,80,p.accent,5);
     for(let i=0;i<9;i++){const a=i*Math.PI/8;ctx.save();ctx.rotate(a);f(p.fg,50,-2,16,4);ctx.restore()}
     stroke(37,-7,15,p.accent,8);
     poly(p.accent,-46,-24,31,-24,24,25,-32,25);f(p.accent,-47,34,88,6);
     for(let j=0;j<3;j++)f(p.fg,-24+j*17,-59,6,24)
   }else if(kind==='sneaker'){
     poly(p.accent,-84,29,-19,-54,31,-54,-37,29);
     poly(p.trim,-39,62,51,-53,86,-53,3,62);
     f(p.fg,-82,40,39,8)
   }else if(kind==='record'){
     dot(0,0,78,'#151122');for(let i=0;i<5;i++)stroke(0,0,40+i*8,i===4?p.accent:'#6e678b',3);
     dot(0,0,28,p.trim);dot(0,0,7,p.bg);poly(p.accent,72,-71,81,-71,71,13,18,56,10,47,61,9);
   }else if(kind==='arcade'){
     for(const [y,row] of ['00001100000','00011100110','10011001110','11011011100','01111111000','00111100111','01001111110','00011000010','00110000000'].entries()){
       [...row].forEach((z,i)=>{if(z==='1')f(y>4?p.accent:p.trim,i*14-76,y*14-62,14,14)})
     }
   }else{
     f(p.accent,-23,-77,46,154);f(p.accent,-77,-23,154,46);
     stroke(0,0,82,p.fg,4);poly(p.bg,-67,4,-25,4,-8,-31,6,12,12,-2,62,-2,62,6,17,6,4,36,-10,-6,-19,12,-67,12)
   }
   ctx.restore()
 }
 for(let i=0;i<5;i++){
   const kind=shopKeys[i],p=shopKinds[kind],accent=p.accent;
   if(i===0)cell(kind,0,i*192,1536,192,p.bg,(w,h)=>{
     logo(kind,121,93,162);
     txt(p.title,570,93,125,p.fg,655);
     f(p.fg,950,39,3,111);
     txt(p.en,990,77,54,p.fg,471,'left','Arial');
     txt(p.sub.split('').join('  '),992,134,31,kind==='mart'?'#15784c':accent,390,'left');
     f(accent,1381,121,103,8);f(accent,1442,139,42,8)
   });
   cell(kind+'-badge',1536,i*192,192,192,p.bg,()=>logo(kind,96,95,175));
   if(i<=1)cell(kind+'-hours',1728,i*192,320,192,kind==='mart'?accent:p.bg,()=>{
     txt(p.tag,160,81,108,kind==='mart'?'#fffdeb':accent,257);
     txt(p.sub,160,153,36,kind==='mart'?'#fffdeb':p.fg,282)
   });
 }
 // Transparent brand decals and overhead coffee art. No extra material.
 for(let i=0;i<4;i++){
   const kind=['mart','cafe','sneaker','noodle'][i];
   cell(kind+'-seal',1728+(i%2)*160,384+Math.floor(i/2)*192,160,192,'rgba(0,0,0,0)',()=>{
     logo(kind,80,92,158)
   })
 }
 cell('latte-art',1728,768,160,192,'rgba(0,0,0,0)',()=>{
   dot(80,96,75,'#7c350e');dot(80,96,72,'#bc6c34');dot(80,96,66,'#994e21');
   stroke(80,96,63,'#db9754',3);
   ctx.fillStyle='#fff4da';
   for(let i=0;i<6;i++)for(const s of [-1,1]){
     ctx.beginPath();ctx.ellipse(79+s*(15-i),63+i*12,16-i*1.48,7,s*.6,0,tau);ctx.fill()
   }
   f('#feecc5',77,54,4,83)
 });
 cell('run-swatch',1888,768,160,192,'#193955',()=>{
   poly('#e2f93e',0,0,160,0,160,20,0,61);
   txt('07',80,88,78,'#f5f5db',109,'center','Arial');
   txt('SPRINT',80,138,20,'#ceff33',119,'center','Arial');
   for(let j=0;j<20;j++)f('#f5f5db',19+j*6,151,j%3?2:4,27)
 });
 // The four secondary titles have raised lettering, so their unused backing
 // plates hold small, readable pieces of commercial art rather than extra textures.
 cell('racer',0,192,320,192,'#100e32',()=>{
   const bg=ctx.createLinearGradient(0,0,0,192);bg.addColorStop(0,'#281164');bg.addColorStop(.47,'#ff689d');bg.addColorStop(.5,'#351034');bg.addColorStop(1,'#1d125a');f(bg,0,0,320,192);
   dot(203,59,40,'#ffdb72');
   for(let j=0;j<17;j++){const h=15+(j*13)%36,x=j*19;f('#321e58',x,97-h,20,h);f('#84fcff',x+9,99-h,4,3)}
   poly('#212044',128,90,194,90,306,192,23,192);
   for(let j=0;j<7;j++)poly('#f2c3fc',156-4*j,91+j*j*2,161-4*j,91+j*j*2,159-4*j,95+j*j*2,152-4*j,95+j*j*2);
   for(const s of [-1,1]){poly('#3cfaff',161+39*s,90,161+42*s,90,161+131*s,192,161+123*s,192)}
   poly('#ed3388',122,145,140,121,186,121,203,145,200,166,125,166);f('#111d3f',125,146,75,13);f('#58ffff',128,149,19,5);f('#58ffff',179,149,19,5);
   txt('01 / 08',14,17,17,'#fcf6f6',120,'left','Arial');txt('LAP   03',306,17,17,'#fff',121,'right','Arial');
 });
 cell('rhythm',320,192,320,192,'#051b45',()=>{
   const hues=['#ed3ea5','#2ce9ff','#e3f759','#6afbb0','#ff8bbb'];
   for(let j=0;j<5;j++){
     const x=j*48+38;f('#163662',x+3,0,42,192);
     for(let t=0;t<4;t++)f(hues[j],x+6,(t*31+j*49)%147,35,8);
     f(hues[j],x,155,47,6);
     dot(x+24,175,10,hues[j])
   }
   txt('HIT × 242',160,122,39,'#ffffff',244,'center','Arial');
 });
 cell('arcadeCard',640,192,288,192,'#131c39',()=>{
   f('#06152f',12,9,264,174);
   txt('游戏卡',144,51,40,'#89c9f1',247);txt('10 枚',144,112,57,'#fbea5c',201);
   f('#f54397',14,159,260,16);
 });
 cell('arcadeMix',928,192,608,192,'#1c184b',()=>{
   for(let i=0;i<10;i++)poly(['#173e6e','#b33d90','#116777'][i%3],i*80,0,i*80+38,0,i*80-162,192,i*80-204,192);
   txt('双 人 对 战',302,76,74,'#fff4e3',554);txt('PLAYER ONE    ×    PLAYER TWO',300,151,24,'#f8eb4e',491,'center','Arial')
 });
 const menus=['月 见','豚 骨','红 烧','味 噌','叉 烧','酸 辣','炙 鱼','煎 蛋'];
 for(let i=0;i<8;i++)cell('plank'+i,i*103,384,103,192,i===0?'#e7b968':'#ffdfa6',()=>{
   const y=menus[i];txt(y[0],52,46,53,'#4e2918',91);txt(y[2],51,103,52,'#4e2918',91);
   txt(['36','29','32','24','38','27','40','05'][i],52,160,28,'#c83622',62)
 });
 cell('kitchen',824,384,712,192,'#7c281f',()=>{
   f('#f9cb67',9,9,691,6);f('#f9cb67',9,174,691,6);
   txt('招 牌 月 见',353,77,74,'#ffedc1',618);
   txt('慢火高汤    ·    手工拉面',353,143,32,'#efbc78',608)
 });
 cell('recordMix',0,576,624,192,'#312346',()=>{
   for(let j=0;j<26;j++)f(['#dc5561','#a4d636','#783f9e','#3ba98f'][j%4],15+j*23,164-((j*33)%104),12,((j*33)%104));
   txt('LISTENING   BOOTH',318,49,50,'#fdfce6',563,'center','Arial')
 });
 for(let j=0;j<4;j++)cell('vinylAd'+j,624+j*228,576,228,192,['#924057','#145a6c','#ddd689','#273454'][j],()=>{
   const t=['#ffc754','#ff82b9','#2c7d5b','#7879d1'][j];
   for(let i=0;i<7;i++){dot(45+(i*37)%161,63+(i*31)%82,48-i*5,t);stroke(94+i*8,112,57-i*5,'#23312c',3)}
   txt(['FLOW','BREEZE','AFTER 4','LATE'][j],16,32,30,'#f8f4da',185,'left','Arial')
 });
 for(let i=0;i<4;i++)cell('medTitle'+i,i*384,768,384,91,i%2?'#0c6d6d':'#15485d',()=>{
    txt(['日常防护','旅行药箱','健康护理','口腔护理'][i],192,46,43,'#eefff1',344)
 });
 for(let i=0;i<15;i++)cell('med'+i,i*102,859,102,101,'#e4f0e8',()=>{
   const c=['#3b80af','#3ca781','#bb713c','#1b606d','#8aaac1'][i%5];
   f(c,0,13,103,27);txt(['MASK','AID','CARE','MINT','PLUS'][i%5],51,27,19,'#fff',91,'center','Arial');
   f(c,26,46,9,27);f(c,17,55,27,9);f(c,52,56,32,4);f(c,52,67,29,3);
   f(c,12,84,78,7)
 });
 // Sixteen original hand-composed small posters on the same texture page.
 const promos=[
 ['青橘冰饮','FRESH ORANGE',0,'#0b6646'],['一杯好心情','MORNING JUICE',0,'#fc9329'],
 ['饭团上新','ONIGIRI',0,'#e64834'],['咖啡时间','SLOW DRIP',0,'#783e2e'],
 ['今晚对战','VS 2 PLAYERS',1,'#242646'],['霓光赛道','INSERT COIN',1,'#711079'],
 ['月见拉面','HOT RAMEN',2,'#931f12'],['炙烧叉烧','CHASHU',2,'#e7b162'],
 ['黑胶入荷','NEW RELEASE',3,'#2f2a65'],['落日回声','SUNSET MIX',3,'#cb412e'],
 ['轻松一夏','MINT HEALTH',4,'#127473'],['随身补给','CARE KIT',4,'#4b8592'],
 ['白汐散步','CITY WALK',0,'#244a76'],['鲜果直送','LOCAL FRUIT',0,'#206564'],
 ['热食供应','OPEN DAILY',0,'#c44b27'],['橘子汽水','ORANGE SODA',0,'#00696d']
 ];
 promos.forEach(([title,en,id,bg],i)=>cell('poster'+i,i%8*256,960+Math.floor(i/8)*384,256,384,bg,()=>{
    const k=shopKeys[id],p=shopKinds[k],cre='#fff1c9';
    ctx.save();ctx.rotate(-.10);f(id===0?'#eda434':p.trim,-65,130,380,143);ctx.restore();
    dot(126,193,101,id===0?'#ffe7b4':p.bg);stroke(126,193,108,cre,3);
    if([0,1,15].includes(i)){
      ctx.save();ctx.translate(112,197);ctx.rotate(-.14);f('#ee7842',9,-115,9,72);poly('#fffdf0',-52,-54,52,-54,38,76,-38,76);
      f('#106a4f',-42,-14,86,61);f('#f8bd2d',-55,-62,109,11);logo(k,0,16,56);ctx.restore();
      logo(k,185,240,83);
    }else if(i===2){
      poly('#fff',130,101,216,250,42,250);f('#213337',98,179,64,74);dot(124,150,19,bg)
    }else if(i===3){
      dot(177,201,36,bg);dot(177,201,25,'#ffdfb2');f(bg,51,145,116,92);f('#a0673c',51,142,116,13);f(bg,39,241,169,9);
    }else logo(k,126,191,163);
    txt(title,128,60,48,cre,218);txt(en,128,334,24,cre,222,'center','Arial');
    f(cre,24,309,211,3);f(cre,25,360,210,3);f(cre,25,17,84,6)
 }));
 const words=[['入口','IN'],['出口','OUT'],['自动门','AUTO'],['欢迎光临','WELCOME'],['冷藏饮品','DRINKS'],['新鲜便当','BENTO'],['精选零食','SNACKS'],['收银台','CHECKOUT'],['咖啡','COFFEE'],['储物柜','LOCKERS'],['营业中','OPEN'],['停靠取餐','PICK UP'],['自助结账','SELF PAY'],['冰品','ICE'],['黄油面包','BAKERY'],['矿泉水','WATER']];
 words.forEach(([zh,en],i)=>cell('word'+i,i%4*512,1728+Math.floor(i/4)*62,512,62,i===7||i===10?'#e75f0a':'#124338',()=>{
  txt(zh,27,31,38,'#fff9d7',202,'left');txt(en,483,32,29,'#95fde0',210,'right','Arial')
 }));
 for(let i=0;i<16;i++)cell('pack'+i,i*128,1976,128,72,['#3585ac','#c6324b','#46a363','#db883b','#f5d675','#7252ab','#da5c7b','#3f4637'][i%8],()=>{
  f('#fff7df',4,5,120,7);dot(34,34,18,'#fff5cd');txt(['茶','橙','果','咖','豆','奶','桃','水'][i%8],34,34,26,'#3d352d',29);
  txt(['ICED','JUICE','PURE','LATTE','SOY','MILK','SODA','AQUA'][i%8],88,33,17,'#ffffef',59,'center','Arial');
  f('#ffedd3',63,49,48,3);f('#ffedd3',9,61,111,3)
 });
 // Last half-row carries directional information and source graphics for small packages.
 cell('stripes',0,2048,1024,70,'#f37814',()=>{
    for(let j=0;j<4;j++){
      const x=18+254*j;
      logo('mart',x+9,35,51);
      txt('橘子便利店',x+132,36,29,'#fff3c5',179)
    }
 });
 cell('citrusWall',0,2118,1024,202,'#0c4939',()=>{
   for(let i=0;i<32;i++){const x=i*43;poly(i%3?'#154d3c':'#165345',x,0,x+39,0,x-102,202,x-131,202)}
   for(let j=0;j<4;j++){const x=40+j*93;dot(x,180-(j%2)*69,64,'#ff9b26');dot(x,180-(j%2)*69,53,'#ef6826');dot(x-16,151-(j%2)*69,12,'#fff0b7')}
   logo('mart',888,99,196);
   txt('今天，也要元气满满',530,83,53,'#fff3c5',455);
   txt('DAILY FRESH    /    ORANGE MART',531,145,26,'#e7c26a',458,'center','Arial')
 });
 cell('terminal',1024,2048,384,272,'#0c292e',()=>{
    f('#9df8bb',0,0,388,51);
    txt('橘子便利店',18,27,27,'#102a29',250,'left');txt('24H',365,29,28,'#133433',92,'right','Arial');
    for(const [i,t] of ['鲜果拼盘','橘子汽水','咖啡拿铁'].entries()){
      txt(t,19,86+i*42,24,'#e2fff3',130,'left');
      txt('01    ×    '+[8,6,12][i]+'.00',366,86+i*42,22,'#c5f9d4',177,'right','Arial')
    }
    f('#235252',8,196,367,2);txt('待支付',22,228,23,'#d5e4d5',108,'left');txt('¥ 26.00',364,233,44,'#ffcd70',192,'right','Arial');
 });
 cell('diningMenu',1408,2048,384,272,'#342323',()=>{
   txt('今 日 限 定',192,43,37,'#ffda7d',333);f('#f3aa42',23,77,336,3);
   for(const [i,t] of ['月见叉烧面','蒜香豚骨面','炙烧叉烧饭','冷泡茶'].entries()){
    txt(t,27,106+i*42,27,'#ffeaca',245,'left');txt(['36','29','28','09'][i],355,105+i*42,30,'#fba73c',88,'right')
   }
 });
 cell('lightbox',1792,2048,256,272,'#10393c',()=>{
   txt('欢迎',128,77,82,'#ffce68',211);txt('光临',128,170,82,'#ffce68',211);
   txt('OPEN 24H',128,237,30,'#d9e6bf',204,'center','Arial')
 });
 for(let i=0;i<16;i++){
   cell('price'+i,128*i,2320,128,48,i%4?'#fff8d6':'#ffc122',()=>{
     f('#e95318',6,4,24,35);txt('¥',19,23,20,'#ffffff',18);
     txt(['8.5','3.5','6.0','7.8','2.0','4.5','5.0','3.8'][i%8],79,22,33,'#25241f',91,'center','Arial')
   });
   cell('snack'+i,128*i,2368,128,128,['#c7401a','#16677f','#e49a13','#8e364d','#402541','#199189','#759035','#e6724b'][i%8],()=>{
     const c=i%3===0?'#ffdc4e':'#ffeec7';f(c,5,6,118,3);
     dot(83,86,32,'#ffe092');dot(62,94,23,'#ce662c');dot(53,84,19,'#f4a338');
     txt(['薯片','咸奶酪','黄油卷','小番茄','桃子糖','海盐','抹茶','橘子酥'][i%8],63,39,38,c,113);
     txt('FRESH',12,65,17,'#fff2dd',65,'left','Arial');
     f(c,9,116,111,3)
   });
   cell('stripe'+i,128*i,2496,128,64,['#cb4a45','#d68223','#185366','#1f756a','#ccc1a5','#ac4d2a','#5d9978','#634891'][i%8],()=>{
     for(let j=0;j<8;j++)f(j%2?'#e6d5b6':'#ffffd6',8+j*14,13,7,31);
     f('#183331',11,47,103,8)
   })
 }
 // Miniature environmental graphics: wayfinding, service labels and cabinet art.
 const panels=[['BUSINESS HOURS','06:00   —   02:00'],['PAY HERE','自助收银'],['OPEN DAILY','全天营业'],['NOW PLAYING','今日试听'],['CAUTION','自动门 · 注意安全'],['ORDER HERE','点餐取号'],['COIN CHANGER','自助换币'],['HEALTH CARE','便民服务']];
 for(let i=0;i<5;i++){
  const kind=shopKeys[i],p=shopKinds[kind];
  cell('brand'+i,0,2560+i*82,768,82,i===0?'#155249':p.bg,()=>{
    txt(p.en,27,43,59,i===0?'#fff1c4':p.fg,565,'left','Arial');
    f(p.accent,624,21,109,6);f(p.accent,654,38,79,6);f(p.accent,685,53,48,6)
  })
 }
 for(let i=0;i<8;i++)cell('utility'+i,768+(i%2)*384,2560+Math.floor(i/2)*102,384,102,['#132b30','#e4850c','#1b6a59','#48266c','#145a67','#a63522','#333070','#106869'][i],()=>{
   txt(panels[i][0],192,28,26,'#f2dd9d',332);
   txt(panels[i][1],192,71,37,'#ffffff',311)
 });
 for(let i=0;i<4;i++){
    const bg=['#1e2b65','#b82c4e','#072e3d','#dbb95f'][i],hi=['#7fedfa','#ffd69c','#dcf541','#2d2c42'][i];
    cell('album'+i,1536+256*(i%2),2560+Math.floor(i/2)*205,256,205,bg,()=>{
      dot(135,85,57,hi);
      for(let j=0;j<10;j++){
       const y=50+j*12;
       if(i===0)poly('#111c36',0,y+12,50,y-7,120,y+17,250,y-11,256,y-4,120,y+23,50,y-1,0,y+18);
       if(i===1)stroke(71+j*13,106,63,bg,3);
       if(i===2)f(bg,28+j*18,66+j*6,13,98);
       if(i===3)poly(bg,43+j*17,71,68+j*16,71,89+j*15,184,76+j*16,182);
      }
      txt(['OCEAN   II','SOLACE','CIRCUIT','MELLOW'][i],126,180,28,'#fff2da',221,'center','Arial');
      f('#fff2da',12,12,43,5);f('#fff2da',12,22,28,5)
    })
 }
 for(let i=0;i<8;i++)cell('menu'+i,i*256,2970,256,102,['#284637','#ece1bb','#f69c2e','#28537e','#8c2331','#131c28','#8a412b','#209890'][i],()=>{
   const t=['鲜 果','橘子汁','咖啡','自助取票','月见拉面','黑胶试听','豚骨汤面','24h 药柜'][i];
   const c=i===1?'#202634':'#ffefd6';
   txt(t,128,40,44,c,238);txt(['FRESH','SODA','COFFEE','TICKET','NOODLES','VINYL','RAMEN','HEALTH'][i],128,79,22,c,230,'center','Arial')
 });
 for(let i=0;i<7;i++){
   const kind=shopKeys[i],p=shopKinds[kind];
   cell('title'+i,i%2*1024,3072+Math.floor(i/2)*114,1024,114,'rgba(0,0,0,0)',()=>{
     const chars=[...p.title],dx=1024/chars.length;
     const hue=['#fff1cb','#ffdef1','#ffdd91','#b3ec36','#eaffed','#ffcb81','#fbfbff'][i];
     for(let j=0;j<chars.length;j++){
       ctx.save();ctx.translate((j+.5)*dx,53);ctx.scale(dx/128,1);txt(chars[j],0,0,106,hue,116);ctx.restore()
     }
   })
 }
 for(let j=0;j<2;j++){
  const kind=shopKeys[5+j],p=shopKinds[kind];
  cell(kind+'-badge',1024+j*512,3414,127,114,p.bg,()=>logo(kind,64,57,101));
  cell('brand'+(j+5),1151+j*512,3414,384,114,p.bg,()=>{
    txt(p.en,193,43,46,p.fg,351,'center','Arial');
    txt(p.sub,192,88,25,p.accent,287)
  })
 }
 // A printed menu includes pricing and icons, visible through both panes.
 cell('coffeeMenu',0,3528,676,308,'#193937',()=>{
    for(let j=0;j<4;j++){
       f('#dfb777',32+j*162,24,123,4);f('#dfb777',32+j*162,139,123,3);
       txt(['香草拿铁','橙香美式','热可可','黄油可颂'][j],93+j*162,63,28,'#f9f3d5',143);
       txt(['28','24','22','18'][j],93+j*162,108,34,'#fac366',131);
       ctx.save();ctx.translate(88+j*162,213);ctx.rotate(.11*j);
       dot(0,1,52,'#eedabb');dot(4,1,46,'#bb7344');dot(4,1,41,'#f3d792');dot(5,1,37,'#a86538');ctx.fillStyle='#ffeacd';
       for(let i=0;i<6;i++){
        ctx.beginPath();ctx.ellipse(3,-23+i*8,15-i*2,5,.37*i,0,tau);ctx.fill()
       }
       ctx.restore()
    }
    f('#efbc7f',18,289,642,4)
 });
 cell('roast',676,3528,301,308,'#bb6e30',()=>{
   dot(150,142,113,'#deb254');logo('cafe',150,144,206);
   txt('FRESH  ROAST',150,275,24,'#fff4d3',278,'center','Arial')
 });
 cell('pastry',977,3528,322,308,'#ffebb4',()=>{
   for(let i=0;i<8;i++){
     ctx.save();ctx.translate(57+i*29,144-39*Math.sin(i*.431));ctx.rotate(.5*(i-3));
     f(i%2?'#b95b24':'#e08242',-18,-31,36,81);f('#f7bd70',-11,-27,11,63);ctx.restore()
   }
   txt('新鲜出炉',160,219,52,'#5f301d',273);txt('BUTTER   CROISSANT',160,271,21,'#7d4219',280,'center','Arial')
 });
 cell('runPoster',1299,3528,749,308,'#152643',()=>{
   for(let i=0;i<14;i++)poly(i%2?'#375393':'#1c3157',i*70,0,i*70+44,0,i*70-186,308,i*70-239,308);
   logo('sneaker',146,142,228);
   txt('RUN',484,129,224,'#d2ff3d',443,'center','Arial');
   txt('S T R I D E   /   0 7',489,255,41,'#f5fbff',501,'center','Arial')
 });
 cell('beanWall',0,3836,978,260,'#a95834',()=>{
   for(let i=0;i<9;i++){ctx.beginPath();ctx.strokeStyle='#d38d48';ctx.lineWidth=8;
    ctx.moveTo(0,10+i*33);ctx.bezierCurveTo(266,232+i*23,663,-131+i*25,988,71+i*31);ctx.stroke()}
   logo('cafe',149,122,211);
   txt('GOLDEN  HOUR',576,102,83,'#fff9d1',652,'center','Arial');
   txt('候光咖啡  ·  城市烘焙室',573,187,35,'#ffebb9',568)
 });
 cell('soleWall',978,3836,1070,260,'#243454',()=>{
   for(let i=0;i<17;i++){const x=52+i*61;f(i%2?'#345083':'#223959',x,0,32,255)}
   poly('#ccff35',0,211,1057,105,1063,139,0,239);
   txt('跃线运动     /     STRIDE  LAB',520,92,69,'#f5ffff',987)
 });
 // Alias unneeded long-title graphics to the appropriate small LOD labels.
 for(let i=1;i<shopKeys.length;i++){
  const k=shopKeys[i];
  rects[k]=rects['title'+i];if(!rects[k+'-hours'])rects[k+'-hours']=rects[k+'-badge']
 }
 const texture=new CanvasTexture(el);texture.colorSpace=SRGBColorSpace;
 texture.name='Baixi / retail signs 01';texture.minFilter=LinearMipmapLinearFilter;texture.anisotropy=8;
 return {texture,rects}
}
