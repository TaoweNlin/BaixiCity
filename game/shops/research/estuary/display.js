import {PI,seeded} from '../skyline/kit.js';
import {lantern,annulus} from '../skyline/forms.js';
import {pot} from '../habitat/life.js';
import {ink,indigo,marine,porcelain,foam,fog,amber,coral,copper,sand,marineLight,slabShape} from './forms.js';

const wood=0xb27243,earth=0x895344;
const outsole=[[-.482,0],[.293,.004],[.442,.058],[.493,.126],[.382,.132],[-.465,.095]];
const sneaker=[[-.473,.092],[-.487,.344],[-.41,.367],[-.226,.233],[-.08,.397],[.047,.293],[.246,.176],[.411,.152],[.474,.128],[.249,.071]];
const trim=[[-.454,.193],[-.214,.188],[.022,.264],[.247,.183],[-.207,.117]];
function shoe(b,x,y,z,size,color,yaw){
 const p=b.at(x,y,z,yaw);
 const part=(shape,depth,c,mat)=>p.put(slabShape(shape),0,0,0,size,depth*size,size,c,mat,-PI/2);
 part(outsole,.383,foam,'rubber');part(sneaker,.32,color,'canvas');part(trim,.325,indigo,'paint');
 for(let j=0;j<3;j++)p.box((-.081+.055*j)*size,(.348-.039*j)*size,0,.033*size,.036*size,.336*size,foam,'canvas',0,-.445);
}
function runners(b,w){
 const cols=[0xe66431,foam,0xa6d3b1,0x2b6ecb,0xffb531,0xa4bfd7];
 b.box(0,1.583,-.854,w-.183,2.781,.163,0x27375c,'ribs');
 for(let i=0;i<3;i++){
   const x=(i-1)*w*.287,y=.89+i*.326;
   b.box(x,(y+.147)*.5,-.556,w*.238,y-.147,.601,i===1?porcelain:marine,'ceramic');
   b.box(x,y,-.561,w*.241,.069,.614,ink,'metal');
   b.box(x,y-.071,-.262,w*.196,.033,.033,marineLight,'lit');
   shoe(b,x,y+.039,-.543,.617,cols[i],-.411+i*.137);
   b.box(x,y-.27,-.243,.321,.117,.022,foam,'paint');
   for(let j=0;j<2;j++){
     const Y=1.912+j*.489;
     b.box(x,Y,-.581,w*.197,.041,.347,fog,'metal');
     shoe(b,x,Y+.027,-.616,.461,cols[2+i+j],-.277);
   }
 }
}
function luggage(b,w){
 const r=seeded(543);
 for(let j=0;j<4;j++){
   const x=(j-1.5)*w*.222,h=.623+.339*r(),radius=w*.143;
   const rack=b.at(x,.195+(j%2)*.323,-.578,r()*.439-.204);
   rack.box(0,-.062,0,w*.215,.108,.722,wood,'wood');
   if(j%2===1)rack.box(0,-.214,0,w*.199,.317,.653,indigo,'metal');
   rack.box(0,h*.5+.053,0,radius,h,.381,[coral,indigo,0xd6bc87,0x7cb6b6][j],'paint');
   rack.box(0,h*.5+.053,-.064,radius+.016,h+.017,.034,ink,'rubber');
   for(const side of [-1,1]){
     rack.rod(side*radius*.318,.013,.133,.059,.067,ink,'rubber',PI*.5);
     rack.box(side*.123,h+.251,-.108,.025,.439,.034,fog,'metal');
     for(let k=0;k<2;k++)rack.box(radius*side*(.103+k*.179),h*.5+.056,.194,.023,h-.129,.039,fog,'metal');
   }
   rack.box(0,h+.487,-.114,.314,.049,.055,ink,'rubber');
   rack.box(radius*.16,h-.11,.216,.098,.139,.019,foam,'canvas',0,.146);
 }
 for(let j=0;j<5;j++){
   const x=(j-2)*w*.177;
   b.rod(x,2.452,-.732,.012,1.977,ink,'metal');
   b.box(x,1.934+j*.119,-.731,.411,.537,.051,j%2?coral:sand,'canvas',.137*j,-.129);
 }
}
function clay(b,w){
 const vessel=lantern('洄湾 / 器',[[0,.521],[.186,.934],[.496,1],[.826,.446],[.99,.412],[1,.526]],9);
 const bowl=lantern('洄湾 / 碗',[[0,.431],[.089,.512],[.21,.631],[.717,.926],[1,1]],9);
 const r=seeded(844);
 for(let j=0;j<3;j++){
   const y=.542+.804*j;
   b.box(0,y,-.529,w-.13,.097,.563,wood,'wood');
   b.box(0,y-.061,-.281,w-.186,.034,.044,amber,'lit');
   for(let k=0;k<5;k++){
     const x=(k-2)*w*.19,h=.229+r()*.344,wide=.274+r()*.141;
     const y0=y+.052,c=r.pick([0xa75536,foam,0x2d5378,0x336676,0xdbc198]);
     if((j+k)%2){
       b.put(vessel,x,y0+.5*h,-.523,wide,h,wide,c,'ceramic');
       b.rod(x,y0+.464*h,-.523,wide*.509,h*.113,sand,'brass');
     }else{
       b.put(bowl,x,y0+.121,-.523,wide,.242,wide,c,'ceramic');
       b.rod(x,y0+.235,-.523,wide*.479,.023,ink,'metal');
     }
   }
 }
}
function brew(b,w){
 const machine=b.at(-w*.22,.914,-.716);
 b.box(0,.48,-.813,w-.128,.788,1.069,earth,'ribs');
 b.box(0,.907,-.77,w-.077,.094,1.115,porcelain,'stone');
 b.box(0,.761,-.27,w-.192,.038,.046,amber,'lit');
 machine.box(0,.437,0,1.219,.401,.496,0x347378,'paint');
 machine.box(0,.253,-.213,1.198,.506,.142,fog,'metal');
 machine.box(0,.091,.001,1.285,.114,.494,indigo,'metal');
 for(const x of [-.37,0,.37]){
   machine.rod(x,.264,.176,.089,.132,sand,'brass');
   machine.box(x+.079,.221,.234,.051,.039,.263,ink,'rubber',.254);
   machine.rod(x,.486,.274,.07,.056,indigo,'metal',PI/2);
   machine.rod(x,.486,.309,.053,.031,foam,'paint',PI/2);
 }
 const cup=lantern('洄湾 / 咖啡杯',[[0,.747],[.951,.939],[1,1]],8);
 for(let j=0;j<5;j++){
   const x=.176+.255*j,h=.284+(j%2)*.053;
   b.put(cup,x,.955+h*.5,-.449,.179,h,.179,j%2?sand:foam,'ceramic');
   b.rod(x,.963+h,-.449,.086,.023,earth,'paint');
 }
 for(let k=0;k<3;k++){
   const x=(k-1)*w*.28,h=.342+.091*Math.sin(k*3.83);
   b.rod(x,2.916,-.913,.018,1.231,ink,'metal');
   b.put(lantern('洄湾 / 罩',[[0,1],[.773,.38],[1,.341]],10),x,2.31,-.914,.539,h,.539,copper,'metal');
   b.rod(x,2.313-h*.5,-.912,.238,.038,amber,'lit');
 }
}
function boards(b,w){
 const shape=[];
 for(let j=0;j<20;j++){
   const a=j*PI*.1;
   shape.push([Math.sin(a)*(.384+.192*Math.cos(a)),Math.cos(a)*1.259]);
 }
 for(let j=0;j<4;j++){
   const x=(j-1.5)*w*.212,roll=j*.047-.193;
   b.put(slabShape(shape),x,1.623,-.554,.81,.133,1,[foam,0xff9134,0x44bdb4,coral][j],'paint',-PI*.5,0,0);
   b.box(x,1.621,-.479,.069,2.303,.014,[indigo,foam,indigo,foam][j],'paint');
   b.box(x,1.151,-.475,.45,.219,.021,[coral,indigo,foam,amber][j],'paint',0,roll);
 }
 for(const y of [.296,.738])b.box(0,y,-.378,w-.195,.131,.119,wood,'wood');
}
function bouquets(b,w){
 for(let i=0;i<4;i++){
   const x=(i-1.5)*w*.239,h=i%2?.922:.478;
   b.box(x,h*.5,-.521,w*.208,h,.626,i%2?0x46795e:porcelain,'ceramic');
   pot(b,0,x,h,-.535,.73,i%2?0xc76e5d:foam);
   for(let j=0;j<4;j++){
     const X=x+.212*Math.sin(j*1.745),Y=h+.677+.22*Math.cos(j*1.39);
     b.rod(X,Y-.172,-.339,.013,.343,0x436541,'metal');
     b.put('globe',X,Y,-.314,.196,.173,.152,[0xf19e8a,0xffc5bc,0xffffdf,0xf48f7d][j],'paint',0,.1*i);
   }
 }
}
function music(b,w){
 b.box(0,.551,-.566,w-.14,.884,.846,wood,'ribs');
 b.box(0,1.03,-.555,w-.127,.08,.873,ink,'metal');
 for(let j=0;j<4;j++){
   const x=(j-1.5)*w*.237;
   b.box(x,1.503,-.559,.821,.821,.094,[coral,foam,sand,marine][j],'canvas',0,0,-.086);
   b.rod(x,1.509,-.492,.332,.052,ink,'rubber',PI/2,0,true);
   b.put(annulus(1,.921),x,1.503,-.451,.486,.014,.486,0x4a5c74,'metal',PI/2);
   b.rod(x,1.506,-.447,.113,.026,j%2?amber:marineLight,'paint',PI/2);
 }
}
function books(b,w){
 const r=seeded(462);
 for(let j=0;j<4;j++){
   const y=.331+j*.68;
   b.box(0,y,-.524,w-.094,.063,.621,earth,'wood');
   for(let i=0;i<11;i++){
     if(i===5||i===8&&j===3)continue;
     const x=(i-5)*w*.083,h=.312+r()*.193;
     b.box(x,y+.039+h*.5,-.541,w*.079,h,.137,r.pick([coral,marineLight,sand,porcelain,ink,marine]),'canvas',.133*r(),0,-.161);
     b.box(x,y+.041+h*.677,-.431,w*.065,.063,.022,foam,'paint');
   }
 }
}
const product={floe:runners,port:luggage,clay,slow:brew,dive:boards,leaf:bouquets,vinyl:music,books};
export function display(b,l,key,w,bay){
 if(l)return;
 if(bay){
   b.box(0,.045,-1.241,w-.044,.09,2.337,0xc39a76,'stone');
   for(const k of [-1,1])b.box(k*(w*.5-.124),2.178,-2.096,.168,4.217,.183,indigo,'metal');
   b.rod(0,3.177,-1.053,.023,.595,ink,'metal');
   b.rod(0,2.824,-1.053,.202,.132,copper,'brass');
   b.rod(0,2.743,-1.053,.185,.042,amber,'lit');
   if(key==='leaf'||key==='slow')pot(b,1,-.827,.098,-1.336,.897,earth);
 }else product[key](b,w);
 b.box(0,3.432,-.511,w-.099,.117,.297,ink,'metal');
 b.box(0,3.348,-.436,w-.136,.053,.144,amber,'lit');
}
