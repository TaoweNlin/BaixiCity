import * as T from 'three';
import {seeded,TAU} from '../../../library/kit.js';

// One 2k sheet shared by all storefronts, with padded islands. Artwork is
// drawn in 512-unit cells. Labels use a subset of a cell so they keep copy
// and aspect ratio when seen at arm's length.
const cells=new Map();
function cell(name,index,x=0,y=0,w=1,h=1){
 const border=2.3/2048;
 cells.set(name,[(index%4+x)/4+border,1-((index>>2)+y+h)/4+border,w/4-border*2,h/4-border*2]);
}
export function rectangle(name){
 const box=cells.get(name);if(!box)throw Error('No interior art '+name);return box;
}
const mastheads=['coffee','vinyl','bakery'];
for(const [slot,key] of ['coffee','coffeeMenu','coast',null,'vinyl','music',null,null,'bakery','breadMenu','wheat',null,null,null,null,null].entries())if(key)cell(key,slot);
for(const [slot,prefix] of [[3,'bean'],[6,'lp'],[7,'lp'],[11,'sweet'],[12,'pos'],[14,'audio']])
 for(let j=0;j<4;j++)cell(prefix+(slot===7?4+j:j),slot,(j%2)*.5,(j>>1)*.5,.5,.5);
for(const [i,name] of mastheads.entries()){
 cell(name+'Head',13,0,.25*i,1,.25);
 cell(name+'Hours',15,0,.25*i,.5,.25);
 cell(name+'Etch',15,.5,.25*i,.5,.25);
 cell(name+'Stamp',i*4,.241,.044,.518,.526);
}
cell('entry',13,0,.75,1,.25);
cell('pos1',12,.5,0,.25,.5);
cell('permit',12,.75,0,.25,.5);
cell('fresh',10,0,.888,1,.112);
cell('special',9,.04,.047,.601,.103);
for(let j=0;j<4;j++)cell('price'+j,12,.5,.5+j*.125,.50,.125);
cell('guide',15,0,.75,.5,.25);
cell('exit',15,.5,.75,.5,.25);

const ink='#142d36',milk='#fff4d8',syrup='#e98043',sun='#ffcf63',teal='#286660',sea='#14afaf',
 blue='#27539d',jade='#9cebd2',mint='#a8dfc0',berry='#ce4858',rust='#a44e37',
 night='#181b31',plum='#683e76',purple='#9b75ed',pink='#fa6589',lime='#e4fc69',paper='#f0eada';
const bg=[teal,night,'#9d4327'],foil=[sun,lime,milk],titles=['潮汐焙所','针跳唱片','灯塔面包'],
 latin=['T I D A L    C O F F E E','N E E D L E    C L U B','P H A R E   B A K E R Y'];
function artwork(g,slot){
 const rnd=seeded(slot*527+894);
 const box=(x,y,w,h,tint)=>{g.fillStyle=tint;g.fillRect(x,y,w,h);};
 const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();};
 const ellipse=(x,y,w,h,t,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,t,0,TAU);g.fill();};
 function stroke(c,t,...v){
   g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(v[0],v[1]);
   for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.stroke();
 }
 function poly(c,...v){
   g.fillStyle=c;g.beginPath();g.moveTo(v[0],v[1]);
   for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.closePath();g.fill();
 }
 function word(str,x,y,size,max,c,font='Microsoft YaHei',weight=800,align='center'){
   g.fillStyle=c;g.font=weight+' '+size+'px "'+font+'","Microsoft YaHei",sans-serif';
   g.textBaseline='middle';g.textAlign=align;g.fillText(str,x,y,max);
 }
 function bend(c,t,x,y,...v){
   g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x,y);
   for(let i=0;i<v.length;i+=6)g.bezierCurveTo(...v.slice(i,i+6));g.stroke();
 }
 function rings(x,y,r,n,c,thickness,spacing){
   g.strokeStyle=c;g.lineWidth=thickness;
   for(let k=0;k<n;k++){
     g.beginPath();g.arc(x,y,r-k*spacing,0,TAU);g.stroke();
   }
 }
 function quad(fn){
   for(let j=0;j<4;j++){
     g.save();g.translate((j%2)*256,(j>>1)*256);g.scale(.5,.5);
     g.beginPath();g.rect(0,0,512,512);g.clip();fn(j);g.restore();
   }
 }
 function waves(x,y,w,period,amp,c,sw=5){
   const points=[];for(let j=0;j<=80;j++)points.push(x+w*j/80,y+amp*Math.sin(j*period*TAU/80));
   stroke(c,sw,...points);
 }
 function bean(x,y,r,angle,c1,c2){
   g.save();g.translate(x,y);g.rotate(angle);
   ellipse(0,0,r*.68,r,0,c1);
   bend(c2,r*.102,0,-r,r*.56,-.31*r,-r*.445,.169*r,0,r);
   g.restore();
 }
 function stalk(x,y,angle,scale,c){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
   stroke(c,4.7,0,0,0,-99);
   for(let k=0;k<5;k++)for(const s of [-1,1])ellipse(s*11,-34-14*k,6.7,15,s*.681,c);
   ellipse(0,-102,6.7,15.4,0,c);g.restore();
 }
 function lighthouse(x,y,s,cloth=milk){
   g.save();g.translate(x,y);g.scale(s,s);
   poly(cloth,-47,0,-24,-106,24,-106,47,0);
   poly(berry,-36,-52,32,-78,26,-99,-30,-75);
   poly(berry,-44,-13,40,-39,35,-58,-39,-35);
   box(-33,-115,66,9,ink);box(-25,-153,50,38,cloth);
   box(-15,-146,30,24,sun);box(-3,-153,6,38,ink);
   poly(berry,0,-182,-38,-151,38,-151);
   box(-7,-25,14,25,ink);g.restore();
 }
 function logo(id,x,y,r){
   g.save();g.translate(x,y);g.scale(r/119,r/119);
   disk(0,0,119,foil[id]);disk(0,0,111,bg[id]);
   if(id===0){
     disk(0,-20,62,sun);box(-100,-8,201,57,bg[id]);
     for(let j=0;j<3;j++)waves(-81,17+j*18,162,1.7,7,milk,9);
     bend(milk,8,-45,-56,-39,-61,-15,-58,-8,-48,-1,-60,15,-72,30,-60);
   }else if(id===1){
     disk(0,0,86,purple);rings(0,0,81,6,night,4,9);
     disk(0,0,31,lime);disk(0,0,6,night);
     stroke(milk,12,76,64,54,59,9,4);
     disk(79,65,13,milk);stroke(pink,9,16,-65,56,-112);
   }else{
     lighthouse(0,59,.73);
     for(const s of [-1,1])stalk(35*s,63,.34*s,.83,sun);
     waves(-59,69,118,1.7,5,milk,6);
   }
   g.restore();
 }
 function menu(title,small,bar,first,second,rows){
   box(0,0,512,512,bar);box(8,8,496,496,first);box(12,12,488,488,bar);
   word(title,30,53,43,364,first,'Microsoft YaHei',800,'left');
   word(small,30,96,19,415,second,'Arial',600,'left');
   word('●',449,56,37,59,second);
   box(30,118,454,3,second);
   rows.forEach(([label,en,cost],j)=>{
     const y=154+54*j;
     word(label,33,y,26,161,first,'Microsoft YaHei',800,'left');
     word(en,213,y+2,17,127,second,'Arial',700,'left');
     for(let x=349;x<392;x+=10)disk(x,y+5,1.6,second);
     word('¥ '+cost,470,y-1,24,67,first,'Arial',700,'right');
   });
   box(32,454,449,2,second);
   word('白汐市  ·  杏花里    /    OPEN    08:00 — 22:00',256,478,16,421,first,'Arial',500);
 }
 if(slot===0||slot===4||slot===8){
   const id=slot/4;
   box(0,0,512,512,bg[id]);
   logo(id,256,158,119);
   word(titles[id],256,349,81,426,milk);
   word(latin[id],256,433,29,443,foil[id],'Arial');
   box(39,461,428,3,foil[id]);
 }else if(slot===1)menu('今日手冲','SPECIALTY COFFEE   /   BLEND  06',ink,milk,sun,[
   ['海盐拿铁','SEA LATTE',28],['浓缩咖啡','ESPRESSO',18],['橘香冷萃','ORANGE BREW',32],
   ['燕麦白咖','OAT FLAT',29],['春日抹茶','MATCHA',26],['手冲单品','FILTER',34]]);
 else if(slot===2){
   box(0,0,512,512,'#36669d');
   for(let j=0;j<30;j++)box(0,118+j*8,512,8,'hsl('+(191+j*.76)+',49%,'+(44+j*.721)+'%)');
   disk(365,238,93,sun);
   for(let j=0;j<17;j++)box(rnd()*490,138+rnd()*127,31+rnd()*69,1+rnd()*4,paper);
   poly('#204866',0,176,32,196,65,214,103,198,142,238,189,254,246,316,0,363);
   box(0,302,512,211,teal);
   for(let j=0;j<29;j++)waves(-rnd()*20,311+j*7,542,1+rnd()*2,3+rnd()*8,rnd()<.5?sea:'#76cfbb',2+rnd()*3);
   poly(milk,336,287,375,225,376,287);
   poly(milk,384,294,381,245,413,294);
   poly(rust,336,300,417,300,401,311,351,311);
   word('沿 海 公 路',252,61,72,451,milk);
   word('A    C U P    B Y    T H E    S E A',251,116,19,428,sun,'Arial');
   box(0,432,512,80,ink);
   word('夏日限定  ·  橘香冷萃',256,468,37,409,milk);
 }else if(slot===3)quad(j=>{
   const c=[teal,blue,rust,'#7f6242'][j];
   box(0,0,512,512,c);box(19,13,474,486,milk);box(27,19,458,474,c);
   disk(258,201,125,sun);bean(239,194,61,.419,c,milk);bean(314,228,36,-.212,c,milk);
   word(['晴岛','蓝湾','水手','夜航'][j],256,365,77,384,milk);
   word('R O A S T   0'+(j+1)+'   /   250g',256,449,26,374,milk,'Arial');
 });
 else if(slot===5){
   box(0,0,512,512,night);disk(276,231,221,plum);
   for(let k=0;k<15;k++)rings(216,275,212-9*k,1,k%4?purple:lime,3,1);
   disk(216,275,71,pink);disk(216,275,14,night);
   stroke(milk,13,417,96,390,237,300,310);
   disk(418,96,24,milk);
   word('NIGHT',24,67,97,355,milk,'Impact',800,'left');
   word('SHIFT',24,141,86,318,lime,'Impact',800,'left');
   box(0,392,512,119,night);
   word('黑胶试听夜',32,432,48,331,paper,'Microsoft YaHei',800,'left');
   word('FRI.   19:30     /     SIDE B',32,479,24,321,pink,'Arial',700,'left');
   word('07',435,448,87,124,lime,'Impact');
 }else if(slot===6||slot===7)quad(j=>{
   const id=j+(slot-6)*4;
   const a=[ink,'#dc6747',paper,'#514478','#165772','#22283c','#a73946','#f6bc5c'][id];
   const c=[jade,night,rust,'#edbdee',syrup,pink,mint,blue][id];
   box(0,0,512,512,a);
   if(id===0){
     for(let n=0;n<21;n++)waves(20,144+n*12,469,1+n*.021,13+n*1.219,c,4);
   }else if(id===1){
     for(let n=0;n<20;n++)box(25+23*n,128,11,104+139*Math.sin(.149*n),c);
     disk(372,181,61,sun);
   }else if(id===2){
     for(let n=0;n<4;n++)for(let k=0;k<3;k++)disk(77+n*118,139+k*99,27+18*rnd(),[rust,blue,syrup][(n+k)%3]);
   }else if(id===3){
     for(let n=0;n<8;n++)poly(n%2===0?c:purple,61*n,373,61*n+71,132+n*5,61*n+117,373);
   }else if(id===4){
     disk(256,249,148,c);
     for(let n=0;n<20;n++)box(0,143+14*n,512,3+n*.23,a);
     waves(-10,323,552,3,17,sea,9);
   }else if(id===5){
     for(let n=0;n<6;n++)rings(256,255,147-17*n,1,n%2===0?pink:purple,13,1);
     stroke(lime,13,29,212,179,212,202,244,230,115,275,354,321,211,467,211);
   }else if(id===6){
     for(let k=0;k<18;k++)ellipse(256,233,191,47,k*TAU/18,k%2===0?c:a);
     disk(256,233,36,ink);
   }else{
     for(let n=0;n<7;n++)for(let k=0;k<4;k++)box(33+n*65,131+k*64,19+37*rnd(),24+38*rnd(),rnd()<.67?c:ink);
   }
   word(['UNDERTOW','FREQUENCY','BLOSSOM','MOUNTAINS','SIDE B','PULSE','STEREO','BLOCKS'][id],26,61,79,453,c,'Impact',800,'left');
   word(['潮汐','波段','小春','云岬','夕照','脉冲','声场','街区'][id],26,452,58,192,c,'Microsoft YaHei',900,'left');
   word('NEEDLE   //   0'+(id+1),484,469,23,235,c,'Arial',700,'right');
 });
 else if(slot===9)menu('今日出炉','HOUSE BAKED   /   DAILY SPECIALS',milk,rust,teal,[
   ['黄油可颂','CROISSANT',12],['蜂蜜吐司','HONEY LOAF',22],['盐芝士包','CHEESE ROLL',13],
   ['草莓千层','MILLE CREPE',29],['柠檬塔','LEMON TART',18],['焦糖布丁','PUDDING',15]]);
 else if(slot===10){
   box(0,0,512,512,milk);disk(269,206,157,'#ffc46b');
   poly(teal,0,311,121,337,238,326,417,293,512,303,512,512,0,512);
   for(let k=0;k<9;k++)waves(-35,337+k*21,618,1.327,13,k%2?mint:sea,5);
   lighthouse(267,307,1.017);
   for(let j=0;j<11;j++)stalk(13+46*j,467,.742*Math.sin(j*2.331),.69+.67*rnd(),sun);
   box(0,0,512,82,rust);word('清 晨 的 香 气',256,38,51,448,milk);
   box(0,454,512,58,rust);word('BAKED   FRESH    •    FIRST  BATCH   08:00',255,481,22,476,milk,'Arial');
 }else if(slot===11)quad(j=>{
   const a=[rust,teal,'#ce6672',blue][j];
   box(0,0,512,512,milk);
   for(let k=0;k<17;k++)box(0,20+k*31,512,9,a);
   disk(256,256,219,milk);rings(256,256,187,2,a,4,12);
   stalk(196,267,.47,1.1,a);stalk(310,267,-.47,1.1,a);
   word(['柚香','海盐','草莓','全麦'][j],255,322,63,261,a);
 });

 else if(slot===12)quad(j=>{
   box(0,0,512,512,j===0?'#172b37':paper);
   if(j===0){
     word('白汐  /  收银台',26,54,41,314,milk,'Microsoft YaHei',800,'left');
     box(26,99,460,4,teal);
     for(let i=0;i<4;i++){
       box(32,144+58*i,29,29,[mint,syrup,jade,rust][i]);
       word(['商品  01','商品  02','会员优惠','合计'][i],82,157+58*i,28,228,i===3?sun:paper,'Microsoft YaHei',700,'left');
       word(['¥  28.00','¥  18.00','− ¥  2.00','¥  44.00'][i],469,157+58*i,29,169,i===3?sun:milk,'Arial',700,'right');
     }
     box(23,391,466,94,teal);
     word('确认订单',259,443,38,281,milk);
   }else if(j===1){
     word('白 汐',128,43,29,194,ink);
     word('24 / 06',128,104,42,188,ink,'Impact');
     for(let k=0;k<49;k++)if(rnd()>.341)box(24+4.2*k,171,1+3*rnd(),131,ink);
     word('THANK YOU',128,366,26,196,teal,'Arial');
     for(let k=0;k<3;k++)box(29,402+k*26,156+34*rnd(),7,ink);
     box(256,0,256,512,milk);box(264,8,240,496,rust);box(269,13,230,486,milk);
     rings(384,76,42,2,rust,4,7);
     for(let k=-1;k<=1;k++)box(379+17*k,57+Math.abs(k)*14,10,44-14*Math.abs(k),rust);
     word('营业执照',384,159,43,192,rust);
     word('白汐市  ·  杏花里',384,208,19,184,ink);
     for(let k=0;k<8;k++)box(289,239+k*24,111+75*rnd(),7,ink);
     rings(437,435,39,2,rust,3,7);word('准',437,434,28,41,rust);
   }else if(j===2){
     box(0,0,512,512,ink);
     word('19:30',256,124,130,436,jade,'Consolas');
     word('180°  •  24 MIN',256,264,51,398,milk,'Arial');
     for(let k=0;k<3;k++){disk(96+k*156,395,47,k===1?syrup:teal);disk(96+k*156,395,28,ink);}
   }else{
     for(let k=0;k<4;k++){
       const base=k*128;
       box(0,base,512,128,k%2===0?ink:teal);
       box(5,base+5,502,118,milk);
       word(['手作蛋糕','黄油可颂','海盐餐包','柠檬塔'][k],24,base+49,48,235,ink,'Microsoft YaHei',900,'left');
       word(['BERRY  CAKE','CROISSANT','SEA  ROLL','LEMON  TART'][k],24,base+95,25,229,rust,'Arial',700,'left');
       word('¥ '+[29,12,13,18][k],471,base+64,63,152,rust,'Arial',900,'right');
     }
   }

 });
 else if(slot===13)for(let i=0;i<4;i++){
   const y=i*128;
   if(i===3){
     box(0,y,512,128,ink);word('◀   自动门   ▶',256,y+45,43,407,milk);
     word('SLIDE   /   AUTOMATIC',256,y+97,21,411,foil[1],'Arial');
   }else{
     box(0,y,512,128,bg[i]);word(titles[i],256,y+47,65,401,milk);
     word(latin[i],256,y+98,21,399,foil[i],'Arial');
   }
 }
 else if(slot===14)quad(j=>{
   if(j===0){
     box(0,0,512,512,night);
     for(let n=0;n<28;n++){
       const h=3+Math.floor(12*rnd());
       for(let k=0;k<h;k++)box(11+17.63*n,348-19*k,13,14,k>10?pink:lime);
     }
     word('A   /   33⅓ RPM',27,436,47,407,paper,'Arial',800,'left');
   }else if(j===1){
     box(0,0,512,512,ink);
     for(let n=0;n<7;n++){
       const x=28+n*72;
       box(x,62,9,264,paper);box(x-13,79+194*rnd(),35,33,[purple,lime,sea][n%3]);
       disk(x,403,21,paper);disk(x,403,15,ink);disk(x,397,6,lime);
     }
   }else if(j===2){
     box(0,0,512,512,night);rings(256,256,248,4,plum,3,8);
     for(let n=0;n<72;n++){
       const a=TAU*n/72;
       stroke(sun,4,256+174*Math.sin(a),256+174*Math.cos(a),256+211*Math.sin(a),256+211*Math.cos(a));
     }
     disk(256,256,111,lime);word('SIDE A',256,217,41,164,ink,'Impact');disk(256,262,24,night);
   }else{
     box(0,0,512,512,pink);word('LISTEN',256,128,124,451,night,'Impact');
     word('试听区',256,284,106,401,night);
     word('33⅓   ●   45',256,416,47,442,milk,'Arial');
   }
 });
 else if(slot===15){
   for(let i=0;i<3;i++){
     const y=i*128;
     box(0,y,256,128,bg[i]);box(256,y,256,128,milk);
     word('营 业 中',128,y+38,39,207,milk);word('08:00 – 22:00',128,y+91,25,223,foil[i],'Arial');
     word(titles[i],383,y+42,32,219,bg[i]);word(latin[i],383,y+87,14,225,bg[i],'Arial');
   }
   box(0,384,256,128,'#15645f');word('安全出口',128,432,34,216,milk);
   word('◀    EXIT',128,479,22,209,milk,'Arial');
   box(256,384,256,128,ink);word('取 餐 处',385,430,39,217,milk);
   word('P I C K  U P',385,477,19,219,sun,'Arial');
 }
}

export function makeAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d',{alpha:false});
 for(let i=0;i<16;i++){
   g.save();g.translate(i%4*512,(i>>2)*512);
   g.beginPath();g.rect(0,0,512,512);g.clip();artwork(g,i);g.restore();
 }
 const t=new T.CanvasTexture(canvas);
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.name='街坊 / 可进入店铺共用图版';
 return t;
}

