import {prizeMachine,bowlToppings,headphones,healthDrawers,tillDetails} from './shopwares.js';
import {palette,casework,stocked,carton,drink} from './pieces.js';
const {silver,nickel,ink,dark,cream,pearl,ice,lit,orange,green,mint}=palette;
const PI=Math.PI,hi=PI/2;


export function coldCabinet(m,x,j,rnd){
 const {b,card,pane,halo}=m;
 b(x,1.309,-8.274,2.163,2.628,.863,0x22323e,'satin');
 b(x,1.348,-7.828,2.023,2.131,.071,0x81b6ba,'satin',.4);
 stocked(m,x,.271,-7.663,1.906,5,rnd,j<2,.399,5+j+2);
 const word=[15,4,8,13,5][j+2];
 b(x,2.447,-7.538,2.148,.34,.273,0x28433b,'satin');
 card('word'+word,x,2.445,-7.399,1.986,.236,.31);
 b(x,.139,-7.62,2.1,.269,.414,0x243035,'satin');
 for(let a=0;a<4;a++)b(x,.083+a*.037,-7.406,1.786,.018,.024,0x111920,'rubber');
 for(const s of [-1,1]){
   const u=x+s*.511;
   pane(u,1.27,-7.452,.962,1.975,.109);
   b(u-s*.368,1.204,-7.403,.037,.783,.054,silver,'steel');
   for(const sign of [-1,1])b(u-s*.368,1.203+sign*.389,-7.438,.037,.044,.071,ink,'satin');
   b(x+s*1.024,1.323,-7.448,.06,2.581,.073,nickel,'satin');
   b(x+s*.98,1.272,-7.482,.026,1.969,.067,ice,'paint',1.72);
 }
 b(x,1.296,-7.439,.057,2.073,.074,dark,'steel');
 halo(x,.015,-7.097,2.162,1.32,ice,.25);
}
export function orangeBin(m,x,y,z,rnd,width=.869){
 const {b,solid,card}=m;
 const oak=0xb67843;
 b(x,y+.018,z,width,.04,.486,0x77512b,'wood');
 for(const s of [-1,1]){
   for(let j=0;j<2;j++)b(x,y+.065+j*.084,z+s*.242,width,.071,.021,oak,'wood');
   b(x+width*.488*s,y+.101,z,.024,.193,.463,0xd79e63,'wood');
   card('price1',x,y+.104,z+s*.26,.228,.079,.07,s<0?PI:0)
 }
 for(let j=0;j<12;j++){
   const u=x+((j%4)-1.5)*width*.216+(rnd()-.5)*.023,v=z+(Math.floor(j/4)-1)*.135;
   const r=.144+rnd()*.024,cy=y+.14+rnd()*.047;
   solid('orange',u,cy,v,r,r*.905,r,[0xff9c13,0xfd7810,0xeb5415,0xffac2b][(j*3)%4],'rind',.274);
   solid('stamp',u,cy+r*.456,v,.023,.023,.009,0x715226,'rubber',0,0,-hi);
   if(j%3===0)solid('stamp',u+.022,cy+r*.473,v,.079,.034,.012,0x408c35,'paint',.146,rnd(),-hi+.16,-.19)
 }
}
export function POS(m,x,y,z){
 const {b,card,rod,halo}=m;
 b(x,y+.021,z,.312,.043,.47,nickel,'steel');b(x,y+.131,z,.092,.192,.182,silver,'steel');
 b(x,y+.353,z,.121,.419,.642,dark,'satin',0,0,0,-.093);
 for(const side of [-1,1]){
  card('terminal',x+side*.066,y+.353,z,.608,.378,.378,side*hi,side*.093);
  b(x+side*.067,y+.204,z-.32,.016,.032,.037,mint,'paint',1.02)
 }
 b(x-.109,y+.039,z+.59,.31,.083,.264,0x262839,'satin',0,0,0,.23);
 b(x-.128,y+.088,z+.59,.214,.014,.162,0x3aaf9a,'vinyl',.617,0,0,.23);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)b(x-.213+i*.046,y+.078+i*.011,z+.519+j*.047,.034,.02,.026,j===3?orange:pearl,'rubber',.067,0,0,.193);
 b(x-.024,y+.113,z+.59,.083,.028,.197,ink,'satin',0,0,0,.196);
 for(const s of [-1,1])b(x-.019,y+.132,z+.59+s*.047,.061,.011,.078,s<0?mint:orange,'vinyl',.357,0,0,.196);
 b(x-.096,y+.021,z-.615,.339,.042,.313,nickel,'satin');
 b(x-.102,y+.046,z-.615,.297,.009,.266,0x233741,'vinyl',.26);
 b(x-.114,y+.052,z-.615,.255,.005,.004,0xff5031,'vinyl',2.17);
 b(x+.153,y+.048,z-.363,.108,.096,.184,0x425660,'satin');
 b(x+.145,y+.094,z-.363,.102,.012,.154,ink,'rubber');
 b(x+.108,y+.174,z-.363,.006,.171,.126,pearl,'paint',.033,0,0,.174);
 card('stripe0',x+.103,y+.176,z-.363,.115,.127,.043,-hi,.174)
}
export function register(m,add,rnd){
 const {b,cyl,card,rod,ao,halo}=m;
 casework(m,3.213,-2.6,.822,1.03,2.56,0x32493c);
 add('till',3.192,-2.6,.921,2.628,1.078);
 b(2.793,.561,-2.6,.046,.721,2.482,0x965f38,'wood');
 for(let j=-14;j<=14;j++)b(2.758,.567,-2.6+j*.087,.036,.694,.068,j%4?0xc0874f:0xc5976f,'wood');
 b(2.732,.974,-2.6,.02,.024,2.512,lit,'paint',1.123);
 b(2.78,.568,-2.6,.12,.514,1.953,green,'satin');
 card('mart',2.715,.56,-2.6,1.914,.351,.136,-hi);
 b(3.213,1.018,-2.6,.908,.038,2.604,nickel,'steel');
 POS(m,3.212,1.064,-2.601);
 for(const s of [-1,1]){
  rod([3.179,3.72,-2.6+s*.646],[3.179,2.348,-2.6+s*.646],.022,nickel);
  card('word7',3.188+s*.055,2.31,-2.6,1.55,.24,.68,s*hi)
 }
 b(3.188,2.31,-2.6,.105,.34,1.604,orange,'paint');
 for(const s of [-1,1])b(3.156,1.273,-3.641+.119*s,.542,.428,.022,0x75512f,'wood');
 b(3.446,1.273,-3.641,.04,.428,.25,0x482e20,'wood');
 for(let j=0;j<3;j++){
  b(3.174,1.076+j*.138,-3.641,.57,.028,.226,0x915c30,'wood');
  for(let i=0;i<2;i++){
   const v=-3.7+i*.115;
   b(2.979,1.148+j*.138,v,.111,.117,.096,cream,'paint');
   card('snack'+(i*3+j),2.921,1.149+j*.138,v,.093,.112,.155,-hi)
  }
 }
 card('price4',2.886,1.076,-3.642,.184,.026,.119,-hi);
 // Cold drinks, takeaway cups, card reader, impulse aisle.
 for(let j=0;j<4;j++){
  const x=2.971+j*.159;drink(m,x,1.064,-1.504,.131,.264,'pack'+(j+3),j%2?orange:mint);
  card('pack'+(j+3),x-.069,1.179,-1.504,.109,.12,.08,-hi)
 }
 b(3.171,1.085,-1.508,.737,.036,.292,nickel,'satin');
 halo(2.34,.016,-2.7,1.78,3.93,lit,.138,true,1)
}
export function island(m,add,x,z,w,rnd,id){
 const {b,card,ao}=m;
 const label=['word14','word6','word5'][id];
 b(x,.743,z-.092,w,1.461,.137,nickel,'satin');
 b(x,.849,z-.121,w-.14,1.109,.068,0x283439,'rubber');
 stocked(m,x,.312,z+.153,w-.12,4,rnd,false,.319,id);
 b(x,.123,z,w,.218,.834,id===0?0x915035:green,'satin');
 b(x,.19,z+.418,w,.024,.013,orange,'satin');
 ao(x,.017,z,w+.584,1.811,.87);
 for(const s of [-1,1]){
   b(x+s*(w*.5-.073),1.485,z-.067,.093,.21,.092,nickel,'steel');
   b(x+s*w*.5,.744,z,.063,1.478,.751,pearl,'paint');
   b(x+s*w*.5,.778,z+.38,.071,1.412,.029,nickel,'satin');
   card('poster'+[2,13,14][id],x+s*(w*.5+.033),.823,z,.608,.94,.072,s*hi)
 }
 b(x,1.597,z-.04,w+.044,.159,.342,id===0?0xb1743c:green,'paint');
 b(x,1.507,z+.126,w,.025,.034,lit,'vinyl',.634);
 card(label,x,1.597,z+.142,1.319,.146,.28);
 card(label,x,1.597,z-.215,1.319,.146,.28,PI);
 b(x,.821,z-.212,w-.142,1.137,.027,0xaf8358,'wood');
 for(let i=0;i<4;i++){
   b(x,.313+i*.283,z-.262,w-.104,.046,.278,nickel,'satin');
   for(let j=0;j<9;j++){
     const u=x+(j-4)*(w-.348)/9;
     b(u,.439+i*.282,z-.321,(w-.36)/9,.193,.117,0xc69454,'wood');
     card('snack'+(i+Math.floor(j/3)*4),u,.439+i*.282,z-.387,(w-.36)/9,.189,.046,PI)
   }
 }
 add('aisle'+x,x,z,w+.066,.83,1.686)
}
export function cafe(m,x,y,z){
 const {b,cyl,card,rod}=m;
 b(x,y+.327,z,.744,.658,.441,nickel,'satin');
 b(x,y+.25,z+.196,.658,.41,.117,ink,'rubber');
 b(x,y+.599,z+.058,.774,.195,.57,0x3c3129,'satin');
 card('word8',x,y+.59,z+.347,.654,.121,.54);
 for(const side of [-1,1]){
   cyl(x+side*.176,y+.769,z,.299,.215,.261,0x673b26,'vinyl');
   cyl(x+side*.176,y+.888,z,.314,.034,.286,ink,'rubber');
   cyl(x+side*.156,y+.443,z+.281,.077,.161,.075,silver,'steel');
   cyl(x+side*.16,y+.145,z+.296,.146,.184,.126,cream,'ceramic');
   cyl(x+side*.16,y+.244,z+.296,.16,.025,.146,orange,'paint')
 }
 b(x,y+.031,z+.171,.722,.047,.428,silver,'steel');
 for(let i=0;i<8;i++)b(x-.302+i*.084,y+.058,z+.28,.018,.009,.184,ink,'rubber')
}
export function martInterior(m,add,rnd){
 const {b,cyl,rod,card,pane,halo,ao,solid}=m;
 for(let j=-2;j<=2;j++)coldCabinet(m,j*2.174,j,rnd);
 add('cooler',0,-8.122,10.94,1.491,2.656);
 b(0,3.152,-8.047,11.4,.994,.32,green,'paint');
 card('citrusWall',0,3.133,-7.871,4.74,.91,.29);
 for(const s of [-1,1])for(let j=-2;j<3;j++)b(s*4.11,3.144+j*.113,-7.878,2.545,.045,.041,j===-2?orange:0x337357,'satin');
 island(m,add,-3.615,-5.311,2.631,rnd,0);
 island(m,add,0,-5.311,2.041,rnd,1);
 island(m,add,3.615,-5.311,2.631,rnd,2);
 register(m,add,rnd);tillDetails(m);
 for(const s of [-1,1]){
   const x=s*4.35;
   casework(m,x,-.763,1.929,.831,.662,green);
   add('display'+s,x,-.763,1.977,.695,.906);
   card('poster'+(s<0?0:1),s*2.91,1.837,-.293,.743,1.121,.287);
   if(s<0){
    for(const t of [-1,1])orangeBin(m,x+t*.454,.866,-.732,rnd);
    card('poster13',x,.479,-.421,.551,.611,.159)
   }else{
    cafe(m,x+.42,.867,-.887);
    for(let j=0;j<4;j++)drink(m,x-.841+j*.176,.863,-.694,.143,.348,'pack'+j,0x927155);
    card('word8',x,.478,-.421,1.478,.238,.196)
   }
   for(const j of [-1,1])rod([s*2.91+j*.267,2.368,-.306],[s*2.91+j*.267,2.969,-.306],.012,nickel);
   b(s*2.91,2.398,-.297,.81,.05,.054,nickel,'steel');
   b(s*2.91,1.279,-.297,.81,.039,.044,nickel,'steel')
 }
 for(const z of [-1.465,-3.553,-5.69,-7.669]){
  for(let i=-2;i<=2;i++){
   b(i*2.116,3.682,z,1.901,.106,.398,nickel,'satin');
   b(i*2.116,3.62,z,1.791,.028,.309,cream,'ceramic',2.46);
   halo(i*2.116,.012,z,3.93,3.33,lit,.054);
  }
 }
 for(const s of [-1,1]){
   for(let j=0;j<11;j++)b(s*5.769,.586,-.625-j*.769,.069,1.138,.753,0xb68352,'wood');
   b(s*5.697,1.196,-4.369,.073,.092,8.37,green,'satin');
   b(s*5.711,1.261,-4.369,.061,.028,8.37,lit,'vinyl',1.176);
   for(let i=0;i<4;i++){
    const index=s<0?[2,0,14,3][i]:[1,13,15,0][i];
    b(s*5.771,2.199,-2-i*1.632,.052,1.53,1.01,pearl,'satin');
    card('poster'+index,s*5.739,2.199,-2-i*1.632,.938,1.415,.086,-s*hi)
   }
   b(s*5.707,3.151,-4.49,.102,.297,8.424,green,'paint');
   b(s*5.65,3.151,-4.49,.041,.113,8.433,orange,'vinyl',.58);
   ao(s*5.597,.013,-4.429,.74,8.942,.37)
 }
 for(const x of [-5.49,-3.25,-1.046,1.046,3.25,5.49])b(x,3.693,-4.334,.023,.03,8.66,0x756957,'paint');
 for(let j=0;j<9;j++)b(0,3.694,-.627-j*.98,11.63,.014,.019,0x776954,'paint');
}


export function gameCabinet(m,x,z,kind=0){
 const {b,card,cyl,halo,pane}=m;
 const tint=kind%2?0xf147be:0x54eaf9;
 b(x,.496,z,1.028,.962,.801,0x1f203e,'satin');
 b(x,.079,z,1.106,.109,.829,ink,'rubber');
 b(x,1.436,z-.113,1.038,1.11,.583,0x29243d,'satin',0,0,-.102);
 b(x,1.448,z+.179,.987,.743,.036,ink,'rubber',0,0,-.102);
 card(kind%2?'racer':'rhythm',x,1.446,z+.207,.914,.659,.474,0,-.102);
 b(x,1.979,z,.996,.224,.671,ink,'satin');
 card('arcadeMix',x,1.983,z+.337,.927,.172,.676);
 b(x,1.008,z+.214,1.182,.168,.817,0x432e53,'satin',0,0,.128);
 b(x,.949,z+.626,1.083,.039,.044,tint,'vinyl',1.101);
 for(const s of [-1,1]){
   b(x+s*.482,.5,z+.411,.029,.726,.018,tint,'paint',1.02);
   b(x+s*.278,.558,z+.421,.234,.271,.066,ink,'rubber');
   b(x+s*.278,.531,z+.464,.137,.026,.012,tint,'satin',1.092);
   b(x+s*.504,1.445,z+.184,.036,.892,.051,tint,'vinyl',1.51,0,0,-.102);
 }
 cyl(x-.321,1.155,z+.464,.031,.207,.031,silver,'steel');
 m.solid('fruit',x-.321,1.267,z+.464,.129,.129,.129,tint,'vinyl',.381);
 for(let i=0;i<3;i++)cyl(x+.006+i*.169,1.087,z+.383,.111,.062,.111,[tint,cream,orange][i],'paint',.434);
 halo(x,.019,z+.576,1.427,.864,tint,.231)
}
export function playingRoom(m){
 const {b,card,rod,solid,halo}=m;
 for(let j=0;j<6;j++){
  const x=[-4.416,-3.148,-1.848,1.848,3.148,4.416][j];
  if(j===1||j===5)prizeMachine(m,x,-1.42,j===1?0x543273:0x1f528e);
  else gameCabinet(m,x,-1.56+(j%2)*.278,j);
  const cyan=0x55d9fd,magenta=0xf675bf;
  card('album'+(j%4),x,1.822,-3.331,1.299,1.782,.18);
  for(const y of [2.49,2.617,2.744])b(x,y,-2.857,1.186,.022,.028,(j%2?cyan:magenta),'paint',1.421)
 }
 for(const s of [-1,1]){
  for(const h of [.54,2.51])b(3.537*s,h,-2.3,4.554,.027,.037,h===.54?0xef4696:0x40d4e0,'vinyl',1.6);
  b(s*3.713,3.101,-1.49,4.317,.061,.139,0xa077ff,'paint',1.414)
 }
}
function restaurantSeats(m){
 const {b,card,cyl,solid,rod,halo,pane,ao}=m;
 const wood=0x91502d;
 b(0,1.476,-3.123,11.337,2.958,.174,0xb48655,'wood');
 b(0,1.281,-2.965,11.221,1.731,.048,0xe4ad76,'tile');
 const sideLogo=['poster6','poster7'];
 for(const s of [-1,1]){
  const x=3.197*s;
  b(x,.613,-1.539,4.156,.806,.746,wood,'wood');
  b(x,.187,-1.539,4.083,.309,.681,ink,'satin');
  b(x,1.047,-1.457,4.263,.084,.962,0xe5b661,'wood');
  b(x,1.129,-1.903,4.118,.198,.117,0x74402b,'wood');
  b(x,1.341,-1.87,4.117,.196,.078,0xba6525,'wood');
  b(x,2.792,-2.772,4.265,.062,.159,lit,'paint',2.384);
  card('kitchen',x,1.759,-2.914,3.267,.623,.315);
  for(let j=0;j<8;j++){
    const a=x+(j-3.5)*.442;
    card('plank'+j,a,2.397,-2.777,.318,.57,.263);
    b(a,2.397,-2.794,.326,.601,.026,0x874526,'wood')
  }
  for(let j=0;j<4;j++){
    const u=x+(j-1.5)*.957;
    solid('tube8',u,.399,-.776,.078,.644,.078,silver,'steel');
    solid('tube8',u,.747,-.776,.383,.094,.383,0xa44a2c,'vinyl');
    b(u,.271,-.71,.267,.021,.022,silver,'steel');
    solid('pot',u,1.173,-1.313,.337,.152,.314,0xffd69c,'ceramic');
    solid('tube8',u,1.25,-1.313,.297,.014,.289,0xb75321,'ceramic');
    b(u+.163,1.179,-1.584,.125,.183,.109,0x421c10,'vinyl');
    b(u+.163,1.284,-1.584,.123,.036,.104,0xf9af58,'ceramic');
    bowlToppings(m,u)
  }
  ao(x,.014,-.953,4.684,2.1,.532);
  halo(x,.017,-1.036,3.832,2.488,lit,.211)
 }
}
function vinylInterior(m){
 const {b,card,solid,rod,halo,ao}=m;
 for(const s of [-1,1]){
   const x=s*3.181;
   b(x,1.493,-2.864,4.496,3.053,.165,0x382647,'paint');
   for(let j=0;j<3;j++){
    const y=.707+j*.732;
    b(x,y-.313,-2.688,4.271,.062,.208,0xa97943,'wood');
    for(let i=0;i<6;i++){
     const u=x+(i-2.5)*.708;
     const id=(i+j*3)%4;
     card((i%2===j%2?'vinylAd':'album')+id,u,y,-2.681,.59,.575,.128)
    }
   }
   b(x,.58,-1.268,3.824,1.046,.792,0x9c794b,'wood');
   for(let j=0;j<6;j++){
    const u=x+(j-2.5)*.597;
    if(j===3||j===5){headphones(m,u,1.106,-1.22,j===3?0x985bfa:0xc0e330);continue}
    b(u,1.227,-1.278,.058,.352,.766,ink,'satin');
    card((j%2?'album':'vinylAd')+((j+1)%4),u,1.234,-1.134,.536,.526,.165,0,-.127)
   }
   b(x,.79,-.864,3.632,.011,.041,0xa7e650,'vinyl',1.117);
   b(x,.44,-.864,3.632,.014,.041,0x8c54ef,'vinyl',1.617);
   card('recordMix',x,.64,-.834,2.48,.383,.185);
   b(x,2.78,-2.12,4.22,.062,.127,0xbc74f1,'vinyl',1.693);
   ao(x,.013,-1.36,4.31,1.47,.79);
   halo(x,.019,-.685,3.936,1.926,0xa476ee,.187)
 }
}
function medical(m,rng){
 healthDrawers(m);
 const {b,card,cyl,halo,ao}=m;
 for(let j=0;j<4;j++){
   const x=[-4.4,-2.22,2.22,4.4][j];
   b(x,1.225,-1.824,2.153,2.424,.376,0x569d9e,'satin');
   b(x,1.233,-1.616,2.057,2.201,.124,0xdbe4e4,'paint');
   card('medTitle'+j,x,2.256,-1.361,1.949,.353,.322);
   for(let k=0;k<4;k++){
     const y=.415+k*.414;
     b(x,y,-1.392,2.036,.036,.456,0xa9c4c7,'satin');
     b(x,y-.023,-1.166,2.004,.021,.023,ice,'paint',1.74);
     for(let a=0;a<7;a++){
       const u=x+(a-3)*.264,scale=.23+rng()*.076;
       carton(m,u,y+.022,-1.397,.229,scale,'med'+((a+2*k+j*5)%15),0xcfe2da)
     }
   }
   b(x,.181,-1.482,2.128,.32,.682,0xbfdcdc,'satin');
   halo(x,.017,-1.27,2.046,1.384,mint,.2);
   ao(x,.012,-1.288,2.306,1.319,.541)
 }
}
export function displayInterior(m,kind,rng){
 const {b,card,rod,pane,halo}=m;
 const f={arcade:[0x322257,0xff42bc],noodle:[0x672821,0xef9f45],record:[0x312645,0xb5ee43],pharmacy:[0x1a6467,0x52f9c2]}[kind];
 const [frame,hue]=f;
 b(0,1.408,-.213,2.011,2.823,.099,frame,'satin');
 for(const s of [-1,1]){
   const x=s*.508;
   b(x,1.508,-.145,.873,2.237,.057,kind==='noodle'?0x612e1e:ink,'vinyl');
   b(x,1.531,-.089,.79,2.154,.047,kind==='noodle'?0xb07447:0x23434a,'paint');
   b(s*.063,1.578,-.074,.061,2.427,.064,silver,'steel');
   b(s*.154,1.128,-.018,.048,.707,.106,silver,'steel');
   b(s*.154,1.127,.031,.022,.436,.061,hue,'vinyl',.772);
   if(kind==='noodle'){
    for(let j=0;j<5;j++)b(x+(j-2)*.15,1.459,-.042,.034,2.31,.023,frame,'wood')
   }else{
    card(kind+'-badge',x,1.898,-.058,.573,.568,.352);
    pane(x,1.39,-.049,.755,2.127,.134)
   }
 }
 b(0,.249,-.119,2.011,.212,.141,nickel,'steel');
 card('word10',.52,1.139,-.019,.732,.135,.49);
 if(kind==='arcade')playingRoom(m);
 if(kind==='noodle')restaurantSeats(m);
 if(kind==='record')vinylInterior(m);
 if(kind==='pharmacy')medical(m,rng)
}
