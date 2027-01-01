import * as T from 'three';
import {panelKeys,paintInstrument} from './cockpit/panel-art.js'
// One shared locally painted plate for route signs, license plates and body inlays.
// Tiles are addressed from the top-left, and UVs are supplied on the actual panels.
export const LABELS=['cycle','speed','plate','plateB','freight','caution','taxi','tram','route','city','service','van','door','arrow','fare','battery','hash','transit','deck','soda','rail','private','digits','line','cape','citrus','cloth','railAd','paleAd','noHands','A','B',
 'parcel','courier','shared','bay17','hill17','portal','access','busCode', ...panelKeys,
 'boat','boatBay','boatPier','boatExit','boatRamp','raft','boatRadio','boatCabin',
 'windBay','windGrid','windPower','windRoad'];
export const atlasRows=Math.ceil(LABELS.length/4)
const X=4,Y=atlasRows,pw=384,ph=128;
let image=null,refs=0;
const neutral=Object.freeze({
  "plateB": "B · 3706",
  "plateT": "T · 5821",
  "plateA": "A · 0263",
  "plateR": "R · 7082",
  "terminusA": "中心方向",
  "terminusB": "海岸方向",
  "terminusLatinA": "C E N T R A L",
  "terminusLatinB": "S E A S I D E",
  "transit": "城市交通",
  "transitLatin": "C I T Y   T R A N S I T",
  "harbor": "深水港",
  "harborLatin": "CITY    HARBOUR",
  "seaside": "CITY  /   SEASIDE",
  "transfer": "CT  14  /  06",
  "transferArea": "南 岸  ·  湾 区",
  "bay": "南海湾",
  "highStreet": "花园路",
  "bayEn": "SOUTH BAY",
  "avenueEn": "GARDEN RD",
  "timetable": "GARDEN RD / SOUTH BAY",
  "wind": "沿海风电",
  "windEn": "C I T Y    /    W I N D",
  "ferry": "C T   /   V O Y A G E   7 3",
  "cruise": "南海湾游船",
  "cruiseEn": "C I T Y    /    S E A   T O U R",
  "pier": "南岸渡口",
  "terminal": "东港客运站",
  "pierEn": "SOUTH PIER",
  "terminalEn": "EAST TERMINAL",
  "stopA": "中心",
  "stopB": "海岸"
})
let labels=neutral
// One type plate is shared by all variants. Keep it stable during its lease.
export function configureFleetLabels(values={}){
 if(refs)throw Error('Release live vehicle instances before replacing the shared plate')
 const next={...neutral}
 for(const [k,v] of Object.entries(values)){
  if(!Object.hasOwn(neutral,k)||typeof v!=='string'||v.length>64)throw RangeError('Invalid fleet label '+k)
  next[k]=v
 }
 labels=Object.freeze(next)
}
const jet='#101f35',ice='#edffff',aqu='#57fff5',warm='#ffb72c',hot='#fa4527';
export function uv(key){
 if(key.startsWith('sel')){
  const i=LABELS.indexOf('gearPrint'),slot='PRND'.indexOf(key.at(-1))
  const u=(i%4+(slot+.041)/12)/X,d=.918/12/X
  const a=1-(Math.floor(i/X)+.144)/Y,h=.727/Y
  return [[u,a-h],[u+d,a-h],[u+d,a],[u,a]]
 }
 if(key==='gt'||key==='gtPlate'){
  const plate=key==='gtPlate',left=plate?2:4,right=plate?206:374,top=plate?66:2,bottom=plate?126:60;
  const a=left/(pw*X),d=right/(pw*X),v=1-(4+top/ph)/Y,h=1-(4+bottom/ph)/Y;
  return [[a,h],[d,h],[d,v],[a,v]]
 }
 const i=LABELS.indexOf(key);if(i<0)throw Error('Unknown fleet label '+key);
 const u=(i%X+.012)/X,v=1-(Math.floor(i/X)+.025)/Y;
 const d=.976/X,h=.95/Y;return [[u,v-h],[u+d,v-h],[u+d,v],[u,v]]
}
function atlas(){
 if(typeof document==='undefined'){
  const fallback=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);fallback.needsUpdate=true;return fallback
 }
 const canvas=document.createElement('canvas');canvas.width=pw*X;canvas.height=ph*Y;
 const c=canvas.getContext('2d');
 const fill=(color,x=0,y=0,w=pw,h=ph)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const word=(txt,x,y,sz,ink=ice,width=360,face='Arial')=>{
  c.font='900 '+sz+'px "'+face+'","Microsoft YaHei",sans-serif';c.fillStyle=ink;c.fillText(txt,x,y,width)
 };
 const mark=(x,y,k=1,col=ice)=>{
  c.save();c.translate(x,y);c.scale(k,k);
  c.fillStyle=col;c.beginPath();
  c.moveTo(0,0);c.lineTo(39,-78);c.lineTo(66,-78);c.lineTo(27,0);
  c.moveTo(35,0);c.lineTo(64,-58);c.lineTo(90,-58);c.lineTo(61,0);c.fill();c.restore()
 };
 const border=(ink,b=5)=>{c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(b,b,pw-b*2,ph-b*2)};
 LABELS.forEach((name,i)=>{
  c.save();c.translate(i%X*pw,Math.floor(i/X)*ph);c.beginPath();c.rect(0,0,pw,ph);c.clip();
  if(panelKeys.includes(name))paintInstrument(c,name)
  else switch(name){
   case 'cycle':
    mark(11,98,1,ice);word('SWELL',109,76,71);word('ELECTRIC    /    S2',115,108,26,warm);break;
   case 'speed':
    fill('#08182f');border('#379aac',9);mark(27,73,.42,aqu);
    word('KM/H',245,89,24);word('READY',32,103,20,ice);
    for(let a=0;a<10;a++)fill(a>7?warm:aqu,140+19*a,19,14,5);
    for(let a=0;a<6;a++)fill(a>4?warm:aqu,327,93-a*10,18,6);break;
   case 'plate':case 'plateB':
    fill(name==='plate'?'#17475d':'#f4d447');border(ice,8);
    word(name==='plate'?labels.plateB:labels.plateT,19,98,81,name==='plate'?ice:jet,346);
    break;
   case 'freight':
    fill('#12273b');mark(16,103,1,warm);word('海风速运',115,81,65,ice,258);word('H A R B O R   /   EXPRESS',117,112,19,aqu);break;
   case 'caution':
    fill('#ffc342');for(let n=-1;n<5;n++){c.save();c.translate(n*108,0);c.transform(1,0,-.42,1,0,0);fill(jet,0,0,50,ph);c.restore()}break;
   case 'taxi':fill('#ffdd67');border(jet,10);word('TAXI',55,99,96,jet,270);break;
   case 'tram':
    fill('#122735');fill('#ffba38',5,5,97,118);word('01',11,94,84,jet,86);word(labels.terminusA,117,77,71,aqu,251);
    word(labels.terminusLatinA,120,109,19,ice);break;
   case 'route':
    fill('#092035');word('01',18,95,86,warm);word(labels.terminusB,130,79,59,ice,231);word(labels.terminusLatinB,137,110,23,aqu);break;
   case 'city':
    mark(12,100,.96,ice);word(labels.transit,108,77,64,ice,256);word(labels.transitLatin,109,109,21,warm);break;
   case 'service':
    fill('#e7efe8');border('#385668');word('电能服务',17,76,63,jet,248);word('24 H / CHARGE',20,109,21,jet);mark(276,104,1.1,'#1b9d98');break;
   case 'van':
    word('S-07',9,105,119,ice,241);mark(265,100,1,ice);break;
   case 'door':
    fill('#f5ba27');border(jet,7);word('当心间隙',34,95,80,jet,308);break;
   case 'arrow':
    for(let k=0;k<4;k++){c.save();c.translate(28+k*84,0);c.fillStyle=ice;c.beginPath();c.moveTo(0,12);c.lineTo(33,12);c.lineTo(68,63);c.lineTo(33,114);c.lineTo(0,114);c.lineTo(35,63);c.fill();c.restore()}break;
   case 'fare':
    fill(jet);word('CITY TAXI',18,82,70,warm);word('T 5 8 2 1   /   E L E C T R I C',25,110,19);break;
   case 'battery':
    fill('#1a2b40');border('#56687b',8);word('72V',27,90,79,aqu);word('01',299,90,54,ice);
    for(let n=0;n<6;n++)fill(n>4?warm:ice,202+n*13,31,9,62);break;
   case 'hash':
    mark(9,55,.614,ice);word('R  I  V  A',81,50,46,ice,207);word('GT',296,50,48,warm,72);
    fill('#123c53',0,64,208,64);c.strokeStyle='#ceedfb';c.lineWidth=2;c.strokeRect(6,70,197,51);
    word(labels.plateR,14,113,42,ice,174);break;
   case 'transit':fill('#153448');word(labels.harbor,23,85,67,ice,251);word(labels.harborLatin,26,112,21,warm);mark(282,97,.9,aqu);break;
   case 'deck':mark(110,123,1.42,'#7aa2a7');break;
   case 'soda':fill('#f25c32');word('风味汽水',28,84,73,ice,325);word('CITRUS CLUB    /    07',33,111,22,'#fff19c');break;
   case 'rail':mark(13,107,1.1,jet);word('B-07',130,100,93,jet,238);break;
   case 'private':fill('#143450');border('#c7e7da');word(labels.plateA,19,98,79,ice,346);break;
   case 'digits':
    fill('#08182f');
    for(let j=0;j<10;j++)word(String(j),j*38.4+2,111,121,aqu,34);break;
   case 'cape':case 'citrus':{
    // Portrait posters share rectangular atlas cells. The drawing space
    // is expanded for printing on the narrow mullions between the panes.
    c.save();c.scale(pw/240,ph/344);
    const sun=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()};
    const poly=(vertices,col)=>{
     c.fillStyle=col;c.beginPath();for(const p of vertices)c.lineTo(p[0],p[1]);c.closePath();c.fill()
    };
    if(name==='cape'){
     fill('#ffecb9',0,0,240,344);fill('#55cecb',11,11,218,321);
     sun(164,176,58,'#ff8a45');
     poly([[11,203],[74,164],[148,223],[229,194],[229,332],[11,332]],'#26637f');
     for(let h=0;h<8;h++)fill(h%2?'#67eff4':'#c4ffec',34+(h*37)%70,223+8*h,68,2);
     poly([[47,214],[56,122],[79,122],[88,214]],'#fffcf3');
     fill('#e64d35',54,157,27,21);fill('#142c41',50,121,34,9);
     fill('#ec5839',56,109,23,12);poly([[48,110],[66,98],[85,110]],'#142c41');
     poly([[139,104],[150,101],[159,105],[175,97],[160,110]],'#155474');
     word('去吹海风',21,70,52,jet,198);
     word(labels.seaside,23,89,13,jet,197);
     word('灯 塔 岬',111,303,23,ice,104);
     word('BAY  LINE   02',114,318,10,ice,98)
    }else{
     fill('#ffebbc',0,0,240,344);fill('#bf422e',10,10,220,324);
     sun(117,172,92,'#f29b3f');sun(117,172,82,'#ffd561');
     for(const [x,y,r] of [[57,204,37],[172,244,41]]){
      sun(x,y,r,'#fff2b9');sun(x,y,r-6,'#fe9f19');
      for(let j=0;j<9;j++){
       const a=2*j*Math.PI/9;
       poly([[x,y],[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a+.077)*r,y+Math.sin(a+.077)*r]],'#fff8d7')
      }
     }
     poly([[78,143],[162,143],[151,264],[91,264]],'#fffcee');
     poly([[88,155],[154,155],[143,255],[99,255]],'#ff9423');
     poly([[111,111],[119,111],[127,185],[120,185]],jet);
     for(let j=0;j<6;j++)fill('#ffdc8b',99+(j%3)*15,167+28*Math.floor(j/3),12,15);
     fill('#1b774e',86,191,69,39);word('青 橘',93,218,23,ice,56);
     word('橘子冷萃',21,74,52,'#fff1ba',197);word('C I T R U S    B R E W',35,96,13,ice,181);
     word('海 风 商 街 限 定',32,313,20,ice,176)
    }
    c.restore();break
   }
   case 'cloth':
    fill('#125451');border('#dcfbf9',7);word('爱心座席',26,75,52,ice,244);
    word('PRIORITY   SEATS',29,106,21,ice,233);
    c.fillStyle='#fd9475';c.beginPath();c.moveTo(312,47);c.bezierCurveTo(273,8,250,65,312,100);
    c.bezierCurveTo(375,65,356,8,312,47);c.fill();break;
   case 'railAd':
    fill('#263453');border('#ead799',7);word('蓝湾书店',21,81,63,'#ffe495',201);
    word('B A Y   /   B O O K S',26,108,17,ice,197);mark(265,105,1.09,'#5ee4d1');break;
   case 'paleAd':
    fill('#f6edcf');border('#154c52',8);word('沿海咖啡',27,78,62,'#46332b',244);
    word('S H O R E   C A F E',27,108,21,'#316258',218);mark(277,105,.996,'#29746b');break;
   case 'noHands':
    fill('#f6f1df');fill('#b3322d',0,0,pw,48);
    word('注意车门',98,39,36,ice,198);word('请勿倚靠',88,94,44,jet,216);
    word('KEEP  CLEAR',129,117,17,jet);break;
   case 'A':case 'B':
    fill('#182b3e');word(name,95,110,125,ice,200);break;
   case 'parcel':
    fill('#fff8dd');border('#50493d',8)
    fill('#483c31',19,16,89,28);word('FRAGILE',22,36,16,'#fff6de',82)
    word(labels.transfer,20,81,31,jet,174)
    word(labels.transferArea,20,108,21,'#41392c',178)
    for(let n=0,x=202;n<36&&x<358;n++){
     let w=2+(n*71%5)
     fill('#322f27',x,22,w,67);x+=w+2+(n%3)
    }
    word('0 7 2 6 2 2 3 5 7 0 1',207,108,13,jet,149)
    break
   case 'courier':
    fill('#fff6dd');border('#1d534e',6)
    c.save();c.translate(14,21);c.transform(1,0,-.21,1,0,0)
    fill('#e05929',26,0,93,84);fill('#ffeabc',50,19,49,18);fill('#ffeabc',50,43,33,15);c.restore()
    word('飞帆急送',143,79,61,'#175550',219)
    word('F L E E T    /    P A R C E L',146,106,16,'#bd4918',217)
    break
   case 'shared':
    fill('#113946');border('#50edc8',5);mark(14,103,1.01,'#9df8cf')
    word('风 贝',123,77,69,'#ecfff6',156);word('GO',284,75,50,'#fcba38',83)
    word('B A Y    /    C Y C L E',123,108,22,'#68fac4',238);break
   // bay17→hill17 is exactly one row down and three columns left,
   // the same relative displacement as the rail destination sign.
   case 'bay17':case 'hill17':{
    const bay=name==='bay17'
    fill('#0c1724');border('#252934',4)
    word('17',11,100,102,'#ffad29',108);fill('#65776f',125,18,3,91)
    word(bay?labels.bay:labels.highStreet,144,83,74,'#fff0be',225)
    word(bay?labels.bayEn:labels.avenueEn,149,111,25,'#86fff0',206)
    // An explicit dark matrix leaves broad strokes legible at distance.
    for(let x=8;x<382;x+=5)fill('#0f1a2870',x,9,.96,110)
    for(let y=8;y<122;y+=5)fill('#0f1a2870',8,y,367,.96)
    break
   }
   case 'portal':
    fill('#124056');border('#5fcdbf',7);word('17',16,90,74,warm,78)
    word(labels.highStreet,113,64,42,ice,92);word(labels.bay,262,64,42,ice,92)
    fill('#6ffff1',212,43,41,4);fill('#6ffff1',212,53,41,4)
    word(labels.timetable,115,103,19,'#93efd5',238)
    break
   case 'access':
    fill('#134c74');border('#e9fff9',6)
    c.fillStyle=ice;c.beginPath();c.arc(55,31,13,0,Math.PI*2);c.fill()
    c.strokeStyle=ice;c.lineWidth=9;c.beginPath();c.arc(55,77,28,-.12,4.32);c.stroke()
    c.beginPath();c.moveTo(57,48);c.lineTo(61,69);c.lineTo(94,69);c.lineTo(106,96);c.lineTo(118,90);c.stroke()
    word('低地板',135,73,58,ice,212);word('LOW   FLOOR',139,105,25,'#a9f8db',210)
    break
   case 'busCode':
    mark(9,107,.99,ice);word('B·117',118,98,92,ice,248);break
   case 'windBay':
    fill('#ecfaf4');mark(18,105,1.06,'#037672');word(labels.wind,123,78,63,'#094858',240)
    word(labels.windEn,126,107,18,'#dd532b',229);break
   case 'windGrid':
    fill('#153649');border('#418f91',6);word('峰线机组',20,74,63,ice,228)
    word('R I D G E    /    5 2 M',22,104,19,'#67e2ce',221)
    fill('#157d7b',271,10,102,108)
    for(let i=0;i<3;i++){
     c.save();c.translate(322,64);c.rotate(2*Math.PI*i/3)
     c.fillStyle=ice;c.beginPath();c.moveTo(0,-3);c.lineTo(-6,-16);c.lineTo(2,-47);c.lineTo(6,-18);c.fill()
     c.restore()
    }
    c.fillStyle=warm;c.beginPath();c.arc(322,64,6,0,Math.PI*2);c.fill();break
   case 'windPower':
    fill('#ffcf43');border('#193143',7)
    c.strokeStyle=jet;c.lineWidth=7;c.beginPath();c.moveTo(72,20);c.lineTo(22,105);c.lineTo(119,105);c.closePath();c.stroke()
    c.fillStyle=jet;c.beginPath();c.moveTo(73,43);c.lineTo(52,72);c.lineTo(70,72);c.lineTo(63,98);c.lineTo(88,61);c.lineTo(72,61);c.fill()
    word('高压危险',137,78,58,jet,222);word('HIGH VOLTAGE',141,106,22,jet,212);break
   case 'windRoad':
    fill('#095959');border('#dff6ea',6);word('检修专用道',17,78,53,ice,265)
    word('SERVICE   ACCESS',21,106,19,'#ffbf56',246)
    c.fillStyle=warm;c.beginPath();c.moveTo(319,22);c.lineTo(282,61);c.lineTo(306,61);c.lineTo(306,106);c.lineTo(334,106);c.lineTo(334,61);c.lineTo(357,61);c.fill();break
   case 'boat':
    mark(12,103,1.08,ice);word('逐 浪 号',122,81,69,ice,246)
    word(labels.ferry,126,112,17,warm,228);break
   case 'boatBay':
    fill('#132f45');border('#85bfc5',7);word(labels.cruise,21,81,63,ice,331)
    word(labels.cruiseEn,24,108,19,'#7befe8',321);break
   case 'boatPier':
    fill('#163b51')
    for(const [x,n] of [[8,'F1'],[186,'F2']]){
     fill('#ffe29e',x,15,48,58);word(n,x+4,58,34,jet,41)
    }
    word(labels.pier,62,61,39,ice,116);word(labels.terminal,240,61,39,ice,137)
    fill('#68dec7',16,84,354,4);fill(ice,14,82,9,9);fill(ice,365,82,9,9)
    word(labels.pierEn,16,112,17,'#8ce9e9',153)
    word(labels.terminalEn,190,112,17,'#8ce9e9',184);break
   case 'boatExit':
    fill('#116865');border(ice,8);word('上层观景台',22,80,59,ice,254)
    word('S U N    D E C K',24,108,17,'#9dffe9')
    c.fillStyle=ice;c.beginPath();c.moveTo(332,24);c.lineTo(294,61);c.lineTo(318,61);c.lineTo(318,102);c.lineTo(348,102);c.lineTo(348,61);c.lineTo(368,61);c.fill();break
   case 'boatRamp':
    fill('#ffd754');border(jet,7);word('请扶稳栏杆',18,79,66,jet,336)
    word('WATCH   YOUR   STEP',22,109,21,jet,328);break
   case 'raft':
    fill('#fff7db');border('#ba4a2d',7);word('救生筏',15,77,68,'#c54028',229)
    word('L I F E R A F T',24,103,20,jet);fill('#b84224',266,12,104,104)
    word('12',279,82,69,ice,82);word('PERSONS',277,105,16,ice,87);break
   case 'boatRadio':
    fill('#06253b');border('#438188',5)
    for(let i=0;i<4;i++){
     c.beginPath();c.arc(73,63,12*(i+1),0,Math.PI*2);c.strokeStyle='#2c897f';c.lineWidth=2;c.stroke()
    }
    fill('#6fd3af',70,14,2,99);fill('#6fd3af',25,64,96,2);fill('#fa9e33',86,34,7,5)
    word('BAY / 73',142,53,39,ice,199);word('RADAR      ON',142,84,24,aqu,193)
    for(let n=0;n<11;n++)fill(n>7?warm:aqu,142+n*18,95,13,9)
    break
   case 'boatCabin':
    fill('#fff2cd');border('#315262',6);word('晴 岛 茶 亭',26,77,71,'#155269',324)
    word('B A Y   /   T E A   R O O M',32,106,21,'#f37831',318);break
   case 'line':
    fill('#172637');fill(aqu,116,57,148,13);
    for(const px of [108,272]){
     c.fillStyle=ice;c.beginPath();c.arc(px,65,21,0,2*Math.PI);c.fill();
     c.fillStyle=jet;c.beginPath();c.arc(px,65,10,0,2*Math.PI);c.fill()
    }
    word(labels.stopA,5,92,55,ice,76);word(labels.stopB,299,92,55,ice,78);break
  }
  c.restore();
 });
 const t=new T.CanvasTexture(canvas);t.name='Fleet / local lettering';t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function leaseAtlas(){
 if(!image)image=atlas();
 refs++;return {image,release(){if(--refs===0){image.dispose();image=null}}}
}
