import {pi,tau,pm,top,X,Z,ink,deep,rubber,enamel,steel,chrome,wood,concrete,oak,cream,orange,yellow,teal,mint,ice,sky,rose,red,olive} from './forge.js'
import {footing,notice,parcel,drink,bed,urn,bench,bin,litter,corners,vent} from './bits.js'
const stone=0xaaa698,navy=0x1d3d50,sage=0x8da497,coral=0xf15324

function pedestal(b,x,z,bottom=0,height=.815){
 const t=b.at(x,bottom,z)
 t.cylinder(0,height*.495+.008,0,.074,height*.989,yellow,'paint',0,1,14)
 if(b.low)return
 t.cylinder(0,.04,0,.118,.079,ink,'rubber')
 t.ball(0,height,0,.152,.075,.151,rubber,'rubber')
 for(const y of [.64,.793])t.cylinder(0,height*y,0,.077,.059,enamel,'paint',0,1,14)
}
function socket(b,s){
 const x=s*.305
 b.box(x,1.242,.108,.107,.375,.147,deep,'rubber',.022)
 b.box(x,1.191,.221,.072,.238,.109,enamel,'paint',.025,[.32,.061*s,.083*s])
 b.cylinder(x,1.302,.179,.047,.143,steel,'metal',[pi*.5-.332,0,0])
 b.cable([[x,1.11,.264],[.413*s,.822,.271],[.572*s,.395,.211],[.728*s,.365,.098],[.757*s,.781,-.027],[.617*s,1.63,-.091],[.364*s,1.774,-.071]],.027,rubber,'rubber',23,8)
 b.box(.387*s,1.736,-.081,.186,.149,.146,steel,'metal',.024)
 b.cylinder(.447*s,1.743,-.06,.049,.043,chrome,'alloy',X)
}
function stand(b,x,z,c,id){
 const t=b.at(x,0,z)
 t.box(0,.077,0,.946,.154,.72,concrete,'stone',.032)
 t.box(0,.957,0,.712,1.718,.497,ink,'metal',.073)
 t.box(0,1.287,.063,.564,1.257,.455,c,'paint',.084)
 t.box(0,1.446,.297,.452,.487,.036,deep,'rubber',.021)
 t.label('rate',0,1.456,.317,.383,.429,0,'led')
 t.label('plug',0,.923,.293,.255,.225)
 t.solid(0,.218,2.138,1.194,1.905)
 if(b.low){
   for(const s of pm)t.line([s*.365,1.677,.063],[s*.557,.454,.102],.038,rubber)
   return
 }
 for(const s of pm){
   socket(t,s)
   t.box(s*.229,.966,.294,.013,.475,.007,ice,'led')
   for(let j=0;j<5;j++)t.box(s*.357,.441+j*.054,-.03,.008,.024,.217,steel,'alloy')
 }
 t.box(0,.183,0,.795,.105,.642,chrome,'metal',.028)
 vent(t,0,.385,.25,.482,5,.046,deep)
 t.box(0,1.115,.31,.297,.072,.047,navy,'rubber',.011)
 t.cylinder(.105,1.115,.346,.023,.021,red,'paint',Z)
 t.label('code',-.166,1.094,.309,.082,.088)
 t.box(0,1.822,.249,.339,.054,.076,mint,'neon',.014)
 t.label('danger',0,.845,-.253,.166,.168,pi)
 t.at(0,0,-.256,pi).label('id',0,1.362,.001,.299,.177)
}
export function charger(b){
 const c=b.variant?0x268bb4:teal
 for(const s of pm)stand(b,1.267*s,-.137,c,s)
 b.box(0,.973,-.419,.401,1.903,.298,ink,'metal',.045)
 b.box(0,2.384,-.487,.062,.931,.091,steel,'metal')
 b.box(0,2.61,-.43,.597,.57,.096,ink,'paint',.05)
 b.label('park',0,2.609,-.376,.551,.525)
 b.label('rate',0,1.503,-.266,.332,.287)
 b.solid(0,-.403,.51,.389,2.825,0,'meter')
 b.ao(0,.082,5.046,2.161)
 for(const x of [-2.259,-.33,.33,2.259])pedestal(b,x,.593)
 if(b.low)return
 b.box(0,1.117,-.232,.399,.419,.167,steel,'metal',.043)
 b.label('code',-.067,1.173,-.143,.172,.176)
 b.box(.098,1.164,-.135,.061,.144,.029,deep,'rubber',.009)
 b.box(0,.983,-.141,.24,.031,.01,deep,'rubber')
 b.label('ev',0,.716,-.267,.387,.202)
 b.box(0,.074,-.389,.531,.143,.461,stone,'stone',.02)
 for(const s of pm){
   const x=s*1.257
   b.box(x,1.91,-.099,.817,.067,.615,c,'paint',.021)
   b.label('ev',x,.008,.857,1.429,.434,top,'label')
   b.box(x,1.424,-.777,.081,2.802,.087,steel,'metal',.009)
   footing(b,x,-.777,0,.246)
   b.box(x,2.773,-.749,.119,.113,.163,chrome,'metal',.018)
   b.line([x,1.689,-.752],[x,1.71,-.346],.029,ink,'metal',true)
   b.box(x,2.074,-.726,.402,.192,.03,c,'metal',.009)
   b.label('ev',x,2.079,-.706,.37,.159,0)
   b.line([x,2.317,-.778],[x,2.321,-.558],.022,ink,'metal')
   b.box(x,1.317,.166,.236,.052,.067,chrome,'metal',.015)
   b.box(x,1.304,.204,.098,.029,.023,deep,'rubber')
   b.box(x,2.387,-.777,.057,.201,.389,ink,'metal',.009,[.331,0,0])
   b.box(x,2.331,-.543,.236,.093,.169,chrome,'alloy',.024,[.372,0,0])
   b.box(x,2.285,-.511,.178,.021,.137,ice,'neon',.007,[.372,0,0])
   b.box(s*2.466,.006,.135,.056,.009,2.127,cream,'paint')
 }
 // Cable tied to the island conduit, with bends rather than butt joints.
 b.cable([[-1.295,.26,-.389],[-1.247,.178,-.663],[-1.16,.052,-.754],[-1.01,.051,-.754],[-.462,.046,-.754],[.519,.046,-.754],[.983,.051,-.754],[1.115,.052,-.754],[1.217,.164,-.666],[1.209,.262,-.338]],.03,deep,'rubber',18)
}
function cone(b,x,z,lit=false){
 const t=b.at(x,0,z)
 t.box(0,.027,0,.362,.054,.362,0x353334,'rubber',.016)
 if(t.low){t.cylinder(0,.367,0,.156,.632,coral,'paint',0,.265);return}
 t.box(0,.063,0,.336,.035,.338,coral,'paint',.011)
 const rows=[.075,.143,.258,.348,.465,.561,.683,.7],r=y=>.158-.171*(y-.071)
 for(let j=1;j<rows.length;j++){
  const a=rows[j-1],d=rows[j]
  t.cylinder(0,(a+d)/2,0,r(a),d-a,j===3||j===5?enamel:coral,'paint',0,r(d)/r(a),14)
 }
 t.cylinder(0,.706,0,.054,.027,coral,'paint')
 t.cylinder(0,.721,0,.029,.006,ink,'rubber')
 if(lit){
   t.cylinder(0,.754,0,.064,.073,deep,'rubber')
   t.ball(0,.813,0,.117,.14,.117,yellow,'neon')
 }
}
function hingeBoard(t){
 for(const s of pm){
  const x=s*.402
  for(const z of pm)t.line([x,.021,z*.315],[x,1.12,0],.023,yellow,'paint',true)
  if(!t.low){
    t.cylinder(x,1.106,0,.044,.063,chrome,'metal',X)
    t.line([x,.327,.213],[x,.339,-.215],.012,steel,'metal',true)
    t.box(x,.025,.315,.103,.049,.127,deep,'rubber')
  }
 }
 t.box(0,.702,.108,.841,.55,.059,yellow,'paint',.016,[.278,0,0])
 t.label('works',0,.712,.147,.787,.464,[.278,0,0])
}
export function works(b){
 const c=b.variant?0xe85524:0xec8124
 for(const x of [-2.367,-.817,.733]){
   b.box(x,.073,-.486,.49,.132,.594,0x575453,'rubber',.026)
   b.box(x,.797,-.485,.058,1.412,.066,steel,'metal')
 }
 for(const x of [-1.584,-.04]){
   b.box(x,.836,-.491,1.466,1.213,.059,c,'paint',.021)
   b.label('stripe',x,1.27,-.454,1.417,.292,0,'label')
   if(b.low)continue
   b.box(x,.691,-.454,1.332,.576,.038,0xc4bd99,'canvas')
   b.label('stripe',x,.304,-.454,1.322,.101)
   for(let i=0;i<7;i++)b.box(x-.57+i*.19,.691,-.425,.007,.571,.009,0x957552,'metal')
   for(let i=0;i<4;i++)b.box(x,.492+.134*i,-.416,1.291,.009,.011,steel,'metal')
   b.box(x,.722,-.396,.737,.333,.027,cream,'paint',.011)
   b.label(x<-.7?'works':'danger',x,.721,-.38,x<-.7?.698:.267,.277)
   b.label('stripe',x,1.119,-.526,1.456,.532,pi)
   for(const s of pm)b.box(x+.731*s,.872,-.431,.026,1.274,.018,enamel,'metal')
 }
 b.solid(-.809,-.49,3.406,.548,1.553,0,'works')
 b.ao(-.746,-.39,3.974,1.23)
 for(const [i,x] of [-2.381,-1.239,-.098,.996,2.277].entries())cone(b,x,.676,i===0||i===4)
 b.solid(-.031,.668,5.026,.356,.819,0,'works')
 b.ao(-.038,.682,5.334,.678)
 hingeBoard(b.at(1.963,0,-.225,-.188))
 b.solid(1.97,-.225,1.018,.653,1.143,0,'works')
 b.cylinder(-.815,1.534,-.484,.082,.124,ink)
 b.cylinder(-.815,1.644,-.484,.069,.16,yellow,'neon')
 if(b.low)return
 for(const [a,d] of [[-2.382,-1.239],[-1.239,-.098],[.996,2.277]]){
   for(let i=0;i<8;i++)b.line([a+(d-a)*i/8,.617,.671],[a+(d-a)*(i+1)/8,.617,.671],.019,i%2?yellow:deep,'paint')
 }
 for(const x of [-2.378,-.806,.725]){
   for(const z of pm)b.line([x,.969,-.49],[x,.128,-.493+z*.26],.017,steel,'metal',true)
   b.box(x,1.456,-.489,.108,.057,.103,rubber,'rubber',.01)
 }
 const tool=b.at(.566,0,.138,.147)
 tool.box(0,.163,0,.483,.311,.327,navy,'rubber',.039)
 tool.box(0,.309,0,.49,.084,.333,yellow,'paint',.026)
 tool.cable([[-.114,.345,0],[-.104,.416,0],[.103,.416,0],[.115,.345,0]],.013,rubber,'rubber',7)
 for(const s of pm)tool.box(.149*s,.275,.172,.042,.076,.018,steel,'alloy')
 tool.label('id',0,.135,.165,.108,.072)
 b.ball(-1.647,.104,.116,.279,.195,.277,yellow,'paint')
 b.box(-1.646,.074,.181,.279,.025,.308,yellow,'paint',.012)
 b.ao(1.934,-.173,1.343,1.112)
}
function fuse(b,x,y,z,w,h,c,id='danger'){
 const m=b.at(x,y,z)
 m.box(0,0,0,w,h,.496,c,'metal',.059)
 m.box(0,0,.267,w-.041,h-.049,.058,deep,'rubber',.024)
 m.box(0,0,.299,w-.07,h-.071,.063,c,'paint',.035)
 m.label(id,0,.038,.333,w*.329,Math.min(w*.334,h*.47),0,'label')
 if(m.low)return
 corners(m,0,0,.337,w-.152,h-.141)
 for(const s of pm)m.box(-w*.415,s*h*.329,.327,.036,h*.116,.036,chrome,'alloy',.009)
 m.cable([[w*.355,-.071,.33],[w*.355,-.055,.375],[w*.355,.068,.375],[w*.355,.089,.328]],.012,rubber,'rubber',9)
 m.box(-.023,h*.309,.334,w*.432,.064,.009,steel,'metal')
 for(let i=-2;i<=2;i++)m.box(i*w*.066,h*.314,.339,w*.024,.023,.004,i===1?mint:deep,'led')
}
export function utility(b){
 const color=b.variant?0x9fa9b1:sage
 b.box(0,.078,-.177,4.05,.156,1.146,stone,'stone',.037)
 b.box(-.926,1.003,-.248,1.865,1.689,.913,color,'metal',.032)
 b.box(-.926,1.889,-.248,1.996,.108,1.033,ink,'metal',.031)
 for(const x of [-1.373,-.477]){
   b.box(x,1.001,.218,.853,1.604,.069,color,'paint',.012)
   vent(b,x,.458,.257,.65,7,.046)
   b.label(x<-1?'danger':'id',x,1.207,.257,.307,.293)
 }
 b.box(1.144,.669,-.249,1.328,1.007,.562,0x63727c,'metal',.026)
 fuse(b,.808,1.411,-.144,.724,.737,0xafb7b2,'danger')
 fuse(b,1.552,1.413,-.145,.641,.771,0x8e999f,'id')
 b.solid(-.034,-.155,4.014,1.191,1.916,0,'utility')
 b.ao(0,-.126,4.213,1.711)
 if(b.low)return
 for(const x of [-1.371,-.473]){
   for(const s of pm){
    b.box(x-.398,.964+s*.493,.258,.031,.175,.035,chrome,'metal',.008)
    b.box(x+s*.394,1.003,.261,.012,1.511,.012,0x9eacac,'alloy')
   }
   b.box(x+.314,.995,.267,.072,.221,.036,steel,'metal',.012)
   b.box(x+.317,.994,.295,.024,.172,.029,ink,'rubber',.009)
   vent(b,x,1.585,.257,.649,4,.041)
   b.label('code',x-.287,1.333,.255,.085,.091)
   corners(b,x,1,.261,.757,1.509)
 }
 // Galvanised service conduits share wall clamps but follow distinct paths.
 for(let j=0;j<4;j++){
  const x=.671+j*.277,z=.146-.022*j
  b.cable([[x,1.121,z],[x,.852,z],[x-.038,.738,z],[x-.089,.687,z],[x-.127,.629,z],[x-.127,.151,z]],.024,steel,'metal',12)
  b.cylinder(x,.977,z,.032,.119,chrome,'alloy')
  b.cylinder(x-.127,.226,z,.034,.136,ink,'rubber')
  b.box(x,.814,z+.021,.074,.049,.021,chrome,'metal',.004)
 }
 for(let i=0;i<3;i++){
  const x=.224+i*.053,z=.06-i*.061
  b.cable([[1.071,1.73,-.087],[1.073,1.917+.035*i,z],[.721,1.984+.035*i,z],[x,1.92,z],[x,1.221,z],[x,.748,z],[.036,.675,z],[-.089,.675,z]],.018,deep,'rubber',16)
 }
 b.cylinder(1.688,.542,.131,.138,.171,ink,'metal',Z,1,18)
 b.cylinder(1.688,.54,.226,.116,.029,milk,'paint',Z,1,20)
 b.line([1.687,.537,.242],[1.718,.611,.242],.007,red,'paint')
 b.box(1.057,.549,.215,.939,.039,.043,metalGray,'metal')
 const back=b.at(-.926,0,-.712,pi)
 back.box(0,1.043,.021,1.73,1.482,.047,0x788888,'metal')
 back.label('danger',-.218,1.196,.048,.285,.282)
 vent(back,.331,1.476,.051,.418,6,.048)
 for(const x of [-1.727,1.7])pedestal(b,x,.633,0,.615)
 b.label('stripe',-1.009,.159,.338,1.574,.087,top)
 b.cable([[1.847,1.145,-.216],[1.912,.872,-.123],[1.872,.426,.144],[1.74,.239,.212],[1.49,.184,.314],[1.328,.231,.236],[1.266,.51,.049]],.022,rubber,'rubber',17)
 for(const x of [.618,1.367]){
   b.box(x,.22,.106,.161,.099,.172,steel,'alloy',.016)
   b.box(x,.219,.197,.107,.041,.018,ink,'rubber')
 }
 for(let j=0;j<4;j++){
   const x=.676+j*.296
   b.box(x,1.049,.153,.102,.081,.124,chrome,'metal',.018)
   b.cylinder(x,1.032,.132,.046,.068,ink,'rubber')
 }
 b.box(-.045,1.153,.021,.084,.309,.333,steel,'metal',.022)
 b.box(.562,.876,-.41,.084,1.35,.154,deep,'metal',.011)
 b.box(1.702,.876,-.41,.084,1.35,.154,deep,'metal',.011)
 for(const y of [.966,1.358,1.717])b.box(.276,y,-.003,.173,.051,.213,chrome,'alloy',.016)
 b.box(.03,.682,-.038,.091,.123,.279,steel,'metal',.013)
 for(let j=0;j<10;j++){
   const t=j*.471-.781
   b.box(1.688+.089*Math.sin(t),.54+.089*Math.cos(t),.245,.006,.013,.006,ink,'rubber',0,[0,0,-t])
 }
 b.label('id',-1.853,1.088,-.201,.453,.417,-pi/2)
 b.label('papers',.88,1.668,.195,.082,.077,[0,0,-.125])
 b.box(-1.847,1.674,-.232,.037,.142,.583,ink,'metal')
 for(let j=0;j<7;j++)b.box(-1.881,1.605+j*.021,-.23,.031,.012,.548,steel,'metal')
 b.cylinder(.967,.611,.199,.071,.097,red,'paint',Z)
 b.ring(.967,.611,.257,.096,.011,red,'paint',0,19)
 for(let j=0;j<3;j++){
   const a=tau*j/3
   b.line([.966,.611,.257],[.966+Math.sin(a)*.092,.611+Math.cos(a)*.092,.257],.006,red,'paint')
 }
 b.box(-.91,.209,-.25,1.904,.091,.948,ink,'rubber',.011)
}
const milk=0xfcf1db,metalGray=0x78909e
export function guard(b){
 const c=b.variant?0x286e86:0x325270
 const t=b.at(-.906,0,-.066)
 t.box(0,.089,0,2.155,.178,1.978,concrete,'stone',.043)
 t.box(0,.545,0,1.938,.811,1.775,enamel,'paint',.049)
 t.box(0,2.317,0,2.026,.244,1.848,c,'metal',.054)
 t.box(0,2.566,0,2.328,.226,2.191,c,'paint',.081)
 t.box(0,1.583,-.813,1.953,1.29,.094,slate,'metal',.021)
 for(const s of pm){
   t.box(s*.938,1.526,0,.044,1.278,1.564,ice,'glass')
   for(const u of pm)t.box(s*.933,1.601,u*.828,.109,1.35,.111,enamel,'metal',.026)
 }
 t.box(0,1.636,.829,1.774,1.115,.034,ice,'glass')
 t.box(0,1.621,.832,.063,1.176,.096,ink,'metal')
 t.box(0,1.012,.834,2.014,.066,.422,wood,'wood',.017)
 t.box(0,2.302,.948,1.339,.353,.112,deep,'metal',.031)
 t.label('guard',0,2.303,1.009,1.249,.313)
 t.box(0,.276,0,1.971,.163,1.818,c,'paint',.044)
 b.box(.478,.526,.012,.38,1.049,.445,yellow,'paint',.041)
 b.box(.482,1.023,.01,.431,.153,.472,ink,'metal',.043)
 b.box(1.301,.86,.311,1.688,.127,.079,enamel,'metal',.021)
 b.label('stripe',1.288,.859,.353,1.627,.113)
 b.solid(-.908,-.052,2.108,2.018,2.55).solid(1.205,.173,1.827,.64,1.035,0,'gate')
 b.ao(-.891,-.031,2.548,2.247)
 if(b.low)return
 t.box(0,2.667,0,2.265,.052,2.14,enamel,'paint',.019)
 t.box(0,2.071,.923,1.806,.028,.056,0xffe2a5,'led',.012)
 t.box(-.485,1.189,.299,.449,.289,.118,ink,'rubber',.019,[-.091,0,0])
 t.label('desk',-.478,1.188,.36,.388,.232)
 t.box(.417,1.113,.339,.417,.036,.389,steel,'metal',.013)
 t.label('papers',.416,1.135,.337,.325,.31,top,'label')
 drink(t,.693,1.051,.896,cream)
 t.box(-.432,.984,-.167,.403,.116,.473,c,'canvas',.034)
 t.box(-.431,1.308,-.419,.402,.605,.084,c,'canvas',.041,[-.056,0,0])
 for(const s of pm){
   t.box(s*.938,1.596,0,.084,1.183,.062,ink,'metal')
   t.box(s*.939,1.042,0,.146,.083,1.677,steel,'metal',.008)
   t.label('cam',s*.978,.602,0,.333,.327,s*pi*.5)
 }
 for(let j=0;j<4;j++)t.box(0,.439+j*.127,.891,1.795,.012,.013,0xa7bbc2,'metal')
 t.label('cam',-.452,.663,.904,.286,.291)
 t.label('brand',.43,.673,.907,.27,.257)
 t.box(.102,1.599,-.754,1.057,.843,.044,wood,'wood',.03)
 t.label('club',.114,1.872,-.723,.969,.206)
 for(const s of pm)t.label('papers',.102+s*.226,1.488,-.721,.391,.432,[0,0,.05*s],'label')
 t.cylinder(.743,2.825,-.602,.024,.665,chrome)
 t.box(.746,3.083,-.518,.237,.151,.414,enamel,'metal',.039,[.231,.561,0])
 t.cylinder(.861,3.041,-.329,.061,.046,rubber,'rubber',[pi/2+.231,.561,0])
 b.cylinder(.502,1.166,.023,.106,.156,orange,'neon')
 b.cylinder(.506,.846,.269,.141,.113,ink,'rubber',Z)
 b.cylinder(.506,.846,.335,.092,.019,chrome,'alloy',Z)
 b.box(.496,.521,.242,.184,.188,.041,navy,'rubber',.021)
 b.label('code',.496,.52,.268,.156,.154)
 // Gate bearings, staff call button, sliding window track and pass-through.
 for(let i=0;i<7;i++)b.box(.678+i*.209,.858,.266,.079,.131,.015,red,'paint',0,[0,0,-.29])
 b.box(.494,.721,.243,.086,.047,.039,chrome,'alloy',.008)
 b.box(.485,.032,.059,.492,.062,.538,chrome,'metal',.017)
 b.box(2.016,.026,.119,.267,.052,.337,ink,'rubber',.008)
 for(const s of pm){
   t.box(s*.39,1.189,.836,.75,.036,.033,steel,'metal',.006)
   t.box(s*.363,2.069,.804,.71,.033,.034,chrome,'alloy',.009)
   t.box(s*.648,1.623,.857,.043,.922,.029,steel,'alloy',.008)
   t.box(s*.62,1.485,.876,.046,.127,.039,ink,'rubber',.009)
 }
 t.box(.021,1.035,1.012,1.865,.045,.019,steel,'alloy',.006)
 t.box(.456,1.13,.925,.409,.13,.127,navy,'rubber',.021)
 t.label('guard',.454,1.131,.997,.359,.103)
 t.box(-.327,1.055,.878,.327,.02,.196,0x9d6b48,'wood',.006)
 t.label('papers',-.332,1.068,.881,.291,.18,top)
 for(let j=0;j<6;j++)t.box(.936,1.957+j*.044,.003,.069,.023,1.576,steel,'metal',.007,[0,0,.3])
 t.box(.978,.789,.186,.091,.486,.316,steel,'metal',.024)
 t.label('code',1.026,.872,.184,.189,.213,pi/2)
 t.cable([[.984,.572,.196],[1.016,.49,.221],[1.017,.47,.412],[1.016,.484,.528],[.981,.781,.531]],.013,ink,'rubber',14)
 t.box(.978,.827,.513,.096,.153,.126,ink,'metal',.016)
 t.cylinder(.69,2.759,-.581,.127,.15,steel,'metal')
 t.cable([[.506,2.692,-.366],[.631,2.763,-.421],[.678,2.848,-.541],[.764,3.055,-.579]],.013,ink,'rubber',8)
 t.box(.177,2.701,.447,.751,.062,.442,navy,'metal',.021)
 for(let i=0;i<9;i++)t.box(-.131+i*.074,2.734,.445,.024,.015,.384,steel,'alloy')
 b.cylinder(.502,1.21,.023,.114,.023,deep,'metal')
 b.cylinder(.502,1.263,.023,.061,.064,yellow,'neon')
 t.at(0,0,-.899,pi).label('club',0,1.739,0,1.483,.358)
 t.at(0,0,-.9,pi).label('papers',.445,1.263,0,.289,.415)
 t.at(0,0,-.9,pi).label('blue',.033,1.264,0,.413,.421)
 b.box(2.014,.437,.102,.116,.874,.143,steel,'metal',.019)
 b.box(2.019,.833,.209,.224,.068,.364,deep,'rubber',.008)
 urn(t,-.789,.006,1.14)
}
const slate=0x4e6172
export function planter(b){
 const shade=b.variant?0xb9744e:0x346458
 const t=b.at(0,0,.289)
 bench(t,-.206,0,.098,3.145,wood)
 bed(t,0,0,-.731,5.143,.811,.508,'stone',0xd6cec0)
 for(const x of [-2.213,1.865])bed(t,x,0,.149,.729,.931,.658,'paint',shade)
 b.solid(0,-.47,5.163,.835,.83,0,'planter')
 b.solid(-.147,.373,4.724,.907,.824,0,'bench')
 b.ao(-.023,.01,5.345,1.978)
 if(b.low)return
 for(let i=0;i<9;i++)t.box(-2.195+i*.543,.257,-.309,.012,.417,.014,0x9b8e83,'stone')
 t.box(2.19,1.043,-.822,.055,.907,.048,steel,'metal')
 t.box(1.99,1.246,-.797,.737,.423,.054,wood,'wood',.023)
 t.label('blue',1.989,1.25,-.767,.67,.353)
 drink(t,.957,.455,.115,cream,true)
 t.label('coversC',.617,.456,.088,.284,.358,[-pi/2,-.219,0],'label')
 const bag=t.at(-1.291,.453,.12,-.288)
 bag.box(0,.147,0,.381,.292,.221,0xcca76d,'canvas',.043)
 bag.box(0,.235,.107,.326,.097,.015,oak,'wood',.006)
 for(const s of pm)bag.cable([[-.096,.248,s*.074],[-.087,.394,s*.043],[.084,.398,s*.043],[.096,.248,s*.074]],.009,oak,'canvas',10)
 bag.label('coffee',0,.139,.114,.104,.095)
}

