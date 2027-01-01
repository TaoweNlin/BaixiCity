// +Z faces the street. Door, purchase, interaction and approach positions
// are authored in metres; all y values are explicit for AssetRegistry.stamp.
const PI=Math.PI;
const lot={w:12,d:9,h:4.5,origin:'门面中点',levels:3,openWidth:2.3};
export const interiorSpecs=Object.freeze({
 coffee:{...lot,title:'潮汐焙所',note:'手冲吧台、窗边坐席与生豆陈列'},
 vinyl:{...lot,title:'针跳唱片',note:'黑胶试听、唱片陈列与休息区'},
 bakery:{...lot,title:'灯塔面包',note:'开放烤炉、甜品冷柜与面包篮'}
});
export const interiorKinds=Object.freeze(Object.keys(interiorSpecs));
export const seals=Object.freeze({gap:2.30,height:2.74,depth:.136,z:-.267,leaf:1.152,start:.576,travel:1.192});
const themes={
 coffee:{base:0x164a43,trim:0xc69152,mark:0xffcf6d,wash:0xf5e3c7,wood:0x915934,
  beam:0xffce83,accent:0xcf622c,wall:0xe0c7a4,floor:0xb27b53,material:'timber',back:0x23594f,
  bounce:[1.138,.934,.79,.153],tint:[1.,.483,.202]},
 vinyl:{base:0x24233b,trim:0x8670d4,mark:0xe0fb78,wash:0xe6def2,wood:0x90604a,
  beam:0xd2d2ff,accent:0xe44f84,wall:0x334351,floor:0x8c8b8c,material:'terrazzo',back:0x23203b,
  bounce:[.926,.983,1.241,.182],tint:[.691,.238,1.127]},
 bakery:{base:0xa54b30,trim:0x947455,mark:0xf4d397,wash:0xffefcc,wood:0xbd8046,
  beam:0xffc688,accent:0x477b6f,wall:0xffe5bf,floor:0xc1b097,material:'floor',back:0xd9ab85,
  bounce:[1.094,.919,.787,.163],tint:[1.073,.447,.174]}
};
function visitingTheme(kind){
 if(!Object.hasOwn(interiorSpecs,kind))throw Error('Unknown interior '+kind);
 return {id:kind,...themes[kind],...interiorSpecs[kind]};
}
const bar={x:.903,z:-6.196,w:7.502,d:1.008,h:1.024};
export function planFor(kind){
 const theme=visitingTheme(kind),coffee=kind==='coffee',record=kind==='vinyl';
 const colliders=[],contacts=[],anchors={},pools=[];
 function block(id,x,z,w,d,h,y=0,yaw=0,weight=.617){
   const c={id,x,y,z,w,d,h,yaw};colliders.push(c);
   if(weight&&y<.512&&!id.startsWith('door-'))contacts.push([x,z,w,d,weight,yaw]);
   return c;
 }
 function target(name,x,z,yaw,more={}){
   anchors[name]={name,x,y:0,z,yaw,...more};
 }
 function lamp(i,x,y,z,power,reach,color,accent=false){
   anchors['light'+i]={name:'light',x,y,z,yaw:0,power,reach,color};
   pools.push([x,z,reach*.635,.817,accent?1:0]);
 }
 block('shell.back',0,-8.879,12,.242,4.5);
 for(const s of [-1,1]){
   block('shell.side'+s,5.882*s,-4.5,.236,9,4.5);
   block('shell.front'+s,3.575*s,-.116,4.85,.293,4.5);
   block(s===1?'door-right':'door-left',s*seals.start,seals.z,seals.leaf,seals.depth,seals.height);
 }
 block('ceiling',0,-4.5,12,9,.681,3.819);
 block('lintel',0,-.152,2.303,.359,1.111,seals.height);
 block('canopy',0,.68,11.698,1.385,1.624,2.838);
 block('counter',bar.x,bar.z,bar.w,bar.d,bar.h);
 block('kitchen',.121,-8.369,10.582,.849,2.942);
 block('service.left',-5.339,-7.17,.817,1.771,2.386);
 target('door',0,1.264,PI,{action:'store',title:theme.title});
 target('counter',0,-4.818,PI,{action:'order',title:record?'结账':'在柜台点单'});
 target('clerk',0,-7.338,0);
 if(!record)target('drink',-1.732,-4.774,PI,{action:'drink',title:coffee?'品尝海盐拿铁':'品尝热牛奶'});
 const seat=coffee?[-3.704,-2.358,.458]:record?[3.438,-2.236,.459]:[3.783,-2.297,.468];
 target('seat',seat[0],seat[1],0,{action:'sit',title:'在窗边坐下',seatHeight:seat[2]});
 target('seatApproach',coffee?-2.491:1.742,-2.432,coffee?-PI*.5:PI*.5,{title:'坐席旁'});
 if(coffee){
   block('seat',seat[0],seat[1],.552,.573,.863);
   block('chair.side',-4.677,-1.362,.585,.592,.892);
   block('table.window',-3.704,-1.399,.884,.884,.763);
   block('sofa',-5.213,-4.461,.877,2.614,1.062);
   block('table.sofa',-4.138,-4.271,.819,.819,.711);
   block('rack.beans',5.31,-3.322,.791,4.232,2.415);
   block('window.perch',3.418,-.738,3.463,.587,1.069);
   block('stool.0',2.564,-1.477,.497,.497,.801);
   block('stool.1',4.179,-1.477,.497,.497,.801);
   block('menu.easel',-4.689,.679,.832,.672,1.297);
   target('feature',3.921,-3.47,PI*.5,{action:'browse',title:'挑选烘焙豆'});
 }else if(record){
   block('seat',seat[0],seat[1],2.143,.863,.891);
   block('table.window',3.438,-1.194,1.435,.557,.461);
   block('rack.archive',5.391,-3.102,.714,4.927,2.966);
   block('island.records',3.116,-4.197,2.337,.846,1.224);
   block('turntable',-5.183,-3.842,1.084,3.739,1.346);
   block('window.records',-3.439,-1.117,3.021,.853,1.184);
   block('poster.easel',4.826,.607,.824,.746,1.313);
   target('listen',-3.818,-3.812,-PI*.5,{action:'listen',title:'戴上耳机试听'});
   target('feature',3.116,-3.228,PI,{action:'browse',title:'翻看新唱片'});
 }else{
   block('seat',seat[0],seat[1],.596,.584,.912);
   block('chair.side',4.709,-1.375,.566,.578,.869);
   block('table.window',3.783,-1.381,.898,.898,.747);
   block('pastry.case',-4.768,-3.684,1.233,3.888,1.487);
   block('bread.basket',-3.539,-.878,3.841,.879,1.187);
   block('oven.right',5.293,-4.39,.846,2.267,2.624);
   block('baked.goods',3.119,-4.374,2.131,.974,1.124);
   block('menu.easel',4.787,.641,.846,.724,1.353);
   target('feature',-3.253,-3.768,-PI*.5,{action:'browse',title:'看看今日甜点'});
 }
 lamp(1,-1.332,2.696,-5.449,5.462,4.901,theme.beam);
 lamp(2,2.591,2.849,-5.577,4.928,4.147,record?0xeec7ff:theme.beam);
 lamp(3,-3.641,2.352,-2.712,4.181,3.857,record?0x717fff:theme.beam,record);
 lamp(4,3.759,2.479,-2.078,3.924,3.762,record?0xf694b4:0xffdba2);
 lamp(5,.232,2.819,.694,4.526,4.136,record?0xd6d0ff:theme.beam);
 pools.push([-4.364,-7.592,2.789,.69,1],[2.641,-7.636,2.774,.98,1],[5.346,-3.071,1.59,.597,1]);
 return {theme:{...theme,contacts,pools},colliders,anchors,bar:{...bar}};
}

