import {C,pi,halfPi,tau,bolt,bolts,tube,trim,spine,louvre,luminaire,circle} from './kit.js';

function impeller(f,x,y,r){
 const lod=f.lod;
 if(lod===2){
   circle(f,x,y,.41,2*r+.036,C.iron);
   circle(f,x,y,.42,2*r-.049,C.dark);
   circle(f,x,y,.429,.153,C.edge);
   return;
 }
 f.disc(x,y,.415,r,.021,C.black,'grate',lod?12:30);
 if(!lod){
   // Sickle-shaped blades behind a real guard, at three different depths.
   for(let j=0;j<5;j++){
     const a=j*tau/5+.19;
     const u=x+.135*Math.cos(a),v=y+.135*Math.sin(a);
     f.solidShape('service.fan.a',[[-.49,-.22],[-.15,-.32],[.24,-.211],[.432,.062],[.49,.399],[.28,.466],[-.119,.092],[-.431,.044]],
       u,v,.43,.334,.223,.012,C.iron,'metal',a);
   }
   for(let j=0;j<6;j++){
     const a=j*tau/6-.25;
     f.box(x+Math.cos(a)*.166,y+Math.sin(a)*.166,.449,.282,.011,.016,C.edge,'metal',0,a);
   }
   for(let j=0;j<4;j++){
     const a=.133+j*.046;
     f.ring(x,y,.456,a,.009,1-.007/a,C.nickel,'metal',24);
   }
   f.ring(x,y,.443,r+.013,.059,.921,C.metal,'paint',32);
   f.ring(x,y,.463,r+.014,.026,.964,C.iron,'metal',32);
   f.disc(x,y,.461,.083,.041,C.iron,'metal',18);
   f.disc(x,y,.485,.054,.021,C.tin,'paint',16);
 }else{
   f.ring(x,y,.438,r,.022,.874,C.edge,'metal',12);
   f.disc(x,y,.449,.077,.021,C.edge,'metal',10);
 }
}
function condenser(f,x,offset){
 const lod=f.lod,y=.009+offset;
 f.box(x,y,.249,1.198,.844,.308,C.tin,'paint');
 if(lod===2)f.face(x+.391,y,.419,.214,.363,C.iron,'ribs');
 if(lod!==2){
   f.box(x,y+.416,.246,1.23,.052,.348,C.metal,'metal');
   f.box(x+.414,y,.405,.326,.798,.018,C.metal,'paint');
   f.box(x+.239,y,.413,.016,.838,.015,C.iron,'metal');
   f.face(x+.419,y-.068,.417,.211,.291,C.iron,'grate');
   if(!lod){
     f.label('fleet',x+.409,y+.226,.419,.242,.138);
     f.box(x,y-.425,.263,1.217,.056,.343,C.nickel,'metal');
     f.box(x+.41,y-.306,.416,.261,.038,.012,C.iron,'metal');
     bolts(f,x+.414,y,.422,.277,.724,.011,C.iron);
     for(const side of [-1,1]){
       f.box(x+side*.606,y,.248,.014,.593,.22,C.petrol,'grate');
       f.box(x+side*.37,y-.487,.267,.161,.076,.265,C.inset,'rubber');
       f.box(x+side*.37,y-.526,.264,.221,.029,.361,C.edge,'metal');
     }
   }
 }
 impeller(f,x-.173,y,.314);
}
export function rack(f){
 const lod=f.lod;
 // A bent powder-coated drip edge covers the pair. The safety rail is
 // below the fan guard so it does not visually occlude the blade assembly.
 f.box(0,.691,.282,3.281,.096,.497,C.petrol,'paint',0,0,.048);
 f.box(0,-.594,.261,3.204,.096,.435,C.iron,'grate');
 for(const k of [-1,1]){
   f.box(k*1.515,.023,.124,.073,1.438,.129,C.iron,'metal');
   if(lod!==2){
     f.box(k*1.524,.023,.509,.054,1.352,.044,C.edge,'metal');
     f.box(k*1.518,-.267,.286,.047,.056,.449,C.nickel,'metal');
     f.beam([k*1.46,-.809,.075],[k*1.46,-.615,.471],.024,C.iron);
     f.box(k*1.461,-.651,.078,.142,.382,.052,C.edge,'metal');
     if(!lod){
       bolts(f,k*1.461,-.651,.11,.084,.297);
       f.beam([k*1.515,.242,.094],[k*1.515,.645,.502],.016,C.iron);
       f.box(k*1.52,.641,.294,.087,.07,.438,C.nickel,'metal');
       for(let j=0;j<4;j++)bolt(f,k*1.524,.612-j*.389,.533,.014,C.inset);
     }
   }
   condenser(f,k*.716,k*.013);
 }
 if(lod===2){
   f.face(0,-.317,.522,3.068,.076,C.nickel,'metal');
   return;
 }
 f.box(0,.631,.504,3.276,.082,.057,C.petrol,'paint');
 f.box(0,-.561,.503,3.142,.091,.066,C.nickel,'metal');
 f.box(0,-.282,.521,3.144,.053,.041,C.nickel,'metal');
 f.box(0,-.654,.36,1.84,.031,.108,C.inset,'metal');
 f.box(0,-.679,.367,1.681,.026,.079,C.light,'lit');
 if(lod)return;
 f.box(0,-.472,.524,3.079,.018,.022,C.edge,'metal');
 for(let j=-5;j<=5;j++)f.box(j*.257,-.427,.513,.025,.263,.027,C.edge,'metal');
 f.face(0,-.567,.538,3.116,.026,C.amber);
 for(const k of [-1,1]){
   f.box(k*1.431,.68,.53,.257,.055,.023,C.tan,'paint');
   tube(f,[[k*.041,-.174,.296],[k*.059,-.407,.29],[k*.075,-.516,.137],[k*.019,-.713,.139]],.019,C.cream);
 }
}
function meter(f,x,y){
 f.box(x,y,.164,.858,1.128,.226,C.edge,'metal');
 if(f.lod===2)return;
 f.box(x,y,.284,.737,1.027,.037,C.dark,'rubber');
 f.box(x,y,.303,.709,1.006,.028,C.nickel,'paint');
 f.box(x,y+.288,.322,.486,.258,.039,C.iron,'paint');
 f.face(x,y+.288,.344,.404,.191,C.dark,'glass');
 f.box(x-.29,y-.064,.347,.04,.259,.063,C.iron,'metal');
 if(!f.lod){
   f.label('volts',x+.038,y-.004,.324,.294,.155);
   f.label('fleet',x+.177,y-.367,.324,.218,.119);
   for(let i=-2;i<=2;i++){
     if(i===0)f.label('digits',x,y+.288,.347,.331,.132);
     f.box(x+.137,y-.154-.029*i,.324,.284,.013,.014,C.edge,'paint');
   }
   f.face(x-.195,y+.085,.321,.058,.029,C.aqua,'lit');
   f.box(x,y+.591,.18,.997,.047,.269,C.iron,'metal',0,0,.093);
   f.rod(x+.354,y-.322,.316,.026,.112,C.iron);
   f.rod(x+.354,y+.293,.316,.026,.112,C.iron);
   bolts(f,x,y,.321,.633,.942,.015,C.iron);
 }
}
export function utility(f){
 const lod=f.lod;
 louvre(f,-2.421,2.183,.23,1.718,1.988,C.nickel,true,.123);
 meter(f,-.638,1.569);
 spine(f,3.4,.119,5.072,.218,.091,C.petrol,5);
 f.box(-.632,3.731,.099,.273,2.618,.096,C.iron,'metal');
 f.box(1.417,4.483,.104,3.96,.167,.088,C.iron,'metal');
 if(lod===2){
   f.face(-2.427,3.82,.329,.731,.123,C.warm,'lit');
   f.face(-.566,.818,.186,.104,.584,C.tan,'paint');
   f.face(-.051,.628,.191,1.132,.092,C.brass,'brass');
   f.face(.463,1.699,.153,.103,2.191,C.tan,'paint');
   f.label('maintenance',-2.879,.791,.114,1.036,.245);
   f.box(.96,1.799,.109,.22,3.06,.104,C.edge,'metal');
   f.face(-.638,1.88,.283,.467,.231,C.dark,'glass');
   f.label('address',2.697,1.568,.107,.886,.431);
   return;
 }
 luminaire(f,-2.427,3.82,.327,.702);
 f.box(-2.879,.791,.108,1.096,.294,.082,C.deep,'metal');
 f.label('maintenance',-2.879,.791,.154,1.036,.245);
 f.box(2.697,1.568,.097,.929,.478,.084,C.dark,'metal');
 f.label('address',2.697,1.568,.146,.886,.431);
 f.box(.985,2.053,.111,.207,3.794,.123,C.edge,'metal');
 f.box(.985,.411,.198,.303,.416,.089,C.iron,'metal');
 f.box(.985,1.889,.119,.394,.353,.137,C.iron,'metal');
 tube(f,[[-.886,1.03,.237],[-.886,.752,.237],[-.886,.748,.139],[-.886,.058,.139]],.037,C.iron);
 tube(f,[[-.579,1.012,.201],[-.579,.647,.188],[.517,.647,.188],[.517,3.456,.186],[1.331,3.456,.186]],.028,C.brass,'brass');
 tube(f,[[-.474,1.012,.178],[-.474,.763,.137],[.42,.763,.137],[.42,3.357,.142],[1.372,3.357,.142]],.038,C.tan,'rubber');
 tube(f,[[-.469,2.119,.157],[-.469,2.319,.157],[.16,2.319,.157],[.16,4.469,.167]],.041,C.black,'rubber');
 tube(f,[[-.773,2.067,.19],[-.773,3.273,.189],[-1.203,3.273,.156],[-1.203,3.826,.152],[-2.429,3.826,.153]],.025,C.edge);
 tube(f,[[1.496,3.154,.166],[2.933,3.154,.166],[2.933,2.534,.204],[3.351,2.534,.204]],.043,C.nickel);
 if(lod)return;
 for(const [x,y,w] of [[-.658,2.366,.49],[.469,1.162,.218],[.469,2.523,.218],[.469,1.966,.218],[-1.203,3.508,.137]]){
   f.box(x,y,.221,w,.059,.043,C.nickel,'metal');
   for(const k of [-1,1])bolt(f,x+k*(w*.5-.024),y,.246,.011,C.dark);
 }
 for(let j=0;j<4;j++){
   f.box(3.403,.28+j*1.343,.219,.199,.121,.197,C.petrol,'paint');
   f.box(1.067+j*.579,4.483,.162,.049,.212,.047,C.nickel,'metal');
 }
 f.box(.985,1.892,.193,.328,.273,.036,C.nickel,'metal');
 f.label('volts',.985,1.889,.214,.218,.114);
 f.label('note',-1.209,1.743,.051,.325,.478,.044,0xe5e5d8,1);
 f.label('patch',-1.264,1.384,.057,.206,.234,-.242,0xffffff,1);
 f.box(-.646,3.7,.151,.149,2.614,.014,C.edge,'ribs');
 f.box(.16,2.921,.173,.137,.042,.094,C.brass,'brass');
 f.face(-.662,4.714,.167,.072,.187,C.amber);
 bolts(f,-2.879,.791,.156,1.021,.221);
 bolts(f,2.697,1.568,.153,.871,.421);
}

