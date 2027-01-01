import * as T from 'three'
import {pi,tau,pm,top,X,Z,ink,deep,rubber,enamel,steel,chrome,wood,concrete,oak,cream,orange,yellow,teal,mint,ice,sky,rose,red,olive} from './forge.js'
import {footing,notice,parcel,drink,bed,urn,bench,bin,litter,corners,vent} from './bits.js'

export function signal(b){
 const x=-2.404
 footing(b,x,0,0,.453)
 b.cylinder(x,2.602,0,.127,5.08,steel,'metal',0,.57,18)
 b.cylinder(x,.441,0,.159,.682,ink,'metal')
 b.box(.071,5.087,0,5.237,.142,.146,steel,'metal',.036)
 b.box(.06,4.93,0,5.198,.069,.076,ink,'metal',.022)
 b.line([x,4.59,0],[-1.046,5.076,0],.035,steel)
 b.line([x,5.274,0],[1.797,5.104,0],.013,rubber)
 b.box(-.566,4.585,.072,2.032,.622,.082,enamel,'metal',.026)
 b.label('road',-.566,4.592,.116,1.961,.56)
 b.box(1.959,4.475,.035,.537,1.288,.253,deep,'rubber',.066)
 for(let j=0;j<3;j++){
   const y=4.091+.391*j
   const c=j===2?0xfe4a44:j===1?0x63522c:0x1d4c4a
   if(b.low)b.face([[1.821,y-.138,.17],[2.096,y-.138,.17],[2.096,y+.138,.17],[1.821,y+.138,.17]],c,j===2?'neon':'paint')
   else{
    b.cylinder(1.959,y,.184,.171,.064,ink,'metal',Z,1,22)
    b.cylinder(1.959,y,.224,.148,.022,c,j===2?'neon':'screen',Z,1,24)
    const hood=new T.CylinderGeometry(.171,.184,.225,15,1,true,-1.58,3.16)
    b.mesh(hood,1.959,y,.304,deep,'rubber',[-pi/2,0,0])
    if(j===2)for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++){
     if(row*row+col*col<12)b.box(1.959+col*.039,y+row*.039,.239,.014,.016,.006,0xff9b76,'neon')
    }
   }
 }
 const a=b.at(x+.213,0,.018)
 a.box(0,2.567,0,.421,.883,.273,ink,'metal',.034)
 a.label('walk',0,2.372,.139,.373,.376,0,'led')
 a.label('lamp',0,2.756,.139,.375,.346,0,'led')
 b.box(x,1.18,.134,.249,.534,.154,yellow,'paint',.046)
 b.label('signal',x,1.315,.214,.208,.214)
 b.cylinder(x,1.097,.224,.089,.037,ink,'rubber',Z)
 b.cylinder(x,1.097,.249,.066,.026,chrome,'alloy',Z)
 b.solid(x,0,.446,.479,5.282,0,'lamp').ao(x,.019,.865,.823)
 b.solid(.085,.005,5.151,.167,.24,4.89,'lamp')
 if(b.low)return
 b.cylinder(x,5.23,0,.095,.162,ink,'paint')
 for(const y of [.195,.74,.881,1.567,1.651,2.275,2.836,4.872,5.112])b.cylinder(x,y,0,y<.81?.17:.132,.036,y>.8?chrome:yellow,'alloy')
 for(let i=0;i<2;i++){
   const px=-1.344+i*1.574
   b.box(px,4.923,.014,.062,.36,.066,chrome,'metal',.01)
   b.box(px,5.072,.063,.162,.193,.048,steel,'alloy')
   corners(b,px,5.072,.089,.101,.122)
 }
 for(let i=0;i<8;i++)b.line([-.913+i*.387,4.941,0],[-.718+i*.387,5.063,0],.012,steel)
 for(const s of pm){
  b.box(1.959+s*.281,4.475,.079,.025,1.151,.037,orange,'paint',.009)
  a.box(0,2.372+(s+1)*.189+.183,.177,.417,.029,.163,deep,'rubber',.012)
 }
 b.cable([[-2.406,3.691,-.059],[-2.257,4.901,-.119],[-1.815,4.981,-.137],[-1.373,4.904,-.088]],.014,rubber)
 b.cable([[1.599,5.068,-.083],[1.741,4.917,-.143],[2.264,4.764,-.161],[2.295,4.46,-.13],[1.97,4.293,-.096]],.011,rubber)
 // Side camera with a slotted sun hood.
 b.box(-2.096,3.838,0,.536,.039,.086,steel,'metal')
 b.box(-1.876,3.954,.027,.207,.144,.364,enamel,'metal',.034,[.183,-.285,0])
 b.cylinder(-1.932,3.916,.201,.064,.067,deep,'metal',[pi*.5+.184,-.285,0])
 b.label('id',x,.518,.166,.139,.141)
 b.label('code',x,.315,.166,.081,.089)
 b.box(-1.886,.018,.194,.567,.036,.697,0xe3ad4d,'stone',.008)
 for(let i=0;i<7;i++)for(let j=0;j<8;j++)b.cylinder(-2.11+i*.075,.041,-.071+j*.076,.013,.012,yellow,'stone',0,1,6)
 litter(b,-1.377,.175)
}

function cover(b,w,d,c){
 if(b.low){
   b.box(0,2.68,0,w,.21,d,c)
   b.box(0,2.56,0,w-.213,.104,d-.135,ink)
   return
 }
 // Curved eave with a continuous downturned leading lip, enamel return
 // and warm LED strips on the passenger side.
 const section=new T.Shape(),z=d*.5
 if(b.variant){
   // The old waterfront stop has a rolled half-vault with bright edge hoops.
   section.moveTo(-z,2.518)
   section.bezierCurveTo(-.73,3.125,.692,3.125,z,2.518)
   section.lineTo(z,2.445)
   section.bezierCurveTo(.62,2.974,-.623,2.974,-z,2.445)
   section.closePath()
   const cap=new T.ExtrudeGeometry(section,{depth:w-.048,bevelEnabled:true,bevelSegments:1,bevelSize:.016,bevelThickness:.018,curveSegments:19})
   b.mesh(cap,-(w-.048)*.5,0,0,c,'paint',pi/2)
   for(let j=0;j<6;j++){
     const x=-w*.492+j*w*.1968
     b.cable([[x,2.466,-z],[x,2.715,-.691],[x,2.856,0],[x,2.715,.691],[x,2.466,z]],.023,steel,'metal',17)
   }
   b.box(0,2.487,z-.013,w,.077,.049,enamel,'metal',.009)
   b.box(0,2.432,z-.017,w-.212,.025,.042,mint,'led')
   return
 }
 section.moveTo(-z+.092,2.637);section.lineTo(z-.077,2.494)
 section.quadraticCurveTo(z+.013,2.511,z+.007,2.626)
 section.quadraticCurveTo(z,2.821,z-.147,2.858);section.lineTo(-z+.179,2.847)
 section.quadraticCurveTo(-z-.116,2.84,-z+.042,2.673);section.closePath()
 const shell=new T.ExtrudeGeometry(section,{depth:w-.047,bevelEnabled:true,bevelSegments:2,bevelSize:.021,bevelThickness:.021,steps:1,curveSegments:5})
 b.mesh(shell,-(w-.047)*.5,0,0,c,'paint',pi/2)
 b.box(0,2.557,-.029,w-.173,.046,d-.244,ink,'rubber',.013,[-.059,0,0])
 b.box(0,2.611,z-.025,w-.097,.078,.092,chrome,'metal',.028)
 b.box(0,2.591,-z+.07,w-.107,.045,.05,mint,'led')
 for(let j=-1;j<=1;j++){
   b.box(j*w*.286,2.51,.372,w*.248,.036,.084,0xfff0c2,'neon',.017)
   b.box(j*w*.286,2.575,-.485,w*.249,.036,.063,ice,'led',.014)
 }
 for(let j=0;j<17;j++)b.box((j-8)*(w-.37)/16,2.586,.042,.029,.042,d-.363,steel,'metal',0,[-.054,0,0])
 for(let j=0;j<3;j++){
   const u=w*.281,dx=(j-1)*u
   b.box(dx,2.872,-.09,u-.061,.052,1.391,deep,'screen',.017)
   for(let k=0;k<10;k++)b.box(dx-u*.465+k*u*.102,2.901,-.09,.004,.006,1.342,steel,'metal')
 }
}
export function bus(b){
 const color=b.variant?0x326b5c:teal
 const t=b.at(.121,0,-.084)
 cover(t,5.722,2.263,color)
 for(const x of [-2.671,-.696,1.279,2.661]){
   t.box(x,1.381,-.84,.125,2.626,.229,ink,'metal',.035)
   if(!b.low){
    footing(t,x,-.84,0,.279)
    t.line([x,1.866,-.849],[x,2.489,.583],.061,color,'paint',true)
    t.box(x,1.317,-.718,.044,2.372,.018,steel,'metal',.009)
   }
 }
 for(const x of [-1.682,.293]){
  t.box(x,1.334,-.886,1.853,2.034,.032,0xc6f6f5,'glass')
  t.box(x,1.076,-.855,1.862,.069,.018,color,'paint')
  if(!b.low){
   t.box(x,.303,-.878,1.945,.077,.072,steel,'metal',.013)
   for(let j=0;j<9;j++)t.box(x-.833+j*.207,1.157,-.851,.079,.024,.007,enamel,'print')
  }
 }
 t.box(1.972,1.192,-.838,1.226,2.156,.166,ink,'metal',.041)
 t.label('fruit',1.972,1.14,-.748,1.082,1.931,0,'led')
 t.label('blue',1.972,1.323,-.924,1.07,1.776,pi,'print')
 t.box(-2.702,1.311,-.011,.034,2.031,1.637,0xc6f6f5,'glass')
 t.box(-2.641,1.404,-.102,.092,1.752,1.305,ink,'metal',.024)
 t.label('metro',-2.592,1.401,-.428,.581,1.582,pi/2)
 t.label('times',-2.592,1.401,.208,.582,1.582,pi/2)
 t.label('fruit',-2.689,1.406,-.096,1.137,1.629,-pi/2)
 const drop=b.variant?.071:0
 t.box(-.493,2.297-drop,.724,3.788,.393,.156,ink,'metal',.048)
 t.label('bus',-.494,2.302-drop,.807,3.699,.345)
 t.box(2.042,2.257-drop,.723,1.114,.471,.129,ink,'paint',.025)
 t.label('led',2.042,2.259-drop,.792,1.026,.419,0,'led')
 bench(t,-.568,0,-.396,3.081,wood,false)
 b.box(-3.077,1.552,.313,.132,3.018,.138,ink,'metal',.031)
 b.box(-3.072,2.878,.321,.532,.59,.132,color,'paint',.054)
 b.label('roundel',-3.072,2.885,.389,.465,.467)
 b.solid(-.563,-.623,4.223,.922,1.152,0,'bench').solid(2.047,-.904,1.49,.349,2.632)
 b.solid(-2.568,-.15,.18,1.822,2.662).solid(-3.061,.305,.275,.273,3.166,0,'lamp')
 b.solid(-.495,-.969,4.083,.108,2.353,.133,'glass')
 b.solid(.121,-.084,5.762,2.269,.268,2.563,'canopy')
 b.ao(0,-.038,6.44,2.431)
 if(b.low)return
 for(const x of [-2.202,-1.271,-.192,.597,1.042]){
  t.box(x,.482,-.399,.059,.201,.45,chrome,'metal',.023)
 }
 b.box(-3.076,1.639,.312,.364,.785,.088,enamel,'paint',.036)
 b.label('times',-3.076,1.636,.358,.329,.701)
 footing(b,-3.077,.312,0,.273)
 t.box(2.715,1.994,-.498,.096,.217,.112,ink,'metal',.018)
 t.label('cam',2.701,2.004,-.434,.096,.12)
 if(!b.variant)b.box(.989,2.686,1.091,2.435,.079,.04,mint,'led',.008)
 t.line([2.713,2.103,-.498],[2.713,2.566,-.498],.018,chrome)
 for(const x of [-2.536,-.699,1.247,2.651])t.box(x,.961,-.719,.133,.037,.031,chrome,'alloy',.005)
 t.label('papers',.581,1.766,-.862,.247,.347,[0,0,-.086],'label')
 t.label('blue',.896,1.777,-.863,.278,.366,[0,0,.023])
 drink(t,-1.884,.454,-.398)
 b.label('coversA',-.167,.463,-.434,.278,.355,[-pi/2,.284,0])
 for(const px of [-1.971,.944,1.66,2.419])t.box(px,2.492,.719,.049,b.variant?.391:.218,.052,chrome,'metal',.007)
 b.box(0,.018,.924,5.969,.029,.264,0xf2b73c,'stone')
 for(let i=0;i<55;i++)b.box(-2.936+i*.108,.039,.925,.044,.012,.193,yellow,'stone',.004)
 if(!b.variant)b.box(.127,2.869,1.033,1.87,.076,.033,ink,'metal')
 litter(b,2.318,.167)
}
export function taxi(b){
 const c=b.variant?0xf08039:yellow
 b.box(0,.062,0,4.533,.124,2.409,concrete,'stone',.054)
 b.box(0,.134,0,4.374,.039,2.263,0x82939a,'stone',.017)
 for(const x of [-1.792,1.129]){
  b.line([x,.146,-.756],[x,2.727,-.573],.07,ink,'metal',true)
  b.line([x,1.867,-.646],[x,2.729,.588],.042,ink,'metal',true)
 }
 const cover=b.at(-.343,0,-.059)
 cover.box(0,2.773,0,3.713,.199,1.754,c,'paint',.091)
 cover.box(0,2.656,.02,3.629,.077,1.581,deep,'rubber',.035)
 cover.box(.081,2.967,.031,1.676,.545,.197,darkTaxi,'paint',.074)
 cover.label('taxi',.081,2.971,.133,1.57,.448)
 cover.label('taxi',.081,2.971,-.071,1.57,.448,pi)
 cover.box(0,1.385,-.703,2.924,1.931,.055,0x92d8db,'glass')
 cover.box(0,1.216,-.66,2.883,.11,.035,c)
 bench(cover,-.254,.157,-.286,2.122,0xae7044,false)
 b.box(1.857,1.51,.112,.548,2.745,.271,ink,'metal',.072)
 b.label('pole',1.858,2.205,.253,.472,1.159)
 b.label('taxifare',1.853,1.236,.253,.498,.36)
 b.solid(-.356,-.572,3.167,.909,1.529,0,'bench').solid(1.869,.116,.627,.477,2.964)
 b.at(.869,.155,.447,-.293).solid(0,0,.443,.31,.866,0,'bin')
 b.ao(-.011,0,4.787,2.61)
 if(b.low)return
 for(let j=0;j<17;j++)for(let i=0;i<2;i++)cover.box(-1.692+j*.201,2.767+i*.06,.881,.102,.061,.008,(j+i)%2?ink:c,'paint')
 for(const x of [-1.722,-.878,.003,.851]){
   b.box(x,2.592,.101,.043,.073,1.622,steel,'metal',.016)
 }
 for(let i=0;i<2;i++)b.box(.101+i*.33,.692,-.698,.032,.361,.078,ink,'metal')
 b.box(-.929,2.258,-.579,1.314,.407,.094,ink,'metal',.025)
 b.box(-.929,2.504,-.603,.033,.147,.077,steel,'metal')
 b.label('taxifare',-.929,2.26,-.523,1.249,.367)
 b.label('cam',.154,2.161,-.715,.194,.224)
 b.box(-.831,.804,-.476,2.073,.172,.069,wood,'wood',.02,[-.136,0,0])
 for(const x of [-1.682,.02]){
   b.line([x,.28,-.455],[x,.902,-.526],.018,steel)
   b.box(x,.806,-.424,.056,.236,.041,chrome,'alloy',.014)
 }
 b.box(-1.097,2.91,-.047,1.916,.069,1.393,steel,'alloy',.026)
 b.box(.979,2.921,-.049,.671,.116,1.134,ink,'metal',.036)
 for(let j=0;j<9;j++)b.box(.978,2.98,-.487+j*.11,.529,.011,.034,steel,'metal',.003)
 for(let i=0;i<8;i++)b.box(-1.864+i*.539,.081,1.207,.279,.074,.012,i%2?deep:c,'paint')
 for(const x of [-1.803,1.127])footing(b,x,-.751,.15,.285)
 for(const x of [-1.614,-.498,.618])b.box(x,2.612,.296,.844,.025,.063,cream,'neon',.01)
 b.box(1.861,.79,.263,.369,.194,.091,steel,'alloy',.042)
 b.label('code',1.867,.785,.314,.153,.156)
 b.box(1.864,.296,.112,.653,.268,.407,c,'paint',.032)
 const a=b.at(.869,.155,.447,-.293)
 a.box(0,.346,0,.442,.585,.305,0xd67743,'paint',.067)
 for(const s of pm){
   a.line([s*.073,.498,-.093],[s*.073,.976,-.093],.009,chrome)
   a.ball(s*.156,.043,0,.067,.081,.064,deep,'rubber')
 }
 a.box(0,.967,-.092,.195,.046,.036,rubber,'rubber',.015)
 for(let i=-2;i<=2;i++)a.box(i*.068,.354,.151,.013,.439,.011,0xf7a463,'paint',.005)
 a.label('brand',0,.419,.163,.118,.07,[0,0,-.147])
 a.label('blue',.078,.311,.162,.093,.104,[0,0,.147])
 // Folded travel overnight bag on top of the case.
 a.box(.004,.729,-.034,.391,.198,.247,0x334761,'canvas',.049)
 a.box(.004,.71,.085,.281,.131,.046,0x485477,'canvas',.018)
 for(const s of pm){
   a.box(s*.103,.731,-.029,.023,.209,.268,ink,'canvas',.009)
   a.cable([[s*.104,.777,-.136],[s*.086,.896,-.031],[s*.11,.773,.096]],.009,0x775037,'canvas',7)
 }
 a.box(.023,.776,.112,.066,.037,.005,cream,'paint')
 b.box(-.713,.162,.749,1.321,.01,.036,enamel,'paint')
 for(let j=0;j<6;j++)b.box(-1.19+j*.218,.167,.876,.122,.012,.071,cream,'paint')
 b.label('papers',-1.14,.619,-.344,.262,.213,[-pi/2,.36,0],'label')
 b.box(-1.042,.165,.873,1.911,.008,.047,c)
 b.label('stripe',-1.614,.165,.529,.552,.286,top)
}
const darkTaxi=0x1e3041
export function bicycle(b,x,z,turn,c,k){
 const t=b.at(x,0,z,turn)
 for(const s of pm){
   const px=s*.548
   if(t.low){
    t.mesh(new T.RingGeometry(.288,.347,12),px,.347,0,rubber,'rubber')
    t.line([px,.348,0],[0,.328,0],.029,c)
   }else{
     t.ring(px,.347,0,.32,.027,rubber,'rubber',0,27,6)
     t.ring(px,.348,0,.289,.008,chrome,'alloy',0,24,4)
     t.cylinder(px,.348,0,.036,.102,steel,'alloy',Z)
     for(let j=0;j<11;j++){
      const a=j*tau/11
      t.line([px,.348,.026*(j%2-.5)],[px+.289*Math.sin(a),.348+.289*Math.cos(a),0],.0027,steel,'alloy',true)
     }
   }
 }
 const a=[-.15,.857,0],d=[.358,.829,0],p=[-.039,.302,0]
 for(const [v,w] of [[a,p],[p,d],[d,[.545,.35,0]],[[-.548,.349,0],a],[a,d]])t.line(v,w,.021,c,'paint')
 t.box(-.168,.894,0,.233,.069,.144,0x6c4035,'rubber',.033)
 t.line([.354,.824,0],[.367,1.058,0],.016,chrome)
 t.box(.372,1.061,0,.055,.043,.471,ink,'rubber',.017)
 if(t.low)return
 t.line([-.547,.342,0],p,.017,steel)
 t.ring(-.041,.308,.041,.089,.009,steel,'metal',0,16,5)
 t.cylinder(-.041,.308,.038,.037,.118,ink,'metal',Z)
 for(const s of pm){
   t.line([-.041,.308,.068*s],[.038*s,.31+s*.101,s*.091],.008,chrome)
   t.box(.038*s,.31+s*.101,s*.133,.076,.026,.087,ink,'rubber',.007)
   t.cylinder(.374,1.063,s*.187,.022,.114,deep,'rubber',Z)
 }
 t.line([-.543,.389,.048],[-.04,.399,.048],.006,steel)
 t.line([-.543,.311,.048],[-.04,.222,.048],.006,steel)
 t.box(-.529,.732,0,.416,.026,.149,steel,'metal',.006)
 for(const s of pm)t.line([-.543,.344,s*.038],[-.673,.737,s*.069],.007,chrome)
 t.cable([[.154,.781,.009],[.457,.776,.012],[.452,.963,.008],[.362,1.029,.025]],.006,rubber,'rubber',9)
 t.cylinder(.465,.913,0,.046,.047,cream,'led',X)
 t.cable([[-.903,.389,0],[-.782,.621,0],[-.559,.713,0],[-.311,.646,0],[-.203,.475,0]],.018,c,'paint',14)
 t.cable([[.277,.577,0],[.49,.711,0],[.725,.668,0],[.881,.451,0]],.016,steel,'metal',13)
 t.box(-.858,.53,-.01,.041,.078,.059,red,'led',.016,[0,0,.551])
 t.line([-.171,.29,.078],[-.257,.012,.218],.009,steel)
 t.box(-.269,.013,.215,.079,.021,.043,ink,'rubber',.008)
 t.box(-.086,.516,.01,.047,.189,.085,cream,'paint',.018,[0,0,.287])
 t.box(-.118,.598,.011,.051,.023,.062,deep,'rubber',.006)
 if(k!==1){
   t.box(.579,.846,0,.243,.183,.297,0x354859,'metal',.023)
   t.box(.579,.945,0,.251,.02,.308,steel,'metal',.008)
   for(let j=-2;j<=2;j++)t.box(.577+j*.042,.85,.151,.011,.131,.006,steel,'alloy')
   t.label('wheel',.58,.852,.155,.063,.067)
 }
}
export function cycles(b){
 const colors=b.variant?[teal,0xb15e4d,cream]:[orange,sky,teal]
 for(let j=0;j<3;j++)bicycle(b,(j-1)*1.358-.376,.076,-.795+.045*Math.cos(j*2.96),colors[j],j)
 b.box(-.359,.057,-.457,4.369,.077,.089,steel,'metal')
 b.box(2.221,1.097,-.65,.102,2.121,.108,ink,'metal',.024)
 b.box(2.194,1.864,-.65,.763,.566,.091,ink,'metal',.036)
 b.label('wheel',2.194,1.86,-.596,.512,.51)
 b.solid(-.376,.038,4.158,1.634,1.172,0,'bikeRack')
 b.solid(2.223,-.647,.273,.262,2.129,0,'lamp')
 b.ao(-.337,.099,4.659,1.931)
 if(b.low)return
 footing(b,2.222,-.644,0,.279)
 b.label('bike',2.191,1.37,-.586,.72,.249)
 b.box(2.185,1.37,-.644,.759,.283,.102,enamel,'metal',.013)
 for(let i=0;i<4;i++){
  const x=-2.393+i*1.358
  b.cable([[x,.046,-.483],[x,.656,-.483],[x,.731,-.451],[x,.754,-.369],[x,.754,.318],[x,.724,.387],[x,.041,.394]],.022,chrome,'metal',16)
  for(const z of [-.483,.394])b.box(x,.026,z,.163,.051,.168,steel,'metal',.01)
 }
 b.label('stripe',-.377,.012,.995,4.258,.085,top)
 litter(b,1.747,.472,'blue')
}
