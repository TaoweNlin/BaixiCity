import {turntable} from './shopwares.js';
import {palette,casework,carton,drink} from './pieces.js';
import {orangeBin,cafe} from './interiors.js';
const {nickel,silver,dark,ink,pearl,cream,lit,ice,orange,green,mint}=palette;
const hi=Math.PI/2;
export function kiosk(m,x,z,mode){
 const {b,cyl,card,halo,ao}=m;
 const [skin,bright,title,screen]={
   arcade:[0x332552,0xfd379c,'utility6','arcadeCard'],
   pharmacy:[0xdee9e7,0x16b6a8,'utility7','pharmacy-badge'],
   noodle:[0xb63821,0xffa638,'utility5','diningMenu'],
   mart:[0xebe2cb,0xee731b,'utility1','terminal']
 }[mode];
 b(x,.857,z,.794,1.65,.537,skin,'satin');
 b(x,.122,z+.028,.808,.226,.563,nickel,'steel');
 b(x,1.611,z,.841,.228,.601,ink,'satin');
 card(title,x,1.615,z+.309,.803,.201,.517);
 b(x,1.231,z+.281,.673,.487,.034,dark,'satin');
 card(screen,x,1.238,z+.304,.589,.418,.51);
 b(x,.944,z+.304,.739,.091,.086,nickel,'steel');
 for(let j=0;j<5;j++)b(x-.255+j*.125,.946,z+.352,.075,.039,.023,j>2?bright:ice,'paint',.541);
 b(x-.116,.775,z+.28,.369,.105,.048,ink,'rubber');
 b(x-.114,.781,z+.315,.291,.019,.015,silver,'steel');
 b(x+.188,.762,z+.296,.117,.135,.069,dark,'satin');
 b(x+.188,.799,z+.335,.023,.051,.017,mint,'paint',.8);
 b(x,.504,z+.268,.565,.223,.061,dark,'satin');
 b(x,.502,z+.302,.493,.172,.028,ink,'rubber');
 b(x,.389,z+.314,.551,.034,.089,silver,'satin');
 for(const s of [-1,1])b(x+s*.377,.954,z+.281,.021,1.339,.018,bright,'paint',1.839);
 ao(x,.018,z,.991,.837,.607);
 halo(x,.046,z+.305,1.051,.958,bright,.223)
}
export function pottedTree(m,x,z,seed=0,scale=1){
 const {b,cyl,solid,ao,rod}=m,s=scale;
 const clay=seed%2?0xad7452:0xd7be8b;
 solid('pot',x,.202*s,z,.466*s,.39*s,.465*s,clay,'ceramic');
 cyl(x,.395*s,z,.494*s,.077*s,.494*s,clay,'ceramic');
 cyl(x,.436*s,z,.434*s,.011*s,.434*s,0x382623,'stone');
 for(let j=0;j<14;j++){
   const a=seed+j*2.4,c=Math.cos(a),v=Math.sin(a),d=.093+.011*j,h=.806+.214*Math.sin(j*.781+seed);
   rod([x,.427*s,z],[x+d*.67*c*s,h*.838*s,z+d*.67*v*s],.013*s,0x36512a,'paint',0,5);
   solid('egg',x+d*c*s,h*s,z+d*v*s,.132*s,.416*s,.062*s,[0x30875c,0x559c47,0x4a904a,0x83ad4f][j%4],'paint',.072,-a,0,-(.369+j*.057))
 }
 ao(x,.028,z,.812*s,.795*s,.531)
}
export function fixture(m,x,y,z,key,frame,tint){
 const {b,card,halo}=m;
 b(x,y,z,.766,.983,.174,frame,'satin');
 b(x,y,z+.08,.674,.941,.04,tint,'vinyl',.63);
 card(key,x,y,z+.106,.647,.914,.381);
 b(x,y-.674,z,.115,.53,.084,nickel,'steel');
 b(x,y-.963,z,.763,.069,.364,frame,'steel');
 halo(x,y,z+.117,.92,1.24,tint,.096,false)
}
export function orangeCart(m,x,z,rng){
 const {b,rod,cyl,ao,card}=m,oak=0xae7745;
 for(const s of [-1,1]){
  for(const q of [-1,1]){
   const a=x+.701*s,c=z+.201*q;
   cyl(a,.096,c,.168,.069,.16,ink,'rubber',0,0,hi);
   cyl(a,.096,c,.073,.073,.073,silver,'steel',0,0,hi);
   b(a,.475,c,.072,.679,.078,green,'satin')
  }
  b(x,.562,z+s*.237,1.466,.042,.041,nickel,'steel');
  b(x,.233,z+s*.236,1.486,.046,.041,silver,'steel');
  orangeBin(m,x+s*.418,.738,z,rng,.81);
  for(let i=0;i<7;i++)b(x+s*.427,.394+i*.025,z,.753,.018,.392,i%2?0x8c5233:oak,'wood')
 }
 b(x,.713,z,1.736,.067,.584,0xc99a65,'wood');
 b(x,.683,z+.301,1.681,.142,.049,green,'satin');card('menu0',x,.683,z+.328,.792,.126,.204);
 b(x,.368,z+.244,.866,.301,.056,dark,'satin');card('mart',x,.37,z+.278,.837,.205,.082);
 for(let t=0;t<3;t++){
  const u=x+.517+t*.095;
  b(u,.363,z+.264,.041,.273,.044,silver,'steel');
 }
 for(const sign of [-1,1])rod([x+sign*.83,.68,z-.211],[x+sign*.83,1.334,z-.211],.043,green);
 b(x,1.327,z-.206,1.734,.162,.073,0xffa327,'satin');card('stripes',x,1.331,z-.155,1.69,.131,.062);
 ao(x,.024,z,2.203,.909,.488)
}
function homeDetails(m){
 const {b,card,rod,halo,solid}=m;
 // Door recess: aluminium threshold, rubber wipe, brushes and ceiling vent.
 b(0,2.681,-.307,2.018,.033,.083,ink,'rubber');
 for(let j=0;j<4;j++)b(0,.024,-.053-j*.074,1.972,.009,.012,nickel,'steel');
 b(0,2.829,-.68,2.071,.232,.459,pearl,'paint');
 for(let j=0;j<6;j++)b(0,2.703,-.598-j*.043,1.877,.022,.029,nickel,'steel');
 for(const s of [-1,1]){
  b(s*1.142,1.321,-.433,.055,2.641,.164,silver,'steel');
  b(s*1.148,.416,-.526,.113,.582,.072,dark,'rubber');
  b(s*1.021,.117,-.054,.075,.168,.117,nickel,'satin');
  for(const u of [1.142,3.355,5.549])for(const v of [.282,2.751])solid('tube6',s*u,v,.008,.024,.026,.024,0x9ba7b2,'steel',0,0,hi);
  b(s*4.591,.413,-.09,1.27,.025,.018,orange,'paint',.132)
 }
 halo(0,.026,-.165,2.892,1.948,lit,.142,true,1);
 card('brand0',0,.033,-.867,1.694,.24,.073,0,-hi);
 for(let i=0;i<7;i++)b(-.66+i*.21,.034,-1.199,.137,.007,.012,0xb8a273,'paint')
}
function gameOutside(m,add){
 kiosk(m,-4.033,.351,'arcade');
 add('coins',-4.033,.38,.87,.713,1.741);
 fixture(m,4.116,.998,.361,'poster5',0x302347,0xed399a);
 add('poster-stand',4.116,.34,.802,.447,1.511);
}
function ramenOutside(m,add){
 kiosk(m,-4.518,.345,'noodle');add('meal-ticket',-4.518,.38,.85,.72,1.75);
 const {b,rod,card,solid,ao}=m;
 b(4.147,.947,.348,1.017,1.353,.147,0x623121,'wood');
 card('diningMenu',4.143,1.117,.425,.948,.77,.519);
 card('kitchen',4.143,.623,.426,.942,.237,.42);
 for(const s of [-1,1]){
  b(4.144+s*.417,.259,.33,.073,.484,.072,0x944b26,'wood');
  b(4.144+s*.417,.061,.352,.104,.075,.389,nickel,'satin')
 }
 b(4.144,1.686,.392,1.15,.133,.268,0x4f231a,'wood');
 b(4.144,1.601,.481,.918,.029,.083,lit,'paint',2.22);
 ao(4.146,.017,.335,1.462,.813,.58);
 add('menu',4.144,.361,1.118,.471,1.752);
 pottedTree(m,5.218,.352,1,.89);add('flower',5.22,.351,.44,.47,.854)
}
function recordOutside(m,add){
 const {b,card,cyl,rod,ao}=m;
 for(const s of [-1,1]){
  const x=4.384*s;
  b(x,.591,.372,1.152,.973,.526,ink,'satin');
  for(const q of [-1,1])b(x+.539*q,.615,.373,.061,1.102,.582,0xb77546,'wood');
  if(s<0){
   for(let i=0;i<4;i++){b(x,.251+i*.227,.648,.968,.135,.031,0x372d4a,'paint');card('recordMix',x,.251+i*.227,.668,.823,.092,.33)}
   for(const q of [-1,1])for(let j=0;j<4;j++){
    const a=x+.221*q,v=.226+j*.101;
    b(a,1.231,v,.394,.394,.025,0x191624,'vinyl',0,0,-.138);
    card('album'+(q===-1?j:3-j),a,1.23,v+.018,.389,.387,.169,0,-.138)
   }
  }else{
   turntable(m,x,1.083,.347);
   for(const q of [-1,1])for(let j=0;j<2;j++){
    const a=x+.235*q,v=.39+j*.454;
    cyl(a,v,.658,.414,.067,.414,nickel,'satin',0,0,hi);
    cyl(a,v,.694,.337,.035,.337,0x1a1a1e,'rubber',0,0,hi);
    cyl(a,v,.713,.124,.037,.124,0x858893,'steel',0,0,hi)
   }
  }
  ao(x,.009,.376,1.6,.938,.508);
  add('music'+s,x,.376,1.161,.713,s<0?1.452:1.332)
 }
}
export function additions(m,kind,add,rng){
 if(kind==='mart'){
  homeDetails(m);orangeCart(m,-4.36,.361,rng);add('citrus',-4.36,.355,1.747,.667,1.439);
  kiosk(m,4.792,.347,'mart');add('express',4.792,.367,.85,.716,1.736);
  pottedTree(m,3.864,.356,1,.95);add('planter',3.863,.353,.488,.526,.985)
 }else if(kind==='arcade')gameOutside(m,add);
 else if(kind==='noodle')ramenOutside(m,add);
 else if(kind==='record')recordOutside(m,add);
 else {
  kiosk(m,4.259,.351,'pharmacy');add('self-serve',4.259,.354,.835,.717,1.744);
  pottedTree(m,-4.573,.346,7,1.055);add('plant',-4.573,.354,.536,.531,1.073)
 }
}

