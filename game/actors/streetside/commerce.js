import {pi,tau,pm,top,X,Z,ink,deep,rubber,enamel,steel,chrome,wood,concrete,oak,cream,orange,yellow,teal,mint,ice,sky,rose,red,olive} from './forge.js'
import {footing,notice,parcel,drink,bed,urn,bench,bin,litter,corners,vent} from './bits.js'
const navy=0x17334a,green=0x176664,canvas=0xf8dfad
function foldTable(b,x,y,z,width,height,tint,face){
 const t=b.at(x,y,z,-.105)
 t.box(0,height*.53,0,width,height*.853,.062,tint,'wood',.017,[-.135,0,0])
 t.label(face,0,height*.535,.036,width-.072,height*.767,[-.135,0,0])
 for(const s of pm){
  const a=s*width*.435
  t.line([a,.013,.118],[a,height,-.072],.021,oak,'wood',true)
  t.line([a,.013,-.315],[a,height,-.072],.019,oak,'wood',true)
  if(!t.low)t.line([a,.396,.053],[a,.396,-.235],.009,chrome)
 }
 if(!t.low){
  t.box(0,height*.973,-.063,width+.018,.069,.074,wood,'wood',.011)
  t.box(0,.16,.072,width+.02,.064,.09,wood,'wood',.011,[-.135,0,0])
 }
}
function stack(b,x,y,z,w,h,d,r=0){
 const m=b.at(x,y,z,r)
 m.box(0,h*.5,0,w,h,d,0xede8d8,'canvas',.008)
 for(let j=0;j<6;j++)m.box(0,.01+j*h/7,0,w+.004,.003,d+.004,0xafaa94,'body')
 m.label('coversA',0,h+.001,0,w*.962,d*.958,top,'label')
 for(const s of pm)m.box(s*w*.31,h*.5,0,.004,h+.006,d+.007,oak,'canvas')
}
function awning(b,color){
 const n=b.low?1:13
 for(let i=0;i<n;i++){
  const x=(i-(n-1)*.5)*3.297/n,c=i%2===0?color:cream
  b.box(x,2.305,.648,3.297/n+.001,.045,.974,c,'canvas',.004,[.288,0,0])
  b.box(x,2.107,1.114,3.297/n+.001,.152,.041,c,'canvas',.009)
  if(!b.low)b.cylinder(x,2.047,1.113,.126,.04,c,'canvas',Z,1,16)
 }
 if(!b.low){
   b.cylinder(0,2.449,.189,.044,3.419,steel,'metal',X)
   for(const s of pm){
    const x=s*1.562
    b.line([x,1.76,.142],[x,2.114,1.101],.018,chrome)
    b.line([x,2.379,.178],[x,2.122,1.107],.021,steel)
    b.cylinder(x,2.176,1.112,.029,.071,chrome,'metal',X)
   }
 }
}
export function kiosk(b){
 const c=b.variant?0x067472:0xcb4933
 b.box(0,.1145,-.484,3.407,.229,1.553,navy,'metal',.042)
 b.box(0,1.392,-1.132,3.396,2.551,.156,green,'paint',.046)
 b.box(0,.576,-.547,3.363,.862,1.379,c,'paint',.038)
 b.box(0,.986,.216,3.527,.11,.643,oak,'wood',.024)
 for(const s of pm){
   b.box(s*1.538,1.773,-.452,.223,1.721,1.344,c,'paint',.033)
   b.box(s*1.68,1.372,-.363,.103,2.386,1.268,green,'paint',.024)
   b.label(s>0?'fruit':'blue',s*1.737,1.498,-.401,1.04,1.64,s*pi/2)
 }
 b.box(0,2.634,-.419,3.639,.189,1.856,ink,'metal',.059)
 b.box(0,2.789,-.403,3.694,.238,1.899,c,'paint',.069)
 b.box(0,2.714,.559,2.959,.417,.092,cream,'paint',.022)
 b.label('paper',0,2.718,.608,2.885,.369)
 b.box(0,2.419,-.316,3.029,.137,1.038,wood,'wood',.019)
 b.box(0,1.723,-1.036,2.946,1.314,.043,0x584539,'wood')
 awning(b,c)
 b.box(-.194,.531,.626,2.509,.854,.391,green,'metal',.03)
 b.solid(0,-.328,3.477,1.966,2.688)
 b.solid(-.17,.717,2.702,.619,1.231).solid(1.606,.838,.65,.791,1.282,0,'bin')
 b.ao(.004,-.096,4.201,2.642)
 if(b.low){
   for(let j=0;j<5;j++)b.label(['coversB','coversA','coversC','coversD','coversA'][j],-1.147+.482*j,.594,.832,.455,.563)
   b.box(1.586,.473,.841,.35,.804,.359,wood,'wood')
   return
 }
 // Shutter rails and a compact back counter, visible through the open serving hatch.
 for(const s of pm){
  const x=s*1.448
  b.box(x,1.694,.227,.041,1.353,.059,chrome,'metal',.009)
  for(let j=0;j<7;j++)b.box(s*1.616,.327+j*.113,.167,.081,.019,.034,steel,'metal')
 }
 for(let j=0;j<3;j++)b.box(0,1.171+j*.365,-.781,2.893,.055,.382,wood,'wood',.008)
 for(let j=0;j<27;j++){
   const row=Math.floor(j/9),i=j%9
   const x=-1.234+i*.307,y=1.343+row*.365
   b.box(x,y,-.697,.248,.291,.086,cream,'canvas',.006)
   b.label(['coversA','coversC','coversB','coversD'][(j+row)%4],x,y,-.651,.239,.284,0,'label')
 }
 b.box(0,2.351,-.332,2.563,.02,.122,cream,'neon')
 b.box(1.113,1.078,.138,.38,.084,.328,navy,'rubber',.024)
 b.box(1.117,1.196,.113,.331,.215,.092,ink,'metal',.027,[-.213,0,0])
 b.label('desk',1.117,1.206,.166,.293,.177,[-.213,0,0],'led')
 b.box(-1.239,1.194,.187,.173,.325,.043,green,'paint',.008,[-.17,0,0])
 b.label('code',-1.239,1.191,.216,.15,.182,[-.17,0,0])
 drink(b,-.871,1.043,.116)
 stack(b,.479,1.041,.084,.33,.123,.296,.126)
 for(let j=0;j<3;j++){
  const z=.956-j*.124,y=.292+j*.322
  b.box(-.192,y-.127,z,2.604,.074,.305,oak,'wood',.014)
  for(let i=0;i<9;i++){
    const x=-1.316+i*.282,rz=Math.sin(j*1.8+i*2.8)*.044
    const title=['coversA','coversB','coversD','blue','coversC','coversA','coversC','papers','coversD'][(i+2*j+b.variant)%9]
    b.box(x,y+.028,z+.017,.257,.328,.049,cream,'canvas',.004,[-.205,0,rz])
    b.label(title,x,y+.035,z+.047,.251,.309,[-.205,0,rz],'label')
  }
  b.box(-.197,y-.043,z+.141,2.618,.017,.021,chrome,'alloy')
  for(const s of pm)b.line([-.197+1.289*s,y-.152,z+.131],[-.197+1.289*s,y+.047,z+.14],.009,ink)
 }
 for(const s of pm)b.line([-.199+1.314*s,.083,1.068],[-.199+1.314*s,1.017,.709],.027,green,'paint',true)
 b.box(1.596,.206,.767,.624,.407,.612,wood,'wood',.016)
 stack(b,1.588,.412,.773,.571,.216,.437,.068)
 stack(b,1.593,.628,.764,.522,.245,.418,-.068)
 // Floor crate, handwritten shelf cards, side umbrella stand and returns.
 for(const s of pm){
   b.box(1.596+s*.292,.207,.768,.036,.392,.632,oak,'wood',.007)
   b.box(1.596,.207,.764+s*.293,.642,.379,.032,oak,'wood',.008)
   b.box(1.549+s*.124,.296,1.081,.086,.017,.008,deep,'rubber')
   b.box(-1.717+s*.193,.29,.689,.035,.576,.447,oak,'wood',.006)
 }
 for(let j=0;j<4;j++)b.box(1.594,.081+j*.079,1.088,.556,.01,.011,wood,'wood')
 b.label('parcel',1.62,.204,1.094,.218,.143,[0,0,.08],'label')
 for(let j=0;j<3;j++){
    for(let i=0;i<3;i++){
     const y=.155+j*.322,x=-1.089+i*.872,z=1.117-j*.124
     b.box(x,y,z,.163,.068,.014,cream,'paint',.004)
     b.box(x-.034,y+.011,z+.01,.071,.014,.008,red,'paint')
     b.box(x-.026,y-.014,z+.01,.089,.008,.008,ink,'paint')
     b.label('code',x+.05,y,z+.011,.053,.049,0,'label')
    }
 }
 b.box(1.194,1.481,.151,.029,.676,.032,steel,'metal')
 b.box(1.19,1.758,.172,.389,.186,.045,navy,'rubber',.009)
 b.label('sale',1.19,1.754,.198,.352,.162,0,'led')
 for(let j=0;j<3;j++){
   const x=-1.226+j*.794
   const y=1.485+Math.cos(j*2.26)*.057
   b.cylinder(x,1.986,.596,.018,.738,ink,'metal')
   b.cylinder(x,1.789,.596,.108,.131,green,'metal',0,.47)
   b.cylinder(x,1.735,.596,.087,.024,cream,'neon')
 }
 b.box(-1.763,2.555,-.786,.121,.778,.109,ink,'metal',.026)
 b.cylinder(-1.776,2.95,-.77,.267,.086,cream,'metal',Z,1,24)
 b.label('brand',-1.777,2.95,-.722,.337,.279)
 b.box(-1.719,.288,.683,.427,.567,.414,0x975843,'wood',.036)
 urn(b,-1.719,.569,.684)
 b.box(.488,1.436,-1.243,1.864,1.315,.094,oak,'wood',.039)
 b.label('club',.482,1.933,-1.293,1.691,.194,pi)
 for(let i=-1;i<=1;i++)b.label(i?'papers':'blue',.483+i*.54,1.346,-1.297,.479,.826,[0,pi,i*.021],'label')
 vent(b,-1.068,.764,-1.214,.656,6,.061)
}
function seat(b,x,z,a,c){
 const t=b.at(x,0,z,a)
 if(t.low){
   t.box(0,.445,0,.423,.065,.432,c)
   t.box(0,.75,-.196,.43,.207,.06,c)
   for(const s of pm)t.box(s*.151,.227,0,.043,.442,.29,ink)
   return
 }
 for(const s of pm){
  const x=s*.176
  t.line([x*.967,.441,.161],[x*1.147,.021,.208],.016,ink,'metal')
  t.line([x,.005,-.202],[x,.415,-.173],.016,ink,'metal')
  t.line([x,.421,-.176],[x,.859,-.254],.017,ink,'metal')
  t.line([x,.173,-.184],[x,.188,.182],.009,steel)
  for(const z of [-.202,.206])t.cylinder(x*1.097,.018,z,.024,.032,rubber,'rubber')
 }
 for(const z of [-.163,.163])t.box(0,.417,z,.428,.035,.036,ink,'metal')
 for(let j=0;j<5;j++)t.box((j-2)*.084,.446,0,.078,.038,.398,j%2?wood:c,'wood',.01)
 for(let j=0;j<2;j++)t.box(0,.691+j*.123,-.205-j*.026,.463,.103,.036,c,'wood',.018,[-.18,0,0])
}
function plate(b,x,y,z,variant){
 b.cylinder(x,y+.014,z,.103,.026,enamel,'paint',0,1,18)
 b.ring(x,y+.027,z,.092,.0038,teal,'paint',top,16,4)
 for(let i=0;i<4;i++){
   const a=i*1.57
   b.ball(x+.044*Math.cos(a),y+.046,z+.039*Math.sin(a),.076,.043,.059,variant?0xe2ad61:0xd7864e,'body',[0,a,0])
 }
}
function parasol(t){
 t.cylinder(0,1.73,0,.029,2.032,steel,'metal')
 const apex=2.746,N=t.low?10:22
 for(let i=0;i<N;i++){
   const a=i*tau/N,d=(i+1)*tau/N
   const pt=(r,y,u)=>[r*Math.cos(u),y,r*Math.sin(u)]
   const c=i%2?(t.variant?0xd65436:0x0c747a):canvas
   if(t.low)t.face([[0,apex,0],pt(1.137,2.261,a),pt(1.137,2.261,d)],c,'canvas')
   else{
     const near=pt(.386,2.644,a),next=pt(.386,2.644,d),end=pt(1.141,2.268,a),end2=pt(1.141,2.268,d)
     t.face([[0,apex,0],near,next],c,'canvas')
     t.face([near,end,end2,next],c,'canvas')
     t.face([end,pt(1.14,2.113,a),pt(1.14,2.113,d),end2],c,'canvas')
     if(!(i%2)){
       t.line([0,2.568,0],near,.009,steel)
       t.line(near,end,.011,cream)
       t.line([0,2.283,0],pt(.756,2.435,a),.008,steel)
     }
   }
 }
 if(!t.low){
   t.cylinder(0,2.739,0,.072,.112,deep,'metal')
   t.cylinder(0,1.453,0,.052,.154,ink,'rubber')
   t.ring(0,2.275,0,.052,.008,chrome,'metal',top,12)
 }
}
export function cafe(b){
 const c=b.variant?0xb14e34:0x107676
 const Xs=[-1.212,1.046]
 for(let j=0;j<2;j++){
   const x=Xs[j],t=b.at(x,0,-.136)
   t.cylinder(0,.742,0,.496,.062,wood,'wood',0,1,21)
   t.cylinder(0,.388,0,.068,.727,ink,'metal')
   t.cylinder(0,.033,0,.308,.066,ink,'metal',0,1,18)
   if(!j)parasol(t)
   const dir=j?1:-1
   seat(t,.67*dir,.198,-dir*1.923,c)
   seat(t,-.656*dir,-.205,dir*1.21,wood)
   b.solid(x,-.161,1.963,1.132,1.05,0,'bench')
   b.ao(x,-.164,2.256,1.629)
   if(t.low)continue
   t.cylinder(0,.704,0,.472,.035,oak,'wood',0,1,22)
   t.ring(0,.765,0,.478,.011,0xe2be78,'alloy',top,24)
   t.label('menu',-.241,.776,.043,.212,.318,[-pi/2,.183,0],'label')
   drink(t,.295,.775,-.069,cream,j===0)
   drink(t,-.106,.775,-.317,cream,j!==0)
   plate(t,.127,.775,.239,j)
   if(j){
     t.cylinder(0,.87,0,.061,.184,c,'paint',0,.76)
     for(let i=0;i<6;i++){
       const u=i*tau/6,q=[.094*Math.cos(u),1.115+.044*Math.sin(u),.094*Math.sin(u)]
       t.line([0,.935,0],q,.004,olive,'plant')
       t.ball(...q,.073,.049,.074,i%2?cream:rose,'plant',0,true)
     }
   }
 }
 b.solid(1.819,.977,.571,.477,1.174,0,'bin')
 if(b.low){b.box(1.853,.561,.948,.539,.979,.126,oak,'wood');return}
 foldTable(b,1.801,0,.978,.562,1.147,wood,'menu')
 // The tables share a low canvas windbreak and a folded cloth napkin.
 b.box(-.167,.045,-1.079,4.17,.071,.124,ink,'metal',.021)
 for(let i=0;i<4;i++){
   const x=-1.704+i*1.021
   b.box(x,.573,-1.079,.027,.701,.029,steel,'metal')
   b.box(x,.05,-1.079,.312,.034,.269,ink,'metal',.012)
 }
 b.line([-2.219,.665,-1.078],[1.996,.665,-1.078],.014,ink)
 b.box(-.142,.284,-1.079,4.191,.328,.104,c,'paint',.023)
 for(const s of pm)b.cylinder(s*2.101-.107,.419,-1.067,.032,.823,steel)
 b.label('cafe',-.134,.28,-1.021,1.206,.288)
 b.label('cafe',-.134,.28,-1.139,1.206,.288,pi)
 urn(b,2.244,.003,.214);urn(b,-2.289,0,-.548)
 b.ao(1.798,.835,.908,.821)
}
export function locker(b){
 const c=b.variant?0x2468a1:0x11887f
 b.box(0,.0785,-.223,4.458,.157,.812,ink,'metal',.044)
 b.box(0,1.157,-.209,4.32,2.04,.724,steel,'metal',.038)
 b.box(0,2.297,-.189,4.498,.361,.814,c,'paint',.042)
 b.box(0,2.536,-.132,4.623,.159,1.194,enamel,'paint',.061)
 b.label('post',0,2.293,.225,2.138,.314)
 b.box(0,1.168,.19,.603,2.037,.121,green,'paint',.022)
 b.label('pickup',0,1.495,.257,.447,.354,0,'led')
 b.solid(0,-.16,4.512,.876,2.579).ao(0,-.103,4.74,1.42)
 b.solid(1.458,.545,.63,.493,.594,0,'bin')
 if(b.low){
   for(const s of pm)for(let j=0;j<3;j++)b.box(s*(.614+.606*j),1.153,.175,.578,1.97,.049,j===1?enamel:c)
   return
 }
 b.box(0,2.462,.392,4.318,.023,.068,cream,'neon')
 for(const s of pm){
   for(let i=0;i<4;i++){
     let y=.175
     const heights=i%2?[.613,.418,.288,.29,.358]:[.521,.482,.327,.222,.214,.205]
     const x=s*(.548+i*.463)
     for(const [j,h] of heights.entries()){
       const open=i===1&&j===1&&s<0
       b.box(x,y+h*.5,.183,.451,h-.012,.069,open?ink:s>0&&j===0||i===0&&j===2?c:enamel,'paint',.012)
       if(open){
        const door=b.at(x-.222,y,.229,-1.181)
        door.box(.219,h*.5,0,.436,h-.019,.033,c,'paint',.011)
        door.box(.219,h*.5,-.017,.378,h-.078,.006,steel,'metal')
        door.label('post',.208,h*.528,.018,.339,.102)
        parcel(b,x,y+.016,.319,.359,.259,.251)
       }else{
        const n=y+h-.064
        b.box(x+.154*s,n,.223,.064,.013,.012,ink,'rubber')
        b.box(x+.158*s,n+.024,.223,.027,.009,.012,j===3?orange:mint,'led')
        b.label('id',x-.157*s,n,.22,.068,.045,0,'label')
       }
       y+=h
     }
   }
   b.box(s*2.169,1.123,-.21,.057,1.973,.769,c,'paint',.025)
   b.label('post',s*2.201,1.058,-.227,1.441,.355,[0,s*pi/2,pi/2])
 }
 b.label('code',.136,1.167,.257,.169,.173)
 b.box(-.12,1.154,.273,.193,.219,.073,deep,'rubber',.011)
 for(let row=0;row<4;row++)for(let j=0;j<3;j++)b.box(-.167+j*.049,1.088+row*.046,.316,.037,.029,.008,j===2&&row===0?yellow:chrome,'metal')
 b.box(0,.941,.261,.451,.061,.087,deep,'rubber',.011)
 b.box(0,.949,.314,.257,.008,.009,ice,'led')
 vent(b,0,.385,.257,.419,8,.032)
 b.label('cam',0,1.908,.252,.147,.151)
 for(const s of pm){
   b.box(s*1.63,2.287,.227,.899,.163,.011,0x115465,'metal',.004)
   for(let j=0;j<6;j++){
    b.box(s*(1.292+j*.124),2.287,.239,.081,.011,.012,ice,'led')
    b.box(s*(1.292+j*.124),2.311,.239,.043,.016,.012,mint,'led')
   }
   b.label('brand',s*1.977,2.289,.241,.134,.14)
   b.box(s*2.221,1.104,-.429,.045,1.918,.067,steel,'metal',.008)
   for(let j=0;j<4;j++)b.box(s*2.23,.292+j*.414,-.427,.047,.023,.091,chrome,'alloy')
 }
 b.label('papers',-1.45,1.919,.223,.139,.276,[0,0,.057],'label')
 b.label('blue',1.054,1.31,.225,.182,.193,[0,0,-.083],'label')
 b.ball(0,2.1,.305,.143,.112,.178,ink,'metal')
 parcel(b,1.468,.005,.547,.574,.353,.407,-.154)
 parcel(b,1.525,.354,.528,.396,.231,.308,.071)
 for(const s of pm){
   b.box(s*.974,1.125,-.576,1.873,1.786,.019,0xbac5c5,'metal')
   b.at(s*.972,0,-.601,pi).label('danger',0,1.243,.005,.174,.169)
 }
}

