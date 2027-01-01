import {PI,TAU,lathe,seeded,arch} from './forge.js';
import {D,coal,silver,brass,paper,white,bone,wood,amber,ink,sole,moss,frame,plant,cafeChair,cafeTable,
 sofa,barStool,mug,toGo,pendant,rackLamp,cupboards} from './fixtures.js';
import {croissant,bun} from './pastries.js';
const espresso=0x5b3121;
function pressureGauge(b,x,y,z,r=.065){
 b.cylinder(x,y,z,r,.031,brass,'brass',16,PI*.5);
 b.cylinder(x,y,z+.019,r*.849,.021,white,'ceramic',14,PI*.5);
 b.box(x-.009,y+.01,z+.031,.009,.058,.006,0xc93528,'enamel',0,0,.519);
 if(!b.l)for(let j=0;j<7;j++){
   const a=(j-3)*.657;
   b.box(x+r*Math.sin(a)*.641,y+r*Math.cos(a)*.641,z+.033,.006,.012,.006,D,'enamel',0,0,-a);
 }
}
export function espressoMachine(b,x,y,z,t){
 const p=b.at(x,y,z);
 p.soft(0,.094,0,1.363,.145,.737,.046,t.base,'lacquer');
 p.soft(0,.358,-.218,1.257,.486,.289,.071,t.trim,'steel');
 p.soft(0,.536,-.059,1.456,.211,.662,.076,t.base,'lacquer');
 p.box(0,.427,.162,1.343,.067,.231,brass,'brass');
 p.box(0,.165,.153,1.141,.043,.397,D,'grille');
 p.box(0,.423,.274,1.324,.021,.059,t.mark,'lamp',0,0,0,1.18);
 for(const s of [-1,1]){
   p.soft(s*.629,.326,-.108,.147,.502,.595,.062,t.base,'enamel');
   p.box(s*.678,.294,.083,.091,.387,.066,t.trim,'brass');
 }
 for(let j=-1;j<=1;j++){
   const X=j*.371;
   p.cylinder(X,.382,.139,.099,.074,silver,'chrome',11);
   p.cylinder(X,.338,.141,.084,.053,coal,'rubber',10);
   p.wire([X,.338,.199],[X+.069,.347,.357],.018,D,'rubber',0,9);
   if(!b.l){
     p.cylinder(X,.308,.171,.029,.053,silver,'chrome',8);
     p.box(X,.536,.279,.228,.089,.042,D,'enamel');
     for(let i=0;i<4;i++)p.cylinder(X+(i-1.5)*.051,.536,.307,.017,.019,i===j+1?t.mark:silver,
       i===j+1?'lamp':'steel',8,PI*.5,0,i===j+1?.815:0);
     if(j!==1)mug(p,X,.189,.155,.057,j?t.accent:paper);
   }
 }
 if(b.l)return;
 for(const s of [-1,1]){
   pressureGauge(p,s*.622,.546,.282,.067);
   p.cylinder(s*.528,.369,.194,.039,.164,0x8c4534,'rubber',9,PI*.5);
   p.bend([[s*.563,.41,.138],[s*.584,.329,.307],[s*.69,.193,.344],[s*.763,.104,.341]],.013,silver,'chrome',0,11);
   p.wire([s*.608,.295,.321],[s*.681,.201,.344],.026,coal,'rubber',0,8);
   p.cylinder(s*.756,.109,.343,.019,.043,brass,'brass',8,0,.513*s);
   p.cylinder(s*.536,.326,.321,.037,.082,0x69392b,'rubber',9,PI*.5);
   p.cylinder(s*.536,.326,.37,.021,.021,brass,'brass',9,PI*.5);
   p.cylinder(s*.664,.031,.032,.033,.062,D,'rubber',8);
 }
 for(let j=0;j<27;j++)p.box((j-13)*.04,.191,.159,.013,.011,.336,0x657780,'steel');
 for(let k=-2;k<=2;k++){
   const X=k*.204;
   p.cylinder(X,.705,-.079,.079,.13,k===-1?t.accent:white,'ceramic',13);
   p.cylinder(X,.776,-.079,.055,.021,D,'enamel',11);
   p.ring(X+.076,.71,-.079,.031,.008,white,'ceramic',0,0,0,0,11);
 }
 p.wire([-.657,.703,.143],[.657,.703,.143],.012,brass,'brass');
 for(const s of [-1,1])p.wire([s*.633,.633,.143],[s*.633,.703,.143],.013,brass);
 p.shade(0,.003,.067,1.912,1.071,.483,0,-PI*.5,.722);
}
export function grinder(b,x,y,z,t){
 const p=b.at(x,y,z,-.224);
 p.soft(0,.027,.04,.311,.064,.426,.025,coal,'steel');
 p.cylinder(0,.206,-.041,.108,.352,t.base,'lacquer',15);
 p.cylinder(0,.409,-.041,.129,.066,silver,'chrome',16);
 p.box(0,.282,.083,.153,.105,.139,D,'enamel');
 p.cylinder(0,.219,.142,.031,.067,brass,'brass',9);
 const hopper=lathe('豆仓',[[0,.373],[.14,.465],[.592,.98],[.972,1],[1,.921],[1,0]],17);
 const beans=lathe('豆芯',[[0,.356],[.219,.422],[.738,.914],[.91,.913],[.963,.757],[1,.058],[1,0]],15);
 p.shape(beans,0,.545,-.041,.279,.206,.279,espresso,'crumb');
 p.push(hopper,0,.583,-.041,.286,.302,.286,0xbad5db,[.185,.095,0,0],0,0,0,0,null,'glass');
 p.cylinder(0,.748,-.041,.156,.04,D,'rubber',16);
 if(b.l)return;
 const r=seeded(32);
 for(let j=0;j<34;j++){
   const a=TAU*j/17,row=Math.floor(j/17);
   p.shape('nut',Math.sin(a)*.12,.592+row*.035+.018*r(),-.041+Math.cos(a)*.12,.039,.029,.026,j%3?0x774021:0x562612,'crumb',a);
 }
 p.cylinder(0,.443,-.041,.062,.043,D,'grille',13);
 for(let k=0;k<14;k++){
   const q=p.at(0,0,-.041,k*TAU/14);
   q.box(0,.414,.129,.014,.044,.013,coal,'rubber');
 }
 p.soft(0,.333,.076,.121,.072,.037,.011,D,'enamel');
 p.box(0,.339,.098,.092,.043,.011,t.mark,'lamp',0,0,0,.417);
 p.cylinder(0,.116,.143,.059,.124,silver,'steel',9);
 p.cylinder(0,.181,.143,.055,.01,espresso,'crumb',9);
 p.sticker(t.id+'Stamp',0,.18,.076,.106,.105,.061);
}
export function kettle(b,x,y,z,t){
 const p=b.at(x,y,z,-.177);
 p.shape(lathe('手冲壶',[[0,0],[0,.774],[.227,1],[.601,.842],[.941,.567],[1,.527],[1,0]],16),
   0,.126,0,.242,.251,.242,t.base,'enamel');
 p.cylinder(0,.26,0,.083,.023,brass,'brass',11);
 p.cylinder(0,.285,0,.027,.047,wood,'oak',9);
 p.bend([[.072,.074,0],[.17,.088,0],[.203,.218,0],[.258,.235,0]],.014,brass,'brass',0,12);
 p.bend([[-.081,.229,0],[-.171,.237,0],[-.189,.109,0],[-.079,.059,0]],.018,wood,'oak',0,11);
}
export function beanBag(b,x,y,z,id,angle=0,large=false){
 const p=b.at(x,y,z,angle);
 const w=large?.287:.218,h=large?.447:.369;
 const color=[0xf0ce88,0x344e63,0xb05a37,0x856047][id%4];
 p.soft(0,h*.435,0,w,h*.871,.127,.027,color,'canvas');
 p.box(0,h*.878,-.021,w*.965,h*.154,.081,color,'canvas',0,-.312);
 p.box(0,h*.973,-.037,w*1.041,.026,.046,0x594033,'canvas');
 p.print('bean'+id%4,0,h*.457,.069,w*.798,h*.572,.081);
 if(b.l)return;
 p.cylinder(.031,h*.829,.058,.012,.019,brass,'brass',6,PI*.5);
 p.shade(0,.001,0,w*1.772,.337,.312,0,-PI*.5,.61);
}
function takeout(b,t,seed){
 const p=b.at(5.652,0,-3.322,-PI*.5),r=seeded(seed+37);
 p.box(0,1.383,.034,4.281,2.729,.137,t.base,'porcelain');
 p.box(0,.434,.344,4.206,.797,.648,wood,'oak');
 p.soft(0,.859,.377,4.218,.073,.719,.026,bone,'terrazzo');
 for(let j=0;j<3;j++){
   const Y=.884+j*.541;
   p.box(0,Y,.318,4.088,.071,.572,t.wood,'oak');
   if(!b.l){
     rackLamp(p,0,Y+.481,.451,3.862,t.beam);
     const n=j===0?8:10;
     for(let k=0;k<n;k++){
       if(k===7&&j===0)continue;
       const X=(k+.5-n*.5)*3.686/n;
       if((j===0&&k>2&&k<6)||(j===1&&k%4===0))jar(p,X,Y+.042,.319,k%4);
       else beanBag(p,X,Y+.037,.329,(j+(k>>1))%4,.203*r()-.123,j===0);
       if(k%2===0){
         p.box(X,Y+.076,.544,.182,.081,.024,D,'paint',0,-.317);
         p.print('pos1',X,Y+.084,.557,.141,.059,.078,0,-.317);
       }
     }
   }else for(let k=0;k<6;k++)p.box((k-2.5)*.571,Y+.236,.296,.386,.373,.24,k%2?0xf1c17c:0xb9582b,'canvas');
 }
 p.box(0,2.541,.314,4.233,.133,.637,t.wood,'oak');
 for(const s of [-1,1]){
   p.box(s*2.054,1.601,.303,.121,1.989,.687,t.wood,'oak');
   p.box(s*.811,1.71,.196,.093,1.641,.322,brass,'brass');
 }
 frame(p,'coffeeHead',0,2.913,.083,1.913,.469,brass,.376);
 if(!b.l){
   plant(p,1.731,.898,.511,.646,0xeee3c9,seed);
   for(let i=0;i<3;i++)p.box(-1.381+i*1.363,.437,.697,1.283,.594,.043,t.base,'ripple');
 }
}
function windowSeats(b,t,seed){
 cafeChair(b,-3.704,-2.358,0,t.base,.458);
 cafeChair(b,-4.677,-1.362,PI*.5,t.accent,.458);
 cafeTable(b,-3.704,-1.399,.442,.763,t.wood);
 sofa(b,-5.213,-4.461,2.614,0x39736a,PI*.5,.461);
 cafeTable(b,-4.138,-4.271,.41,.711,0xbd8552);
 b.soft(3.417,1.022,-.738,3.463,.094,.587,.025,t.wood,'oak');
 for(const s of [-1,1])b.box(3.418+s*1.437,.533,-.706,.112,.989,.416,D,'steel');
 barStool(b,2.564,-1.477,t.base);barStool(b,4.179,-1.477,t.base);
 if(b.l)return;
 mug(b,-3.856,.763,-1.462,.072,paper,espresso,true);
 mug(b,-3.518,.763,-1.331,.068,t.base,espresso);
 b.cylinder(-3.654,.771,-1.611,.119,.016,bone,'ceramic',17);
 croissant(b,-3.654,.783,-1.611,.211,.097,.329);
 plant(b,4.76,1.071,-.704,.402,paper,seed);
 mug(b,2.622,1.069,-.689,.06,paper,espresso,true);
 toGo(b,3.996,1.069,-.719,t);
 plant(b,-5.174,.022,-2.578,.899,0xca9177,seed+17);
 plant(b,-5.083,.022,-.681,.736,bone,seed+11);
 mug(b,-4.103,.711,-4.384,.067,t.accent,espresso,true);
 b.box(-4.267,.729,-4.126,.242,.031,.196,0xc4b490,'canvas',-.221);
 b.print('coast',-4.267,.749,-4.126,.231,.188,.056,-.221,-PI*.5);
 const poster=b.at(-5.687,0,-3.91,PI*.5);
 frame(poster,'coast',.451,2.126,.072,1.736,1.941,wood,.227);
 for(const j of [0,1,2]){
   const X=-1.498+j*.333;
   poster.box(X,2.069,.152,.224,2.687,.229,t.wood,'oak',.067);
 }
 frame(poster,'coffee',-2.464,2.037,.062,.981,1.216,brass,.142);
 rackLamp(poster,.481,3.178,.119,1.81,t.beam);
 const pane=b.at(-3.466,0,-.474);
 for(const s of [-1,1])pane.box(1.457*s,2.282,.049,.096,1.063,.091,t.wood,'oak');
 pane.box(0,1.794,.022,3.203,.068,.264,t.wood,'oak');
 for(let j=0;j<6;j++)beanBag(pane,(j-2.5)*.473,1.828,.052,j%4,.174*Math.sin(j),true);
}
function roaster(b,t,seed){
 const p=b.at(0,0,-8.548);
 frame(p,'coffeeMenu',-.844,2.467,.142,2.434,1.739,brass,.476,true,.056);
 frame(p,'coffee',-3.561,2.389,.097,1.718,1.931,wood,.221);
 p.box(3.236,2.216,.123,3.842,2.216,.171,0x543622,'oak');
 for(let j=0;j<3;j++){
   const Y=1.384+j*.626;
   p.box(3.206,Y,.344,3.844,.073,.483,0xc3834c,'oak');
   rackLamp(p,3.229,Y+.543,.383,3.594,t.beam);
   if(!b.l)for(let k=0;k<8;k++){
     const X=1.621+k*.449;
     if((k+3*j)%7===2)plant(p,X,Y+.037,.399,.322,bone,seed+k);
     else if((k+2*j)%5===0)jar(p,X,Y+.037,.396,(k+j)%4);
     else if(j===1&&k>1&&k<6){
       for(let i=0;i<3;i++)p.cylinder(X,Y+.083+.093*i,.389,.086,.119,i%2?t.wash:t.accent,'ceramic',11);
     }else beanBag(p,X,Y+.037,.412,(k+j)%4,.037*Math.sin(k));
   }
 }
 cooler(b.at(-5.344,0,-7.075,PI*.5),t);
 if(b.l)return;
 const wall=b.at(5.683,0,-6.751,-PI*.5);
 frame(wall,'coast',.394,2.213,.092,1.279,1.853,wood,.142);
 frame(wall,'permit',-.821,2.327,.083,.571,.938,brass,.132);
 rackLamp(wall,.387,3.242,.256,1.416,t.beam);

 for(const s of [-1,1])p.box(3.196+1.848*s,2.209,.472,.117,2.207,.189,t.trim,'brass');
 for(let j=0;j<3;j++)kettle(p,-3.262+j*.641,.949,.374,t);
 for(let j=0;j<8;j++){
   const X=-1.297+j*.21;
   p.cylinder(X,1.107,.379,.081,.314,j%3===1?0x88442a:0xd0a561,'gel',12);
   p.cylinder(X,1.279,.379,.086,.038,j%2===1?t.base:brass,'steel',12);
   p.print('bean'+j%4,X,1.113,.462,.098,.181,.068);
 }
}
export function coffee(b,plan,seed){
 const t=plan.theme;
 if(b.l===2){
   b.box(.04,1.981,-8.681,11.43,3.371,.132,t.base,'porcelain');
   frame(b,'coffeeHead',0,2.23,-8.592,4.72,1.18,wood,.72);
   return;
 }
 roaster(b,t,seed);
 takeout(b,t,seed);
 windowSeats(b,t,seed);
 espressoMachine(b,2.418,1.024,-6.174,t);
 grinder(b,3.636,1.024,-6.173,t);
 frame(b,'exit',-1.677,.551,-5.663,1.003,.382,brass,.353);
 if(b.l)return;
 const tray=b.at(-1.673,1.024,-5.997,.041);
 tray.soft(0,.026,0,.611,.049,.381,.013,0xb57646,'oak');
 mug(tray,-.122,.054,.015,.089,paper,espresso,true);
 toGo(tray,.142,.054,.047,t);
 const c=b.at(-2.416,1.026,-6.183);
 plant(c,.018,0,-.052,.418,0x345a4e,seed);
 for(let i=0;i<2;i++){
   const A=b.at(4.069+i*.197,1.024,-6.074);
   for(let k=0;k<4;k++)A.cylinder(0,.076+k*.041,0,.065,.136,i?paper:t.base,'canvas',10);
 }
 b.cylinder(1.41,1.033,-6.147,.174,.017,bone,'ceramic',17);
 bun(b,1.403,1.044,-6.141,.184,seed);
}


export function jar(b,x,y,z,id){
 const p=b.at(x,y,z);
 const c=[0x81492b,0x512a1d,0xc6914f,0xa05232][id%4];
 p.cylinder(0,.151,0,.106,.296,c,'gel',15);
 p.cylinder(0,.296,0,.103,.041,bronzeTrim,'brass',14);
 p.cylinder(0,.333,0,.099,.041,wood,'oak',16);
 p.cylinder(0,.148,0,.108,.116,id%2?ink:paper,'canvas',15);
 p.sticker('coffeeStamp',0,.146,.11,.094,.094);
 if(!b.l)p.shade(0,.002,0,.421,.394,.515);
}
const bronzeTrim=0x946a47;
export function cooler(p,t){
 p.soft(0,1.267,-.258,1.554,2.497,.219,.033,0x486367,'steel');
 p.box(0,1.268,-.14,1.507,2.312,.039,t.base,'grille');
 p.soft(0,.197,.018,1.536,.363,.728,.022,D,'enamel');
 p.box(0,2.359,.023,1.559,.298,.747,0x426164,'paint');
 p.box(0,.217,.409,1.29,.172,.029,0x708183,'grille');
 for(const s of [-1,1]){
   p.box(s*.711,1.298,.038,.123,1.886,.729,0x486367,'steel');
   p.box(s*.626,1.281,.201,.033,1.839,.063,t.beam,'lamp',0,0,0,.846);
   p.box(.711*s,1.29,.382,.119,1.951,.074,D,'rubber');
 }
 p.box(0,1.286,.398,.044,1.841,.076,coal,'enamel');
 p.print(t.id+'Head',0,2.352,.399,1.238,.247,.512);
 p.pane(0,1.274,.363,1.357,1.861,.186);
 if(p.l)return;
 p.box(0,2.188,.249,1.207,.047,.067,white,'lamp',0,0,0,1.323);
 for(let j=0;j<4;j++){
   const y=.416+.432*j;
   p.box(.002,y,.094,1.294,.043,.474,bone,'paint');
   p.box(.002,y+.012,.317,1.301,.039,.021,t.trim,'brass');
   for(let k=0;k<7;k++){
     const x=(k-3)*.173;
     const bb=lathe('冷萃饮',[[0,0],[0,.873],[.075,.973],[.668,1],[.77,.627],[.797,.413],[.967,.396],[1,.428]],8);
     const cols=[0xd77a23,0x963e27,0x85b6af,0x642a1d];
     p.shape(bb,x,y+.18,.179,.122,.312,.122,cols[(j+(k>>1))%4],'gel');
     p.cylinder(x,y+.337,.179,.032,.032,D,'rubber',8);
     p.cylinder(x,y+.143,.179,.064,.116,k%2?bone:t.base,'canvas',8);
     p.sticker(t.id+'Stamp',x,y+.148,.246,.081,.082,.091);
   }
 }
 for(const s of [-1,1]){
   p.cylinder(.078*s,1.38,.46,.012,.657,silver,'chrome',8);
   for(const k of [-1,1])p.cylinder(.078*s,1.38+k*.24,.421,.013,.086,silver,'chrome',8,PI*.5);
 }
 for(let j=0;j<4;j++)p.box(0,.174+.035*j,.431,1.28,.016,.023,D,'enamel');
}

